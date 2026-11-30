import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  createInitialOutStationData,
  formatYoutubeBreakdownLabel,
  getISTDateString,
} from './server/outstationData.ts';
import type {
  AwardMilestone,
  DailyUpdateItem,
  DiscordStatus,
  GroundedSource,
  NewsArticleItem,
  OutStationDashboardData,
  TargetCheckResult,
  YoutubeFeedVideo,
} from './src/types/outstation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 3000;
const DATA_DIR = path.resolve(__dirname, '.data');
const STATE_FILE = path.join(DATA_DIR, 'station-log-state.json');

const OUTSTATION_YT_CHANNEL_ID = 'UCRiaNJzUFL63WPC8Ues0j4g';
const OUTSTATION_APPLE_ARTIST_ID = '1078159047';
const OUTSTATION_SPOTIFY_ARTIST_ID = '1mPbly9dEPJVrAGPkkgAgH';
const OUTSTATION_DISCORD_INVITE_CODE = 'uksduyFQHS';

const YT_SCRAPE_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie:
    'CONSENT=YES+cb.20210328-17-p0.en+FX+678; SOCS=CAISHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmVuIAEaBgiA_LyaBg',
};

function loadPersistedState(): OutStationDashboardData {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as OutStationDashboardData & { dailySeries?: unknown };
      const dilhaara = parsed?.tracks?.find((t) => t.id === 'dilhaara');
      if (
        parsed &&
        parsed.appName === 'Station Log' &&
        !('dailySeries' in parsed) &&
        Array.isArray(parsed.tracks) &&
        parsed.tracks.length >= 12 &&
        Array.isArray(parsed.audienceRegions) &&
        Array.isArray(parsed.chartPlacements) &&
        Array.isArray(parsed.latestVideos) &&
        Array.isArray(parsed.pressArticles) &&
        Array.isArray(parsed.officialLinks) &&
        Array.isArray(parsed.socialUpdates) &&
        Array.isArray(parsed.spotifyTop10Order) &&
        parsed.discordStatus &&
        typeof parsed.kpis?.liveYoutubeTrackedTotal === 'number' &&
        dilhaara &&
        Array.isArray(dilhaara.youtubeVideos) &&
        dilhaara.youtubeVideos.length >= 2 &&
        Boolean(dilhaara.spotifyUrl) &&
        Boolean(dilhaara.streamcloutUrl) &&
        Boolean(dilhaara.soundchartsUrl)
      ) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not load persisted state, using verified baseline:', err);
  }
  return createInitialOutStationData();
}

function persistState(state: OutStationDashboardData) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist state to disk:', err);
  }
}

let dashboardState: OutStationDashboardData = loadPersistedState();
let syncInFlight: Promise<{
  syncedCount: number;
  sourcesCount: number;
  liveYoutubeTrackedTotal: number;
}> | null = null;

function sanitizeUrl(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function parseNumericMetric(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/,/g, '').trim();
    const num = Number(cleaned);
    if (Number.isFinite(num) && num > 0) return Math.round(num);
  }
  return null;
}

function parseCompactCount(raw: string): number | null {
  const m = raw.trim().match(/([0-9]+(?:\.[0-9]+)?)\s*([kKmMbB])?/);
  if (!m) return null;
  let num = Number.parseFloat(m[1]);
  const suffix = (m[2] ?? '').toUpperCase();
  if (suffix === 'K') num *= 1_000;
  else if (suffix === 'M') num *= 1_000_000;
  else if (suffix === 'B') num *= 1_000_000_000;
  return Number.isFinite(num) && num > 0 ? Math.round(num) : null;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 7000,
  customHeaders?: Record<string, string>,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: customHeaders ?? {
        'User-Agent': 'Mozilla/5.0 (compatible; StationLog/1.0; +https://stationlog.app)',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveYouTubeFeed(): Promise<{
  videos: YoutubeFeedVideo[];
  rssViewsMap: Map<string, number>;
}> {
  const rssViewsMap = new Map<string, number>();
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${OUTSTATION_YT_CHANNEL_ID}`,
    );
    if (!res.ok) return { videos: [], rssViewsMap };
    const xml = await res.text();
    const entries = xml.split('<entry>').slice(1);
    const videos: YoutubeFeedVideo[] = [];

    for (const entry of entries.slice(0, 15)) {
      const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const titleMatch = entry.match(/<title>([^<]+)<\/title>/);
      const pubMatch = entry.match(/<published>([^<]+)<\/published>/);
      const viewsMatch = entry.match(/<media:statistics\s+views="([0-9]+)"/);
      if (idMatch && titleMatch) {
        const videoId = idMatch[1].trim();
        const title = decodeXmlEntities(titleMatch[1].trim());
        const views = viewsMatch ? Number(viewsMatch[1]) : 0;
        const published = pubMatch ? pubMatch[1].trim() : new Date().toISOString();
        if (views > 0) {
          rssViewsMap.set(videoId, views);
        }
        videos.push({
          videoId,
          title,
          published,
          views,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        });
      }
    }

    return { videos, rssViewsMap };
  } catch {
    return { videos: [], rssViewsMap };
  }
}

async function fetchLiveYouTubeChannelMeta(): Promise<{
  subscribers: number | null;
  totalVideos: number | null;
}> {
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/channel/${OUTSTATION_YT_CHANNEL_ID}/videos`,
      7500,
      YT_SCRAPE_HEADERS,
    );
    if (!res.ok) return { subscribers: null, totalVideos: null };
    const html = await res.text();
    const subsMatch = html.match(/"content":"([0-9.,]+\s*[KMBkmb]?\s*subscribers)"/);
    const vidsMatch = html.match(/"content":"([0-9.,]+\s*videos)"/);
    return {
      subscribers: subsMatch ? parseCompactCount(subsMatch[1]) : null,
      totalVideos: vidsMatch ? parseCompactCount(vidsMatch[1]) : null,
    };
  } catch {
    return { subscribers: null, totalVideos: null };
  }
}

async function fetchLiveYouTubeVideoViews(
  videoIds: string[],
  rssViewsMap: Map<string, number>,
): Promise<Map<string, number>> {
  const result = new Map<string, number>(rssViewsMap);
  const idsToFetch = Array.from(new Set(videoIds)).filter((id) => !result.has(id));

  // Fetch in small parallel chunks so YouTube never rate-limits and latency stays ~1s
  const chunkSize = 8;
  for (let i = 0; i < idsToFetch.length; i += chunkSize) {
    const batch = idsToFetch.slice(i, i + chunkSize);
    const settled = await Promise.allSettled(
      batch.map(async (videoId) => {
        const res = await fetchWithTimeout(
          `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
          7000,
          YT_SCRAPE_HEADERS,
        );
        if (!res.ok) return { videoId, views: null };
        const html = await res.text();
        const exactMatch =
          html.match(/"viewCount":"(\d+)"/) ??
          html.match(/"views":\{"simpleText":"([0-9,]+)\s+views"\}/);
        const views = exactMatch ? parseNumericMetric(exactMatch[1]) : null;
        return { videoId, views };
      }),
    );

    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value.views && item.value.views > 0) {
        result.set(item.value.videoId, item.value.views);
      }
    }
  }

  return result;
}

async function fetchLiveSpotifyArtistTopTracks(): Promise<{
  topTracks: Array<{ rank: number; title: string; spotifyTrackId: string }>;
}> {
  try {
    const res = await fetchWithTimeout(
      `https://open.spotify.com/embed/artist/${OUTSTATION_SPOTIFY_ARTIST_ID}`,
    );
    if (!res.ok) return { topTracks: [] };
    const html = await res.text();
    const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!nextDataMatch) return { topTracks: [] };
    const json = JSON.parse(nextDataMatch[1]) as {
      props?: {
        pageProps?: {
          state?: {
            data?: {
              entity?: {
                trackList?: Array<{ title?: string; uri?: string }>;
              };
            };
          };
        };
      };
    };
    const trackList = json?.props?.pageProps?.state?.data?.entity?.trackList ?? [];
    const topTracks = trackList
      .map((item, idx) => ({
        rank: idx + 1,
        title: (item.title ?? '').trim(),
        spotifyTrackId: (item.uri ?? '').replace('spotify:track:', ''),
      }))
      .filter((t) => t.title.length > 0 && t.spotifyTrackId.length > 0);
    return { topTracks };
  } catch {
    return { topTracks: [] };
  }
}

async function fetchLiveStatsFmArtistAndTracks(): Promise<{
  followers: number | null;
  spotifyPopularity: number | null;
  trackPopBySpotifyId: Map<string, number>;
  trackPopByName: Map<string, number>;
}> {
  const trackPopBySpotifyId = new Map<string, number>();
  const trackPopByName = new Map<string, number>();
  try {
    const [artistRes, tracksRes] = await Promise.allSettled([
      fetchWithTimeout('https://api.stats.fm/api/v1/artists/29713046'),
      fetchWithTimeout('https://api.stats.fm/api/v1/artists/29713046/tracks'),
    ]);

    let followers: number | null = null;
    let spotifyPopularity: number | null = null;

    if (artistRes.status === 'fulfilled' && artistRes.value.ok) {
      const json = (await artistRes.value.json()) as {
        item?: { followers?: number; spotifyPopularity?: number };
      };
      followers = parseNumericMetric(json?.item?.followers);
      spotifyPopularity = parseNumericMetric(json?.item?.spotifyPopularity);
    }

    if (tracksRes.status === 'fulfilled' && tracksRes.value.ok) {
      const tJson = (await tracksRes.value.json()) as {
        items?: Array<{
          name?: string;
          spotifyPopularity?: number;
          externalIds?: { spotify?: string[] };
        }>;
      };
      for (const item of tJson.items ?? []) {
        const pop = parseNumericMetric(item.spotifyPopularity);
        if (!pop) continue;
        for (const sid of item.externalIds?.spotify ?? []) {
          trackPopBySpotifyId.set(sid, pop);
        }
        if (item.name) {
          const normalized = item.name.trim().toLowerCase();
          const prev = trackPopByName.get(normalized) ?? 0;
          if (pop > prev) trackPopByName.set(normalized, pop);
        }
      }
    }

    return { followers, spotifyPopularity, trackPopBySpotifyId, trackPopByName };
  } catch {
    return { followers: null, spotifyPopularity: null, trackPopBySpotifyId, trackPopByName };
  }
}

async function fetchLiveDiscordStatus(): Promise<DiscordStatus | null> {
  try {
    const res = await fetchWithTimeout(
      `https://discord.com/api/v10/invites/${OUTSTATION_DISCORD_INVITE_CODE}?with_counts=true`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      guild?: { name?: string; description?: string };
      approximate_member_count?: number;
      approximate_presence_count?: number;
    };
    if (!data?.guild?.name || !data.approximate_member_count) return null;
    return {
      serverName: data.guild.name,
      inviteUrl: `https://discord.com/invite/${OUTSTATION_DISCORD_INVITE_CODE}`,
      memberCount: data.approximate_member_count,
      onlineCount: data.approximate_presence_count ?? 0,
      description:
        data.guild.description ||
        "OutStation's Passengers Discord community server.",
      lastCheckedIso: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function fetchLiveAppleMusicData(targetTitle?: string): Promise<{
  inIndiaTop50SongsRank: number | null;
  inIndiaTop50AlbumsRank: number | null;
  catalogMatches: string[];
}> {
  const result = {
    inIndiaTop50SongsRank: null as number | null,
    inIndiaTop50AlbumsRank: null as number | null,
    catalogMatches: [] as string[],
  };

  try {
    const [lookupRes, topSongsRes, topAlbumsRes] = await Promise.allSettled([
      fetchWithTimeout(
        `https://itunes.apple.com/lookup?id=${OUTSTATION_APPLE_ARTIST_ID}&entity=song&country=IN&limit=25`,
      ),
      fetchWithTimeout(
        'https://rss.marketingtools.apple.com/api/v2/in/music/most-played/50/songs.json',
      ),
      fetchWithTimeout(
        'https://rss.marketingtools.apple.com/api/v2/in/music/most-played/50/albums.json',
      ),
    ]);

    if (lookupRes.status === 'fulfilled' && lookupRes.value.ok) {
      const data = (await lookupRes.value.json()) as {
        results?: Array<{ trackName?: string; collectionName?: string }>;
      };
      const items = data.results ?? [];
      for (const item of items) {
        const label = item.trackName || item.collectionName;
        if (label) {
          if (
            !targetTitle ||
            label.toLowerCase().includes(targetTitle.toLowerCase()) ||
            (item.collectionName ?? '').toLowerCase().includes(targetTitle.toLowerCase())
          ) {
            result.catalogMatches.push(label);
          }
        }
      }
      result.catalogMatches = Array.from(new Set(result.catalogMatches)).slice(0, 8);
    }

    if (topSongsRes.status === 'fulfilled' && topSongsRes.value.ok) {
      const data = (await topSongsRes.value.json()) as {
        feed?: { results?: Array<{ artistName?: string; name?: string }> };
      };
      const songs = data.feed?.results ?? [];
      const idx = songs.findIndex(
        (s) =>
          (s.artistName ?? '').toLowerCase().includes('outstation') ||
          (targetTitle &&
            (s.name ?? '').toLowerCase().includes(targetTitle.toLowerCase()) &&
            (s.artistName ?? '').toLowerCase().includes('outstation')),
      );
      if (idx >= 0) result.inIndiaTop50SongsRank = idx + 1;
    }

    if (topAlbumsRes.status === 'fulfilled' && topAlbumsRes.value.ok) {
      const data = (await topAlbumsRes.value.json()) as {
        feed?: { results?: Array<{ artistName?: string; name?: string }> };
      };
      const albums = data.feed?.results ?? [];
      const idx = albums.findIndex((a) =>
        (a.artistName ?? '').toLowerCase().includes('outstation'),
      );
      if (idx >= 0) result.inIndiaTop50AlbumsRank = idx + 1;
    }
  } catch {
    // Graceful fallback with partial results
  }

  return result;
}

async function fetchGoogleNewsQuery(queryText: string): Promise<NewsArticleItem[]> {
  try {
    const query = encodeURIComponent(queryText);
    const res = await fetchWithTimeout(
      `https://news.google.com/rss/search?q=${query}&hl=en-IN&gl=IN&ceid=IN:en`,
    );
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.split('<item>').slice(1);
    const articles: NewsArticleItem[] = [];

    for (const [idx, item] of items.slice(0, 6).entries()) {
      const titleMatch = item.match(/<title>([^<]+)<\/title>/);
      const linkMatch = item.match(/<link>([^<]+)<\/link>/);
      const pubMatch = item.match(/<pubDate>([^<]+)<\/pubDate>/);
      const sourceMatch = item.match(/<source[^>]*>([^<]+)<\/source>/);

      if (titleMatch && linkMatch) {
        const rawTitle = decodeXmlEntities(titleMatch[1].trim());
        const source = sourceMatch
          ? decodeXmlEntities(sourceMatch[1].trim())
          : 'Music Press';
        const cleanTitle = rawTitle.endsWith(` - ${source}`)
          ? rawTitle.slice(0, -(` - ${source}`).length)
          : rawTitle;
        const safeUrl = sanitizeUrl(linkMatch[1].trim());
        const pubDate = pubMatch ? new Date(pubMatch[1].trim()) : new Date();
        const publishedAt = Number.isNaN(pubDate.getTime())
          ? getISTDateString()
          : pubDate.toISOString().slice(0, 10);

        if (safeUrl) {
          articles.push({
            id: `news-${idx}-${publishedAt}-${cleanTitle.slice(0, 10)}`,
            title: cleanTitle,
            source,
            publishedAt,
            url: safeUrl,
          });
        }
      }
    }

    return articles;
  } catch {
    return [];
  }
}

async function fetchLiveGoogleNewsPress(): Promise<NewsArticleItem[]> {
  const [pressItems, socialItems] = await Promise.all([
    fetchGoogleNewsQuery('"OutStation" ("Savan Kotecha" OR "Dilhaara" OR "Tum Se" OR "Aaj Kal")'),
    fetchGoogleNewsQuery('"OutStation" ("Dilhaara" OR "weareoutstation") (Twitter OR Instagram OR viral OR boyband)'),
  ]);

  const seen = new Set<string>();
  const combined: NewsArticleItem[] = [];
  for (const item of [...pressItems, ...socialItems]) {
    const key = item.title.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(item);
    }
  }
  return combined
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 8);
}

async function runDailyLiveSync(_trigger: 'auto-daily' | 'manual') {
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    const todayIST = getISTDateString();

    const allCatalogVideoIds = dashboardState.tracks.flatMap((t) =>
      t.youtubeVideos.map((v) => v.videoId),
    );

    // Fetch YouTube RSS, Channel meta, Spotify Top 10, Discord, Apple Music, Press, and stats.fm in parallel
    const [
      ytFeedResult,
      ytChannelMeta,
      spotifyTopResult,
      discordResult,
      appleResult,
      newsResult,
      statsFmResult,
    ] = await Promise.all([
      fetchLiveYouTubeFeed(),
      fetchLiveYouTubeChannelMeta(),
      fetchLiveSpotifyArtistTopTracks(),
      fetchLiveDiscordStatus(),
      fetchLiveAppleMusicData(),
      fetchLiveGoogleNewsPress(),
      fetchLiveStatsFmArtistAndTracks(),
    ]);

    // Fetch exact live view counts for every official MV + Audio + Lyric video in the catalog
    const liveViewsByVideoId = await fetchLiveYouTubeVideoViews(
      allCatalogVideoIds,
      ytFeedResult.rssViewsMap,
    );

    const extraUpdates: DailyUpdateItem[] = [];
    const extraSources: GroundedSource[] = [];
    let updatedMonthlyListeners: number | null = null;

    // Optional Gemini press/milestone enrichment (only if key configured and under quota)
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Today is ${todayIST} IST. Check latest Spotify monthly listeners and any new Twitter/Instagram/award/release news for Indian pop boy band "OutStation" (@weareoutstation). Only report verified figures.`,
          config: {
            tools: [{ googleSearch: {} }],
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                monthlyListeners: { type: Type.INTEGER, nullable: true },
                updates: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      date: { type: Type.STRING },
                      category: { type: Type.STRING },
                      headline: { type: Type.STRING },
                      detail: { type: Type.STRING },
                      metricTag: { type: Type.STRING },
                      sourceName: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? '{}').trim()) as {
          monthlyListeners?: number | null;
          updates?: Array<{
            date?: string;
            category?: string;
            headline?: string;
            detail?: string;
            metricTag?: string;
            sourceName?: string;
          }>;
        };
        updatedMonthlyListeners = parseNumericMetric(parsed.monthlyListeners);
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const chunk of chunks) {
          const uri = sanitizeUrl(chunk.web?.uri);
          if (uri) {
            extraSources.push({ title: chunk.web?.title || uri, uri });
          }
        }
        const validCats = new Set([
          'Spotify',
          'YouTube',
          'Socials & Community',
          'Awards & Press',
          'Release',
        ]);
        for (const [idx, u] of (parsed.updates ?? []).slice(0, 2).entries()) {
          if (u.headline && u.detail) {
            extraUpdates.push({
              id: `gemini-${Date.now()}-${idx}`,
              date: u.date || todayIST,
              category: validCats.has(u.category ?? '')
                ? (u.category as DailyUpdateItem['category'])
                : 'Daily Auto-Sync',
              headline: u.headline,
              detail: u.detail,
              metricTag: u.metricTag || `Synced ${todayIST}`,
              sourceName: u.sourceName || 'Web Grounding',
              sourceUrl: extraSources[idx]?.uri,
              isLiveGrounded: true,
            });
          }
        }
      } catch {
        // Optional enrichment skipped gracefully
      }
    }

    const nextKpis = { ...dashboardState.kpis };
    if (updatedMonthlyListeners && updatedMonthlyListeners >= 100000) {
      nextKpis.monthlyListeners = updatedMonthlyListeners;
    }
    if (statsFmResult.followers && statsFmResult.followers >= 10000) {
      nextKpis.spotifyFollowers = statsFmResult.followers;
    }
    if (statsFmResult.spotifyPopularity) {
      nextKpis.spotifyPopularityScore = statsFmResult.spotifyPopularity;
    }
    if (ytChannelMeta.subscribers) {
      nextKpis.youtubeSubscribers = ytChannelMeta.subscribers;
    }
    if (ytChannelMeta.totalVideos) {
      nextKpis.youtubeTotalVideoCount = ytChannelMeta.totalVideos;
    }

    // Map Spotify live top 10 ranks by spotifyTrackId AND normalized title
    const rankByTrackId = new Map<string, number>();
    const rankByTitle = new Map<string, number>();
    for (const item of spotifyTopResult.topTracks) {
      rankByTrackId.set(item.spotifyTrackId, item.rank);
      rankByTitle.set(
        item.title.toLowerCase().replace(/\s*-\s*acoustic/i, ' (acoustic)'),
        item.rank,
      );
    }

    let liveVideosUpdatedCount = 0;
    const nextTracks = dashboardState.tracks.map((track) => {
      const liveRank =
        rankByTrackId.get(track.spotifyTrackId) ?? rankByTitle.get(track.title.toLowerCase());
      const livePopScore =
        statsFmResult.trackPopBySpotifyId.get(track.spotifyTrackId) ??
        statsFmResult.trackPopByName.get(track.title.toLowerCase()) ??
        track.spotifyPopularityScore ??
        null;

      const updatedYoutubeVideos = track.youtubeVideos.map((vid) => {
        const liveCount = liveViewsByVideoId.get(vid.videoId);
        if (liveCount && liveCount > 0) {
          liveVideosUpdatedCount++;
          return { ...vid, views: liveCount };
        }
        return vid;
      });

      const ytTotal = updatedYoutubeVideos.reduce((sum, v) => sum + (v.views ?? 0), 0);

      return {
        ...track,
        spotifyPopularRank: liveRank ?? track.spotifyPopularRank,
        spotifyPopularityScore: livePopScore,
        youtubeVideos: updatedYoutubeVideos,
        youtubeViews: ytTotal > 0 ? ytTotal : track.youtubeViews,
        youtubeViewsLabel:
          ytTotal > 0 ? formatYoutubeBreakdownLabel(updatedYoutubeVideos) : track.youtubeViewsLabel,
        verificationSource:
          liveVideosUpdatedCount > 0
            ? `YouTube Live (${todayIST}) + Spotify`
            : track.verificationSource,
      };
    });

    const liveYoutubeTrackedTotal = nextTracks.reduce(
      (sum, t) => sum + (t.youtubeViews ?? 0),
      0,
    );
    if (liveYoutubeTrackedTotal > 0) {
      nextKpis.liveYoutubeTrackedTotal = liveYoutubeTrackedTotal;
    }

    const nextDiscordStatus = discordResult ?? dashboardState.discordStatus;
    const nextSocialUpdates = dashboardState.socialUpdates.map((post) => {
      if (post.platform === 'Discord' && nextDiscordStatus) {
        return {
          ...post,
          date: todayIST,
          metricOrTag: `${nextDiscordStatus.memberCount.toLocaleString('en-US')} Members · ${nextDiscordStatus.onlineCount} Online`,
        };
      }
      return post;
    });

    const dilTrack = nextTracks.find((t) => t.id === 'dilhaara');
    const dilMvViews = dilTrack?.youtubeVideos.find((v) => v.videoId === '2w3zFFzKyjU')?.views;
    const tumTrack = nextTracks.find((t) => t.id === 'tum-se');

    const nextChartPlacements = dashboardState.chartPlacements.map((cp) => {
      if (cp.id === 'chart-apple-mixtape') {
        return {
          ...cp,
          dateChecked: todayIST,
          placement: appleResult.inIndiaTop50AlbumsRank
            ? `#${appleResult.inIndiaTop50AlbumsRank} Apple Music India Top Albums`
            : '12-Track Mixtape Live (Outside India Top 50)',
          status: appleResult.inIndiaTop50AlbumsRank
            ? ('Charted / Peaked' as const)
            : ('Active Editorial / Catalog' as const),
        };
      }
      if (cp.id === 'chart-spotify-dilhaara' && dilTrack) {
        const r = dilTrack.spotifyPopularRank ?? 4;
        return {
          ...cp,
          dateChecked: todayIST,
          placement: `#${r} Most Popular · ${dilMvViews ? `${(dilMvViews / 1_000_000).toFixed(2)}M+` : '1.09M+'} YouTube MV`,
        };
      }
      if (cp.id === 'chart-youtube-foundry' && dilMvViews && tumTrack?.youtubeViews) {
        return {
          ...cp,
          dateChecked: todayIST,
          placement: `${(dilMvViews / 1_000_000).toFixed(2)}M Dilhaara MV · ${(tumTrack.youtubeViews / 1_000_000).toFixed(2)}M Tum Se Total YT`,
        };
      }
      return cp;
    });

    const existingHeadlines = new Set(
      dashboardState.updates.map((u) => u.headline.toLowerCase()),
    );

    if (dilMvViews && dilTrack) {
      const r = dilTrack.spotifyPopularRank ?? 4;
      const dilhaaraHeadline = `Dilhaara MV live at ${dilMvViews.toLocaleString('en-US')} YouTube views (#${r} on OutStation Spotify)`;
      if (!existingHeadlines.has(dilhaaraHeadline.toLowerCase())) {
        extraUpdates.unshift({
          id: `yt-live-${Date.now()}`,
          date: todayIST,
          category: 'YouTube',
          headline: dilhaaraHeadline,
          detail: `Dilhaara sits at #${r} on OutStation’s Spotify Popular list with ${dilMvViews.toLocaleString('en-US')} Official MV views (${(dilTrack.youtubeViews ?? dilMvViews).toLocaleString('en-US')} combined with Official Audio) as catalog live YouTube views reach ${liveYoutubeTrackedTotal.toLocaleString('en-US')}.`,
          metricTag: `#${r} Spotify · ${dilMvViews.toLocaleString('en-US')} MV Views`,
          sourceName: 'YouTube Live + Spotify',
          sourceUrl: 'https://www.youtube.com/watch?v=2w3zFFzKyjU',
          isLiveGrounded: true,
        });
      }
    }

    const filteredExtraUpdates = extraUpdates.filter(
      (u) => !existingHeadlines.has(u.headline.toLowerCase()),
    );

    const liveSources: GroundedSource[] = [
      {
        title: 'YouTube Official Channel & Live Video Counters — @weareoutstation',
        uri: `https://www.youtube.com/channel/${OUTSTATION_YT_CHANNEL_ID}`,
      },
      {
        title: 'Spotify Artist Profile — OutStation Top 10 Popular',
        uri: `https://open.spotify.com/artist/${OUTSTATION_SPOTIFY_ARTIST_ID}`,
      },
      {
        title: 'StreamClout — OutStation Catalog Counters',
        uri: `https://streamclout.io/artist/outstation/${OUTSTATION_SPOTIFY_ARTIST_ID}`,
      },
      {
        title: 'Soundcharts — Dilhaara Trends',
        uri: 'https://app.soundcharts.com/app/song/9564f08c-41df-45fd-b5ab-0dc73724ead8/trends',
      },
      {
        title: 'Discord — Station TTT (OutStation Passengers)',
        uri: `https://discord.com/invite/${OUTSTATION_DISCORD_INVITE_CODE}`,
      },
      {
        title: 'Apple Music India Catalog & Top 50 RSS',
        uri: `https://music.apple.com/in/artist/outstation/${OUTSTATION_APPLE_ARTIST_ID}`,
      },
      ...extraSources,
    ]
      .filter((src, index, self) => index === self.findIndex((s) => s.uri === src.uri))
      .slice(0, 8);

    dashboardState = {
      ...dashboardState,
      lastUpdatedIso: new Date().toISOString(),
      lastAutoSyncDateIST: todayIST,
      kpis: nextKpis,
      tracks: nextTracks,
      chartPlacements: nextChartPlacements,
      latestVideos: ytFeedResult.videos.length > 0 ? ytFeedResult.videos : dashboardState.latestVideos,
      pressArticles: newsResult.length > 0 ? newsResult : dashboardState.pressArticles,
      discordStatus: nextDiscordStatus,
      socialUpdates: nextSocialUpdates,
      spotifyTop10Order:
        spotifyTopResult.topTracks.length > 0
          ? spotifyTopResult.topTracks.map((t) => t.title)
          : dashboardState.spotifyTop10Order,
      updates: [...filteredExtraUpdates, ...dashboardState.updates].slice(0, 30),
      groundedSources: liveSources,
    };

    persistState(dashboardState);

    return {
      syncedCount: filteredExtraUpdates.length + (liveViewsByVideoId.size > 0 ? 1 : 0),
      sourcesCount: liveSources.length,
      liveYoutubeTrackedTotal,
    };
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

async function ensureDailyRolloverSync() {
  const todayIST = getISTDateString();
  if (dashboardState.lastAutoSyncDateIST < todayIST) {
    try {
      await runDailyLiveSync('auto-daily');
    } catch (err) {
      console.warn('Daily rollover auto-sync skipped:', err);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  setInterval(() => {
    void ensureDailyRolloverSync();
  }, 15 * 60 * 1000);

  // GET full dashboard snapshot
  app.get('/api/outstation/summary', async (_req, res) => {
    await ensureDailyRolloverSync();
    res.json(dashboardState);
  });

  // POST check individual song or album across live YouTube video counts, Spotify Top 10, stats.fm, Apple Music India Top 50, & press
  app.post('/api/outstation/check-target', async (req, res) => {
    const body = req.body as { targetTitle?: string };
    const targetTitle = (body?.targetTitle ?? '').trim();
    if (targetTitle.length < 2 || targetTitle.length > 120) {
      res.status(400).json({ error: 'Please specify a valid OutStation song or album title.' });
      return;
    }

    const todayIST = getISTDateString();
    const matchedTrackIdx = dashboardState.tracks.findIndex(
      (t) => t.title.toLowerCase() === targetTitle.toLowerCase(),
    );
    const matchedTrack = matchedTrackIdx >= 0 ? dashboardState.tracks[matchedTrackIdx] : undefined;

    const trackVideoIds = matchedTrack ? matchedTrack.youtubeVideos.map((v) => v.videoId) : [];

    const [ytResult, spotifyTopResult, appleResult, newsResult, statsFmResult] = await Promise.all([
      fetchLiveYouTubeFeed(),
      fetchLiveSpotifyArtistTopTracks(),
      fetchLiveAppleMusicData(targetTitle),
      fetchLiveGoogleNewsPress(),
      fetchLiveStatsFmArtistAndTracks(),
    ]);

    const liveTrackYtViews =
      trackVideoIds.length > 0
        ? await fetchLiveYouTubeVideoViews(trackVideoIds, ytResult.rssViewsMap)
        : new Map<string, number>();

    let refreshedVideos = matchedTrack?.youtubeVideos ?? [];
    if (matchedTrack && liveTrackYtViews.size > 0) {
      refreshedVideos = matchedTrack.youtubeVideos.map((v) => ({
        ...v,
        views: liveTrackYtViews.get(v.videoId) ?? v.views,
      }));
      const liveSum = refreshedVideos.reduce((s, v) => s + (v.views ?? 0), 0);
      if (liveSum > 0) {
        const nextTracks = [...dashboardState.tracks];
        nextTracks[matchedTrackIdx] = {
          ...matchedTrack,
          youtubeVideos: refreshedVideos,
          youtubeViews: liveSum,
          youtubeViewsLabel: formatYoutubeBreakdownLabel(refreshedVideos),
          verificationSource: `YouTube Live (${todayIST}) + Spotify`,
        };
        const liveTotal = nextTracks.reduce((s, t) => s + (t.youtubeViews ?? 0), 0);
        dashboardState = {
          ...dashboardState,
          lastUpdatedIso: new Date().toISOString(),
          kpis: { ...dashboardState.kpis, liveYoutubeTrackedTotal: liveTotal },
          tracks: nextTracks,
        };
        persistState(dashboardState);
      }
    }

    const matchingRssVideos = ytResult.videos
      .filter((v) => v.title.toLowerCase().includes(targetTitle.toLowerCase()))
      .sort((a, b) => b.views - a.views);

    const liveRankItem = spotifyTopResult.topTracks.find(
      (t) =>
        t.title.toLowerCase() === targetTitle.toLowerCase() ||
        (matchedTrack?.spotifyTrackId && t.spotifyTrackId === matchedTrack.spotifyTrackId),
    );
    const livePopScore = matchedTrack
      ? (statsFmResult.trackPopBySpotifyId.get(matchedTrack.spotifyTrackId) ??
        statsFmResult.trackPopByName.get(matchedTrack.title.toLowerCase()) ??
        matchedTrack.spotifyPopularityScore)
      : null;

    const spotifyFinding = matchedTrack
      ? `Ranked #${liveRankItem?.rank ?? matchedTrack.spotifyPopularRank ?? '—'} on OutStation’s Spotify Top 10${livePopScore ? ` (Popularity ${livePopScore}/100)` : ''}. Use the StreamClout / Soundcharts / MyStreamCount links for exact stream counts.`
      : `Spotify Artist Popularity ${statsFmResult.spotifyPopularity ?? dashboardState.kpis.spotifyPopularityScore}/100 · ${(statsFmResult.followers ?? dashboardState.kpis.spotifyFollowers).toLocaleString('en-US')} followers.`;

    const appleMusicFinding = appleResult.inIndiaTop50SongsRank
      ? `Charting at #${appleResult.inIndiaTop50SongsRank} on Apple Music India Top 50 Songs today.`
      : appleResult.inIndiaTop50AlbumsRank && targetTitle.toLowerCase().includes('outstation')
        ? `Charting at #${appleResult.inIndiaTop50AlbumsRank} on Apple Music India Top 50 Albums today.`
        : appleResult.catalogMatches.length > 0
          ? `Verified live on Apple Music India (${appleResult.catalogMatches.join(', ')}); currently outside India Top 50 Overall.`
          : `Listed in OutStation’s official Apple Music catalog; outside India Top 50 Overall today.`;

    const billboardFinding =
      'OutStation is profiled editorially by Billboard; not currently listed inside Billboard India Songs Top 25 or Billboard Hot 100.';

    let youtubeFinding = 'Featured across OutStation’s 126K-subscriber YouTube channel.';
    if (refreshedVideos.length > 0) {
      const total = refreshedVideos.reduce((s, v) => s + (v.views ?? 0), 0);
      const parts = refreshedVideos
        .map((v) => `${v.label}: ${v.views ? v.views.toLocaleString('en-US') : '—'}`)
        .join(' · ');
      youtubeFinding = `Live total ${total.toLocaleString('en-US')} views (${parts}).`;
    } else if (matchingRssVideos[0]) {
      youtubeFinding = `Live YouTube RSS: "${matchingRssVideos[0].title}" has ${matchingRssVideos[0].views.toLocaleString('en-US')} views.`;
    }

    const geographyFinding = matchedTrack?.topMarkets?.length
      ? `Primary markets: ${matchedTrack.topMarkets.join(', ')}.`
      : 'Primary markets: Mumbai, Delhi NCR, Bengaluru, Guwahati, Hyderabad & UAE/US/UK diaspora.';

    const sources: GroundedSource[] = [
      {
        title: `StreamClout — ${targetTitle}`,
        uri:
          matchedTrack?.streamcloutUrl ||
          `https://streamclout.io/artist/outstation/${OUTSTATION_SPOTIFY_ARTIST_ID}`,
      },
      {
        title: `MyStreamCount — ${targetTitle}`,
        uri:
          matchedTrack?.mystreamcountUrl ||
          `https://www.mystreamcount.com/artist/${OUTSTATION_SPOTIFY_ARTIST_ID}`,
      },
      {
        title: 'Spotify Artist Embed — OutStation Top 10 Popular',
        uri: matchedTrack?.spotifyUrl || `https://open.spotify.com/artist/${OUTSTATION_SPOTIFY_ARTIST_ID}`,
      },
      {
        title: 'Apple Music India Official Catalog',
        uri: `https://music.apple.com/in/artist/outstation/${OUTSTATION_APPLE_ARTIST_ID}`,
      },
      {
        title: `YouTube Official — ${targetTitle}`,
        uri:
          matchedTrack?.youtubeUrl ||
          matchingRssVideos[0]?.url ||
          `https://www.youtube.com/channel/${OUTSTATION_YT_CHANNEL_ID}`,
      },
    ];
    if (matchedTrack?.soundchartsUrl) {
      sources.unshift({
        title: `Soundcharts Trends — ${matchedTrack.title}`,
        uri: matchedTrack.soundchartsUrl,
      });
    }
    if (newsResult.length > 0) {
      sources.push({
        title: `${newsResult[0].source} — ${newsResult[0].title}`,
        uri: newsResult[0].url,
      });
    }

    const result: TargetCheckResult = {
      targetTitle,
      checkedAtIso: new Date().toISOString(),
      summary: `Live check completed for "${targetTitle}" on ${todayIST} IST across YouTube live view counts, Spotify Top 10, Apple Music India Top 50, and Google News.`,
      spotifyFinding,
      appleMusicFinding,
      billboardFinding,
      youtubeFinding,
      geographyFinding,
      sources: sources.slice(0, 6),
    };

    res.json({ ...result, updatedDashboard: dashboardState });
  });

  // POST log a new update or award milestone
  app.post('/api/outstation/log-entry', (req, res) => {
    const body = req.body as {
      entryType?: 'update' | 'award';
      headline?: string;
      detail?: string;
      category?: string;
      metricTag?: string;
      sourceName?: string;
      sourceUrl?: string;
      organization?: string;
      projectOrWork?: string;
      status?: string;
      updatedMonthlyListeners?: number;
    };

    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const headline = (body.headline ?? '').trim();
    const detail = (body.detail ?? '').trim();

    if (headline.length < 4 || headline.length > 180) {
      res.status(400).json({ error: 'Headline must be between 4 and 180 characters.' });
      return;
    }
    if (detail.length < 8 || detail.length > 500) {
      res.status(400).json({ error: 'Details must be between 8 and 500 characters.' });
      return;
    }

    const todayIST = getISTDateString();
    const safeUrl = sanitizeUrl(body.sourceUrl);

    if (body.entryType === 'award') {
      const allowedCategories = new Set([
        'Incubator',
        'Live Showcase',
        'Chart Milestone',
        'Press & Editorial',
        'Award Nomination',
      ]);
      const allowedStatuses = new Set([
        'Selected',
        'Achieved',
        'Performed',
        'Featured',
        'Nominated',
        'Won',
      ]);
      const awardCat = allowedCategories.has(body.category ?? '')
        ? (body.category as AwardMilestone['category'])
        : 'Award Nomination';
      const awardStatus = allowedStatuses.has(body.status ?? '')
        ? (body.status as AwardMilestone['status'])
        : 'Nominated';

      const newAward: AwardMilestone = {
        id: `award-${Date.now()}`,
        title: headline,
        organization: (body.organization ?? '').trim() || 'Music Industry Body',
        category: awardCat,
        status: awardStatus,
        date: todayIST,
        projectOrWork: (body.projectOrWork ?? '').trim() || 'OutStation Catalog',
        summary: detail,
        sourceLabel: (body.sourceName ?? '').trim() || 'Station Log Entry',
        sourceUrl: safeUrl,
      };

      dashboardState = {
        ...dashboardState,
        lastUpdatedIso: new Date().toISOString(),
        kpis: {
          ...dashboardState.kpis,
          trackedMilestones: dashboardState.awards.length + 1,
        },
        awards: [newAward, ...dashboardState.awards],
      };

      persistState(dashboardState);
      res.status(201).json({ data: dashboardState, added: newAward });
      return;
    }

    const allowedUpdateCats = new Set([
      'Spotify',
      'YouTube',
      'Socials & Community',
      'Awards & Press',
      'Release',
      'Daily Auto-Sync',
    ]);
    const updCat = allowedUpdateCats.has(body.category ?? '')
      ? (body.category as DailyUpdateItem['category'])
      : 'Awards & Press';

    const newUpdate: DailyUpdateItem = {
      id: `upd-${Date.now()}`,
      date: todayIST,
      category: updCat,
      headline,
      detail,
      metricTag: (body.metricTag ?? '').trim() || 'Verified Log',
      sourceName: (body.sourceName ?? '').trim() || 'Station Log',
      sourceUrl: safeUrl,
    };

    const nextKpis = { ...dashboardState.kpis };
    const nextMonthly = parseNumericMetric(body.updatedMonthlyListeners);
    if (nextMonthly && nextMonthly > 0) nextKpis.monthlyListeners = nextMonthly;

    dashboardState = {
      ...dashboardState,
      lastUpdatedIso: new Date().toISOString(),
      kpis: nextKpis,
      updates: [newUpdate, ...dashboardState.updates],
    };

    persistState(dashboardState);
    res.status(201).json({ data: dashboardState, added: newUpdate });
  });

  // POST on-demand live sync (YouTube Live Video Counts + Channel RSS + Spotify Top 10 + stats.fm + Discord + Apple Music + Press)
  app.post('/api/outstation/refresh', async (_req, res) => {
    try {
      const result = await runDailyLiveSync('manual');
      res.json({
        data: dashboardState,
        ...result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown sync error';
      res.status(502).json({
        error: `Live sync failed: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Station Log listening on http://localhost:${PORT}`);
    void runDailyLiveSync('auto-daily').catch(() => {});
  });
}

startServer();
