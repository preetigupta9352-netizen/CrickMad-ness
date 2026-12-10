import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ChatMessage,
  ChatThread,
  FriendRequestDoc,
  PlayerProfile,
} from '../types';
import { getInitials, gradientCss, makeFriendRequestId, uid as makeId } from '../utils/id';
import { isSafeDisplayImage } from '../utils/media';
import { assertNoBlockedMarkup } from '../utils/security';

interface ChatViewProps {
  isSignedIn: boolean;
  isStaff: boolean;
  profile: PlayerProfile | null;
  players: PlayerProfile[];
  adminPlayers: PlayerProfile[];
  friendRequests: FriendRequestDoc[];
  chatThreads: ChatThread[];
  initialTargetUid: string | null;
  onClearInitialTarget: () => void;
  onRequireAuth: () => void;
}

const QUICK_CHIPS = [
  '🏏 Let’s play a match!',
  '🔥 Great knock!',
  '6️⃣ Need 1 more player',
  '👏 Well bowled',
];

function formatChatTime(ms: number): string {
  if (!ms) return '';
  try {
    return new Date(ms).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function ChatView({
  isSignedIn,
  isStaff,
  profile,
  players,
  adminPlayers,
  friendRequests,
  chatThreads,
  initialTargetUid,
  onClearInitialTarget,
  onRequireAuth,
}: ChatViewProps) {
  const [selectedPeerUid, setSelectedPeerUid] = useState<string | null>(
    initialTargetUid
  );
  const [search, setSearch] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const myUid = profile?.uid ?? '';
  const isSuspended = Boolean(profile?.suspended && !isStaff);

  useEffect(() => {
    if (initialTargetUid) {
      setSelectedPeerUid(initialTargetUid);
      onClearInitialTarget();
    }
  }, [initialTargetUid, onClearInitialTarget]);

  // Combine discoverable players + adminPlayers uniquely
  const allKnownPlayers = useMemo(() => {
    const map = new Map<string, PlayerProfile>();
    for (const p of adminPlayers) {
      if (p.uid && p.uid !== myUid) map.set(p.uid, p);
    }
    for (const p of players) {
      if (p.uid && p.uid !== myUid && !map.has(p.uid)) map.set(p.uid, p);
    }
    return [...map.values()];
  }, [adminPlayers, players, myUid]);

  // Real Admin Accounts list (Creator & Admin, Admin & Developer, Developer)
  const adminRoster = useMemo(() => {
    const list = allKnownPlayers.filter(
      (p) =>
        p.staffTag === 'Creator & Admin' ||
        p.staffTag === 'Admin & Developer' ||
        p.staffTag === 'Developer'
    );
    // Prioritize Creator & Admin first
    return list.sort((a, b) => {
      const rank = (t?: string) =>
        t === 'Creator & Admin' ? 0 : t === 'Admin & Developer' ? 1 : 2;
      return rank(a.staffTag) - rank(b.staffTag);
    });
  }, [allKnownPlayers]);

  const hasMadhavLive = adminRoster.some(
    (p) =>
      p.stateNumberKey === 'in_up_18' ||
      p.firstName.toLowerCase() === 'madhav'
  );
  const hasDivyanshLive = adminRoster.some(
    (p) =>
      p.stateNumberKey === 'in_up_5' ||
      p.firstName.toLowerCase() === 'divyansh'
  );

  // Accepted friends UIDs
  const friendUids = useMemo(() => {
    const set = new Set<string>();
    for (const r of friendRequests) {
      if (r.status === 'accepted') {
        const other = r.fromUid === myUid ? r.toUid : r.fromUid;
        if (other && other !== myUid) set.add(other);
      }
    }
    return set;
  }, [friendRequests, myUid]);

  const nonAdminPeers = useMemo(() => {
    const adminSet = new Set(adminRoster.map((a) => a.uid));
    const list = allKnownPlayers.filter((p) => !adminSet.has(p.uid));
    // Sort friends first, then others
    return list.sort((a, b) => {
      const af = friendUids.has(a.uid) ? 0 : 1;
      const bf = friendUids.has(b.uid) ? 0 : 1;
      if (af !== bf) return af - bf;
      return a.firstName.localeCompare(b.firstName);
    });
  }, [allKnownPlayers, adminRoster, friendUids]);

  const q = search.trim().toLowerCase();
  const matchesFilter = (p: PlayerProfile) =>
    !q ||
    `${p.firstName} ${p.lastName} ${p.cricketId} ${p.staffTag || ''} ${p.city}`
      .toLowerCase()
      .includes(q);

  const selectedPeer = useMemo(() => {
    if (!selectedPeerUid) return null;
    const found = allKnownPlayers.find((p) => p.uid === selectedPeerUid);
    if (found) return found;
    const thread = chatThreads.find((t) =>
      t.participants.includes(selectedPeerUid)
    );
    if (!thread) return null;
    return {
      uid: selectedPeerUid,
      firstName: thread.participantNames[selectedPeerUid] || 'Player',
      lastName: '',
      adjective: '',
      cricketId: thread.participantCricketIds[selectedPeerUid] || '',
      cricketIdLower: '',
      idStyle: 'compact' as const,
      role: 'All-Rounder' as const,
      city: '',
      bio: '',
      themeStart: '#FF2E7E',
      themeMid: '#FF6B35',
      themeEnd: '#8A2EFF',
      themeAngle: 135,
      isDiscoverable: true,
      staffTag: (thread.participantStaffTags?.[selectedPeerUid] || '') as PlayerProfile['staffTag'],
    } satisfies PlayerProfile;
  }, [selectedPeerUid, allKnownPlayers, chatThreads]);

  const activeChatId =
    myUid && selectedPeerUid && myUid !== selectedPeerUid
      ? makeFriendRequestId(myUid, selectedPeerUid)
      : null;

  const activeThread = useMemo(
    () => (activeChatId ? chatThreads.find((t) => t.id === activeChatId) : undefined),
    [activeChatId, chatThreads]
  );

  // Real-time messages subscription
  useEffect(() => {
    if (!isSignedIn || !activeChatId || !activeThread) {
      setMessages([]);
      return;
    }
    const qMsgs = query(
      collection(db, 'chats', activeChatId, 'messages'),
      limit(150)
    );
    const unsub = onSnapshot(
      qMsgs,
      (snap) => {
        const list: ChatMessage[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        list.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
        setMessages(list);
      },
      () => {}
    );
    return unsub;
  }, [isSignedIn, activeChatId, activeThread]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeChatId]);

  if (!isSignedIn || !profile) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14101C] p-10 sm:p-14 text-center my-6">
        <MessageCircle className="mx-auto h-8 w-8 text-[#FF5E9C]" />
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-white">
          Sign in to open CrickMad-ness Live Chat
        </h1>
        <p className="mt-2 mx-auto max-w-md text-sm text-[#A69BB3]">
          Message club Admin Accounts, captains, umpires, and teammates in real time.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="mt-6 h-11 rounded-lg px-6 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
        >
          Sign In &amp; Claim Cricket ID
        </button>
      </div>
    );
  }

  const sendMessageText = async (rawText: string) => {
    if (!selectedPeer || !activeChatId || isSuspended || sending) return;
    const text = rawText.trim().slice(0, 600);
    if (!text) return;
    const blocked = assertNoBlockedMarkup([text]);
    if (blocked) return;

    const myName = `${profile.firstName} ${profile.lastName}`.trim();
    const peerName = `${selectedPeer.firstName} ${selectedPeer.lastName}`.trim();
    const participants = [myUid, selectedPeer.uid].sort();
    const now = Date.now();
    const msgId = makeId('msg');

    setSending(true);
    try {
      const chatRef = doc(db, 'chats', activeChatId);
      const threadPayload = {
        participantNames: {
          [myUid]: myName,
          [selectedPeer.uid]: peerName || 'Player',
        },
        participantCricketIds: {
          [myUid]: profile.cricketId,
          [selectedPeer.uid]: selectedPeer.cricketId || selectedPeer.uid,
        },
        participantStaffTags: {
          [myUid]: profile.staffTag || '',
          [selectedPeer.uid]: selectedPeer.staffTag || '',
        },
        lastMessage: text,
        lastSenderUid: myUid,
        updatedAtMs: now,
        updatedAt: serverTimestamp(),
      };

      if (!activeThread) {
        await setDoc(chatRef, {
          participants,
          ...threadPayload,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(chatRef, threadPayload);
      }

      await setDoc(doc(db, 'chats', activeChatId, 'messages', msgId), {
        chatId: activeChatId,
        senderUid: myUid,
        senderName: myName,
        senderCricketId: profile.cricketId,
        senderStaffTag: profile.staffTag || '',
        text,
        createdAtMs: now,
        createdAt: serverTimestamp(),
      });

      setDraft('');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chats/${activeChatId}`);
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessageText(draft);
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!activeChatId) return;
    try {
      await deleteDoc(doc(db, 'chats', activeChatId, 'messages', msgId));
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `chats/${activeChatId}/messages/${msgId}`
      );
    }
  };

  const threadForPeer = (uid: string) =>
    chatThreads.find((t) => t.participants.includes(uid));

  const renderPeerButton = (p: PlayerProfile, isAdminCard = false) => {
    const name = `${p.firstName} ${p.lastName}`.trim();
    const isSelected = selectedPeerUid === p.uid;
    const thread = threadForPeer(p.uid);
    const badge =
      p.countryCode && p.stateCode && p.jerseyNumber
        ? `${p.countryCode}-${p.stateCode} #${String(p.jerseyNumber).padStart(2, '0')}`
        : '';

    return (
      <button
        key={p.uid}
        type="button"
        onClick={() => setSelectedPeerUid(p.uid)}
        className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
          isSelected
            ? 'border-[#FF2E7E] bg-[#FF2E7E]/15'
            : isAdminCard
            ? 'border-[#FFB156]/30 bg-[#0B0810] hover:border-[#FFB156]'
            : 'border-white/[0.06] bg-[#0B0810] hover:border-white/25'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {p.avatarUrl && isSafeDisplayImage(p.avatarUrl) ? (
            <img
              src={p.avatarUrl}
              alt={name}
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/25"
            />
          ) : (
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-xs font-bold text-white"
              style={{
                backgroundImage: gradientCss(
                  p.themeStart,
                  p.themeMid || p.themeStart,
                  p.themeEnd,
                  p.themeAngle || 135
                ),
              }}
            >
              {getInitials(name)}
            </div>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-xs font-bold text-white">{name}</span>
              {p.staffTag && (
                <span className="inline-flex items-center gap-0.5 rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 text-[9px] font-bold text-[#FF85C2]">
                  <Crown className="h-2.5 w-2.5" />
                  {p.staffTag}
                </span>
              )}
              {badge && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-[#FFB156]">
                  {badge}
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-[#A69BB3]">
              {thread?.lastMessage
                ? thread.lastMessage
                : p.cricketId}
            </p>
          </div>
        </div>
        {thread?.updatedAtMs && (
          <span className="shrink-0 font-mono text-[10px] text-[#A69BB3]">
            {formatChatTime(thread.updatedAtMs)}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6 pb-20 md:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Club Chat &amp; Admin Desk
          </h1>
          <p className="mt-1.5 text-sm text-[#A69BB3]">
            Live 1-on-1 messaging — Admin Accounts are pinned at the top for direct help, match requests, and community updates.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#FFB156]/35 bg-[#14101C] px-3 py-1.5 text-xs font-semibold text-[#FFB156]">
          <ShieldCheck className="h-4 w-4" />
          {adminRoster.length} Admin Account{adminRoster.length === 1 ? '' : 's'} Listed
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[540px]">
        {/* Left Roster: Admin Accounts Pinned + Friends & Players */}
        <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#14101C] p-4 flex flex-col gap-4 max-h-[680px] overflow-y-auto">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A69BB3]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Admins, friends, Cricket ID..."
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] pl-9 pr-3 text-xs text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
            />
          </div>

          {/* Pinned Admin Accounts Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#FFB156]">
              <span className="inline-flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5" />
                Admin Accounts
              </span>
              <span className="font-mono">{adminRoster.length} Active</span>
            </div>

            {adminRoster.filter(matchesFilter).map((admin) =>
              renderPeerButton(admin, true)
            )}

            {/* Official Founder directory cards if not yet signed in / registered */}
            {!hasMadhavLive &&
              (!q || 'madhav meerut in-up #18 creator admin'.includes(q)) && (
                <div className="rounded-xl border border-white/10 bg-[#0B0810]/70 p-3 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-white flex items-center gap-1.5">
                      Madhav
                      <span className="rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 text-[9px] text-[#FF85C2]">
                        Creator &amp; Admin
                      </span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-[#FFB156]">
                        IN-UP #18
                      </span>
                    </p>
                    <p className="text-[11px] text-[#A69BB3]">
                      Meerut · Founder slot awaits sign-in
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-white/10 px-2 py-1 text-[10px] text-[#A69BB3]">
                    Founder
                  </span>
                </div>
              )}

            {!hasDivyanshLive &&
              (!q || 'divyansh ghaziabad in-up #05 creator admin'.includes(q)) && (
                <div className="rounded-xl border border-white/10 bg-[#0B0810]/70 p-3 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-white flex items-center gap-1.5">
                      Divyansh
                      <span className="rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 text-[9px] text-[#FF85C2]">
                        Creator &amp; Admin
                      </span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-[#FFB156]">
                        IN-UP #05
                      </span>
                    </p>
                    <p className="text-[11px] text-[#A69BB3]">
                      Ghaziabad · Co-Admin slot awaits sign-in
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-white/10 px-2 py-1 text-[10px] text-[#A69BB3]">
                    Co-Admin
                  </span>
                </div>
              )}
          </div>

          {/* Friends & Players List */}
          <div className="space-y-2 pt-2 border-t border-white/[0.08]">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#A69BB3]">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Friends &amp; Players
              </span>
              <span className="font-mono">{nonAdminPeers.length}</span>
            </div>

            {nonAdminPeers.filter(matchesFilter).length === 0 ? (
              <p className="text-xs text-[#A69BB3] py-4 text-center">
                No other players found matching your search.
              </p>
            ) : (
              <div className="space-y-2">
                {nonAdminPeers.filter(matchesFilter).map((p) => renderPeerButton(p))}
              </div>
            )}
          </div>
        </aside>

        {/* Right Conversation Pane */}
        <section className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#14101C] flex flex-col overflow-hidden max-h-[680px]">
          {!selectedPeer ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <Sparkles className="h-10 w-10 text-[#FF5E9C]" />
              <h2 className="mt-4 text-xl font-bold text-white">
                Select an Admin or Player to Chat
              </h2>
              <p className="mt-1.5 max-w-sm text-xs text-[#A69BB3]">
                Pick any pinned Admin Account on the left or any teammate to start a real-time 1-on-1 chat.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-3.5 bg-[#0B0810]/60">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedPeer.avatarUrl && isSafeDisplayImage(selectedPeer.avatarUrl) ? (
                    <img
                      src={selectedPeer.avatarUrl}
                      alt={selectedPeer.firstName}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full font-display text-xs font-bold text-white"
                      style={{
                        backgroundImage: gradientCss(
                          selectedPeer.themeStart,
                          selectedPeer.themeMid || selectedPeer.themeStart,
                          selectedPeer.themeEnd,
                          selectedPeer.themeAngle || 135
                        ),
                      }}
                    >
                      {getInitials(`${selectedPeer.firstName} ${selectedPeer.lastName}`)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-white truncate">
                        {selectedPeer.firstName} {selectedPeer.lastName}
                      </p>
                      {selectedPeer.staffTag && (
                        <span className="rounded bg-[#FF2E7E]/25 px-2 py-0.5 text-[10px] font-semibold text-[#FF85C2]">
                          {selectedPeer.staffTag}
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-[#FFB156] truncate">
                      {selectedPeer.cricketId}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-emerald-300 font-medium shrink-0">
                  Live Sync
                </span>
              </div>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#A69BB3]">
                    Say hello to <strong className="text-white">{selectedPeer.firstName}</strong>! Messages sync live across devices.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderUid === myUid;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`group relative max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                            isMine
                              ? 'vice-gradient text-white rounded-br-sm'
                              : 'border border-white/10 bg-[#0B0810] text-[#EAE3F2] rounded-bl-sm'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {m.text}
                          </p>
                          <div className="mt-1 flex items-center justify-end gap-2 text-[10px] opacity-75">
                            <span>{formatChatTime(m.createdAtMs)}</span>
                            {(isMine || isStaff) && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteMessage(m.id)}
                                aria-label="Delete message"
                                className="hover:text-rose-200 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={endRef} />
              </div>

              {/* Quick Cricket Chips + Input */}
              <div className="border-t border-white/[0.08] p-4 space-y-2.5 bg-[#0B0810]/60">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {QUICK_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={sending || isSuspended}
                      onClick={() => void sendMessageText(chip)}
                      className="rounded-lg border border-white/10 bg-[#14101C] px-2.5 py-1 text-[11px] text-[#D8CFE2] hover:border-[#FFB156] hover:text-white whitespace-nowrap cursor-pointer disabled:opacity-40"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSend} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={600}
                    value={draft}
                    disabled={isSuspended}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${selectedPeer.firstName}...`}
                    className="h-11 flex-1 rounded-xl border border-white/10 bg-[#14101C] px-4 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim() || isSuspended}
                    className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    Send
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
