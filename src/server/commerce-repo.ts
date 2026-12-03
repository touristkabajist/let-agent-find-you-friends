// ABOUTME: Data access for virtual goods, entitlements, payment orders and business partnerships.

import type { BusinessView, EntitlementView, ProductView } from '../contracts/domain';
import { integer, parseJsonGeneric, text, textOrNull, type Db, type Row } from './util';

export interface ProductRow {
  productId: string;
  name: string;
  category: string;
  kind: 'cosmetic' | 'vip_lifetime' | 'vip_monthly' | 'business_package';
  priceCents: number;
  currency: string;
  icon: string;
  color: string;
  rarity: 'common' | 'rare' | 'exclusive';
  description: string;
}

export interface EntitlementRow {
  entitlementId: string;
  userId: string;
  productId: string;
  source: 'purchase' | 'vip' | 'seed';
  grantedAt: string;
  expiresAt: string | null;
}

export interface OrderRow {
  orderId: string;
  userId: string;
  productId: string | null;
  kind: string;
  amountCents: number;
  currency: string;
  provider: string;
  status: 'pending' | 'paid' | 'failed' | 'cancelled';
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessRow {
  businessId: string;
  name: string;
  venueKey: string;
  description: string;
  sponsorLabel: string;
  agentName: string;
  agentPersona: string;
  events: BusinessView['events'];
  coupons: BusinessView['coupons'];
  createdAt: string;
}

function mapProduct(row: Row): ProductRow {
  const kind = text(row, 'kind');
  const rarity = text(row, 'rarity');
  return {
    productId: text(row, 'product_id'),
    name: text(row, 'name'),
    category: text(row, 'category'),
    kind: kind === 'vip_lifetime' || kind === 'vip_monthly' || kind === 'business_package' ? kind : 'cosmetic',
    priceCents: integer(row, 'price_cents'),
    currency: text(row, 'currency'),
    icon: text(row, 'icon'),
    color: text(row, 'color'),
    rarity: rarity === 'rare' || rarity === 'exclusive' ? rarity : 'common',
    description: text(row, 'description'),
  };
}

export function insertProduct(db: Db, product: ProductRow): void {
  db.prepare(
    `INSERT INTO products(product_id, name, category, kind, price_cents, currency, icon, color, rarity, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    product.productId, product.name, product.category, product.kind, product.priceCents,
    product.currency, product.icon, product.color, product.rarity, product.description,
  );
}

export function listProducts(db: Db): ProductRow[] {
  const rows = db.prepare('SELECT * FROM products ORDER BY kind ASC, price_cents ASC').all() as Row[];
  return rows.map(mapProduct);
}

export function getProduct(db: Db, productId: string): ProductRow | undefined {
  const row = db.prepare('SELECT * FROM products WHERE product_id = ?').get(productId) as Row | undefined;
  return row ? mapProduct(row) : undefined;
}

export function toProductView(row: ProductRow, owned: boolean, equipped: boolean): ProductView {
  return { ...row, owned, equipped };
}

function mapEntitlement(row: Row): EntitlementRow {
  return {
    entitlementId: text(row, 'entitlement_id'),
    userId: text(row, 'user_id'),
    productId: text(row, 'product_id'),
    source: text(row, 'source') as EntitlementRow['source'],
    grantedAt: text(row, 'granted_at'),
    expiresAt: textOrNull(row, 'expires_at'),
  };
}

export function insertEntitlement(db: Db, input: Omit<EntitlementRow, 'entitlementId'> & { entitlementId?: string }): EntitlementRow {
  const entitlementId = input.entitlementId ?? `ent_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  db.prepare(
    'INSERT INTO entitlements(entitlement_id, user_id, product_id, source, granted_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(entitlementId, input.userId, input.productId, input.source, input.grantedAt, input.expiresAt);
  return { ...input, entitlementId };
}

export function listEntitlements(db: Db, userId: string): EntitlementRow[] {
  const rows = db.prepare('SELECT * FROM entitlements WHERE user_id = ? ORDER BY granted_at DESC').all(userId) as Row[];
  return rows.map(mapEntitlement);
}

export function hasEntitlement(db: Db, userId: string, productId: string): boolean {
  const row = db.prepare(
    'SELECT 1 AS found FROM entitlements WHERE user_id = ? AND product_id = ? AND (expires_at IS NULL OR expires_at > ?) LIMIT 1',
  ).get(userId, productId, new Date().toISOString()) as Row | undefined;
  return row !== undefined;
}

export function toEntitlementView(row: EntitlementRow): EntitlementView {
  return {
    entitlementId: row.entitlementId,
    productId: row.productId,
    source: row.source,
    grantedAt: row.grantedAt,
    expiresAt: row.expiresAt,
  };
}

function mapOrder(row: Row): OrderRow {
  const status = text(row, 'status');
  return {
    orderId: text(row, 'order_id'),
    userId: text(row, 'user_id'),
    productId: textOrNull(row, 'product_id'),
    kind: text(row, 'kind'),
    amountCents: integer(row, 'amount_cents'),
    currency: text(row, 'currency'),
    provider: text(row, 'provider'),
    status: status === 'paid' || status === 'failed' || status === 'cancelled' ? status : 'pending',
    idempotencyKey: text(row, 'idempotency_key'),
    createdAt: text(row, 'created_at'),
    updatedAt: text(row, 'updated_at'),
  };
}

export function insertOrder(db: Db, order: OrderRow): void {
  db.prepare(
    `INSERT INTO payment_orders(order_id, user_id, product_id, kind, amount_cents, currency, provider,
      status, idempotency_key, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    order.orderId, order.userId, order.productId, order.kind, order.amountCents, order.currency,
    order.provider, order.status, order.idempotencyKey, order.createdAt, order.updatedAt,
  );
}

export function getOrder(db: Db, orderId: string): OrderRow | undefined {
  const row = db.prepare('SELECT * FROM payment_orders WHERE order_id = ?').get(orderId) as Row | undefined;
  return row ? mapOrder(row) : undefined;
}

export function updateOrderStatus(db: Db, orderId: string, status: OrderRow['status'], updatedAt: string): void {
  db.prepare('UPDATE payment_orders SET status = ?, updated_at = ? WHERE order_id = ?').run(status, updatedAt, orderId);
}

export function listOrders(db: Db, userId: string): OrderRow[] {
  const rows = db.prepare('SELECT * FROM payment_orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(userId) as Row[];
  return rows.map(mapOrder);
}

export function insertPaymentEvent(db: Db, input: {
  eventId: string; orderId: string; providerEventId: string; payload: string; receivedAt: string;
}): boolean {
  try {
    db.prepare(
      'INSERT INTO payment_events(event_id, order_id, provider_event_id, verified, payload, received_at) VALUES (?, ?, ?, 1, ?, ?)',
    ).run(input.eventId, input.orderId, input.providerEventId, input.payload, input.receivedAt);
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE')) return false;
    throw error;
  }
}

function mapBusiness(row: Row): BusinessRow {
  return {
    businessId: text(row, 'business_id'),
    name: text(row, 'name'),
    venueKey: text(row, 'venue_key'),
    description: text(row, 'description'),
    sponsorLabel: text(row, 'sponsor_label'),
    agentName: text(row, 'agent_name'),
    agentPersona: text(row, 'agent_persona'),
    events: parseJsonGeneric<BusinessView['events']>(text(row, 'events'), []),
    coupons: parseJsonGeneric<BusinessView['coupons']>(text(row, 'coupons'), []),
    createdAt: text(row, 'created_at'),
  };
}

export function insertBusiness(db: Db, business: BusinessRow): void {
  db.prepare(
    `INSERT INTO businesses(business_id, name, venue_key, description, sponsor_label, agent_name,
      agent_persona, events, coupons, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    business.businessId, business.name, business.venueKey, business.description,
    business.sponsorLabel, business.agentName, business.agentPersona,
    JSON.stringify(business.events), JSON.stringify(business.coupons), business.createdAt,
  );
}

export function listBusinesses(db: Db): BusinessRow[] {
  const rows = db.prepare('SELECT * FROM businesses ORDER BY business_id ASC').all() as Row[];
  return rows.map(mapBusiness);
}

export function toBusinessView(row: BusinessRow): BusinessView {
  return {
    businessId: row.businessId,
    name: row.name,
    venueKey: row.venueKey as BusinessView['venueKey'],
    description: row.description,
    sponsorLabel: row.sponsorLabel,
    agentName: row.agentName,
    agentPersona: row.agentPersona,
    events: row.events,
    coupons: row.coupons,
  };
}
