// ABOUTME: App shell: bootstrap, onboarding gate, dashboard navigation, language switch and live city polling.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity as ActivityIcon, Bot, CircleAlert, Crown, Heart, Languages, LibraryBig, Map as MapIcon, ShoppingBag,
} from 'lucide-react';
import type { CityState, ProductView } from '../contracts/domain';
import { api, type MeResponse, type ProductsResponse } from './api';
import { useI18n, type Lang } from './i18n';
import { Onboarding } from './Onboarding';
import { CityMap } from './CityMap';
import { TwinPanel } from './TwinPanel';
import { Matches } from './Matches';
import { Activity } from './Activity';
import { Commerce } from './Commerce';
import { Library } from './Library';

type View = 'city' | 'twin' | 'matches' | 'library' | 'activity' | 'commerce';

const POLL_MS = 2500;

function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const options: Array<{ value: Lang; label: string }> = [
    { value: 'en', label: 'EN' },
    { value: 'zh', label: '中文' },
  ];
  return (
    <div className="lang-switch" role="group" aria-label={t('app.switchLang')}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`lang-option ${lang === option.value ? 'lang-option-active' : ''}`}
          aria-pressed={lang === option.value}
          onClick={() => setLang(option.value)}
        >
          {option.label}
        </button>
      ))}
      <Languages size={14} aria-hidden="true" className="lang-icon" />
    </div>
  );
}

export function App() {
  const { t, lang, enumLabel, productName } = useI18n();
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
        if (!cancelled) setBootError(error instanceof Error ? error.message : t('app.bootFailed'));
      }
    })();
    return () => { cancelled = true; };
  }, [reloadMe, refreshCity, reloadProducts, t]);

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
    const product = products.find((item) => item.productId === me.agent?.equippedAssetId);
    return product ? productName(product.productId, product.name) : null;
  }, [me, products, productName]);

  if (bootError) {
    return (
      <main className="app-shell">
        <div className="empty-state">
          <CircleAlert size={28} aria-hidden="true" />
          <p>{bootError}</p>
          <button type="button" className="secondary-button" onClick={() => window.location.reload()}>{t('app.reload')}</button>
        </div>
      </main>
    );
  }
  if (!me) {
    return (
      <main className="app-shell">
        <div className="loading-state"><Bot size={26} className="gentle-bounce" aria-hidden="true" /> {t('app.waking')}</div>
      </main>
    );
  }
  if (!me.agent) {
    return (
      <main className="app-shell" data-test-id="workbench-preview-ready">
        <LanguageSwitcher />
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
            <strong>{t('app.brandTitle')}</strong>
            <span className={lang === 'zh' ? 'brand-sub brand-sub-name' : 'brand-sub'}>{t('app.brandSub')}</span>
          </div>
        </div>
        <LanguageSwitcher />
        <nav className="nav-list" aria-label={t('app.mainNav')}>
          <NavButton icon={<MapIcon size={18} />} label={t('app.navCity')} active={view === 'city'} onClick={() => setView('city')} />
          <NavButton icon={<Bot size={18} />} label={t('app.navTwin')} active={view === 'twin'} onClick={() => setView('twin')} />
          <NavButton icon={<Heart size={18} />} label={t('app.navMatches')} active={view === 'matches'} onClick={() => setView('matches')} />
          <NavButton icon={<LibraryBig size={18} />} label={t('app.navLibrary')} active={view === 'library'} onClick={() => setView('library')} />
          <NavButton icon={<ActivityIcon size={18} />} label={t('app.navActivity')} active={view === 'activity'} onClick={() => setView('activity')} />
          <NavButton icon={<ShoppingBag size={18} />} label={t('app.navCommerce')} active={view === 'commerce'} onClick={() => setView('commerce')} />
        </nav>
        <div className="sidebar-footer">
          <span className={`live-dot ${city?.running ? 'live-on' : ''}`} aria-hidden="true" />
          <span className="muted small">{city?.running ? t('app.simLive') : t('app.simPaused')}</span>
          {isVip && <span className="vip-badge"><Crown size={13} aria-hidden="true" /> {t('app.vipBadge', { plan: enumLabel('vipTier', me.user.vipTier) })}</span>}
        </div>
      </aside>

      <section className="content" aria-live="polite">
        {view === 'city' && <CityMap state={city} onTick={handleTick} ticking={ticking} />}
        {view === 'twin' && <TwinPanel me={me} city={city} equippedName={equippedName} onChanged={() => { void reloadMe(); void reloadProducts(); }} />}
        {view === 'matches' && <Matches isVip={isVip} onOpenVip={() => setView('commerce')} />}
        {view === 'library' && <Library onOpenMarket={() => setView('commerce')} />}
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
