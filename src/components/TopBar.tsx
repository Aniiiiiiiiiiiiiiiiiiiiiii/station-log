import { RefreshCw } from 'lucide-react';

interface TopBarProps {
  onRefreshLive: () => void;
  isRefreshing: boolean;
}

export function TopBar({ onRefreshLive, isRefreshing }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#overview"
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Station Log
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-neutral-400"
        >
          <a
            href="#streams-views"
            className="whitespace-nowrap shrink-0 py-1 hover:text-white hover:underline hover:underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Songs & Links
          </a>
          <a
            href="#charts"
            className="whitespace-nowrap shrink-0 py-1 hover:text-white hover:underline hover:underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Charts
          </a>
          <a
            href="#geography"
            className="whitespace-nowrap shrink-0 py-1 hover:text-white hover:underline hover:underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Cities & Countries
          </a>
          <a
            href="#latest-feed"
            className="whitespace-nowrap shrink-0 py-1 hover:text-white hover:underline hover:underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Socials & Press
          </a>
          <a
            href="#daily-updates"
            className="whitespace-nowrap shrink-0 py-1 hover:text-white hover:underline hover:underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Updates
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onRefreshLive}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition-colors hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Syncing Live...' : 'Sync Live Data'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
