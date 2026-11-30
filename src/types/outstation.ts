export interface BandMember {
  id: string;
  name: string;
  hometown: string;
  role: string;
  highlight: string;
}

export interface TrackYoutubeVideo {
  videoId: string;
  label: string;
  kind: 'MV' | 'Audio' | 'Lyric' | 'Edit' | 'Live' | 'Short';
  views: number | null;
  url: string;
}

export interface TrackMetric {
  id: string;
  title: string;
  spotifyTrackId: string;
  spotifyUrl: string;
  appleMusicUrl?: string;
  mystreamcountUrl?: string;
  streamcloutUrl: string;
  soundchartsUrl?: string;
  releaseType: 'Single' | 'Mixtape Track' | 'Acoustic / Alt';
  project: string;
  releaseDate: string;
  spotifyTotalLabel: string;
  spotifyPopularRank?: number;
  spotifyPopularityScore?: number | null;
  spotifyPeak: string;
  youtubeViews: number | null;
  youtubeViewsLabel: string;
  youtubeFormat: string;
  youtubeUrl: string;
  youtubeVideos: TrackYoutubeVideo[];
  verificationSource: string;
  topMarkets: string[];
  coverImage?: string;
}

export interface AudienceRegion {
  id: string;
  name: string;
  country: string;
  regionType: 'City' | 'Country';
  tier: 'Primary Hub' | 'Active Tour / Pop-Up Hub' | 'Diaspora Market';
  topTracks: string;
  context: string;
  sourceLabel: string;
}

export interface ChartPlacement {
  id: string;
  workTitle: string;
  workType: 'Album / Mixtape' | 'Song';
  platform: 'Spotify' | 'Apple Music' | 'Billboard' | 'YouTube' | 'Shazam';
  chartName: string;
  placement: string;
  status: 'Charted / Peaked' | 'Active Editorial / Catalog' | 'Monitoring / Uncharted';
  region: string;
  dateChecked: string;
  notes: string;
  sourceLabel: string;
  sourceUrl?: string;
}

export interface AwardMilestone {
  id: string;
  title: string;
  organization: string;
  category:
    | 'Incubator'
    | 'Live Showcase'
    | 'Chart Milestone'
    | 'Press & Editorial'
    | 'Award Nomination';
  status: 'Selected' | 'Achieved' | 'Performed' | 'Featured' | 'Nominated' | 'Won';
  date: string;
  projectOrWork: string;
  summary: string;
  sourceLabel: string;
  sourceUrl?: string;
}

export interface DailyUpdateItem {
  id: string;
  date: string;
  category:
    | 'Spotify'
    | 'YouTube'
    | 'Socials & Community'
    | 'Awards & Press'
    | 'Release'
    | 'Daily Auto-Sync';
  headline: string;
  detail: string;
  metricTag: string;
  sourceName: string;
  sourceUrl?: string;
  isLiveGrounded?: boolean;
}

export interface YoutubeFeedVideo {
  videoId: string;
  title: string;
  published: string;
  views: number;
  url: string;
  thumbnailUrl: string;
}

export interface NewsArticleItem {
  id: string;
  title: string;
  source: string;
  publishedAt: string;
  url: string;
}

export interface SocialPlatformPost {
  id: string;
  platform: 'X (Twitter)' | 'Instagram' | 'Discord' | 'Snapchat' | 'Fan Portal';
  handle: string;
  date: string;
  title: string;
  summary: string;
  metricOrTag: string;
  url: string;
}

export interface DiscordStatus {
  serverName: string;
  inviteUrl: string;
  memberCount: number;
  onlineCount: number;
  description: string;
  lastCheckedIso: string;
}

export interface OfficialLink {
  label: string;
  platform: string;
  handle?: string;
  url: string;
}

export interface GroundedSource {
  title: string;
  uri: string;
}

export interface TargetCheckResult {
  targetTitle: string;
  checkedAtIso: string;
  summary: string;
  spotifyFinding: string;
  appleMusicFinding: string;
  billboardFinding: string;
  youtubeFinding: string;
  geographyFinding: string;
  sources: GroundedSource[];
}

export interface OutStationDashboardData {
  appName: string;
  bandName: string;
  tagline: string;
  debutDate: string;
  labelLine: string;
  mentor: string;
  lastUpdatedIso: string;
  lastAutoSyncDateIST: string;
  autoSyncCadence: string;
  kpis: {
    monthlyListeners: number;
    spotifyFollowers: number;
    spotifyPopularityScore: number;
    youtubeSubscribers: number;
    youtubeTotalVideoCount: number;
    liveYoutubeTrackedTotal: number;
    trackedMilestones: number;
    viralPeak: string;
  };
  members: BandMember[];
  tracks: TrackMetric[];
  audienceRegions: AudienceRegion[];
  chartPlacements: ChartPlacement[];
  awards: AwardMilestone[];
  updates: DailyUpdateItem[];
  latestVideos: YoutubeFeedVideo[];
  pressArticles: NewsArticleItem[];
  socialUpdates: SocialPlatformPost[];
  discordStatus: DiscordStatus;
  officialLinks: OfficialLink[];
  spotifyTop10Order: string[];
  groundedSources: GroundedSource[];
}
