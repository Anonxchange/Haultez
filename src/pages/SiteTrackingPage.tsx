import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Plane,
  Printer,
  Search,
  Ship,
  Truck,
} from 'lucide-react';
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
import '../styles/tracking-workspace.css';

const ShipmentRouteMap = lazy(() =>
  import('../components/tracking/ShipmentRouteMap').then((m) => ({
    default: m.ShipmentRouteMap,
  }))
);

type StageIconType =
  | 'clock'
  | 'package'
  | 'transit'
  | 'stopover'
  | 'alert'
  | 'pin'
  | 'delivered';

interface ProgressStage {
  key: string;
  label: string;
  title: string;
  blurb: string;
  statuses: string[];
  icon: StageIconType;
}

const BASE_STAGES: ProgressStage[] = [
  {
    key: 'ordered',
    label: 'Order received',
    title: 'Order created',
    blurb: 'The shipment has been booked and is being prepared.',
    statuses: ['booked', 'pending'],
    icon: 'clock',
  },
  {
    key: 'picked_up',
    label: 'Picked up',
    title: 'Package picked up',
    blurb: 'The package has been collected from the sender.',
    statuses: ['picked up'],
    icon: 'package',
  },
  {
    key: 'in_transit',
    label: 'In transit',
    title: 'In transit',
    blurb: 'The package is on its way to the destination.',
    statuses: ['in transit', 'delayed', 'exception'],
    icon: 'transit',
  },
  {
    key: 'stopover',
    label: 'Stopover',
    title: 'Stopover',
    blurb: 'The package is at an intermediate stopover location.',
    statuses: ['stopover'],
    icon: 'stopover',
  },
  {
    key: 'customs',
    label: 'Customs',
    title: 'Customs processing',
    blurb: 'The package is being processed by customs officials.',
    statuses: ['held by customs'],
    icon: 'alert',
  },
  {
    key: 'out_for_delivery',
    label: 'Out for delivery',
    title: 'Out for delivery',
    blurb: 'The package is out for delivery to the final destination.',
    statuses: ['out for delivery', 'failed delivery'],
    icon: 'pin',
  },
  {
    key: 'delivered',
    label: 'Delivered',
    title: 'Delivered',
    blurb: 'The package has been delivered.',
    statuses: ['delivered'],
    icon: 'delivered',
  },
];

function normalizedStatus(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, ' ');
}

function isDeliveredStatus(status: string): boolean {
  return normalizedStatus(status) === 'delivered';
}

function renderStageIcon(stageIcon: StageIconType, mode: string, size = 18) {
  if (stageIcon === 'transit') {
    const m = mode.toLowerCase();
    if (m.includes('air')) return <Plane size={size} strokeWidth={2} aria-hidden="true" />;
    if (/(sea|ocean|ship|vessel|boat)/.test(m)) {
      return <Ship size={size} strokeWidth={2} aria-hidden="true" />;
    }
    return <Truck size={size} strokeWidth={2} aria-hidden="true" />;
  }
  switch (stageIcon) {
    case 'clock':
      return <Clock size={size} strokeWidth={2} aria-hidden="true" />;
    case 'package':
      return <Package size={size} strokeWidth={2} aria-hidden="true" />;
    case 'stopover':
      return <Package size={size} strokeWidth={2} aria-hidden="true" />;
    case 'alert':
      return <AlertCircle size={size} strokeWidth={2} aria-hidden="true" />;
    case 'pin':
      return <MapPin size={size} strokeWidth={2} aria-hidden="true" />;
    case 'delivered':
      return <CheckCircle2 size={size} strokeWidth={2} aria-hidden="true" />;
  }
}

function dateLabel(value: string | null | undefined): string {
  if (!value) return 'Not available';
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(date);
}

function dateTimeLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Time not available'
    : new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function hasDate(value: string | null | undefined): boolean {
  return dateLabel(value) !== 'Not available';
}

function weightText(value: unknown): string {
  const text = String(value ?? '').trim();
  if (!text) return '';
  return /[a-z]/i.test(text) ? text : `${text} kg`;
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

  const [isCloudLoading, setIsCloudLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const refreshFromLocal = () => {
      setStore(shipmentRepository.loadAll());
    };

    void shipmentRepository
      .syncFromServer()
      .then((next) => {
        if (!active) return;
        if (next) {
          setStore(next);
        }
      })
      .finally(() => {
        if (active) setIsCloudLoading(false);
      });

    window.addEventListener('storage', refreshFromLocal);
    window.addEventListener(STORE_SYNC_EVENT, refreshFromLocal);
    return () => {
      active = false;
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
      .sort((a, b) => Date.parse(b.timestamp || '') - Date.parse(a.timestamp || ''));
  }, [matchedShipment, store.trackingUpdates]);

  const applySearch = useCallback(
    (rawCode: string) => {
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
        } else {
          setIsCloudLoading(true);
          void shipmentRepository
            .lookupTrackingAsync(normalized)
            .then((next) => {
              if (next) setStore(next);
            })
            .finally(() => setIsCloudLoading(false));
        }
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
      ? `Shipment found · ${matchedShipment.status}`
      : isCloudLoading
        ? `Checking live shipment records for "${searchedCode}"...`
        : `No shipment was found for reference "${searchedCode}".`;

  const searchStatusState = !searchedCode
    ? 'idle'
    : matchedShipment
      ? 'ok'
      : isCloudLoading
        ? 'idle'
        : 'error';
  const fromPlace = matchedShipment ? formatOriginLine(matchedShipment) : '';
  const toPlace = matchedShipment ? formatDestinationLine(matchedShipment) : '';

  const stopoverUpdate = useMemo(() => {
    return matchedUpdates.find((u) => normalizedStatus(u.status) === 'stopover') || null;
  }, [matchedUpdates]);

  const stopoverPlace = useMemo(() => {
    if (!matchedShipment) return '';
    if (stopoverUpdate?.location?.trim()) return stopoverUpdate.location.trim();
    if (normalizedStatus(matchedShipment.status) === 'stopover') {
      return (matchedShipment.currentLocation || '').trim();
    }
    return '';
  }, [matchedShipment, stopoverUpdate]);

  const progressSteps = useMemo(() => {
    if (!matchedShipment) {
      return BASE_STAGES.filter((s) => s.key !== 'stopover' && s.key !== 'customs');
    }
    const norm = normalizedStatus(matchedShipment.status);
    const hasStopover = Boolean(stopoverPlace) || norm === 'stopover';
    const hasCustoms =
      norm === 'held by customs' ||
      matchedUpdates.some((u) => normalizedStatus(u.status) === 'held by customs');
    return BASE_STAGES.filter(
      (step) =>
        (hasStopover || step.key !== 'stopover') && (hasCustoms || step.key !== 'customs')
    );
  }, [matchedShipment, stopoverPlace, matchedUpdates]);

  const customsIdx = useMemo(
    () => progressSteps.findIndex((step) => step.statuses.includes('held by customs')),
    [progressSteps]
  );

  const progressIndex = useMemo(() => {
    if (!matchedShipment) return 0;
    const norm = normalizedStatus(matchedShipment.status);
    const idx = progressSteps.findIndex((step) => step.statuses.includes(norm));
    return idx < 0 ? 0 : idx;
  }, [matchedShipment, progressSteps]);

  const stopoverVisited = useMemo(() => {
    if (!matchedShipment) return false;
    if (isDeliveredStatus(matchedShipment.status)) return true;
    if (customsIdx >= 0 && progressIndex >= customsIdx) return true;
    return matchedUpdates.some((ev) => normalizedStatus(ev.status) === 'stopover');
  }, [matchedShipment, customsIdx, progressIndex, matchedUpdates]);

  const getStageState = useCallback(
    (index: number): 'complete' | 'current' | 'upcoming' => {
      if (!matchedShipment) return 'upcoming';
      if (isDeliveredStatus(matchedShipment.status)) return 'complete';
      if (
        progressSteps[index]?.key === 'stopover' &&
        index !== progressIndex &&
        stopoverVisited
      ) {
        return 'complete';
      }
      return index < progressIndex ? 'complete' : index === progressIndex ? 'current' : 'upcoming';
    },
    [matchedShipment, progressSteps, progressIndex, stopoverVisited]
  );

  const progressMeta = useMemo(() => {
    if (!matchedShipment) {
      return { pct: 0, tone: 'default' as const, isAttention: false, delivered: false };
    }
    const stageInfo = getTrackingStage(matchedShipment.status);
    const delivered = isDeliveredStatus(matchedShipment.status);
    const norm = normalizedStatus(matchedShipment.status);
    const isAttention = ['held by customs', 'delayed', 'exception', 'failed delivery'].includes(
      norm
    );
    return {
      pct: delivered ? 100 : stageInfo.pct,
      tone: stageInfo.tone,
      isAttention,
      delivered,
    };
  }, [matchedShipment]);

  const latestLocationDisplay = useMemo(() => {
    if (!matchedShipment) return '';
    const explicit = (matchedShipment.currentLocation || '').trim();
    if (explicit) return explicit;
    if (matchedUpdates[0]?.location?.trim()) return matchedUpdates[0].location.trim();
    const status = normalizedStatus(matchedShipment.status);
    if (isDeliveredStatus(matchedShipment.status)) return toPlace;
    if (status === 'stopover' && stopoverPlace) return stopoverPlace;
    if (['booked', 'pending', 'picked up'].includes(status)) return fromPlace;
    return '';
  }, [matchedShipment, matchedUpdates, fromPlace, toPlace, stopoverPlace]);

  const { updatesByStage, otherUpdates } = useMemo(() => {
    const buckets: TrackingUpdate[][] = progressSteps.map(() => []);
    const extras: TrackingUpdate[] = [];
    for (const ev of matchedUpdates) {
      const evStatus = normalizedStatus(ev.status);
      const idx = progressSteps.findIndex((step) => step.statuses.includes(evStatus));
      if (idx < 0) extras.push(ev);
      else buckets[idx].push(ev);
    }
    return { updatesByStage: buckets, otherUpdates: extras };
  }, [matchedUpdates, progressSteps]);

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
                      alt={''}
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
                      <a
                        href={'/tracking'}
                        aria-current={'page'}
                        className={'link-wrap w-inline-block w--current'}
                      >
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
              <nav role={'navigation'} className={'nav-menu-wrapper w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-nav-menu'}>
                <div className={'wrapper-dropdown w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                  <div className={'wrapper-close-menu'}>
                    <div className={'logo-brand-wrapper w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                      <a
                        href={'/'}
                        aria-label={'Navbar Logo'}
                        className={'navbar-logo-wrap w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}
                      >
                        <div className={'logo-brand'}>
                          <img loading={'lazy'} src={'/assets/webflow/media/72818e6dc5c112.png'} alt={'Haultrex'} className={'image'} />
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
                              <a href={'/'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Home</div>
                                </div>
                              </a>
                              <a href={'/service'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Services</div>
                                </div>
                              </a>
                              <a href={'/about'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>About Us</div>
                                </div>
                              </a>
                              <a href={'/contact'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Contact Us</div>
                                </div>
                              </a>
                              <a
                                href={'/tracking'}
                                aria-current={'page'}
                                className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block w--current'}
                              >
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Track Shipment</div>
                                </div>
                              </a>
                              <a href={'/blog'} className={'menu-link w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9 w-inline-block'}>
                                <div className={'link-wrap navbar w-variant-552e180e-3ba9-9b6e-a363-88192d8721a9'}>
                                  <div className={'text-sm'}>Blog</div>
                                </div>
                              </a>
                            </div>
                            <a href={'/contact'} className={'htx-mobile-quote-btn'}>
                              Get Quote
                            </a>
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

      {/* Original Haultrex Webflow Tracking Hero */}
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
                  'Commercial cargo aircraft on the tarmac at dawn surrounded by ground support equipment and freight containers'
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
                      Enter your Haultrex reference to review live status, current location, route checkpoints, and waybill details.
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
                        placeholder={'Enter tracking number (e.g. HTX-482910)'}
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
                      <span>Contact Haultrex</span>
                      <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Tracking Workspace Below Hero */}
      <main
        className={'main-section htx-tracking-main-section'}
        aria-label={'Shipment tracking workspace'}
      >
        <div className={'htx-page-main'}>
          <section className={'htx-tracking-workspace'} aria-label={'Shipment tracking'}>
            {/* Column 1: Shipment Overview + Shipment Progress + Dispatch Help */}
            <div className={'htx-tracking-column htx-tracking-column-overview'}>
              <div
                className={`htx-tracking-overview${matchedShipment || searchedCode ? ' has-result' : ''}`}
              >
                {!searchedCode && (
                  <div className={'htx-tracking-panel-empty'}>
                    <span className={'htx-tracking-empty-mark'} aria-hidden={'true'} />
                    <p>Shipment status and progress will appear here after you search.</p>
                  </div>
                )}

                {searchedCode && !matchedShipment && (
                  <div className={'htx-track-result htx-track-result-empty'} aria-live={'polite'}>
                    <h2>No shipment found</h2>
                    <p>
                      Check the reference and try again. If it still does not appear, contact
                      Haultrex for help.
                    </p>
                  </div>
                )}

                {matchedShipment && (
                  <article className={'htx-track-result'} aria-live={'polite'}>
                    <header className={'htx-track-result-head'}>
                      <div>
                        <p className={'htx-page-eyebrow'}>Tracking reference</p>
                        <h2>{matchedShipment.tracking}</h2>
                      </div>
                      <span
                        className={'htx-tracking-status'}
                        data-state={normalizedStatus(matchedShipment.status).replaceAll(' ', '-')}
                      >
                        {matchedShipment.status}
                      </span>
                    </header>

                    <div className={'htx-track-route'}>
                      <div>
                        <span>Origin</span>
                        <strong>{fromPlace}</strong>
                      </div>
                      <span className={'htx-track-route-arrow'} aria-hidden={'true'}>
                        &rarr;
                      </span>
                      <div>
                        <span>Destination</span>
                        <strong>{toPlace}</strong>
                      </div>
                      {latestLocationDisplay && (
                        <div>
                          <span>Latest location</span>
                          <strong>{latestLocationDisplay}</strong>
                        </div>
                      )}
                      {hasDate(matchedShipment.estimated) && (
                        <div>
                          <span>Estimated delivery</span>
                          <strong>{dateLabel(matchedShipment.estimated)}</strong>
                        </div>
                      )}
                    </div>

                    <section
                      className={'htx-track-progress-section'}
                      aria-label={'Shipment progress'}
                    >
                      <div className={'htx-track-progress-head'}>
                        <h3>Shipment progress</h3>
                        <span
                          className={'htx-track-progress-metric'}
                          data-tone={progressMeta.tone}
                        >
                          {progressMeta.pct}% &middot; Stage{' '}
                          {progressMeta.delivered
                            ? progressSteps.length
                            : Math.min(progressIndex + 1, progressSteps.length)}{' '}
                          of {progressSteps.length}
                        </span>
                      </div>
                      <div
                        className={'htx-progress-meter'}
                        role={'progressbar'}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={progressMeta.pct}
                        aria-label={'Shipment completion percentage'}
                      >
                        <div
                          key={`${matchedShipment.id}-${progressMeta.pct}`}
                          className={'htx-progress-meter-fill'}
                          data-tone={progressMeta.tone}
                          data-active={progressMeta.delivered ? 'false' : 'true'}
                          style={{ '--progress-width': `${progressMeta.pct}%` } as React.CSSProperties}
                        />
                      </div>
                      <ol
                        className={'htx-track-progress'}
                        style={{ '--steps-count': progressSteps.length } as React.CSSProperties}
                      >
                        {progressSteps.map((step, index) => {
                          const state = getStageState(index);
                          const isAttention =
                            state === 'current' &&
                            (index === customsIdx || progressMeta.isAttention);
                          return (
                            <li
                              key={step.key}
                              className={'htx-track-progress-step'}
                              data-state={state}
                              data-attention={isAttention ? 'true' : undefined}
                            >
                              <span className={'htx-track-progress-mark'} aria-hidden={'true'}>
                                <span className={'htx-live-icon'}>
                                  {state === 'complete' ? (
                                    <Check size={16} strokeWidth={2.5} />
                                  ) : (
                                    renderStageIcon(step.icon, matchedShipment.mode || '', 17)
                                  )}
                                </span>
                              </span>
                              <span className={'htx-track-progress-label'}>{step.label}</span>
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  </article>
                )}
              </div>

              <section className={'htx-tracking-help-card'} aria-label={'Dispatch support'}>
                <p className={'htx-page-eyebrow'}>Shipment lookup</p>
                <h3>Need help with your shipment?</h3>
                <p>
                  Enter your Haultrex reference above to review real-time status, or contact our
                  dispatch team for waybill, customs, or delivery coordination.
                </p>
                <a className={'htx-tracking-button'} href={'/contact'}>
                  <span>Contact Haultrex</span>
                  <ArrowRight size={15} strokeWidth={2} aria-hidden={'true'} />
                </a>
              </section>
            </div>

            {/* Column 2: Stopover + Shipment Route (Mapbox) + Recent Updates */}
            <div className={'htx-tracking-column htx-tracking-column-route'}>
              {matchedShipment && stopoverPlace && (
                <div className={'htx-tracking-stopover-wrap htx-live-extras'}>
                  <article className={'htx-live-card htx-live-stopover'}>
                    <header className={'htx-live-card-head'}>
                      <span className={'htx-live-stopover-badge'} aria-hidden={'true'}>
                        {renderStageIcon('stopover', matchedShipment.mode || '', 22)}
                      </span>
                      <div>
                        <h3>Stopover point</h3>
                        <p>Your shipment passes through this intermediate location.</p>
                      </div>
                    </header>
                    <dl className={'htx-live-details'}>
                      <div>
                        <dt>Location</dt>
                        <dd>{stopoverPlace}</dd>
                      </div>
                      <div>
                        <dt>Status</dt>
                        <dd>
                          {normalizedStatus(matchedShipment.status) === 'stopover'
                            ? 'Currently at stopover'
                            : stopoverVisited
                              ? 'Stopover completed'
                              : 'Stopover planned'}
                        </dd>
                      </div>
                    </dl>
                    <p className={'htx-live-note'}>
                      Your shipment is processed at this location on its way to the final
                      destination.
                    </p>
                  </article>
                </div>
              )}

              <section className={'htx-tracking-map-panel'} aria-labelledby={'tracking-map-title'}>
                <div className={'htx-tracking-panel-heading'}>
                  <div>
                    <p className={'htx-page-eyebrow'}>Route overview</p>
                    <h2 id={'tracking-map-title'}>Shipment route</h2>
                  </div>
                  <span className={'htx-map-caption'}>Map view</span>
                </div>
                {matchedShipment ? (
                  <Suspense
                    fallback={
                      <div className={'htx-tracking-map htx-live-map'} aria-live={'polite'}>
                        <div className={'htx-map-placeholder'} aria-hidden={'true'}>
                          <span className={'htx-map-route-line'} />
                          <span className={'htx-map-pin htx-map-pin-start'} />
                          <span className={'htx-map-pin htx-map-pin-end'} />
                          <span className={'htx-map-placeholder-copy'}>
                            Loading the shipment route…
                          </span>
                        </div>
                      </div>
                    }
                  >
                    <ShipmentRouteMap shipment={matchedShipment} updates={matchedUpdates} />
                  </Suspense>
                ) : (
                  <div
                    className={'htx-tracking-map htx-live-map'}
                    aria-label={'Shipment route map will appear after a tracking reference is entered'}
                    aria-live={'polite'}
                  >
                    <div className={'htx-map-placeholder'} aria-hidden={'true'}>
                      <span className={'htx-map-route-line'} />
                      <span className={'htx-map-pin htx-map-pin-start'} />
                      <span className={'htx-map-pin htx-map-pin-end'} />
                      <span className={'htx-map-placeholder-copy'}>
                        Route map appears with shipment details
                      </span>
                    </div>
                  </div>
                )}
              </section>

              <section
                className={'htx-tracking-updates-panel'}
                aria-labelledby={'tracking-updates-title'}
              >
                <div className={'htx-tracking-panel-heading'}>
                  <div>
                    <p className={'htx-page-eyebrow'}>Shipment activity</p>
                    <h2 id={'tracking-updates-title'}>Recent updates</h2>
                  </div>
                  {matchedShipment && (
                    <span
                      className={'htx-updates-live-badge'}
                      data-delivered={progressMeta.delivered ? 'true' : undefined}
                    >
                      <span className={'htx-updates-live-dot'} aria-hidden={'true'} />
                      <span>
                        {progressMeta.delivered
                          ? 'Delivered'
                          : matchedUpdates.length > 0
                            ? `${matchedUpdates.length} Live ${matchedUpdates.length === 1 ? 'update' : 'updates'}`
                            : 'Live tracking'}
                      </span>
                    </span>
                  )}
                </div>
                <div className={'htx-tracking-updates'} aria-live={'polite'}>
                  {!matchedShipment ? (
                    <p className={'htx-tracking-updates-empty'}>
                      Recorded shipment updates will appear here after you search.
                    </p>
                  ) : (
                    <>
                      {matchedUpdates.length === 0 ? (
                        <p
                          className={'htx-tracking-updates-empty'}
                          style={{ marginBottom: '1.25rem' }}
                        >
                          The shipment is on file. No location updates have been posted yet.
                        </p>
                      ) : (
                        <div className={'htx-live-feed-wrap'}>
                          <ol className={'htx-live-feed'}>
                            {matchedUpdates.map((event, idx) => {
                              const isLatest = idx === 0;
                              const evNorm = normalizedStatus(event.status);
                              const evTone =
                                evNorm === 'delivered'
                                  ? 'delivered'
                                  : ['held by customs', 'delayed', 'exception', 'failed delivery'].includes(
                                        evNorm
                                      )
                                    ? 'attention'
                                    : 'active';
                              return (
                                <li
                                  key={event.id}
                                  className={'htx-live-feed-item'}
                                  data-latest={isLatest ? 'true' : undefined}
                                  data-tone={evTone}
                                  style={{ '--feed-index': String(idx) } as React.CSSProperties}
                                >
                                  <span className={'htx-live-feed-dot'} aria-hidden={'true'} />
                                  <div className={'htx-live-feed-card'}>
                                    <div className={'htx-live-feed-head'}>
                                      <span className={'htx-live-feed-status'} data-tone={evTone}>
                                        {event.status}
                                      </span>
                                      <time dateTime={event.timestamp}>
                                        {dateTimeLabel(event.timestamp)}
                                      </time>
                                    </div>
                                    {event.location && (
                                      <p className={'htx-live-feed-location'}>
                                        <MapPin size={14} strokeWidth={2} aria-hidden={'true'} />
                                        <span>{event.location}</span>
                                      </p>
                                    )}
                                    {event.description && (
                                      <p className={'htx-live-feed-desc'}>{event.description}</p>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        </div>
                      )}

                      <div className={'htx-live-milestones-label'}>Route milestones</div>
                      <ol className={'htx-live-timeline'}>
                        {progressSteps.map((stage, index) => {
                          const state = getStageState(index);
                          const events = updatesByStage[index] ?? [];
                          const latest = events[0];
                          const earlier = events.slice(1);
                          const isAttention =
                            state === 'current' &&
                            (index === customsIdx || progressMeta.isAttention);
                          const known = state !== 'upcoming';

                          const fallbackPlace = !known
                            ? ''
                            : state === 'current' && (matchedShipment.currentLocation || '').trim()
                              ? matchedShipment.currentLocation.trim()
                              : index === 0
                                ? fromPlace
                                : index === progressSteps.length - 1
                                  ? toPlace
                                  : stage.key === 'stopover'
                                    ? stopoverPlace
                                    : '';

                          const fallbackDate = !known
                            ? null
                            : index === 0
                              ? matchedShipment.created
                              : index === 1
                                ? matchedShipment.pickup
                                : null;

                          const placeText = latest?.location || fallbackPlace;
                          const copyText = latest?.description || stage.blurb;

                          return (
                            <li
                              key={stage.key}
                              className={'htx-live-stage'}
                              data-state={state}
                              data-last={index === progressSteps.length - 1 ? 'true' : undefined}
                              data-attention={isAttention ? 'true' : undefined}
                              style={{ '--stage-index': String(index) } as React.CSSProperties}
                            >
                              <span className={'htx-live-stage-mark'} aria-hidden={'true'}>
                                <span className={'htx-live-icon'}>
                                  {state === 'complete' ? (
                                    <Check size={20} strokeWidth={2.4} />
                                  ) : (
                                    renderStageIcon(stage.icon, matchedShipment.mode || '', 21)
                                  )}
                                </span>
                              </span>

                              <div className={'htx-live-stage-body'}>
                                <div className={'htx-live-stage-head'}>
                                  <div className={'htx-live-stage-title'}>
                                    <h4>
                                      {stage.title}
                                      <span className={'htx-live-tag'} data-state={state}>
                                        {state === 'complete'
                                          ? 'Completed'
                                          : state === 'current'
                                            ? 'Current'
                                            : 'Pending'}
                                      </span>
                                    </h4>
                                    {placeText && (
                                      <p className={'htx-live-stage-place'}>
                                        <span className={'htx-live-icon'} aria-hidden={'true'}>
                                          <MapPin size={15} strokeWidth={2} />
                                        </span>
                                        <span>{placeText}</span>
                                      </p>
                                    )}
                                  </div>

                                  {latest ? (
                                    <time
                                      className={'htx-live-stage-time'}
                                      dateTime={latest.timestamp}
                                    >
                                      {dateTimeLabel(latest.timestamp)}
                                    </time>
                                  ) : fallbackDate && hasDate(fallbackDate) ? (
                                    <time className={'htx-live-stage-time'} dateTime={fallbackDate}>
                                      {dateLabel(fallbackDate)}
                                    </time>
                                  ) : null}
                                </div>

                                <p className={'htx-live-stage-copy'}>{copyText}</p>

                                {latest &&
                                  normalizedStatus(latest.status) !==
                                    normalizedStatus(stage.title) && (
                                    <p className={'htx-live-stage-status'}>{latest.status}</p>
                                  )}

                                {stage.key === 'stopover' &&
                                  normalizedStatus(matchedShipment.status) === 'stopover' &&
                                  stopoverPlace && (
                                    <p className={'htx-live-stage-note'}>
                                      Currently at stopover: {stopoverPlace}
                                    </p>
                                  )}

                                {earlier.length > 0 && (
                                  <ul className={'htx-live-stage-history'}>
                                    {earlier.map((event) => (
                                      <li key={event.id}>
                                        <span>
                                          <strong>{event.location || event.status}</strong>
                                          {event.description ? ` — ${event.description}` : ''}
                                        </span>
                                        <time>{dateTimeLabel(event.timestamp)}</time>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ol>

                      {otherUpdates.length > 0 && (
                        <section className={'htx-live-other'}>
                          <h4>Other updates</h4>
                          <ul>
                            {otherUpdates.map((event) => (
                              <li key={event.id}>
                                <div>
                                  <strong>{event.status}</strong>
                                  <span>{event.location}</span>
                                  {event.description && <p>{event.description}</p>}
                                </div>
                                <time>{dateTimeLabel(event.timestamp)}</time>
                              </li>
                            ))}
                          </ul>
                        </section>
                      )}
                    </>
                  )}
                </div>
              </section>
            </div>
          </section>

          {/* Parcel Information Card — Exact Double-Nested Panel Before FAQ (IMG_7787) */}
          {matchedShipment && (
            <section
              className={'htx-tracking-updates-panel htx-live-parcel-row'}
              aria-label={'Parcel information'}
            >
              <div className={'htx-live-extras'}>
                <article className={'htx-live-card'}>
                  <header className={'htx-live-card-head'}>
                    <span className={'htx-live-card-icon'} aria-hidden={'true'}>
                      <Package size={22} strokeWidth={2} />
                    </span>
                    <div>
                      <h3>Parcel information</h3>
                      <p>Public details about this shipment.</p>
                    </div>
                    <button
                      type={'button'}
                      className={'htx-live-print'}
                      onClick={() =>
                        printInvoice(
                          shipmentToInvoiceRecord(matchedShipment),
                          toInvoiceEvents(matchedUpdates)
                        )
                      }
                    >
                      <span className={'htx-live-icon'} aria-hidden={'true'}>
                        <Printer size={16} strokeWidth={2} />
                      </span>
                      <span>Print invoice</span>
                    </button>
                  </header>

                  <dl className={'htx-live-details'}>
                    <div>
                      <dt>Tracking reference</dt>
                      <dd>{matchedShipment.tracking}</dd>
                    </div>
                    <div>
                      <dt>Status</dt>
                      <dd>{matchedShipment.status}</dd>
                    </div>
                    {latestLocationDisplay && (
                      <div>
                        <dt>Current location</dt>
                        <dd>{latestLocationDisplay}</dd>
                      </div>
                    )}
                    {matchedShipment.mode && (
                      <div>
                        <dt>Service</dt>
                        <dd>{matchedShipment.mode}</dd>
                      </div>
                    )}
                    {matchedShipment.carrier && (
                      <div>
                        <dt>Carrier</dt>
                        <dd>{matchedShipment.carrier.toUpperCase()}</dd>
                      </div>
                    )}
                    {matchedShipment.weight && (
                      <div>
                        <dt>Weight</dt>
                        <dd>{weightText(matchedShipment.weight)}</dd>
                      </div>
                    )}
                    {hasDate(matchedShipment.created) && (
                      <div>
                        <dt>Booked</dt>
                        <dd>{dateLabel(matchedShipment.created)}</dd>
                      </div>
                    )}
                    {hasDate(matchedShipment.pickup) && (
                      <div>
                        <dt>Picked up</dt>
                        <dd>{dateLabel(matchedShipment.pickup)}</dd>
                      </div>
                    )}
                    {hasDate(matchedShipment.estimated) && (
                      <div>
                        <dt>Estimated delivery</dt>
                        <dd>{dateLabel(matchedShipment.estimated)}</dd>
                      </div>
                    )}
                  </dl>
                </article>
              </div>
            </section>
          )}

          <section className={'htx-tracking-faq'} aria-labelledby={'tracking-faq-title'}>
            <p className={'htx-page-eyebrow'}>Tracking support</p>
            <h2 id={'tracking-faq-title'}>Questions about your shipment?</h2>
            <div className={'htx-tracking-faq-list'}>
              <details>
                <summary>Where can I find my tracking reference?</summary>
                <p>
                  Use the Haultrex reference shared with you for this shipment in your booking
                  confirmation or waybill documentation.
                </p>
              </details>
              <details>
                <summary>Why can’t I see a shipment here?</summary>
                <p>
                  Check the reference for typing errors (for example, HTX-123456). Public tracking
                  displays the route and status summary once registered by operations.
                </p>
              </details>
              <details>
                <summary>How often are the updates refreshed?</summary>
                <p>
                  The page shows updates as soon as an operator records them. The route map displays
                  the recorded corridor and latest reported location in real time.
                </p>
              </details>
            </div>
          </section>

          <p className={'htx-tracking-note'}>
            Public tracking shows the route, status, and shipment details printed on the waybill
            invoice. It does not reveal internal payment records or private operations notes.
          </p>
        </div>
      </main>

      <section className={'trk-partner-cta'} aria-labelledby={'tracking-cta-title'}>
        <div className={'htx-page-main'}>
          <div className={'trk-partner-card'}>
            <div className={'trk-partner-copy'}>
              <p className={'htx-page-eyebrow'}>Your Delivery Partner</p>
              <h2 id={'tracking-cta-title'}>Partner in your global logistics journey</h2>
            </div>
            <a href={'/contact'} className={'trk-partner-btn'}>
              <span>Contact Haultrex</span>
              <ArrowRight size={17} strokeWidth={2} aria-hidden={'true'} />
            </a>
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
