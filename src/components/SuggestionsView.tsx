import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lightbulb,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  PlayerProfile,
  SuggestionCategory,
  SuggestionDoc,
  SuggestionStatus,
} from '../types';

interface SuggestionsViewProps {
  isSignedIn: boolean;
  isStaff: boolean;
  profile: PlayerProfile | null;
  mySuggestions: SuggestionDoc[];
  onSubmitSuggestion: (data: {
    category: SuggestionCategory;
    title: string;
    details: string;
  }) => Promise<boolean>;
  onDeleteSuggestion: (suggestionId: string) => Promise<void>;
  onRequireAuth: () => void;
}

const SUGGESTION_CATEGORIES: SuggestionCategory[] = [
  'Feature Idea',
  'Match & Scoring',
  'Blogs & Media',
  'Profile & Kits',
  'Bug Report',
  'Other',
];

function statusStyle(status: SuggestionStatus): {
  label: string;
  tone: string;
} {
  switch (status) {
    case 'reviewing':
      return {
        label: 'Admin Reviewing',
        tone: 'bg-amber-500/20 text-amber-200 border-amber-500/40',
      };
    case 'planned':
      return {
        label: 'Planned',
        tone: 'bg-[#FF2E7E]/20 text-[#FF85C2] border-[#FF2E7E]/40',
      };
    case 'done':
      return {
        label: 'Implemented',
        tone: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40',
      };
    default:
      return {
        label: 'Sent to Admins',
        tone: 'bg-white/10 text-white/90 border-white/15',
      };
  }
}

export default function SuggestionsView({
  isSignedIn,
  isStaff,
  profile,
  mySuggestions,
  onSubmitSuggestion,
  onDeleteSuggestion,
  onRequireAuth,
}: SuggestionsViewProps) {
  const [category, setCategory] = useState<SuggestionCategory>('Feature Idea');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isSuspended = Boolean(profile?.suspended && !isStaff);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn || !profile) {
      onRequireAuth();
      return;
    }
    if (isSuspended || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onSubmitSuggestion({
        category,
        title: title.trim().slice(0, 120),
        details: details.trim().slice(0, 1200),
      });
      if (ok) {
        setTitle('');
        setDetails('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-20 md:pb-16">
      <div className="border-b border-white/[0.08] pb-6">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FFB156]">
          <Lightbulb className="h-4 w-4" />
          Direct to CrickMad-ness Admins
        </p>
        <h1 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Club Suggestions Box
        </h1>
        <p className="mt-1.5 text-sm text-[#A69BB3]">
          Have an idea for new match modes, kit designs, blog features, or found a bug? Every suggestion goes straight to the Admin Console inbox.
        </p>
      </div>

      {!isSignedIn || !profile ? (
        <div className="rounded-2xl border border-white/10 bg-[#14101C] p-10 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#FF5E9C]" />
          <h2 className="mt-4 text-xl font-bold text-white">
            Sign in to send a suggestion to Admins
          </h2>
          <p className="mt-1.5 mx-auto max-w-md text-sm text-[#A69BB3]">
            Your Cricket ID lets admins track your request and reply directly back to you here.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-6 h-11 rounded-lg px-6 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
          >
            Sign In &amp; Claim Cricket ID
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#14101C] p-6 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">Send a Suggestion</h2>
              <span className="font-mono text-[11px] text-[#FFB156] truncate max-w-[200px]">
                {profile.cricketId}
              </span>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SuggestionCategory)}
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
              >
                {SUGGESTION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">
                Title ({title.length}/120)
              </span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short summary of your suggestion..."
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">
                Details ({details.length}/1200)
              </span>
              <textarea
                required
                rows={5}
                minLength={5}
                maxLength={1200}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Tell Madhav, Divyansh, and the admin team what we should build or fix..."
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0810] p-3.5 text-sm leading-relaxed text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={
                submitting ||
                isSuspended ||
                title.trim().length < 3 ||
                details.trim().length < 5
              }
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Sending to Admins...' : 'Submit Suggestion'}
            </button>
          </form>

          <section className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#14101C] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">
                Your Suggestions ({mySuggestions.length})
              </h2>
              <Clock className="h-4 w-4 text-[#A69BB3]" />
            </div>

            {mySuggestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0810]/60 py-10 px-4 text-center text-xs text-[#A69BB3]">
                No suggestions sent yet. Submit your first idea and track admin updates here!
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {mySuggestions.map((s) => {
                  const st = statusStyle(s.status);
                  return (
                    <div
                      key={s.id}
                      className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FFB156]">
                            {s.category}
                          </span>
                          <p className="mt-0.5 text-sm font-bold text-white">
                            {s.title}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onDeleteSuggestion(s.id)}
                          aria-label="Delete suggestion"
                          className="text-[#A69BB3] hover:text-rose-300 cursor-pointer shrink-0 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-[#D8CFE2] whitespace-pre-line leading-relaxed">
                        {s.details}
                      </p>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${st.tone}`}
                        >
                          {s.status === 'done' && (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {st.label}
                        </span>
                        <span className="text-[10px] text-[#A69BB3]">
                          {new Date(s.createdAtMs).toLocaleDateString()}
                        </span>
                      </div>

                      {s.adminReply && (
                        <div className="rounded-lg border border-[#FF2E7E]/30 bg-[#14101C] p-3 space-y-1">
                          <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#FF85C2]">
                            <MessageSquare className="h-3 w-3" />
                            Admin Reply{s.repliedBy ? ` · ${s.repliedBy}` : ''}
                          </p>
                          <p className="text-xs text-white leading-relaxed">
                            {s.adminReply}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
