import { Award, CheckCircle2, Lock } from 'lucide-react';
import {
  computeTierPercent,
  getPlayerLevel,
  isTierComplete,
  LEVELS,
  type PlayerProgressStats,
} from '../utils/levels';

interface LevelsViewProps {
  isSignedIn: boolean;
  stats: PlayerProgressStats;
  onRequireAuth: () => void;
}

const METRIC_LABELS: { key: keyof PlayerProgressStats; label: string; unit?: string }[] = [
  { key: 'matches', label: 'Matches' },
  { key: 'blogs', label: 'Crick Blogs' },
  { key: 'likes', label: 'Total Likes' },
  { key: 'friends', label: 'Friends' },
  { key: 'followers', label: 'Followers' },
  { key: 'teams', label: 'Teams' },
  { key: 'daysActive', label: 'Club Duration', unit: 'd' },
];

export default function LevelsView({
  isSignedIn,
  stats,
  onRequireAuth,
}: LevelsViewProps) {
  const { current, next, nextPercent } = getPlayerLevel(stats);

  return (
    <div className="space-y-8 pb-20 md:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="text-xs font-semibold text-[#FF4DC4]">
            10-Tier Real Progression Ladder
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            10 Cricket Levels
          </h1>
          <p className="mt-1.5 text-sm text-[#A69BB3]">
            Every level tracks big live targets across matches, Crick Blogs, total likes, friends, followers, teams, and club duration.
          </p>
        </div>
        {!isSignedIn && (
          <button
            type="button"
            onClick={onRequireAuth}
            className="h-10 rounded-lg px-4 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
          >
            Sign Up to Track Progress
          </button>
        )}
      </div>

      {/* Current Level Summary */}
      <div className="rounded-2xl border border-white/15 bg-[#14101C] p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#FFB156]">
              <Award className="h-4 w-4" />
              {isSignedIn ? `Current Rank · Level ${current.level} of 10` : 'Guest Preview · Level 1 of 10'}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
              {current.title}
            </h2>
            <p className="mt-1 text-sm text-[#A69BB3]">{current.tagline}</p>
          </div>

          <div className="min-w-[200px] rounded-xl border border-white/10 bg-[#0B0810] p-4">
            <p className="text-[11px] text-[#A69BB3]">
              {next ? `Progress to Lv ${next.level} (${next.title})` : 'Max Level Achieved'}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {isSignedIn ? `${nextPercent}%` : '0%'}
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full vice-gradient transition-all duration-300"
                style={{ width: `${isSignedIn ? nextPercent : 0}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 border-t border-white/[0.08] pt-5">
          {METRIC_LABELS.map((m) => (
            <div
              key={m.key}
              className="rounded-xl border border-white/[0.08] bg-[#0B0810] px-3 py-2.5"
            >
              <p className="text-[10px] text-[#A69BB3]">{m.label}</p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {isSignedIn ? stats[m.key] : 0}
                {m.unit ?? ''}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* All 10 Levels */}
      <div className="space-y-4">
        {LEVELS.map((tier) => {
          const unlocked = isSignedIn && isTierComplete(stats, tier);
          const pct = isSignedIn ? computeTierPercent(stats, tier) : tier.level === 1 ? 0 : 0;
          const isCurrent = isSignedIn && current.level === tier.level;

          return (
            <div
              key={tier.level}
              className={`rounded-2xl border p-6 transition-colors ${
                isCurrent
                  ? 'border-[#FF4DC4]/60 bg-[#191224]'
                  : unlocked
                  ? 'border-emerald-500/35 bg-[#14101C]'
                  : 'border-white/[0.08] bg-[#14101C]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold text-white border border-white/15"
                    style={{ backgroundColor: `${tier.accent}22`, color: tier.accent }}
                  >
                    L{tier.level}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-white">
                        {tier.title}
                      </h3>
                      {unlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isCurrent ? 'Current Level' : 'Unlocked'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-[#A69BB3]">
                          <Lock className="h-3 w-3" />
                          {pct}% complete
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#A69BB3]">{tier.tagline}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] text-[#D8CFE2]">
                  <span className="rounded-md border border-white/10 bg-[#0B0810] px-2.5 py-1">
                    Limit: <strong className="text-white">{tier.limits.maxTeams}</strong>
                  </span>
                  <span className="rounded-md border border-white/10 bg-[#0B0810] px-2.5 py-1">
                    Blogs: <strong className="text-white">{tier.limits.dailyBlogs}</strong>
                  </span>
                  <span className="rounded-md border border-white/10 bg-[#0B0810] px-2.5 py-1">
                    Perk: <strong className="text-[#FFB156]">{tier.limits.perk}</strong>
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {METRIC_LABELS.map((m) => {
                  const target = tier.targets[m.key];
                  const val = isSignedIn ? stats[m.key] : 0;
                  const ratio = target === 0 ? 100 : Math.min(100, Math.round((val / target) * 100));
                  const done = isSignedIn && val >= target;
                  return (
                    <div
                      key={m.key}
                      className="rounded-lg border border-white/[0.06] bg-[#0B0810] p-2.5"
                    >
                      <p className="text-[10px] text-[#A69BB3]">{m.label}</p>
                      <p
                        className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                          done ? 'text-emerald-300' : 'text-white'
                        }`}
                      >
                        {val}/{target}
                        {m.unit ?? ''}
                      </p>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full ${done ? 'bg-emerald-400' : 'vice-gradient'}`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
