/** S for "Stream" that ends as a play button. The same shape is in app/icon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className} stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
      <path d="M40 18H25a8 8 0 0 0 0 16h14a8 8 0 0 1 0 16H17" fill="none" strokeWidth="8.5" />
      <path d="M42 10.5 53.5 18 42 25.5z" fill="currentColor" strokeWidth="4" />
    </svg>
  );
}
