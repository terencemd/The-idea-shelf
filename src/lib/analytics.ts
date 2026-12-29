export interface RuntimeMonetizationConfig {
  gaId: string | null;
  adsenseClientId: string | null;
  adsenseSlots: {
    freeTool: string | null;
    directory: string | null;
  };
}

declare global {
  interface Window {
    __TIS_RUNTIME_CONFIG__?: Partial<RuntimeMonetizationConfig>;
    gtag?: (...args: unknown[]) => void;
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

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

export function trackPageView(pagePath: string, pageTitle: string): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', 'page_view', {
      page_path: pagePath,
      page_title: pageTitle,
      page_location: window.location.href,
    });
  } catch {
    // Never block UX on analytics errors
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  try {
    window.gtag('event', eventName, params || {});
  } catch {
    // Never block UX on analytics errors
  }
}
