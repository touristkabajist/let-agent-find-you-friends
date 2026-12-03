// ABOUTME: Modular payment layer. Waffo × Pancake is mocked behind a provider interface;
// production adapters implement the same contract. Entitlements activate only after
// server-side verification — never on a frontend redirect.

import type { CheckoutSession, EntitlementView } from '../contracts/domain';
import {
  getProduct, insertEntitlement, insertOrder, insertPaymentEvent, getOrder,
  listEntitlements, updateOrderStatus, type OrderRow,
} from './commerce-repo';
import { setVipTier } from './agent-repo';
import { createId, isoMinutesFromNow, nowIso, signPayload, timingSafeTextEqual, type Db } from './util';

/**
 * Mock secret. A production adapter loads this from Host-managed configuration
 * and never exposes it to the browser bundle.
 */
const WAFFO_PANCACKE_WEBHOOK_SECRET = 'waffo-pancake-mock-webhook-secret';
export const PAYMENT_PROVIDER = 'waffo-pancake';
const MONTHLY_VIP_DAYS = 30;

export interface ProviderEvent {
  eventId: string;
  orderId: string;
  status: 'succeeded' | 'failed';
  amountCents: number;
  currency: string;
  provider: string;
}

export interface PaymentProvider {
  readonly name: string;
  checkoutToken(orderId: string): string;
  verifyToken(orderId: string, token: string): boolean;
  signEvent(payload: string): string;
  verifyEventSignature(payload: string, signature: string): boolean;
}

class WaffoPancakeProvider implements PaymentProvider {
  readonly name = PAYMENT_PROVIDER;

  checkoutToken(orderId: string): string {
    return signPayload(WAFFO_PANCACKE_WEBHOOK_SECRET, `checkout:${orderId}`);
  }

  verifyToken(orderId: string, token: string): boolean {
    return timingSafeTextEqual(token, this.checkoutToken(orderId));
  }

  signEvent(payload: string): string {
    return signPayload(WAFFO_PANCACKE_WEBHOOK_SECRET, payload);
  }

  verifyEventSignature(payload: string, signature: string): boolean {
    return timingSafeTextEqual(signature, this.signEvent(payload));
  }
}

export const waffoPancakeProvider: PaymentProvider = new WaffoPancakeProvider();

export function createCheckoutSession(db: Db, userId: string, productId: string): CheckoutSession {
  const product = getProduct(db, productId);
  if (!product) throw new PaymentError('PRODUCT_NOT_FOUND', 'The selected product no longer exists.');
  const now = nowIso();
  const order: OrderRow = {
    orderId: createId('ord'),
    userId,
    productId: product.productId,
    kind: product.kind,
    amountCents: product.priceCents,
    currency: product.currency,
    provider: PAYMENT_PROVIDER,
    status: 'pending',
    idempotencyKey: createId('idem'),
    createdAt: now,
    updatedAt: now,
  };
  insertOrder(db, order);
  return {
    orderId: order.orderId,
    provider: PAYMENT_PROVIDER,
    status: 'pending',
    kind: order.kind,
    productId: order.productId,
    amountCents: order.amountCents,
    currency: order.currency,
    createdAt: now,
    mockPayToken: waffoPancakeProvider.checkoutToken(order.orderId),
  };
}

export class PaymentError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'PaymentError';
    this.code = code;
  }
}

/**
 * Demo-only stand-in for the provider redirecting back after payment.
 * It performs the same server-side verification as the real webhook path.
 */
export function confirmMockPayment(db: Db, orderId: string, token: string): OrderRow {
  const order = getOrder(db, orderId);
  if (!order) throw new PaymentError('ORDER_NOT_FOUND', 'No checkout session matches this order.');
  if (!waffoPancakeProvider.verifyToken(orderId, token)) {
    throw new PaymentError('PAYMENT_TOKEN_INVALID', 'Checkout token failed server-side verification.');
  }
  if (order.status === 'paid') return order;
  const event: ProviderEvent = {
    eventId: createId('evt'),
    orderId: order.orderId,
    status: 'succeeded',
    amountCents: order.amountCents,
    currency: order.currency,
    provider: PAYMENT_PROVIDER,
  };
  processProviderEvent(db, event, waffoPancakeProvider.signEvent(JSON.stringify(event)));
  const refreshed = getOrder(db, orderId);
  if (!refreshed) throw new PaymentError('ORDER_REFRESH_FAILED', 'The order could not be reloaded after verification.');
  return refreshed;
}

/**
 * Shared webhook entry point. Verifies the signature, stores the event idempotently
 * and only then activates entitlements.
 */
export function handleProviderWebhook(db: Db, body: unknown, signature: string | undefined): { accepted: boolean; reason: string } {
  if (!signature) return { accepted: false, reason: 'missing signature' };
  const raw = JSON.stringify(body ?? {});
  if (!waffoPancakeProvider.verifyEventSignature(raw, signature)) {
    return { accepted: false, reason: 'invalid signature' };
  }
  const event = body as Partial<ProviderEvent>;
  if (!event || typeof event.orderId !== 'string' || typeof event.eventId !== 'string' || typeof event.status !== 'string') {
    return { accepted: false, reason: 'malformed event' };
  }
  const inserted = insertPaymentEvent(db, {
    eventId: createId('payevt'),
    orderId: event.orderId,
    providerEventId: event.eventId,
    payload: raw,
    receivedAt: nowIso(),
  });
  if (!inserted) return { accepted: true, reason: 'duplicate event ignored' };
  if (event.status === 'succeeded') {
    activateEntitlements(db, event.orderId);
  } else {
    const order = getOrder(db, event.orderId);
    if (order) updateOrderStatus(db, order.orderId, 'failed', nowIso());
  }
  return { accepted: true, reason: 'processed' };
}

function processProviderEvent(db: Db, event: ProviderEvent, signature: string): void {
  handleProviderWebhook(db, event, signature);
}

function activateEntitlements(db: Db, orderId: string): void {
  const order = getOrder(db, orderId);
  if (!order || order.status === 'paid') return;
  const now = nowIso();
  if (order.productId) {
    const product = getProduct(db, order.productId);
    if (!product) throw new PaymentError('PRODUCT_NOT_FOUND', 'Paid product could not be resolved.');
    if (product.kind === 'vip_lifetime') {
      setVipTier(db, 'lifetime');
      insertEntitlement(db, { userId: order.userId, productId: product.productId, source: 'vip', grantedAt: now, expiresAt: null });
    } else if (product.kind === 'vip_monthly') {
      setVipTier(db, 'monthly');
      insertEntitlement(db, {
        userId: order.userId, productId: product.productId, source: 'vip', grantedAt: now,
        expiresAt: isoMinutesFromNow(MONTHLY_VIP_DAYS * 24 * 60),
      });
    } else {
      insertEntitlement(db, { userId: order.userId, productId: product.productId, source: 'purchase', grantedAt: now, expiresAt: null });
    }
  }
  updateOrderStatus(db, orderId, 'paid', now);
}

export interface VipStatus {
  tier: 'free' | 'lifetime' | 'monthly';
  expiresAt: string | null;
}

export function resolveVipStatus(db: Db, user: { vipTier: 'free' | 'lifetime' | 'monthly' }): VipStatus {
  const entitlements = listEntitlements(db, 'u_local');
  const vipEntitlement = entitlements
    .filter((item) => item.source === 'vip')
    .sort((a, b) => b.grantedAt.localeCompare(a.grantedAt))[0];
  if (user.vipTier === 'lifetime') return { tier: 'lifetime', expiresAt: null };
  if (user.vipTier === 'monthly' && vipEntitlement?.expiresAt && vipEntitlement.expiresAt > nowIso()) {
    return { tier: 'monthly', expiresAt: vipEntitlement.expiresAt };
  }
  return { tier: 'free', expiresAt: null };
}

export function toEntitlementViews(db: Db, userId: string): EntitlementView[] {
  return listEntitlements(db, userId).map((row) => ({
    entitlementId: row.entitlementId,
    productId: row.productId,
    source: row.source,
    grantedAt: row.grantedAt,
    expiresAt: row.expiresAt,
  }));
}
