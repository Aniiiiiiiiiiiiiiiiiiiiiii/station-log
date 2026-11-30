import { useState } from 'react';
import { ExternalLink, MessageSquare, Newspaper, Play, Radio, Users } from 'lucide-react';
import type {
  DiscordStatus,
  NewsArticleItem,
  OfficialLink,
  SocialPlatformPost,
  YoutubeFeedVideo,
} from '../types/outstation';
import { formatExactNumber, formatShortDate } from '../utils/formatters';

interface LatestContentAndPressProps {
  videos: YoutubeFeedVideo[];
  articles: NewsArticleItem[];
  socialUpdates: SocialPlatformPost[];
  discordStatus: DiscordStatus;
  officialLinks: OfficialLink[];
}

export function LatestContentAndPress({
  videos,
  articles,
  socialUpdates,
  discordStatus,
  officialLinks,
}: LatestContentAndPressProps) {
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  return (
    <section id="latest-feed" className="border-t border-neutral-800 bg-neutral-950">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400">
              X (Twitter) · Instagram · Discord · YouTube · Snapchat · Press
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
              Socials, Community, Latest Uploads &amp; Press
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {officialLinks.slice(0, 5).map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 text-xs font-medium text-neutral-200 transition-colors hover:border-white hover:text-white"
              >
                <Radio className="h-3 w-3 text-neutral-400" />
                <span>{link.platform}</span>
                <ExternalLink className="h-2.5 w-2.5 text-neutral-500" />
              </a>
            ))}
          </div>
        </div>

        {/* Cross-Platform Socials & Live Discord Hub */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Live Discord Passengers Community Card */}
          <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-5">
            <div>
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Passengers Discord</span>
                </span>
                <span className="font-mono text-[11px] text-neutral-400">Live Discord API</span>
              </div>

              <h3 className="font-display mt-2.5 text-lg font-bold text-white">
                {discordStatus.serverName}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                {discordStatus.description}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                <div>
                  <p className="text-[11px] text-neutral-400">Members</p>
                  <p className="font-mono mt-0.5 text-lg font-semibold text-white tabular-nums">
                    {formatExactNumber(discordStatus.memberCount)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-neutral-400">Online Now</p>
                  <p className="font-mono mt-0.5 text-lg font-semibold text-white tabular-nums">
                    {formatExactNumber(discordStatus.onlineCount)}
                  </p>
                </div>
              </div>
            </div>

            <a
              href={discordStatus.inviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              <Users className="h-3.5 w-3.5" />
              <span>Join Passengers Discord</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {/* X / Instagram / Snapchat / Fan Portal Feed Grid */}
          <div className="lg:col-span-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {socialUpdates
              .filter((s) => s.platform !== 'Discord')
              .map((post) => (
                <a
                  key={post.id}
                  href={post.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-4 transition-colors hover:border-neutral-600"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                      <span className="font-semibold text-white">
                        {post.platform} · {post.handle}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums">
                        {formatShortDate(post.date)}
                      </span>
                    </div>
                    <h4 className="font-display mt-2 text-sm font-semibold text-white group-hover:underline">
                      {post.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                      {post.summary}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-neutral-800 pt-2.5 text-[11px] text-neutral-400">
                    <span className="font-mono text-neutral-300">{post.metricOrTag}</span>
                    <span className="inline-flex items-center gap-1 group-hover:text-white">
                      <span>Open</span>
                      <ExternalLink className="h-2.5 w-2.5" />
                    </span>
                  </div>
                </a>
              ))}
          </div>
        </div>

        {/* YouTube Uploads + Press & Official Profiles */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Official YouTube Channel Feed */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Latest YouTube Uploads &amp; Shorts
              </h3>
              <span className="font-mono text-xs text-neutral-400">
                @weareoutstation · Live RSS
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {videos.slice(0, 6).map((video) => {
                const showThumb = video.thumbnailUrl && !failedThumbs[video.videoId];
                return (
                  <a
                    key={video.videoId}
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900 transition-colors hover:border-neutral-600"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-black">
                      {showThumb ? (
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedThumbs((prev) => ({ ...prev, [video.videoId]: true }))
                          }
                          className="h-full w-full object-cover grayscale contrast-110 transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-neutral-900 text-neutral-500">
                          <Play className="h-6 w-6" />
                        </div>
                      )}
                      <div className="absolute bottom-2 right-2 rounded bg-black/85 px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
                        {formatExactNumber(video.views)} views
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <p className="line-clamp-2 text-sm font-semibold text-white group-hover:underline">
                        {video.title}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs text-neutral-400">
                        <span className="font-mono tabular-nums">
                          {formatShortDate(video.published.slice(0, 10))}
                        </span>
                        <span className="inline-flex items-center gap-1 text-neutral-300">
                          <span>Watch</span>
                          <ExternalLink className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Music Press & All Official Channels */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">
                Music Press &amp; Viral Buzz
              </h3>
              <span className="font-mono text-xs text-neutral-400">Google News RSS</span>
            </div>

            <div className="divide-y divide-neutral-800 rounded-xl border border-neutral-800 bg-neutral-900">
              {articles.map((article) => (
                <a
                  key={article.id}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block p-4 transition-colors hover:bg-neutral-800/50"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-neutral-300">
                      <Newspaper className="h-3.5 w-3.5 text-neutral-400" />
                      <span>{article.source}</span>
                    </span>
                    <span className="font-mono shrink-0 tabular-nums">
                      {formatShortDate(article.publishedAt.slice(0, 10))}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold leading-snug text-white group-hover:underline">
                    {article.title}
                  </p>
                </a>
              ))}
            </div>

            <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
              <h4 className="font-display text-sm font-semibold text-white">
                Follow &amp; Track OutStation Everywhere
              </h4>
              <p className="mt-1 text-xs text-neutral-400">
                Every official handle, community link, and stream counter in one place.
              </p>
              <div className="mt-3 divide-y divide-neutral-800 text-xs">
                {officialLinks.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between py-2.5 text-neutral-200 hover:text-white first:pt-1 last:pb-1"
                  >
                    <span className="font-medium">{link.label}</span>
                    <span className="inline-flex items-center gap-1 text-neutral-400">
                      <span>{link.platform}</span>
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
