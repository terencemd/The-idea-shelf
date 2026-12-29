import React from 'react';
import { Building2, ShieldCheck } from 'lucide-react';

// Actual embedded HMO logos from MedLedger.html for 100% offline PWA reliability
const MAXICARE_LOGO =
  'data:image/png;base64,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';

const INTELLICARE_LOGO =
  'data:image/png;base64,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';


type BrandKind =
  | 'maxicare'
  | 'intellicare'
  | 'medicard'
  | 'philcare'
  | 'stlukes'
  | 'makatimed'
  | 'medicalcity'
  | 'maniladocs'
  | 'asianhospital'
  | 'cardinalsantos'
  | 'walkin'
  | 'generic_hmo'
  | 'generic_hospital';

export function detectBrand(name: string): BrandKind {
  const n = (name || '').toLowerCase();
  if (n.includes('maxicare')) return 'maxicare';
  if (n.includes('intellicare') || n.includes('asalus')) return 'intellicare';
  if (n.includes('medicard')) return 'medicard';
  if (n.includes('philcare') || n.includes('philhealth')) return 'philcare';
  if (n.includes('st. luke') || n.includes('st luke') || n.includes('slmc')) return 'stlukes';
  if (n.includes('makati med')) return 'makatimed';
  if (n.includes('medical city') || n.includes('tmc')) return 'medicalcity';
  if (n.includes('manila doc') || n.includes('mdh')) return 'maniladocs';
  if (n.includes('asian hospital') || n.includes('ahmc')) return 'asianhospital';
  if (n.includes('cardinal santos') || n.includes('csmc')) return 'cardinalsantos';
  if (n.includes('walk-in') || n.includes('self-pay') || n.includes('private') || n.includes('teleconsult')) return 'walkin';
  if (n.includes('hospital') || n.includes('medical') || n.includes('center') || n.includes('clinic')) return 'generic_hospital';
  return 'generic_hmo';
}

export function isHmoBrand(name: string): boolean {
  const kind = detectBrand(name);
  return ['maxicare', 'intellicare', 'medicard', 'philcare', 'generic_hmo'].includes(kind);
}

interface BrandLogoProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-7 w-7 rounded-md',
  md: 'h-9 w-9 rounded-lg',
  lg: 'h-11 w-11 rounded-md',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({ name, size = 'md', className = '' }) => {
  const kind = detectBrand(name);
  const box = `${SIZE_MAP[size]} shrink-0 overflow-hidden inline-flex items-center justify-center border border-[#E5E7EB] bg-white ${className}`;

  if (kind === 'maxicare') {
    return (
      <span className={box} title="Maxicare Healthcare Corp.">
        <img src={MAXICARE_LOGO} alt="Maxicare" className="h-full w-full object-cover" />
      </span>
    );
  }
  if (kind === 'intellicare') {
    return (
      <span className={box} title="Intellicare (Asalus Corp.)">
        <img src={INTELLICARE_LOGO} alt="Intellicare" className="h-full w-full object-cover" />
      </span>
    );
  }
  if (kind === 'medicard') {
    return (
      <span className={box} title="MediCard Philippines Inc.">
        <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
          <rect width="36" height="36" rx="6" fill="#004B87" />
          <path d="M18 6 L28 10.5 V18.5 C28 24.5 23.7 28.8 18 30.5 C12.3 28.8 8 24.5 8 18.5 V10.5 Z" fill="#FFFFFF" />
          <path d="M16.2 12.5 H19.8 V16.2 H23.5 V19.8 H19.8 V23.5 H16.2 V19.8 H12.5 V16.2 H16.2 Z" fill="#E31837" />
        </svg>
      </span>
    );
  }
  if (kind === 'philcare') {
    return (
      <span className={`${box} bg-[#005DAA] border-[#005DAA]`} title="PhilCare (PhilhealthCare Inc.)">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" fill="#005DAA" />
          <circle cx="20" cy="18" r="9" fill="none" stroke="#F58220" strokeWidth="3.2" />
          <path d="M20 13v10M15 18h10" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M10 32h20" stroke="#F58220" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (kind === 'stlukes') {
    return (
      <span className={`${box} bg-[#003366] border-[#003366]`} title="St. Luke's Medical Center">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" fill="#003366" />
          <path
            d="M20 6l10 4.5v9c0 6.8-4.3 12-10 14.5C14.3 31.5 10 26.3 10 19.5v-9L20 6z"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="2.2"
          />
          <path d="M20 13v12M14 19h12" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (kind === 'makatimed') {
    return (
      <span className={`${box} bg-[#FFFFFF]`} title="Makati Medical Center">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" fill="#FFFFFF" />
          <circle cx="20" cy="20" r="14" fill="#B31B1B" />
          <path d="M20 12v16M12 20h16" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="20" cy="20" r="14" fill="none" stroke="#003865" strokeWidth="1.5" />
        </svg>
      </span>
    );
  }
  if (kind === 'medicalcity') {
    return (
      <span className={`${box} bg-[#006838] border-[#006838]`} title="The Medical City">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" fill="#006838" />
          <circle cx="20" cy="20" r="11" fill="none" stroke="#7AD7F0" strokeWidth="2.4" />
          <path d="M20 13v14M13 20h14" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (kind === 'maniladocs') {
    return (
      <span className={`${box} bg-[#004B87] border-[#004B87]`} title="Manila Doctors Hospital">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" fill="#004B87" />
          <path d="M12 10h16v12c0 5-8 9-8 9s-8-4-8-9V10z" fill="#0066B3" stroke="#E5B942" strokeWidth="1.8" />
          <path d="M20 14v10M15 19h10" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (kind === 'asianhospital') {
    return (
      <span className={`${box} bg-[#006D6B] border-[#006D6B]`} title="Asian Hospital and Medical Center">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" fill="#006D6B" />
          <path d="M20 8c4 5 4 11 0 16-4-5-4-11 0-16z" fill="#95D600" />
          <path d="M10 21c5-2 10 0 10 5-5 2-10 0-10-5zM30 21c-5-2-10 0-10 5 5 2 10 0 10-5z" fill="#FFFFFF" opacity="0.92" />
        </svg>
      </span>
    );
  }
  if (kind === 'cardinalsantos') {
    return (
      <span className={`${box} bg-[#7A1832] border-[#7A1832]`} title="Cardinal Santos Medical Center">
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <rect width="40" height="40" fill="#7A1832" />
          <path d="M20 10v20M11 19h18" stroke="#F4D06F" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="20" cy="19" r="3" fill="#FFFFFF" />
        </svg>
      </span>
    );
  }
  if (kind === 'generic_hospital') {
    return (
      <span className={`${box} bg-[#F4F4F5] text-accent-ink`} title={name}>
        <Building2 className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className={`${box} bg-[#F4F4F5] text-[#6B7280]`} title={name}>
      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
    </span>
  );
};
