// ABOUTME: App shell: bootstrap, onboarding gate, dashboard navigation and live city polling.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity as ActivityIcon, Bot, CircleAlert, Crown, Heart, Map as MapIcon, ShoppingBag,
} from 'lucide-react';
import type { CityState, ProductView } from '../contracts/domain';
import { api, type MeResponse, type ProductsResponse } from './api';
import { Onboarding } from './Onboarding';
import { CityMap } from './CityMap';
import { TwinPanel } from './TwinPanel';
import { Matches } from './Matches';
import { Activity } from './Activity';
import { Commerce } from './Commerce';

type View = 'city' | 'twin' | 'matches' | 'activity' | 'commerce';

const POLL_MS = 2500;

export function App() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [city, setCity] = useState<CityState | null>(null);
  const [products, setProducts] = useState<ProductView[]>([]);
  const [view, setView] = useState<View>('city');
  const [ticking, setTicking] = useState(false);
  const [bootError, setBootError] = useState('');

  const reloadMe = useCallback(async () => {
    const profile = await api.get<MeResponse>('/api/me');
    setMe(profile);
    return profile;
  }, []);

  const refreshCity = useCallback(async () => {
    try {
      setCity(await api.get<CityState>('/api/city/state'));
    } catch {
      // Transient poll failures keep the last visible snapshot.
    }
  }, []);

  const reloadProducts = useCallback(async () => {
    try {
      const response = await api.get<ProductsResponse>('/api/products');
      setProducts(response.products);
    } catch {
      setProducts([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const profile = await reloadMe();
        if (cancelled) return;
        if (profile.agent) {
          await Promise.all([refreshCity(), reloadProducts()]);
        }
      } catch (error) {
        if (!cancelled) setBootError(error instanceof Error ? error.message : 'Failed to start the app.');
      }
    })();
    return () => { cancelled = true; };
  }, [reloadMe, refreshCity, reloadProducts]);

  useEffect(() => {
    if (!me?.agent) return;
    const timer = setInterval(() => void refreshCity(), POLL_MS);
    return () => clearInterval(timer);
  }, [me?.agent, refreshCity]);

  const handleCreated = useCallback(async () => {
    await reloadMe();
    await Promise.all([refreshCity(), reloadProducts()]);
    setView('city');
  }, [reloadMe, refreshCity, reloadProducts]);

  const handleTick = useCallback(async () => {
    setTicking(true);
    try {
      await api.post('/api/sim/tick');
      await refreshCity();
    } finally {
      setTicking(false);
    }
  }, [refreshCity]);

  const equippedName = useMemo(() => {
    if (!me?.agent?.equippedAssetId) return null;
    return products.find((product) => product.productId === me.agent?.equippedAssetId)?.name ?? null;
  }, [me, products]);

  if (bootError) {
    return (
      <main className="app-shell">
        <div className="empty-state">
          <CircleAlert size={28} aria-hidden="true" />
          <p>{bootError}</p>
          <button type="button" className="secondary-button" onClick={() => window.location.reload()}>Reload</button>
        </div>
      </main>
    );
  }
  if (!me) {
    return (
      <main className="app-shell">
        <div className="loading-state"><Bot size={26} className="gentle-bounce" aria-hidden="true" /> Waking up the city…</div>
      </main>
    );
  }
  if (!me.agent) {
    return (
      <main className="app-shell" data-test-id="workbench-preview-ready">
        <Onboarding onCreated={handleCreated} />
      </main>
    );
  }

  const isVip = me.user.vipTier !== 'free';

  return (
    <main className="app-shell dashboard" data-test-id="workbench-preview-ready">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">🏙️</span>
          <div>
            <strong>Agent-Networking</strong>
            <span className="brand-sub">digital twin city</span>
          </div>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          <NavButton icon={<MapIcon size={18} />} label="Social World" active={view === 'city'} onClick={() => setView('city')} />
          <NavButton icon={<Bot size={18} />} label="My Digital Twin" active={view === 'twin'} onClick={() => setView('twin')} />
          <NavButton icon={<Heart size={18} />} label="My Matches" active={view === 'matches'} onClick={() => setView('matches')} />
          <NavButton icon={<ActivityIcon size={18} />} label="Social Activity" active={view === 'activity'} onClick={() => setView('activity')} />
          <NavButton icon={<ShoppingBag size={18} />} label="Market & VIP" active={view === 'commerce'} onClick={() => setView('commerce')} />
        </nav>
        <div className="sidebar-footer">
          <span className={`live-dot ${city?.running ? 'live-on' : ''}`} aria-hidden="true" />
          <span className="muted small">{city?.running ? 'Simulation live' : 'Simulation paused'}</span>
          {isVip && <span className="vip-badge"><Crown size={13} aria-hidden="true" /> {me.user.vipTier} VIP</span>}
        </div>
      </aside>

      <section className="content" aria-live="polite">
        {view === 'city' && <CityMap state={city} onTick={handleTick} ticking={ticking} />}
        {view === 'twin' && <TwinPanel me={me} city={city} equippedName={equippedName} onChanged={() => { void reloadMe(); void reloadProducts(); }} />}
        {view === 'matches' && <Matches isVip={isVip} onOpenVip={() => setView('commerce')} />}
        {view === 'activity' && <Activity />}
        {view === 'commerce' && <Commerce user={me.user} onChanged={() => { void reloadMe(); void reloadProducts(); }} />}
      </section>
    </main>
  );
}

function NavButton({ icon, label, active, onClick }: {
  icon: React.ReactNode; label: string; active: boolean; onClick: () => void;
}) {
  return (
    <button type="button" className={`nav-button ${active ? 'nav-active' : ''}`} aria-current={active ? 'page' : undefined} onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}
