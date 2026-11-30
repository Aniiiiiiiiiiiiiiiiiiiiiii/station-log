import { useMemo, useState } from 'react';
import { AlertCircle, ExternalLink, Plus, RefreshCw, Search } from 'lucide-react';
import type { DailyUpdateItem, GroundedSource } from '../types/outstation';
import { formatShortDate } from '../utils/formatters';

interface DailyUpdatesFeedProps {
  updates: DailyUpdateItem[];
  groundedSources: GroundedSource[];
  lastAutoSyncDateIST: string;
  isRefreshing: boolean;
  syncMessage: string | null;
  syncError: string | null;
  onRefreshLive: () => void;
  onOpenLogModal: () => void;
}

type UpdateFilter =
  | 'All'
  | 'YouTube'
  | 'Spotify'
  | 'Socials & Community'
  | 'Awards & Press'
  | 'Release'
  | 'Daily Auto-Sync';

export function DailyUpdatesFeed({
  updates,
  groundedSources,
  lastAutoSyncDateIST,
  isRefreshing,
  syncMessage,
  syncError,
  onRefreshLive,
  onOpenLogModal,
}: DailyUpdatesFeedProps) {
  const [filter, setFilter] = useState<UpdateFilter>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return updates
      .filter((u) => (filter === 'All' ? true : u.category === filter))
      .filter((u) =>
        q
          ? u.headline.toLowerCase().includes(q) ||
            u.detail.toLowerCase().includes(q) ||
            u.sourceName.toLowerCase().includes(q)
          : true,
      );
  }, [updates, filter, search]);

  return (
    <section id="daily-updates" className="border-t border-neutral-800 bg-neutral-950">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400">
              Chronological Activity · Live-Synced Through {lastAutoSyncDateIST} (IST)
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
              Recent Updates & Live Sources
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter updates..."
                aria-label="Filter updates"
                className="h-9 w-52 rounded-lg border border-neutral-800 bg-neutral-900 pl-9 pr-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onOpenLogModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3.5 text-xs font-semibold text-white hover:bg-neutral-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-white" />
              <span>Log Update</span>
            </button>

            <button
              type="button"
              onClick={onRefreshLive}
              disabled={isRefreshing}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Syncing Live...' : 'Refresh Live Feed'}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 p-1 w-fit">
          {(
            [
              'All',
              'YouTube',
              'Spotify',
              'Socials & Community',
              'Awards & Press',
              'Release',
              'Daily Auto-Sync',
            ] as const
          ).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {tab === 'All' ? 'All Updates' : tab}
            </button>
          ))}
        </div>

        {syncError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-xs text-white"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-white" />
            <span>{syncError}</span>
          </div>
        )}

        {syncMessage && !syncError && (
          <div className="mt-4 rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-xs font-medium text-white">
            {syncMessage}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900">
              {isRefreshing && (
                <div className="space-y-2 p-5" aria-label="Loading live updates">
                  <div className="h-3 w-36 animate-pulse rounded bg-neutral-800" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-neutral-800" />
                  <div className="h-4 w-full animate-pulse rounded bg-neutral-800/60" />
                </div>
              )}

              {filtered.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm font-semibold text-white">
                    No updates match the current filter
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    Clear your search or switch back to All Updates.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('All');
                      setSearch('');
                    }}
                    className="mt-4 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-neutral-200"
                  >
                    Show All Updates
                  </button>
                </div>
              ) : (
                filtered.map((item) => (
                  <article key={item.id} className="p-5 transition-colors hover:bg-neutral-800/40">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-medium text-white tabular-nums">
                          {formatShortDate(item.date)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-white">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-neutral-300">{item.metricTag}</span>
                      </div>
                      {item.sourceUrl ? (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-neutral-300 hover:text-white hover:underline"
                        >
                          <span>{item.sourceName}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span>{item.sourceName}</span>
                      )}
                    </div>

                    <h3 className="font-display mt-2 text-base font-semibold text-white">
                      {item.headline}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-neutral-300">{item.detail}</p>
                  </article>
                ))
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5">
              <h3 className="font-display text-base font-semibold text-white">
                Live Verification Protocol
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                Station Log pulls exact live YouTube view counts across every official OutStation
                MV, audio, and channel upload, alongside Spotify Top 10 order, stats.fm artist
                followers/popularity, Apple Music India charts, Discord Passengers activity, and
                Google News press—linking directly to StreamClout and Soundcharts for exact
                Spotify track totals.
              </p>
              <div className="mt-4 border-t border-neutral-800 pt-3 font-mono text-xs text-neutral-300 tabular-nums">
                Last Synced IST Date:{' '}
                <strong className="text-white">{lastAutoSyncDateIST}</strong>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5">
              <h3 className="font-display text-base font-semibold text-white">
                Verified Sources & Trackers
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                Direct official channels and stream-counter links backing Station Log.
              </p>

              <ul className="mt-4 divide-y divide-neutral-800 text-xs">
                {groundedSources.map((src) => (
                  <li key={src.uri} className="py-2.5 first:pt-0 last:pb-0">
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-2 text-neutral-300 hover:text-white"
                    >
                      <span className="line-clamp-2 font-medium group-hover:underline">
                        {src.title}
                      </span>
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500 group-hover:text-white" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
