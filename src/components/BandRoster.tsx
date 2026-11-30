import { MapPin } from 'lucide-react';
import type { BandMember } from '../types/outstation';

interface BandRosterProps {
  members: BandMember[];
}

export function BandRoster({ members }: BandRosterProps) {
  return (
    <section className="border-t border-neutral-800 bg-neutral-950">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-neutral-400">
            Five Cities · One Mumbai Studio Roster
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white">
            Meet OutStation
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-300">
            Named for the members’ journeys coming to Mumbai from cities across India, OutStation
            unites five vocalists discovered through Savan Kotecha’s nationwide talent search.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {members.map((member, index) => (
            <article
              key={member.id}
              className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-4"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-neutral-400">
                  <span className="font-mono tabular-nums">0{index + 1}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-neutral-300">
                    <MapPin className="h-3 w-3 text-white" />
                    {member.hometown}
                  </span>
                </div>
                <h3 className="font-display mt-3 text-base font-semibold text-white">
                  {member.name}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-neutral-300">{member.role}</p>
              </div>
              <p className="mt-3 border-t border-neutral-800 pt-3 text-xs leading-relaxed text-neutral-400">
                {member.highlight}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
