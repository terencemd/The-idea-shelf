export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" className="fill-[#17243B] dark:fill-[#147D78]" />
        <rect x="7" y="9" width="4" height="12" rx="1" fill="#FAF9F6" />
        <rect x="13" y="7" width="4.5" height="14" rx="1" className="fill-[#147D78] dark:fill-[#17243B]" />
        <rect x="19.5" y="11" width="4.5" height="10" rx="1" transform="rotate(-8 21.7 16)" fill="#E9A84A" />
        <rect x="6" y="22.5" width="20" height="2.2" rx="1" fill="#FAF9F6" />
      </svg>
      {!compact && (
        <span className="font-serif text-lg font-semibold tracking-tight text-[#17243B] dark:text-white">
          The Idea Shelf
        </span>
      )}
    </span>
  );
}
