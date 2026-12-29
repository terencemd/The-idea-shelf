import { useEffect, useRef } from 'react';
import { getRuntimeMonetizationConfig } from '../lib/analytics';

interface AdSlotProps {
  placement: 'freeTool' | 'directory';
  hideAds?: boolean;
  className?: string;
}

/**
 * Clean, non-intrusive Google AdSense container for public free-tool and directory pages.
 * Renders nothing when ADSENSE_CLIENT_ID / slot ID is unset or when hideAds is true
 * (e.g., for signed-in supporters with credits/licenses, admins, or paid workspaces).
 */
export function AdSlot({ placement, hideAds = false, className = '' }: AdSlotProps) {
  const pushedRef = useRef(false);
  const cfg = getRuntimeMonetizationConfig();
  const clientId = cfg.adsenseClientId;
  const slotId = placement === 'freeTool' ? cfg.adsenseSlots.freeTool : cfg.adsenseSlots.directory;

  useEffect(() => {
    if (hideAds || !clientId || !slotId || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push errors (e.g., ad blockers or duplicate fills)
    }
  }, [hideAds, clientId, slotId]);

  if (hideAds || !clientId || !slotId) return null;

  return (
    <aside
      aria-label="Advertisement"
      className={`mt-8 rounded-md border border-[#E5E7EB] bg-[#FFFFFF] px-4 py-3 dark:border-[#27272A] dark:bg-[#18181B] no-print ${className}`}
    >
      <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.08em] text-[#6B7280] dark:text-[#A1A1AA]">
        Advertisement
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
