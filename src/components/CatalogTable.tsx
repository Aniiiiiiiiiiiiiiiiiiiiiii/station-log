import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Disc3,
  ExternalLink,
  Globe,
  Play,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react';
import type {
  OutStationDashboardData,
  TargetCheckResult,
  TrackMetric,
} from '../types/outstation';
import { formatExactNumber, formatShortDate } from '../utils/formatters';
import { safeFetchJson } from '../utils/safeFetchJson';

interface CatalogTableProps {
  tracks: TrackMetric[];
  onDashboardUpdated: (data: OutStationDashboardData) => void;
}

type ReleaseFilter = 'All' | 'Single' | 'Mixtape Track' | 'Acoustic / Alt';
type SortField = 'youtubeViews' | 'spotifyPopularRank' | 'releaseDate';

export function CatalogTable({ tracks, onDashboardUpdated }: CatalogTableProps) {
  const [filter, setFilter] = useState<ReleaseFilter>('All');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('youtubeViews');
  const [selectedId, setSelectedId] = useState<string>(tracks[0]?.id ?? '');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [checkingSong, setCheckingSong] = useState(false);
  const [songCheckResult, setSongCheckResult] = useState<TargetCheckResult | null>(null);
  const [songCheckError, setSongCheckError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tracks
      .filter((t) => (filter === 'All' ? true : t.releaseType === filter))
      .filter((t) =>
        q ? t.title.toLowerCase().includes(q) || t.project.toLowerCase().includes(q) : true,
      )
      .sort((a, b) => {
        if (sortBy === 'releaseDate') {
          return b.releaseDate.localeCompare(a.releaseDate);
        }
        if (sortBy === 'spotifyPopularRank') {
          return (a.spotifyPopularRank ?? 99) - (b.spotifyPopularRank ?? 99);
        }
        return (b.youtubeViews ?? -1) - (a.youtubeViews ?? -1);
      });
  }, [tracks, filter, query, sortBy]);

  const activeTrack = useMemo(
    () => filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  async function handleCheckSongLive(songTitle: string) {
    setCheckingSong(true);
    setSongCheckError(null);
    setSongCheckResult(null);
    try {
      const res = await safeFetchJson<
        TargetCheckResult & { updatedDashboard?: OutStationDashboardData; error?: string }
      >('/api/outstation/check-target', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetTitle: songTitle }),
      });
      if (!res.ok || !res.data) {
        throw new Error(res.data?.error || res.rawError || 'Could not inspect song charts.');
      }
      if (res.data.updatedDashboard) {
        onDashboardUpdated(res.data.updatedDashboard);
      }
      setSongCheckResult(res.data);
    } catch (err) {
      setSongCheckError(err instanceof Error ? err.message : 'Live lookup failed.');
    } finally {
      setCheckingSong(false);
    }
  }

  return (
    <section id="streams-views" className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-neutral-400">
            Live YouTube View Counts & Direct Tracker Links · Click Any Song to Inspect Videos
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
            Songs, Live YouTube Views & Stream Counter Links
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search song or project..."
              aria-label="Search OutStation tracks"
              className="h-9 w-52 rounded-lg border border-neutral-800 bg-neutral-900 pl-9 pr-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-neutral-400">
            <ArrowUpDown className="h-3.5 w-3.5 text-neutral-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              aria-label="Sort catalog tracks"
              className="h-9 rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-xs font-medium text-white focus:border-white focus:outline-none"
            >
              <option value="youtubeViews">Sort: Live YouTube Views</option>
              <option value="spotifyPopularRank">Sort: Spotify Top 10 Rank</option>
              <option value="releaseDate">Sort: Release Date</option>
            </select>
          </label>
        </div>
      </div>

      {/* Release Filter Tabs + Quick External Tracker Links */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-neutral-900 p-1 w-fit border border-neutral-800">
          {(['All', 'Single', 'Mixtape Track', 'Acoustic / Alt'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === tab ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {tab === 'All' ? 'All Songs' : tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://streamclout.io/artist/outstation/1mPbly9dEPJVrAGPkkgAgH"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white"
          >
            <span>StreamClout Artist</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://app.soundcharts.com/app/song/9564f08c-41df-45fd-b5ab-0dc73724ead8/trends"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white"
          >
            <span>Soundcharts (Dilhaara)</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://www.mystreamcount.com/artist/1mPbly9dEPJVrAGPkkgAgH"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white"
          >
            <span>MyStreamCount</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://open.spotify.com/artist/1mPbly9dEPJVrAGPkkgAgH"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white"
          >
            <span>Spotify Artist</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Data Grid */}
      <div className="mt-4 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <Disc3 className="h-8 w-8 text-neutral-600" />
            <p className="mt-3 text-sm font-semibold text-white">
              No matching OutStation songs found
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              Adjust your search term or release category filter to inspect the full catalog.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('All');
                setQuery('');
              }}
              className="mt-4 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-800 bg-neutral-950 text-xs font-semibold text-neutral-400">
                  <th className="py-3 pl-5 pr-4">Song & Release</th>
                  <th className="px-4 py-3 text-right">Live YouTube Views</th>
                  <th className="px-4 py-3 text-left">Spotify Standing</th>
                  <th className="py-3 pl-4 pr-5">Stream Counter & Listening Links</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800 text-sm">
                {filtered.map((track) => {
                  const isSelected = activeTrack?.id === track.id;
                  const showImg = track.coverImage && !failedImages[track.id];

                  return (
                    <tr
                      key={track.id}
                      onClick={() => {
                        setSelectedId(track.id);
                        setSongCheckResult(null);
                        setSongCheckError(null);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-neutral-800/80' : 'hover:bg-neutral-800/40'
                      }`}
                    >
                      <td className="py-3.5 pl-5 pr-4">
                        <div className="flex items-center gap-3.5">
                          {showImg ? (
                            <img
                              src={track.coverImage}
                              alt={`${track.title} official artwork`}
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [track.id]: true }))
                              }
                              className="h-10 w-10 shrink-0 rounded-md border border-neutral-700 object-cover grayscale contrast-110"
                            />
                          ) : (
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-neutral-700 bg-black text-xs font-bold text-white"
                              aria-hidden="true"
                            >
                              {track.title.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {track.title}
                              {track.spotifyPopularRank ? (
                                <span className="ml-2 font-mono text-[11px] font-normal text-neutral-400">
                                  #{track.spotifyPopularRank} Spotify
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-neutral-400">
                              {track.releaseType} · {formatShortDate(track.releaseDate)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {track.youtubeViews !== null ? (
                          <div>
                            <span className="text-sm font-semibold text-white">
                              {formatExactNumber(track.youtubeViews)}
                            </span>
                            <p className="text-[11px] font-normal text-neutral-400">
                              {track.youtubeViewsLabel}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-neutral-500">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-medium text-white">
                          {track.spotifyPopularRank
                            ? `#${track.spotifyPopularRank} Popular`
                            : track.spotifyPeak}
                          {track.spotifyPopularityScore ? (
                            <span className="ml-2 font-mono text-[11px] text-neutral-300">
                              ({track.spotifyPopularityScore}/100)
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[11px] text-neutral-400">
                          {track.spotifyTotalLabel}
                        </p>
                      </td>

                      <td
                        className="py-3.5 pl-4 pr-5 text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={track.streamcloutUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-950 px-2 py-1 font-medium text-white hover:border-white"
                          >
                            <span>StreamClout</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                          {track.soundchartsUrl && (
                            <a
                              href={track.soundchartsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-neutral-700 bg-neutral-950 px-2 py-1 font-medium text-white hover:border-white"
                            >
                              <span>Soundcharts</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                          {track.mystreamcountUrl && (
                            <a
                              href={track.mystreamcountUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-950 px-2 py-1 font-medium text-neutral-300 hover:border-white hover:text-white"
                            >
                              <span>MyStreamCount</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                          <a
                            href={track.spotifyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-950 px-2 py-1 font-medium text-neutral-300 hover:border-white hover:text-white"
                          >
                            <span>Spotify</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                          <a
                            href={track.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-neutral-800 bg-neutral-950 px-2 py-1 font-medium text-neutral-300 hover:border-white hover:text-white"
                          >
                            <span>YouTube</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Dedicated Individual Song Inspector */}
        {activeTrack && (
          <div className="border-t border-neutral-800 bg-neutral-950 p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                  <TrendingUp className="h-3.5 w-3.5 text-white" />
                  <span className="font-semibold text-white">Song Inspector</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTrack.project}</span>
                  {activeTrack.spotifyPopularRank && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-white">
                        Spotify #{activeTrack.spotifyPopularRank} Popular
                      </span>
                    </>
                  )}
                  {activeTrack.spotifyPopularityScore && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-neutral-200">
                        Popularity {activeTrack.spotifyPopularityScore}/100
                      </span>
                    </>
                  )}
                </div>

                <h3 className="font-display mt-1.5 text-lg font-bold text-white">
                  {activeTrack.title}
                </h3>

                <p className="mt-1 text-xs text-neutral-300">
                  Standing: <strong className="text-white">{activeTrack.spotifyPeak}</strong> ·
                  Live YouTube Total:{' '}
                  <strong className="font-mono text-white tabular-nums">
                    {activeTrack.youtubeViews !== null
                      ? `${formatExactNumber(activeTrack.youtubeViews)} views`
                      : 'Official Audio'}
                  </strong>
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-neutral-300">
                  <Globe className="h-3.5 w-3.5 text-white shrink-0" />
                  <span className="font-medium text-white">Key Markets:</span>
                  <span>{activeTrack.topMarkets.join(' · ')}</span>
                </div>

                {/* Direct Verification & Streaming Links */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={activeTrack.streamcloutUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:border-white"
                  >
                    <span>Open on StreamClout</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {activeTrack.soundchartsUrl && (
                    <a
                      href={activeTrack.soundchartsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:border-white"
                    >
                      <span>Open on Soundcharts</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {activeTrack.mystreamcountUrl && (
                    <a
                      href={activeTrack.mystreamcountUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white"
                    >
                      <span>MyStreamCount</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <a
                    href={activeTrack.spotifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white"
                  >
                    <span>Play on Spotify</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {activeTrack.appleMusicUrl && (
                    <a
                      href={activeTrack.appleMusicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:border-white hover:text-white"
                    >
                      <span>Apple Music</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-start gap-2 lg:items-end">
                <button
                  type="button"
                  onClick={() => void handleCheckSongLive(activeTrack.title)}
                  disabled={checkingSong}
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-neutral-200 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checkingSong ? 'animate-spin' : ''}`} />
                  <span>
                    {checkingSong
                      ? `Checking ${activeTrack.title}...`
                      : `Refresh Live YouTube & Charts for ${activeTrack.title}`}
                  </span>
                </button>
                <span className="text-[11px] text-neutral-500">
                  Pulls live YouTube view count(s), Spotify Top 10, &amp; Apple Music India
                </span>
              </div>
            </div>

            {/* Live YouTube Breakdown Across Official MV / Audio / Lyric / Live */}
            {activeTrack.youtubeVideos.length > 0 && (
              <div className="mt-5 border-t border-neutral-800 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">
                    Live YouTube Views Breakdown ({activeTrack.title})
                  </span>
                  <span className="font-mono text-neutral-300 tabular-nums">
                    Combined Total:{' '}
                    <strong className="text-white">
                      {activeTrack.youtubeViews !== null
                        ? `${formatExactNumber(activeTrack.youtubeViews)} views`
                        : '—'}
                    </strong>
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {activeTrack.youtubeVideos.map((vid) => (
                    <a
                      key={vid.videoId}
                      href={vid.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center justify-between gap-3 rounded-lg border border-neutral-800 bg-neutral-900 px-3.5 py-3 transition-colors hover:border-white"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-400">
                          <Play className="h-3 w-3 text-white shrink-0" />
                          <span>{vid.kind}</span>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-white group-hover:underline">
                          {vid.label}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-sm font-semibold text-white tabular-nums">
                          {vid.views !== null ? formatExactNumber(vid.views) : 'Watch'}
                        </p>
                        <p className="text-[10px] text-neutral-400">live views</p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Live Song Check Output */}
            {songCheckError && (
              <div className="mt-4 rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-xs text-white">
                {songCheckError}
              </div>
            )}

            {songCheckResult && (
              <div className="mt-4 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
                <p className="text-xs font-semibold text-white">
                  Live Check: {songCheckResult.targetTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                  {songCheckResult.summary}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 border-t border-neutral-800 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <p className="font-semibold text-white">YouTube Live</p>
                    <p className="mt-0.5 text-neutral-300">{songCheckResult.youtubeFinding}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">Spotify</p>
                    <p className="mt-0.5 text-neutral-300">{songCheckResult.spotifyFinding}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">Apple Music</p>
                    <p className="mt-0.5 text-neutral-300">
                      {songCheckResult.appleMusicFinding}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">Billboard</p>
                    <p className="mt-0.5 text-neutral-300">
                      {songCheckResult.billboardFinding}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">Markets</p>
                    <p className="mt-0.5 text-neutral-300">
                      {songCheckResult.geographyFinding}
                    </p>
                  </div>
                </div>
                {songCheckResult.sources.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-neutral-800 pt-2.5 text-[11px] text-neutral-400">
                    <span className="font-medium text-white">Sources &amp; Trackers:</span>
                    {songCheckResult.sources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-white hover:underline"
                      >
                        <span className="max-w-[180px] truncate">{src.title}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
