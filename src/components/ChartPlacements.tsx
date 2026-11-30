import { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, ExternalLink, RefreshCw } from 'lucide-react';
import type { ChartPlacement, TargetCheckResult } from '../types/outstation';
import { formatShortDate } from '../utils/formatters';
import { safeFetchJson } from '../utils/safeFetchJson';

interface ChartPlacementsProps {
  placements: ChartPlacement[];
  trackTitles: string[];
}

type PlatformFilter = 'All' | 'Spotify' | 'Apple Music' | 'Billboard' | 'YouTube' | 'Shazam';
type WorkFilter = 'All' | 'Album / Mixtape' | 'Song';

export function ChartPlacements({ placements, trackTitles }: ChartPlacementsProps) {
  const [platform, setPlatform] = useState<PlatformFilter>('All');
  const [workType, setWorkType] = useState<WorkFilter>('All');
  const [lookupTarget, setLookupTarget] = useState<string>('You Are Now Heading: OutStation');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<TargetCheckResult | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return placements
      .filter((p) => (platform === 'All' ? true : p.platform === platform))
      .filter((p) => (workType === 'All' ? true : p.workType === workType));
  }, [placements, platform, workType]);

  async function handleLiveChartLookup() {
    setChecking(true);
    setCheckError(null);
    setCheckResult(null);
    try {
      const res = await safeFetchJson<TargetCheckResult & { error?: string }>(
        '/api/outstation/check-target',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetTitle: lookupTarget }),
        },
      );
      if (!res.ok || !res.data) {
        throw new Error(res.data?.error || res.rawError || 'Could not check live charts.');
      }
      setCheckResult(res.data);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Live chart lookup failed.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <section id="charts" className="border-t border-neutral-800 bg-neutral-950">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400">
              Spotify · Apple Music · Billboard · YouTube · Shazam
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
              Song & Album Chart Placements
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={lookupTarget}
              onChange={(e) => setLookupTarget(e.target.value)}
              aria-label="Select album or song for live chart lookup"
              className="h-9 rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-xs font-medium text-white focus:border-white focus:outline-none"
            >
              <option value="You Are Now Heading: OutStation">
                Album: You Are Now Heading: OutStation
              </option>
              <option value="Homecoming EP">EP: Homecoming</option>
              {trackTitles.map((title) => (
                <option key={title} value={title}>
                  Song: {title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleLiveChartLookup()}
              disabled={checking}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking Charts...' : 'Check Live Chart Rank'}</span>
            </button>
          </div>
        </div>

        {/* Live Lookup Result */}
        {checkError && (
          <div className="mt-4 rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-xs text-white">
            {checkError}
          </div>
        )}

        {checkResult && (
          <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-sm font-bold text-white">
                Live Chart Check: {checkResult.targetTitle}
              </p>
              <span className="font-mono text-[11px] text-neutral-400">
                Apple Music · YouTube RSS · Press
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
              {checkResult.summary}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 border-t border-neutral-800 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="font-semibold text-white">Spotify Charts</p>
                <p className="mt-0.5 text-neutral-300">{checkResult.spotifyFinding}</p>
              </div>
              <div>
                <p className="font-semibold text-white">Apple Music Charts</p>
                <p className="mt-0.5 text-neutral-300">{checkResult.appleMusicFinding}</p>
              </div>
              <div>
                <p className="font-semibold text-white">Billboard / IMI</p>
                <p className="mt-0.5 text-neutral-300">{checkResult.billboardFinding}</p>
              </div>
              <div>
                <p className="font-semibold text-white">YouTube Live</p>
                <p className="mt-0.5 text-neutral-300">{checkResult.youtubeFinding}</p>
              </div>
            </div>
            {checkResult.sources.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-neutral-800 pt-2.5 text-[11px] text-neutral-400">
                <span className="font-medium text-white">Sources:</span>
                {checkResult.sources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-white hover:underline"
                  >
                    <span className="max-w-[200px] truncate">{src.title}</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filter Bars */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-900 p-1">
            {(['All', 'Spotify', 'Apple Music', 'Billboard', 'YouTube', 'Shazam'] as const).map(
              (p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    platform === p ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {p === 'All' ? 'All Platforms' : p}
                </button>
              ),
            )}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-900 p-1">
            {(['All', 'Album / Mixtape', 'Song'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWorkType(w)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  workType === w ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {w === 'All' ? 'Songs & Albums' : w}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Table */}
        <div className="mt-4 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-neutral-800 bg-neutral-950 text-xs font-semibold text-neutral-400">
                  <th className="py-3 pl-5 pr-4">Platform & Chart</th>
                  <th className="px-4 py-3">Song or Album</th>
                  <th className="px-4 py-3">Placement / Standing</th>
                  <th className="px-4 py-3">Region</th>
                  <th className="px-4 py-3">Checked</th>
                  <th className="py-3 pl-4 pr-5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-800/50">
                    <td className="py-3.5 pl-5 pr-4">
                      <p className="font-semibold text-white">{item.platform}</p>
                      <p className="text-xs text-neutral-400">{item.chartName}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-white">{item.workTitle}</p>
                      <p className="text-xs text-neutral-400">{item.workType}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                        {item.status === 'Charted / Peaked' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-white" />
                        ) : item.status === 'Active Editorial / Catalog' ? (
                          <BarChart3 className="h-3.5 w-3.5 shrink-0 text-white" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                        )}
                        <span>{item.placement}</span>
                      </div>
                      <p className="mt-1 max-w-xs text-xs text-neutral-400">{item.notes}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-neutral-300">{item.region}</td>
                    <td className="px-4 py-3.5 font-mono text-xs text-neutral-400 tabular-nums">
                      {formatShortDate(item.dateChecked)}
                    </td>
                    <td className="py-3.5 pl-4 pr-5 text-xs">
                      {item.sourceUrl ? (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-neutral-300 hover:text-white hover:underline"
                        >
                          <span>{item.sourceLabel}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-neutral-400">{item.sourceLabel}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
