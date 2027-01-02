import crypto from 'crypto';

// Runtime-only fallback signing key when SCHEDULER_SECRET is unset (never written to files)
const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export const APP_CONFIG = {
  appUrl: process.env.APP_URL || '',
  nodeEnv: process.env.NODE_ENV || 'development',
  adminEmail: (process.env.ADMIN_EMAIL || 'TerenceBurgo@gmail.com').toLowerCase(),
  timezone: process.env.BUSINESS_TIMEZONE || 'Asia/Manila',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3-flash-preview',
  sessionSecret: process.env.SCHEDULER_SECRET || EPHEMERAL_SESSION_SECRET,
  dailyAiBudgetPhp: 100,
  monthlyAiBudgetPhp: 1500,
  // Approximate conversion for conservative internal budget guarding (PHP per 1k tokens)
  estimatedPhpPer1kInputTokens: 0.015,
  estimatedPhpPer1kOutputTokens: 0.06,
  maxRetries: 3,
  freeTrialLimit: 10,
};

export interface IntegrationStatusItem {
  id: string;
  name: string;
  category: 'AI' | 'Payments' | 'Email' | 'External Verification' | 'Growth' | 'Store';
  status: 'configured' | 'missing_configuration' | 'test_mode' | 'live_mode' | 'provider_approval_required';
  mode?: string;
  note: string;
  requiredEnvVars: string[];
}

export function getIntegrationStatuses(): IntegrationStatusItem[] {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  const hasResend = Boolean(process.env.RESEND_API_KEY);
  const hasPayhip = Boolean(process.env.PAYHIP_STORE_URL);
  const hasSerper = Boolean(process.env.SERPER_API_KEY && process.env.SERPER_API_KEY !== 'MY_SERPER_API_KEY');
  const hasPlagiarism = Boolean(process.env.PLAGIARISM_API_KEY);
  const hasAiDetect = Boolean(process.env.AI_DETECTION_API_KEY);
  const hasCurrency = Boolean(process.env.CURRENCY_API_KEY);
  const hasGa = Boolean(process.env.GOOGLE_ANALYTICS_ID);
  const hasAdsense = Boolean(process.env.ADSENSE_CLIENT_ID);

  return [
    {
      id: 'gemini',
      name: 'Gemini AI API',
      category: 'AI',
      status: hasGemini ? 'configured' : 'missing_configuration',
      mode: APP_CONFIG.geminiModel,
      note: hasGemini
        ? `Active server-side using model ${APP_CONFIG.geminiModel} with internal spend guards.`
        : 'Add GEMINI_API_KEY in Secrets to enable AI writing, study, and Shelf Assistant features.',
      requiredEnvVars: ['GEMINI_API_KEY', 'GEMINI_MODEL'],
    },
    {
      id: 'qrph',
      name: 'QR Ph (Owner QR Code)',
      category: 'Payments',
      status: 'live_mode',
      mode: 'manual_qr',
      note: 'Customers scan your uploaded QR Ph code using GCash, Maya, or any PH banking app and submit their reference number. Credits unlock only after you verify and approve in Admin → QR Ph Payments.',
      requiredEnvVars: [],
    },
    {
      id: 'payhip',
      name: 'Payhip External Storefront',
      category: 'Store',
      status: hasPayhip ? 'configured' : 'missing_configuration',
      note: hasPayhip
        ? 'External Payhip product links enabled for migration alongside native checkout.'
        : 'Optional. Set PAYHIP_STORE_URL to link existing Payhip digital products.',
      requiredEnvVars: ['PAYHIP_STORE_URL'],
    },
    {
      id: 'resend',
      name: 'Resend Transactional Email',
      category: 'Email',
      status: hasResend ? 'configured' : 'missing_configuration',
      note: hasResend
        ? 'Transactional order receipts, product links, and scheduled reports enabled.'
        : 'Add RESEND_API_KEY and EMAIL_FROM to send live emails; messages remain queued safely until set.',
      requiredEnvVars: ['RESEND_API_KEY', 'EMAIL_FROM'],
    },
    {
      id: 'plagiarism',
      name: 'Plagiarism & Similarity Agent',
      category: 'External Verification',
      status: hasPlagiarism || hasSerper ? 'configured' : 'live_mode',
      mode: hasPlagiarism ? 'licensed_provider' : hasSerper ? 'serper_web_hybrid' : 'open_academic_only',
      note: hasSerper
        ? 'Live Google web search (Serper.dev) is active alongside Crossref, arXiv, Wikipedia, and local Document B comparison.'
        : hasPlagiarism
          ? 'External licensed similarity API connected alongside the Integrity Checker Agent.'
          : 'Currently screening open academic & knowledge indexes only (Crossref, arXiv, Wikipedia + local Document B). Add SERPER_API_KEY to enable full Google web search.',
      requiredEnvVars: ['SERPER_API_KEY', 'PLAGIARISM_API_KEY'],
    },
    {
      id: 'ai_detection',
      name: 'AI Content Stylometry Agent',
      category: 'External Verification',
      status: hasAiDetect ? 'configured' : 'live_mode',
      mode: hasAiDetect ? 'licensed_provider' : 'stylometry_hybrid_agent',
      note: hasAiDetect
        ? 'External AI detection provider connected alongside stylometric analysis.'
        : 'Active via deterministic stylometric analysis (burstiness, MATTR, cliché density) + optional Gemini forensic review with explicit probabilistic caveats.',
      requiredEnvVars: ['AI_DETECTION_API_KEY'],
    },
    {
      id: 'crossref',
      name: 'Crossref Bibliographic API',
      category: 'External Verification',
      status: 'live_mode',
      note: 'Public Crossref REST API connected for real DOI and citation verification.',
      requiredEnvVars: [],
    },
    {
      id: 'currency',
      name: 'Live Exchange Rate API (Free Daily FX)',
      category: 'External Verification',
      status: 'live_mode',
      mode: hasCurrency ? 'custom_key' : 'free_open_access',
      note: 'Active via ExchangeRate-API Open Access with Frankfurter (ECB) fallback — no API key required. Manual override remains available.',
      requiredEnvVars: [],
    },
    {
      id: 'analytics',
      name: 'Google Analytics',
      category: 'Growth',
      status: hasGa ? 'configured' : 'missing_configuration',
      note: hasGa
        ? 'Analytics tracking configured (document contents are never transmitted).'
        : 'Optional. Set GOOGLE_ANALYTICS_ID once ready for traffic reporting.',
      requiredEnvVars: ['GOOGLE_ANALYTICS_ID'],
    },
    {
      id: 'adsense',
      name: 'Google AdSense',
      category: 'Growth',
      status: hasAdsense ? 'configured' : 'provider_approval_required',
      note: hasAdsense
        ? 'Ad units enabled below free tool results only.'
        : 'Disabled by default until approved account ADSENSE_CLIENT_ID is configured.',
      requiredEnvVars: ['ADSENSE_CLIENT_ID'],
    },
  ];
}
