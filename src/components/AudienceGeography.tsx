import { useMemo, useState } from 'react';
import { Globe, MapPin } from 'lucide-react';
import type { AudienceRegion } from '../types/outstation';

interface AudienceGeographyProps {
  regions: AudienceRegion[];
}

type RegionFilter = 'All' | 'City' | 'Country';

export function AudienceGeography({ regions }: AudienceGeographyProps) {
  const [filter, setFilter] = useState<RegionFilter>('All');

  const filtered = useMemo(() => {
    if (filter === 'All') return regions;
    return regions.filter((r) => r.regionType === filter);
  }, [regions, filter]);

  return (
    <section id="geography" className="border-t border-neutral-800 bg-neutral-950">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-neutral-400">
              Streaming Geography & 11-City Tour Footprint
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
              Where OutStation Is Streaming (Cities & Countries)
            </h2>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-neutral-800 bg-neutral-900 p-1 w-fit">
            {(['All', 'City', 'Country'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                }`}
              >
                {tab === 'All' ? 'All Markets' : tab === 'City' ? 'Cities' : 'Countries'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {filtered.map((region) => (
            <article
              key={region.id}
              className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                  <span className="inline-flex items-center gap-1 font-medium text-white">
                    {region.regionType === 'City' ? (
                      <MapPin className="h-3.5 w-3.5" />
                    ) : (
                      <Globe className="h-3.5 w-3.5" />
                    )}
                    <span>{region.regionType}</span>
                  </span>
                  <span>{region.tier}</span>
                </div>

                <h3 className="font-display mt-2.5 text-base font-semibold text-white">
                  {region.name}
                </h3>

                <p className="mt-1.5 text-xs font-medium text-neutral-200">
                  Top Tracks: {region.topTracks}
                </p>

                <p className="mt-2.5 text-xs leading-relaxed text-neutral-400">{region.context}</p>
              </div>

              <div className="mt-4 border-t border-neutral-800 pt-2.5 text-[11px] text-neutral-500">
                Source: {region.sourceLabel}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
