import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, Search, Truck } from 'lucide-react';

const ShipmentRouteMap = lazy(() =>
  import('../components/tracking/ShipmentRouteMap').then((m) => ({
    default: m.ShipmentRouteMap,
  }))
);
import {
  formatDestinationLine,
  formatOriginLine,
  getTrackingStage,
  normalizeTrackingCode,
  shipmentRepository,
  STORE_SYNC_EVENT,
  type Shipment,
  type ShipmentStoreState,
  type TrackingUpdate,
} from '../data/shipmentRepository';
import { useWebflowPage } from '../hooks/useWebflowPage';
import { printInvoice, shipmentToInvoiceRecord, toInvoiceEvents } from '../utils/invoice';

const TRACKING_MILESTONES = [
  'Order created',
  'Picked up',
  'In transit',
  'Out for delivery',
  'Delivered',
] as const;

function formatDay(value: string): string {
  if (!value) return 'Pending schedule';
  const d = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatStamp(value: string): string {
  if (!value) return 'Recently updated';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatMoney(v: string | number): string {
  const n = Number(v);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : '--';
}

function getToneClass(tone: 'default' | 'success' | 'warning' | 'danger'): string {
  if (tone === 'success') return 'ok';
  if (tone === 'warning' || tone === 'danger') return 'warn';
  return '';
}

export function SiteTrackingPage() {
  useWebflowPage({
    pageKey: 'tracking',
    wfPage: '6a9a458bb7c3f89e9adc4d02',
    title: 'Track Shipment — Live Freight Status & Route Visibility | Haultrex',
    description:
      'Enter your Haultrex tracking reference to monitor live freight milestones, route checkpoints, estimated arrival dates, and printable waybill documentation.',
    hasExtraChunk: true,
  });

  const [store, setStore] = useState<ShipmentStoreState>(() => shipmentRepository.loadAll());
  const [inputCode, setInputCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const queryCode = params.get('code');
    const hashCode = decodeURIComponent((window.location.hash || '').slice(1));
    return normalizeTrackingCode(queryCode || hashCode || '');
  });
  const [searchedCode, setSearchedCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const queryCode = params.get('code');
    const hashCode = decodeURIComponent((window.location.hash || '').slice(1));
    return normalizeTrackingCode(queryCode || hashCode || '');
  });

  useEffect(() => {
    const refreshFromLocal = () => {
      setStore(shipmentRepository.loadAll());
    };

    void shipmentRepository.syncFromServer().then((next) => {
      if (next) {
        setStore(next);
      }
    });

    window.addEventListener('storage', refreshFromLocal);
    window.addEventListener(STORE_SYNC_EVENT, refreshFromLocal);
    return () => {
      window.removeEventListener('storage', refreshFromLocal);
      window.removeEventListener(STORE_SYNC_EVENT, refreshFromLocal);
    };
  }, []);

  const matchedShipment: Shipment | null = useMemo(() => {
    if (!searchedCode) return null;
    return (
      store.shipments.find((s) => normalizeTrackingCode(s.tracking) === searchedCode) || null
    );
  }, [searchedCode, store.shipments]);

  const matchedUpdates: TrackingUpdate[] = useMemo(() => {
    if (!matchedShipment) return [];
    return store.trackingUpdates
      .filter((u) => u.shipmentId === matchedShipment.id)
      .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
  }, [matchedShipment, store.trackingUpdates]);

  const applySearch = useCallback(
    (rawCode: string, scrollToWorkspace = false) => {
      const normalized = normalizeTrackingCode(rawCode);
      setInputCode(normalized);
      setSearchedCode(normalized);

      if (normalized) {
        const found = store.shipments.find(
          (s) => normalizeTrackingCode(s.tracking) === normalized
        );
        if (found) {
          try {
            const url = new URL(window.location.href);
            url.searchParams.set('code', found.tracking);
            url.hash = `#${found.tracking}`;
            window.history.replaceState(null, '', url.pathname + url.search + url.hash);
          } catch {
            // Ignore URL history restrictions
          }
        }
      }

      if (scrollToWorkspace) {
        document.querySelector('.trk-workspace')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    },
    [store.shipments]
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    applySearch(inputCode);
  };

  const searchStatusText = !searchedCode
    ? 'Your reference is checked securely against available shipment records.'
    : matchedShipment
      ? `Showing live status and route updates for ${matchedShipment.tracking}.`
      : `No shipment matched reference "${searchedCode}". Check the code or contact dispatch.`;

  const searchStatusState = !searchedCode ? 'idle' : matchedShipment ? 'ok' : 'error';

  const stage = matchedShipment ? getTrackingStage(matchedShipment.status) : null;
  const latestUpdate = matchedUpdates[0] ?? null;
  const fromPlace = matchedShipment ? formatOriginLine(matchedShipment) : '';
  const toPlace = matchedShipment ? formatDestinationLine(matchedShipment) : '';

  const headline = matchedShipment
    ? matchedShipment.status === 'Delivered'
      ? `Delivered in ${matchedShipment.destinationCity || 'destination'}`
      : latestUpdate && latestUpdate.location
        ? `${matchedShipment.status} · ${latestUpdate.location}`
        : `Heading to ${matchedShipment.destinationCity || 'destination'}`
    : '';

  const summaryNote = matchedShipment
    ? (latestUpdate && latestUpdate.description) ||
      matchedShipment.notes ||
      `Active ${matchedShipment.mode} freight corridor operated by ${matchedShipment.carrier || 'Haultrex Logistics'}.`
    : '';

  const etaText = matchedShipment
    ? matchedShipment.status === 'Delivered'
      ? `Delivered ${formatDay(matchedShipment.estimated || matchedShipment.created)}`
      : formatDay(matchedShipment.estimated)
    : '';

  const lastUpdatedText = matchedShipment
    ? latestUpdate
      ? formatStamp(latestUpdate.timestamp)
      : formatDay(matchedShipment.created)
    : '';

  const timelineItems = useMemo(() => {
    if (!matchedShipment) return [];
    if (matchedUpdates.length > 0) return matchedUpdates;
    return [
      {
        id: 'initial-registration',
        shipmentId: matchedShipment.id,
        status: matchedShipment.status,
        location: fromPlace,
        description: matchedShipment.notes || 'Shipment registered in operations desk.',
        timestamp: matchedShipment.created,
      },
    ];
  }, [matchedShipment, matchedUpdates, fromPlace]);

  return (
    <>
      <div className={'navbar-wrap'}>
        <div
          data-animation={'default'}
          className={'navigation-bar w-nav'}
          data-wf--navbar--variant={'secondary'}
          data-easing2={'ease-in-quad'}
          data-easing={'ease-out-quad'}
          data-collapse={'small'}
          role={'banner'}
          data-duration={'500'}
          data-doc-height={'1'}
        >
          <div className={'navbar-wrapper-margin w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
            <div className={'navbar-wrapper-padding w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
              <div className={'navbar-menus'}>
                <div className={'logo-brand-wrapper w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                  <a
                    href={'/'}
                    aria-label={'Navbar Logo'}
                    className={'navbar-logo-wrap w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}
                  >
                    <img
                      src={'/assets/webflow/media/1d4ccc47a9472f.png'}
                      loading={'lazy'}
                      alt={'Haultrex Global Logistics'}
                      className={'logo-img'}
                    />
                  </a>
                </div>
                <div className={'wrapper-navbar-link'}>
                  <div className={'wrapper-link-navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                    <div className={'dropdown-menu'}>
                      <a href={'/about'} className={'link-wrap w-inline-block'}>
                        <div className={'link-menu-wrap'}>
                          <div className={'text-sm'}>About</div>
                        </div>
                      </a>
                      <a href={'/service'} className={'link-wrap w-inline-block'}>
                        <div className={'link-menu-wrap'}>
                          <div className={'text-sm'}>Services</div>
                        </div>
                      </a>
                      <a href={'/#pricing'} className={'link-wrap w-inline-block'}>
                        <div className={'link-menu-wrap'}>
                          <div className={'text-sm'}>Pricing</div>
                        </div>
                      </a>
                      <a href={'/tracking'} aria-current={'page'} className={'link-wrap w-inline-block w--current'}>
                        <div className={'link-menu-wrap'}>
                          <div className={'text-sm'}>Track Shipment</div>
                        </div>
                      </a>
                      <a href={'/blog'} className={'link-wrap w-inline-block'}>
                        <div className={'link-menu-wrap'}>
                          <div className={'text-sm'}>Blog</div>
                        </div>
                      </a>
                    </div>
                  </div>
                </div>
                <div className={'navbar-cta w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                  <div className={'cta-get-started w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                    <a
                      data-wf--cta-button--variant={'main'}
                      data-wf-component-id={'d6df99b8-0664-a7c4-618d-8fc7a85f62b8'}
                      data-wf-variant-state={'base'}
                      href={'/contact'}
                      className={'cta-primary w-inline-block'}
                    >
                      <div className={'text-button-wrap'}>
                        <div className={'text-button'}>Contact Us</div>
                      </div>
                      <div className={'icon-button cta'}>
                        <div className={'bg-btn-change'}></div>
                        <div className={'icon-btn-wrap'}>
                          <div className={'icon-text'}>arrow_outward</div>
                        </div>
                      </div>
                    </a>
                  </div>
                </div>
              </div>
              <div className={'menu-button w-nav-button'}>
                <div className={'hamburger-line w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                  <div className={'line-hamburger'}></div>
                  <div className={'line-hamburger'}></div>
                  <div className={'line-hamburger'}></div>
                </div>
              </div>
              <nav
                role={'navigation'}
                className={'nav-menu-wrapper w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-nav-menu'}
              >
                <div className={'wrapper-dropdown w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                  <div className={'wrapper-close-menu'}>
                    <div className={'logo-brand-wrapper w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                      <a
                        href={'/'}
                        aria-label={'Navbar Logo'}
                        className={'navbar-logo-wrap w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}
                      >
                        <div className={'logo-brand'}>
                          <img loading={'lazy'} src={'/assets/webflow/media/1d4ccc47a9472f.png'} alt={''} className={'image'} />
                        </div>
                      </a>
                    </div>
                    <div className={'div-close-btn'}>
                      <div className={'menu-button close w-nav-button'}>
                        <div className={'close-icon-wrapper'}>
                          <div className={'close-line line-2'}></div>
                          <div className={'close-line'}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className={'wrapper-menu-navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                    <div className={'navbar-menu-block w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                      <div className={'nav-in-menu'}>
                        <div className={'menu-link-block w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                          <div className={'menu-contact-in w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                            <div className={'title-menu-in w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                              <div className={'text-s'}>Pages</div>
                            </div>
                            <div className={'menu-contact-wrap'}>
                              <a href={'/about'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>About</div>
                                </div>
                              </a>
                              <a href={'/service'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Services</div>
                                </div>
                              </a>
                              <a href={'/#pricing'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Pricing</div>
                                </div>
                              </a>
                              <a href={'/tracking'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Track Shipment</div>
                                </div>
                              </a>
                              <a href={'/blog'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Blog</div>
                                </div>
                              </a>
                              <a href={'/contact'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Contact</div>
                                </div>
                              </a>
                            </div>
                          </div>
                        </div>
                        <div className={'footer-nav-in w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                          <div className={'menu-credit-link'} style={{ flexWrap: 'wrap', gap: '6px 12px' }}>
                            <div className={'creator-template'}>
                              <div className={'text-xs'}>
                                License · USDOT <span className={'credit-link'}>3948215</span> · MC{' '}
                                <span className={'credit-link'}>1498322</span>
                              </div>
                            </div>
                            <div className={'creator-template'}>
                              <div className={'text-xs'}>
                                FMC <span className={'credit-link'}>029481NF</span> ·{' '}
                                <span className={'credit-link'}>IATA</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </nav>
            </div>
          </div>
        </div>
      </div>

      {/* Original Haultrex Webflow Hero + Shipment Lookup */}
      <section className={'main-section contact-hero'} aria-labelledby={'tracking-title'}>
        <div className={'w-layout-blockcontainer main-container hero-contact w-container'}>
          <div className={'main-layout-hero-contact'}>
            <div className={'bg-img hero-contact'}>
              <img
                src={'/assets/webflow/media/d9588b0df78b94.avif'}
                loading={'lazy'}
                sizes={'(max-width: 2400px) 100vw, 2400px'}
                srcSet={
                  '/assets/webflow/media/2565665c1f915c.avif 500w, /assets/webflow/media/e5dca76385d446.avif 800w, /assets/webflow/media/30b4bb61b7de20.avif 1080w, /assets/webflow/media/067f651f92f22f.avif 1600w, /assets/webflow/media/f4aa743ffa388b.avif 2000w, /assets/webflow/media/d9588b0df78b94.avif 2400w'
                }
                alt={
                  'Commercial cargo aircraft parked at the tarmac gate with ground service equipment at dawn.'
                }
                className={'image'}
              />
              <div className={'shadow-gradient'}></div>
            </div>
            <div className={'main-content hero-contact'}>
              <div className={'bottom-content hero-contact'}>
                <div className={'main-title vertical hero-contact'}>
                  <div className={'tag-title-preload'}>
                    <div data-wf--tag-section--variant={'dark'} className={'tag-section'}>
                      <div className={'tag-icon w-variant-c3baf1f5-4187-e755-eb65-704aaaae3760 start'}>
                        <div className={'text-xs icons'}>line_start_diamond</div>
                      </div>
                      <div className={'tag-text w-variant-c3baf1f5-4187-e755-eb65-704aaaae3760'}>
                        <div className={'text-xs'}>Shipment visibility</div>
                      </div>
                      <div className={'tag-icon w-variant-c3baf1f5-4187-e755-eb65-704aaaae3760 end'}>
                        <div className={'text-xs icons'}>line_end_diamond</div>
                      </div>
                    </div>
                  </div>
                  <div className={'headline hero-contact'}>
                    <h1 id={'tracking-title'} className={'text-xxl'}>
                      Track &amp; trace your shipment
                    </h1>
                  </div>
                  <div className={'subheadline hero-contact'}>
                    <div className={'text-s'}>
                      Enter your Haultrex reference to review live status, route map, delivery estimates, and recorded shipment updates.
                    </div>
                  </div>

                  <form
                    className={'trk-form'}
                    id={'trkForm'}
                    role={'search'}
                    autoComplete={'off'}
                    noValidate={true}
                    onSubmit={handleSubmit}
                  >
                    <label className={'trk-sr'} htmlFor={'trkInput'}>
                      Shipment or tracking number
                    </label>
                    <div className={'trk-input-wrap'}>
                      <span className={'trk-input-icon'} aria-hidden={'true'}>
                        <Search size={18} strokeWidth={2} />
                      </span>
                      <input
                        id={'trkInput'}
                        className={'trk-input'}
                        type={'search'}
                        value={inputCode}
                        onChange={(e) => setInputCode(e.target.value)}
                        placeholder={'Enter tracking number'}
                        spellCheck={false}
                      />
                    </div>
                    <button type={'submit'} className={'trk-btn'}>
                      Track shipment
                    </button>
                  </form>

                  <p
                    className={`trk-search-status${
                      searchStatusState === 'ok'
                        ? ' is-ok'
                        : searchStatusState === 'error'
                          ? ' is-error'
                          : ''
                    }`}
                    id={'trkSearchStatus'}
                    role={'status'}
                    aria-live={'polite'}
                  >
                    {searchStatusText}
                  </p>

                  <div className={'trk-hero-actions'}>
                    <a className={'trk-contact-pill'} href={'/contact'}>
                      Contact Haultrex <ArrowRight size={15} strokeWidth={2} aria-hidden={'true'} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Qelvaron-Arranged 2-Column Tracking Workspace */}
      <section className={'main-section trk-section'} aria-label={'Shipment tracking workspace'}>
        <div className={'w-layout-blockcontainer main-container w-container'}>
          <div className={'trk-wrap'}>
            <div className={'trk-workspace'}>
              {/* Left Column: Lookup Status & Shipment Overview */}
              <div className={'trk-col'}>
                {!searchedCode && (
                  <div className={'trk-panel trk-empty'}>
                    <div className={'trk-empty-icon'} aria-hidden={'true'}>
                      <Truck size={32} strokeWidth={1.75} />
                    </div>
                    <h2 className={'text-xl trk-h'}>Where is my shipment?</h2>
                    <div className={'text-sm trk-sub'}>
                      Enter your Haultrex reference above to view live status and route checkpoints.
                    </div>
                  </div>
                )}

                {searchedCode && !matchedShipment && (
                  <div className={'trk-error'} aria-live={'polite'}>
                    <div className={'trk-error-title'}>
                      We couldn&#x27;t find that tracking number
                    </div>
                    <div className={'text-sm'}>
                      Check the number and try again. Tracking numbers look like{' '}
                      <b>HTX-123456</b>. If you still need assistance, our dispatch team can help.
                    </div>
                    <a href={'/contact'} className={'trk-help'} style={{ marginTop: '1rem' }}>
                      Contact Haultrex Dispatch <ArrowUpRight size={15} strokeWidth={2} aria-hidden={'true'} />
                    </a>
                  </div>
                )}

                {matchedShipment && stage && (
                  <div aria-live={'polite'}>
                    <div className={'trk-summary'}>
                      <div className={'trk-sum-left'}>
                        <div className={'trk-label'}>Tracking number</div>
                        <div className={'trk-num'}>{matchedShipment.tracking}</div>
                        <div className={'trk-status-row'}>
                          <span className={`trk-badge ${getToneClass(stage.tone)}`.trim()}>
                            {matchedShipment.status}
                          </span>
                          <span className={'trk-sum-head'}>{headline}</span>
                        </div>
                        <div className={'trk-sum-note'}>{summaryNote}</div>
                      </div>
                      <div className={'trk-sum-right'}>
                        <div className={'trk-label'}>Estimated delivery</div>
                        <div className={'trk-eta'}>{etaText}</div>
                        <div className={'trk-label trk-mt'}>Last update</div>
                        <div className={'trk-upd'}>{lastUpdatedText}</div>
                      </div>
                    </div>

                    <div className={'trk-steps'} role={'list'} aria-label={'Shipment milestones'}>
                      {TRACKING_MILESTONES.map((stepName, index) => {
                        const stateClass =
                          index < stage.step || matchedShipment.status === 'Delivered'
                            ? 'done'
                            : index === stage.step
                              ? 'cur'
                              : '';
                        return (
                          <div
                            key={stepName}
                            className={`trk-step ${stateClass}`.trim()}
                            role={'listitem'}
                          >
                            <div className={'trk-dot'}>
                              {stateClass === 'done' ? (
                                <Check size={14} strokeWidth={3} aria-hidden={'true'} />
                              ) : (
                                index + 1
                              )}
                            </div>
                            <div className={'trk-step-name'}>{stepName}</div>
                          </div>
                        );
                      })}
                    </div>

                    <div className={'trk-route'}>
                      <div className={'trk-route-end'}>
                        <div className={'trk-label'}>From</div>
                        <div className={'trk-place'}>{fromPlace}</div>
                      </div>
                      <div className={'trk-route-line'}>
                        <div className={'trk-route-fill'} style={{ width: `${stage.pct}%` }} />
                        <div className={'trk-route-dot'} style={{ left: `${stage.pct}%` }} />
                      </div>
                      <div className={'trk-route-end trk-right'}>
                        <div className={'trk-label'}>To</div>
                        <div className={'trk-place'}>{toPlace}</div>
                      </div>
                    </div>

                    <div className={'trk-card trk-dark'}>
                      <h3 className={'text-sm trk-card-h'}>Shipment details</h3>
                      <dl className={'trk-details'}>
                        <div>
                          <dt>From</dt>
                          <dd>{fromPlace}</dd>
                        </div>
                        <div>
                          <dt>To</dt>
                          <dd>{toPlace}</dd>
                        </div>
                        <div>
                          <dt>Service</dt>
                          <dd>{`${matchedShipment.mode || 'Standard'} freight`}</dd>
                        </div>
                        <div>
                          <dt>Carrier</dt>
                          <dd>{matchedShipment.carrier || 'Haultrex Logistics'}</dd>
                        </div>
                        <div>
                          <dt>Cargo</dt>
                          <dd>{matchedShipment.cargo || 'Freight consignment'}</dd>
                        </div>
                        <div>
                          <dt>Weight</dt>
                          <dd>{matchedShipment.weight || 'TBD'}</dd>
                        </div>
                        <div>
                          <dt>Dimensions</dt>
                          <dd>{matchedShipment.dimensions || 'TBD'}</dd>
                        </div>
                        <div>
                          <dt>Pieces</dt>
                          <dd>{`${matchedShipment.packages || '1'} pkg`}</dd>
                        </div>
                        <div>
                          <dt>Payment</dt>
                          <dd>{`${matchedShipment.paymentStatus || 'Pending'} · ${formatMoney(matchedShipment.total)}`}</dd>
                        </div>
                        <div>
                          <dt>Reference</dt>
                          <dd>{matchedShipment.paymentReference || matchedShipment.tracking}</dd>
                        </div>
                      </dl>
                      <div className={'trk-dark-actions'}>
                        <button
                          type={'button'}
                          className={'trk-help'}
                          onClick={() =>
                            printInvoice(
                              shipmentToInvoiceRecord(matchedShipment),
                              toInvoiceEvents(matchedUpdates)
                            )
                          }
                        >
                          Print waybill &amp; invoice{' '}
                          <ArrowUpRight size={15} strokeWidth={2} aria-hidden={'true'} />
                        </button>
                        <a href={'/contact'} className={'trk-help'}>
                          Need help with this shipment?{' '}
                          <ArrowUpRight size={15} strokeWidth={2} aria-hidden={'true'} />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Interactive Route Map Overview + Recent Updates */}
              <div className={'trk-col'}>
                <section className={'trk-panel'} aria-labelledby={'tracking-map-title'}>
                  <div className={'trk-panel-head'}>
                    <div>
                      <p className={'trk-eyebrow'}>Route overview</p>
                      <h2 id={'tracking-map-title'} className={'trk-panel-title'}>
                        Shipment route
                      </h2>
                    </div>
                    <span className={'trk-map-caption'}>
                      {matchedShipment ? `${matchedShipment.mode || 'Freight'} · Map view` : 'Map view'}
                    </span>
                  </div>
                  {matchedShipment ? (
                    <Suspense
                      fallback={
                        <div className={'trk-map-box'} aria-live={'polite'}>
                          <div className={'trk-map-placeholder'} aria-hidden={'true'}>
                            <div className={'trk-map-grid-bg'} />
                            <div className={'trk-map-route-preview'}>
                              <span className={'trk-map-pin'} />
                              <span className={'trk-map-pin end'} />
                            </div>
                            <span className={'trk-map-placeholder-copy'}>Loading live route map...</span>
                          </div>
                        </div>
                      }
                    >
                      <ShipmentRouteMap shipment={matchedShipment} updates={matchedUpdates} />
                    </Suspense>
                  ) : (
                    <div
                      className={'trk-map-box'}
                      aria-label={'Shipment route map will appear after a tracking reference is entered'}
                      aria-live={'polite'}
                    >
                      <div className={'trk-map-placeholder'} aria-hidden={'true'}>
                        <div className={'trk-map-grid-bg'} />
                        <div className={'trk-map-route-preview'}>
                          <span className={'trk-map-pin'} />
                          <span className={'trk-map-pin end'} />
                        </div>
                        <span className={'trk-map-placeholder-copy'}>
                          Route map appears with shipment details
                        </span>
                      </div>
                    </div>
                  )}
                </section>

                <section className={'trk-panel'} aria-labelledby={'tracking-updates-title'}>
                  <div className={'trk-panel-head'}>
                    <div>
                      <p className={'trk-eyebrow'}>Shipment activity</p>
                      <h2 id={'tracking-updates-title'} className={'trk-panel-title'}>
                        Recent updates
                      </h2>
                    </div>
                  </div>
                  <div aria-live={'polite'}>
                    {!matchedShipment ? (
                      <p className={'trk-updates-empty'}>
                        Recorded shipment updates will appear here after you search.
                      </p>
                    ) : (
                      <ol className={'trk-timeline'}>
                        {timelineItems.map((ev, index) => (
                          <li key={ev.id} className={`trk-ev${index === 0 ? ' first' : ''}`}>
                            <span className={'trk-ev-dot'} aria-hidden={'true'} />
                            <div>
                              <div className={'trk-ev-t'}>
                                {`${ev.status} — ${ev.location}`}
                              </div>
                              <div className={'trk-ev-m'}>
                                {`${ev.description || ev.status} · ${formatStamp(ev.timestamp)}`}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </section>
              </div>
            </div>

            {/* Tracking Support FAQ */}
            <section className={'trk-faq-section'} aria-labelledby={'tracking-faq-title'}>
              <p className={'trk-eyebrow'}>Tracking support</p>
              <h2 id={'tracking-faq-title'} className={'trk-faq-heading'}>
                Questions about your shipment?
              </h2>
              <div className={'trk-faq-list'}>
                <details className={'trk-faq-item'}>
                  <summary>Where can I find my tracking reference?</summary>
                  <p>
                    Use the Haultrex reference shared in your booking confirmation or created in
                    Operations Admin by your dispatch coordinator.
                  </p>
                </details>
                <details className={'trk-faq-item'}>
                  <summary>Why can’t I see a shipment here?</summary>
                  <p>
                    Shipments appear once registered by Haultrex dispatch. Double-check your
                    reference format (for example, HTX-123456) or contact dispatch if a recent
                    booking has not appeared yet.
                  </p>
                </details>
                <details className={'trk-faq-item'}>
                  <summary>How often are the updates refreshed?</summary>
                  <p>
                    Updates appear here immediately whenever an operations coordinator records a new
                    location or status checkpoint in Operations Admin, including route status,
                    description, and printable waybill history.
                  </p>
                </details>
              </div>
            </section>

          </div>
        </div>
      </section>

      {/* Bottom Partner CTA Section */}
      <section className={'trk-partner-cta'} aria-labelledby={'tracking-cta-title'}>
        <div className={'w-layout-blockcontainer main-container w-container'}>
          <div className={'trk-wrap'}>
            <div className={'trk-partner-card'}>
              <div className={'trk-partner-copy'}>
                <p className={'trk-eyebrow'}>Your Delivery Partner</p>
                <h2 id={'tracking-cta-title'}>Partner in your global logistics journey</h2>
              </div>
              <a href={'/contact'} className={'trk-partner-btn'}>
                <span>Contact Haultrex</span>
                <ArrowRight size={17} strokeWidth={2} aria-hidden={'true'} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className={'footer-section'}>
        <section className={'main-section footer'}>
          <div className={'w-layout-blockcontainer main-container w-container'}>
            <div className={'main-layout'}>
              <div className={'footer-content'}>
                <div className={'left-footer-content'}>
                  <div className={'brand-footer'}>
                    <a href={'/'} className={'link-logo-brand w-inline-block'}>
                      <div className={'logo-brand-footer'}>
                        <img loading={'lazy'} src={'/assets/webflow/media/72818e6dc5c112.png'} alt={''} className={'image'} />
                      </div>
                    </a>
                    <div className={'subtitle-footer'}>
                      <div className={'text-sm'}>
                        Reliable freight, warehousing and delivery for businesses that can&#x27;t afford delays.
                      </div>
                    </div>
                  </div>
                  <div className={'newslatter-subscribes'}>
                    <div className={'form-block w-form'}>
                      <form
                        id={'email-form'}
                        name={'email-form'}
                        data-name={'Email Form'}
                        method={'get'}
                        className={'form-2'}
                        data-wf-page-id={'6a9a458bb7c3f89e9adc4d02'}
                        data-wf-element-id={'eb62dba5-8f07-fd41-3af4-032db0d3d26b'}
                      >
                        <div className={'newsletter-text-wrap'}>
                          <label htmlFor={'email'} className={'subscribe-newslatter'}>
                            Stay up to date with our newsletter
                          </label>
                        </div>
                        <div className={'field-block'}>
                          <input
                            className={'footer-field w-input'}
                            maxLength={256}
                            name={'Subscribe'}
                            data-name={'Subscribe'}
                            aria-label={'subscribe'}
                            placeholder={'Enter your email'}
                            type={'email'}
                            id={'email'}
                            required={true}
                          />
                          <div className={'cta-subsribes-wrap'}>
                            <div className={'btn-form-grouping'}>
                              <input
                                type={'submit'}
                                data-wait={'Please wait...'}
                                className={'submit-button-element w-button'}
                                value={'Subscribe'}
                              />
                              <div className={'bg-btn-form-change'}></div>
                              <div className={'bg-btn-form'}></div>
                            </div>
                          </div>
                        </div>
                      </form>
                      <div className={'submit-success w-form-done'}>
                        <div>Thank you! Your submission has been received!</div>
                      </div>
                      <div className={'error-submit w-form-fail'}>
                        <div className={'content-error'}>
                          <div className={'icon-error'}>
                            <div className={'text-s'}>close</div>
                          </div>
                          <div className={'text-error'}>
                            <div>Oops! Something went wrong while submitting the form.</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className={'right-footer-content'}>
                  <div className={'pages-footer'}>
                    <div className={'title-pages-footer'}>
                      <div className={'text-xs'}>COMPANY</div>
                    </div>
                    <div className={'menu-link footer'}>
                      <a href={'/about'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>About Us</div>
                        </div>
                      </a>
                      <a href={'/about#why-choose-us'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Why Choose Us</div>
                        </div>
                      </a>
                      <a href={'/about#team'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Team</div>
                        </div>
                      </a>
                      <a href={'/contact'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Contact</div>
                        </div>
                      </a>
                    </div>
                  </div>
                  <div className={'pages-footer'}>
                    <div className={'title-pages-footer'}>
                      <div className={'text-xs'}>QUICK LINKS</div>
                    </div>
                    <div className={'menu-link footer'}>
                      <a href={'/service'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Service</div>
                        </div>
                      </a>
                      <a href={'/#pricing'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Pricing</div>
                        </div>
                      </a>
                      <a href={'/blog'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Blog</div>
                        </div>
                      </a>
                      <a href={'/contact'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Contact</div>
                        </div>
                      </a>
                    </div>
                  </div>
                  <div className={'pages-footer'}>
                    <div className={'title-pages-footer'}>
                      <div className={'text-xs'}>SERVICES</div>
                    </div>
                    <div className={'menu-link footer'}>
                      <a href={'/service'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Road Freight</div>
                        </div>
                      </a>
                      <a href={'/service'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Sea Freight</div>
                        </div>
                      </a>
                      <a href={'/service'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Air Freight</div>
                        </div>
                      </a>
                      <a href={'/service'} className={'link-menu-footer w-inline-block'}>
                        <div className={'link-footer'}>
                          <div className={'text-sm'}>Custom clearance</div>
                        </div>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
              <div className={'credit-link-footer'} style={{ flexWrap: 'wrap' }}>
                <div className={'credit-templates'}>
                  <div className={'text-credit'}>License</div>
                </div>
                <div className={'credit-templates'}>
                  <div className={'text-credit'}>
                    USDOT <span className={'link-credit'}>3948215</span>
                  </div>
                </div>
                <div className={'credit-templates'}>
                  <div className={'text-credit'}>
                    MC <span className={'link-credit'}>1498322</span>
                  </div>
                </div>
                <div className={'credit-templates'}>
                  <div className={'text-credit'}>
                    FMC <span className={'link-credit'}>029481NF</span>
                  </div>
                </div>
                <div className={'credit-templates'}>
                  <div className={'text-credit'}>
                    <span className={'link-credit'}>IATA</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <div className={'logo-footer-wrap'}>
          <img
            loading={'lazy'}
            src={'/assets/webflow/media/1b1e318780c6b8.avif'}
            alt={''}
            sizes={'(max-width: 1920px) 100vw, 1920px'}
            srcSet={
              '/assets/webflow/media/bd11396efab81b.avif 500w, /assets/webflow/media/2f37af1b68ab88.avif 800w, /assets/webflow/media/62f2232c40cc22.avif 1080w, /assets/webflow/media/8bef42af4983ad.avif 1600w, /assets/webflow/media/1b1e318780c6b8.avif 1920w'
            }
            className={'img-logo'}
          />
        </div>
      </div>
    </>
  );
}
