import tutorialsRaw from './productTutorials.json';
import { PRODUCT_IMAGES } from './productImages';

export type TutorialAccent = 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';

export interface TutorialSlide {
  id: string;
  kicker: string;
  headline: string;
  body: string;
  bullets?: string[];
  narration: string;
  audioUrl: string;
  accent?: TutorialAccent;
}

export interface ProductTutorial {
  id: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  coverImage?: string;
  slides: TutorialSlide[];
}

export const PRODUCT_TUTORIALS: ProductTutorial[] = (tutorialsRaw as ProductTutorial[]).map((t) => ({
  ...t,
  coverImage: t.coverImage || PRODUCT_IMAGES[t.id]?.src,
}));

export const DIGITAL_STORE_OVERVIEW_TUTORIAL =
  PRODUCT_TUTORIALS.find((t) => t.id === 'digital-store-overview') || PRODUCT_TUTORIALS[0];

export function getProductTutorial(productId: string): ProductTutorial | undefined {
  return PRODUCT_TUTORIALS.find((t) => t.id === productId);
}
