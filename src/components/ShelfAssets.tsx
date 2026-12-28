import { useState } from 'react';
import {
  HERO_ASSET,
  getCategoryAsset,
  getProductAsset,
  getToolAsset,
} from '../lib/assetRegistry';
import type { ToolCategoryId } from '../lib/types';

function AssetFallback({ size, label, className = '' }: { size: number; label: string; className?: string }) {
  const initial = (label || '?').trim().charAt(0).toUpperCase();
  return (
    <span
      style={{ width: size, height: size }}
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-md bg-[#F4F4F5] text-xs font-semibold text-[#6B7280] dark:bg-[#1F1F23] dark:text-[#A1A1AA] ${className}`}
    >
      {initial}
    </span>
  );
}

interface ToolIconProps {
  tool: string | { id: string; name?: string; slug?: string };
  size?: number;
  className?: string;
  decorative?: boolean;
  priority?: boolean;
}

/**
 * Displays an individual tool's official transparent miniature WebP icon.
 * Preserves aspect ratio with object-contain and never crops or adds heavy containers.
 */
export function ToolIcon({
  tool,
  size = 44,
  className = '',
  decorative = true,
  priority = false,
}: ToolIconProps) {
  const [failed, setFailed] = useState(false);
  const asset = getToolAsset(tool);

  if (!asset.src || failed) {
    return <AssetFallback size={size} label={asset.title} className={className} />;
  }

  return (
    <img
      src={asset.src}
      alt={decorative ? '' : asset.alt}
      aria-hidden={decorative ? true : undefined}
      width={size}
      height={size}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

interface CategoryIconProps {
  categoryId: ToolCategoryId;
  size?: number;
  className?: string;
  decorative?: boolean;
}

/**
 * Displays a category's official transparent miniature WebP illustration.
 */
export function CategoryIcon({
  categoryId,
  size = 64,
  className = '',
  decorative = true,
}: CategoryIconProps) {
  const [failed, setFailed] = useState(false);
  const asset = getCategoryAsset(categoryId);

  if (!asset?.src || failed) {
    return <AssetFallback size={size} label={asset?.title || categoryId} className={className} />;
  }

  return (
    <img
      src={asset.src}
      alt={decorative ? '' : asset.alt}
      aria-hidden={decorative ? true : undefined}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

interface ProductIllustrationProps {
  product: string | { id: string; name?: string; slug?: string };
  size?: number;
  className?: string;
  alt?: string;
  priority?: boolean;
}

/**
 * Displays a digital product's official transparent miniature WebP illustration.
 * Uses the separate product asset even when a tool shares the same name (e.g. Research Statistics Calculator).
 */
export function ProductIllustration({
  product,
  size = 120,
  className = '',
  alt,
  priority = false,
}: ProductIllustrationProps) {
  const [failed, setFailed] = useState(false);
  const asset = getProductAsset(product);

  if (!asset?.src || failed) {
    return <AssetFallback size={size} label={asset?.title || 'Product'} className={className} />;
  }

  return (
    <img
      src={asset.src}
      alt={alt || asset.alt}
      width={size}
      height={size}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

interface HeroIllustrationProps {
  className?: string;
}

/**
 * Displays the official homepage hero WebP illustration directly on the page background.
 */
export function HeroIllustration({ className = '' }: HeroIllustrationProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return null;
  }

  return (
    <img
      src={HERO_ASSET.src}
      alt={HERO_ASSET.alt}
      width={1080}
      height={720}
      loading="eager"
      decoding="async"
      fetchPriority="high"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-auto w-full max-w-[340px] sm:max-w-[390px] lg:max-w-[430px] select-none object-contain ${className}`}
    />
  );
}
