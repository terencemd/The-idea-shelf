import React, { useState } from 'react';
import { ArrowRight, Check, ChevronRight, Copy, ExternalLink, FileText, ShieldCheck } from 'lucide-react';

interface RadPhraseMoatViewProps {
  subpage: 'hub' | 'philhealth-rsp';
  onNavigateHome: () => void;
  onNavigateRadPhrase: () => void;
  onNavigatePhilHealthRsp: () => void;
  onOpenRadPhraseProduct: () => void;
  onOpenPhrasebookProduct: () => void;
}

const CLINICAL_TEMPLATES = [
  {
    id: 'cxr-pa',
    modality: 'Radiograph · Chest PA',
    title: 'Normal Adult Chest X-Ray (PA Upright)',
    body: `EXAMINATION: CHEST PA (UPRIGHT)
CLINICAL INDICATION: [Routine / Pre-employment / Cough]

FINDINGS:
- Lungs: Clear bilaterally. No focal consolidation, mass, or active parenchymal infiltrate.
- Pleura: Costophrenic sulci are sharp. No pleural effusion or pneumothorax.
- Heart & Mediastinum: Cardiothoracic ratio within normal limits (<0.50). Aorta and mediastinal contours unremarkable.
- Osseous Structures & Soft Tissues: Visualized thoracic cage and soft tissues intact.

IMPRESSION:
Essentially normal chest study.`,
  },
  {
    id: 'ct-brain-plain',
    modality: 'CT · Cranial Plain',
    title: 'Plain Cranial CT (Acute Stroke / Trauma Screen)',
    body: `EXAMINATION: NON-CONTRAST CT OF THE BRAIN
CLINICAL INDICATION: [Rule out acute intracranial hemorrhage / infarct]

FINDINGS:
- Parenchyma: Normal gray-white matter differentiation. No acute territorial infarction, focal parenchymal hemorrhage, or mass effect.
- Extra-axial Spaces: No subdural or epidural hematoma, nor subarachnoid hemorrhage.
- Ventricles & Cisterns: Ventricular system is normal in caliber and configuration. Basal cisterns are patent. No midline shift.
- Posterior Fossa: Brainstem and cerebellum unremarkable.
- Calvarium & Paranasal Sinuses: No acute fracture. Visualized paranasal sinuses and mastoid air cells are clear.

IMPRESSION:
No acute intracranial hemorrhage, acute large-territory infarction, or mass effect.`,
  },
  {
    id: 'us-whole-abdomen',
    modality: 'Ultrasound · Whole Abdomen',
    title: 'Whole Abdomen Ultrasound (Structured Normal)',
    body: `EXAMINATION: ULTRASOUND OF THE WHOLE ABDOMEN
CLINICAL INDICATION: [Abdominal pain / Routine workup]

FINDINGS:
- Liver: Normal size and homogeneous parenchymal echotexture. No focal solid or cystic mass. Intrahepatic biliary ducts not dilated.
- Gallbladder: Physiologically distended, thin-walled (<3 mm), anechoic lumen without calculi or pericholecystic fluid. Common bile duct normal in caliber.
- Pancreas & Spleen: Visualized portions of the pancreas and spleen are normal in size and echotexture.
- Kidneys: Both kidneys normal in size, contour, and cortical echogenicity with intact corticomedullary differentiation. No nephrolithiasis or hydronephrosis.
- Urinary Bladder: Adequately distended, smooth-walled, no intraluminal mass or calculus.
- Peritoneum / Aorta: No free intraperitoneal fluid. Abdominal aorta normal in caliber.

IMPRESSION:
Normal sonographic study of the liver, gallbladder, biliary tree, visualized pancreas, spleen, kidneys, and urinary bladder.`,
  },
  {
    id: 'mri-lspine',
    modality: 'MRI · Lumbar Spine',
    title: 'Lumbar Spine MRI (Degenerative / Radiculopathy)',
    body: `EXAMINATION: MRI OF THE LUMBOSACRAL SPINE WITHOUT CONTRAST
CLINICAL INDICATION: [Low back pain / Radiculopathy]

FINDINGS:
- Alignment & Vertebral Bodies: Normal lumbar lordosis and vertebral body heights. No spondylolisthesis or acute marrow edema.
- Conus Medullaris & Cauda Equina: Conus terminates normally at [L1]. Cauda equina nerve roots unremarkable.
- Intervertebral Discs (L1–S1): Preserved disc hydration and height across all levels. No significant disc herniation, central canal stenosis, or neural foraminal narrowing.
- Paraspinal Soft Tissues: Unremarkable.

IMPRESSION:
No significant lumbar disc herniation, central canal stenosis, or neural foraminal narrowing.`,
  },
];

export function RadPhraseMoatView({
  subpage,
  onNavigateHome,
  onNavigateRadPhrase,
  onNavigatePhilHealthRsp,
  onOpenRadPhraseProduct,
  onOpenPhrasebookProduct,
}: RadPhraseMoatViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  if (subpage === 'philhealth-rsp') {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
          <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <a href="/radphrase" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateRadPhrase(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">RadPhrase Templates</a>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">PhilHealth / RSP Reporting</span>
        </nav>

        <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
            Clinical Documentation Reference · Philippine Radiologists
          </p>
          <h1 className="mt-1.5 text-[26px] sm:text-[32px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
            PhilHealth CF4 &amp; RSP Radiology Reporting Requirements (PH)
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">
            Terse operational reference for Philippine radiologists and imaging departments preparing official reports for PhilHealth e-Claims (CF4 / eSOA) and hospital/clinic Radiation Safety Program (RSP) / DOH licensing audits.
          </p>
        </header>

        <div className="mt-8 space-y-6">
          <section className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#111827] dark:text-[#FAFAFA]" />
              <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
                1. Mandatory Report Elements for PhilHealth Claim Validation (CF4 / Part III)
              </h2>
            </div>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[13.5px] leading-relaxed text-[#374151] dark:text-[#D4D4D8]">
              <li><strong>Patient Identifiers &amp; Study Date:</strong> Complete patient name, age/sex, exact date of examination, and modality/procedure matching the itemized SOA and RVS code.</li>
              <li><strong>Clinical Indication &amp; Technique:</strong> Concise clinical correlation and exam protocol (e.g., plain vs. contrast-enhanced, projections acquired) supporting medical necessity.</li>
              <li><strong>Structured Findings &amp; Impression:</strong> Clear anatomic findings and an explicit impression aligned with the admitting/discharge ICD-10 or case-rate diagnosis.</li>
              <li><strong>Qualified Sign-Off:</strong> Printed name, PRC license number, PCR credentials (FPCR/DPBR as applicable under DOH AO 2020-0035), and signature/e-signature with date of interpretation.</li>
              <li><strong>Timely Filing Attachment:</strong> Official diagnostic imaging results must be scanned/attached to Electronic Claim Form 4 (CF4) within PhilHealth’s 60-calendar-day post-discharge filing window.</li>
            </ul>
            <p className="mt-3 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
              Official references:{' '}
              <a href="https://www.philhealth.gov.ph/downloads/claim/PhilHealth_ClaimForm_Guidelines.pdf" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                PhilHealth Claim Form Guidelines <ExternalLink className="h-3 w-3" />
              </a>{' '}
              ·{' '}
              <a href="https://www.philhealth.gov.ph/circulars/2025/PC2025-0020.pdf" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                PhilHealth Circular 2025-0020 <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </section>

          <section className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]">
            <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">
              2. Facility Licensing, Radiation Safety Program (RSP) &amp; PCR Standards
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[13.5px] leading-relaxed text-[#374151] dark:text-[#D4D4D8]">
              <li><strong>DOH / FDA CDHHRR Authorization:</strong> Ionizing radiation facilities maintain a valid License to Operate (LTO) / Certificate of Facility Registration (CFR) and documented Radiation Protection/Safety Program (RSP) overseen by a designated Radiation Protection Officer (RPO).</li>
              <li><strong>Interpreting Physician Qualification:</strong> Under DOH AO No. 2020-0035 and Philippine College of Radiology (PCR) standards, official diagnostic radiology reports require qualified board-certified radiologists (FPCR/DPBR).</li>
              <li><strong>Critical Finding Communication:</strong> Document time, recipient physician, and read-back confirmation directly in the report addendum for urgent/life-threatening findings (e.g., acute ICH, tension pneumothorax, free air, aortic dissection).</li>
            </ul>
            <p className="mt-3 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
              Official references:{' '}
              <a href="https://law.upd.edu.ph/wp-content/uploads/2020/08/DOH-AO-No-2020-0035.pdf" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                DOH AO No. 2020-0035 <ExternalLink className="h-3 w-3" />
              </a>{' '}
              ·{' '}
              <a href="https://philippinecollegeofradiology.org.ph/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                Philippine College of Radiology (PCR) <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </section>

          <div className="flex flex-wrap gap-3">
            <a
              href="/radphrase"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                  e.preventDefault();
                  onNavigateRadPhrase();
                }
              }}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA]"
            >
              ← Back to Radiology Templates
            </a>
            <button
              type="button"
              onClick={onOpenRadPhraseProduct}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B]"
            >
              Explore RadPhrase Studio
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#A1A1AA]">
        <a href="/" onClick={(e) => { if (!e.metaKey && !e.ctrlKey && e.button === 0) { e.preventDefault(); onNavigateHome(); } }} className="hover:text-[#111827] dark:hover:text-[#FAFAFA]">Home</a>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#111827] dark:text-[#FAFAFA]" aria-current="page">RadPhrase Structured Templates</span>
      </nav>

      <header className="mt-4 border-b border-[#E5E7EB] pb-6 dark:border-[#27272A]">
        <p className="font-mono text-[11px] uppercase tracking-wider text-accent-ink dark:text-[#A1A1AA]">
          Radiology Reporting · Philippine Practice
        </p>
        <h1 className="mt-1.5 text-[26px] sm:text-[34px] font-semibold tracking-tight text-[#111827] dark:text-[#FAFAFA]">
          Structured Radiology Report Templates (X-Ray, CT, Ultrasound, MRI)
        </h1>
        <p className="mt-2.5 max-w-[74ch] text-[14px] leading-relaxed text-[#4B5563] dark:text-[#D4D4D8]">
          Copy-ready structured normal templates for high-volume Philippine hospital and outpatient reading rooms. Built by a board-certified radiologist for speed, completeness, and clean PhilHealth CF4 documentation.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onOpenRadPhraseProduct}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#111827] px-4 text-[13px] font-semibold text-white hover:bg-[#1F2937] dark:bg-[#FAFAFA] dark:text-[#09090B]"
          >
            Open RadPhrase Studio
            <ArrowRight className="h-4 w-4" />
          </button>
          <a
            href="/radphrase/philhealth-rsp"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && e.button === 0) {
                e.preventDefault();
                onNavigatePhilHealthRsp();
              }
            }}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 text-[13px] font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#3F3F46] dark:bg-[#18181B] dark:text-[#FAFAFA]"
          >
            <FileText className="h-4 w-4" />
            PhilHealth CF4 / RSP Reporting Checklist
          </a>
          <button
            type="button"
            onClick={onOpenPhrasebookProduct}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#FAF9F6] px-4 text-[13px] font-medium text-[#111827] hover:bg-[#F3F4F6] dark:border-[#3F3F46] dark:bg-[#09090B] dark:text-[#FAFAFA]"
          >
            The Radiology Reporting Phrasebook (PDF)
          </button>
        </div>
      </header>

      <section className="mt-8 space-y-5" aria-label="Structured radiology templates">
        {CLINICAL_TEMPLATES.map((tpl) => (
          <div
            key={tpl.id}
            className="rounded-md border border-[#E5E7EB] bg-[#FFFFFF] p-5 dark:border-[#27272A] dark:bg-[#18181B]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] uppercase text-[#6B7280] dark:text-[#A1A1AA]">
                  {tpl.modality}
                </span>
                <h2 className="text-[17px] font-semibold text-[#111827] dark:text-[#FAFAFA]">{tpl.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(tpl.id, tpl.body)}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-[#E5E7EB] px-3 text-[12px] font-medium text-[#111827] hover:bg-[#F9FAFB] dark:border-[#3F3F46] dark:text-[#FAFAFA] dark:hover:bg-[#27272A]"
              >
                {copiedId === tpl.id ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === tpl.id ? 'Copied' : 'Copy template'}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded border border-[#E5E7EB] bg-[#FAF9F6] p-4 font-mono text-[12.5px] leading-relaxed text-[#111827] dark:border-[#27272A] dark:bg-[#09090B] dark:text-[#E4E4E7]">
              {tpl.body}
            </pre>
          </div>
        ))}
      </section>
    </div>
  );
}
