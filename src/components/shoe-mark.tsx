export function ShoeMark({ size = 20 }: { size?: number }) {
  return <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 15.5c2.7.3 5.2-.2 7-1.7l2.8-2.4 3.2 3c1.2 1.1 2.4 1.6 4 1.6 1.1 0 1.8.8 1.8 1.8v1H5.2A2.2 2.2 0 0 1 3 16.6v-1.1Z" />
    <path d="m11 13 1.2 1.5M8.3 14.5l1.1 1.1M6 15.2l.7 1" />
  </svg>;
}
