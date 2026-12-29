export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 text-[#18181B] dark:text-[#FAFAFA]"
      >
        <rect width="32" height="32" rx="6" fill="currentColor" />
        <rect x="8" y="9" width="4" height="12" className="fill-[#FAFAFA] dark:fill-[#18181B]" />
        <rect x="14" y="7" width="4" height="14" className="fill-[#FAFAFA] dark:fill-[#18181B]" />
        <rect x="20" y="11" width="4" height="10" fill="#A1A1AA" />
        <rect x="6" y="22.5" width="20" height="1.5" className="fill-[#FAFAFA] dark:fill-[#18181B]" />
      </svg>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-[#FAFAFA]">
          The Idea Shelf
        </span>
      )}
    </span>
  );
}
