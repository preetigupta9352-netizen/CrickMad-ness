import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  or,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import Navbar from './components/Navbar';
import AccountModal from './components/AccountModal';
import HomeView from './components/HomeView';
import TeamsView from './components/TeamsView';
import MatchesView from './components/MatchesView';
import FriendsView from './components/FriendsView';
import AboutView from './components/AboutView';
import BlogsView from './components/BlogsView';
import LevelsView from './components/LevelsView';
import ChatView from './components/ChatView';
import SuggestionsView from './components/SuggestionsView';
import AdminView from './components/AdminView';
import AdminPasskeyGate from './components/AdminPasskeyGate';
import RefusedToConnect from './components/RefusedToConnect';
import OfflineIndicator from './components/OfflineIndicator';
import LogoBallPhysics, { type BallPhase } from './components/LogoBallPhysics';
import { isSafeDisplayImage, isSafeDisplayVideo } from './utils/media';
import { assertNoBlockedMarkup, shouldRefuseConnection } from './utils/security';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  AppTab,
  BattingStyle,
  BlogCategory,
  BlogLikeDoc,
  BlogPost,
  BlogSaveDoc,
  BowlingStyle,
  ChatThread,
  DismissalType,
  FollowDoc,
  FriendRequestDoc,
  IdStyle,
  KitPatternId,
  Match,
  MatchFormat,
  MatchLineupPlayer,
  MatchMedia,
  MatchType,
  PlayerProfile,
  PlayerRole,
  ProfileLikeDoc,
  StaffRole,
  StaffRoleDoc,
  SuggestionCategory,
  SuggestionDoc,
  SuggestionStatus,
  Team,
  TeamMember,
  TeamPosition,
  ThemeSpec,
  UmpireDecision,
  UmpireLevel,
  UmpireSignal,
} from './types';
import {
  buildCricketId,
  makeFriendRequestId,
  makeJoinCode,
  PRESET_THEMES,
  uid as makeId,
} from './utils/id';
import { getPlayerLevel, type PlayerProgressStats } from './utils/levels';
import {
  normalizeTeamName,
  OFFICIAL_TEAM_ID,
  OFFICIAL_TEAM_NAME,
} from './utils/positions';
import {
  buildStateNumberKey,
  canEmailClaimReservedNumber,
  formatStateNumberBadge,
} from './utils/regions';

const CORE_ADMIN_EMAILS = new Set([
  'preetigupta9352@gmail.com',
  'divyanshsm1246@gmail.com',
]);
const MADHAV_SINGLE_CLAIM_EMAIL = 'madhav-admin-bambrolistan-aura-wwww@gmail.com';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [myStaffRole, setMyStaffRole] = useState<StaffRoleDoc | null>(null);
  const [staffRoles, setStaffRoles] = useState<StaffRoleDoc[]>([]);
  const [madhavClaimActive, setMadhavClaimActive] = useState(false);
  const [tabSessionId] = useState<string>(() => makeId('adm_sess'));
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [connectionRefused, setConnectionRefused] = useState<boolean>(() =>
    shouldRefuseConnection()
  );

  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [adminPlayers, setAdminPlayers] = useState<PlayerProfile[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<TeamMember[]>([]);
  const [customThemes, setCustomThemes] = useState<ThemeSpec[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequestDoc[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [blogLikes, setBlogLikes] = useState<BlogLikeDoc[]>([]);
  const [blogSaves, setBlogSaves] = useState<BlogSaveDoc[]>([]);
  const [follows, setFollows] = useState<FollowDoc[]>([]);
  const [profileLikes, setProfileLikes] = useState<ProfileLikeDoc[]>([]);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [chatTargetUid, setChatTargetUid] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestionDoc[]>([]);

  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [activeMatchDecisions, setActiveMatchDecisions] = useState<UmpireDecision[]>([]);
  const [activeMatchMedia, setActiveMatchMedia] = useState<MatchMedia[]>([]);
  const [prefillMatchTeamId, setPrefillMatchTeamId] = useState<string | null>(null);

  // Draggable & throwable navbar logo ball physics state
  const [logoSlotEl, setLogoSlotEl] = useState<HTMLElement | null>(null);
  const [ballPhase, setBallPhase] = useState<BallPhase>('idle');
  const [dragPoint, setDragPoint] = useState<{ x: number; y: number } | null>(null);
  const [launchVelocity, setLaunchVelocity] = useState<{ vx: number; vy: number } | null>(null);
  const dragSamplesRef = useRef<{ x: number; y: number; t: number }[]>([]);

  const handleLogoPointerDown = useCallback(
    (e: React.PointerEvent<HTMLImageElement>) => {
      if (ballPhase !== 'idle') return;
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      let startedDrag = false;
      dragSamplesRef.current = [{ x: startX, y: startY, t: performance.now() }];

      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!startedDrag && Math.hypot(dx, dy) >= 7) {
          startedDrag = true;
          setBallPhase('dragging');
        }
        if (startedDrag) {
          const now = performance.now();
          setDragPoint({ x: ev.clientX, y: ev.clientY });
          const samples = dragSamplesRef.current;
          samples.push({ x: ev.clientX, y: ev.clientY, t: now });
          while (samples.length > 8 || (samples.length > 2 && now - samples[0].t > 120)) {
            samples.shift();
          }
        }
      };

      const onUp = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);

        if (!startedDrag) {
          setActiveTab('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        const samples = dragSamplesRef.current;
        const first = samples[0] ?? { x: startX, y: startY, t: performance.now() - 16 };
        const last = samples[samples.length - 1] ?? {
          x: ev.clientX,
          y: ev.clientY,
          t: performance.now(),
        };
        const dt = Math.max(0.016, (last.t - first.t) / 1000);
        let vx = ((last.x - first.x) / dt) * 1.15;
        let vy = ((last.y - first.y) / dt) * 1.15;

        // If user pulled the ball and let go gently, slingshot it outward!
        if (Math.hypot(vx, vy) < 260) {
          const pullDx = ev.clientX - startX;
          const pullDy = ev.clientY - startY;
          const pullDist = Math.hypot(pullDx, pullDy) || 1;
          vx = (pullDx / pullDist) * 760;
          vy = (pullDy / pullDist) * 760;
        }

        setDragPoint({ x: ev.clientX, y: ev.clientY });
        setLaunchVelocity({ vx, vy });
        setBallPhase('bouncing');
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [ballPhase]
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  const handleCopy = useCallback(
    (text: string, label = 'Copied to clipboard') => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      showToast(label);
    },
    [showToast]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(null);
        setMyStaffRole(null);
        setStaffRoles([]);
        setMadhavClaimActive(false);
        setAdminToken(null);
        setActiveTab((prev) => (prev === 'admin' ? 'home' : prev));
        setPlayers([]);
        setAdminPlayers([]);
        setTeams([]);
        setSelectedMembers([]);
        setCustomThemes([]);
        setFriendRequests([]);
        setBlogSaves([]);
        setFollows([]);
        setProfileLikes([]);
        setChatThreads([]);
        setChatTargetUid(null);
        setSuggestions([]);
      } else {
        setIsGuest(false);
      }
    });
    return unsub;
  }, []);

  const currentUid = authUser?.uid ?? null;
  const verifiedEmail = authUser?.emailVerified
    ? authUser.email?.toLowerCase() ?? ''
    : '';
  const isCoreAdmin = CORE_ADMIN_EMAILS.has(verifiedEmail);
  const isMadhavEmail = verifiedEmail === MADHAV_SINGLE_CLAIM_EMAIL;
  const isStaff = isCoreAdmin || (isMadhavEmail && madhavClaimActive) || Boolean(myStaffRole);
  const myStaffTag: '' | 'Creator & Admin' | 'Admin & Developer' | 'Developer' =
    isCoreAdmin || (isMadhavEmail && madhavClaimActive)
      ? 'Creator & Admin'
      : myStaffRole?.tag ?? '';

  // One-time, single-account, single-session admin claim for Madhav email
  useEffect(() => {
    if (!authReady || !currentUid || !isMadhavEmail) {
      setMadhavClaimActive(false);
      return;
    }
    const claimRef = doc(db, 'adminClaims', 'madhav');
    let initializedSession = false;

    const unsub = onSnapshot(
      claimRef,
      (snap) => {
        if (!snap.exists()) {
          if (!initializedSession) {
            initializedSession = true;
            void setDoc(claimRef, {
              claimedByUid: currentUid,
              email: MADHAV_SINGLE_CLAIM_EMAIL,
              activeSessionId: tabSessionId,
              claimedAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }).catch(() => {
              setMadhavClaimActive(false);
            });
          }
          return;
        }

        const data = snap.data() as {
          claimedByUid?: string;
          activeSessionId?: string;
        };

        if (data.claimedByUid !== currentUid) {
          setMadhavClaimActive(false);
          setAdminToken(null);
          return;
        }

        if (!initializedSession) {
          initializedSession = true;
          if (data.activeSessionId !== tabSessionId) {
            void updateDoc(claimRef, {
              activeSessionId: tabSessionId,
              updatedAt: serverTimestamp(),
            }).catch(() => {
              setMadhavClaimActive(false);
            });
          }
          setMadhavClaimActive(true);
          return;
        }

        if (data.activeSessionId === tabSessionId) {
          setMadhavClaimActive(true);
        } else {
          // Another session signed in and claimed the single active slot
          setMadhavClaimActive(false);
          setAdminToken(null);
          setActiveTab((prev) => (prev === 'admin' ? 'home' : prev));
          showToast('Admin session moved to another active login.');
        }
      },
      () => {
        setMadhavClaimActive(false);
      }
    );

    return unsub;
  }, [authReady, currentUid, isMadhavEmail, tabSessionId, showToast]);

  // Monitor runtime URL / frame tampering
  useEffect(() => {
    const check = () => {
      if (shouldRefuseConnection()) {
        setConnectionRefused(true);
      }
    };
    window.addEventListener('hashchange', check);
    window.addEventListener('popstate', check);
    return () => {
      window.removeEventListener('hashchange', check);
      window.removeEventListener('popstate', check);
    };
  }, []);

  // Sync dynamic canonical URL, og:url, and per-tab SEO titles
  useEffect(() => {
    const titles: Record<AppTab, string> = {
      home: 'CrickMad-ness – Night Turf Cricket Club App',
      teams: 'Cricket Teams & Positions – CrickMad-ness',
      matches: 'Host & Score Live Matches – CrickMad-ness',
      blogs: 'Crick Blogs – Photos, Reels & Stories | CrickMad-ness',
      levels: '10-Level Club Progression – CrickMad-ness',
      friends: 'Friends & Players – CrickMad-ness',
      chat: 'Club Chat & Admin Desk – CrickMad-ness',
      about: 'About CrickMad-ness – Night Turf Cricket Club',
      suggestions: 'Suggestions Box – CrickMad-ness',
      admin: 'CrickMad-ness – Night Turf Cricket Club App',
    };
    document.title = titles[activeTab] || titles.home;

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, [activeTab]);

  const handleLockAdmin = useCallback(async () => {
    const token = adminToken;
    setAdminToken(null);
    setActiveTab('home');
    if (token) {
      try {
        await fetch('/api/admin/lock', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on lock
      }
    }
  }, [adminToken]);

  // Subscribe to own profile
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const path = `players/${currentUid}`;
    const unsub = onSnapshot(
      doc(db, 'players', currentUid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as PlayerProfile);
        } else {
          setProfile(null);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, path);
      }
    );
    return unsub;
  }, [authReady, currentUid]);

  // Subscribe to own staffRole (if any)
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const unsub = onSnapshot(
      doc(db, 'staffRoles', currentUid),
      (snap) => {
        setMyStaffRole(snap.exists() ? (snap.data() as StaffRoleDoc) : null);
      },
      () => {
        setMyStaffRole(null);
      }
    );
    return unsub;
  }, [authReady, currentUid]);

  // Subscribe to all staffRoles when staff
  useEffect(() => {
    if (!authReady || !currentUid || !isStaff) {
      setStaffRoles([]);
      return;
    }
    const q = query(collection(db, 'staffRoles'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setStaffRoles(snap.docs.map((d) => d.data() as StaffRoleDoc));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'staffRoles');
      }
    );
    return unsub;
  }, [authReady, currentUid, isStaff]);

  // Subscribe to discoverable players (or all players for staff)
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = isStaff
      ? query(collection(db, 'players'), limit(100))
      : query(
          collection(db, 'players'),
          where('isDiscoverable', '==', true),
          limit(60)
        );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setPlayers(snap.docs.map((d) => d.data() as PlayerProfile));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'players');
      }
    );
    return unsub;
  }, [authReady, currentUid, isStaff]);

  // Subscribe to Admin Accounts so every user can view & chat with club admins
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = query(
      collection(db, 'players'),
      where('staffTag', 'in', ['Creator & Admin', 'Admin & Developer', 'Developer']),
      limit(25)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setAdminPlayers(snap.docs.map((d) => d.data() as PlayerProfile));
      },
      () => {}
    );
    return unsub;
  }, [authReady, currentUid]);

  // Public Crick Blogs (readable by guests too!)
  useEffect(() => {
    const q = currentUid
      ? isStaff
        ? query(collection(db, 'blogs'), limit(100))
        : query(
            collection(db, 'blogs'),
            or(where('isPublic', '==', true), where('authorUid', '==', currentUid)),
            limit(80)
          )
      : query(collection(db, 'blogs'), where('isPublic', '==', true), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: BlogPost[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BlogPost, 'id'>),
        }));
        list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setBlogs(list);
      },
      () => {}
    );
    return unsub;
  }, [currentUid, isStaff]);

  // Public Blog Likes (readable by guests for accurate counts)
  useEffect(() => {
    const q = query(collection(db, 'blogLikes'), limit(400));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setBlogLikes(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BlogLikeDoc, 'id'>),
          }))
        );
      },
      () => {}
    );
    return unsub;
  }, []);

  // Bookmarked / Saved Blogs for signed-in user
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = query(
      collection(db, 'blogSaves'),
      where('uid', '==', currentUid),
      limit(200)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setBlogSaves(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BlogSaveDoc, 'id'>),
          }))
        );
      },
      () => {}
    );
    return unsub;
  }, [authReady, currentUid]);

  // Follows & Profile Likes (signed-in)
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const unsubFollows = onSnapshot(
      query(collection(db, 'follows'), limit(300)),
      (snap) => {
        setFollows(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FollowDoc, 'id'>),
          }))
        );
      },
      () => {}
    );
    const unsubLikes = onSnapshot(
      query(collection(db, 'profileLikes'), limit(300)),
      (snap) => {
        setProfileLikes(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ProfileLikeDoc, 'id'>),
          }))
        );
      },
      () => {}
    );
    return () => {
      unsubFollows();
      unsubLikes();
    };
  }, [authReady, currentUid]);

  // Subscribe to teams (owned or open to join)
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = query(
      collection(db, 'teams'),
      or(
        where('ownerId', '==', currentUid),
        where('isOpenToJoin', '==', true),
        where('joinCode', '==', 'CMN-CLUB')
      ),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Team[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Team, 'id'>),
        }));
        setTeams(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'teams');
      }
    );
    return unsub;
  }, [authReady, currentUid]);

  // Subscribe to selected team's members subcollection
  useEffect(() => {
    if (!authReady || !currentUid || !selectedTeamId) {
      setSelectedMembers([]);
      return;
    }
    const path = `teams/${selectedTeamId}/members`;
    const q = query(collection(db, 'teams', selectedTeamId, 'members'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: TeamMember[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TeamMember, 'id'>),
        }));
        list.sort((a, b) => {
          if (a.isCaptain !== b.isCaptain) return a.isCaptain ? -1 : 1;
          if (a.isViceCaptain !== b.isViceCaptain) return a.isViceCaptain ? -1 : 1;
          return a.jerseyNumber - b.jerseyNumber;
        });
        setSelectedMembers(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, currentUid, selectedTeamId]);

  // Subscribe to custom themes (owned or public)
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = query(
      collection(db, 'themes'),
      or(where('ownerId', '==', currentUid), where('isPublic', '==', true)),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setCustomThemes(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ThemeSpec, 'id'>),
          }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'themes');
      }
    );
    return unsub;
  }, [authReady, currentUid]);

  // Subscribe to matches (hosted/public for users, public for guests)
  useEffect(() => {
    const q = currentUid
      ? isStaff
        ? query(collection(db, 'matches'), limit(80))
        : query(
            collection(db, 'matches'),
            or(where('hostUid', '==', currentUid), where('isPublic', '==', true)),
            limit(60)
          )
      : query(collection(db, 'matches'), where('isPublic', '==', true), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Match[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Match, 'id'>),
        }));
        const order: Record<Match['status'], number> = {
          live: 0,
          upcoming: 1,
          completed: 2,
        };
        list.sort((a, b) => order[a.status] - order[b.status]);
        setMatches(list);
      },
      () => {}
    );
    return unsub;
  }, [currentUid, isStaff]);

  // Subscribe to active match umpire decisions subcollection
  useEffect(() => {
    if (!activeMatchId) {
      setActiveMatchDecisions([]);
      return;
    }
    const q = query(collection(db, 'matches', activeMatchId, 'decisions'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: UmpireDecision[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UmpireDecision, 'id'>),
        }));
        list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setActiveMatchDecisions(list);
      },
      () => {}
    );
    return unsub;
  }, [activeMatchId]);

  // Subscribe to active match media gallery (photos & videos)
  useEffect(() => {
    if (!activeMatchId) {
      setActiveMatchMedia([]);
      return;
    }
    const q = query(collection(db, 'matches', activeMatchId, 'media'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: MatchMedia[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MatchMedia, 'id'>),
        }));
        list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setActiveMatchMedia(list);
      },
      () => {}
    );
    return unsub;
  }, [activeMatchId]);

  // Subscribe to own friend requests
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = query(
      collection(db, 'friendRequests'),
      where('participants', 'array-contains', currentUid),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setFriendRequests(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FriendRequestDoc, 'id'>),
          }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'friendRequests');
      }
    );
    return unsub;
  }, [authReady, currentUid]);

  // Subscribe to 1-on-1 live chat threads
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = query(
      collection(db, 'chats'),
      where('participants', 'array-contains', currentUid),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatThread[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatThread, 'id'>),
        }));
        list.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
        setChatThreads(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady, currentUid]);

  // Subscribe to footer Suggestions (own for users, full inbox for admins)
  useEffect(() => {
    if (!authReady || !currentUid) return;
    const q = isStaff
      ? query(collection(db, 'suggestions'), limit(120))
      : query(
          collection(db, 'suggestions'),
          where('uid', '==', currentUid),
          limit(50)
        );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: SuggestionDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SuggestionDoc, 'id'>),
        }));
        list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setSuggestions(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady, currentUid, isStaff]);

  const handleSignInGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      showToast(msg);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out');
  };

  const handleSaveProfile = async (data: {
    firstName: string;
    lastName: string;
    adjective: string;
    idStyle: IdStyle;
    role: PlayerRole;
    battingStyle?: BattingStyle;
    bowlingStyle?: BowlingStyle;
    avatarUrl?: string;
    city: string;
    countryCode?: string;
    countryName?: string;
    stateCode?: string;
    stateName?: string;
    jerseyNumber?: number;
    bio: string;
    themeStart: string;
    themeMid: string;
    themeEnd: string;
    themeAngle: number;
    themePattern?: KitPatternId;
    isDiscoverable: boolean;
    isUmpire: boolean;
    umpireLevel: UmpireLevel;
  }): Promise<boolean> => {
    if (!authUser) return false;
    const nextAvatarUrl =
      data.avatarUrl !== undefined ? data.avatarUrl : (profile?.avatarUrl ?? '');
    if (nextAvatarUrl && !isSafeDisplayImage(nextAvatarUrl)) {
      showToast('Profile photo must be an https:// image or compressed JPEG/PNG/WebP.');
      return false;
    }
    const blocked = assertNoBlockedMarkup([
      data.firstName,
      data.lastName,
      data.adjective,
      data.city,
      data.bio,
      nextAvatarUrl.startsWith('data:image/') ? '' : nextAvatarUrl,
    ]);
    if (blocked) {
      showToast(blocked);
      return false;
    }
    const cricketId = buildCricketId(
      data.firstName,
      data.lastName,
      data.adjective,
      data.idStyle
    );
    const countryCode = (data.countryCode || profile?.countryCode || 'IN').toUpperCase();
    const countryName = data.countryName || profile?.countryName || 'India';
    const stateCode = (data.stateCode || profile?.stateCode || 'UP').toUpperCase();
    const stateName = data.stateName || profile?.stateName || 'Uttar Pradesh';
    const jerseyNum =
      typeof data.jerseyNumber === 'number' &&
      data.jerseyNumber >= 1 &&
      data.jerseyNumber <= 999
        ? Math.floor(data.jerseyNumber)
        : undefined;
    const nextNumKey = jerseyNum
      ? buildStateNumberKey(countryCode, stateCode, jerseyNum)
      : '';
    const prevNumKey = profile?.stateNumberKey || '';

    if (nextNumKey && nextNumKey !== prevNumKey) {
      const reserved = canEmailClaimReservedNumber(nextNumKey, authUser.email);
      if (reserved.reserved && !reserved.allowed && reserved.info) {
        const badge = formatStateNumberBadge(countryCode, stateCode, jerseyNum);
        showToast(
          `${badge} is reserved for ${reserved.info.ownerLabel} (${reserved.info.city}).`
        );
        return false;
      }
      try {
        const existingSnap = await getDoc(doc(db, 'stateNumbers', nextNumKey));
        if (existingSnap.exists()) {
          const holder = existingSnap.data() as { uid?: string; playerName?: string; city?: string };
          if (holder.uid !== authUser.uid) {
            const badge = formatStateNumberBadge(countryCode, stateCode, jerseyNum);
            showToast(
              `${badge} is already taken by ${holder.playerName || 'another player'}${
                holder.city ? ` (${holder.city})` : ''
              }.`
            );
            return false;
          }
        }
      } catch {
        // Atomic batch commit below will still enforce uniqueness via Firestore rules
      }
    }

    const ref = doc(db, 'players', authUser.uid);
    const regionPayload = {
      countryCode,
      countryName,
      stateCode,
      stateName,
      ...(jerseyNum ? { jerseyNumber: jerseyNum } : {}),
      stateNumberKey: nextNumKey,
      themePattern: data.themePattern || profile?.themePattern || 'solid',
      battingStyle:
        data.battingStyle !== undefined ? data.battingStyle : (profile?.battingStyle ?? ''),
      bowlingStyle:
        data.bowlingStyle !== undefined ? data.bowlingStyle : (profile?.bowlingStyle ?? ''),
      avatarUrl: nextAvatarUrl,
    };

    try {
      const batch = writeBatch(db);
      if (prevNumKey && prevNumKey !== nextNumKey) {
        batch.delete(doc(db, 'stateNumbers', prevNumKey));
      }
      if (nextNumKey && nextNumKey !== prevNumKey && jerseyNum) {
        batch.set(doc(db, 'stateNumbers', nextNumKey), {
          uid: authUser.uid,
          cricketId,
          playerName: `${data.firstName} ${data.lastName}`.trim().slice(0, 80),
          countryCode,
          stateCode,
          jerseyNumber: jerseyNum,
          city: data.city,
          createdAt: serverTimestamp(),
        });
      }

      if (profile) {
        batch.update(ref, {
          firstName: data.firstName,
          lastName: data.lastName,
          adjective: data.adjective,
          cricketId,
          cricketIdLower: cricketId.toLowerCase(),
          idStyle: data.idStyle,
          role: data.role,
          city: data.city,
          bio: data.bio,
          themeStart: data.themeStart,
          themeMid: data.themeMid,
          themeEnd: data.themeEnd,
          themeAngle: data.themeAngle,
          ...regionPayload,
          isDiscoverable: data.isDiscoverable,
          isUmpire: data.isUmpire,
          umpireLevel: data.umpireLevel,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        const badge = jerseyNum
          ? ` · ${formatStateNumberBadge(countryCode, stateCode, jerseyNum)}`
          : '';
        showToast(
          data.isUmpire
            ? `Profile updated${badge} · Umpire active`
            : `Profile updated${badge}`
        );
      } else {
        batch.set(ref, {
          uid: authUser.uid,
          firstName: data.firstName,
          lastName: data.lastName,
          adjective: data.adjective,
          cricketId,
          cricketIdLower: cricketId.toLowerCase(),
          idStyle: data.idStyle,
          role: data.role,
          city: data.city,
          bio: data.bio,
          themeStart: data.themeStart,
          themeMid: data.themeMid,
          themeEnd: data.themeEnd,
          themeAngle: data.themeAngle,
          ...regionPayload,
          isDiscoverable: data.isDiscoverable,
          isUmpire: data.isUmpire,
          umpireLevel: data.umpireLevel,
          suspended: false,
          suspendReason: '',
          staffTag: '',
          createdAtMs: Date.now(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        const badge = jerseyNum
          ? ` · ${formatStateNumberBadge(countryCode, stateCode, jerseyNum)}`
          : '';
        showToast(
          data.isUmpire
            ? `Cricket ID & Umpire pass claimed${badge}`
            : `Cricket ID claimed: ${cricketId}${badge}`
        );
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (nextNumKey && msg.toLowerCase().includes('permission')) {
        const badge = formatStateNumberBadge(countryCode, stateCode, jerseyNum);
        showToast(`${badge} is already taken in ${stateName}. Pick another number.`);
        return false;
      }
      handleFirestoreError(err, OperationType.WRITE, `players/${authUser.uid}`);
      return false;
    }
  };

  const handleCreateTheme = async (data: {
    name: string;
    startColor: string;
    midColor: string;
    endColor: string;
    angle: number;
    pattern?: KitPatternId;
    isPublic: boolean;
  }) => {
    if (!profile) return;
    const blocked = assertNoBlockedMarkup([data.name]);
    if (blocked) {
      showToast(blocked);
      return;
    }
    const themeId = makeId('thm');
    try {
      await setDoc(doc(db, 'themes', themeId), {
        ownerId: profile.uid,
        ownerCricketId: profile.cricketId,
        name: data.name,
        startColor: data.startColor,
        midColor: data.midColor,
        endColor: data.endColor,
        angle: data.angle,
        pattern: data.pattern || 'solid',
        isPublic: data.isPublic,
        createdAt: serverTimestamp(),
      });
      showToast(`Kit "${data.name}" saved`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `themes/${themeId}`);
    }
  };

  const handleDeleteTheme = async (themeId: string) => {
    try {
      await deleteDoc(doc(db, 'themes', themeId));
      showToast('Theme deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `themes/${themeId}`);
    }
  };

  const handleCreateTeam = async (data: {
    name: string;
    shortCode: string;
    homeTurf: string;
    format: MatchFormat;
    theme: ThemeSpec;
    isOpenToJoin: boolean;
  }): Promise<string | null> => {
    if (!profile) return null;
    const blocked = assertNoBlockedMarkup([
      data.name,
      data.shortCode,
      data.homeTurf,
    ]);
    if (blocked) {
      showToast(blocked);
      return null;
    }
    const cleanName = data.name.trim();
    const nameSlug = normalizeTeamName(cleanName);
    if (!nameSlug) {
      showToast('Team name must include letters or numbers.');
      return null;
    }
    if (teams.some((t) => normalizeTeamName(t.name) === nameSlug)) {
      showToast(`Team name "${cleanName}" is already taken. Choose a unique name.`);
      return null;
    }

    const nameLockRef = doc(db, 'teamNames', nameSlug);
    try {
      const existingLock = await getDoc(nameLockRef);
      if (existingLock.exists()) {
        showToast(`Team name "${cleanName}" is already taken. Choose a unique name.`);
        return null;
      }
    } catch {
      // Fall through to atomic batch check enforced by Firestore rules
    }

    const teamId = makeId('tm');
    const joinCode = makeJoinCode(data.shortCode);
    try {
      const batch = writeBatch(db);
      batch.set(nameLockRef, {
        teamId,
        name: cleanName,
        ownerId: profile.uid,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'teams', teamId), {
        ownerId: profile.uid,
        ownerCricketId: profile.cricketId,
        name: cleanName,
        shortCode: data.shortCode,
        joinCode,
        homeTurf: data.homeTurf,
        format: data.format,
        themeName: data.theme.name,
        themeStart: data.theme.startColor,
        themeMid: data.theme.midColor,
        themeEnd: data.theme.endColor,
        themeAngle: data.theme.angle,
        themePattern: data.theme.pattern || 'solid',
        isOpenToJoin: data.isOpenToJoin,
        wins: 0,
        losses: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      await setDoc(doc(db, 'teams', teamId, 'members', profile.uid), {
        teamId,
        uid: profile.uid,
        name: `${profile.firstName} ${profile.lastName}`,
        cricketId: profile.cricketId,
        role: profile.role,
        jerseyNumber: Math.min(99, Math.max(1, profile.jerseyNumber || 18)),
        isCaptain: true,
        isViceCaptain: false,
        joinedAt: serverTimestamp(),
      });

      showToast(`Team "${cleanName}" created · Code ${joinCode}`);
      return teamId;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('permission')) {
        showToast(`Team name "${cleanName}" is already taken. Choose a unique name.`);
        return null;
      }
      handleFirestoreError(err, OperationType.CREATE, `teams/${teamId}`);
    }
  };

  // Auto-provision or manually initialize the official CrickMad-Ness founders team & both Creator & Admin entries
  const handleEnsureOfficialClub = useCallback(
    async (silent = false) => {
      if (!authUser || !isStaff || !currentUid) return;
      try {
        // 1. Ensure current creator/admin has a live discoverable profile with Creator & Admin tag
        const emailLower = (authUser.email || '').toLowerCase();
        const isDivyanshLogin = emailLower === 'divyanshsm1246@gmail.com';
        const myProfileRef = doc(db, 'players', currentUid);
        const myProfileSnap = await getDoc(myProfileRef);
        let activeCricketId = profile?.cricketId || '';

        if (!myProfileSnap.exists()) {
          const firstName = isDivyanshLogin ? 'Divyansh' : 'Madhav';
          const lastName = isDivyanshLogin ? 'Sharma' : 'Gupta';
          const adjective = isDivyanshLogin ? 'Shady' : 'Pro';
          const cricketId = buildCricketId(firstName, lastName, adjective, 'compact');
          activeCricketId = cricketId;
          await setDoc(myProfileRef, {
            uid: currentUid,
            firstName,
            lastName,
            adjective,
            cricketId,
            cricketIdLower: cricketId.toLowerCase(),
            idStyle: 'compact',
            role: 'All-Rounder',
            city: isDivyanshLogin ? 'Ghaziabad' : 'Meerut',
            countryCode: 'IN',
            countryName: 'India',
            stateCode: 'UP',
            stateName: 'Uttar Pradesh',
            jerseyNumber: isDivyanshLogin ? 5 : 18,
            stateNumberKey: isDivyanshLogin ? 'in_up_5' : 'in_up_18',
            bio: isDivyanshLogin
              ? 'Co-admin & Vice-Captain (#05) from Ghaziabad (UP) keeping CrickMad-ness sharp and fair.'
              : 'Hey there, I am Madhav from Meerut (UP) — enthusiastic pro cricket player (#18) & creator of CrickMad-ness!',
            themeStart: isDivyanshLogin ? '#8A2EFF' : '#FF2E7E',
            themeMid: '#FF4DC4',
            themeEnd: isDivyanshLogin ? '#FF4DC4' : '#FF7A59',
            themeAngle: 135,
            themePattern: 'chevrons',
            isDiscoverable: true,
            isUmpire: true,
            umpireLevel: 'League',
            suspended: false,
            suspendReason: '',
            staffTag: 'Creator & Admin',
            createdAtMs: Date.now(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const data = myProfileSnap.data() as PlayerProfile;
          activeCricketId = data.cricketId;
          if (data.staffTag !== 'Creator & Admin') {
            await updateDoc(myProfileRef, {
              staffTag: 'Creator & Admin',
              updatedAt: serverTimestamp(),
            });
          }
        }

        // Reserve official founders' UP state numbers (IN-UP #18 Madhav Meerut, IN-UP #5 Divyansh Ghaziabad)
        const up18Ref = doc(db, 'stateNumbers', 'in_up_18');
        const up5Ref = doc(db, 'stateNumbers', 'in_up_5');
        const [up18Snap, up5Snap] = await Promise.all([getDoc(up18Ref), getDoc(up5Ref)]);
        if (!up18Snap.exists()) {
          await setDoc(up18Ref, {
            uid: isDivyanshLogin ? 'founder_madhav' : currentUid,
            cricketId: !isDivyanshLogin && activeCricketId ? activeCricketId : 'ProMadhav@Cricket.Lover@App',
            playerName: 'Madhav (Creator & Admin)',
            countryCode: 'IN',
            stateCode: 'UP',
            jerseyNumber: 18,
            city: 'Meerut',
            createdAt: serverTimestamp(),
          });
        }
        if (!up5Snap.exists()) {
          await setDoc(up5Ref, {
            uid: isDivyanshLogin ? currentUid : 'founder_divyansh',
            cricketId: isDivyanshLogin && activeCricketId ? activeCricketId : 'ShadyDivyansh@Cricket.Lover@App',
            playerName: 'Divyansh (VC & Admin)',
            countryCode: 'IN',
            stateCode: 'UP',
            jerseyNumber: 5,
            city: 'Ghaziabad',
            createdAt: serverTimestamp(),
          });
        }

        // 2. Ensure official CrickMad-Ness team exists + reserve unique name lock
        const officialRef = doc(db, 'teams', OFFICIAL_TEAM_ID);
        const officialSnap = await getDoc(officialRef);
        const slug = normalizeTeamName(OFFICIAL_TEAM_NAME);
        const lockRef = doc(db, 'teamNames', slug);
        const lockSnap = await getDoc(lockRef);

        if (!officialSnap.exists()) {
          const batch = writeBatch(db);
          if (!lockSnap.exists()) {
            batch.set(lockRef, {
              teamId: OFFICIAL_TEAM_ID,
              name: OFFICIAL_TEAM_NAME,
              ownerId: currentUid,
              createdAt: serverTimestamp(),
            });
          }
          batch.set(officialRef, {
            ownerId: currentUid,
            ownerCricketId: activeCricketId || 'ProMadhav@Cricket.Lover@App',
            name: OFFICIAL_TEAM_NAME,
            shortCode: 'CMN',
            joinCode: 'CMN-CLUB',
            homeTurf: 'CrickMad-ness Arena',
            format: 'Turf T8',
            themeName: 'Vice Sunset',
            themeStart: '#FF2E7E',
            themeMid: '#FF6B35',
            themeEnd: '#8A2EFF',
            themeAngle: 135,
            isOpenToJoin: false,
            wins: 0,
            losses: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } else if (!lockSnap.exists()) {
          await setDoc(lockRef, {
            teamId: OFFICIAL_TEAM_ID,
            name: OFFICIAL_TEAM_NAME,
            ownerId: currentUid,
            createdAt: serverTimestamp(),
          });
        }

        // 3. Ensure both Madhav (C) and Divyansh (VC) are on the CrickMad-Ness roster
        const madhavMemberRef = doc(db, 'teams', OFFICIAL_TEAM_ID, 'members', 'founder_madhav');
        const divyanshMemberRef = doc(db, 'teams', OFFICIAL_TEAM_ID, 'members', 'founder_divyansh');
        const [mSnap, dSnap] = await Promise.all([
          getDoc(madhavMemberRef),
          getDoc(divyanshMemberRef),
        ]);

        if (!mSnap.exists()) {
          await setDoc(madhavMemberRef, {
            teamId: OFFICIAL_TEAM_ID,
            uid: isDivyanshLogin ? '' : currentUid,
            name: 'Madhav · Meerut (IN-UP #18)',
            cricketId: !isDivyanshLogin && activeCricketId
              ? activeCricketId
              : 'ProMadhav@Cricket.Lover@App',
            role: 'All-Rounder',
            position: 'Opener',
            jerseyNumber: 18,
            isCaptain: true,
            isViceCaptain: false,
            isWicketKeeper: false,
            joinedAt: serverTimestamp(),
          });
        } else if ((mSnap.data() as { jerseyNumber?: number }).jerseyNumber !== 18) {
          await updateDoc(madhavMemberRef, {
            name: 'Madhav · Meerut (IN-UP #18)',
            jerseyNumber: 18,
          });
        }

        if (!dSnap.exists()) {
          await setDoc(divyanshMemberRef, {
            teamId: OFFICIAL_TEAM_ID,
            uid: isDivyanshLogin ? currentUid : '',
            name: 'Divyansh · Ghaziabad (IN-UP #05)',
            cricketId: isDivyanshLogin && activeCricketId
              ? activeCricketId
              : 'ShadyDivyansh@Cricket.Lover@App',
            role: 'All-Rounder',
            position: 'Finisher',
            jerseyNumber: 5,
            isCaptain: false,
            isViceCaptain: true,
            isWicketKeeper: false,
            joinedAt: serverTimestamp(),
          });
        } else if ((dSnap.data() as { jerseyNumber?: number }).jerseyNumber !== 5) {
          await updateDoc(divyanshMemberRef, {
            name: 'Divyansh · Ghaziabad (IN-UP #05)',
            jerseyNumber: 5,
          });
        }

        if (!silent) {
          showToast(`Official "${OFFICIAL_TEAM_NAME}" team & founders ready!`);
        }
      } catch {
        if (!silent) {
          showToast('Could not initialize official team right now.');
        }
      }
    },
    [authUser, isStaff, currentUid, profile?.cricketId, showToast]
  );

  // Auto-initialize official CrickMad-Ness club when a core admin / Madhav signs in
  useEffect(() => {
    if (!authReady || !currentUid || !(isCoreAdmin || (isMadhavEmail && madhavClaimActive))) {
      return;
    }
    void handleEnsureOfficialClub(true);
  }, [authReady, currentUid, isCoreAdmin, isMadhavEmail, madhavClaimActive, handleEnsureOfficialClub]);

  const handleUpdateTeamTheme = async (team: Team, theme: ThemeSpec) => {
    try {
      await updateDoc(doc(db, 'teams', team.id), {
        themeName: theme.name.slice(0, 40),
        themeStart: theme.startColor,
        themeMid: theme.midColor,
        themeEnd: theme.endColor,
        themeAngle: theme.angle,
        themePattern: theme.pattern || 'solid',
        updatedAt: serverTimestamp(),
      });
      showToast(`Applied "${theme.name}" to ${team.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `teams/${team.id}`);
    }
  };

  const handleToggleOpenToJoin = async (team: Team) => {
    try {
      await updateDoc(doc(db, 'teams', team.id), {
        isOpenToJoin: !team.isOpenToJoin,
        updatedAt: serverTimestamp(),
      });
      showToast(
        !team.isOpenToJoin
          ? `${team.name} is now open to join`
          : `${team.name} roster locked`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `teams/${team.id}`);
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    const existing = teams.find((t) => t.id === teamId);
    try {
      await deleteDoc(doc(db, 'teams', teamId));
      if (existing?.name) {
        const slug = normalizeTeamName(existing.name);
        if (slug) {
          await deleteDoc(doc(db, 'teamNames', slug)).catch(() => {
            // Legacy team without lock doc
          });
        }
      }
      showToast('Team deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `teams/${teamId}`);
    }
  };

  const handleJoinTeam = async (team: Team, jerseyNumber: number) => {
    if (!profile) return;
    const path = `teams/${team.id}/members/${profile.uid}`;
    try {
      await setDoc(doc(db, 'teams', team.id, 'members', profile.uid), {
        teamId: team.id,
        uid: profile.uid,
        name: `${profile.firstName} ${profile.lastName}`,
        cricketId: profile.cricketId,
        role: profile.role,
        jerseyNumber,
        isCaptain: false,
        isViceCaptain: false,
        joinedAt: serverTimestamp(),
      });
      showToast(`Joined ${team.name}!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleJoinByCode = async (code: string) => {
    if (!profile) return;
    try {
      const q = query(
        collection(db, 'teams'),
        where('joinCode', '==', code),
        where('isOpenToJoin', '==', true),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        showToast(`No open team found with code ${code}`);
        return;
      }
      const d = snap.docs[0];
      const team: Team = { id: d.id, ...(d.data() as Omit<Team, 'id'>) };
      setSelectedTeamId(team.id);
      if (team.ownerId === profile.uid) {
        showToast(`You already captain ${team.name}`);
        return;
      }
      await handleJoinTeam(team, 10);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'teams');
    }
  };

  const handleLeaveTeam = async (teamId: string) => {
    if (!profile) return;
    try {
      await deleteDoc(doc(db, 'teams', teamId, 'members', profile.uid));
      showToast('Left team');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `teams/${teamId}/members/${profile.uid}`
      );
    }
  };

  const handleAddRosterPlayer = async (
    teamId: string,
    data: {
      name: string;
      cricketId: string;
      uid: string;
      role: PlayerRole;
      jerseyNumber: number;
    }
  ) => {
    const memberId = data.uid || makeId('pl');
    try {
      await setDoc(doc(db, 'teams', teamId, 'members', memberId), {
        teamId,
        uid: data.uid,
        name: data.name,
        cricketId: data.cricketId,
        role: data.role,
        jerseyNumber: data.jerseyNumber,
        isCaptain: selectedMembers.length === 0,
        isViceCaptain: false,
        joinedAt: serverTimestamp(),
      });
      showToast(`Added ${data.name} to squad`);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `teams/${teamId}/members/${memberId}`
      );
    }
  };

  const handleSetCaptainRole = async (
    teamId: string,
    memberId: string,
    kind: 'captain' | 'vice'
  ) => {
    try {
      const batch = writeBatch(db);
      for (const m of selectedMembers) {
        const ref = doc(db, 'teams', teamId, 'members', m.id);
        if (kind === 'captain') {
          batch.update(ref, {
            isCaptain: m.id === memberId,
            isViceCaptain: m.id === memberId ? false : m.isViceCaptain,
          });
        } else {
          batch.update(ref, {
            isViceCaptain: m.id === memberId,
            isCaptain: m.id === memberId ? false : m.isCaptain,
          });
        }
      }
      await batch.commit();
      showToast(kind === 'captain' ? 'Captain updated' : 'Vice-captain updated');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `teams/${teamId}/members/${memberId}`
      );
    }
  };

  const handleUpdateMemberPosition = async (
    teamId: string,
    memberId: string,
    position: TeamPosition
  ) => {
    try {
      await updateDoc(doc(db, 'teams', teamId, 'members', memberId), {
        position,
      });
      showToast(`Position updated to ${position}`);
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `teams/${teamId}/members/${memberId}`
      );
    }
  };

  const handleToggleWicketKeeper = async (
    teamId: string,
    memberId: string,
    nextVal: boolean
  ) => {
    try {
      await updateDoc(doc(db, 'teams', teamId, 'members', memberId), {
        isWicketKeeper: nextVal,
      });
      showToast(nextVal ? 'Wicket-Keeper assigned' : 'Wicket-Keeper cleared');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `teams/${teamId}/members/${memberId}`
      );
    }
  };

  const handleLoadTeamMembers = useCallback(
    async (teamId: string): Promise<TeamMember[]> => {
      if (!teamId || teamId === 'custom_b') return [];
      try {
        const snap = await getDocs(
          query(collection(db, 'teams', teamId, 'members'), limit(30))
        );
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TeamMember, 'id'>),
        }));
        list.sort((a, b) => {
          if (a.isCaptain !== b.isCaptain) return a.isCaptain ? -1 : 1;
          if (a.isViceCaptain !== b.isViceCaptain) return a.isViceCaptain ? -1 : 1;
          return a.jerseyNumber - b.jerseyNumber;
        });
        return list;
      } catch {
        return [];
      }
    },
    []
  );

  const handleRemoveMember = async (teamId: string, memberId: string) => {
    try {
      await deleteDoc(doc(db, 'teams', teamId, 'members', memberId));
      showToast('Removed player from squad');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `teams/${teamId}/members/${memberId}`
      );
    }
  };

  const handleLookupTeamByCode = async (code: string): Promise<Team | null> => {
    const clean = code.trim().toUpperCase();
    if (!clean) return null;
    const local = teams.find((t) => t.joinCode.toUpperCase() === clean);
    if (local) return local;
    try {
      const q = query(
        collection(db, 'teams'),
        where('joinCode', '==', clean),
        where('isOpenToJoin', '==', true),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) return null;
      const d = snap.docs[0];
      return { id: d.id, ...(d.data() as Omit<Team, 'id'>) };
    } catch {
      return null;
    }
  };

  const handleCreateMatch = async (data: {
    title: string;
    teamAId: string;
    teamBId: string;
    teamAName: string;
    teamBName: string;
    teamACode: string;
    teamBCode: string;
    taggedTeamCode: string;
    matchType: MatchType;
    format: MatchFormat;
    overs: number;
    venue: string;
    scheduledAt: string;
    stakes: string;
    isPublic: boolean;
    needsUmpire: boolean;
    playersPerSide: number;
    teamACaptainId: string;
    teamACaptainName: string;
    teamBCaptainId: string;
    teamBCaptainName: string;
    teamALineup: MatchLineupPlayer[];
    teamBLineup: MatchLineupPlayer[];
    requestedUmpireUid: string;
    requestedUmpireName: string;
    requestedUmpireCricketId: string;
  }): Promise<string | null> => {
    if (!profile) return null;
    const blocked = assertNoBlockedMarkup([
      data.title,
      data.teamAName,
      data.teamBName,
      data.venue,
      data.scheduledAt,
      data.stakes,
      data.teamACaptainName,
      data.teamBCaptainName,
      data.requestedUmpireName,
    ]);
    if (blocked) {
      showToast(blocked);
      return null;
    }
    if (data.teamALineup.length !== data.playersPerSide) {
      showToast(
        `Select exactly ${data.playersPerSide} player${data.playersPerSide === 1 ? '' : 's'} for ${data.teamAName}.`
      );
      return null;
    }
    if (!data.teamACaptainName.trim()) {
      showToast(`Select a Captain for ${data.teamAName}.`);
      return null;
    }
    const matchId = makeId('mt');
    try {
      await setDoc(doc(db, 'matches', matchId), {
        hostUid: profile.uid,
        hostCricketId: profile.cricketId,
        title: data.title,
        teamAId: data.teamAId,
        teamBId: data.teamBId,
        teamAName: data.teamAName,
        teamBName: data.teamBName,
        teamACode: data.teamACode,
        teamBCode: data.teamBCode,
        taggedTeamCode: data.taggedTeamCode,
        matchType: data.matchType,
        playersPerSide: data.playersPerSide,
        teamACaptainId: data.teamACaptainId,
        teamACaptainName: data.teamACaptainName,
        teamBCaptainId: data.teamBCaptainId,
        teamBCaptainName: data.teamBCaptainName,
        teamALineup: data.teamALineup,
        teamBLineup: data.teamBLineup,
        format: data.format,
        overs: data.overs,
        venue: data.venue,
        scheduledAt: data.scheduledAt,
        stakes: data.stakes,
        isPublic: data.isPublic,
        status: 'upcoming',
        currentInnings: 1,
        innings1: { runs: 0, wickets: 0, balls: 0, history: [] },
        innings2: { runs: 0, wickets: 0, balls: 0, history: [] },
        resultText: '',
        needsUmpire: true,
        umpireUid: '',
        umpireName: '',
        umpireCricketId: '',
        umpireLevel: '',
        umpireStatus: 'open',
        requestedUmpireUid: data.requestedUmpireUid,
        requestedUmpireName: data.requestedUmpireName,
        requestedUmpireCricketId: data.requestedUmpireCricketId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(
        data.requestedUmpireName
          ? `Match "${data.title}" hosted · Umpire requested: ${data.requestedUmpireName}`
          : `Match "${data.title}" hosted · Waiting for official umpire`
      );
      return matchId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `matches/${matchId}`);
    }
  };

  const handleUpdateMatchScore = async (updated: Match) => {
    try {
      await updateDoc(doc(db, 'matches', updated.id), {
        status: updated.status,
        currentInnings: updated.currentInnings,
        innings1: updated.innings1,
        innings2: updated.innings2,
        resultText: updated.resultText,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${updated.id}`);
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    try {
      await deleteDoc(doc(db, 'matches', matchId));
      showToast('Match deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `matches/${matchId}`);
    }
  };

  const handleAcceptUmpire = async (match: Match) => {
    if (!profile) {
      setAccountModalOpen(true);
      return;
    }
    if (!profile.isUmpire) {
      showToast('Enable Match Umpire in your profile first');
      setAccountModalOpen(true);
      return;
    }
    try {
      await updateDoc(doc(db, 'matches', match.id), {
        umpireUid: profile.uid,
        umpireName: `${profile.firstName} ${profile.lastName}`,
        umpireCricketId: profile.cricketId,
        umpireLevel: profile.umpireLevel || 'Club',
        umpireStatus: 'accepted',
        updatedAt: serverTimestamp(),
      });
      showToast(`You are now official umpire for ${match.title}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${match.id}`);
    }
  };

  const handleLeaveUmpire = async (match: Match) => {
    try {
      await updateDoc(doc(db, 'matches', match.id), {
        umpireUid: '',
        umpireName: '',
        umpireCricketId: '',
        umpireLevel: '',
        umpireStatus: 'open',
        updatedAt: serverTimestamp(),
      });
      showToast('Stepped down as match umpire');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${match.id}`);
    }
  };

  const handleReleaseUmpire = async (match: Match) => {
    try {
      await updateDoc(doc(db, 'matches', match.id), {
        umpireUid: '',
        umpireName: '',
        umpireCricketId: '',
        umpireLevel: '',
        umpireStatus: 'open',
        updatedAt: serverTimestamp(),
      });
      showToast('Umpire slot reopened');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `matches/${match.id}`);
    }
  };

  const handleSubmitUmpireDecision = async (
    match: Match,
    data: {
      signal: UmpireSignal;
      dismissal: DismissalType;
      innings: 1 | 2;
      overBall: string;
      note: string;
      appliedToScore: boolean;
    },
    updatedMatch?: Match
  ) => {
    if (!profile) return;
    const decId = makeId('dec');
    try {
      await setDoc(doc(db, 'matches', match.id, 'decisions', decId), {
        matchId: match.id,
        umpireUid: profile.uid,
        umpireName: `${profile.firstName} ${profile.lastName}`,
        umpireCricketId: profile.cricketId,
        signal: data.signal,
        dismissal: data.dismissal,
        innings: data.innings,
        overBall: data.overBall,
        note: data.note,
        appliedToScore: data.appliedToScore,
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
      if (updatedMatch) {
        await updateDoc(doc(db, 'matches', updatedMatch.id), {
          status: updatedMatch.status,
          currentInnings: updatedMatch.currentInnings,
          innings1: updatedMatch.innings1,
          innings2: updatedMatch.innings2,
          resultText: updatedMatch.resultText,
          updatedAt: serverTimestamp(),
        });
      }
      showToast(
        data.dismissal
          ? `Decision broadcast: ${data.signal} (${data.dismissal})`
          : `Decision broadcast: ${data.signal}`
      );
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `matches/${match.id}/decisions/${decId}`
      );
    }
  };

  const handleDeleteUmpireDecision = async (matchId: string, decisionId: string) => {
    try {
      await deleteDoc(doc(db, 'matches', matchId, 'decisions', decisionId));
      showToast('Decision removed');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `matches/${matchId}/decisions/${decisionId}`
      );
    }
  };

  // Match Photos & Videos handlers
  const handleUploadMatchMedia = async (data: {
    matchId: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    caption: string;
  }): Promise<boolean> => {
    if (!profile) {
      setAccountModalOpen(true);
      return false;
    }
    const url = data.mediaUrl.trim();
    if (data.mediaType === 'image' && !isSafeDisplayImage(url)) {
      showToast('Choose a valid photo or https:// image URL.');
      return false;
    }
    if (data.mediaType === 'video' && !isSafeDisplayVideo(url)) {
      showToast('Choose a valid MP4/WebM/MOV clip or https:// video/YouTube URL.');
      return false;
    }
    const blocked = assertNoBlockedMarkup([
      data.caption,
      url.startsWith('data:') ? '' : url,
    ]);
    if (blocked) {
      showToast(blocked);
      return false;
    }
    const mediaId = makeId('mm');
    try {
      await setDoc(doc(db, 'matches', data.matchId, 'media', mediaId), {
        matchId: data.matchId,
        mediaType: data.mediaType,
        mediaUrl: url,
        caption: data.caption.trim().slice(0, 180),
        uploaderUid: profile.uid,
        uploaderName: `${profile.firstName} ${profile.lastName}`,
        uploaderCricketId: profile.cricketId,
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
      showToast(
        data.mediaType === 'video'
          ? 'Match video added!'
          : 'Match photo uploaded!'
      );
      return true;
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `matches/${data.matchId}/media/${mediaId}`
      );
      return false;
    }
  };

  const handleDeleteMatchMedia = async (matchId: string, mediaId: string) => {
    try {
      await deleteDoc(doc(db, 'matches', matchId, 'media', mediaId));
      showToast('Match media removed');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `matches/${matchId}/media/${mediaId}`
      );
    }
  };

  // Crick Blogs handlers
  const handleCreateBlog = async (data: {
    title: string;
    body: string;
    category: BlogCategory;
    imageUrl: string;
    galleryUrls: string[];
    videoUrl: string;
    location: string;
    linkedMatchId: string;
    linkedMatchTitle: string;
    hashtags: string[];
    taggedTeamId: string;
    taggedTeamName: string;
  }) => {
    if (!profile) return;
    const safeGallery = (data.galleryUrls || [])
      .filter((u) => isSafeDisplayImage(u))
      .slice(0, 4);
    const primaryImage = data.imageUrl || safeGallery[0] || '';
    if (primaryImage && !isSafeDisplayImage(primaryImage)) {
      showToast('Cover photo must be a valid compressed image or https:// link.');
      return;
    }
    if (data.videoUrl && !isSafeDisplayVideo(data.videoUrl)) {
      showToast('Blog video must be an MP4/WebM clip or https:// YouTube/MP4 URL.');
      return;
    }
    const blocked = assertNoBlockedMarkup([
      data.title,
      data.body,
      data.taggedTeamName,
      data.location,
      data.linkedMatchTitle,
      ...(data.hashtags || []),
      primaryImage.startsWith('data:image/') ? '' : primaryImage,
      data.videoUrl.startsWith('data:video/') ? '' : data.videoUrl,
      ...safeGallery.map((u) => (u.startsWith('data:image/') ? '' : u)),
    ]);
    if (blocked) {
      showToast(blocked);
      return;
    }
    const blogId = makeId('blg');
    try {
      await setDoc(doc(db, 'blogs', blogId), {
        authorUid: profile.uid,
        authorName: `${profile.firstName} ${profile.lastName}`,
        authorCricketId: profile.cricketId,
        authorRole: profile.role,
        authorBio: profile.bio || '',
        authorStaffTag: myStaffTag || profile.staffTag || '',
        authorThemeStart: profile.themeStart,
        authorThemeEnd: profile.themeEnd,
        authorAvatarUrl: profile.avatarUrl || '',
        title: data.title,
        body: data.body,
        category: data.category,
        imageUrl: primaryImage,
        galleryUrls: safeGallery,
        videoUrl: data.videoUrl || '',
        location: (data.location || '').trim().slice(0, 80),
        linkedMatchId: data.linkedMatchId || '',
        linkedMatchTitle: (data.linkedMatchTitle || '').trim().slice(0, 100),
        hashtags: (data.hashtags || []).slice(0, 8),
        taggedTeamId: data.taggedTeamId,
        taggedTeamName: data.taggedTeamName,
        isPublic: true,
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
      showToast('Crick Blog published!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `blogs/${blogId}`);
    }
  };

  const handleDeleteBlog = async (blogId: string) => {
    try {
      await deleteDoc(doc(db, 'blogs', blogId));
      showToast('Blog deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `blogs/${blogId}`);
    }
  };

  const handleToggleBlogLike = async (blog: BlogPost) => {
    if (!profile) {
      setAccountModalOpen(true);
      return;
    }
    const likeId = `${blog.id}_${profile.uid}`;
    const existsLike = blogLikes.some((l) => l.id === likeId);
    try {
      if (existsLike) {
        await deleteDoc(doc(db, 'blogLikes', likeId));
      } else {
        await setDoc(doc(db, 'blogLikes', likeId), {
          blogId: blog.id,
          authorUid: blog.authorUid,
          uid: profile.uid,
          likerName: `${profile.firstName} ${profile.lastName}`,
          likerCricketId: profile.cricketId,
          createdAtMs: Date.now(),
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `blogLikes/${likeId}`);
    }
  };

  const handleToggleBlogSave = async (blog: BlogPost) => {
    if (!profile) {
      setAccountModalOpen(true);
      return;
    }
    const saveId = `${blog.id}_${profile.uid}`;
    const alreadySaved = blogSaves.some((s) => s.id === saveId);
    try {
      if (alreadySaved) {
        await deleteDoc(doc(db, 'blogSaves', saveId));
        showToast('Removed from Saved posts');
      } else {
        await setDoc(doc(db, 'blogSaves', saveId), {
          blogId: blog.id,
          uid: profile.uid,
          createdAtMs: Date.now(),
          createdAt: serverTimestamp(),
        });
        showToast('Saved to your Crick Blogs collection');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `blogSaves/${saveId}`);
    }
  };

  // Footer Suggestions Inbox handlers
  const handleSubmitSuggestion = async (data: {
    category: SuggestionCategory;
    title: string;
    details: string;
  }): Promise<boolean> => {
    if (!profile) {
      setAccountModalOpen(true);
      return false;
    }
    const blocked = assertNoBlockedMarkup([data.title, data.details]);
    if (blocked) {
      showToast(blocked);
      return false;
    }
    const sugId = makeId('sug');
    const now = Date.now();
    try {
      await setDoc(doc(db, 'suggestions', sugId), {
        uid: profile.uid,
        authorName: `${profile.firstName} ${profile.lastName}`,
        authorCricketId: profile.cricketId,
        category: data.category,
        title: data.title.trim().slice(0, 120),
        details: data.details.trim().slice(0, 1200),
        status: 'new',
        adminReply: '',
        repliedBy: '',
        createdAtMs: now,
        updatedAtMs: now,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Suggestion sent directly to Admins!');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `suggestions/${sugId}`);
      return false;
    }
  };

  const handleUpdateSuggestion = async (
    suggestionId: string,
    status: SuggestionStatus,
    adminReply: string
  ) => {
    if (!isStaff) return;
    const blocked = assertNoBlockedMarkup([adminReply]);
    if (blocked) {
      showToast(blocked);
      return;
    }
    const repliedBy = profile
      ? `${profile.firstName} ${profile.lastName}`.trim().slice(0, 80)
      : (myStaffTag || 'Admin');
    try {
      await updateDoc(doc(db, 'suggestions', suggestionId), {
        status,
        adminReply: adminReply.trim().slice(0, 600),
        repliedBy,
        updatedAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      });
      showToast('Suggestion status & reply saved');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `suggestions/${suggestionId}`
      );
    }
  };

  const handleDeleteSuggestion = async (suggestionId: string) => {
    try {
      await deleteDoc(doc(db, 'suggestions', suggestionId));
      showToast('Suggestion removed');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `suggestions/${suggestionId}`
      );
    }
  };

  // Follow & Profile Like handlers
  const handleToggleFollow = async (target: {
    uid: string;
    name: string;
    cricketId: string;
  }) => {
    if (!profile || target.uid === profile.uid) return;
    const followId = `${profile.uid}_${target.uid}`;
    const already = follows.some((f) => f.id === followId);
    try {
      if (already) {
        await deleteDoc(doc(db, 'follows', followId));
        showToast(`Unfollowed ${target.name}`);
      } else {
        await setDoc(doc(db, 'follows', followId), {
          followerUid: profile.uid,
          targetUid: target.uid,
          followerName: `${profile.firstName} ${profile.lastName}`,
          followerCricketId: profile.cricketId,
          targetName: target.name,
          targetCricketId: target.cricketId,
          createdAtMs: Date.now(),
          createdAt: serverTimestamp(),
        });
        showToast(`Following ${target.name}`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `follows/${followId}`);
    }
  };

  const handleToggleProfileLike = async (target: {
    uid: string;
    name: string;
    cricketId: string;
  }) => {
    if (!profile || target.uid === profile.uid) return;
    const likeId = `${profile.uid}_${target.uid}`;
    const already = profileLikes.some((l) => l.id === likeId);
    try {
      if (already) {
        await deleteDoc(doc(db, 'profileLikes', likeId));
      } else {
        await setDoc(doc(db, 'profileLikes', likeId), {
          likerUid: profile.uid,
          targetUid: target.uid,
          likerName: `${profile.firstName} ${profile.lastName}`,
          likerCricketId: profile.cricketId,
          createdAtMs: Date.now(),
          createdAt: serverTimestamp(),
        });
        showToast(`Liked ${target.name}'s profile`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `profileLikes/${likeId}`);
    }
  };

  // Admin & Developer handlers
  const handleToggleSuspend = async (
    target: PlayerProfile,
    suspend: boolean,
    reason: string
  ) => {
    if (!isStaff || !adminToken) return;
    const blocked = assertNoBlockedMarkup([reason]);
    if (blocked) {
      showToast(blocked);
      return;
    }
    try {
      await updateDoc(doc(db, 'players', target.uid), {
        suspended: suspend,
        suspendReason: suspend ? reason.trim().slice(0, 180) : '',
        updatedAt: serverTimestamp(),
      });
      showToast(
        suspend
          ? `Suspended ${target.firstName} ${target.lastName}`
          : `Unsuspended ${target.firstName} ${target.lastName}`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `players/${target.uid}`);
    }
  };

  const handleGrantStaffRole = async (target: PlayerProfile, role: StaffRole) => {
    if (!isStaff || !currentUid) return;
    const tag = role === 'admin_dev' ? 'Admin & Developer' : 'Developer';
    try {
      await setDoc(doc(db, 'staffRoles', target.uid), {
        uid: target.uid,
        role,
        tag,
        displayHandle: target.cricketId,
        grantedByUid: currentUid,
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'players', target.uid), {
        staffTag: tag,
        updatedAt: serverTimestamp(),
      });
      showToast(`Granted ${tag} tag to ${target.firstName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `staffRoles/${target.uid}`);
    }
  };

  const handleRevokeStaffRole = async (target: PlayerProfile) => {
    if (!isStaff) return;
    try {
      await deleteDoc(doc(db, 'staffRoles', target.uid));
      await updateDoc(doc(db, 'players', target.uid), {
        staffTag: '',
        updatedAt: serverTimestamp(),
      });
      showToast(`Revoked staff tag from ${target.firstName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `staffRoles/${target.uid}`);
    }
  };

  const handleSendRequestByProfile = async (target: PlayerProfile) => {
    if (!profile) return;
    if (target.uid === profile.uid) {
      showToast('You cannot send a friend request to yourself');
      return;
    }
    const reqId = makeFriendRequestId(profile.uid, target.uid);
    const existingReq = friendRequests.find((r) => r.id === reqId);
    if (existingReq && existingReq.status === 'accepted') {
      showToast(`Already friends with ${target.firstName}`);
      return;
    }
    if (existingReq && existingReq.status === 'pending') {
      showToast(`Request already pending with ${target.firstName}`);
      return;
    }
    try {
      if (existingReq && existingReq.status === 'declined') {
        await deleteDoc(doc(db, 'friendRequests', reqId));
      }
      await setDoc(doc(db, 'friendRequests', reqId), {
        fromUid: profile.uid,
        toUid: target.uid,
        fromName: `${profile.firstName} ${profile.lastName}`,
        fromCricketId: profile.cricketId,
        fromRole: profile.role,
        fromThemeStart: profile.themeStart,
        fromThemeEnd: profile.themeEnd,
        toName: `${target.firstName} ${target.lastName}`,
        toCricketId: target.cricketId,
        toRole: target.role,
        toThemeStart: target.themeStart,
        toThemeEnd: target.themeEnd,
        participants: [profile.uid, target.uid],
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Friend request sent to ${target.cricketId}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `friendRequests/${reqId}`);
    }
  };

  const handleSendRequestByCricketId = async (cricketId: string) => {
    if (!profile) return;
    const lower = cricketId.toLowerCase();
    if (lower === profile.cricketIdLower) {
      showToast('That is your own Cricket ID');
      return;
    }
    try {
      const q = query(
        collection(db, 'players'),
        where('cricketIdLower', '==', lower),
        where('isDiscoverable', '==', true),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        showToast(`No registered player found with ${cricketId}`);
        return;
      }
      await handleSendRequestByProfile(snap.docs[0].data() as PlayerProfile);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'players');
    }
  };

  const handleRespondRequest = async (
    requestId: string,
    status: 'accepted' | 'declined'
  ) => {
    try {
      await updateDoc(doc(db, 'friendRequests', requestId), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(status === 'accepted' ? 'Friend request accepted' : 'Request declined');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `friendRequests/${requestId}`
      );
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    try {
      await deleteDoc(doc(db, 'friendRequests', requestId));
      showToast('Connection removed');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `friendRequests/${requestId}`
      );
    }
  };

  const pendingRequests = friendRequests.filter(
    (r) => r.status === 'pending' && r.toUid === currentUid
  ).length;

  const acceptedFriends = friendRequests
    .filter((r) => r.status === 'accepted')
    .map((r) => {
      const isSender = r.fromUid === currentUid;
      return {
        uid: isSender ? r.toUid : r.fromUid,
        name: isSender ? r.toName : r.fromName,
        cricketId: isSender ? r.toCricketId : r.fromCricketId,
        role: isSender ? r.toRole : r.fromRole,
      };
    });

  const featuredMatch =
    matches.find((m) => m.status === 'live') ??
    matches.find((m) => m.status === 'upcoming') ??
    matches[0];

  const allThemes: ThemeSpec[] = [...PRESET_THEMES, ...customThemes];

  const myFollowers = follows.filter((f) => f.targetUid === currentUid);
  const myFollowing = follows.filter((f) => f.followerUid === currentUid);
  const myProfileLikesReceived = profileLikes.filter(
    (l) => l.targetUid === currentUid
  );
  const myBlogLikesCount = blogLikes.filter(
    (l) => l.authorUid === currentUid
  ).length;
  const myTotalLikes = myProfileLikesReceived.length + myBlogLikesCount;
  const myMatchesCount = matches.filter(
    (m) => m.hostUid === currentUid || m.umpireUid === currentUid
  ).length;
  const myBlogsCount = blogs.filter((b) => b.authorUid === currentUid).length;
  const myTeamsCount = teams.filter((t) => t.ownerId === currentUid).length;
  const myDaysActive = profile?.createdAtMs
    ? Math.max(0, Math.floor((Date.now() - profile.createdAtMs) / 86400000))
    : 0;

  const progressStats: PlayerProgressStats = {
    matches: myMatchesCount,
    blogs: myBlogsCount,
    likes: myTotalLikes,
    friends: acceptedFriends.length,
    followers: myFollowers.length,
    teams: myTeamsCount,
    daysActive: myDaysActive,
  };
  const { current: currentLevel } = getPlayerLevel(progressStats);

  if (connectionRefused) {
    return <RefusedToConnect />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'matches') setActiveMatchId(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        isSignedIn={Boolean(authUser)}
        isGuest={isGuest}
        staffTag={myStaffTag}
        profile={profile}
        pendingRequests={pendingRequests}
        onOpenAccountModal={() => setAccountModalOpen(true)}
        onAppInstalled={() => showToast('CrickMad-ness installed on your device!')}
        logoSlotRef={setLogoSlotEl}
        logoDetached={ballPhase !== 'idle'}
        onLogoPointerDown={handleLogoPointerDown}
      />

      {profile?.suspended && !isStaff && (
        <div className="border-b border-rose-500/40 bg-rose-950/60 px-4 py-3 text-center text-xs text-rose-100">
          Your account is currently suspended from posting or hosting.
          {profile.suspendReason ? ` Reason: ${profile.suspendReason}` : ''}
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {activeTab === 'home' && (
          <HomeView
            authReady={authReady}
            isSignedIn={Boolean(authUser)}
            isGuest={isGuest}
            staffTag={myStaffTag}
            profile={profile}
            levelNumber={currentLevel.level}
            levelTitle={currentLevel.title}
            followerCount={myFollowers.length}
            totalLikesCount={myTotalLikes}
            teamCount={teams.length}
            matchCount={matches.length}
            blogCount={blogs.length}
            friendCount={acceptedFriends.length}
            pendingRequests={pendingRequests}
            themeCount={customThemes.length}
            featuredMatch={featuredMatch}
            onContinueAsGuest={() => {
              setIsGuest(true);
              showToast('Browsing in Guest mode');
            }}
            onSignInGoogle={handleSignInGoogle}
            onSaveQuickProfile={async (data) => {
              await handleSaveProfile(data);
            }}
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMatchScorer={(matchId) => {
              setActiveMatchId(matchId);
              setActiveTab('matches');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAccountModal={() => setAccountModalOpen(true)}
            onCopy={handleCopy}
          />
        )}

        {activeTab === 'teams' && (
          <TeamsView
            isSignedIn={Boolean(authUser)}
            profile={profile}
            teams={teams}
            selectedTeamId={selectedTeamId}
            selectedMembers={selectedMembers}
            acceptedFriends={acceptedFriends}
            customThemes={customThemes}
            onSelectTeam={setSelectedTeamId}
            onCreateTeam={handleCreateTeam}
            onUpdateTeamTheme={handleUpdateTeamTheme}
            onToggleOpenToJoin={handleToggleOpenToJoin}
            onDeleteTeam={handleDeleteTeam}
            onJoinTeam={handleJoinTeam}
            onJoinByCode={handleJoinByCode}
            onLeaveTeam={handleLeaveTeam}
            onAddRosterPlayer={handleAddRosterPlayer}
            onSetCaptainRole={handleSetCaptainRole}
            onUpdateMemberPosition={handleUpdateMemberPosition}
            onToggleWicketKeeper={handleToggleWicketKeeper}
            onRemoveMember={handleRemoveMember}
            onCreateTheme={handleCreateTheme}
            onDeleteTheme={handleDeleteTheme}
            onHostMatchWithTeam={(teamId) => {
              setPrefillMatchTeamId(teamId);
              setActiveMatchId(null);
              setActiveTab('matches');
            }}
            onRequireProfile={() => setAccountModalOpen(true)}
            onCopy={handleCopy}
          />
        )}

        {activeTab === 'matches' && (
          <MatchesView
            isSignedIn={Boolean(authUser)}
            isGuest={isGuest}
            isStaff={isStaff}
            matches={matches}
            teams={teams}
            players={players}
            profile={profile}
            activeMatchId={activeMatchId}
            activeMatchDecisions={activeMatchDecisions}
            activeMatchMedia={activeMatchMedia}
            prefillTeamId={prefillMatchTeamId}
            onSelectMatch={setActiveMatchId}
            onClearPrefillTeam={() => setPrefillMatchTeamId(null)}
            onGoToTeams={() => {
              setActiveTab('teams');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLookupTeamByCode={handleLookupTeamByCode}
            onLoadTeamMembers={handleLoadTeamMembers}
            onCreateMatch={handleCreateMatch}
            onUpdateMatchScore={handleUpdateMatchScore}
            onDeleteMatch={handleDeleteMatch}
            onAcceptUmpire={handleAcceptUmpire}
            onLeaveUmpire={handleLeaveUmpire}
            onReleaseUmpire={handleReleaseUmpire}
            onSubmitUmpireDecision={handleSubmitUmpireDecision}
            onDeleteUmpireDecision={handleDeleteUmpireDecision}
            onUploadMatchMedia={handleUploadMatchMedia}
            onDeleteMatchMedia={handleDeleteMatchMedia}
            onRequireProfile={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === 'blogs' && (
          <BlogsView
            isSignedIn={Boolean(authUser)}
            isGuest={isGuest}
            isStaff={isStaff}
            profile={profile}
            blogs={blogs}
            blogLikes={blogLikes}
            blogSaves={blogSaves}
            follows={follows}
            teams={teams}
            matches={matches}
            onCreateBlog={handleCreateBlog}
            onDeleteBlog={handleDeleteBlog}
            onToggleBlogLike={handleToggleBlogLike}
            onToggleBlogSave={handleToggleBlogSave}
            onToggleFollow={handleToggleFollow}
            onOpenMatch={(matchId) => {
              setActiveMatchId(matchId);
              setActiveTab('matches');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onMessageUser={(targetUid) => {
              setChatTargetUid(targetUid);
              setActiveTab('chat');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRequireAuth={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === 'levels' && (
          <LevelsView
            isSignedIn={Boolean(authUser)}
            stats={progressStats}
            onRequireAuth={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === 'friends' && (
          <FriendsView
            isSignedIn={Boolean(authUser)}
            profile={profile}
            players={players}
            friendRequests={friendRequests}
            follows={follows}
            profileLikes={profileLikes}
            onSendRequestByProfile={handleSendRequestByProfile}
            onSendRequestByCricketId={handleSendRequestByCricketId}
            onRespondRequest={handleRespondRequest}
            onDeleteRequest={handleDeleteRequest}
            onToggleFollow={handleToggleFollow}
            onToggleProfileLike={handleToggleProfileLike}
            onChallengeFriend={() => {
              setActiveMatchId(null);
              setActiveTab('matches');
            }}
            onMessagePlayer={(targetUid) => {
              setChatTargetUid(targetUid);
              setActiveTab('chat');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCopy={handleCopy}
            onRequireProfile={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === 'chat' && (
          <ChatView
            isSignedIn={Boolean(authUser)}
            isStaff={isStaff}
            profile={profile}
            players={players}
            adminPlayers={adminPlayers}
            friendRequests={friendRequests}
            chatThreads={chatThreads}
            initialTargetUid={chatTargetUid}
            onClearInitialTarget={() => setChatTargetUid(null)}
            onRequireAuth={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === 'about' && (
          <AboutView
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            isSignedIn={Boolean(authUser)}
            isStaff={isStaff}
            currentUid={currentUid}
            players={players}
            teams={teams}
            follows={follows}
            teamCount={teams.length}
            matchCount={matches.length}
            playerCount={players.length}
            themeCount={customThemes.length}
            onToggleFollow={handleToggleFollow}
            onOpenTeam={(teamId) => {
              setSelectedTeamId(teamId);
              setActiveTab('teams');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onEnsureOfficialClub={() => handleEnsureOfficialClub(false)}
            onRequireAuth={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === 'suggestions' && (
          <SuggestionsView
            isSignedIn={Boolean(authUser)}
            isStaff={isStaff}
            profile={profile}
            mySuggestions={
              currentUid
                ? suggestions.filter((s) => s.uid === currentUid)
                : []
            }
            onSubmitSuggestion={handleSubmitSuggestion}
            onDeleteSuggestion={handleDeleteSuggestion}
            onRequireAuth={() => setAccountModalOpen(true)}
          />
        )}

        {activeTab === 'admin' && isStaff && currentUid && (
          adminToken ? (
            <AdminView
              myStaffTag={myStaffTag || 'Admin & Developer'}
              myUid={currentUid}
              players={players}
              staffRoles={staffRoles}
              teams={teams}
              matches={matches}
              blogs={blogs}
              blogLikes={blogLikes}
              follows={follows}
              profileLikes={profileLikes}
              suggestions={suggestions}
              onToggleSuspend={handleToggleSuspend}
              onGrantStaffRole={handleGrantStaffRole}
              onRevokeStaffRole={handleRevokeStaffRole}
              onDeleteBlog={handleDeleteBlog}
              onDeleteMatch={handleDeleteMatch}
              onDeleteTeam={handleDeleteTeam}
              onUpdateSuggestion={handleUpdateSuggestion}
              onDeleteSuggestion={handleDeleteSuggestion}
              onLockAndExit={() => void handleLockAdmin()}
            />
          ) : (
            <AdminPasskeyGate
              staffTag={myStaffTag || 'Admin & Developer'}
              onUnlocked={(token) => setAdminToken(token)}
              onCancel={() => setActiveTab('home')}
            />
          )
        )}
      </main>

      <footer className="border-t border-white/[0.08] py-6 pb-24 lg:pb-8">
        <div className="mx-auto flex flex-wrap items-center justify-between gap-4 max-w-6xl px-4 sm:px-6 lg:px-8 text-xs text-[#A69BB3]">
          <p className="flex items-center gap-2 font-display font-semibold text-white">
            <span>CrickMad-ness</span>
            <span className="text-white/25">·</span>
            <span className="tracking-widest uppercase pinksh-bright">PINKSH</span>
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setActiveTab('suggestions');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="rounded-lg border border-[#FFB156]/35 bg-[#14101C] px-3 py-1.5 font-semibold text-[#FFB156] hover:border-[#FF2E7E] hover:text-white transition-colors cursor-pointer"
            >
              Suggestions
            </button>
            <p className="hidden sm:block">
              Every player handle stamped with{' '}
              <span className="font-mono text-[#FFB156]">@Cricket.Lover@App</span>
            </p>
          </div>
        </div>
      </footer>

      <AccountModal
        isOpen={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        isSignedIn={Boolean(authUser)}
        isGuest={isGuest}
        authEmail={authUser?.email ?? null}
        profile={profile}
        staffTag={myStaffTag}
        levelNumber={currentLevel.level}
        levelTitle={currentLevel.title}
        followers={myFollowers}
        following={myFollowing}
        profileLikesReceived={myProfileLikesReceived}
        blogLikesCount={myBlogLikesCount}
        allThemes={allThemes}
        onContinueAsGuest={() => {
          setIsGuest(true);
          showToast('Browsing in Guest mode');
        }}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onSaveProfile={handleSaveProfile}
        onCreateTheme={profile ? handleCreateTheme : undefined}
        onCopy={handleCopy}
        onOpenAdminConsole={
          isStaff
            ? () => {
                setActiveTab('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            : undefined
        }
      />

      <LogoBallPhysics
        logoSrc="/assets/aistudio/image_0ba71723.png"
        anchorEl={logoSlotEl}
        phase={ballPhase}
        dragPoint={dragPoint}
        launchVelocity={launchVelocity}
        onPhaseChange={setBallPhase}
        onFinish={() => {
          setBallPhase('idle');
          setDragPoint(null);
          setLaunchVelocity(null);
        }}
      />

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-6 right-4 sm:right-6 z-50 rounded-xl border border-white/15 bg-[#1C1626] px-4 py-3 text-xs font-medium text-white shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
