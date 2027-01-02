export interface HealthFaqItem {
  question: string;
  answer: string;
}

export interface HealthToolMeta {
  slug: string;
  name: string;
  shortTag: string;
  description: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  methodology: string[];
  references: Array<{ name: string; note: string }>;
  faqs: HealthFaqItem[];
  articleSlug: string;
  relatedSlugs: string[];
}

export interface HealthArticleSection {
  h2: string;
  paragraphs: string[];
  subsections?: Array<{ h3: string; body: string }>;
}

export interface HealthArticleMeta {
  slug: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  excerpt: string;
  calculatorSlug: string;
  readingTimeMinutes: number;
  updatedAt: string;
  sections: HealthArticleSection[];
}

export const HEALTH_DISCLAIMER =
  'This tool is for general education only and is not medical advice, diagnosis, or treatment. Always consult a qualified healthcare professional.';

export const HEALTH_EVIDENCE_STANDARD = {
  title: 'Evidence-Based Reference Summary',
  summary:
    'Formulas, cutoffs, and educational ranges on this page are compiled from published peer-reviewed studies, international clinical guidelines, and official Philippine food composition references (WHO/WPRO, AHA/ACC, ADA, NKF KDOQI, STRAW+10, PROT-AGE/ESPEN, International PCOS Guideline, and DOST-FNRI PhilFCT).',
  lastUpdated: 'January 2027',
};

export const HEALTH_HUB_SEO = {
  h1: 'Health & Wellness Calculators & Tools',
  seoTitle: 'Health & Wellness Calculators & Tools (Philippines) — Free Browser Utilities | The Idea Shelf',
  metaDescription:
    'Free, private, browser-based health and wellness calculators built from published research for the Philippines: protein needs, menopause stages, PCOS tracker, Filipino carb & renal food checkers, blood pressure, and Asian BMI.',
  intro:
    'Practical, privacy-first health and nutrition calculators built from published clinical studies and guidelines for everyday Philippine use. Every calculation and tracker runs 100% inside your browser—no accounts, no uploads, and no personal health data leaves your device.',
};

export const HEALTH_STANDARDS_SEO = {
  h1: 'Our Health Content Standards',
  seoTitle: 'Our Health Content Standards & Published Research Sources | The Idea Shelf',
  metaDescription:
    'How The Idea Shelf PH compiles educational health calculators and guides from published peer-reviewed studies, international guidelines, and DOST-FNRI data.',
};

export const HEALTH_CATEGORY_ICON_SRC = '/shelf/category-health-wellness.webp';

export function getHealthToolIconSrc(slug: string): string {
  return `/shelf/health-${slug}.webp`;
}

export const HEALTH_TOOLS: HealthToolMeta[] = [
  {
    slug: 'protein-needs-calculator',
    name: 'Protein Needs Calculator',
    shortTag: 'Nutrition · RDA & Age 50+',
    description:
      'Estimate daily protein targets in grams and g/kg based on sex, age, weight, activity level, fitness goal, pregnancy, menopause, and age 50+ sarcopenia guidance.',
    h1: 'Protein Needs Calculator (Daily Grams, Menopause & Age 50+)',
    seoTitle: 'Protein Needs Calculator — Daily Grams for Women Over 40, Menopause & Fitness | The Idea Shelf',
    metaDescription:
      'Calculate daily protein needs in grams and g/kg with adjustments for activity, muscle gain, fat loss, pregnancy, menopause, and age 50+ sarcopenia prevention.',
    methodology: [
      'Baseline adult protein intake starts from the World Health Organization (WHO) / National Academies Recommended Dietary Allowance (RDA) of 0.8 g per kg body weight per day for sedentary healthy adults.',
      'Higher activity levels, resistance training, and fat-loss phases use evidence-based sports nutrition ranges (1.2–2.0 g/kg/day) published by the International Society of Sports Nutrition (ISSN) and Academy of Nutrition and Dietetics.',
      'For adults aged 50+ and women navigating perimenopause or menopause, the calculator incorporates higher anabolic-resistance ranges (1.0–1.2+ g/kg/day) recommended by the PROT-AGE Study Group and ESPEN geriatric nutrition guidelines to help preserve lean muscle mass. Pregnancy adds a reference increment (~1.1 g/kg or +25 g/day in 2nd–3rd trimester) per Institute of Medicine / ACOG references.',
    ],
    references: [
      { name: 'WHO / FAO / UNU', note: 'Protein and Amino Acid Requirements in Human Nutrition (0.8 g/kg baseline RDA)' },
      { name: 'PROT-AGE Study Group / ESPEN', note: 'Higher daily protein guidance (1.0–1.2 g/kg+) for adults over 50' },
      { name: 'ISSN Position Stand', note: 'Protein and exercise ranges (1.4–2.0 g/kg) for active individuals' },
      { name: 'DOST-FNRI PDRI', note: 'Philippine Dietary Reference Intakes & local Filipino protein portions' },
    ],
    faqs: [
      {
        question: 'How much protein do women over 40 or in menopause generally need?',
        answer:
          'While the basic minimum RDA is 0.8 g/kg/day, many clinical nutrition guidelines suggest 1.0–1.2 g/kg/day (and up to 1.4–1.6 g/kg/day with regular strength training) to support muscle preservation during midlife hormonal shifts. Confirm your personal target with a physician or registered nutritionist-dietitian.',
      },
      {
        question: 'Should I use my current weight or ideal weight if I have obesity?',
        answer:
          'Protein formulas based on total body weight can overestimate needs at higher body weights. Many dietitians calculate protein using an adjusted or goal body weight; discuss the right reference weight with your clinician.',
      },
      {
        question: 'Is high protein safe if I have kidney disease?',
        answer:
          'People with chronic kidney disease (CKD) often require individualized protein limits set by a nephrologist and renal dietitian. Do not apply general fitness protein targets if you have reduced kidney function.',
      },
      {
        question: 'What are easy Filipino food sources to reach my daily protein target?',
        answer:
          'Affordable local options include eggs (~6 g each), grilled bangus or tilapia (~22–25 g per 100 g), chicken breast (~27–30 g per 100 g), firm tokwa (~10–12 g per 100 g), and monggo (~7 g per cooked cup).',
      },
    ],
    articleSlug: 'protein-women-over-40',
    relatedSlugs: ['bmi-waist-to-height-calculator', 'menopause-symptom-timeline-estimator', 'diabetes-carb-counting-helper'],
  },
  {
    slug: 'menopause-symptom-timeline-estimator',
    name: 'Menopause Symptom Timeline Estimator',
    shortTag: 'Women’s Health · STRAW+10',
    description:
      'Estimate whether your cycle pattern and symptoms align with premenopause, perimenopause, or postmenopause, with an educational timeline and doctor-visit checklist.',
    h1: 'Menopause & Perimenopause Symptom Timeline Estimator',
    seoTitle: 'Menopause Symptom Timeline Estimator — Perimenopause Stages & Doctor Checklist | The Idea Shelf',
    metaDescription:
      'Check where your cycle changes and symptoms fit along the STRAW+10 menopause stages (pre, peri, post) with an educational timeline and OB-GYN visit checklist.',
    methodology: [
      'Staging logic follows the STRAW+10 (Stages of Reproductive Aging Workshop + 10) consensus framework used internationally by gynecologists and endocrinologists.',
      'Early perimenopause is typically characterized by persistent cycle-length variation of 7 or more days; late perimenopause involves intervals of amenorrhea of 60 days or more; postmenopause is defined retrospectively after 12 consecutive months without a menstrual period (in the absence of other medical causes or hormonal suppression).',
      'Symptom clusters (vasomotor symptoms, sleep disruption, mood changes, genitourinary symptoms) provide educational context for a structured OB-GYN discussion—not a clinical diagnosis.',
    ],
    references: [
      { name: 'STRAW+10 Collaborative Group', note: 'Executive Summary of the Stages of Reproductive Aging Workshop + 10' },
      { name: 'The Menopause Society (NAMS)', note: 'Clinical practice guidance on perimenopause and menopause transition' },
      { name: 'WHO', note: 'Menopause fact sheet & global reproductive aging overview' },
    ],
    faqs: [
      {
        question: 'At what age does perimenopause usually start in the Philippines?',
        answer:
          'Perimenopause commonly begins in the early-to-mid 40s and can span 4 to 8 years before the final menstrual period, which typically occurs around ages 48 to 52. Individual timelines vary widely.',
      },
      {
        question: 'Do I need a hormone blood test (FSH) to know if I am in perimenopause?',
        answer:
          'In women over 45 with typical cycle changes and symptoms, guidelines generally assess perimenopause clinically rather than relying on a single FSH blood test, because hormone levels fluctuate dramatically day to day. Your OB-GYN may still order thyroid, CBC, or other labs to rule out look-alike causes.',
      },
      {
        question: 'When should bleeding changes be evaluated promptly by a doctor?',
        answer:
          'Very heavy bleeding, bleeding between periods, bleeding after sex, or any vaginal bleeding occurring after 12 consecutive months without a period should always be evaluated promptly by an OB-GYN.',
      },
    ],
    articleSlug: 'perimenopause-stage-by-stage-guide',
    relatedSlugs: ['protein-needs-calculator', 'pcos-symptom-cycle-tracker', 'bmi-waist-to-height-calculator'],
  },
  {
    slug: 'pcos-symptom-cycle-tracker',
    name: 'PCOS Symptom & Cycle Tracker',
    shortTag: 'Women’s Health · Local-Only',
    description:
      'Log menstrual cycle dates, PCOS symptoms, and daily lifestyle flags privately in your browser’s localStorage with a monthly summary—zero accounts, zero cloud sync.',
    h1: 'Private PCOS Symptom & Cycle Tracker (100% Local Browser Log)',
    seoTitle: 'PCOS Symptom & Cycle Tracker — Private Local Browser Log (No Account) | The Idea Shelf',
    metaDescription:
      'Track PCOS cycle dates, symptoms, and lifestyle habits privately in your browser with localStorage. No sign-up, no server uploads, plus monthly summary view.',
    methodology: [
      'Designed around common self-monitoring dimensions discussed in the International Evidence-Based Guideline for the Assessment and Management of PCOS (Monash / ESHRE / ASRM): cycle interval regularity, androgenic symptoms, energy/mood shifts, and lifestyle anchors (sleep, movement, balanced meals).',
      'All entries are stored exclusively in your own browser’s localStorage on your current device. No health logs are transmitted to any server, analytics tool, or third party. You can export a plain text summary for your OB-GYN or endocrinologist appointment, or wipe your local data at any time.',
    ],
    references: [
      { name: 'International PCOS Guideline (2023)', note: 'Evidence-based assessment and management of polycystic ovary syndrome' },
      { name: 'ACOG', note: 'Polycystic Ovary Syndrome (PCOS) patient education' },
    ],
    faqs: [
      {
        question: 'Does my PCOS log get uploaded to a server or cloud account?',
        answer:
          'No. Everything is saved strictly inside your browser’s localStorage on your own phone or computer. Clearing your browser site data or switching devices will not carry logs over unless you copy/export your summary.',
      },
      {
        question: 'Can tracking symptoms diagnose PCOS?',
        answer:
          'No. PCOS diagnosis requires formal medical evaluation (typically using Rotterdam criteria: ovulatory dysfunction, clinical/biochemical hyperandrogenism, and/or polycystic ovarian morphology on ultrasound, while excluding other conditions) by a qualified OB-GYN or endocrinologist.',
      },
      {
        question: 'What information is most helpful to bring to my OB-GYN visit?',
        answer:
          'Bring at least 3–6 months of cycle start dates, cycle length range, notes on acne/hair/weight or fatigue patterns, and any current medications or supplements.',
      },
    ],
    articleSlug: 'pcos-diet-basics-filipino-kitchens',
    relatedSlugs: ['diabetes-carb-counting-helper', 'bmi-waist-to-height-calculator', 'menopause-symptom-timeline-estimator'],
  },
  {
    slug: 'diabetes-carb-counting-helper',
    name: 'Diabetes Carb Counting Helper',
    shortTag: 'Diabetes · Filipino Foods',
    description:
      'Look up carbohydrate estimates for common Filipino foods (rice variants, pandesal, pancit, ulam, tropical fruits) in household units and build a full plate total.',
    h1: 'Filipino Food Carb Counting Helper & Plate Builder',
    seoTitle: 'Carb Counter for Filipino Food — Rice, Pandesal, Pancit & Ulam Plate Builder | The Idea Shelf',
    metaDescription:
      'Count carbohydrates in Filipino meals—white/brown rice, pandesal, pancit, adobo, sinigang, mango, and lanzones—using household portions and a full-plate builder.',
    methodology: [
      'Carbohydrate and fiber estimates are compiled from the DOST-FNRI Philippine Food Composition Tables (PhilFCT) and American Diabetes Association (ADA) carbohydrate exchange conventions (1 standard carb choice ≈ 15 g total carbohydrate).',
      'Household portions (cups, pieces, slices, medium bowls) reflect typical Philippine home and carinderia servings. Because recipes vary across households and restaurants (especially added sugar in sauces or drinks), treat plate totals as practical educational estimates rather than exact laboratory values.',
    ],
    references: [
      { name: 'DOST-FNRI PhilFCT', note: 'Philippine Food Composition Tables (local rice, ulam, and tropical fruit data)' },
      { name: 'American Diabetes Association (ADA)', note: 'Standards of Care in Diabetes & Carbohydrate Counting basics (15 g = 1 choice)' },
      { name: 'WHO', note: 'Healthy diet and glycemic management references' },
    ],
    faqs: [
      {
        question: 'How many carbs are in 1 cup of Filipino white rice?',
        answer:
          'One standard cooked cup (~160 g) of steamed white rice contains roughly 45 grams of carbohydrates—equivalent to about 3 standard 15-gram carbohydrate exchanges.',
      },
      {
        question: 'How many carbs should a person with diabetes eat per meal?',
        answer:
          'There is no single carb target for everyone. Many adults are guided toward roughly 30–60 g of carbs per meal depending on body size, activity, medications, and blood glucose goals. Ask your physician or Registered Nutritionist-Dietitian (RND) for your individualized meal plan.',
      },
      {
        question: 'Are brown rice and red rice carb-free?',
        answer:
          'No—brown and red rice have almost the same total carbohydrates per cup (~41–42 g) as white rice (~45 g), but their extra fiber can help soften post-meal blood sugar spikes. Portion size still matters.',
      },
    ],
    articleSlug: 'diabetes-friendly-filipino-food-swaps',
    relatedSlugs: ['renal-diet-potassium-phosphorus-checker', 'gestational-diabetes-risk-checker', 'bmi-waist-to-height-calculator'],
  },
  {
    slug: 'renal-diet-potassium-phosphorus-checker',
    name: 'Renal Diet Potassium & Phosphorus Checker',
    shortTag: 'Kidney Health · Filipino Foods',
    description:
      'Check estimated potassium (mg) and phosphorus (mg) in Filipino foods, flag high- vs. low-potassium choices, and track a daily educational running total.',
    h1: 'Renal Diet Filipino Food List — Potassium & Phosphorus Checker',
    seoTitle: 'Renal Diet Filipino Food List — Potassium (K) & Phosphorus (P) Checker | The Idea Shelf',
    metaDescription:
      'Check potassium and phosphorus estimates in common Filipino vegetables, fruits, rice, and ulam with high/low-K flags and a daily meal running total. Free.',
    methodology: [
      'Potassium (K) and phosphorus (P) reference values are drawn from National Kidney Foundation (NKF KDOQI) nutrition tables, USDA FoodData Central, and DOST-FNRI PhilFCT estimates.',
      'Potassium flags follow standard NKF educational thresholds per serving: Low (≤ 150 mg), Moderate (151–200 mg), and High (> 200 mg). Typical educational daily reference ranges shown in the tracker (e.g., 2,000 mg/day potassium and 800–1,000 mg/day phosphorus) are general illustrations—actual renal limits must always be set by your nephrologist and renal dietitian based on your latest lab results (serum K, P, eGFR, and dialysis status).',
    ],
    references: [
      { name: 'National Kidney Foundation (NKF KDOQI)', note: 'Clinical Practice Guideline for Nutrition in CKD' },
      { name: 'DOST-FNRI PhilFCT / USDA', note: 'Reference mineral content of Philippine staples, fruits, and vegetables' },
    ],
    faqs: [
      {
        question: 'Which Filipino vegetables are generally lower in potassium?',
        answer:
          'In 1/2-cup cooked portions, sayote, upo, repolyo (cabbage), peeled pipino, talong, and sitaw are typically lower in potassium than kalabasa, malunggay, tomatoes, potatoes, kamote, or monggo.',
      },
      {
        question: 'Why is buko juice flagged as very high in potassium?',
        answer:
          'One cup (240 ml) of fresh coconut water (buko juice) can contain roughly 500–600 mg of potassium, which can rapidly elevate blood potassium in people with advanced kidney disease.',
      },
      {
        question: 'Does boiling vegetables remove all potassium?',
        answer:
          'Peeling, cutting into small pieces, soaking, and double-boiling (leaching) can reduce potassium in root crops like potatoes or kamote, but it does not remove all potassium. Portion control and lab monitoring remain essential.',
      },
    ],
    articleSlug: 'low-potassium-filipino-foods-list',
    relatedSlugs: ['diabetes-carb-counting-helper', 'blood-pressure-category-checker', 'protein-needs-calculator'],
  },
  {
    slug: 'gestational-diabetes-risk-checker',
    name: 'Gestational Diabetes Risk & Info Checker',
    shortTag: 'Maternal Health · Educational',
    description:
      'Review standard gestational diabetes mellitus (GDM) risk factors in an educational questionnaire and learn what to ask your OB-GYN about OGTT screening.',
    h1: 'Gestational Diabetes (GDM) Risk Factor & Info Checker',
    seoTitle: 'Gestational Diabetes Risk Checker (Philippines) — Educational OB-GYN Guide | The Idea Shelf',
    metaDescription:
      'Check standard gestational diabetes (GDM) risk factors with an educational questionnaire and learn about Philippine OB-GYN OGTT screening timelines. Not a diagnosis.',
    methodology: [
      'Risk factors are adapted from American Diabetes Association (ADA), American College of Obstetricians and Gynecologists (ACOG), and Philippine Obstetrical and Gynecological Society (POGS) prenatal screening guidelines.',
      'In the Philippines, Southeast Asian ethnicity itself carries elevated baseline diabetes risk, so universal prenatal screening via Oral Glucose Tolerance Test (OGTT) is routinely discussed by OB-GYNs (often early if high-risk factors are present, and standardly at 24–28 weeks of gestation).',
      'This checklist only highlights educational risk factors to discuss at your prenatal visit—it cannot diagnose or rule out gestational diabetes.',
    ],
    references: [
      { name: 'ADA Standards of Care', note: 'Classification and Diagnosis of Diabetes & Management in Pregnancy' },
      { name: 'ACOG / POGS', note: 'Gestational Diabetes Mellitus screening & prenatal care guidance' },
      { name: 'WHO', note: 'Diagnostic Criteria and Classification of Hyperglycaemia First Detected in Pregnancy' },
    ],
    faqs: [
      {
        question: 'Does a low risk score mean I can skip my OGTT lab test?',
        answer:
          'No. Many pregnant women without obvious risk factors still develop gestational diabetes. Always follow your OB-GYN’s recommended OGTT schedule (typically 24–28 weeks, or earlier if risk factors are present).',
      },
      {
        question: 'Why is gestational diabetes common in the Philippines?',
        answer:
          'Asian and Southeast Asian populations have a higher baseline predisposition to insulin resistance during pregnancy, especially alongside family history of type 2 diabetes, PCOS, or higher pre-pregnancy BMI.',
      },
      {
        question: 'What happens if my OB-GYN diagnoses gestational diabetes?',
        answer:
          'Most cases are managed first with individualized medical nutrition therapy, safe prenatal physical activity, and home blood glucose monitoring, with insulin or medication added if needed to keep mother and baby safe.',
      },
    ],
    articleSlug: 'gestational-diabetes-philippines-guide',
    relatedSlugs: ['diabetes-carb-counting-helper', 'pcos-symptom-cycle-tracker', 'blood-pressure-category-checker'],
  },
  {
    slug: 'blood-pressure-category-checker',
    name: 'Blood Pressure Category Checker',
    shortTag: 'Heart Health · AHA/ACC',
    description:
      'Enter your systolic and diastolic blood pressure (mmHg) to see the standard AHA/ACC educational category and plain-language next steps.',
    h1: 'Blood Pressure Category Checker (AHA/ACC Reference)',
    seoTitle: 'Blood Pressure Category Checker — AHA Systolic & Diastolic Guide | The Idea Shelf',
    metaDescription:
      'Check your systolic and diastolic blood pressure reading against standard AHA/ACC categories (Normal, Elevated, Stage 1, Stage 2) with plain-language context.',
    methodology: [
      'Categories follow the American Heart Association (AHA) / American College of Cardiology (ACC) Blood Pressure Guidelines: Normal (<120 and <80 mmHg), Elevated (120–129 and <80 mmHg), Stage 1 High Range (130–139 or 80–89 mmHg), Stage 2 High Range (≥140 or ≥90 mmHg), and Severe Elevation / Hypertensive Crisis Alert (>180 and/or >120 mmHg).',
      'When systolic and diastolic readings fall into different categories, guidelines classify the reading under the higher category. A single elevated reading is not a diagnosis of hypertension—clinicians evaluate repeated properly taken measurements over time.',
    ],
    references: [
      { name: 'AHA / ACC Guidelines', note: 'Guideline for the Prevention, Detection, Evaluation, and Management of High Blood Pressure in Adults' },
      { name: 'WHO', note: 'Hypertension fact sheet & home blood pressure monitoring technique' },
    ],
    faqs: [
      {
        question: 'What if my systolic and diastolic numbers fall in different categories?',
        answer:
          'Per AHA/ACC guidelines, the higher category applies. For example, a reading of 136/78 mmHg falls into the Stage 1 range because the systolic number is between 130 and 139.',
      },
      {
        question: 'How should I take an accurate home blood pressure reading?',
        answer:
          'Rest quietly for 5 minutes beforehand, avoid caffeine/exercise/smoking for 30 minutes, sit with back supported and feet flat on the floor, rest your upper arm at heart level, and use a properly sized upper-arm cuff.',
      },
      {
        question: 'When should a high blood pressure reading prompt urgent medical care?',
        answer:
          'If your reading is above 180/120 mmHg—especially if accompanied by chest pain, shortness of breath, severe headache, vision changes, weakness, numbness, or difficulty speaking—seek emergency medical care immediately.',
      },
    ],
    articleSlug: 'reading-your-blood-pressure-numbers',
    relatedSlugs: ['bmi-waist-to-height-calculator', 'renal-diet-potassium-phosphorus-checker', 'diabetes-carb-counting-helper'],
  },
  {
    slug: 'bmi-waist-to-height-calculator',
    name: 'BMI + Waist-to-Height Ratio Calculator',
    shortTag: 'Body Metrics · Asian WHO',
    description:
      'Calculate both Body Mass Index (with WHO Asian-Pacific cutoffs for Filipino/Asian adults) and Waist-to-Height Ratio (WHtR) side by side.',
    h1: 'BMI & Waist-to-Height Ratio Calculator (WHO Asian-Pacific Cutoffs)',
    seoTitle: 'BMI & Waist-to-Height Ratio Calculator — Asian & Filipino WHO Cutoffs | The Idea Shelf',
    metaDescription:
      'Compute your BMI with WHO Asian-Pacific cutoffs (23.0 overweight, 25.0 obesity) and Waist-to-Height Ratio (0.5 threshold) instantly in your browser. Free.',
    methodology: [
      'Body Mass Index is computed as weight (kg) divided by height squared (m²). Because Asian and Filipino populations experience elevated cardiometabolic risk at lower BMI levels than European populations, this tool displays the WHO Asia-Pacific cutoffs (<18.5 Underweight, 18.5–22.9 Normal, 23.0–24.9 Overweight / At Risk, 25.0–29.9 Obese Class I, ≥30.0 Obese Class II) alongside standard global WHO cutoffs for clear comparison.',
      'Waist-to-Height Ratio (WHtR = waist circumference ÷ height, in the same units) complements BMI by screening central (visceral) adiposity. A widely used public-health guideline (Ashwell / NICE) is keeping waist circumference below half of your height (WHtR < 0.50).',
    ],
    references: [
      { name: 'WHO Western Pacific Region (WPRO)', note: 'The Asia-Pacific Perspective: Redefining Obesity and Its Treatment' },
      { name: 'NICE Guideline (UK) / Ashwell et al.', note: 'Waist-to-height ratio (<0.50 healthy central adiposity benchmark)' },
      { name: 'DOST-FNRI', note: 'Philippine National Nutrition Survey adult anthropometry references' },
    ],
    faqs: [
      {
        question: 'Why are Asian BMI cutoffs lower than standard Western BMI cutoffs?',
        answer:
          'Research coordinated by the WHO Western Pacific Region showed that Asian adults tend to carry higher body fat and visceral fat at the same BMI compared with European adults, leading to earlier risk for type 2 diabetes and hypertension starting around BMI 23.0.',
      },
      {
        question: 'Why check Waist-to-Height Ratio alongside BMI?',
        answer:
          'BMI alone cannot tell muscle from fat or show where fat is stored. Waist-to-Height Ratio helps flag central abdominal fat—even in people whose BMI looks normal.',
      },
      {
        question: 'How do I measure my waist circumference accurately?',
        answer:
          'Stand relaxed, breathe out gently, and wrap a flexible tape measure horizontally around your midsection midway between the bottom of your lowest rib and the top of your hip bone (roughly around the navel).',
      },
    ],
    articleSlug: 'why-bmi-is-different-for-asian-populations',
    relatedSlugs: ['protein-needs-calculator', 'blood-pressure-category-checker', 'diabetes-carb-counting-helper'],
  },
];

export const HEALTH_ARTICLES: HealthArticleMeta[] = [
  {
    slug: 'protein-women-over-40',
    title: 'How much protein do women over 40 actually need?',
    seoTitle: 'How Much Protein Do Women Over 40 Actually Need? (PH Guide) | The Idea Shelf',
    metaDescription:
      'Evidence-based guide to daily protein targets for women over 40 and in perimenopause/menopause, plus practical Filipino meal examples.',
    excerpt:
      'Why the 0.8 g/kg baseline RDA is only a minimum floor after age 40, how hormonal shifts affect muscle retention, and how to hit your daily protein target with everyday Filipino meals.',
    calculatorSlug: 'protein-needs-calculator',
    readingTimeMinutes: 7,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Why the Standard 0.8 g/kg RDA Is Only a Starting Floor',
        paragraphs: [
          'Most adults have heard the standard World Health Organization (WHO) and National Academies Recommended Dietary Allowance (RDA) of 0.8 grams of protein per kilogram of body weight per day. However, nitrogen-balance studies that established 0.8 g/kg were designed primarily to prevent overt deficiency in younger, sedentary adults—not to optimize skeletal muscle preservation, bone mineral density, or metabolic resilience during midlife.',
          'In a typical Philippine rice-heavy day—for example, two pandesal with 3-in-1 coffee at breakfast (~6 g protein), a small portion of pork sinigang with two cups of rice at lunch (~20 g), and a modest piece of fried fish with rice at dinner (~22 g)—total daily intake often hovers around 45–50 grams. For a 60 kg woman, that barely reaches 0.75–0.83 g/kg and leaves breakfast almost completely devoid of amino acids.',
        ],
      },
      {
        h2: 'What Changes After Age 40 and During Perimenopause',
        paragraphs: [
          'Beginning in the late 30s and accelerating through the 40s and 50s, adults gradually lose skeletal muscle mass (age-related sarcopenia) at roughly 3–8% per decade if inactive. Muscle tissue also develops mild anabolic resistance, meaning older muscle fibers require a slightly stronger per-meal leucine and essential amino acid signal to stimulate muscle protein synthesis.',
        ],
        subsections: [
          {
            h3: 'Hormonal shifts and body composition',
            body: 'Longitudinal cohort studies such as the Study of Women’s Health Across the Nation (SWAN) show that declining estrogen across perimenopause and menopause is accompanied by accelerated lean-mass loss and a shift toward visceral abdominal fat—even when total body weight stays flat. Pairing progressive resistance training with higher dietary protein directly counters both trends.',
          },
          {
            h3: 'Evidence-based daily ranges (1.0–1.6 g/kg)',
            body: 'The PROT-AGE Study Group (Bauer et al., JAMDA) and ESPEN clinical nutrition guidelines recommend 1.0–1.2 g/kg/day for healthy adults over 50, while sports nutrition position stands (ISSN; Phillips et al.) support 1.2–1.6 g/kg/day for women who strength train regularly or are in a calorie deficit and want to protect lean tissue.',
          },
          {
            h3: 'Bone health and satiety benefits',
            body: 'Meta-analyses from the National Osteoporosis Foundation and European bone societies indicate that adequate-to-higher protein intake—when paired with sufficient dietary calcium and vitamin D—supports rather than harms bone mineral density in older women, while also improving meal satiety and blood glucose stability.',
          },
        ],
      },
      {
        h2: 'Spreading Protein Evenly Across Everyday Filipino Meals',
        paragraphs: [
          'Human tracer studies (including Mamerow et al., Journal of Nutrition) demonstrate that distributing protein evenly across three meals—roughly 25–30 grams per meal—stimulates 24-hour muscle protein synthesis more effectively than skewing 70% of daily protein into dinner alone.',
        ],
        subsections: [
          {
            h3: 'A realistic 85-gram Filipino day (no expensive powders required)',
            body: 'Breakfast (~24 g): 2 whole boiled or scrambled eggs (12 g) + 1/2 cup pan-seared tokwa or cottage cheese/Greek yogurt (10–12 g) + 1 pandesal. Lunch (~30 g): 120 g grilled bangus or chicken inasal breast (28–30 g) + 1/2 to 1 cup rice + pinakbet or chop suey. Merienda (~10 g): 1 cup unsweetened soy milk or a handful of unsalted peanuts + boiled egg. Dinner (~26 g): 100 g lean pork or fish sinigang (22 g) + 1/2 cup ginisang monggo or veggies (4–6 g).',
          },
          {
            h3: 'Adjusting for higher body weight',
            body: 'If you have a higher BMI, multiplying total scale weight by 1.4–1.6 g/kg can overshoot actual lean-mass requirements. Many Registered Nutritionist-Dietitians calculate protein from an adjusted or goal body weight instead.',
          },
          {
            h3: 'When to check with a clinician first',
            body: 'If you have known chronic kidney disease (CKD), reduced eGFR, or proteinuria, do not jump to high-protein diets on your own—review your individualized g/kg range with your nephrologist or Registered Nutritionist-Dietitian.',
          },
        ],
      },
    ],
  },
  {
    slug: 'perimenopause-stage-by-stage-guide',
    title: 'What to expect in perimenopause: a stage-by-stage guide',
    seoTitle: 'What to Expect in Perimenopause: A Stage-by-Stage Guide | The Idea Shelf',
    metaDescription:
      'Understand early perimenopause, late perimenopause, and postmenopause using the STRAW+10 framework, common symptoms, and what to ask your OB-GYN.',
    excerpt:
      'A plain-language walk-through of the STRAW+10 menopause stages, why symptoms can start years before periods stop, and a checklist for your next OB-GYN consultation.',
    calculatorSlug: 'menopause-symptom-timeline-estimator',
    readingTimeMinutes: 7,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Perimenopause vs. Menopause: Clarifying the Terms',
        paragraphs: [
          'Menopause itself is a single retrospective milestone—defined once a woman has gone 12 consecutive months without a menstrual period with no other medical or surgical cause. In large Asian and Philippine observational cohorts, natural menopause typically occurs between ages 48 and 52, though anywhere from 45 to 55 is within the normal range.',
          'Perimenopause is the multi-year transitional window leading up to that final menstrual period. Rather than a smooth decline, ovarian estradiol fluctuates wildly from month to month while progesterone drops earlier—explaining why women in their early-to-mid 40s can experience night sweats, sleep disruption, or heavy cycles even while periods still arrive monthly.',
        ],
      },
      {
        h2: 'The STRAW+10 Stages Explained Simply',
        paragraphs: [
          'International menopause societies (The Menopause Society / NAMS, IMS, and Harlow et al., 2012) use the STRAW+10 staging criteria as the global benchmark for describing reproductive aging based primarily on menstrual cycle patterns rather than single-day blood hormone snapshots.',
        ],
        subsections: [
          {
            h3: 'Early menopausal transition (Early perimenopause, Stage -2)',
            body: 'Defined by a persistent difference of 7 days or more in consecutive menstrual cycle lengths (for example, shifting from a steady 28-day cycle to 22-day and 36-day cycles). Sleep fragmentation, new anxiety or irritability, brain fog, and subtle hot flashes often begin here.',
          },
          {
            h3: 'Late menopausal transition (Late perimenopause, Stage -1)',
            body: 'Intervals of amenorrhea stretch to 60 days or longer. Anovulatory cycles become common, and vasomotor symptoms (hot flashes, night sweats) plus genitourinary symptoms (vaginal dryness, urinary frequency) tend to peak in frequency.',
          },
          {
            h3: 'Early and late postmenopause (Stages +1 and +2)',
            body: 'Begins after 12 consecutive months with no period. While hot flashes gradually ease for many women over 2–7 years (SWAN data show a median duration of ~7.4 years), long-term preventive priorities shift toward bone density (DEXA screening), cardiovascular risk (lipids, blood pressure, glucose), resistance training, and local treatment for persistent vaginal dryness.',
          },
        ],
      },
      {
        h2: 'Preparing for Your Philippine OB-GYN Appointment',
        paragraphs: [
          'Because thyroid disorders (hypothyroidism or hyperthyroidism), iron-deficiency anemia, vitamin D deficiency, and chronic sleep debt can closely mimic perimenopause, a structured clinic visit helps separate hormonal transition from treatable look-alikes.',
        ],
        subsections: [
          {
            h3: 'What to bring to your consultation',
            body: 'Bring a 6- to 12-month log of period start dates and flow changes, your top 3 most disruptive symptoms, current medications/supplements, and personal or family history of breast cancer, blood clots, stroke, cardiovascular disease, or osteoporosis.',
          },
          {
            h3: 'Red-flag bleeding symptoms that should never be brushed off as “just menopause”',
            body: 'Seek prompt OB-GYN evaluation for any vaginal bleeding after 12 full months without a period (postmenopausal bleeding), bleeding after intercourse, soaking through pads every 1–2 hours, or periods lasting longer than 7–8 days.',
          },
          {
            h3: 'Questions to ask about evidence-based options',
            body: 'Ask whether menopausal hormone therapy (MHT), low-dose local vaginal estrogen, or non-hormonal evidence-based options are appropriate for your symptom profile and health history, and whether baseline lipids, fasting glucose, thyroid (TSH), or mammography/cervical screening are due.',
          },
        ],
      },
    ],
  },
  {
    slug: 'pcos-diet-basics-filipino-kitchens',
    title: 'PCOS diet basics for Filipino kitchens',
    seoTitle: 'PCOS Diet Basics for Filipino Kitchens — Practical Meal Guide | The Idea Shelf',
    metaDescription:
      'Practical, sustainable PCOS nutrition habits built for Filipino kitchens: balancing rice portions, fiber-rich gulay, protein-first ulam, and affordable swaps.',
    excerpt:
      'You do not need expensive imported superfoods to eat well with PCOS. Learn how to balance everyday Filipino ulam, rice portions, and merienda for steadier insulin and energy.',
    calculatorSlug: 'pcos-symptom-cycle-tracker',
    readingTimeMinutes: 7,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Why Insulin Sensitivity Sits at the Center of PCOS Nutrition',
        paragraphs: [
          'The 2023 International Evidence-Based Guideline for the Assessment and Management of PCOS (Teede et al.) emphasizes that insulin resistance affects a large proportion of women with PCOS across all body sizes—not only those with higher BMI. Elevated circulating insulin stimulates ovarian androgen production and makes energy crashes, cravings, and irregular ovulation harder to manage.',
          'Importantly, the guideline concludes that no single named “PCOS diet” outperforms all others. Instead, sustainable dietary patterns that moderate glycemic load, prioritize fiber and lean protein, and fit a person’s actual culture and budget produce the best long-term metabolic and ovulatory outcomes.',
        ],
      },
      {
        h2: 'Building a PCOS-Friendly Filipino Plate',
        paragraphs: [
          'A visual Pinggang Pinoy–inspired plate works effortlessly whether you cook at home or eat at a neighborhood carinderia: fill half the plate with non-starchy gulay, a quarter with lean protein, and a quarter with smart carbohydrates. Eating vegetables and protein first before rice has also been shown in clinical meal-sequence studies (Shukla et al., Diabetes Care) to blunt post-meal glucose and insulin peaks.',
        ],
        subsections: [
          {
            h3: 'Smart rice and starch habits',
            body: 'You do not need to ban rice forever. Try keeping white rice to 1/2 to 3/4 cup per meal, mixing white rice half-and-half with brown/red rice or corn grits (mais), or swapping rice for adlai or boiled kamote a few times a week. Avoid doubling starches on the same plate (such as pancit plus rice).',
          },
          {
            h3: 'Affordable 3-day Filipino PCOS meal inspiration',
            body: 'Day 1: Tortang talong + 1/2 cup rice (breakfast); chicken tinola with extra sayote and malunggay + 1/2 cup rice (lunch); grilled tilapia + ensaladang pipino/kamatis + 1/2 cup rice (dinner). Day 2: 2 boiled eggs + 1 slice whole-wheat bread + papaya (breakfast); ginisang monggo with malunggay + pan-seared tokwa (lunch); pork sinigang with kangkong, sitaw, and okra + 1/2 cup rice (dinner). Day 3: Oatmeal cooked with unsweetened soy milk + boiled egg (breakfast); chicken inasal + chop suey + 1/2 cup rice (lunch); grilled bangus + pinakbet (dinner).',
          },
          {
            h3: 'Rethinking Filipino merienda',
            body: 'Sweetened 3-in-1 coffee, full-sugar milk tea, ensaymada, and turon create rapid insulin spikes. Practical local swaps include boiled eggs, unsalted roasted peanuts, tokwa with vinegar-garlic dip, SkyFlakes with cheese, or a small fruit (like guava or half a mango) paired with protein.',
          },
        ],
      },
      {
        h2: 'Tracking Cycles, Sleep, and Movement Alongside Nutrition',
        paragraphs: [
          'In PCOS, cycle regularity, acne, energy, and metabolic markers shift gradually over 3 to 6 months rather than overnight. Combining balanced meals with 150+ minutes per week of brisk walking plus two short resistance-training sessions improves muscle glucose uptake independently of weight loss.',
          'Keeping a private, browser-local log of period dates, cycle intervals, sleep quality, stress, and symptoms gives your OB-GYN or endocrinologist objective trend data to guide lab testing (such as fasting glucose/OGTT, lipid profile, and thyroid/prolactin workup when indicated).',
        ],
      },
    ],
  },
  {
    slug: 'diabetes-friendly-filipino-food-swaps',
    title: 'Diabetes-friendly Filipino food swaps',
    seoTitle: 'Diabetes-Friendly Filipino Food Swaps — Rice, Merienda & Ulam | The Idea Shelf',
    metaDescription:
      'Practical Filipino food swaps for steadier blood sugar: portioning white rice, smarter pandesal and pancit pairings, and lower-sugar local merienda ideas.',
    excerpt:
      'Practical, realistic swaps for everyday Filipino meals—from rice and pandesal to merienda and drinks—without giving up family dishes.',
    calculatorSlug: 'diabetes-carb-counting-helper',
    readingTimeMinutes: 7,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Why Total Carbs and Portion Size Matter Most',
        paragraphs: [
          'According to the American Diabetes Association (ADA) Standards of Care and Philippine food exchange principles (DOST-FNRI), total carbohydrate quantity per meal is the primary dietary driver of post-meal blood glucose excursions. In Philippine households, carbohydrates climb fastest when multiple starches share one plate—such as eating pancit bihon alongside white rice, pairing three pandesal with sweetened 3-in-1 coffee, or ordering unlimited rice with grilled ulam.',
          'You do not have to cook separate “special” meals away from your family. Most traditional Filipino ulam—like tinola, sinigang, grilled bangus, inihaw na manok, pinakbet, and chop suey—are naturally low in carbohydrates; the biggest wins come from adjusting the starch side and liquid sugars.',
        ],
      },
      {
        h2: 'Before-and-After Filipino Meal Swaps',
        paragraphs: [
          'Seeing exact carbohydrate differences in familiar household measures (cups, pieces, glasses) makes everyday adjustments much easier to stick with.',
        ],
        subsections: [
          {
            h3: 'Breakfast swap (~71 g carbs → ~31 g carbs)',
            body: 'Before: 2 pandesal (36 g) + 1 sachet 3-in-1 coffee (15 g) + 1 medium banana (20 g) = ~71 g carbs, minimal protein. After: 1 pandesal (18 g) + 2 scrambled eggs with tomatoes/malunggay (3 g) + brewed black coffee with a splash of unsweetened milk (2 g) + 1/2 cup papaya (8 g) = ~31 g carbs with ~14 g protein.',
          },
          {
            h3: 'Lunch swap (~104 g carbs → ~44 g carbs)',
            body: 'Before: 2 cups white rice (90 g) + menudo with potatoes (14 g) + sweetened iced tea (28 g) = ~132 g carbs. After: 3/4 cup white/brown rice blend (32 g) + chicken tinola with sayote and malunggay (7 g) + unsweetened calamansi water (4 g) = ~43 g carbs.',
          },
          {
            h3: 'Merienda & fruit swap (~93 g carbs → ~19 g carbs)',
            body: 'Before: 1 turon (35 g) + 1 medium 100%-sugar milk tea with pearls (58 g) = ~93 g carbs. After: 1 small cup taho with half-arnibal and no sago (~14 g) or 1/2 cheek ripe carabao mango (15 g) + unsalted peanuts (4 g) = ~18–19 g carbs.',
          },
        ],
      },
      {
        h2: 'Practical Habits for Eating Out and Family Gatherings',
        paragraphs: [
          'At fiestas or restaurants, pick one primary carbohydrate (either rice OR pancit OR spaghetti—not all three), fill half your plate with vegetable dishes and grilled/soupy ulam first, and save sweets like halo-halo or kakanin for small shared portions after a protein-rich meal.',
          'Use the Diabetes Carb Counting Helper before meals to build intuition for household portions, and always confirm your personal per-meal carb range and medication timing with your physician or Registered Nutritionist-Dietitian.',
        ],
      },
    ],
  },
  {
    slug: 'low-potassium-filipino-foods-list',
    title: 'Low-potassium Filipino foods: a practical list',
    seoTitle: 'Low-Potassium Filipino Foods: A Practical Renal Diet List | The Idea Shelf',
    metaDescription:
      'A practical guide to lower-potassium Filipino vegetables, fruits, staples, and proteins, plus hidden high-potassium traps like buko juice and kamote.',
    excerpt:
      'Navigating a kidney-friendly diet in the Philippines: which local gulay and fruits are lower in potassium, which high-K foods to watch, and why hidden phosphate additives matter.',
    calculatorSlug: 'renal-diet-potassium-phosphorus-checker',
    readingTimeMinutes: 8,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Understanding Potassium and Phosphorus in Chronic Kidney Disease',
        paragraphs: [
          'Healthy kidneys filter excess potassium and phosphorus out of the bloodstream daily. As kidney function declines in Chronic Kidney Disease (CKD), blood potassium (hyperkalemia) and serum phosphorus (hyperphosphatemia) can rise to unsafe levels, increasing risks for heart rhythm disturbances and vascular calcification.',
          'Per the NKF KDOQI 2020 Clinical Practice Guideline for Nutrition in CKD, dietary potassium and phosphorus limits are always individualized—they depend on your CKD stage, latest serum K and P lab values, residual urine output, medications (such as ACE inhibitors, ARBs, or potassium binders), and dialysis schedule. Never restrict foods unnecessarily without confirming your targets with your nephrologist and renal dietitian.',
        ],
      },
      {
        h2: 'Lower-Potassium Filipino Kitchen Staples',
        paragraphs: [
          'In renal nutrition, “low potassium” generally refers to foods supplying roughly ≤150–200 mg of potassium per standard serving (1/2 cup cooked vegetables or 1 small fruit). Portion control still matters: eating triple portions of a low-K food turns it into a high-K load.',
        ],
        subsections: [
          {
            h3: 'Renal-friendlier vegetables, fruits & staples',
            body: 'Vegetables (1/2 cup): sayote (~105 mg), upo (~120 mg), repolyo/cabbage (~145 mg), peeled pipino (~85 mg), labanos (~135 mg), singkamas (~98 mg), talong (~120 mg), okra (~108 mg), and sitaw (~135 mg). Fruits: fresh pineapple chunks (~90 mg), peeled small apple (~125 mg), half-cup sliced mango (~140 mg), and grapes (~145 mg). Staples: steamed white rice (~55 mg/cup), bihon (~15 mg/cup), sotanghon (~18 mg/cup), and plain pandesal (~45 mg).',
          },
          {
            h3: 'Common Philippine high-potassium traps',
            body: 'Buko juice / coconut water (~580 mg per cup) is one of the highest-potassium drinks in the Philippines and a frequent cause of sudden hyperkalemia in CKD. Other high-K items include bananas (~400 mg), guava/bayabas (~417 mg), avocado (~365 mg/half), potatoes (~440 mg), kamote (~390 mg), kalabasa (~350 mg), tomatoes/tomato sauces, monggo, malunggay, and concentrated meat/vegetable soup broths.',
          },
          {
            h3: 'Double-boiling (leaching) vegetables when needed',
            body: 'Because potassium is water-soluble, peeling and dicing root vegetables, soaking them in warm water, then boiling in a large volume of unsalted water and discarding the cooking water can reduce potassium content by roughly 30–50%—though it does not remove potassium completely, so portions must still stay modest.',
          },
        ],
      },
      {
        h2: 'Watching Out for Hidden Inorganic Phosphorus Additives',
        paragraphs: [
          'Not all dietary phosphorus is absorbed equally. Published renal nutrition studies (Kalantar-Zadeh et al.; KDOQI 2020) show that plant phosphorus (such as in tokwa) is absorbed at ~30–50%, animal phosphorus (fresh chicken, fish, eggs) at ~40–60%, and inorganic phosphate additives in processed foods at **90–100%**.',
          'In Philippine supermarkets, inspect ingredient labels for “PHOS” words (sodium phosphate, phosphoric acid, pyrophosphate) in hotdogs, tocino, corned beef, canned meats, dark colas, instant noodles, and 3-in-1 coffee creamers. Choosing freshly cooked proteins—especially egg whites (10 mg P per 2 whites), fresh poultry, and plain white rice—keeps phosphorus control far simpler.',
        ],
      },
    ],
  },
  {
    slug: 'gestational-diabetes-philippines-guide',
    title: 'Gestational diabetes in the Philippines: what to know',
    seoTitle: 'Gestational Diabetes in the Philippines: Screening & What to Know | The Idea Shelf',
    metaDescription:
      'What Filipino expectant mothers should know about gestational diabetes (GDM): risk factors, the 24–28 week OGTT test, and practical questions for your OB-GYN.',
    excerpt:
      'An educational overview of gestational diabetes mellitus (GDM) in Philippine prenatal care—risk factors, how OGTT screening works, and how it is typically managed.',
    calculatorSlug: 'gestational-diabetes-risk-checker',
    readingTimeMinutes: 7,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'What Is Gestational Diabetes Mellitus (GDM)?',
        paragraphs: [
          'Gestational diabetes mellitus (GDM) is glucose intolerance first recognized during pregnancy. As pregnancy progresses, placental hormones naturally increase maternal insulin resistance to ensure steady glucose delivery to the growing fetus. In some pregnancies, the mother’s pancreas cannot increase insulin output enough to keep blood sugar within pregnancy targets.',
          'Southeast Asian and Filipino women carry a higher baseline population risk for GDM compared with several Western cohorts—which is why Philippine Obstetrical and Gynecological Society (POGS) and ADA guidelines emphasize routine prenatal screening rather than waiting for symptoms.',
        ],
      },
      {
        h2: 'Standard Screening in Philippine Prenatal Care',
        paragraphs: [
          'Because GDM rarely causes noticeable thirst or fatigue on its own, laboratory blood glucose testing is the only way to diagnose or rule it out.',
        ],
        subsections: [
          {
            h3: 'The 75 g Oral Glucose Tolerance Test (OGTT)',
            body: 'Standard screening uses a 75-gram Oral Glucose Tolerance Test (fasting, 1-hour, and 2-hour blood draws) typically scheduled between 24 and 28 weeks of gestation (IADPSG / WHO / ADA criteria). If you have early risk factors—such as prior GDM, PCOS, first-degree family history of diabetes, pre-pregnancy BMI ≥25 (WHO Asia-Pacific obese range), or prior macrosomic baby (≥4.0 kg)—your OB-GYN may screen earlier at your first prenatal visit and repeat at 24–28 weeks if initially normal.',
          },
          {
            h3: 'Why early detection protects both mother and baby',
            body: 'Landmark trials (HAPO Study, ACHOIS, and Landon et al., NEJM) demonstrated that identifying and managing elevated maternal glucose significantly lowers rates of excessive fetal growth (macrosomia), shoulder dystocia, cesarean delivery, preeclampsia, and newborn hypoglycemia.',
          },
        ],
      },
      {
        h2: 'Day-to-Day Care and Postpartum Follow-Up',
        paragraphs: [
          'For most expectant mothers diagnosed with GDM, first-line management focuses on medical nutrition therapy—spacing carbohydrates evenly into three modest meals and two-to-three snacks using familiar Filipino foods (smaller rice portions paired with protein and vegetables)—combined with gentle OB-approved walking (such as 15–20 minutes after meals) and capillary blood glucose monitoring. When diet and activity alone do not meet targets, insulin (or medication approved by your OB-GYN/endocrinologist) is added safely.',
          'Even though blood sugar usually normalizes right after delivery, women who had GDM face a higher lifetime risk of type 2 diabetes. Guidelines recommend a postpartum 75 g OGTT at 6 to 12 weeks after delivery, followed by periodic screening every 1–3 years. Bring a list of your personal risk factors and ask your OB-GYN when your OGTT should be scheduled.',
        ],
      },
    ],
  },
  {
    slug: 'reading-your-blood-pressure-numbers',
    title: 'Reading your blood pressure numbers',
    seoTitle: 'Reading Your Blood Pressure Numbers — Systolic, Diastolic & AHA Ranges | The Idea Shelf',
    metaDescription:
      'Plain-language guide to systolic and diastolic blood pressure numbers, AHA/ACC categories, proper home cuff technique, and when to seek urgent care.',
    excerpt:
      'What the top and bottom blood pressure numbers actually measure, how AHA/ACC categories work, and how to avoid the most common home blood pressure measurement mistakes.',
    calculatorSlug: 'blood-pressure-category-checker',
    readingTimeMinutes: 6,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Systolic vs. Diastolic: What Both Numbers Measure',
        paragraphs: [
          'Blood pressure is recorded in millimeters of mercury (mmHg) as two numbers. The top number (systolic) measures the peak pressure in your arteries when your heart contracts and pumps blood out. The bottom number (diastolic) measures the resting pressure in your arteries while your heart refills between beats.',
          'When systolic and diastolic fall into different categories, clinical guidelines (AHA/ACC) assign the higher category—for example, 134/76 mmHg falls into Stage 1 because of the systolic value, and 124/92 mmHg falls into Stage 2 because of the diastolic value.',
        ],
      },
      {
        h2: 'AHA/ACC Categories and Proper Home Measurement',
        paragraphs: [
          'Under the AHA/ACC adult hypertension guideline: Normal is <120 and <80 mmHg; Elevated is 120–129 and <80 mmHg; Stage 1 is 130–139 or 80–89 mmHg; and Stage 2 is ≥140 or ≥90 mmHg. Readings above 180/120 mmHg require urgent medical attention—immediately call emergency services or go to an ER if accompanied by chest pain, shortness of breath, neurological weakness, vision changes, or severe headache.',
        ],
        subsections: [
          {
            h3: 'Why a single reading is not a diagnosis',
            body: 'Pain, anxiety (“white-coat effect”), caffeine, a full bladder, talking, or walking briskly right before testing can raise blood pressure by 10–25 mmHg temporarily. Clinicians diagnose hypertension from properly averaged readings taken on at least two separate occasions or via a structured 7-day home blood pressure log.',
          },
          {
            h3: '5-step home cuff checklist (AHA / PSH)',
            body: '1) Avoid coffee, exercise, and smoking for 30 minutes and empty your bladder. 2) Sit quietly for 5 minutes with back supported and feet flat on the floor (legs uncrossed). 3) Use a validated upper-arm cuff of the right size on a bare arm supported at heart level. 4) Take 2 readings 1 minute apart in the morning (before medications) and evening. 5) Log both readings for 5–7 days to show your doctor.',
          },
        ],
      },
      {
        h2: 'Practical Philippine Sodium & Lifestyle Swaps',
        paragraphs: [
          'In the Philippines, hypertension is a leading preventable driver of stroke, heart disease, and chronic kidney disease. Beyond prescribed medications, reducing daily sodium toward <2,000 mg/day (WHO) or <1,500–2,300 mg/day (AHA) produces measurable blood pressure drops.',
          'Common local sodium sources add up fast: 1 tablespoon of patis or toyo holds ~900–1,200 mg sodium, and a single instant noodle pack can exceed 1,500 mg. Flavoring home dishes with calamansi, garlic, ginger, onion, black pepper, and vinegar—while cutting back on bagoong, tuyo, instant seasoning cubes, and processed meats—makes a meaningful difference alongside 150 minutes of weekly brisk walking.',
        ],
      },
    ],
  },
  {
    slug: 'why-bmi-is-different-for-asian-populations',
    title: 'Why BMI is different for Asian populations',
    seoTitle: 'Why BMI Is Different for Asian & Filipino Populations (WHO Cutoffs) | The Idea Shelf',
    metaDescription:
      'Why the WHO Asia-Pacific BMI cutoffs start overweight at 23.0 and obesity at 25.0 for Filipino and Asian adults—and why Waist-to-Height Ratio matters too.',
    excerpt:
      'Why a BMI of 24 can already signal elevated cardiometabolic risk in Filipino and Asian adults, and how pairing Asian BMI with Waist-to-Height Ratio gives a clearer picture.',
    calculatorSlug: 'bmi-waist-to-height-calculator',
    readingTimeMinutes: 7,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Global WHO Cutoffs vs. WHO Asia-Pacific Cutoffs',
        paragraphs: [
          'Most Western websites and fitness apps use the standard global WHO BMI thresholds: Normal 18.5–24.9, Overweight 25.0–29.9, and Obese ≥30.0. However, following extensive Asian epidemiological research, the WHO Western Pacific Region (WPRO) and International Association for the Study of Obesity (IASO) established lower action thresholds for Asian adults: Normal 18.5–22.9, Overweight (At Risk) 23.0–24.9, Obese Class I 25.0–29.9, and Obese Class II ≥30.0.',
          'Philippine national nutrition surveys conducted by DOST-FNRI show rising rates of overweight and obesity among Filipino adults—and when evaluated with Asian-Pacific thresholds, an even larger share of adults fall into the elevated cardiometabolic risk zone earlier in life.',
        ],
      },
      {
        h2: 'The Science Behind Lower Thresholds in Filipinos',
        paragraphs: [
          'Body-composition studies comparing Asian and European cohorts (WHO Expert Consultation, The Lancet 2004; Deurenberg et al.) consistently find that at the exact same age, sex, and BMI, Asian adults carry a higher percentage of total body fat—and disproportionately more visceral adipose tissue stored around abdominal organs such as the liver and pancreas.',
        ],
        subsections: [
          {
            h3: 'Earlier onset of diabetes and hypertension',
            body: 'Visceral fat is metabolically active and drives hepatic insulin resistance and low-grade vascular inflammation. As a result, Filipino and Asian adults develop type 2 diabetes, metabolic dysfunction–associated fatty liver disease (MASLD), dyslipidemia, and hypertension at lower BMI values—often starting in the 23.0–25.0 range.',
          },
          {
            h3: 'Why Waist-to-Height Ratio (WHtR) completes the picture',
            body: 'BMI alone cannot distinguish skeletal muscle from abdominal fat—a muscular person can have a BMI of 26 with low visceral fat, while a thin-limbed adult with a BMI of 22 can still carry central abdominal fat. Systematic reviews (Ashwell et al.; NICE UK guidelines) show that keeping your waist circumference under half your height (WHtR < 0.50) is a simple, sex- and ethnicity-consistent marker of lower central fat risk.',
          },
        ],
      },
      {
        h2: 'Using Anthropometrics as a Conversation Starter, Not a Verdict',
        paragraphs: [
          'Neither BMI nor Waist-to-Height Ratio diagnoses health or disease by itself. Instead, treat them as early screening signals to pair with routine preventive labs—fasting blood glucose or HbA1c, fasting lipid profile, blood pressure, and liver enzymes—and discuss sustainable nutrition and strength-training goals with your primary care physician.',
        ],
      },
    ],
  },
];

export function getHealthTool(slug: string): HealthToolMeta | null {
  return HEALTH_TOOLS.find((t) => t.slug === slug) || null;
}

export function getHealthArticle(slug: string): HealthArticleMeta | null {
  return HEALTH_ARTICLES.find((a) => a.slug === slug) || null;
}
