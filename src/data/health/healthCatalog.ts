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
    readingTimeMinutes: 5,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Why the Standard 0.8 g/kg RDA Is Only a Starting Floor',
        paragraphs: [
          'Most adults have heard the standard Recommended Dietary Allowance (RDA) of 0.8 grams of protein per kilogram of body weight per day. However, nutrition researchers note that 0.8 g/kg was established primarily to prevent deficiency in younger sedentary adults—not to optimize muscle preservation, bone strength, or metabolic resilience during midlife.',
          '[EDITORIAL NOTE — expand with practical Philippine examples of typical daily protein intake on a rice-heavy diet vs. balanced protein-first plates.]',
        ],
      },
      {
        h2: 'What Changes After Age 40 and During Perimenopause',
        paragraphs: [
          'Beginning in our late 30s and accelerating through the 40s and 50s, adults gradually lose skeletal muscle mass (sarcopenia) and develop mild anabolic resistance—meaning muscles require a slightly higher per-meal protein signal to trigger repair and maintenance.',
        ],
        subsections: [
          {
            h3: 'Hormonal shifts and body composition',
            body: 'Declining estrogen during perimenopause and menopause is associated with shifts toward central fat storage and faster lean-mass loss unless countered by resistance training and adequate dietary protein.',
          },
          {
            h3: 'Evidence-based daily ranges (1.0–1.6 g/kg)',
            body: 'Groups such as PROT-AGE and ESPEN commonly discuss 1.0–1.2 g/kg/day for healthy older adults, rising toward 1.2–1.6 g/kg/day for women who strength train regularly or are managing fat loss while protecting muscle.',
          },
        ],
      },
      {
        h2: 'Spreading Protein Across Filipino Meals',
        paragraphs: [
          'In many Filipino households, breakfast is light on protein (pandesal and coffee) while dinner carries most of the meat or fish. Distributing roughly 20–30 grams of protein across breakfast, lunch, and dinner supports steadier satiety and muscle protein synthesis throughout the day.',
        ],
        subsections: [
          {
            h3: 'Sample Philippine high-protein anchors',
            body: 'Two eggs plus cottage cheese or tokwa at breakfast, grilled bangus or chicken tinola at lunch, and lean pork sinigang or fish with monggo at dinner can easily reach 75–95 grams without expensive imported powders.',
          },
          {
            h3: 'When to check with your doctor first',
            body: 'If you have known chronic kidney disease (CKD), impaired eGFR, or other metabolic conditions, always review your protein target with your physician or Registered Nutritionist-Dietitian before increasing intake.',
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
    readingTimeMinutes: 6,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Perimenopause vs. Menopause: Clarifying the Terms',
        paragraphs: [
          'Menopause itself is a single clinical milestone—defined retrospectively once a woman has gone 12 consecutive months without a menstrual period (with no other medical cause). Perimenopause is the multi-year transition leading up to that point, when ovarian hormone patterns fluctuate unpredictably.',
        ],
      },
      {
        h2: 'The STRAW+10 Stages Explained Simply',
        paragraphs: [
          'Clinicians commonly reference the STRAW+10 staging system to describe where someone is along the reproductive aging spectrum.',
        ],
        subsections: [
          {
            h3: 'Early perimenopause',
            body: 'Cycle lengths begin varying by 7 days or more compared with your usual baseline. Sleep disruption, subtle mood shifts, or occasional hot flashes may appear even while periods still come most months.',
          },
          {
            h3: 'Late perimenopause',
            body: 'Intervals between periods stretch to 60 days or longer. Vasomotor symptoms (hot flashes and night sweats) and vaginal dryness often become more noticeable.',
          },
          {
            h3: 'Postmenopause',
            body: 'Begins after 12 consecutive period-free months. Focus shifts toward long-term bone density, cardiovascular health, strength preservation, and managing any persistent genitourinary symptoms.',
          },
        ],
      },
      {
        h2: 'Preparing for Your OB-GYN Appointment',
        paragraphs: [
          'Bringing a 6- to 12-month cycle log, a list of your most disruptive symptoms, and your family history (cardiovascular disease, breast cancer, osteoporosis) helps your OB-GYN tailor safe, evidence-based options—and rule out thyroid or anemia look-alikes.',
          '[EDITORIAL NOTE — expand with Philippine OB-GYN consultation questions and red-flag bleeding reminders.]',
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
    readingTimeMinutes: 5,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Why Insulin Sensitivity Sits at the Center of PCOS Nutrition',
        paragraphs: [
          'Many—though not all—women with PCOS experience underlying insulin resistance. Rather than crash dieting or cutting out rice overnight, international PCOS guidelines emphasize sustainable, balanced eating patterns that smooth out blood sugar swings.',
        ],
      },
      {
        h2: 'Building a PCOS-Friendly Filipino Plate',
        paragraphs: [
          'A simple visual rule works well in any Filipino kitchen or carinderia: fill half the plate with non-starchy gulay, a quarter with lean protein, and a quarter with smart carbohydrates.',
        ],
        subsections: [
          {
            h3: 'Smart rice and starch habits',
            body: 'Pair smaller rice portions (1/2 to 3/4 cup) with higher-fiber ulam such as pinakbet, chop suey, ginisang monggo, or sinigang vegetables—or mix white rice half-and-half with red/brown rice or mais.',
          },
          {
            h3: 'Rethinking Filipino merienda',
            body: 'Swap sugary 3-in-1 coffee, milk tea, and pastries for boiled eggs, unsalted peanuts, tokwa, skyflakes with cheese, or a small fruit paired with protein.',
          },
        ],
      },
      {
        h2: 'Tracking Cycles and Habits Alongside Nutrition',
        paragraphs: [
          'Because PCOS responds gradually over months rather than days, tracking cycle intervals, sleep, stress, and movement privately gives you concrete feedback to share with your OB-GYN or endocrinologist.',
          '[EDITORIAL NOTE — expand with sample 3-day affordable Filipino PCOS meal ideas.]',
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
    readingTimeMinutes: 5,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Why Total Carbs and Portion Size Matter Most',
        paragraphs: [
          'In Philippine meals, carbohydrates add up fastest when multiple starches share one plate—for example, eating pancit bihon alongside white rice, or pairing pandesal with sweetened 3-in-1 coffee.',
        ],
      },
      {
        h2: 'Everyday Filipino Swaps That Make a Measurable Difference',
        paragraphs: [
          'Small, repeatable swaps are far easier to sustain than rigid restrictions.',
        ],
        subsections: [
          {
            h3: 'Breakfast & Rice Swaps',
            body: 'Swap 2 cups of white rice for 1/2 to 1 cup of rice plus extra tinola or sinigang vegetables; swap 3-in-1 coffee sachets for brewed black coffee with a splash of unsweetened milk.',
          },
          {
            h3: 'Merienda & Fruit Portions',
            body: 'Portion ripe mango to half a cheek (~15 g carbs) or 8–10 lanzones instead of a full plate, and avoid double-starch snacks like turon paired with sweetened drinks.',
          },
        ],
      },
      {
        h2: 'Using a Plate Carb Counter Before Meals',
        paragraphs: [
          'Practicing with household portions (cups, slices, pieces) builds visual intuition quickly so you can estimate meals at home or at family gatherings with confidence. Always align meal targets with your physician or RND.',
          '[EDITORIAL NOTE — expand with sample before/after Filipino meal comparisons.]',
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
    readingTimeMinutes: 6,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Understanding Potassium and Phosphorus in CKD',
        paragraphs: [
          'When kidney function declines, potassium and phosphorus can accumulate in the bloodstream. Not every patient with chronic kidney disease needs the same restriction—targets depend on your CKD stage, latest blood tests, medications, and dialysis schedule.',
        ],
      },
      {
        h2: 'Lower-Potassium Filipino Kitchen Staples',
        paragraphs: [
          'Several familiar Philippine ingredients are naturally lower in potassium when kept to standard portions.',
        ],
        subsections: [
          {
            h3: 'Renal-friendlier vegetables & fruits',
            body: 'Sayote, upo, repolyo (cabbage), peeled pipino, talong, and sitaw (1/2 cup cooked) alongside peeled apples, grapes, fresh pineapple, and half-cup sliced mango generally sit in the lower-potassium tier.',
          },
          {
            h3: 'Common Philippine high-potassium traps',
            body: 'Buko juice (coconut water), bananas, avocado, kalabasa, potatoes, kamote, tomatoes, monggo, and concentrated soup broths can raise daily potassium quickly.',
          },
        ],
      },
      {
        h2: 'Watching Out for Hidden Inorganic Phosphorus',
        paragraphs: [
          'Processed meats (hotdogs, tocino, canned meats), dark colas, and packaged mixes frequently contain phosphate additives that are absorbed at nearly 90–100%. Freshly cooked whole ingredients—like egg whites, fresh poultry, and plain white rice—make phosphorus control much easier.',
          '[EDITORIAL NOTE — expand with double-boiling/leaching steps and a reminder to verify all limits with a nephrologist and renal RND.]',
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
    readingTimeMinutes: 5,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'What Is Gestational Diabetes Mellitus (GDM)?',
        paragraphs: [
          'Gestational diabetes is elevated blood glucose first recognized during pregnancy. Pregnancy hormones from the placenta naturally increase insulin resistance so nutrients reach the baby; in some mothers, the pancreas cannot keep pace with the extra insulin demand.',
        ],
      },
      {
        h2: 'Standard Screening in Philippine Prenatal Care',
        paragraphs: [
          'Because GDM rarely causes obvious symptoms on its own, laboratory screening is essential.',
        ],
        subsections: [
          {
            h3: 'The Oral Glucose Tolerance Test (OGTT)',
            body: 'OB-GYNs in the Philippines commonly order a 75 g Oral Glucose Tolerance Test between 24 and 28 weeks of pregnancy—or earlier at the first prenatal visit if you have prior GDM, PCOS, strong family history, or higher pre-pregnancy BMI.',
          },
          {
            h3: 'Why early detection protects mother and baby',
            body: 'Managing blood sugar promptly reduces risks of excessive birth weight (macrosomia), cesarean delivery, preeclampsia, and newborn hypoglycemia.',
          },
        ],
      },
      {
        h2: 'Day-to-Day Management and Follow-Up After Delivery',
        paragraphs: [
          'First-line care usually centers on balanced Filipino meal spacing, gentle OB-approved walking, and capillary blood glucose monitoring, with insulin added if needed. A postpartum glucose check 6–12 weeks after delivery is also important.',
          '[EDITORIAL NOTE — expand with POGS/ADA reference notes and questions to bring to your prenatal clinic.]',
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
    readingTimeMinutes: 5,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Systolic vs. Diastolic: What Both Numbers Mean',
        paragraphs: [
          'The top number (systolic) reflects the pressure in your arteries when your heart contracts and pumps blood. The bottom number (diastolic) reflects the pressure in your arteries while your heart rests between beats.',
        ],
      },
      {
        h2: 'AHA/ACC Blood Pressure Categories at a Glance',
        paragraphs: [
          'Clinicians classify adult blood pressure into Normal (<120/<80), Elevated (120–129/<80), Stage 1 (130–139 or 80–89), and Stage 2 (≥140 or ≥90). Readings above 180/120 mmHg warrant immediate medical attention, especially with symptoms.',
        ],
        subsections: [
          {
            h3: 'Why one reading is not a diagnosis',
            body: 'Stress, caffeine, a full bladder, talking during measurement, or rushing into the clinic can temporarily spike blood pressure. Doctors look at averaged readings taken properly over several days.',
          },
          {
            h3: 'Home monitoring best practices',
            body: 'Sit quietly for 5 minutes with back supported, feet uncrossed, and an upper-arm cuff positioned at heart level. Log morning and evening readings for a week before your clinic follow-up.',
          },
        ],
      },
      {
        h2: 'Everyday Habits That Support Healthy Blood Pressure',
        paragraphs: [
          'In Philippine diets, sodium from patis, toyo, bagoong, instant noodles, and processed meats is a major modifiable driver of elevated blood pressure. Pairing home cooking with regular walking and prescribed medications makes a substantial difference.',
          '[EDITORIAL NOTE — expand with Philippine sodium swap examples.]',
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
    readingTimeMinutes: 5,
    updatedAt: '2027-01-02',
    sections: [
      {
        h2: 'Global WHO Cutoffs vs. WHO Asia-Pacific Cutoffs',
        paragraphs: [
          'Most international charts label BMI 25.0 as the start of overweight and 30.0 as obesity. However, the WHO Western Pacific Region (WPRO) established lower action thresholds for Asian populations: 23.0–24.9 for Overweight (At Risk), 25.0–29.9 for Obese Class I, and ≥30.0 for Obese Class II.',
        ],
      },
      {
        h2: 'The Science Behind Lower Thresholds in Filipinos',
        paragraphs: [
          'At the same height and weight, Asian adults on average carry a slightly higher percentage of body fat—and specifically more visceral abdominal fat around the liver and pancreas—than European cohorts.',
        ],
        subsections: [
          {
            h3: 'Earlier cardiometabolic risk',
            body: 'Because visceral fat drives insulin resistance and vascular inflammation, risks for type 2 diabetes, fatty liver, and hypertension begin climbing earlier in Filipino adults—often in the BMI 23–25 range.',
          },
          {
            h3: 'Why Waist-to-Height Ratio completes the picture',
            body: 'BMI cannot distinguish muscle mass from abdominal fat. Checking whether your waist circumference is less than half your height (WHtR < 0.50) adds a simple, direct check on central adiposity.',
          },
        ],
      },
      {
        h2: 'Using Anthropometrics as a Conversation Starter, Not a Verdict',
        paragraphs: [
          'Neither BMI nor Waist-to-Height Ratio diagnoses health on its own. Combine these numbers with routine labs (fasting glucose/HbA1c, lipid profile, blood pressure) and discuss realistic goals with your primary care physician.',
          '[EDITORIAL NOTE — expand with DOST-FNRI Philippine health trends.]',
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
