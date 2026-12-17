interface LumoraLogoProps {
  className?: string;
}

export function LumoraLogo({ className = 'w-6 h-6' }: LumoraLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lumora-crystal" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <path
        d="M18 4L30 18L18 32L6 18L18 4Z"
        fill="url(#lumora-crystal)"
        fillOpacity="0.1"
        stroke="url(#lumora-crystal)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M18 9.5L23.5 18L18 26.5L12.5 18L18 9.5Z"
        fill="url(#lumora-crystal)"
        fillOpacity="0.22"
        stroke="url(#lumora-crystal)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
