import '../index.css';
import { useCallback, useEffect, useState } from 'react';
import { Navbar } from '../components/Navbar';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import {
  shipmentRepository,
  STORE_SYNC_EVENT,
  type ShipmentStoreState,
} from '../data/shipmentRepository';
import { getSupabaseClient } from '../lib/supabaseClient';
import { AdminPage } from './AdminPage';

export default function AdminShell() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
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

    void shipmentRepository.syncFromServer();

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

  const handleTrackShipment = (trackingCode: string) => {
    window.location.href = `/tracking?code=${encodeURIComponent(trackingCode)}`;
  };

  const handleSignOut = async () => {
    setAuthToken(null);
    setAdminEmail('');
    try {
      await getSupabaseClient()?.auth.signOut();
    } catch {
      // Ignore network errors on sign out
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F9F9] text-[#191919]">
      <Navbar />
      <main className="flex-1">
        {authToken ? (
          <AdminPage
            authToken={authToken}
            adminEmail={adminEmail}
            shipments={store.shipments}
            trackingUpdates={store.trackingUpdates}
            drafts={store.drafts}
            onRefreshStore={refreshStore}
            onTrackShipment={handleTrackShipment}
            onSignOut={handleSignOut}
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
