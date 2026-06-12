import { IconDice, IconMoon, IconShare, IconSun } from "./icons";

interface HeaderProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onRandomize: () => void;
  onShare: () => void;
}

export function Header({ theme, onToggleTheme, onRandomize, onShare }: HeaderProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
      <div className="flex items-baseline gap-2.5">
        <h1 className="text-base font-bold tracking-tight">FilterLab</h1>
        <span className="hidden text-xs text-muted sm:inline">SVG filter sandbox</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onRandomize}
          className="flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs text-ink transition-colors hover:border-accent"
        >
          <IconDice width={13} height={13} />
          Randomize
        </button>
        <button
          onClick={onShare}
          className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-xs font-medium text-bg transition-opacity hover:opacity-85"
        >
          <IconShare width={13} height={13} />
          Share
        </button>
        <button
          onClick={onToggleTheme}
          title="Toggle theme"
          className="rounded-lg border border-line bg-surface p-2 text-muted transition-colors hover:text-ink"
        >
          {theme === "dark" ? <IconSun /> : <IconMoon />}
        </button>
      </div>
    </header>
  );
}
