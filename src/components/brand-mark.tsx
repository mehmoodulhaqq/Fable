
export function BrandMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="fable-brand-gradient"
          x1="3"
          y1="30"
          x2="29"
          y2="2"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
      </defs>

      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="9"
        fill="url(#fable-brand-gradient)"
      />

      <path
        d="M16 6.5c.9 4.6 2.8 6.5 9 9-6.2 2.5-8.1 4.4-9 9-.9-4.6-2.8-6.5-9-9 6.2-2.5 8.1-4.4 9-9Z"
        fill="var(--primary-contrast)"
      />
    </svg>
  );
}
