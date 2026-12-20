export function BrandMark({
  size = 36,
  color = '#1E3A5F',
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="40" height="40" rx="10" fill={color} />
      <path
        d="M11 13.5L20 9.5L29 13.5V21C29 26.2 25.1 30.3 20 31.8C14.9 30.3 11 26.2 11 21V13.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 20.5L18.5 23.5L24.5 17"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
