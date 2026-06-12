export function Footer() {
  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs text-muted sm:px-6">
      <span>Built with SVG filters — no WebGL, no canvas</span>
      <span className="flex gap-3">
        <a href="https://github.com" target="_blank" rel="noreferrer" className="transition-colors hover:text-ink">
          GitHub
        </a>
        <a href="https://x.com" target="_blank" rel="noreferrer" className="transition-colors hover:text-ink">
          Twitter
        </a>
      </span>
    </footer>
  );
}
