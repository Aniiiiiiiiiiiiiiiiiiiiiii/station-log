import { useMemo, useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import type { TrackMetric } from '../types/outstation';
import { formatCompactNumber, formatExactNumber } from '../utils/formatters';

interface LiveCatalogBreakdownProps {
  tracks: TrackMetric[];
  spotifyTop10Order: string[];
  spotifyFollowers: number;
  spotifyPopularityScore: number;
}

type YoutubeScope = 'all' | 'mv';

export function LiveCatalogBreakdown({
  tracks,
  spotifyTop10Order,
  spotifyFollowers,
  spotifyPopularityScore,
}: LiveCatalogBreakdownProps) {
  const [ytScope, setYtScope] = useState<YoutubeScope>('all');

  const ytRanked = useMemo(() => {
    return tracks
      .map((t) => {
        const mvViews = t.youtubeVideos
          .filter((v) => v.kind === 'MV')
          .reduce((sum, v) => sum + (v.views ?? 0), 0);
        const totalViews = t.youtubeViews ?? 0;
        const primaryMvUrl =
          t.youtubeVideos.find((v) => v.kind === 'MV')?.url ?? t.youtubeUrl;
        return {
          id: t.id,
          title: t.title,
          views: ytScope === 'mv' ? mvViews : totalViews,
          url: ytScope === 'mv' ? primaryMvUrl : t.youtubeUrl,
          hasMv: mvViews > 0,
        };
      })
      .filter((item) => item.views > 0)
      .sort((a, b) => b.views - a.views);
  }, [tracks, ytScope]);

  const maxYtViews = Math.max(1, ytRanked[0]?.views ?? 1);

  const trackByTitle = useMemo(() => {
    const map = new Map<string, TrackMetric>();
    for (const t of tracks) {
      map.set(t.title.toLowerCase(), t);
    }
    return map;
  }, [tracks]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Live YouTube Views Leaderboard */}
      <div className="lg:col-span-7 rounded-xl border border-neutral-800 bg-neutral-900 p-5 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-neutral-800 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Live YouTube Views Across Songs
            </h2>
            <p className="mt-0.5 text-xs text-neutral-400">
              Real-time view totals across OutStation’s official Music Videos, Audio tracks &amp;
              Lyric videos.
            </p>
          </div>

          <div
            role="group"
            aria-label="YouTube view scope"
            className="inline-flex items-center rounded-lg border border-neutral-800 bg-neutral-950 p-1 w-fit shrink-0"
          >
            <button
              type="button"
              onClick={() => setYtScope('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                ytScope === 'all' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              All Official (MV + Audio)
            </button>
            <button
              type="button"
              onClick={() => setYtScope('mv')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                ytScope === 'mv' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Music Videos Only
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {ytRanked.map((item, idx) => {
            const pct = Math.max(4, Math.round((item.views / maxYtViews) * 100));
            return (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block rounded-lg border border-neutral-800/70 bg-neutral-950/60 px-3.5 py-2.5 transition-colors hover:border-neutral-600"
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-[11px] text-neutral-500 tabular-nums w-5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <Play className="h-3 w-3 shrink-0 text-neutral-400 group-hover:text-white" />
                    <span className="truncate font-semibold text-white group-hover:underline">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-xs font-semibold text-white tabular-nums">
                    <span>{formatExactNumber(item.views)}</span>
                    <span className="text-[11px] font-normal text-neutral-400">
                      ({formatCompactNumber(item.views)})
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Right: Live Spotify Top 10 Popular & Quick Counter Hub */}
      <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-3 border-b border-neutral-800 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Spotify Live Top 10 Order
              </h2>
              <p className="mt-0.5 text-xs text-neutral-400">
                Live artist Top 10 ranking &amp; 0–100 popularity score ({formatExactNumber(spotifyFollowers)}{' '}
                followers · {spotifyPopularityScore}/100 artist score).
              </p>
            </div>
          </div>

          <ol className="mt-4 divide-y divide-neutral-800 text-xs">
            {spotifyTop10Order.slice(0, 10).map((title, idx) => {
              const normalized = title.toLowerCase().replace(/\s*-\s*acoustic/i, ' (acoustic)');
              const matched = trackByTitle.get(normalized) ?? trackByTitle.get(title.toLowerCase());
              const popScore = matched?.spotifyPopularityScore;

              return (
                <li
                  key={`${idx}-${title}`}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-[11px] font-semibold text-neutral-400 tabular-nums w-5">
                      #{idx + 1}
                    </span>
                    <span className="truncate font-semibold text-white">{title}</span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {popScore ? (
                      <span className="font-mono text-[11px] text-neutral-300 tabular-nums">
                        {popScore}/100
                      </span>
                    ) : null}
                    {matched?.streamcloutUrl && (
                      <a
                        href={matched.streamcloutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-300 hover:text-white hover:underline"
                      >
                        <span>Counter</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-neutral-800 pt-4 text-xs">
          <a
            href="https://open.spotify.com/artist/1mPbly9dEPJVrAGPkkgAgH"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 font-semibold text-black hover:bg-neutral-200"
          >
            <span>Open Spotify</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://streamclout.io/artist/outstation/1mPbly9dEPJVrAGPkkgAgH"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 font-semibold text-white hover:border-white"
          >
            <span>Open StreamClout</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
