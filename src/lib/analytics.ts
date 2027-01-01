export interface RuntimeMonetizationConfig {
  gaId: string | null;
  adsenseClientId: string | null;
  adsenseSlots: {
    freeTool: string | null;
    directory: string | null;
  };
}

export interface AnalyticsProductItem {
  item_id: string;
  item_name: string;
  item_category?: string;
  price: number;
  quantity?: number;
}

declare global {
  interface Window {
    __TIS_RUNTIME_CONFIG__?: Partial<RuntimeMonetizationConfig>;
    gtag?: (...args: unknown[]) => void;
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

const PURCHASED_TXN_STORAGE_KEY = 'tis_ga4_purchased_txns_v1';

export function getRuntimeMonetizationConfig(): RuntimeMonetizationConfig {
  if (typeof window === 'undefined') {
    return {
      gaId: null,
      adsenseClientId: null,
      adsenseSlots: { freeTool: null, directory: null },
    };
  }
  const injected = window.__TIS_RUNTIME_CONFIG__;
  return {
    gaId: injected?.gaId || null,
    adsenseClientId: injected?.adsenseClientId || null,
    adsenseSlots: {
      freeTool: injected?.adsenseSlots?.freeTool || null,
      directory: injected?.adsenseSlots?.directory || null,
    },
  };
}

function sendGtagEvent(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', eventName, params || {});
  } catch {
    // Never block UX on analytics errors
  }
}

export function trackPageView(pagePath: string, pageTitle: string): void {
  if (typeof window === 'undefined') return;
  sendGtagEvent('page_view', {
    page_path: pagePath,
    page_title: pageTitle,
    page_location: window.location.href,
  });
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
): void {
  sendGtagEvent(eventName, params);
}

export function trackViewItem(item: AnalyticsProductItem): void {
  sendGtagEvent('view_item', {
    currency: 'PHP',
    value: Number(item.price) || 0,
    items: [{ ...item, quantity: item.quantity ?? 1 }],
  });
}

export function trackSelectItem(item: AnalyticsProductItem, itemListName = 'Digital Store'): void {
  sendGtagEvent('select_item', {
    item_list_name: itemListName,
    items: [{ ...item, quantity: item.quantity ?? 1 }],
  });
}

export function trackAddToCart(item: AnalyticsProductItem): void {
  sendGtagEvent('add_to_cart', {
    currency: 'PHP',
    value: Number(item.price) || 0,
    items: [{ ...item, quantity: item.quantity ?? 1 }],
  });
}

export function trackBeginCheckout(item: AnalyticsProductItem, paymentMethod?: string): void {
  sendGtagEvent('begin_checkout', {
    currency: 'PHP',
    value: Number(item.price) || 0,
    ...(paymentMethod ? { payment_type: paymentMethod } : {}),
    items: [{ ...item, quantity: item.quantity ?? 1 }],
  });
}

/**
 * Tracks a verified completed purchase strictly once per unique transaction_id
 * (deduplicated via localStorage). Never transmits PII or medical information.
 */
export function trackPurchaseOnce(params: {
  transactionId: string;
  valuePhp: number;
  item: AnalyticsProductItem;
  paymentMethod?: string;
}): boolean {
  if (typeof window === 'undefined') return false;
  const txnId = (params.transactionId || '').trim();
  if (!txnId) return false;

  try {
    const raw = window.localStorage.getItem(PURCHASED_TXN_STORAGE_KEY);
    const seen: string[] = raw ? JSON.parse(raw) : [];
    if (seen.includes(txnId)) {
      return false;
    }
    const next = [...seen.slice(-99), txnId];
    window.localStorage.setItem(PURCHASED_TXN_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Continue even if localStorage is restricted
  }

  sendGtagEvent('purchase', {
    transaction_id: txnId,
    currency: 'PHP',
    value: Number(params.valuePhp) || 0,
    ...(params.paymentMethod ? { payment_type: params.paymentMethod } : {}),
    items: [{ ...params.item, quantity: params.item.quantity ?? 1 }],
  });
  return true;
}

export function trackSignUp(method = 'google'): void {
  sendGtagEvent('sign_up', { method });
}

export function trackFileDownload(params: {
  fileName: string;
  fileExtension?: string;
  productId?: string;
  kind?: 'sample' | 'full_pdf' | 'export';
}): void {
  sendGtagEvent('file_download', {
    file_name: params.fileName,
    file_extension: params.fileExtension || 'pdf',
    ...(params.productId ? { product_id: params.productId } : {}),
    ...(params.kind ? { download_kind: params.kind } : {}),
  });
}

// ============================================================
// FUNNEL & ACTIVATION EVENTS (STRICTLY NO PII IN PAYLOADS)
// ============================================================

export function trackToolStarted(toolSlug: string, category: string, isFree: boolean): void {
  sendGtagEvent('tool_started', {
    tool_slug: toolSlug,
    tool_category: category,
    is_free: isFree,
  });
}

export function trackToolCompleted(toolSlug: string, category: string, isFree: boolean): void {
  sendGtagEvent('tool_completed', {
    tool_slug: toolSlug,
    tool_category: category,
    is_free: isFree,
  });
}

export function trackCreditPackClicked(packageId: string, pricePhp: number, credits: number, surface: string): void {
  sendGtagEvent('credit_pack_clicked', {
    package_id: packageId,
    currency: 'PHP',
    value: pricePhp,
    credits,
    surface,
  });
}

export function trackCheckoutReferenceSubmitted(params: {
  packageId: string;
  paymentMethod: string;
  valuePhp: number;
}): void {
  sendGtagEvent('checkout_reference_submitted', {
    package_id: params.packageId,
    payment_method: params.paymentMethod,
    currency: 'PHP',
    value: params.valuePhp,
  });
}

export function trackProductFreeTrialStarted(productId: string): void {
  sendGtagEvent('product_free_trial_started', {
    product_id: productId,
  });
}

export function trackEmailCaptured(source: string): void {
  sendGtagEvent('email_captured', {
    source,
  });
}

