import { HERO_ASSET, PRODUCT_ASSETS, getProductAsset } from '../lib/assetRegistry.ts';

export interface IllustrationAsset {
  src: string;
  alt: string;
}

/**
 * Legacy compatibility layer forwarding to the official /public/shelf/ asset registry.
 */
export const HERO_ILLUSTRATION: IllustrationAsset = {
  src: HERO_ASSET.src,
  alt: HERO_ASSET.alt,
};

export const PRODUCT_IMAGES: Record<string, IllustrationAsset> = Object.fromEntries(
  Object.entries(PRODUCT_ASSETS).map(([id, entry]) => [id, { src: entry.src, alt: entry.alt }]),
);

export function getProductImage(productId: string, fallbackName = 'Product illustration'): IllustrationAsset {
  const asset = getProductAsset(productId, fallbackName);
  return { src: asset?.src || '', alt: asset?.alt || fallbackName };
}
