// ABOUTME: Marketplace, Waffo × Pancake checkout/webhook structure, entitlements and B2B partners.

import type { WorkbenchServer } from '../../sdk/runtime.mjs';
import type { BusinessView, CheckoutSession, ProductView } from '../contracts/domain';
import { guardCheckout, guardId } from '../contracts/guards';
import { getUserAgent, patchAgent } from './agent-repo';
import {
  getProduct, hasEntitlement, listBusinesses, listOrders, listProducts,
  toBusinessView, toProductView,
} from './commerce-repo';
import {
  PaymentError, confirmMockPayment, createCheckoutSession, handleProviderWebhook, toEntitlementViews,
} from './payments';
import { isRecord, isString } from '../contracts/guards';
import { HttpStatusError, badRequest, notFound, register, requireUser, requireUserAgent } from './route-helpers';

function toRouteError(error: PaymentError): HttpStatusError {
  const status = error.code === 'PAYMENT_TOKEN_INVALID' ? 403 : error.code.includes('NOT_FOUND') ? 404 : 400;
  return new HttpStatusError(status, error.code, error.message);
}

export function registerCommerceRoutes(app: WorkbenchServer): void {
  register(app, 'GET', '/api/products', ({ database }) => {
    requireUser(database);
    const twin = getUserAgent(database);
    const products: ProductView[] = listProducts(database).map((product) => {
      const owned = hasEntitlement(database, 'u_local', product.productId);
      const equipped = twin?.equippedAssetId === product.productId;
      return toProductView(product, owned, equipped);
    });
    return { products };
  });

  register(app, 'POST', '/api/checkout', ({ database, body }) => {
    const user = requireUser(database);
    const input = guardCheckout(body);
    if (!input) throw badRequest('A valid productId is required.');
    try {
      const session: CheckoutSession = createCheckoutSession(database, user.userId, input.productId);
      return session;
    } catch (error) {
      if (error instanceof PaymentError) throw toRouteError(error);
      throw error;
    }
  });

  register(app, 'POST', '/api/checkout/:orderId/mock-confirm', ({ database, params, body }) => {
    requireUser(database);
    const orderId = guardId(params.orderId);
    if (!orderId) throw badRequest('Invalid order id.');
    const token = isRecord(body) && isString(body.token) ? body.token : '';
    try {
      const order = confirmMockPayment(database, orderId, token);
      return {
        orderId: order.orderId,
        status: order.status,
        provider: order.provider,
        amountCents: order.amountCents,
        currency: order.currency,
        updatedAt: order.updatedAt,
      };
    } catch (error) {
      if (error instanceof PaymentError) throw toRouteError(error);
      throw error;
    }
  });

  // Real deployments expose this at a public HTTPS URL protected by signature verification.
  register(app, 'POST', '/api/webhooks/waffo-pancake', ({ database, request, body }) => {
    const signature = request.headers['x-waffo-signature'];
    const result = handleProviderWebhook(database, body, isString(signature) ? signature : undefined);
    return result;
  });

  register(app, 'GET', '/api/orders', ({ database }) => {
    const user = requireUser(database);
    return { orders: listOrders(database, user.userId) };
  });

  register(app, 'GET', '/api/entitlements', ({ database }) => {
    const user = requireUser(database);
    return { entitlements: toEntitlementViews(database, user.userId) };
  });

  register(app, 'POST', '/api/agents/:id/equip', ({ database, params, body }) => {
    const twin = requireUserAgent(database);
    if (params.id !== twin.agentId) throw notFound('Only your own digital twin can be customized.');
    if (!isRecord(body) || (!isString(body.productId) && body.productId !== null)) {
      throw badRequest('Body must be { "productId": string | null }.');
    }
    const productId = body.productId;
    if (productId === null) {
      patchAgent(database, twin.agentId, { equippedAssetId: null });
      return { equippedAssetId: null };
    }
    const product = getProduct(database, productId);
    if (!product || product.kind !== 'cosmetic') throw badRequest('Only owned cosmetic items can be equipped.');
    if (!hasEntitlement(database, 'u_local', productId)) throw badRequest('Purchase this item before equipping it.');
    patchAgent(database, twin.agentId, { equippedAssetId: productId });
    return { equippedAssetId: productId };
  });

  register(app, 'GET', '/api/businesses', ({ database }) => {
    const views: BusinessView[] = listBusinesses(database).map(toBusinessView);
    return { businesses: views };
  });

  register(app, 'GET', '/api/businesses/:id', ({ database, params }) => {
    const businessId = guardId(params.id);
    if (!businessId) throw badRequest('Invalid business id.');
    const business = listBusinesses(database).find((item) => item.businessId === businessId);
    if (!business) throw notFound('Business partner not found.');
    return toBusinessView(business);
  });
}
