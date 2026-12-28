export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="9" fill="#5146D8" />
        <rect x="7" y="9" width="4.4" height="12" rx="1.6" fill="#FFFFFF" />
        <rect x="13.2" y="7" width="4.6" height="14" rx="1.6" fill="#72D5AB" />
        <rect
          x="19.6"
          y="10.4"
          width="4.4"
          height="10.6"
          rx="1.6"
          transform="rotate(-8 21.8 15.7)"
          fill="#FFCA62"
        />
        <rect x="6" y="22.4" width="20" height="2.4" rx="1.2" fill="#FFFFFF" />
      </svg>
      {!compact && (
        <span className="text-[16px] font-bold tracking-[-0.02em] text-[#202339] dark:text-[#F4F5F8]">
          The Idea Shelf
        </span>
      )}
    </span>
  );
}
