/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AudienceGeography } from './components/AudienceGeography';
import { AwardsMilestones } from './components/AwardsMilestones';
import { BandRoster } from './components/BandRoster';
import { CatalogTable } from './components/CatalogTable';
import { ChartPlacements } from './components/ChartPlacements';
import { DailyUpdatesFeed } from './components/DailyUpdatesFeed';
import { HeroSpotlight } from './components/HeroSpotlight';
import { LatestContentAndPress } from './components/LatestContentAndPress';
import { LiveCatalogBreakdown } from './components/LiveCatalogBreakdown';
import { LogEntryModal } from './components/LogEntryModal';
import { TopBar } from './components/TopBar';
import type { OutStationDashboardData } from './types/outstation';
import { formatExactNumber } from './utils/formatters';
import { safeFetchJson } from './utils/safeFetchJson';

export default function App() {
  const [data, setData] = useState<OutStationDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logModalType, setLogModalType] = useState<'update' | 'award'>('update');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await safeFetchJson<OutStationDashboardData & { error?: string }>(
        '/api/outstation/summary',
      );
      if (!res.ok || !res.data) {
        throw new Error(
          res.data?.error || res.rawError || `Failed to load Station Log (${res.status})`,
        );
      }
      setData(res.data);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to reach Station Log API.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  const handleRefreshLive = useCallback(async () => {
    setIsRefreshing(true);
    setSyncError(null);
    setSyncMessage(null);
    try {
      const res = await safeFetchJson<{
        data?: OutStationDashboardData;
        syncedCount?: number;
        sourcesCount?: number;
        liveYoutubeTrackedTotal?: number;
        error?: string;
      }>('/api/outstation/refresh', {
        method: 'POST',
      });

      if (!res.ok || !res.data?.data) {
        throw new Error(res.data?.error || res.rawError || 'Live verification returned an error.');
      }

      setData(res.data.data);
      const srcCount = res.data.sourcesCount ?? 0;
      const ytTotal = res.data.liveYoutubeTrackedTotal ?? res.data.data.kpis.liveYoutubeTrackedTotal;
      setSyncMessage(
        `Live sync complete (${res.data.data.lastAutoSyncDateIST} IST): ${formatExactNumber(ytTotal)} live YouTube views across OutStation’s catalog and ${srcCount} live sources checked.`,
      );
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Could not complete live verification.',
      );
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const handleOpenLogModal = useCallback((defaultType: 'update' | 'award') => {
    setLogModalType(defaultType);
    setLogModalOpen(true);
  }, []);

  const handleSubmitEntry = useCallback(
    async (payload: {
      entryType: 'update' | 'award';
      headline: string;
      detail: string;
      category: string;
      metricTag: string;
      sourceName: string;
      sourceUrl: string;
      organization: string;
      projectOrWork: string;
      status: string;
      updatedMonthlyListeners?: number;
    }) => {
      const res = await safeFetchJson<{
        data?: OutStationDashboardData;
        error?: string;
      }>('/api/outstation/log-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok || !res.data?.data) {
        throw new Error(res.data?.error || res.rawError || 'Failed to save entry.');
      }
      setData(res.data.data);
    },
    [],
  );

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col">
      <TopBar onRefreshLive={handleRefreshLive} isRefreshing={isRefreshing} />

      <main className="flex-1">
        {loading && !data ? (
          <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-12 sm:px-6 lg:px-8">
            <div className="h-64 animate-pulse rounded-xl border border-neutral-800 bg-neutral-900" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-xl border border-neutral-800 bg-neutral-900"
                />
              ))}
            </div>
          </div>
        ) : loadError && !data ? (
          <div className="mx-auto max-w-[600px] px-4 py-20 text-center">
            <h1 className="font-display text-xl font-bold text-white">
              Unable to load Station Log
            </h1>
            <p className="mt-2 text-sm text-neutral-400">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchSummary()}
              className="mt-5 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-neutral-200"
            >
              Retry Connection
            </button>
          </div>
        ) : data ? (
          <>
            <HeroSpotlight data={data} onOpenLogModal={handleOpenLogModal} />

            <CatalogTable tracks={data.tracks} onDashboardUpdated={setData} />

            <div className="mx-auto max-w-[1200px] px-4 pb-10 sm:px-6 lg:px-8">
              <LiveCatalogBreakdown
                tracks={data.tracks}
                spotifyTop10Order={data.spotifyTop10Order}
                spotifyFollowers={data.kpis.spotifyFollowers}
                spotifyPopularityScore={data.kpis.spotifyPopularityScore}
              />
            </div>

            <ChartPlacements
              placements={data.chartPlacements}
              trackTitles={data.tracks.map((t) => t.title)}
            />

            <AudienceGeography regions={data.audienceRegions} />

            <LatestContentAndPress
              videos={data.latestVideos}
              articles={data.pressArticles}
              socialUpdates={data.socialUpdates}
              discordStatus={data.discordStatus}
              officialLinks={data.officialLinks}
            />

            <AwardsMilestones
              awards={data.awards}
              onOpenLogModal={() => handleOpenLogModal('award')}
            />

            <DailyUpdatesFeed
              updates={data.updates}
              groundedSources={data.groundedSources}
              lastAutoSyncDateIST={data.lastAutoSyncDateIST}
              isRefreshing={isRefreshing}
              syncMessage={syncMessage}
              syncError={syncError}
              onRefreshLive={handleRefreshLive}
              onOpenLogModal={() => handleOpenLogModal('update')}
            />

            <BandRoster members={data.members} />
          </>
        ) : null}
      </main>

      <footer className="border-t border-neutral-800 bg-neutral-950">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-6 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            Station Log · OutStation Live YouTube, Spotify, Apple Music, Billboard &amp; Social
            Tracker (Visva Records / Republic Records)
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#streams-views" className="hover:text-white">
              Songs &amp; Links
            </a>
            <a href="#charts" className="hover:text-white">
              Charts
            </a>
            <a href="#geography" className="hover:text-white">
              Cities &amp; Countries
            </a>
            <a href="#latest-feed" className="hover:text-white">
              Socials &amp; Press
            </a>
            <a href="#awards-press" className="hover:text-white">
              Awards
            </a>
            <a href="#daily-updates" className="hover:text-white">
              Updates
            </a>
          </div>
        </div>
      </footer>

      <LogEntryModal
        isOpen={logModalOpen}
        defaultType={logModalType}
        onClose={() => setLogModalOpen(false)}
        onSubmit={handleSubmitEntry}
      />
    </div>
  );
}
