export type TemplateId =
  | 'clinic-website-template'
  | 'airbnb-website-template'
  | 'dental-studio-template';

export interface TemplateCustomization {
  brandName: string;
  tagline: string;
  location: string;
  phone: string;
  email: string;
  accentColor: string;
  primaryCta: string;
}

export interface TemplateMeta {
  id: TemplateId;
  title: string;
  subtitle: string;
  pricePhp: number;
  filenameSlug: string;
  sections: string[];
  defaults: TemplateCustomization;
}

export const TEMPLATE_META: Record<TemplateId, TemplateMeta> = {
  'clinic-website-template': {
    id: 'clinic-website-template',
    title: 'Clinic Website Template',
    subtitle: 'Reusable professional clinic website',
    pricePhp: 1990,
    filenameSlug: 'clinic-website-template',
    sections: [
      'Accessible sticky header & hero',
      'Filterable Services Directory with fees',
      'Weekly Clinic Schedule & doctor hours',
      'Contact, landmarks & directions section',
      'Interactive Patient Inquiry & Booking page',
    ],
    defaults: {
      brandName: 'San Lorenzo Family & Specialty Clinic',
      tagline: 'Thoughtful primary care, diagnostics, and specialist consultations in one calm neighborhood clinic.',
      location: '2F Paseo Center, Ayala Ave. Ext., Makati City',
      phone: '+63 (02) 8555-0142 · Viber +63 917 555 0142',
      email: 'appointments@sanlorenzoclinic.ph',
      accentColor: '#0B4F4A',
      primaryCta: 'Request a Consultation',
    },
  },
  'airbnb-website-template': {
    id: 'airbnb-website-template',
    title: 'Airbnb Property Website Template',
    subtitle: 'Vacation rental direct-booking showcase template',
    pricePhp: 1490,
    filenameSlug: 'airbnb-property-website-template',
    sections: [
      'Editorial Photo Gallery with lightbox',
      '4-category Amenities Matrix',
      'House Rules & check-in/out policy',
      'Walkable Neighborhood Guide',
      'Direct-Booking Inquiry & stay calculator',
    ],
    defaults: {
      brandName: 'Casa Solana — Tagaytay Ridge Loft',
      tagline: 'Sunlit two-bedroom corner loft overlooking Taal Ridge, designed for slow mornings and remote-ready staycations.',
      location: 'Crosswinds Ridge Road, Tagaytay City, Cavite',
      phone: '+63 917 842 3310 (WhatsApp / Viber)',
      email: 'stay@casasolana.ph',
      accentColor: '#9A4D2E',
      primaryCta: 'Inquire for Direct Dates',
    },
  },
  'dental-studio-template': {
    id: 'dental-studio-template',
    title: 'Dental Studio Website Template',
    subtitle: 'Reusable dental clinic website template',
    pricePhp: 1990,
    filenameSlug: 'dental-studio-website-template',
    sections: [
      'Calm, comfort-first hero & trust bar',
      'Categorized Treatment Menu with durations',
      'Dentist & Hygienist Team Profiles',
      'Expandable Patient FAQ accordion',
      'Appointment Request layout with slot picker',
    ],
    defaults: {
      brandName: 'Maris Dental Studio',
      tagline: 'Gentle preventive, restorative, and aesthetic dentistry built around unhurried appointments and transparent care.',
      location: 'Unit 402, High Street South Plaza, BGC, Taguig',
      phone: '+63 (02) 8632-9918 · +63 918 220 4410',
      email: 'care@marisdental.ph',
      accentColor: '#2A6F72',
      primaryCta: 'Request an Appointment',
    },
  },
};
