/** Green dot = the stream is on. */
export function LiveDot({ className = "size-2.5" }: { className?: string }) {
  return <span role="img" aria-label="Živě" className={`box-border inline-block shrink-0 rounded-full bg-live ${className}`} />;
}
