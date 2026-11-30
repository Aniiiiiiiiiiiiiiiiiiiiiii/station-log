import { useState } from 'react';
import { ArrowDownRight, Music2, Plus } from 'lucide-react';
import type { OutStationDashboardData } from '../types/outstation';
import {
  formatCompactNumber,
  formatExactNumber,
  formatTimestamp,
} from '../utils/formatters';

interface HeroSpotlightProps {
  data: OutStationDashboardData;
  onOpenLogModal: (defaultType: 'update' | 'award') => void;
}

const REAL_BAND_IMAGE_SRC = '/src/assets/images/outstation_real.webp';

export function HeroSpotlight({ data, onOpenLogModal }: HeroSpotlightProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dilhaaraTrack = data.tracks.find((t) => t.id === 'dilhaara');
  const dilhaaraMvViews = dilhaaraTrack?.youtubeVideos.find(
    (v) => v.videoId === '2w3zFFzKyjU',
  )?.views;
  const topSpotifySong = data.spotifyTop10Order[0] || 'Kho Sa Gaya Hoon';

  return (
    <section id="overview" className="border-b border-neutral-800 bg-neutral-950">
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* 2-Column Hero Split */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-neutral-400">
                <span>OutStation · Indian Pop Boy Band</span>
                <span aria-hidden="true">·</span>
                <span>{data.labelLine}</span>
                <span aria-hidden="true">·</span>
                <span>Synced IST: {data.lastAutoSyncDateIST}</span>
              </div>

              <h1
                className="font-display mt-3 max-w-2xl text-white font-bold tracking-tight leading-[1.05]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.25rem)',
                  textWrap: 'balance',
                }}
              >
                OutStation
              </h1>

              <p className="mt-3 max-w-[65ch] text-sm sm:text-base leading-relaxed text-neutral-300">
                {data.tagline} Debuting November 18, 2025 with{' '}
                <strong className="font-semibold text-white">Tum Se</strong> (#1 Spotify Viral
                India) and selected for the{' '}
                <strong className="font-semibold text-white">
                  YouTube Music Foundry Class of 2026
                </strong>
                , their 12-track mixtape{' '}
                <em className="italic text-neutral-200">You Are Now Heading: OutStation</em>{' '}
                dropped November 19, 2026.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                <span>{data.mentor}</span>
                <span aria-hidden="true">·</span>
                <span>{data.autoSyncCadence}</span>
                <span aria-hidden="true">·</span>
                <span>Last Checked {formatTimestamp(data.lastUpdatedIso)}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#streams-views"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-neutral-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Live YouTube Views & Song Links</span>
                <ArrowDownRight className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => onOpenLogModal('update')}
                className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Plus className="h-4 w-4 text-white" />
                <span>Log Update / Milestone</span>
              </button>
            </div>
          </div>

          {/* Right Visual Showcase — Real OutStation Promo Photograph */}
          <div className="lg:col-span-5">
            <div className="relative h-80 w-full overflow-hidden rounded-xl border border-neutral-800 bg-black sm:h-96 lg:h-[340px]">
              {!imgFailed ? (
                <img
                  src={REAL_BAND_IMAGE_SRC}
                  alt="OutStation — Mashaal Shaikh, Bhuvan Shetty, Kurien Sebastian, Hemang Singh, and Shayan Pattem"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-top grayscale contrast-110"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-black p-6 text-center text-white">
                  <Music2 className="h-10 w-10 text-neutral-400" />
                  <p className="font-display mt-3 text-xl font-semibold">OutStation</p>
                  <p className="mt-1 text-xs text-neutral-400">
                    Goa · Udupi · Delhi · Prayagraj · Hyderabad
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <p className="text-[11px] font-medium text-neutral-300">
                  Official Press Portrait · Represent / Visva Records
                </p>
                <p className="mt-0.5 text-xs sm:text-sm font-semibold leading-snug text-white">
                  Mashaal Shaikh · Bhuvan Shetty · Kurien Sebastian · Hemang Singh · Shayan Pattem
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="mt-7 grid grid-cols-1 divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          <div className="p-4 sm:border-b sm:border-neutral-800 lg:border-b-0">
            <p className="text-xs font-medium text-neutral-400">Live YouTube Catalog Views</p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                {formatExactNumber(data.kpis.liveYoutubeTrackedTotal)}
              </span>
              <span className="font-mono text-xs font-medium text-neutral-300 tabular-nums">
                {formatCompactNumber(data.kpis.youtubeSubscribers)} subs
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              {data.kpis.youtubeTotalVideoCount} channel videos · Dilhaara MV{' '}
              {dilhaaraMvViews ? formatCompactNumber(dilhaaraMvViews) : '1.09M'}
            </p>
          </div>

          <div className="p-4 sm:border-b sm:border-l sm:border-neutral-800 lg:border-b-0 lg:border-l-0">
            <p className="text-xs font-medium text-neutral-400">Spotify Followers & Popularity</p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                {formatExactNumber(data.kpis.spotifyFollowers)}
              </span>
              <span className="font-mono text-xs font-medium text-neutral-300 tabular-nums">
                {data.kpis.spotifyPopularityScore}/100 score
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              {formatCompactNumber(data.kpis.monthlyListeners)}+ monthly listeners ·{' '}
              {data.kpis.viralPeak}
            </p>
          </div>

          <div className="p-4">
            <p className="text-xs font-medium text-neutral-400">Spotify Live #1 Popular</p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="font-display truncate text-xl font-bold text-white">
                {topSpotifySong}
              </span>
              <span className="font-mono text-xs font-medium text-neutral-300 shrink-0 tabular-nums">
                {data.tracks.length} tracks
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              Mixtape: You Are Now Heading: OutStation
            </p>
          </div>

          <div className="p-4 sm:border-l sm:border-neutral-800 lg:border-l-0">
            <p className="text-xs font-medium text-neutral-400">Community, Charts & Awards</p>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                {formatExactNumber(data.discordStatus.memberCount)}
              </span>
              <span className="text-xs font-semibold text-white">
                {data.chartPlacements.length} Charts · {data.awards.length} Awards
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-400">
              Discord Station TTT ({data.discordStatus.onlineCount} online now)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
