import { useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  MessageCircle,
  Search,
  Send,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  FollowDoc,
  FriendRequestDoc,
  PlayerProfile,
  ProfileLikeDoc,
} from '../types';
import { getInitials, gradientCss, normalizeExternalCricketId } from '../utils/id';

interface FriendsViewProps {
  isSignedIn: boolean;
  profile: PlayerProfile | null;
  players: PlayerProfile[];
  friendRequests: FriendRequestDoc[];
  follows: FollowDoc[];
  profileLikes: ProfileLikeDoc[];
  onSendRequestByProfile: (target: PlayerProfile) => Promise<void>;
  onSendRequestByCricketId: (cricketId: string) => Promise<void>;
  onRespondRequest: (requestId: string, status: 'accepted' | 'declined') => Promise<void>;
  onDeleteRequest: (requestId: string) => Promise<void>;
  onToggleFollow: (target: {
    uid: string;
    name: string;
    cricketId: string;
  }) => Promise<void>;
  onToggleProfileLike: (target: {
    uid: string;
    name: string;
    cricketId: string;
  }) => Promise<void>;
  onChallengeFriend: () => void;
  onMessagePlayer?: (targetUid: string) => void;
  onCopy: (text: string, label?: string) => void;
  onRequireProfile: () => void;
}

type FriendTab = 'all' | 'requests' | 'discover' | 'sent';

export default function FriendsView({
  isSignedIn,
  profile,
  players,
  friendRequests,
  follows,
  profileLikes,
  onSendRequestByProfile,
  onSendRequestByCricketId,
  onRespondRequest,
  onDeleteRequest,
  onToggleFollow,
  onToggleProfileLike,
  onChallengeFriend,
  onMessagePlayer,
  onCopy,
  onRequireProfile,
}: FriendsViewProps) {
  const [tab, setTab] = useState<FriendTab>('all');
  const [search, setSearch] = useState('');
  const [directId, setDirectId] = useState('');
  const [sendingDirect, setSendingDirect] = useState(false);

  if (!isSignedIn) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14101C] p-10 sm:p-14 text-center my-6">
        <Users className="mx-auto h-8 w-8 text-[#FFB156]" />
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-white">
          Sign in to add real friends
        </h1>
        <p className="mt-2 mx-auto max-w-md text-sm text-[#A69BB3]">
          Search registered players, send requests by{' '}
          <span className="font-mono text-xs text-[#FFB156]">@Cricket.Lover@App</span>{' '}
          ID, and draft friends into your squads.
        </p>
        <button
          type="button"
          onClick={onRequireProfile}
          className="mt-6 h-11 rounded-lg px-6 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const myUid = profile?.uid ?? '';
  const accepted = friendRequests.filter((r) => r.status === 'accepted');
  const incoming = friendRequests.filter(
    (r) => r.status === 'pending' && r.toUid === myUid
  );
  const outgoing = friendRequests.filter(
    (r) => r.status === 'pending' && r.fromUid === myUid
  );

  const connectedUids = new Set<string>([myUid]);
  for (const r of friendRequests) {
    if (r.status === 'pending' || r.status === 'accepted') {
      connectedUids.add(r.fromUid);
      connectedUids.add(r.toUid);
    }
  }

  const discoverPlayers = players.filter((p) => !connectedUids.has(p.uid));

  const q = search.trim().toLowerCase();
  const filterText = (str: string) => !q || str.toLowerCase().includes(q);

  const handleDirectAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireProfile();
      return;
    }
    const normalized = normalizeExternalCricketId(directId);
    if (!normalized || sendingDirect) return;
    setSendingDirect(true);
    try {
      await onSendRequestByCricketId(normalized);
      setDirectId('');
    } finally {
      setSendingDirect(false);
    }
  };

  return (
    <div className="space-y-8 pb-20 md:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Friends & Requests
          </h1>
          <p className="mt-1.5 text-sm text-[#A69BB3]">
            Connect with real players using their{' '}
            <span className="font-mono text-[#FFB156]">@Cricket.Lover@App</span> ID.
          </p>
        </div>
        {profile && (
          <button
            type="button"
            onClick={() => onCopy(profile.cricketId, 'Your Cricket ID copied')}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#14101C] px-4 text-xs font-semibold text-white hover:border-[#FF2E7E] cursor-pointer whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy My ID
          </button>
        )}
      </div>

      {/* Add friend by exact @Cricket.Lover@App ID */}
      <form
        onSubmit={handleDirectAdd}
        className="rounded-2xl border border-white/10 bg-[#14101C] p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
      >
        <div className="flex-1 min-w-0">
          <label htmlFor="direct-cricket-id" className="sr-only">
            Add friend by Cricket ID
          </label>
          <input
            id="direct-cricket-id"
            type="text"
            value={directId}
            onChange={(e) => setDirectId(e.target.value)}
            placeholder="Enter exact player ID (e.g. ShadyAaravSharma@Cricket.Lover@App)"
            className="h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 font-mono text-xs sm:text-sm text-white placeholder:font-sans placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!directId.trim() || sendingDirect}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          <Send className="h-4 w-4" />
          {sendingDirect ? 'Sending...' : 'Send Request'}
        </button>
      </form>

      {/* Incoming request banner when on Friends tab */}
      {tab === 'all' && incoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-white">
            Incoming Requests ({incoming.length})
          </h2>
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-[#FF2E7E]/30 bg-[#14101C]">
            {incoming.map((req) => (
              <div
                key={req.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-white"
                    style={{
                      backgroundImage: gradientCss(
                        req.fromThemeStart,
                        req.fromThemeStart,
                        req.fromThemeEnd,
                        130
                      ),
                    }}
                  >
                    {getInitials(req.fromName)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {req.fromName}
                      <span className="ml-2 text-xs font-normal text-[#A69BB3]">
                        · {req.fromRole}
                      </span>
                    </p>
                    <p className="font-mono text-xs text-[#FFB156] truncate">
                      {req.fromCricketId}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void onRespondRequest(req.id, 'accepted')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => void onRespondRequest(req.id, 'declined')}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/10 px-3 text-xs font-medium text-[#A69BB3] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sub-navigation + Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#14101C] p-1 overflow-x-auto">
          {(
            [
              { id: 'all', label: `Friends (${accepted.length})` },
              { id: 'requests', label: `Requests (${incoming.length})` },
              { id: 'discover', label: `Discover (${discoverPlayers.length})` },
              { id: 'sent', label: `Sent (${outgoing.length})` },
            ] as { id: FriendTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                tab === item.id
                  ? 'bg-[#261D33] text-white'
                  : 'text-[#A69BB3] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A69BB3]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, role, ID..."
            className="h-10 w-full rounded-lg border border-white/10 bg-[#14101C] pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
          />
        </div>
      </div>

      {/* Tab 1: Friends */}
      {tab === 'all' && (
        accepted.filter((r) => {
          const otherName = r.fromUid === myUid ? r.toName : r.fromName;
          const otherId = r.fromUid === myUid ? r.toCricketId : r.fromCricketId;
          return filterText(`${otherName} ${otherId}`);
        }).length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-10 text-center">
            <p className="text-base font-semibold text-white">No friends added yet</p>
            <p className="mt-1 text-sm text-[#A69BB3]">
              Share your <span className="font-mono text-[#FFB156]">@Cricket.Lover@App</span> ID with teammates or check the Discover tab.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#14101C]">
            {accepted
              .filter((r) => {
                const otherName = r.fromUid === myUid ? r.toName : r.fromName;
                const otherId = r.fromUid === myUid ? r.toCricketId : r.fromCricketId;
                return filterText(`${otherName} ${otherId}`);
              })
              .map((req) => {
                const isSender = req.fromUid === myUid;
                const name = isSender ? req.toName : req.fromName;
                const cricketId = isSender ? req.toCricketId : req.fromCricketId;
                const role = isSender ? req.toRole : req.fromRole;
                const start = isSender ? req.toThemeStart : req.fromThemeStart;
                const end = isSender ? req.toThemeEnd : req.fromThemeEnd;
                return (
                  <div
                    key={req.id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-white"
                        style={{
                          backgroundImage: gradientCss(start, start, end, 130),
                        }}
                      >
                        {getInitials(name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-bold text-white truncate">
                          {name}
                          <span className="ml-2 text-xs font-normal text-[#A69BB3]">
                            · {role}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() => onCopy(cricketId, 'Player ID copied')}
                          className="font-mono text-xs text-[#FFB156] hover:underline break-all cursor-pointer text-left"
                        >
                          {cricketId}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {onMessagePlayer && (
                        <button
                          type="button"
                          onClick={() => onMessagePlayer(isSender ? req.toUid : req.fromUid)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-semibold text-white hover:border-[#FFB156] cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[#FFB156]" />
                          Chat
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onChallengeFriend}
                        className="h-9 rounded-lg px-3.5 text-xs font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
                      >
                        Host Match
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteRequest(req.id)}
                        aria-label={`Remove ${name}`}
                        title="Remove friend"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#A69BB3] hover:text-rose-400 cursor-pointer"
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )
      )}

      {/* Tab 2: Incoming Requests */}
      {tab === 'requests' && (
        incoming.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-10 text-center">
            <p className="text-base font-semibold text-white">No pending requests</p>
            <p className="mt-1 text-sm text-[#A69BB3]">
              Incoming requests from real players will show up here live.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#14101C]">
            {incoming.map((req) => (
              <div
                key={req.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
              >
                <div className="min-w-0">
                  <p className="text-base font-bold text-white truncate">
                    {req.fromName}
                    <span className="ml-2 text-xs font-normal text-[#A69BB3]">
                      · {req.fromRole}
                    </span>
                  </p>
                  <p className="font-mono text-xs text-[#FFB156] break-all">
                    {req.fromCricketId}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void onRespondRequest(req.id, 'accepted')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => void onRespondRequest(req.id, 'declined')}
                    className="h-9 rounded-lg border border-white/10 px-3 text-xs font-medium text-[#A69BB3] hover:text-white cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Tab 3: Discover Real Players */}
      {tab === 'discover' && (
        discoverPlayers.filter((p) =>
          filterText(`${p.firstName} ${p.lastName} ${p.adjective} ${p.cricketId} ${p.role} ${p.city}`)
        ).length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-10 text-center">
            <p className="text-base font-semibold text-white">No other players yet</p>
            <p className="mt-1 text-sm text-[#A69BB3]">
              Share the app link with your friends so they can sign in and claim their{' '}
              <span className="font-mono text-[#FFB156]">@Cricket.Lover@App</span> ID.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#14101C]">
            {discoverPlayers
              .filter((p) =>
                filterText(
                  `${p.firstName} ${p.lastName} ${p.adjective} ${p.cricketId} ${p.role} ${p.city}`
                )
              )
              .map((person) => {
                const fullName = `${person.firstName} ${person.lastName}`;
                const followerCnt = follows.filter((f) => f.targetUid === person.uid).length;
                const followingMe = follows.some(
                  (f) => f.followerUid === myUid && f.targetUid === person.uid
                );
                const likeCnt = profileLikes.filter((l) => l.targetUid === person.uid).length;
                const likedByMe = profileLikes.some(
                  (l) => l.likerUid === myUid && l.targetUid === person.uid
                );
                return (
                  <div
                    key={person.uid}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-white"
                        style={{
                          backgroundImage: gradientCss(
                            person.themeStart,
                            person.themeMid,
                            person.themeEnd,
                            person.themeAngle
                          ),
                        }}
                      >
                        {getInitials(fullName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-base font-bold text-white truncate">
                            {fullName}
                          </p>
                          {person.staffTag && (
                            <span className="rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#FF85C2]">
                              {person.staffTag}
                            </span>
                          )}
                          <span className="text-xs font-normal text-[#A69BB3]">
                            · {person.adjective} · {person.role} · {person.city}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-[#FFB156] break-all">
                          {person.cricketId}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#A69BB3]">
                          {followerCnt} follower{followerCnt === 1 ? '' : 's'} · {likeCnt} profile like{likeCnt === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (!profile) {
                            onRequireProfile();
                            return;
                          }
                          void onToggleProfileLike({
                            uid: person.uid,
                            name: fullName,
                            cricketId: person.cricketId,
                          });
                        }}
                        className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                          likedByMe
                            ? 'border-[#FF2E7E]/60 bg-[#FF2E7E]/20 text-[#FF85C2]'
                            : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E]'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${likedByMe ? 'fill-current' : ''}`} />
                        {likeCnt}
                      </button>
                      {onMessagePlayer && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!profile) {
                              onRequireProfile();
                              return;
                            }
                            onMessagePlayer(person.uid);
                          }}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-white/15 bg-[#1C1626] px-2.5 text-xs font-semibold text-white hover:border-[#FFB156] cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[#FFB156]" />
                          Chat
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (!profile) {
                            onRequireProfile();
                            return;
                          }
                          void onToggleFollow({
                            uid: person.uid,
                            name: fullName,
                            cricketId: person.cricketId,
                          });
                        }}
                        className={`h-9 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                          followingMe
                            ? 'border-[#FFB156]/50 bg-[#FFB156]/15 text-[#FFB156]'
                            : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FFB156]'
                        }`}
                      >
                        {followingMe ? 'Following' : 'Follow'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!profile) {
                            onRequireProfile();
                            return;
                          }
                          void onSendRequestByProfile(person);
                        }}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer whitespace-nowrap"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Add Friend
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )
      )}

      {/* Tab 4: Sent Requests */}
      {tab === 'sent' && (
        outgoing.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-10 text-center">
            <p className="text-base font-semibold text-white">No outgoing requests</p>
            <p className="mt-1 text-sm text-[#A69BB3]">
              Send a request by typing a player&apos;s exact Cricket ID above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#14101C]">
            {outgoing.map((req) => (
              <div
                key={req.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
              >
                <div className="min-w-0">
                  <p className="text-base font-bold text-white truncate">
                    {req.toName}
                    <span className="ml-2 text-xs font-normal text-[#A69BB3]">
                      · {req.toRole}
                    </span>
                  </p>
                  <p className="font-mono text-xs text-[#FFB156] break-all">
                    {req.toCricketId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteRequest(req.id)}
                  className="h-9 shrink-0 rounded-lg border border-white/15 bg-[#1C1626] px-3.5 text-xs font-medium text-[#A69BB3] hover:text-white cursor-pointer"
                >
                  Cancel Request
                </button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
