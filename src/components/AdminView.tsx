import { useState } from 'react';
import {
  Ban,
  BarChart3,
  CheckCircle2,
  Lightbulb,
  Lock,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  BlogLikeDoc,
  BlogPost,
  FollowDoc,
  Match,
  PlayerProfile,
  ProfileLikeDoc,
  StaffRole,
  StaffRoleDoc,
  SuggestionDoc,
  SuggestionStatus,
  Team,
} from '../types';

interface AdminViewProps {
  myStaffTag: 'Creator & Admin' | 'Admin & Developer' | 'Developer';
  myUid: string;
  players: PlayerProfile[];
  staffRoles: StaffRoleDoc[];
  teams: Team[];
  matches: Match[];
  blogs: BlogPost[];
  blogLikes: BlogLikeDoc[];
  follows: FollowDoc[];
  profileLikes: ProfileLikeDoc[];
  suggestions: SuggestionDoc[];
  onToggleSuspend: (player: PlayerProfile, suspend: boolean, reason: string) => Promise<void>;
  onGrantStaffRole: (player: PlayerProfile, role: StaffRole) => Promise<void>;
  onRevokeStaffRole: (player: PlayerProfile) => Promise<void>;
  onDeleteBlog: (blogId: string) => Promise<void>;
  onDeleteMatch: (matchId: string) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<void>;
  onUpdateSuggestion: (
    suggestionId: string,
    status: SuggestionStatus,
    adminReply: string
  ) => Promise<void>;
  onDeleteSuggestion: (suggestionId: string) => Promise<void>;
  onLockAndExit: () => void;
}

export default function AdminView({
  myStaffTag,
  myUid,
  players,
  staffRoles,
  teams,
  matches,
  blogs,
  blogLikes,
  follows,
  profileLikes,
  suggestions,
  onToggleSuspend,
  onGrantStaffRole,
  onRevokeStaffRole,
  onDeleteBlog,
  onDeleteMatch,
  onDeleteTeam,
  onUpdateSuggestion,
  onDeleteSuggestion,
  onLockAndExit,
}: AdminViewProps) {
  const [section, setSection] = useState<
    'analytics' | 'users' | 'content' | 'suggestions'
  >('analytics');
  const [search, setSearch] = useState('');
  const [suspendReason, setSuspendReason] = useState('Community rule violation');
  const [suggestionFilter, setSuggestionFilter] = useState<'all' | SuggestionStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, SuggestionStatus>>({});

  const umpiresCount = players.filter((p) => p.isUmpire).length;
  const suspendedCount = players.filter((p) => p.suspended).length;
  const liveMatches = matches.filter((m) => m.status === 'live').length;
  const upcomingMatches = matches.filter((m) => m.status === 'upcoming').length;
  const completedMatches = matches.filter((m) => m.status === 'completed').length;
  const newSuggestionsCount = suggestions.filter((s) => s.status === 'new').length;

  const matchTypeCounts = matches.reduce<Record<string, number>>((acc, m) => {
    const key = m.matchType || 'Standard';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const filteredPlayers = players.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
      p.cricketId.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q)
    );
  });

  const filteredSuggestions = suggestions.filter((s) =>
    suggestionFilter === 'all' ? true : s.status === suggestionFilter
  );

  const staffForUid = (uid: string) => staffRoles.find((s) => s.uid === uid);

  return (
    <div className="space-y-8 pb-20 md:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF4DC4]">
            <ShieldCheck className="h-4 w-4" />
            {myStaffTag} Console
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Admin &amp; Developer Hub
          </h1>
          <p className="mt-1.5 text-sm text-[#A69BB3]">
            Live club analytics, role tags, account suspension, content moderation, and player Suggestions Inbox.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#14101C] border border-white/[0.08] p-1">
            {(
              [
                { id: 'analytics', label: 'Analytics' },
                { id: 'users', label: `Users (${players.length})` },
                { id: 'content', label: 'Moderation' },
                {
                  id: 'suggestions',
                  label:
                    newSuggestionsCount > 0
                      ? `Suggestions (${newSuggestionsCount} new)`
                      : `Suggestions (${suggestions.length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                  section === tab.id
                    ? 'bg-[#261D33] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onLockAndExit}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-medium text-[#D8CFE2] hover:border-[#FF2E7E]/60 hover:text-white cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            Lock &amp; Exit
          </button>
        </div>
      </div>

      {section === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5">
              <p className="text-xs text-[#A69BB3]">Total Registered Players</p>
              <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
                {players.length}
              </p>
              <p className="mt-1 text-xs text-[#FFB156]">
                {umpiresCount} umpires · {suspendedCount} suspended
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5">
              <p className="text-xs text-[#A69BB3]">Teams &amp; Matches</p>
              <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
                {teams.length} / {matches.length}
              </p>
              <p className="mt-1 text-xs text-[#FF5E9C]">
                {liveMatches} live · {upcomingMatches} upcoming · {completedMatches} done
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5">
              <p className="text-xs text-[#A69BB3]">Crick Blogs &amp; Likes</p>
              <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
                {blogs.length}
              </p>
              <p className="mt-1 text-xs text-[#FF4DC4]">
                {blogLikes.length} total blog likes
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5">
              <p className="text-xs text-[#A69BB3]">Suggestions &amp; Social</p>
              <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
                {suggestions.length}
              </p>
              <p className="mt-1 text-xs text-emerald-300">
                {newSuggestionsCount} new · {follows.length} follows · {profileLikes.length} likes
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-[#14101C] p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <BarChart3 className="h-4 w-4 text-[#FFB156]" />
                Match Types Breakdown
              </h2>
              {Object.keys(matchTypeCounts).length === 0 ? (
                <p className="mt-4 text-xs text-[#A69BB3]">No matches hosted yet.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {Object.entries(matchTypeCounts).map(([mode, count]) => {
                    const pct = Math.round((count / Math.max(1, matches.length)) * 100);
                    return (
                      <div key={mode}>
                        <div className="flex justify-between text-xs">
                          <span className="text-white font-medium">{mode}</span>
                          <span className="font-mono text-[#A69BB3]">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full vice-gradient"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#14101C] p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Users className="h-4 w-4 text-[#FF4DC4]" />
                Active Staff Tags
              </h2>
              <p className="mt-1 text-xs text-[#A69BB3]">
                Assign Admin &amp; Developer or Developer securely via Firebase Auth in the Users tab.
              </p>
              <div className="mt-4 space-y-2">
                {staffRoles.length === 0 ? (
                  <p className="text-xs text-[#A69BB3]">
                    Only the primary verified app owners hold Creator &amp; Admin access right now.
                  </p>
                ) : (
                  staffRoles.map((sr) => (
                    <div
                      key={sr.uid}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B0810] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-mono text-white truncate">
                        {sr.displayHandle}
                      </span>
                      <span className="rounded bg-[#FF2E7E]/25 px-2 py-0.5 font-semibold text-[#FF85C2]">
                        {sr.tag}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'users' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search players by name, Cricket ID, or city..."
              className="h-10 rounded-lg border border-white/10 bg-[#14101C] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
            />
            <input
              type="text"
              maxLength={160}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Default suspension reason"
              className="h-10 rounded-lg border border-white/10 bg-[#14101C] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
            />
          </div>

          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/10 bg-[#14101C]">
            {filteredPlayers.map((p) => {
              const sr = staffForUid(p.uid);
              const isMe = p.uid === myUid;
              return (
                <div
                  key={p.uid}
                  className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-white">
                        {p.firstName} {p.lastName}
                      </p>
                      {(sr?.tag || p.staffTag) && (
                        <span className="rounded bg-[#FF2E7E]/25 px-2 py-0.5 text-[10px] font-semibold text-[#FF85C2]">
                          {sr?.tag || p.staffTag}
                        </span>
                      )}
                      {p.isUmpire && (
                        <span className="rounded bg-[#FFB156]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FFB156]">
                          Umpire
                        </span>
                      )}
                      {p.suspended && (
                        <span className="inline-flex items-center gap-1 rounded bg-rose-600/25 px-2 py-0.5 text-[10px] font-semibold text-rose-200">
                          <ShieldAlert className="h-3 w-3" />
                          Suspended
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-[#A69BB3] truncate">
                      {p.cricketId}
                    </p>
                    <p className="text-[11px] text-[#A69BB3]">
                      {p.role} · {p.city}
                      {p.suspended && p.suspendReason ? ` · Reason: ${p.suspendReason}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!sr && (
                      <>
                        <button
                          type="button"
                          onClick={() => void onGrantStaffRole(p, 'admin_dev')}
                          className="h-8 rounded-lg border border-[#FF4DC4]/40 bg-[#FF4DC4]/10 px-2.5 text-[11px] font-semibold text-[#FF85C2] hover:bg-[#FF4DC4]/20 cursor-pointer"
                        >
                          Set Admin &amp; Dev
                        </button>
                        <button
                          type="button"
                          onClick={() => void onGrantStaffRole(p, 'developer')}
                          className="h-8 rounded-lg border border-violet-400/40 bg-violet-500/10 px-2.5 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20 cursor-pointer"
                        >
                          Set Developer
                        </button>
                      </>
                    )}
                    {sr && !isMe && (
                      <button
                        type="button"
                        onClick={() => void onRevokeStaffRole(p)}
                        className="h-8 rounded-lg border border-white/15 bg-[#1C1626] px-2.5 text-[11px] font-medium text-[#D8CFE2] hover:text-white cursor-pointer"
                      >
                        Revoke Tag
                      </button>
                    )}

                    {!isMe && (
                      <button
                        type="button"
                        onClick={() =>
                          void onToggleSuspend(p, !p.suspended, suspendReason)
                        }
                        className={`inline-flex h-8 items-center gap-1 rounded-lg border px-3 text-[11px] font-semibold cursor-pointer ${
                          p.suspended
                            ? 'border-emerald-500/45 bg-emerald-600/15 text-emerald-200 hover:bg-emerald-600/25'
                            : 'border-rose-500/45 bg-rose-600/15 text-rose-200 hover:bg-rose-600/25'
                        }`}
                      >
                        {p.suspended ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Unsuspend
                          </>
                        ) : (
                          <>
                            <Ban className="h-3.5 w-3.5" />
                            Suspend
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">
              Crick Blogs ({blogs.length})
            </h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {blogs.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0B0810] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{b.title}</p>
                    <p className="text-[10px] text-[#A69BB3] truncate">{b.authorName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteBlog(b.id)}
                    aria-label="Delete blog"
                    className="text-rose-300 hover:text-rose-200 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">
              Matches ({matches.length})
            </h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {matches.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0B0810] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{m.title}</p>
                    <p className="text-[10px] text-[#A69BB3] truncate">
                      {m.matchType || m.format} · {m.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteMatch(m.id)}
                    aria-label="Delete match"
                    className="text-rose-300 hover:text-rose-200 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">
              Teams ({teams.length})
            </h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {teams.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0B0810] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{t.name}</p>
                    <p className="font-mono text-[10px] text-[#A69BB3] truncate">
                      {t.joinCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteTeam(t.id)}
                    aria-label="Delete team"
                    className="text-rose-300 hover:text-rose-200 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'suggestions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[#FFB156]" />
              <h2 className="text-lg font-bold text-white">
                Player Suggestions Inbox ({suggestions.length})
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#14101C] p-1 text-xs">
              {(['all', 'new', 'reviewing', 'planned', 'done'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSuggestionFilter(f)}
                  className={`rounded-md px-3 py-1 font-medium capitalize cursor-pointer ${
                    suggestionFilter === f
                      ? 'bg-[#261D33] text-white'
                      : 'text-[#A69BB3] hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredSuggestions.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#14101C] p-10 text-center text-sm text-[#A69BB3]">
              No suggestions in this view yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredSuggestions.map((s) => {
                const draftStatus = statusDrafts[s.id] ?? s.status;
                const draftReply =
                  replyDrafts[s.id] !== undefined ? replyDrafts[s.id] : s.adminReply;
                return (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-white/10 bg-[#14101C] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded bg-[#FFB156]/15 px-2 py-0.5 font-semibold text-[#FFB156]">
                            {s.category}
                          </span>
                          <span className="font-semibold text-white">
                            {s.authorName}
                          </span>
                          <span className="font-mono text-[#A69BB3]">
                            {s.authorCricketId}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-base font-bold text-white">
                          {s.title}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => void onDeleteSuggestion(s.id)}
                        aria-label="Delete suggestion"
                        className="text-rose-300 hover:text-rose-200 cursor-pointer p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="text-sm text-[#D8CFE2] whitespace-pre-line leading-relaxed">
                      {s.details}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-white/[0.08]">
                      <select
                        value={draftStatus}
                        onChange={(e) =>
                          setStatusDrafts((prev) => ({
                            ...prev,
                            [s.id]: e.target.value as SuggestionStatus,
                          }))
                        }
                        className="h-10 rounded-lg border border-white/10 bg-[#0B0810] px-3 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                      >
                        <option value="new">New</option>
                        <option value="reviewing">Reviewing</option>
                        <option value="planned">Planned</option>
                        <option value="done">Done / Shipped</option>
                      </select>

                      <input
                        type="text"
                        maxLength={600}
                        value={draftReply}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [s.id]: e.target.value,
                          }))
                        }
                        placeholder="Write an admin reply visible to the player..."
                        className="h-10 flex-1 rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-xs text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateSuggestion(s.id, draftStatus, draftReply.trim())
                        }
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Save Update
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
