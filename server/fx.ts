export interface ExchangeRatesPayload {
  base: string;
  rates: Record<string, number>;
  updatedAt: string;
  source: string;
  sourceUrl: string;
}

const fxCache = new Map<string, { expiresAt: number; payload: ExchangeRatesPayload }>();
const ALLOWED_FX_BASE = /^[A-Z]{3}$/;

export function normalizeCurrencyCode(raw: string | undefined, fallback = 'PHP'): string {
  const cleaned = (raw || '').trim().toUpperCase();
  return ALLOWED_FX_BASE.test(cleaned) ? cleaned : fallback;
}

export async function fetchLiveExchangeRates(rawBase?: string): Promise<ExchangeRatesPayload | null> {
  const base = normalizeCurrencyCode(rawBase, 'PHP');
  const cached = fxCache.get(base);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  // Primary free no-key provider: ExchangeRate-API Open Access
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const r = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (r.ok) {
      const data = (await r.json()) as {
        result?: string;
        base_code?: string;
        time_last_update_utc?: string;
        rates?: Record<string, number>;
      };
      if (data.result === 'success' && data.rates) {
        const payload: ExchangeRatesPayload = {
          base: data.base_code || base,
          rates: data.rates,
          updatedAt: data.time_last_update_utc || new Date().toUTCString(),
          source: 'ExchangeRate-API Open Access (free daily rates)',
          sourceUrl: 'https://www.exchangerate-api.com',
        };
        fxCache.set(base, { expiresAt: Date.now() + 30 * 60_000, payload });
        return payload;
      }
    }
  } catch {
    // Fall through to Frankfurter
  }

  // Fallback free no-key provider: Frankfurter (ECB daily rates)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const r = await fetch(`https://api.frankfurter.app/latest?from=${encodeURIComponent(base)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (r.ok) {
      const data = (await r.json()) as {
        base?: string;
        date?: string;
        rates?: Record<string, number>;
      };
      if (data.rates) {
        const payload: ExchangeRatesPayload = {
          base: data.base || base,
          rates: { [base]: 1, ...data.rates },
          updatedAt: data.date || new Date().toISOString().slice(0, 10),
          source: 'Frankfurter / European Central Bank (daily reference rates)',
          sourceUrl: 'https://www.frankfurter.app',
        };
        fxCache.set(base, { expiresAt: Date.now() + 30 * 60_000, payload });
        return payload;
      }
    }
  } catch {
    // Fall through to null
  }

  return null;
}
