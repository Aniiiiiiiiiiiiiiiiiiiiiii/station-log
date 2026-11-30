import { useMemo, useState } from 'react';
import { Award, CheckCircle2, ExternalLink, Plus, Sparkles, Trophy } from 'lucide-react';
import type { AwardMilestone } from '../types/outstation';
import { formatShortDate } from '../utils/formatters';

interface AwardsMilestonesProps {
  awards: AwardMilestone[];
  onOpenLogModal: () => void;
}

type CategoryFilter =
  | 'All'
  | 'Incubator'
  | 'Live Showcase'
  | 'Chart Milestone'
  | 'Press & Editorial'
  | 'Award Nomination';

export function AwardsMilestones({ awards, onOpenLogModal }: AwardsMilestonesProps) {
  const [category, setCategory] = useState<CategoryFilter>('All');

  const filtered = useMemo(() => {
    if (category === 'All') return awards;
    return awards.filter((a) => a.category === category);
  }, [awards, category]);

  return (
    <section id="awards-press" className="border-t border-neutral-800 bg-neutral-950">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400">
              Accolades, Incubators & Media Milestones
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
              Award Nominations & Industry Recognition
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenLogModal}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5 text-white" />
            <span>Add Nomination / Milestone</span>
          </button>
        </div>

        {/* Category Filter Bar */}
        <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 p-1 w-fit">
          {(
            [
              'All',
              'Incubator',
              'Live Showcase',
              'Chart Milestone',
              'Press & Editorial',
              'Award Nomination',
            ] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              {cat === 'All' ? 'All Milestones' : cat}
            </button>
          ))}
        </div>

        {/* Clean Single-Elevation Monochrome Grid */}
        {filtered.length === 0 ? (
          <div className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 px-6 py-12 text-center">
            <Trophy className="mx-auto h-7 w-7 text-neutral-500" />
            <p className="mt-3 text-sm font-semibold text-white">
              No entries in {category} yet
            </p>
            <p className="mt-1 text-xs text-neutral-400">
              As new award nominations are announced following their November 2026 mixtape, log
              them here to keep Station Log complete.
            </p>
            <button
              type="button"
              onClick={onOpenLogModal}
              className="mt-4 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-neutral-200"
            >
              Log First Entry
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-5 transition-colors hover:border-neutral-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                    <span className="truncate font-medium text-neutral-300">
                      {item.organization}
                    </span>
                    <span className="font-mono shrink-0 tabular-nums">
                      {formatShortDate(item.date)}
                    </span>
                  </div>

                  <h3 className="font-display mt-2.5 text-base font-semibold leading-snug text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs font-medium text-neutral-400">
                    {item.category} · {item.projectOrWork}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-neutral-300">{item.summary}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-neutral-800 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    {item.status === 'Nominated' ? (
                      <Sparkles className="h-3.5 w-3.5" />
                    ) : item.status === 'Performed' || item.status === 'Featured' ? (
                      <Award className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>{item.status}</span>
                  </span>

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
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
