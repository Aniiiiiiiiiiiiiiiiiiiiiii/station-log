import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface LogEntryModalProps {
  isOpen: boolean;
  defaultType: 'update' | 'award';
  onClose: () => void;
  onSubmit: (payload: {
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
  }) => Promise<void>;
}

export function LogEntryModal({
  isOpen,
  defaultType,
  onClose,
  onSubmit,
}: LogEntryModalProps) {
  const [entryType, setEntryType] = useState<'update' | 'award'>(defaultType);
  const [headline, setHeadline] = useState('');
  const [detail, setDetail] = useState('');
  const [category, setCategory] = useState(
    defaultType === 'award' ? 'Award Nomination' : 'YouTube',
  );
  const [metricTag, setMetricTag] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [organization, setOrganization] = useState('');
  const [projectOrWork, setProjectOrWork] = useState('');
  const [status, setStatus] = useState('Nominated');
  const [updatedMonthlyListeners, setUpdatedMonthlyListeners] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEntryType(defaultType);
    setCategory(defaultType === 'award' ? 'Award Nomination' : 'YouTube');
    setError(null);
  }, [defaultType, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        entryType,
        headline,
        detail,
        category,
        metricTag,
        sourceName,
        sourceUrl,
        organization,
        projectOrWork,
        status,
        updatedMonthlyListeners: updatedMonthlyListeners
          ? Number(updatedMonthlyListeners)
          : undefined,
      });
      setHeadline('');
      setDetail('');
      setMetricTag('');
      setSourceName('');
      setSourceUrl('');
      setOrganization('');
      setProjectOrWork('');
      setUpdatedMonthlyListeners('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-entry-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-neutral-800 bg-neutral-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
          <h2 id="log-entry-title" className="font-display text-lg font-bold text-white">
            Log OutStation Update or Milestone
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="inline-flex rounded-lg border border-neutral-800 bg-neutral-950 p-1">
            <button
              type="button"
              onClick={() => {
                setEntryType('update');
                setCategory('YouTube');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                entryType === 'update' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              News / Social Update
            </button>
            <button
              type="button"
              onClick={() => {
                setEntryType('award');
                setCategory('Award Nomination');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                entryType === 'award' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Award / Milestone
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-neutral-300">Category</label>
              {entryType === 'update' ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white focus:border-white focus:outline-none"
                >
                  <option value="YouTube">YouTube</option>
                  <option value="Spotify">Spotify</option>
                  <option value="Socials & Community">Socials & Community</option>
                  <option value="Awards & Press">Awards & Press</option>
                  <option value="Release">Release</option>
                </select>
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white focus:border-white focus:outline-none"
                >
                  <option value="Award Nomination">Award Nomination</option>
                  <option value="Chart Milestone">Chart Milestone</option>
                  <option value="Live Showcase">Live Showcase</option>
                  <option value="Incubator">Incubator</option>
                  <option value="Press & Editorial">Press & Editorial</option>
                </select>
              )}
            </div>

            {entryType === 'award' ? (
              <div>
                <label className="block text-xs font-medium text-neutral-300">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white focus:border-white focus:outline-none"
                >
                  <option value="Nominated">Nominated</option>
                  <option value="Won">Won</option>
                  <option value="Selected">Selected</option>
                  <option value="Achieved">Achieved</option>
                  <option value="Performed">Performed</option>
                  <option value="Featured">Featured</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-neutral-300">
                  Highlight Tag
                </label>
                <input
                  type="text"
                  value={metricTag}
                  onChange={(e) => setMetricTag(e.target.value)}
                  placeholder="e.g. 1.1M YT Views"
                  className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300">
              {entryType === 'award' ? 'Award or Milestone Title' : 'Update Headline'}
            </label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={180}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={
                entryType === 'award'
                  ? 'e.g. Mirchi Music Awards — Upcoming Pop Group'
                  : 'e.g. Dilhaara MV crosses 1.1M YouTube views'
              }
              className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
          </div>

          {entryType === 'update' && (
            <div>
              <label className="block text-xs font-medium text-neutral-300">
                Updated Spotify Monthly Listeners (optional)
              </label>
              <input
                type="number"
                min={1}
                value={updatedMonthlyListeners}
                onChange={(e) => setUpdatedMonthlyListeners(e.target.value)}
                placeholder="e.g. 850000"
                className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 font-mono text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
              />
            </div>
          )}

          {entryType === 'award' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-neutral-300">Organization</label>
                <input
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. Radio Mirchi / IIFA"
                  className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-300">
                  Song or Project
                </label>
                <input
                  type="text"
                  value={projectOrWork}
                  onChange={(e) => setProjectOrWork(e.target.value)}
                  placeholder="e.g. Tum Se / Dilhaara"
                  className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-300">Summary Details</label>
            <textarea
              required
              minLength={8}
              maxLength={500}
              rows={3}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Share details about the release, tour stop, YouTube milestone, or nomination."
              className="mt-1 w-full rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-neutral-300">Source Name</label>
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="e.g. YouTube / Instagram / X"
                className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-300">
                Source URL (optional)
              </label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1 h-9 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white placeholder:text-neutral-500 focus:border-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-neutral-700 bg-neutral-950 px-3 py-2 text-xs text-white">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-neutral-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-neutral-200 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
