export interface IdPicturePresetConfig {
  idPreset: '1x1' | '2x2' | '35x45';
  bgColor: string;
  nameTagDefault: string;
  sheetSize: 'a4' | '4r';
  copies: number;
}

export interface IdPictureSpecPage {
  slug: string;
  shortLabel: string;
  h1: string;
  seoTitle: string;
  metaDescription: string;
  issuingBody: string;
  officialQuote: string;
  officialUrl: string;
  officialSourceLabel: string;
  summary: string;
  specs: {
    dimensions: string;
    pixelsAt300Dpi: string;
    background: string;
    dpi: string;
    nameTagRule: string;
    attireRule: string;
    validity: string;
  };
  preset: IdPicturePresetConfig;
  printSheetExplanation: string;
  commonRejections: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export const ID_PICTURE_HUB_SEO = {
  h1: 'Philippine ID Picture Sizes & Official Photo Specs (2026)',
  seoTitle: 'Philippine ID Picture Sizes & Maker — PRC, NBI, Passport, Visa & 1x1 | The Idea Shelf',
  metaDescription:
    'Exact Philippine ID picture specs for PRC LERIS 2x2, NBI clearance, 35x45mm passport, US visa 2x2, school ID, and 1x1 photos with one-click browser presets.',
  intro:
    'Every Philippine government portal, embassy, and school enforces strict photo dimensions, background rules, and attire guidelines. Choose your requirement below to view the verified official specification, A4 300 DPI print-sheet layout, common rejection pitfalls, and a one-click preset that loads directly into our free browser-based ID Picture Maker.',
};

export const ID_PICTURE_SPECS: IdPictureSpecPage[] = [
  {
    slug: 'prc-exam',
    shortLabel: 'PRC Exam (2×2)',
    h1: 'PRC Board Exam & LERIS 2×2 ID Picture Requirements (2026)',
    seoTitle: 'Make PRC Exam 2x2 ID Picture Online — Official LERIS Spec | The Idea Shelf',
    metaDescription:
      'Create a compliant 2x2 PRC LERIS board exam photo (600x600 px at 300 DPI, plain white background, collared attire) and printable A4 sheet free in browser.',
    issuingBody: 'Professional Regulation Commission (PRC)',
    officialQuote:
      'The photo must be 2x2 in size in plain white background. The photos must be taken no more than 6 months prior to uploading. The applicant must wear decent attire with collar.',
    officialUrl: 'https://www.prc.gov.ph/sites/default/files/FAQs-PRConlineservices3.html',
    officialSourceLabel: 'PRC Online Services (LERIS) Official FAQs',
    summary:
      'Used for PRC LERIS account profiles, board licensure examination applications (PLE, NLE, CELE, CPALE, LET, and other PRC boards), Notice of Admission (NOA), and Professional Identification Card (PIC) renewal.',
    specs: {
      dimensions: '2 × 2 inches (50.8 × 50.8 mm)',
      pixelsAt300Dpi: '600 × 600 px (300 DPI)',
      background: 'Plain white (#FFFFFF), no shadows or gradients',
      dpi: '300 DPI for print; clean high-resolution JPG/PNG for LERIS upload',
      nameTagRule: 'Not required for LERIS online upload; optional printed name tag only when requested on specific exam-day or change-of-status forms',
      attireRule: 'Decent attire with collar (polo shirt, collared blouse, or blazer; no sleeveless tops or sando)',
      validity: 'Taken within the last 6 months',
    },
    preset: {
      idPreset: '2x2',
      bgColor: '#FFFFFF',
      nameTagDefault: '',
      sheetSize: 'a4',
      copies: 12,
    },
    printSheetExplanation:
      'An A4 sheet (210 × 297 mm / 8.27 × 11.69 inches) at 300 DPI (2,480 × 3,508 px) holds 12 copies of 2×2 inch PRC photos in a clean 3 × 4 grid with comfortable cutting margins (or up to 15 copies tightly packed). Print on glossy or satin photo paper at 100% Actual Size—never "Fit to Page"—so each photo stays exactly 2 × 2 inches.',
    commonRejections: [
      'Wearing a round-neck T-shirt, sleeveless top, or collarless blouse instead of collared attire.',
      'Off-white, gray, blue, or shadowed wall behind the head.',
      'Photo older than 6 months or heavily retouched with beauty filters.',
      'Including a digital name tag on LERIS online uploads when the system expects a clean portrait.',
      'Low-resolution screenshot or cropped group photo with blurry facial details.',
    ],
    faqs: [
      {
        question: 'Is a name tag required for PRC LERIS online photo upload?',
        answer:
          'No. Per the PRC Online Services FAQ, the LERIS profile upload requires a 2×2 photo on a plain white background in decent collared attire taken within 6 months, without requiring a name tag. Some physical exam-day checklists or change-of-status petitions still ask for a printed photo with a name tag, which you can toggle in our maker.',
      },
      {
        question: 'What attire is accepted for PRC ID pictures?',
        answer:
          'Wear decent collared attire such as a plain polo shirt, collared blouse, or formal blazer. Avoid sleeveless tops, spaghetti straps, and graphic tees.',
      },
      {
        question: 'What pixel dimensions should I upload to PRC LERIS?',
        answer:
          'A square 600 × 600 px image (2 × 2 inches at 300 DPI) in JPG or PNG format uploads cleanly and prints sharply on your Notice of Admission and PRC ID.',
      },
    ],
  },
  {
    slug: 'nbi-clearance',
    shortLabel: 'NBI Clearance (2×2)',
    h1: 'NBI Clearance & Police Clearance 2×2 Photo Requirements (2026)',
    seoTitle: 'Make NBI & Police Clearance 2x2 Photo Online — PH Spec | The Idea Shelf',
    metaDescription:
      'Check official NBI Clearance onsite photo dress code and make 2x2 white-background photos for NBI abroad applications (Form No. 5) & PNP Police Clearance.',
    issuingBody: 'National Bureau of Investigation (NBI) & Philippine National Police (PNP)',
    officialQuote:
      'Update your record and details in the NPCS applicant account. Upload 2x2 picture with white background. (For domestic NBI Clearance branches, biometrics and photo are captured onsite; applicants abroad using NBI Form No. 5 attach a 2×2 white-background photo.)',
    officialUrl: 'https://pnp.gov.ph/national-police-clearance/',
    officialSourceLabel: 'PNP National Police Clearance Official Guide & NBI Clearance Portal (clearance.nbi.gov.ph)',
    summary:
      'Important distinction for Philippine applicants: domestic NBI Clearance branches capture your biometrics and photo onsite during your appointment, so dress in collared attire. However, Filipinos applying for NBI Clearance from abroad (NBI Form No. 5 via Philippine Embassy/Consulate) and domestic applicants uploading to the PNP National Police Clearance portal need a crisp 2×2 inch photo on a plain white background.',
    specs: {
      dimensions: '2 × 2 inches (50.8 × 50.8 mm)',
      pixelsAt300Dpi: '600 × 600 px (300 DPI)',
      background: 'Plain white (#FFFFFF)',
      dpi: '300 DPI',
      nameTagRule: 'No name tag required',
      attireRule: 'Decent collared shirt or blouse (no sleeveless, sando, or shorts at NBI/PNP branches)',
      validity: 'Recent photo taken within 3–6 months',
    },
    preset: {
      idPreset: '2x2',
      bgColor: '#FFFFFF',
      nameTagDefault: '',
      sheetSize: 'a4',
      copies: 12,
    },
    printSheetExplanation:
      'On an A4 sheet at 300 DPI, you can fit 12 copies of 2×2 inch photos (3 columns × 4 rows) with cutting guides—enough for NBI Form No. 5 abroad packets, PNP clearance, and backup employment requirements in one print job.',
    commonRejections: [
      'Showing up to a domestic NBI branch expecting to submit a printed photo when biometrics are captured onsite—or arriving in sleeveless attire.',
      'Colored or patterned backgrounds on NBI Form No. 5 or PNP National Police Clearance uploads.',
      'Sunglasses, tinted lenses, hats, or heavy glare across eyeglasses.',
      'Blurry mobile selfies with uneven overhead shadows.',
    ],
    faqs: [
      {
        question: 'Do I need to bring a printed 2×2 photo to my NBI Clearance appointment in the Philippines?',
        answer:
          'For standard domestic NBI Clearance branch appointments booked via clearance.nbi.gov.ph, your photo and fingerprints are captured live at the branch. Printed 2×2 white-background photos are needed for NBI Clearance applications filed from abroad (Form No. 5) and for PNP National Police Clearance online uploads.',
      },
      {
        question: 'What is the dress code for NBI Clearance photo capture?',
        answer:
          'Wear decent attire with a collar (polo shirt or collared blouse), long pants or knee-length skirt, and closed shoes. Sleeveless tops and sandos are commonly turned away.',
      },
      {
        question: 'Can I use the same 2×2 preset for PNP National Police Clearance?',
        answer:
          'Yes. PNP National Police Clearance explicitly requires uploading a 2×2 inch photo with a plain white background.',
      },
    ],
  },
  {
    slug: 'passport-35x45mm',
    shortLabel: 'Passport (35×45 mm)',
    h1: '35×45 mm Passport & Schengen / Japan Visa Photo Maker (PH)',
    seoTitle: 'Make 35x45 mm Passport Photo Online — ICAO, DFA & Visa Spec | The Idea Shelf',
    metaDescription:
      'Format 35x45 mm (413x531 px at 300 DPI) ICAO biometric passport and Schengen/UK/Japan visa photos with plain white background and A4 print sheet.',
    issuingBody: 'ICAO 9303 Standard / DFA Consular Guidelines / Foreign Embassies',
    officialQuote:
      'Passport size (45 mm x 35 mm), taken within the last 6 months. Computer enhanced images are not accepted. (Note: Philippine DFA ePassport photos are captured onsite at DFA/Consulates in collared attire with both ears and eyebrows visible.)',
    officialUrl: 'https://www.ph.emb-japan.go.jp/files/100325628.pdf',
    officialSourceLabel: 'Embassy of Japan in the Philippines — Official Photo Spec & DFA Consular Guide',
    summary:
      '35 × 45 mm (3.5 × 4.5 cm) is the international ICAO 9303 biometric standard required for Schengen visas, UK visas, Australian visas, Korean visas, Japan visa forms (45 × 35 mm), and self-supplied passport photos. For Philippine DFA ePassport renewals, DFA captures your photo onsite—use this guide to check attire and grooming rules before your appointment, and use the 35×45 mm preset whenever an embassy or agency requests printed passport-size photos.',
    specs: {
      dimensions: '35 × 45 mm (3.5 × 4.5 cm / 1.38 × 1.77 in)',
      pixelsAt300Dpi: '413 × 531 px (300 DPI)',
      background: 'Plain white (#FFFFFF) for ICAO/Schengen/Japan visas',
      dpi: '300 DPI (or 600 DPI where specified by embassy)',
      nameTagRule: 'Strictly no name tag or borders',
      attireRule: 'Collared top or high neckline contrasting with the background; no sleeveless tops, no eyeglasses, ears and eyebrows visible',
      validity: 'Taken within the last 6 months',
    },
    preset: {
      idPreset: '35x45',
      bgColor: '#FFFFFF',
      nameTagDefault: '',
      sheetSize: 'a4',
      copies: 20,
    },
    printSheetExplanation:
      'At 300 DPI, an A4 sheet (210 × 297 mm) comfortably fits 20 copies of 35 × 45 mm passport photos (5 columns × 4 rows with clean cutting margins), or 8 copies on a standard 4R (4 × 6 inch) photo print. Print at 100% Actual Size on matte or glossy photo paper without scaling.',
    commonRejections: [
      'Submitting a square 2×2 inch (51×51 mm) photo instead of rectangular 35×45 mm for Schengen or European visas.',
      'Face occupying too little or too much of the frame (target 70–80% of photo height, ~32–36 mm chin to crown).',
      'Wearing eyeglasses, colored contact lenses, or letting bangs cover eyebrows.',
      'Smiling with teeth showing or tilting the head.',
      'Heavy digital beauty filters or skin smoothing ("computer enhanced images are not accepted").',
    ],
    faqs: [
      {
        question: 'Do I need to bring a printed 35×45 mm photo to my DFA Philippine passport appointment?',
        answer:
          'No—DFA consular offices capture your Philippine ePassport biometric photo onsite. However, you should still wear collared attire, remove eyeglasses and colored contacts, and keep both ears and eyebrows visible. Printed 35×45 mm photos are needed for Schengen, UK, Korea, Japan, and other embassy visa applications.',
      },
      {
        question: 'What is 35×45 mm in pixels at 300 DPI?',
        answer:
          'At 300 DPI, 35 × 45 mm equals 413 × 531 pixels.',
      },
      {
        question: 'Can I wear glasses in a 35×45 mm ICAO passport or visa photo?',
        answer:
          'Remove eyeglasses before taking the photo. Even clear lenses frequently cause reflections or frame shadows that trigger automatic biometric rejections.',
      },
    ],
  },
  {
    slug: 'visa-2x2',
    shortLabel: 'US Visa (2×2)',
    h1: 'US Visa 2×2 Photo Requirements & DS-160 Digital Maker (2026)',
    seoTitle: 'Make US Visa 2x2 Photo Online — DS-160 600x600 px Spec | The Idea Shelf',
    metaDescription:
      'Create a compliant 2x2 inch (51x51 mm) US Visa DS-160 photo (600x600 px at 300 DPI, white background, no glasses) plus printable A4 sheet free in browser.',
    issuingBody: 'U.S. Department of State — Bureau of Consular Affairs',
    officialQuote:
      '2 x 2 inches (51 x 51 mm). The image dimensions must be in a square aspect ratio (the height must be equal to the width). Minimum acceptable dimensions are 600 x 600 pixels. Maximum acceptable dimensions are 1200 x 1200 pixels. The image must be less than or equal to 240 kB.',
    officialUrl: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos/digital-image-requirements.html',
    officialSourceLabel: 'U.S. Department of State — Official Visa Digital Image Requirements',
    summary:
      'Required for U.S. B1/B2 tourist/business visas, F1 student visas, J1 exchange visas, H1B/work visas (DS-160 online upload), and U.S. passport renewals in the Philippines. Both the digital DS-160 file and printed copies brought to the U.S. Embassy Manila interview must meet strict square 2×2 inch specifications.',
    specs: {
      dimensions: '2 × 2 inches (51 × 51 mm) exact 1:1 square',
      pixelsAt300Dpi: '600 × 600 px (min) to 1200 × 1200 px (max), sRGB JPEG ≤ 240 KB',
      background: 'Plain white or off-white (#FFFFFF), shadow-free',
      dpi: '300 DPI for scanned/printed copies',
      nameTagRule: 'Strictly prohibited—no text, borders, or name tags',
      attireRule: 'Normal everyday clothing (no uniforms except religious attire worn daily); no eyeglasses; neutral expression',
      validity: 'Taken within the last 6 months',
    },
    preset: {
      idPreset: '2x2',
      bgColor: '#FFFFFF',
      nameTagDefault: '',
      sheetSize: 'a4',
      copies: 12,
    },
    printSheetExplanation:
      'An A4 sheet at 300 DPI fits 12 copies of 2×2 inch US Visa photos (3 × 4 layout), while a 4R (4 × 6 inch) photo print fits 6 copies (3 × 2). For your DS-160 online application, download the single 600×600 px image and verify the file size is 240 KB or smaller.',
    commonRejections: [
      'Wearing eyeglasses—the U.S. Department of State strictly bans eyeglasses in visa photos.',
      'Uploading a rectangular photo instead of a strict 1:1 square (600×600 px to 1200×1200 px).',
      'File size exceeding the 240 KB DS-160 upload limit.',
      'Shadows behind the ears or neck caused by standing too close to a wall.',
      'Reusing an older visa photo taken more than 6 months ago.',
    ],
    faqs: [
      {
        question: 'Can I wear prescription eyeglasses in my US Visa 2×2 photo?',
        answer:
          'No. Eyeglasses are not allowed in U.S. visa photos except in rare documented medical cases accompanied by a signed statement from a medical professional.',
      },
      {
        question: 'What is the maximum file size for a DS-160 digital photo upload?',
        answer:
          'Per travel.state.gov, the JPEG file must be 240 KB or less, in color (sRGB), with square dimensions between 600×600 px and 1200×1200 px.',
      },
      {
        question: 'Should I wear a white shirt for my US Visa photo?',
        answer:
          'Wear a darker or colored top so your shoulders contrast cleanly against the plain white background.',
      },
    ],
  },
  {
    slug: 'school-id',
    shortLabel: 'School ID (1×1 / 2×2)',
    h1: 'School ID & University Enrollment Photo Maker (Philippines)',
    seoTitle: 'Make School ID Picture Online — 1x1 & 2x2 PH Student Spec | The Idea Shelf',
    metaDescription:
      'Create crisp 1x1 or 2x2 Philippine school ID and enrollment photos with white background, optional name tag, and printable A4 sheets at 300 DPI. Free.',
    issuingBody: 'Philippine Schools, Colleges & Universities (DepEd / CHED Institutions)',
    officialQuote:
      'School enrollment, scholarship, and student ID forms in the Philippines typically request recent 1×1 inch or 2×2 inch colored ID pictures on a plain white background wearing the school uniform or a neat collared polo.',
    officialUrl: 'https://www.deped.gov.ph/',
    officialSourceLabel: 'Department of Education (DepEd) Portal — Check Your Specific School Registrar Notice',
    summary:
      'Built for elementary, junior/senior high school, college, and graduate students across the Philippines preparing enrollment packets, library cards, NSTP/ROTC forms, scholarship applications (DOST, CHED, LGU), and school ID renewals—with optional name-tag bar support.',
    specs: {
      dimensions: '1 × 1 inch (25.4 × 25.4 mm) or 2 × 2 inches (50.8 × 50.8 mm)',
      pixelsAt300Dpi: '300 × 300 px (1×1) or 600 × 600 px (2×2) at 300 DPI',
      background: 'Plain white (#FFFFFF) — or school-specified solid color',
      dpi: '300 DPI for crisp photo-paper printing',
      nameTagRule: 'Optional (often requested for NSTP, ROTC, or registrar index cards: SURNAME, FIRST NAME M.I.)',
      attireRule: 'School uniform or neat collared polo shirt; neat hair off the eyes',
      validity: 'Current school year / taken within 6 months',
    },
    preset: {
      idPreset: '1x1',
      bgColor: '#FFFFFF',
      nameTagDefault: 'DELA CRUZ, JUAN A.',
      sheetSize: 'a4',
      copies: 24,
    },
    printSheetExplanation:
      'At 300 DPI, an A4 sheet fits up to 48 copies of 1×1 inch school photos (6 × 8 with margins) or 24 copies with generous spacing—ideal for families printing enrollment photos for multiple siblings on a single sheet of glossy photo paper.',
    commonRejections: [
      'Submitting casual selfies with filters, peace signs, or busy home backgrounds.',
      'Printing on plain bond paper instead of photo paper when submitting to a registrar.',
      'Misspelling or truncating the name tag when a school form requires Last Name, First Name, M.I.',
      'Forgetting to disable "Fit to Page" when printing, causing 1×1 photos to come out slightly undersized.',
    ],
    faqs: [
      {
        question: 'Should I use 1×1 or 2×2 for Philippine school enrollment?',
        answer:
          'Check your registrar’s checklist: 1×1 inch is most common for student ID cards, class index cards, and library forms, while 2×2 inch is commonly requested for college entrance exams, scholarships, and graduation packets.',
      },
      {
        question: 'How do I add a name tag to a school ID photo?',
        answer:
          'Click the preset button above to open ID Picture Maker with the School ID preset, then type your full name (e.g., DELA CRUZ, JUAN A.) in the Name Tag field—or clear the field if your school prefers no name tag.',
      },
      {
        question: 'How much does it save to print an A4 sheet at home or a print shop?',
        answer:
          'Printing a single A4 photo sheet at a local print shop typically costs far less than paying per-set studio packages—especially when you need 12 to 48 copies for enrollment and scholarship forms.',
      },
    ],
  },
  {
    slug: '1x1',
    shortLabel: '1×1 ID Picture',
    h1: 'Make 1×1 ID Picture Online — Exact 300×300 px & A4 Print Sheet',
    seoTitle: 'Make 1x1 ID Picture Online — 300x300 px White Background | The Idea Shelf',
    metaDescription:
      'Create exact 1x1 inch (25.4x25.4 mm, 300x300 px at 300 DPI) ID pictures with plain white background and multi-copy A4 or 4R print sheets free in browser.',
    issuingBody: 'Philippine Local Forms, Barangay, School & Company IDs',
    officialQuote:
      'Standard 1 × 1 inch (25.4 × 25.4 mm) square portrait photographs on a plain white background are the universal compact ID format for Philippine barangay clearances, company badges, school index cards, and local membership forms.',
    officialUrl: 'https://www.prc.gov.ph/frequently-asked-questions-prc-online-services',
    officialSourceLabel: 'Standard Philippine 300 DPI Print Convention (1×1 in = 300×300 px)',
    summary:
      'The 1×1 inch photo is the everyday workhorse ID size in the Philippines—used for barangay clearances, health certificates, company employee badges, school index cards, gym memberships, and local government forms.',
    specs: {
      dimensions: '1 × 1 inch (25.4 × 25.4 mm)',
      pixelsAt300Dpi: '300 × 300 px (300 DPI)',
      background: 'Plain white (#FFFFFF)',
      dpi: '300 DPI',
      nameTagRule: 'Optional (leave blank for standard badges; add name only if form specifies)',
      attireRule: 'Neat collared shirt or smart-casual top',
      validity: 'Recent portrait (within 6 months)',
    },
    preset: {
      idPreset: '1x1',
      bgColor: '#FFFFFF',
      nameTagDefault: '',
      sheetSize: 'a4',
      copies: 30,
    },
    printSheetExplanation:
      'Because each 1×1 inch photo is compact (300 × 300 px at 300 DPI), one A4 sheet (8.27 × 11.69 inches) fits up to 48 copies (6 columns × 8 rows with cut margins), and a standard 4R (4 × 6 inch) photo print fits 18 copies. Always print at 100% Actual Size.',
    commonRejections: [
      'Cropping the face too far away so the head appears tiny inside a 1×1 inch square.',
      'Dark shadows on the face or uneven background lighting.',
      'Low-resolution images that look pixelated when printed at 300 DPI.',
      'Scaling the sheet to "Fit to Page" in printer settings, shrinking 1×1 prints below 25.4 mm.',
    ],
    faqs: [
      {
        question: 'What is the exact pixel size of a 1×1 ID picture at 300 DPI?',
        answer:
          'At 300 DPI, a 1 × 1 inch ID picture is exactly 300 × 300 pixels (25.4 × 25.4 mm).',
      },
      {
        question: 'How many 1×1 ID pictures fit on one A4 or 4R sheet?',
        answer:
          'Up to 48 copies fit on an A4 sheet (6 × 8 with clean cutting margins) and 18 copies fit on a 4R (4 × 6 inch) photo sheet at 300 DPI.',
      },
      {
        question: 'Are my photos uploaded to any server?',
        answer:
          'No. Cropping, background fill, and printable sheet generation run 100% locally in your browser.',
      },
    ],
  },
];

export function getIdPictureSpec(slug: string): IdPictureSpecPage | null {
  return ID_PICTURE_SPECS.find((s) => s.slug === slug) || null;
}
