// ABOUTME: Marketplace, VIP membership and B2B business partners with mock Waffo × Pancake checkout.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck, Check, Crown, LoaderCircle, Lock, Megaphone, ShoppingBag, Sparkles, Star, Store, Ticket, X,
} from 'lucide-react';
import { formatPrice, type BusinessView, type CheckoutSession, type ProductView, type UserProfileView } from '../contracts/domain';
import { api, type BusinessesResponse, type ProductsResponse } from './api';

type CommerceTab = 'market' | 'vip' | 'partners';

interface CommerceProps {
  user: UserProfileView;
  onChanged: () => void;
}

export function Commerce({ user, onChanged }: CommerceProps) {
  const [tab, setTab] = useState<CommerceTab>('market');
  return (
    <div className="commerce-view">
      <div className="segmented" role="tablist" aria-label="Commerce sections">
        <button type="button" role="tab" aria-selected={tab === 'market'}
          className={tab === 'market' ? 'segment-on' : ''} onClick={() => setTab('market')}>
          <ShoppingBag size={16} aria-hidden="true" /> Marketplace
        </button>
        <button type="button" role="tab" aria-selected={tab === 'vip'}
          className={tab === 'vip' ? 'segment-on' : ''} onClick={() => setTab('vip')}>
          <Crown size={16} aria-hidden="true" /> VIP membership
        </button>
        <button type="button" role="tab" aria-selected={tab === 'partners'}
          className={tab === 'partners' ? 'segment-on' : ''} onClick={() => setTab('partners')}>
          <Store size={16} aria-hidden="true" /> Business partners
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
        <p>Marketplace could not be loaded.</p>
        <button type="button" className="secondary-button" onClick={load}>Retry</button>
      </div>
    );
  }

  return (
    <div>
      <div className="filter-row">
        {CATEGORY_FILTERS.map((category) => (
          <button key={category} type="button"
            className={`chip ${filter === category ? 'chip-on' : ''}`}
            onClick={() => setFilter(category)}>{category}</button>
        ))}
      </div>
      <p className="muted small fairness-note">
        <BadgeCheck size={14} aria-hidden="true" /> Every item is cosmetic or service-based. Nothing here changes compatibility scores or rankings.
      </p>
      <div className="product-grid">
        {visible.map((product) => (
          <ProductCard key={product.productId} product={product} onBuy={() => void startCheckout(product, setCheckout)} onChanged={() => { void load(); onChanged(); }} />
        ))}
        {visible.length === 0 && <p className="muted">No products in this category yet.</p>}
      </div>
      {checkout && (
        <CheckoutModal session={checkout} productName={products.find((p) => p.productId === checkout.productId)?.name ?? 'Item'}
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggleEquip() {
    setBusy(true);
    setError('');
    try {
      const me = await api.get<{ agent: { agentId: string } | null }>('/api/me');
      if (!me.agent) throw new Error('Create your twin before equipping items.');
      await api.post(`/api/agents/${me.agent.agentId}/equip`, {
        productId: product.equipped ? null : product.productId,
      });
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Equip failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card product-card" style={{ '--product': product.color } as React.CSSProperties}>
      <div className="product-icon" aria-hidden="true">{product.icon}</div>
      <div className="product-head">
        <strong>{product.name}</strong>
        <span className={`rarity rarity-${product.rarity}`}>{product.rarity}</span>
      </div>
      <p className="muted small">{product.description}</p>
      <div className="product-foot">
        <span className="price">{formatPrice(product.priceCents, product.currency)}</span>
        {product.owned ? (
          product.kind === 'cosmetic'
            ? (
              <button type="button" className="secondary-button compact" disabled={busy} onClick={toggleEquip}>
                {product.equipped ? <><Check size={14} aria-hidden="true" /> Equipped</> : 'Equip'}
              </button>
            )
            : <span className="owned-tag"><BadgeCheck size={14} aria-hidden="true" /> Owned</span>
        ) : (
          <button type="button" className="primary-button compact" disabled={busy} onClick={onBuy}>
            <ShoppingBag size={14} aria-hidden="true" /> Buy
          </button>
        )}
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
    </article>
  );
}

function CheckoutModal({ session, productName, onClose, onPaid }: {
  session: CheckoutSession; productName: string; onClose: () => void; onPaid: () => void;
}) {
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
      else throw new Error('Payment was not verified.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Payment verification failed.');
      setStage('checkout');
    }
  }

  return (
    <div className="modal-backdrop" onClick={stage === 'processing' ? undefined : onClose}>
      <div className="modal-card checkout-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h2><Store size={18} aria-hidden="true" /> Waffo × Pancake secure checkout</h2>
          {stage !== 'processing' && (
            <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button>
          )}
        </header>
        <div className="modal-body">
          <div className="checkout-summary">
            <span className="muted">Order</span>
            <strong>{session.orderId}</strong>
            <span className="muted">Item</span>
            <strong>{productName}</strong>
            <span className="muted">Amount</span>
            <strong className="price">{formatPrice(session.amountCents, session.currency)}</strong>
            <span className="muted">Provider</span>
            <strong>{session.provider} (mock adapter)</strong>
          </div>
          <ol className="flow-steps">
            <li className="flow-done">Checkout session created server-side</li>
            <li className={stage === 'checkout' ? 'flow-active' : 'flow-done'}>Provider confirms payment</li>
            <li className={stage === 'done' ? 'flow-done' : ''}>Server verifies webhook and activates entitlement</li>
          </ol>
          <p className="muted small">
            <Lock size={13} aria-hidden="true" /> Entitlements activate only after server-side verification — a frontend redirect alone never grants access.
            The same modular interface supports adding other payment providers later.
          </p>
          {error && <p className="error-text" role="alert">{error}</p>}
          {stage === 'done' ? (
            <div className="success-box">
              <BadgeCheck size={26} aria-hidden="true" />
              <strong>Payment verified and entitlement activated.</strong>
              <button type="button" className="primary-button" onClick={onPaid}>Continue</button>
            </div>
          ) : (
            <button type="button" className="primary-button wide" disabled={stage === 'processing'} onClick={pay}>
              {stage === 'processing'
                ? <><LoaderCircle size={16} className="spin" aria-hidden="true" /> Verifying with provider…</>
                : <>Simulate successful Waffo × Pancake payment</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const FREE_FEATURES = [
  'Basic digital twin creation',
  'City exploration across all four venues',
  'Standard autonomous Agent interactions',
  'Basic matchmaking (top 3, summary scores)',
  'Core social activity feed',
];

const VIP_FEATURES = [
  'Advanced targeted matchmaking across every resident',
  'Enhanced compatibility reports with reasons and sub-scores',
  'Priority access to social events and venue activities',
  'Exclusive virtual assets and seasonal collectibles',
  'Offline event discounts with city business partners',
  'Advanced Agent customization and social analytics',
];

function VipMembership({ user, onChanged }: { user: UserProfileView; onChanged: () => void }) {
  const [checkout, setCheckout] = useState<CheckoutSession | null>(null);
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
          <h3 className="card-title">Current plan: {user.vipTier === 'free' ? 'Free' : user.vipTier === 'lifetime' ? 'Lifetime VIP' : 'Monthly VIP'}</h3>
          <p className="muted small">
            {user.vipExpiresAt ? `Renews/expires ${new Date(user.vipExpiresAt).toLocaleDateString()}` : 'The free app stays free to download and use forever.'}
          </p>
        </div>
      </section>

      <div className="plan-grid">
        <section className="card plan-card">
          <h3>Free</h3>
          <p className="plan-price">$0</p>
          <ul className="plan-list">
            {FREE_FEATURES.map((feature) => <li key={feature}><Check size={14} aria-hidden="true" /> {feature}</li>)}
          </ul>
        </section>
        {vipProducts.map((product) => (
          <section key={product.productId} className={`card plan-card plan-vip ${product.rarity === 'exclusive' ? 'plan-featured' : ''}`}>
            {product.rarity === 'exclusive' && <span className="featured-ribbon">Best value</span>}
            <h3>{product.kind === 'vip_lifetime' ? 'Lifetime VIP' : 'Monthly VIP'}</h3>
            <p className="plan-price">{formatPrice(product.priceCents, product.currency)}
              {product.kind === 'vip_monthly' && <span className="plan-period">/month</span>}
            </p>
            <ul className="plan-list">
              {VIP_FEATURES.map((feature) => <li key={feature}><Star size={14} aria-hidden="true" /> {feature}</li>)}
            </ul>
            <button type="button" className="primary-button wide" disabled={product.owned}
              onClick={() => void api.post<CheckoutSession>('/api/checkout', { productId: product.productId }).then(setCheckout)}>
              {product.owned ? 'Active on your account' : product.kind === 'vip_lifetime' ? 'Get lifetime VIP' : 'Start monthly VIP'}
            </button>
          </section>
        ))}
      </div>
      <p className="muted small fairness-note">
        <BadgeCheck size={14} aria-hidden="true" /> We never sell guaranteed romantic outcomes, and no payment can manipulate compatibility rankings.
      </p>
      {checkout && (
        <CheckoutModal session={checkout} productName={vipProducts.find((p) => p.productId === checkout.productId)?.name ?? 'VIP'}
          onClose={() => setCheckout(null)}
          onPaid={() => { setCheckout(null); onChanged(); }} />
      )}
    </div>
  );
}

function BusinessPartners() {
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
        <p>Business partners could not be loaded.</p>
        <button type="button" className="secondary-button" onClick={load}>Retry</button>
      </div>
    );
  }

  return (
    <div className="partner-view">
      <p className="muted small fairness-note">
        <Megaphone size={14} aria-hidden="true" /> Partner venues appear on the city map. All sponsored content is clearly labeled, and Business Agents connect online socializing with real-world experiences.
      </p>
      <div className="partner-grid">
        {businesses.map((business) => (
          <article key={business.businessId} className="card partner-card">
            <div className="partner-head">
              <h3>{business.name}</h3>
              <span className="sponsor-label">{business.sponsorLabel}</span>
            </div>
            <p className="muted small">{business.description}</p>
            <div className="business-agent">
              <Sparkles size={15} aria-hidden="true" />
              <div>
                <strong>{business.agentName}</strong>
                <p className="muted small">{business.agentPersona}</p>
              </div>
            </div>
            <h4 className="mini-title"><Ticket size={14} aria-hidden="true" /> Upcoming events</h4>
            <ul className="event-list">
              {business.events.map((event) => (
                <li key={event.title}>
                  <strong>{event.title}</strong>
                  <span className="muted small">{event.when}</span>
                  <span className="small">{event.detail}</span>
                </li>
              ))}
            </ul>
            <h4 className="mini-title">Coupons</h4>
            <div className="coupon-list">
              {business.coupons.map((coupon) => (
                <div key={coupon.code} className="coupon">
                  <code>{coupon.code}</code>
                  <div><strong>{coupon.title}</strong><p className="muted small">{coupon.detail}</p></div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
