// ABOUTME: Marketplace, VIP membership and B2B business partners with mock Waffo × Pancake checkout.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck, Check, Crown, LoaderCircle, Lock, Megaphone, ShoppingBag, Sparkles, Star, Store, Ticket, X,
} from 'lucide-react';
import { type BusinessView, type CheckoutSession, type ProductView, type UserProfileView } from '../contracts/domain';
import { api, type BusinessesResponse, type ProductsResponse } from './api';
import { useI18n } from './i18n';

type CommerceTab = 'market' | 'vip' | 'partners';

interface CommerceProps {
  user: UserProfileView;
  onChanged: () => void;
}

export function Commerce({ user, onChanged }: CommerceProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<CommerceTab>('market');
  return (
    <div className="commerce-view">
      <div className="segmented" role="tablist" aria-label={t('commerce.sectionsAria')}>
        <button type="button" role="tab" aria-selected={tab === 'market'}
          className={tab === 'market' ? 'segment-on' : ''} onClick={() => setTab('market')}>
          <ShoppingBag size={16} aria-hidden="true" /> {t('commerce.tabMarket')}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'vip'}
          className={tab === 'vip' ? 'segment-on' : ''} onClick={() => setTab('vip')}>
          <Crown size={16} aria-hidden="true" /> {t('commerce.tabVip')}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'partners'}
          className={tab === 'partners' ? 'segment-on' : ''} onClick={() => setTab('partners')}>
          <Store size={16} aria-hidden="true" /> {t('commerce.tabPartners')}
        </button>
      </div>
      {tab === 'market' && <Marketplace onChanged={onChanged} />}
      {tab === 'vip' && <VipMembership user={user} onChanged={onChanged} />}
      {tab === 'partners' && <BusinessPartners />}
    </div>
  );
}

const CATEGORY_FILTERS = ['all', 'skin', 'clothing', 'accessory', 'decoration', 'theme', 'vip', 'business'];

function Marketplace({ onChanged }: { onChanged: () => void }) {
  const { t, enumLabel, productName } = useI18n();
  const [products, setProducts] = useState<ProductView[]>([]);
  const [filter, setFilter] = useState('all');
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const response = await api.get<ProductsResponse>('/api/products');
      setProducts(response.products);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(
    () => products.filter((product) => filter === 'all' || product.category === filter),
    [products, filter],
  );

  if (failed) {
    return (
      <div className="empty-state">
        <p>{t('commerce.marketFailed')}</p>
        <button type="button" className="secondary-button" onClick={load}>{t('common.retry')}</button>
      </div>
    );
  }

  return (
    <div>
      <div className="filter-row">
        {CATEGORY_FILTERS.map((category) => (
          <button key={category} type="button"
            className={`chip ${filter === category ? 'chip-on' : ''}`}
            onClick={() => setFilter(category)}>{enumLabel('category', category)}</button>
        ))}
      </div>
      <p className="muted small fairness-note">
        <BadgeCheck size={14} aria-hidden="true" /> {t('commerce.fairnessMarket')}
      </p>
      <div className="product-grid">
        {visible.map((product) => (
          <ProductCard key={product.productId} product={product} onBuy={() => void startCheckout(product, setCheckout)} onChanged={() => { void load(); onChanged(); }} />
        ))}
        {visible.length === 0 && <p className="muted">{t('commerce.emptyCategory')}</p>}
      </div>
      {checkout && (
        <CheckoutModal session={checkout} productId={checkout.productId} fallback={t('commerce.itemFallback')}
          onClose={() => setCheckout(null)}
          onPaid={() => { setCheckout(null); void load(); onChanged(); }} />
      )}
    </div>
  );
}

async function startCheckout(product: ProductView, setter: (session: CheckoutSession) => void) {
  const session = await api.post<CheckoutSession>('/api/checkout', { productId: product.productId });
  setter(session);
}

function ProductCard({ product, onBuy, onChanged }: {
  product: ProductView; onBuy: () => void; onChanged: () => void;
}) {
  const { t, enumLabel, productName, productDescription, price } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggleEquip() {
    setBusy(true);
    setError('');
    try {
      const me = await api.get<{ agent: { agentId: string } | null }>('/api/me');
      if (!me.agent) throw new Error(t('commerce.equipNeedTwin'));
      await api.post(`/api/agents/${me.agent.agentId}/equip`, {
        productId: product.equipped ? null : product.productId,
      });
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('commerce.equipFailed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card product-card" style={{ '--product': product.color } as React.CSSProperties}>
      <div className="product-icon" aria-hidden="true">{product.icon}</div>
      <div className="product-head">
        <strong>{productName(product.productId, product.name)}</strong>
        <span className={`rarity rarity-${product.rarity}`}>{enumLabel('rarity', product.rarity)}</span>
      </div>
      <p className="muted small">{productDescription(product.productId, product.description)}</p>
      <div className="product-foot">
        <span className="price">{price(product.priceCents, product.currency)}</span>
        {product.owned ? (
          product.kind === 'cosmetic'
            ? (
              <button type="button" className="secondary-button compact" disabled={busy} onClick={toggleEquip}>
                {product.equipped ? <><Check size={14} aria-hidden="true" /> {t('commerce.equipped')}</> : t('commerce.equip')}
              </button>
            )
            : <span className="owned-tag"><BadgeCheck size={14} aria-hidden="true" /> {t('commerce.owned')}</span>
        ) : (
          <button type="button" className="primary-button compact" disabled={busy} onClick={onBuy}>
            <ShoppingBag size={14} aria-hidden="true" /> {t('commerce.buy')}
          </button>
        )}
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
    </article>
  );
}

function CheckoutModal({ session, productId, fallback, onClose, onPaid }: {
  session: CheckoutSession; productId: string | null; fallback: string; onClose: () => void; onPaid: () => void;
}) {
  const { t, productName, price } = useI18n();
  const [stage, setStage] = useState<'checkout' | 'processing' | 'done'>('checkout');
  const [error, setError] = useState('');

  async function pay() {
    setStage('processing');
    setError('');
    try {
      // Demo stand-in for the provider redirect; server re-verifies the token before activating anything.
      const result = await api.post<{ status: string }>(`/api/checkout/${session.orderId}/mock-confirm`, {
        token: session.mockPayToken,
      });
      if (result.status === 'paid') setStage('done');
      else throw new Error(t('commerce.payNotVerified'));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('commerce.payFailed'));
      setStage('checkout');
    }
  }

  return (
    <div className="modal-backdrop" onClick={stage === 'processing' ? undefined : onClose}>
      <div className="modal-card checkout-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h2><Store size={18} aria-hidden="true" /> {t('commerce.checkoutTitle')}</h2>
          {stage !== 'processing' && (
            <button type="button" className="icon-button" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
          )}
        </header>
        <div className="modal-body">
          <div className="checkout-summary">
            <span className="muted">{t('commerce.order')}</span>
            <strong>{session.orderId}</strong>
            <span className="muted">{t('commerce.item')}</span>
            <strong>{productId ? productName(productId, fallback) : fallback}</strong>
            <span className="muted">{t('commerce.amount')}</span>
            <strong className="price">{price(session.amountCents, session.currency)}</strong>
            <span className="muted">{t('commerce.provider')}</span>
            <strong>{session.provider} {t('commerce.mockAdapter')}</strong>
          </div>
          <ol className="flow-steps">
            <li className="flow-done">{t('commerce.flow1')}</li>
            <li className={stage === 'checkout' ? 'flow-active' : 'flow-done'}>{t('commerce.flow2')}</li>
            <li className={stage === 'done' ? 'flow-done' : ''}>{t('commerce.flow3')}</li>
          </ol>
          <p className="muted small">
            <Lock size={13} aria-hidden="true" /> {t('commerce.checkoutNote')}
          </p>
          {error && <p className="error-text" role="alert">{error}</p>}
          {stage === 'done' ? (
            <div className="success-box">
              <BadgeCheck size={26} aria-hidden="true" />
              <strong>{t('commerce.payDone')}</strong>
              <button type="button" className="primary-button" onClick={onPaid}>{t('commerce.continue')}</button>
            </div>
          ) : (
            <button type="button" className="primary-button wide" disabled={stage === 'processing'} onClick={pay}>
              {stage === 'processing'
                ? <><LoaderCircle size={16} className="spin" aria-hidden="true" /> {t('commerce.verifying')}</>
                : t('commerce.payButton')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const FREE_FEATURE_KEYS = ['commerce.freeFeature1', 'commerce.freeFeature2', 'commerce.freeFeature3', 'commerce.freeFeature4', 'commerce.freeFeature5'] as const;
const VIP_FEATURE_KEYS = ['commerce.vipFeature1', 'commerce.vipFeature2', 'commerce.vipFeature3', 'commerce.vipFeature4', 'commerce.vipFeature5', 'commerce.vipFeature6'] as const;

function VipMembership({ user, onChanged }: { user: UserProfileView; onChanged: () => void }) {
  const { t, enumLabel, price } = useI18n();  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
  const [products, setProducts] = useState<ProductView[]>([]);

  useEffect(() => {
    void api.get<ProductsResponse>('/api/products').then((response) => setProducts(response.products)).catch(() => setProducts([]));
  }, []);

  const vipProducts = products.filter((product) => product.kind === 'vip_lifetime' || product.kind === 'vip_monthly');

  return (
    <div className="vip-view">
      <section className="card vip-status-card">
        <Crown size={22} aria-hidden="true" />
        <div>
          <h3 className="card-title">{t('commerce.currentPlan', { plan: enumLabel('vipTier', user.vipTier) })}</h3>
          <p className="muted small">
            {user.vipExpiresAt
              ? t('commerce.renews', { date: new Date(user.vipExpiresAt).toLocaleDateString() })
              : t('commerce.freeForever')}
          </p>
        </div>
      </section>

      <div className="plan-grid">
        <section className="card plan-card">
          <h3>{t('commerce.freePlan')}</h3>
          <p className="plan-price">$0</p>
          <ul className="plan-list">
            {FREE_FEATURE_KEYS.map((key) => <li key={key}><Check size={14} aria-hidden="true" /> {t(key)}</li>)}
          </ul>
        </section>
        {vipProducts.map((product) => (
          <section key={product.productId} className={`card plan-card plan-vip ${product.rarity === 'exclusive' ? 'plan-featured' : ''}`}>
            {product.rarity === 'exclusive' && <span className="featured-ribbon">{t('commerce.bestValue')}</span>}
            <h3>{product.kind === 'vip_lifetime' ? t('commerce.lifetimeVip') : t('commerce.monthlyVip')}</h3>
            <p className="plan-price">{price(product.priceCents, product.currency)}
              {product.kind === 'vip_monthly' && <span className="plan-period">{t('commerce.perMonth')}</span>}
            </p>
            <ul className="plan-list">
              {VIP_FEATURE_KEYS.map((key) => <li key={key}><Star size={14} aria-hidden="true" /> {t(key)}</li>)}
            </ul>
            <button type="button" className="primary-button wide" disabled={product.owned}
              onClick={() => void api.post<CheckoutSession>('/api/checkout', { productId: product.productId }).then(setCheckout)}>
              {product.owned ? t('commerce.activeAccount') : product.kind === 'vip_lifetime' ? t('commerce.getLifetime') : t('commerce.startMonthly')}
            </button>
          </section>
        ))}
      </div>
      <p className="muted small fairness-note">
        <BadgeCheck size={14} aria-hidden="true" /> {t('commerce.vipFairness')}
      </p>
      {checkout && (
        <CheckoutModal session={checkout} productId={checkout.productId} fallback={t('commerce.vipFallback')}
          onClose={() => setCheckout(null)}
          onPaid={() => { setCheckout(null); onChanged(); }} />
      )}
    </div>
  );
}

function BusinessPartners() {
  const { t, agentName, businessName, businessDescription, sponsorLabelText, businessPersona, eventTitle, eventWhen, eventDetail, couponTitle, couponDetail } = useI18n();
  const [businesses, setBusinesses] = useState<BusinessView[]>([]);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const response = await api.get<BusinessesResponse>('/api/businesses');
      setBusinesses(response.businesses);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (failed) {
    return (
      <div className="empty-state">
        <p>{t('commerce.partnersFailed')}</p>
        <button type="button" className="secondary-button" onClick={load}>{t('common.retry')}</button>
      </div>
    );
  }

  return (
    <div className="partner-view">
      <p className="muted small fairness-note">
        <Megaphone size={14} aria-hidden="true" /> {t('commerce.partnerNote')}
      </p>
      <div className="partner-grid">
        {businesses.map((business) => (
          <article key={business.businessId} className="card partner-card">
            <div className="partner-head">
              <h3>{businessName(business.businessId, business.name)}</h3>
              <span className="sponsor-label">{sponsorLabelText(business.sponsorLabel)}</span>
            </div>
            <p className="muted small">{businessDescription(business.businessId, business.description)}</p>
            <div className="business-agent">
              <Sparkles size={15} aria-hidden="true" />
              <div>
                <strong>{agentName(business.agentName)}</strong>
                <p className="muted small">{businessPersona(business.businessId, business.agentPersona)}</p>
              </div>
            </div>
            <h4 className="mini-title"><Ticket size={14} aria-hidden="true" /> {t('commerce.upcomingEvents')}</h4>
            <ul className="event-list">
              {business.events.map((event) => (
                <li key={event.title}>
                  <strong>{eventTitle(business.businessId, event.title)}</strong>
                  <span className="muted small">{eventWhen(business.businessId, event.title)}</span>
                  <span className="small">{eventDetail(business.businessId, event.title)}</span>
                </li>
              ))}
            </ul>
            <h4 className="mini-title">{t('commerce.coupons')}</h4>
            <div className="coupon-list">
              {business.coupons.map((coupon) => (
                <div key={coupon.code} className="coupon">
                  <code>{coupon.code}</code>
                  <div><strong>{couponTitle(business.businessId, coupon.code, coupon.title)}</strong><p className="muted small">{couponDetail(business.businessId, coupon.code, coupon.detail)}</p></div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
