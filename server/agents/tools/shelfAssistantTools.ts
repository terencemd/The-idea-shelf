import crypto from 'crypto';
import { z } from 'zod';
import { ALL_TOOLS, TOOL_CATEGORIES } from '../../../src/data/tools.ts';
import { INITIAL_PRODUCTS } from '../../../src/data/products.ts';
import {
  DEFAULT_RATE_CONFIG,
  computePayrollRow,
  type PayFrequency,
} from '../../../src/components/payroll/calculations.ts';
import { fetchLiveExchangeRates, normalizeCurrencyCode } from '../../fx.ts';
import { createFirestoreDoc, getFirestoreDoc, queryFirestoreByField } from '../firestoreRest.ts';
import { getIntegrityCheckerStatus } from '../integrityCheckerAgent.ts';
import { createLoadSkillTool } from '../skillLoader.ts';
import type { AgentAction, AgentTool } from '../types.ts';

const LIVE_INTERACTIVE_PRODUCT_IDS = new Set([
  'shiftcraft',
  'rentfolio',
  'ph-salary-payroll-pro',
  'research-stats-pro',
  'med-board-qbank',
  'medledger',
  'radphrase-studio',
  'clinic-website-template',
  'airbnb-website-template',
  'dental-studio-template',
]);

// Tagalog / Taglish synonyms expanded during catalog search
const TAGLISH_SYNONYMS: Record<string, string[]> = {
  sahod: ['salary', 'payroll', 'payslip', '13th month'],
  sweldo: ['salary', 'payroll', 'payslip', '13th month'],
  buwis: ['tax', 'bir', 'income tax'],
  bawas: ['deduction', 'sss', 'philhealth', 'pag-ibig', 'tax'],
  kuryente: ['electricity', 'aircon', 'appliance', 'submeter'],
  tubig: ['water', 'submeter'],
  larawan: ['image', 'photo', 'picture', 'id'],
  litrato: ['image', 'photo', 'picture', 'id'],
  id: ['id picture', 'passport'],
  pagsamahin: ['merge', 'combine'],
  hati: ['split', 'bill splitter'],
  salin: ['translate', 'translator', 'tagalog', 'english'],
  tagalog: ['tagalog', 'filipino', 'taglish', 'translator'],
  renta: ['rent', 'rentfolio', 'rental', 'landlord'],
  upa: ['rent', 'rentfolio', 'rental', 'landlord'],
  iskedyul: ['shift', 'shiftcraft', 'roster', 'schedule'],
  doktor: ['medical', 'medledger', 'qbank', 'radiology', 'clinic'],
  medico: ['medical', 'medledger', 'qbank', 'radiology'],
  resibo: ['receipt', 'invoice', 'quotation'],
  utang: ['loan', 'amortization', 'credit card'],
  pautang: ['loan', 'amortization'],
  palitan: ['currency', 'exchange', 'forex', 'fx'],
  dolyar: ['currency', 'usd', 'exchange'],
  pintura: ['paint', 'construction'],
  baldoza: ['tile', 'construction'],
  grado: ['gwa', 'grade', 'academic'],
  tesis: ['thesis', 'research', 'apa', 'citation', 'statistics', 'plagiarism'],
  kopya: ['plagiarism', 'similarity', 'ai writing detection', 'integrity'],
  plagiarism: ['plagiarism', 'similarity', 'ai writing detection', 'integrity'],
  turnitin: ['plagiarism', 'similarity', 'integrity'],
  chatgpt: ['ai writing detection', 'plagiarism', 'stylometry'],
  stylometry: ['ai writing detection', 'integrity'],
  detector: ['ai writing detection', 'plagiarism', 'similarity'],
};

function expandSearchTokens(rawQuery: string): string[] {
  const baseTokens = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const expanded = new Set<string>(baseTokens);
  for (const token of baseTokens) {
    const syns = TAGLISH_SYNONYMS[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

function scoreTextMatch(tokens: string[], rawQuery: string, fields: { primary: string; secondary: string }): number {
  const primary = fields.primary.toLowerCase();
  const secondary = fields.secondary.toLowerCase();
  const fullQuery = rawQuery.trim().toLowerCase();
  let score = 0;

  if (fullQuery && primary.includes(fullQuery)) score += 12;
  if (fullQuery && secondary.includes(fullQuery)) score += 6;

  for (const token of tokens) {
    if (primary.includes(token)) score += 4;
    else if (secondary.includes(token)) score += 2;
  }
  return score;
}

const SearchCatalogSchema = z.object({
  query: z.string().min(1).max(200).describe('User search query in English, Filipino, or Taglish.'),
  type: z.enum(['tool', 'product', 'all']).optional().describe('Filter by tool, product, or all (default all).'),
  category: z.string().max(60).optional().describe('Optional tool category ID (writing, academic, pdf, image, finance, household, business, design) or product category.'),
  limit: z.number().int().min(1).max(10).optional().describe('Max number of results to return per type (default 5).'),
});

const searchCatalogTool: AgentTool<typeof SearchCatalogSchema> = {
  name: 'search_catalog',
  description: 'Search The Idea Shelf catalog of 111 tools and 13 Digital Store products using English, Filipino, or Taglish keywords.',
  parameters: SearchCatalogSchema,
  async execute(args) {
    const limit = args.limit ?? 5;
    const searchType = args.type ?? 'all';
    const catFilter = args.category?.trim().toLowerCase();
    const tokens = expandSearchTokens(args.query);

    const toolMatches: Array<{
      score: number;
      id: string;
      slug: string;
      name: string;
      category: string;
      description: string;
      status: 'live' | 'draft' | string;
      rawStatus: string;
      statusNote?: string;
      permanentlyFree: boolean;
      creditCost: number;
      freeTrialEligible: boolean;
    }> = [];

    if (searchType === 'all' || searchType === 'tool') {
      for (const tool of ALL_TOOLS) {
        if (catFilter && tool.category.toLowerCase() !== catFilter) continue;
        const score = scoreTextMatch(tokens, args.query, {
          primary: `${tool.name} ${tool.slug} ${tool.id}`,
          secondary: [
            tool.description,
            tool.category,
            ...(tool.keywords || []),
            ...(tool.tagalogKeywords || []),
          ].join(' '),
        });
        if (score > 0) {
          toolMatches.push({
            score,
            id: tool.id,
            slug: tool.slug,
            name: tool.name,
            category: tool.category,
            description: tool.description,
            status: tool.status === 'working' || tool.status === 'review_rate' ? 'live' : tool.status,
            rawStatus: tool.status,
            statusNote: tool.statusNote,
            permanentlyFree: tool.permanentlyFree,
            creditCost: tool.creditCost,
            freeTrialEligible: tool.freeTrialEligible,
          });
        }
      }
      toolMatches.sort((a, b) => b.score - a.score);
    }

    const productMatches: Array<{
      score: number;
      id: string;
      slug: string;
      name: string;
      tagline: string;
      category: string;
      division: string;
      pricePhp: number;
      status: 'live' | 'draft';
      hasFreeWebTrial: boolean;
    }> = [];

    if (searchType === 'all' || searchType === 'product') {
      for (const product of INITIAL_PRODUCTS) {
        if (
          catFilter &&
          product.category.toLowerCase() !== catFilter &&
          product.division.toLowerCase() !== catFilter
        ) {
          continue;
        }
        const score = scoreTextMatch(tokens, args.query, {
          primary: `${product.name} ${product.slug} ${product.id}`,
          secondary: `${product.tagline} ${product.description} ${product.category} ${product.division} ${product.relatedToolIds.join(' ')}`,
        });
        if (score > 0) {
          const isLive = product.status === 'published' || LIVE_INTERACTIVE_PRODUCT_IDS.has(product.id);
          productMatches.push({
            score,
            id: product.id,
            slug: product.slug,
            name: product.name,
            tagline: product.tagline,
            category: product.category,
            division: product.division,
            pricePhp: product.pricePhp,
            status: isLive ? 'live' : 'draft',
            hasFreeWebTrial: LIVE_INTERACTIVE_PRODUCT_IDS.has(product.id),
          });
        }
      }
      productMatches.sort((a, b) => b.score - a.score);
    }

    const topTools = toolMatches.slice(0, limit).map(({ score: _s, ...rest }) => rest);
    const topProducts = productMatches.slice(0, limit).map(({ score: _s, ...rest }) => rest);
    const hasIntegrityMatch = topTools.some(
      (t) => t.id === 'plagiarism-screening' || t.id === 'ai-writing-detection',
    );

    const actions: AgentAction[] = [];
    for (const t of topTools.slice(0, 2)) {
      actions.push({
        type: 'open_tool',
        label: `Open ${t.name}`,
        payload: { toolId: t.id, slug: t.slug },
      });
    }
    for (const p of topProducts.slice(0, 2)) {
      actions.push({
        type: 'open_product',
        label: `View ${p.name}`,
        payload: { productId: p.id, slug: p.slug },
      });
    }

    return {
      data: {
        totalToolsInCatalog: ALL_TOOLS.length,
        totalProductsInCatalog: INITIAL_PRODUCTS.length,
        categories: TOOL_CATEGORIES.map((c) => c.id),
        tools: topTools,
        products: topProducts,
        ...(hasIntegrityMatch ? { integrityCheckerStatus: getIntegrityCheckerStatus() } : {}),
      },
      actions,
    };
  },
};

const EmptySchema = z.object({});

const getMyAccountStatusTool: AgentTool<typeof EmptySchema> = {
  name: 'get_my_account_status',
  description: 'Read the signed-in user profile credit balance, remaining free uses, and active product licenses from Firestore.',
  parameters: EmptySchema,
  requiresAuth: true,
  async execute(_args, ctx) {
    const auth = ctx.auth!;
    const [profile, entitlements] = await Promise.all([
      getFirestoreDoc('users', auth.uid, auth.idToken).catch(() => null),
      queryFirestoreByField('productEntitlements', 'userId', auth.uid, auth.idToken, 20).catch(() => []),
    ]);

    const activeLicenses = entitlements
      .filter((e) => e.status === 'active')
      .map((e) => ({
        productId: String(e.productId || ''),
        licenseId: String(e.licenseId || ''),
        orderRef: String(e.orderRef || ''),
        issuedAt: String(e.issuedAt || ''),
      }));

    return {
      data: {
        signedIn: true,
        emailVerified: auth.emailVerified,
        creditBalance: typeof profile?.creditBalance === 'number' ? profile.creditBalance : 0,
        freeUsesRemaining: typeof profile?.freeUsesRemaining === 'number' ? profile.freeUsesRemaining : 10,
        activeLicenses,
      },
      actions: [
        {
          type: 'open_myshelf',
          label: 'Go to My Shelf',
          payload: { view: 'myshelf' },
        },
      ],
    };
  },
};

const getMyOrdersAndDownloadsTool: AgentTool<typeof EmptySchema> = {
  name: 'get_my_orders_and_downloads',
  description: 'Read the signed-in user QR Ph payment orders (pending, verified, rejected) and unlocked downloadable products/licenses.',
  parameters: EmptySchema,
  requiresAuth: true,
  async execute(_args, ctx) {
    const auth = ctx.auth!;
    const [orders, entitlements] = await Promise.all([
      queryFirestoreByField('paymentOrders', 'userId', auth.uid, auth.idToken, 20).catch(() => []),
      queryFirestoreByField('productEntitlements', 'userId', auth.uid, auth.idToken, 20).catch(() => []),
    ]);

    const normalizedOrders = orders
      .map((o) => ({
        orderRef: String(o.orderRef || ''),
        packageId: String(o.packageId || ''),
        packageName: String(o.packageName || ''),
        amountPhp: typeof o.amountPhp === 'number' ? o.amountPhp : 0,
        credits: typeof o.credits === 'number' ? o.credits : 0,
        status: String(o.status || 'pending_verification'),
        createdAt: String(o.createdAt || ''),
        verifiedAt: o.verifiedAt ? String(o.verifiedAt) : undefined,
        adminNote: o.adminNote ? String(o.adminNote) : undefined,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const unlockedProducts = entitlements
      .filter((e) => e.status === 'active')
      .map((e) => {
        const pid = String(e.productId || '');
        const catalogProduct = INITIAL_PRODUCTS.find((p) => p.id === pid);
        return {
          productId: pid,
          productName: catalogProduct?.name || pid,
          licenseId: String(e.licenseId || ''),
          orderRef: String(e.orderRef || ''),
          issuedAt: String(e.issuedAt || ''),
          hasPdfDownload: Boolean(catalogProduct?.hasAttachedFile),
        };
      });

    const actions: AgentAction[] = [
      {
        type: 'open_myshelf',
        label: 'Open My Shelf & Orders',
        payload: { view: 'myshelf' },
      },
    ];
    for (const u of unlockedProducts.slice(0, 2)) {
      actions.push({
        type: 'open_product',
        label: `Open ${u.productName}`,
        payload: { productId: u.productId },
      });
    }

    return {
      data: {
        ordersCount: normalizedOrders.length,
        orders: normalizedOrders,
        unlockedProductsCount: unlockedProducts.length,
        unlockedProducts,
        reminder: 'QR Ph orders marked pending_verification require manual verification by the owner before credits or downloads unlock.',
      },
      actions,
    };
  },
};

const RunVerifiedCalculatorSchema = z.object({
  calculator: z
    .enum(['13th_month', 'ph_salary_estimate', 'currency_convert', 'electricity_cost'])
    .describe('Which deterministic server-side calculator to run.'),
  inputs: z.object({
    monthlySalary: z.number().positive().max(100_000_000).optional().describe('Monthly basic salary in PHP (for 13th_month or ph_salary_estimate).'),
    monthsWorked: z.number().min(0.5).max(12).optional().describe('Months worked in the calendar year, 1-12 (for 13th_month, default 12).'),
    frequency: z.enum(['monthly', 'semi-monthly']).optional().describe('Pay period frequency (for ph_salary_estimate, default monthly).'),
    amount: z.number().positive().max(1_000_000_000).optional().describe('Amount to convert (for currency_convert).'),
    from: z.string().min(3).max(3).optional().describe('3-letter source ISO currency code, e.g. USD (for currency_convert).'),
    to: z.string().min(3).max(3).optional().describe('3-letter target ISO currency code, e.g. PHP (for currency_convert).'),
    watts: z.number().positive().max(50_000).optional().describe('Appliance or aircon wattage in watts (for electricity_cost).'),
    hoursPerDay: z.number().positive().max(24).optional().describe('Daily usage hours, 0-24 (for electricity_cost).'),
    daysPerMonth: z.number().positive().max(31).optional().describe('Days used per month, default 30 (for electricity_cost).'),
    ratePerKwh: z.number().positive().max(200).optional().describe('Electricity rate in PHP per kWh, default 12.50 (for electricity_cost).'),
  }),
});

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const runVerifiedCalculatorTool: AgentTool<typeof RunVerifiedCalculatorSchema> = {
  name: 'run_verified_calculator',
  description: 'Execute deterministic server-side Philippine calculators (13th month pay, PH salary estimate, live currency conversion, electricity cost) with exact figures.',
  parameters: RunVerifiedCalculatorSchema,
  async execute(args) {
    const { calculator, inputs } = args;

    if (calculator === '13th_month') {
      if (typeof inputs.monthlySalary !== 'number') {
        return { data: { error: 'MISSING_INPUT', message: 'Please provide monthlySalary (in PHP) to compute 13th month pay.' } };
      }
      const months = inputs.monthsWorked ?? 12;
      const thirteenthMonthPhp = round2((inputs.monthlySalary * months) / 12);
      const taxExemptCapPhp = DEFAULT_RATE_CONFIG.thirteenthMonthTaxExemptCap;
      const taxExemptPortionPhp = round2(Math.min(thirteenthMonthPhp, taxExemptCapPhp));
      const taxableExcessPhp = round2(Math.max(0, thirteenthMonthPhp - taxExemptCapPhp));

      return {
        data: {
          calculator: '13th_month',
          monthlySalaryPhp: inputs.monthlySalary,
          monthsWorked: months,
          thirteenthMonthPayPhp: thirteenthMonthPhp,
          taxExemptCapPhp,
          taxExemptPortionPhp,
          taxableExcessPhp,
          disclaimer: 'Reference estimate under PD 851 & BIR TRAIN ₱90,000 cap. Confirm against company payroll policy and latest BIR circulars.',
        },
        actions: [
          {
            type: 'open_tool',
            label: 'Open 13th Month Pay Calculator',
            payload: { toolId: '13th-month-pay-calculator', slug: '13th-month-pay-calculator' },
          },
        ],
      };
    }

    if (calculator === 'ph_salary_estimate') {
      if (typeof inputs.monthlySalary !== 'number') {
        return { data: { error: 'MISSING_INPUT', message: 'Please provide monthlySalary (in PHP) to compute PH salary deductions.' } };
      }
      const frequency: PayFrequency = inputs.frequency ?? 'monthly';
      const row = computePayrollRow(
        {
          id: 'estimate',
          name: 'Estimate',
          role: '',
          department: '',
          monthlySalary: inputs.monthlySalary,
          allowancesPeriod: 0,
          nonTaxableAllowancePeriod: 0,
          overtimeHours: 0,
          absentDays: 0,
          undertimeMinutes: 0,
          otherDeductions: 0,
          monthsWorkedThisYear: 12,
        },
        frequency,
        DEFAULT_RATE_CONFIG,
      );

      return {
        data: {
          calculator: 'ph_salary_estimate',
          frequency,
          monthlySalaryPhp: inputs.monthlySalary,
          grossPayPeriodPhp: row.grossPay,
          sssEmployeePhp: row.sss,
          philHealthEmployeePhp: row.philHealth,
          pagIbigEmployeePhp: row.pagIbig,
          birWithholdingTaxPhp: row.withholdingTax,
          totalDeductionsPhp: row.totalDeductions,
          netPayPeriodPhp: row.netPay,
          disclaimer: 'Reference estimate based on SSS, PhilHealth, Pag-IBIG, and BIR TRAIN schedules. Verify against the latest official agency circulars before formal remittance.',
        },
        actions: [
          {
            type: 'open_tool',
            label: 'Open Philippine Salary Calculator',
            payload: { toolId: 'philippine-salary-calculator', slug: 'philippine-salary-calculator' },
          },
        ],
      };
    }

    if (calculator === 'currency_convert') {
      if (typeof inputs.amount !== 'number' || !inputs.from || !inputs.to) {
        return { data: { error: 'MISSING_INPUT', message: 'Please provide amount, from currency (e.g. USD), and to currency (e.g. PHP).' } };
      }
      const from = normalizeCurrencyCode(inputs.from, 'USD');
      const to = normalizeCurrencyCode(inputs.to, 'PHP');
      const fx = await fetchLiveExchangeRates(from);
      if (!fx || typeof fx.rates[to] !== 'number') {
        return {
          data: {
            error: 'FX_UNAVAILABLE',
            message: `Live exchange rate for ${from} to ${to} is temporarily unavailable. You can use the Currency Converter tool with a manual rate.`,
          },
          actions: [
            {
              type: 'open_tool',
              label: 'Open Currency Converter',
              payload: { toolId: 'currency-converter', slug: 'currency-converter' },
            },
          ],
        };
      }
      const rate = fx.rates[to];
      const convertedAmount = round2(inputs.amount * rate);
      return {
        data: {
          calculator: 'currency_convert',
          amount: inputs.amount,
          from,
          to,
          exchangeRate: rate,
          convertedAmount,
          updatedAt: fx.updatedAt,
          source: fx.source,
        },
        actions: [
          {
            type: 'open_tool',
            label: 'Open Currency Converter',
            payload: { toolId: 'currency-converter', slug: 'currency-converter' },
          },
        ],
      };
    }

    // electricity_cost
    if (typeof inputs.watts !== 'number' || typeof inputs.hoursPerDay !== 'number') {
      return { data: { error: 'MISSING_INPUT', message: 'Please provide watts and hoursPerDay to estimate electricity cost.' } };
    }
    const daysPerMonth = inputs.daysPerMonth ?? 30;
    const ratePerKwh = inputs.ratePerKwh ?? 12.5;
    const kwhPerDay = round2((inputs.watts / 1000) * inputs.hoursPerDay);
    const kwhPerMonth = round2(kwhPerDay * daysPerMonth);
    const costPerDayPhp = round2(kwhPerDay * ratePerKwh);
    const costPerMonthPhp = round2(kwhPerMonth * ratePerKwh);
    const isAirconLikely = inputs.watts >= 600;

    return {
      data: {
        calculator: 'electricity_cost',
        watts: inputs.watts,
        hoursPerDay: inputs.hoursPerDay,
        daysPerMonth,
        ratePerKwhPhp: ratePerKwh,
        kwhPerDay,
        kwhPerMonth,
        costPerDayPhp,
        costPerMonthPhp,
        note: 'Estimated using a reference rate (adjust ratePerKwh to match your latest Meralco or electric cooperative bill).',
      },
      actions: [
        {
          type: 'open_tool',
          label: isAirconLikely ? 'Open Aircon Consumption Calculator' : 'Open Appliance Electricity Calculator',
          payload: {
            toolId: isAirconLikely ? 'aircon-consumption-calculator' : 'appliance-electricity-calculator',
            slug: isAirconLikely ? 'aircon-consumption-calculator' : 'appliance-electricity-calculator',
          },
        },
      ],
    };
  },
};

const CreateSupportTicketSchema = z.object({
  category: z.enum(['payment', 'download', 'tool_bug', 'account', 'other']).describe('Support issue category.'),
  subject: z.string().min(3).max(160).describe('Short descriptive subject line.'),
  details: z.string().min(10).max(3200).describe('Detailed description of the issue, tool/product name, and any error observed.'),
  relatedOrderRef: z.string().max(80).optional().describe('Optional QR Ph order reference (e.g. TIS-2026-XXXXXXXX) or payment reference number.'),
});

const createSupportTicketTool: AgentTool<typeof CreateSupportTicketSchema> = {
  name: 'create_support_ticket',
  description: 'Submit a validated support ticket into Firestore linked to the signed-in user account.',
  parameters: CreateSupportTicketSchema,
  requiresAuth: true,
  async execute(args, ctx) {
    const auth = ctx.auth!;
    if (!auth.emailVerified) {
      return {
        data: {
          error: 'EMAIL_NOT_VERIFIED',
          message: 'Your Google account email must be verified before submitting a support ticket.',
        },
        actions: [
          {
            type: 'open_myshelf',
            label: 'Go to My Shelf',
            payload: { view: 'myshelf' },
          },
        ],
      };
    }

    const ticketId = `tkt_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
    const formattedSubject = `[${args.category.toUpperCase()}] ${args.subject.trim()}`.slice(0, 200);
    const formattedMessage = [
      args.details.trim(),
      args.relatedOrderRef ? `\nRelated Order / Payment Ref: ${args.relatedOrderRef.trim()}` : '',
      ctx.pageContext ? `\nContext: ${ctx.pageContext}` : '',
    ]
      .join('')
      .trim()
      .slice(0, 4000);

    // Strictly matches firestore.rules isValidSupportTicket hasOnly whitelist
    await createFirestoreDoc(
      'supportTickets',
      ticketId,
      {
        userId: auth.uid,
        userEmail: auth.email.slice(0, 200),
        subject: formattedSubject,
        message: formattedMessage,
        status: 'open',
        createdAt: new Date().toISOString(),
      },
      auth.idToken,
    );

    return {
      data: {
        ticketId,
        status: 'open',
        subject: formattedSubject,
        createdAt: new Date().toISOString(),
      },
      actions: [
        {
          type: 'open_myshelf',
          label: 'View My Shelf',
          payload: { view: 'myshelf' },
        },
      ],
    };
  },
};

export function createShelfAssistantTools(): AgentTool<any>[] {
  return [
    createLoadSkillTool('shelf-assistant'),
    searchCatalogTool,
    getMyAccountStatusTool,
    getMyOrdersAndDownloadsTool,
    runVerifiedCalculatorTool,
    createSupportTicketTool,
  ];
}
