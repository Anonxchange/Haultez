import '../index.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ClipboardList, LogOut, Mail, Ship, User } from 'lucide-react';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import {
  shipmentRepository,
  STORE_SYNC_EVENT,
  type ShipmentStoreState,
} from '../data/shipmentRepository';
import { getSupabaseClient } from '../lib/supabaseClient';
import { AdminPage, type AdminTab } from './AdminPage';

export default function AdminShell() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const [store, setStore] = useState<ShipmentStoreState>(() =>
    shipmentRepository.loadAll()
  );

  const refreshStore = useCallback(() => {
    setStore(shipmentRepository.loadAll());
  }, []);

  useEffect(() => {
    const pageTitle = authToken
      ? 'Operations Admin — Haultrex Logistics'
      : 'Admin Sign In — Haultrex Logistics';
    document.title = pageTitle;
    const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute(
        'content',
        'Haultrex Logistics operations portal for managing freight shipments, tracking updates, and client dispatch notices.'
      );
    }
    document.body.className =
      'bg-[#F9F9F9] text-[#191919] antialiased selection:bg-[#EF3B24]/15 selection:text-[#C92F18]';

    if (!authToken) return;

    void shipmentRepository.syncFromServer().then(() => {
      refreshStore();
    });

    const onStoreSync = () => refreshStore();
    window.addEventListener(STORE_SYNC_EVENT, onStoreSync);
    window.addEventListener('storage', onStoreSync);

    const client = getSupabaseClient();
    const { data: authSub } = client
      ? client.auth.onAuthStateChange((event, session) => {
          if (event === 'SIGNED_OUT' || !session?.access_token) {
            setAuthToken(null);
            setAdminEmail('');
          } else if (event === 'TOKEN_REFRESHED') {
            setAuthToken(session.access_token);
          }
        })
      : { data: { subscription: null } };

    return () => {
      window.removeEventListener(STORE_SYNC_EVENT, onStoreSync);
      window.removeEventListener('storage', onStoreSync);
      authSub.subscription?.unsubscribe();
    };
  }, [authToken, refreshStore]);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  const handleTrackShipment = (trackingCode: string) => {
    window.location.href = `/tracking?code=${encodeURIComponent(trackingCode)}`;
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    setAuthToken(null);
    setAdminEmail('');
    try {
      await getSupabaseClient()?.auth.signOut();
    } catch {
      // Ignore network errors on sign out
    }
  };

  const handleSelectAdminTab = (nextTab: AdminTab) => {
    setActiveTab(nextTab);
    setAccountMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F9F9] text-[#191919]">
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-black/10">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
          <a
            href="/"
            aria-label="Haultrex Home"
            className="flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF3B24] rounded-md px-1 -ml-1"
          >
            <img
              src="/assets/webflow/media/1d4ccc47a9472f.png"
              alt="Haultrex"
              className="h-8 w-auto object-contain"
            />
          </a>

          {authToken ? (
            <div ref={menuContainerRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((open) => !open)}
                aria-label="Open admin account menu"
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="w-10 h-10 rounded-full border border-black/15 bg-white hover:border-[#191919] flex items-center justify-center text-[#191919] transition-colors cursor-pointer"
              >
                <User className="w-5 h-5" />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Operations navigation"
                  className="absolute right-0 mt-2.5 w-[290px] sm:w-[310px] rounded-2xl bg-white border border-black/10 shadow-[0_18px_48px_rgba(0,0,0,0.14)] overflow-hidden z-50"
                >
                  <div className="px-5 py-4 border-b border-black/8">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8a8a8a]">
                      Signed in as
                    </div>
                    <div
                      className="text-sm font-semibold text-[#191919] truncate mt-1"
                      title={adminEmail || 'Operations Admin'}
                    >
                      {adminEmail || 'Operations Admin'}
                    </div>
                  </div>

                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelectAdminTab('overview')}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                        activeTab === 'overview'
                          ? 'bg-[#F3F4F6] text-[#191919] font-semibold'
                          : 'text-[#191919] hover:bg-[#F9F9F9] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <ClipboardList className="w-4 h-4 text-[#616161]" />
                        <span>Overview</span>
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelectAdminTab('shipments')}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                        activeTab === 'shipments'
                          ? 'bg-[#F3F4F6] text-[#191919] font-semibold'
                          : 'text-[#191919] hover:bg-[#F9F9F9] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Ship className="w-4 h-4 text-[#616161]" />
                        <span>Shipments</span>
                      </span>
                      <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-[#F3F4F6] text-xs font-semibold text-[#616161] tabular-nums">
                        {store.shipments.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelectAdminTab('emails')}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                        activeTab === 'emails'
                          ? 'bg-[#F3F4F6] text-[#191919] font-semibold'
                          : 'text-[#191919] hover:bg-[#F9F9F9] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Mail className="w-4 h-4 text-[#616161]" />
                        <span>Customer emails</span>
                      </span>
                      <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-[#F3F4F6] text-xs font-semibold text-[#616161] tabular-nums">
                        {store.drafts.length}
                      </span>
                    </button>
                  </div>

                  <div className="p-2 border-t border-black/8">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
                      className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#C92F18] hover:bg-[#FBE7E3]/60 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <a
              href="/"
              className="text-xs font-semibold text-[#616161] hover:text-[#191919] transition-colors"
            >
              Return to site
            </a>
          )}
        </div>
      </header>

      <main className="flex-1">
        {authToken ? (
          <AdminPage
            authToken={authToken}
            adminEmail={adminEmail}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            shipments={store.shipments}
            trackingUpdates={store.trackingUpdates}
            drafts={store.drafts}
            onRefreshStore={refreshStore}
            onTrackShipment={handleTrackShipment}
            onSignOut={() => void handleSignOut()}
          />
        ) : (
          <AdminAuthGate
            onAuthenticated={({ token, email }) => {
              setAuthToken(token);
              setAdminEmail(email);
            }}
          />
        )}
      </main>
    </div>
  );
}
