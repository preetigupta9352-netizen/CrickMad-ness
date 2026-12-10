import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Gavel,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
  UserMinus,
  Users,
} from 'lucide-react';
import type {
  BallOutcome,
  DismissalType,
  Match,
  MatchFormat,
  MatchLineupPlayer,
  MatchMedia,
  MatchStatus,
  MatchType,
  PlayerProfile,
  Team,
  TeamMember,
  UmpireDecision,
  UmpireSignal,
} from '../types';
import { formatOvers, getRunRate } from '../utils/id';
import { getRequiredPlayersForMatchType } from '../utils/positions';
import MatchLineupPicker, { autoPickLineup } from './MatchLineupPicker';
import MatchMediaGallery from './MatchMediaGallery';

interface MatchesViewProps {
  isSignedIn: boolean;
  isGuest: boolean;
  isStaff: boolean;
  matches: Match[];
  teams: Team[];
  players: PlayerProfile[];
  profile: PlayerProfile | null;
  activeMatchId: string | null;
  activeMatchDecisions: UmpireDecision[];
  activeMatchMedia: MatchMedia[];
  prefillTeamId: string | null;
  onSelectMatch: (matchId: string | null) => void;
  onClearPrefillTeam: () => void;
  onGoToTeams: () => void;
  onLookupTeamByCode: (code: string) => Promise<Team | null>;
  onLoadTeamMembers: (teamId: string) => Promise<TeamMember[]>;
  onCreateMatch: (data: {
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
  }) => Promise<string | null>;
  onUpdateMatchScore: (match: Match) => Promise<void>;
  onDeleteMatch: (matchId: string) => Promise<void>;
  onAcceptUmpire: (match: Match) => Promise<void>;
  onLeaveUmpire: (match: Match) => Promise<void>;
  onReleaseUmpire: (match: Match) => Promise<void>;
  onSubmitUmpireDecision: (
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
  ) => Promise<void>;
  onDeleteUmpireDecision: (matchId: string, decisionId: string) => Promise<void>;
  onUploadMatchMedia: (data: {
    matchId: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    caption: string;
  }) => Promise<boolean>;
  onDeleteMatchMedia: (matchId: string, mediaId: string) => Promise<void>;
  onRequireProfile: () => void;
}

const FORMATS: { id: MatchFormat; defaultOvers: number }[] = [
  { id: 'Gully 6s', defaultOvers: 5 },
  { id: 'Turf T8', defaultOvers: 6 },
  { id: 'T10', defaultOvers: 10 },
  { id: 'T20', defaultOvers: 20 },
];

const MATCH_TYPES: MatchType[] = [
  '1v1 Single',
  '2v2 Duo',
  '3v3 Trio',
  '4v4 Squad',
  '5v5 Cage',
  '6v6 Box',
  '7v7 Turf',
  '8v8 Turf',
  '9v9 Club',
  '10v10 Club',
  '11v11 Full',
];

const BALL_BUTTONS: { label: string; value: BallOutcome; tone: string }[] = [
  { label: '0', value: '0', tone: 'bg-[#1C1626] text-white border-white/10 hover:border-white/30' },
  { label: '1', value: '1', tone: 'bg-[#1C1626] text-white border-white/10 hover:border-white/30' },
  { label: '2', value: '2', tone: 'bg-[#1C1626] text-white border-white/10 hover:border-white/30' },
  { label: '3', value: '3', tone: 'bg-[#1C1626] text-white border-white/10 hover:border-white/30' },
  { label: '4', value: '4', tone: 'bg-[#FF6B35]/20 text-[#FFB156] border-[#FF6B35]/40 hover:bg-[#FF6B35]/30' },
  { label: '6', value: '6', tone: 'vice-gradient text-white border-transparent hover:brightness-110' },
  { label: 'WD', value: 'WD', tone: 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25' },
  { label: 'NB', value: 'NB', tone: 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25' },
  { label: 'W', value: 'W', tone: 'bg-rose-600/25 text-rose-300 border-rose-500/45 hover:bg-rose-600/35' },
];

const DISMISSALS: Exclude<DismissalType, ''>[] = [
  'Caught',
  'Bowled',
  'LBW',
  'Run Out',
  'Stumped',
  'Hit Wicket',
];

const UMPIRE_SIGNALS: {
  signal: UmpireSignal;
  label: string;
  outcome?: BallOutcome;
  tone: string;
}[] = [
  {
    signal: 'OUT',
    label: 'OUT',
    outcome: 'W',
    tone: 'bg-rose-600/25 text-rose-200 border-rose-500/50 hover:bg-rose-600/40',
  },
  {
    signal: 'NOT OUT',
    label: 'NOT OUT',
    tone: 'bg-emerald-600/20 text-emerald-200 border-emerald-500/45 hover:bg-emerald-600/35',
  },
  {
    signal: 'FOUR',
    label: 'FOUR (4)',
    outcome: '4',
    tone: 'bg-[#FF6B35]/20 text-[#FFB156] border-[#FF6B35]/45 hover:bg-[#FF6B35]/35',
  },
  {
    signal: 'SIX',
    label: 'SIX (6)',
    outcome: '6',
    tone: 'vice-gradient text-white border-transparent hover:brightness-110',
  },
  {
    signal: 'WIDE',
    label: 'WIDE',
    outcome: 'WD',
    tone: 'bg-amber-500/20 text-amber-200 border-amber-500/40 hover:bg-amber-500/30',
  },
  {
    signal: 'NO BALL',
    label: 'NO BALL',
    outcome: 'NB',
    tone: 'bg-amber-500/20 text-amber-200 border-amber-500/40 hover:bg-amber-500/30',
  },
  {
    signal: 'FREE HIT',
    label: 'FREE HIT',
    tone: 'bg-[#FF2E7E]/20 text-[#FF8BB8] border-[#FF2E7E]/40 hover:bg-[#FF2E7E]/30',
  },
  {
    signal: 'THIRD UMPIRE',
    label: 'TV REVIEW',
    tone: 'bg-violet-500/20 text-violet-200 border-violet-400/40 hover:bg-violet-500/30',
  },
  {
    signal: 'LEG BYE',
    label: 'LEG BYE',
    tone: 'bg-[#1C1626] text-white border-white/15 hover:border-white/35',
  },
  {
    signal: 'BYE',
    label: 'BYE',
    tone: 'bg-[#1C1626] text-white border-white/15 hover:border-white/35',
  },
  {
    signal: 'DEAD BALL',
    label: 'DEAD BALL',
    tone: 'bg-[#1C1626] text-[#D8CFE2] border-white/15 hover:border-white/35',
  },
  {
    signal: 'OVER COMPLETE',
    label: 'OVER',
    tone: 'bg-[#1C1626] text-[#FFB156] border-white/15 hover:border-[#FFB156]/50',
  },
];

function signalBannerStyle(signal: UmpireSignal): string {
  switch (signal) {
    case 'OUT':
      return 'border-rose-500/60 bg-rose-950/50 text-rose-100';
    case 'NOT OUT':
      return 'border-emerald-500/50 bg-emerald-950/40 text-emerald-100';
    case 'SIX':
      return 'border-[#FF2E7E]/70 bg-gradient-to-r from-[#FF2E7E]/25 via-[#FF6B35]/20 to-[#14101C] text-white';
    case 'FOUR':
      return 'border-[#FF6B35]/60 bg-[#FF6B35]/15 text-[#FFE0B5]';
    case 'WIDE':
    case 'NO BALL':
      return 'border-amber-500/50 bg-amber-950/35 text-amber-100';
    case 'FREE HIT':
      return 'border-[#FF2E7E]/50 bg-[#FF2E7E]/15 text-white';
    case 'THIRD UMPIRE':
      return 'border-violet-400/60 bg-violet-950/45 text-violet-100';
    default:
      return 'border-white/15 bg-[#1C1626] text-white';
  }
}

function signalTagStyle(signal: UmpireSignal): string {
  switch (signal) {
    case 'OUT':
      return 'bg-rose-600/30 text-rose-200';
    case 'NOT OUT':
      return 'bg-emerald-600/25 text-emerald-200';
    case 'SIX':
      return 'vice-gradient text-white';
    case 'FOUR':
      return 'bg-[#FF6B35]/25 text-[#FFB156]';
    case 'WIDE':
    case 'NO BALL':
      return 'bg-amber-500/20 text-amber-200';
    case 'THIRD UMPIRE':
      return 'bg-violet-500/25 text-violet-200';
    case 'FREE HIT':
      return 'bg-[#FF2E7E]/25 text-[#FF8BB8]';
    default:
      return 'bg-white/10 text-white/90';
  }
}

function shortTagFrom(name: string, fallback: string): string {
  const clean = name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
  return clean.length >= 2 ? clean : fallback;
}

function computeNextMatchForBall(match: Match, outcome: BallOutcome): Match {
  const maxBalls = match.overs * 6;
  const maxWickets = 10;
  const innKey = match.currentInnings === 1 ? 'innings1' : 'innings2';
  const inn = {
    ...match[innKey],
    history: [...match[innKey].history, outcome].slice(-450),
  };

  if (outcome === 'WD' || outcome === 'NB') {
    inn.runs += 1;
  } else if (outcome === 'W') {
    inn.wickets += 1;
    inn.balls += 1;
  } else {
    inn.runs += parseInt(outcome, 10);
    inn.balls += 1;
  }

  const updated: Match = {
    ...match,
    status: 'live',
    [innKey]: inn,
  };

  if (match.currentInnings === 1) {
    if (inn.balls >= maxBalls || inn.wickets >= maxWickets) {
      updated.currentInnings = 2;
    }
  } else {
    const target = match.innings1.runs + 1;
    if (inn.runs >= target) {
      updated.status = 'completed';
      updated.resultText = `${match.teamBName} won by ${Math.max(
        1,
        maxWickets - inn.wickets
      )} wickets`;
    } else if (inn.balls >= maxBalls || inn.wickets >= maxWickets) {
      updated.status = 'completed';
      if (inn.runs === match.innings1.runs) {
        updated.resultText = 'Match Tied';
      } else {
        updated.resultText = `${match.teamAName} won by ${
          match.innings1.runs - inn.runs
        } runs`;
      }
    }
  }

  return updated;
}

function formatDecisionTime(ms: number): string {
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

export default function MatchesView({
  isSignedIn,
  isGuest,
  isStaff,
  matches,
  teams,
  players,
  profile,
  activeMatchId,
  activeMatchDecisions,
  activeMatchMedia,
  prefillTeamId,
  onSelectMatch,
  onClearPrefillTeam,
  onGoToTeams,
  onLookupTeamByCode,
  onLoadTeamMembers,
  onCreateMatch,
  onUpdateMatchScore,
  onDeleteMatch,
  onAcceptUmpire,
  onLeaveUmpire,
  onReleaseUmpire,
  onSubmitUmpireDecision,
  onDeleteUmpireDecision,
  onUploadMatchMedia,
  onDeleteMatchMedia,
  onRequireProfile,
}: MatchesViewProps) {
  const [filter, setFilter] = useState<'all' | 'needs_umpire' | MatchStatus>('all');
  const [query, setQuery] = useState('');
  const [showHostForm, setShowHostForm] = useState(false);

  const [title, setTitle] = useState('');
  const [teamAId, setTeamAId] = useState(teams[0]?.id ?? '');
  const [tagCodeInput, setTagCodeInput] = useState('');
  const [taggedTeam, setTaggedTeam] = useState<Team | null>(null);
  const [tagError, setTagError] = useState('');
  const [teamBId, setTeamBId] = useState(teams[1]?.id ?? 'custom_b');
  const [customTeamB, setCustomTeamB] = useState('');
  const [matchType, setMatchType] = useState<MatchType>('6v6 Box');
  const [format, setFormat] = useState<MatchFormat>('Turf T8');
  const [overs, setOvers] = useState(6);
  const [venue, setVenue] = useState('');
  const [scheduledAt, setScheduledAt] = useState('Tonight · 9:00 PM');
  const [stakes, setStakes] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [requestedUmpireUid, setRequestedUmpireUid] = useState('');
  const [creating, setCreating] = useState(false);

  // Required squad & position selection state
  const [teamARoster, setTeamARoster] = useState<TeamMember[]>([]);
  const [loadingRosterA, setLoadingRosterA] = useState(false);
  const [teamALineup, setTeamALineup] = useState<MatchLineupPlayer[]>([]);

  const [teamBRoster, setTeamBRoster] = useState<TeamMember[]>([]);
  const [loadingRosterB, setLoadingRosterB] = useState(false);
  const [teamBLineup, setTeamBLineup] = useState<MatchLineupPlayer[]>([]);

  const requiredPlayers = getRequiredPlayersForMatchType(matchType);
  const registeredUmpires = players.filter((p) => p.isUmpire);

  // Sync default Team A when teams load
  useEffect(() => {
    if (!teamAId && teams.length > 0) {
      setTeamAId(teams[0].id);
    }
  }, [teamAId, teams]);

  // Load Team A real roster whenever host form is open and Team A changes
  useEffect(() => {
    if (!showHostForm || !teamAId) {
      setTeamARoster([]);
      setTeamALineup([]);
      return;
    }
    let active = true;
    setLoadingRosterA(true);
    void onLoadTeamMembers(teamAId)
      .then((members) => {
        if (!active) return;
        setTeamARoster(members);
        setTeamALineup(autoPickLineup(members, Math.min(requiredPlayers, members.length)));
      })
      .finally(() => {
        if (active) setLoadingRosterA(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHostForm, teamAId, onLoadTeamMembers]);

  // Load Team B real roster when a registered Team B is selected
  useEffect(() => {
    if (!showHostForm || !teamBId || teamBId === 'custom_b' || teamBId === teamAId) {
      setTeamBRoster([]);
      setTeamBLineup([]);
      return;
    }
    let active = true;
    setLoadingRosterB(true);
    void onLoadTeamMembers(teamBId)
      .then((members) => {
        if (!active) return;
        setTeamBRoster(members);
        setTeamBLineup(autoPickLineup(members, Math.min(requiredPlayers, members.length)));
      })
      .finally(() => {
        if (active) setLoadingRosterB(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHostForm, teamBId, teamAId, onLoadTeamMembers]);

  // Trim or auto-top-up selected lineups when match size changes
  useEffect(() => {
    setTeamALineup((prev) => {
      if (prev.length > requiredPlayers) {
        const sliced = prev.slice(0, requiredPlayers);
        if (sliced.length > 0 && !sliced.some((p) => p.isCaptain)) {
          sliced[0] = { ...sliced[0], isCaptain: true, isViceCaptain: false };
        }
        return sliced;
      }
      if (prev.length < requiredPlayers && teamARoster.length >= requiredPlayers) {
        return autoPickLineup(teamARoster, requiredPlayers);
      }
      return prev;
    });
    setTeamBLineup((prev) => {
      if (prev.length > requiredPlayers) {
        const sliced = prev.slice(0, requiredPlayers);
        if (sliced.length > 0 && !sliced.some((p) => p.isCaptain)) {
          sliced[0] = { ...sliced[0], isCaptain: true, isViceCaptain: false };
        }
        return sliced;
      }
      return prev;
    });
  }, [requiredPlayers, teamARoster]);

  // Umpire decision desk state
  const [dismissal, setDismissal] = useState<Exclude<DismissalType, ''>>('Caught');
  const [decisionNote, setDecisionNote] = useState('');
  const [syncToScoreboard, setSyncToScoreboard] = useState(true);
  const [sendingDecision, setSendingDecision] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  useEffect(() => {
    if (prefillTeamId) {
      setTeamAId(prefillTeamId);
      const other = teams.find((t) => t.id !== prefillTeamId);
      setTeamBId(other?.id ?? 'custom_b');
      setShowHostForm(true);
      onClearPrefillTeam();
    }
  }, [prefillTeamId, teams, onClearPrefillTeam]);

  const activeMatch = matches.find((m) => m.id === activeMatchId);
  const isHost = Boolean(profile && activeMatch && activeMatch.hostUid === profile.uid);
  const isAssignedUmpire = Boolean(
    profile &&
      activeMatch &&
      activeMatch.umpireUid === profile.uid &&
      activeMatch.umpireStatus === 'accepted'
  );
  const canControlScoreboard = isAssignedUmpire || isStaff;
  const isRegisteredUmpire = Boolean(profile?.isUmpire);
  const isSuspended = Boolean(profile?.suspended && !isStaff);

  const isMatchOpenForUmpire = (m: Match) =>
    m.status !== 'completed' &&
    m.needsUmpire !== false &&
    !m.umpireUid &&
    m.umpireStatus !== 'none';

  const openUmpireCount = matches.filter(isMatchOpenForUmpire).length;

  const filteredMatches = matches.filter((m) => {
    if (filter === 'needs_umpire') {
      if (!isMatchOpenForUmpire(m)) return false;
    } else if (filter !== 'all' && m.status !== filter) {
      return false;
    }
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      m.title.toLowerCase().includes(q) ||
      m.teamAName.toLowerCase().includes(q) ||
      m.teamBName.toLowerCase().includes(q) ||
      m.venue.toLowerCase().includes(q) ||
      (m.umpireName ?? '').toLowerCase().includes(q)
    );
  });

  const handleResolveTagCode = async () => {
    const clean = tagCodeInput.trim().toUpperCase();
    if (!clean) return;
    setTagError('');
    const found = await onLookupTeamByCode(clean);
    if (!found) {
      setTaggedTeam(null);
      setTagError(`No open team found for code ${clean}`);
      return;
    }
    setTaggedTeam(found);
    setTeamAId(found.id);
  };

  const handleHostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireProfile();
      return;
    }
    if (creating || isSuspended) return;

    const pickedA =
      teams.find((t) => t.id === teamAId) ||
      (taggedTeam && taggedTeam.id === teamAId ? taggedTeam : taggedTeam);

    if (!pickedA) {
      setTagError('Select a registered team or tag one using its Team Join Code.');
      return;
    }

    const pickedB = teams.find((t) => t.id === teamBId && t.id !== pickedA.id);
    const teamAName = pickedA.name.slice(0, 60);
    const teamBName = (pickedB?.name ?? customTeamB.trim()).slice(0, 60);
    if (!teamBName) return;

    const teamACode = pickedA.shortCode;
    const teamBCode = pickedB?.shortCode ?? shortTagFrom(teamBName, 'TMB');

    if (teamALineup.length !== requiredPlayers) {
      setTagError(
        `Select exactly ${requiredPlayers} playing member${requiredPlayers === 1 ? '' : 's'} for ${teamAName} (${matchType}).`
      );
      return;
    }

    const capA = teamALineup.find((p) => p.isCaptain);
    if (!capA) {
      setTagError(`Select a Captain (C) for ${teamAName}.`);
      return;
    }

    const capB = teamBLineup.find((p) => p.isCaptain) ?? teamBLineup[0];
    const reqUmp = registeredUmpires.find((u) => u.uid === requestedUmpireUid);

    setTagError('');
    setCreating(true);
    try {
      const newId = await onCreateMatch({
        title: (title.trim() || `${teamACode} vs ${teamBCode} · ${matchType}`).slice(0, 80),
        teamAId: pickedA.id,
        teamBId: pickedB?.id ?? 'custom_b',
        teamAName,
        teamBName,
        teamACode,
        teamBCode,
        taggedTeamCode: pickedA.joinCode,
        matchType,
        format,
        overs: Math.max(1, Math.min(50, overs)),
        venue: (venue.trim() || pickedA.homeTurf || 'Night Turf').slice(0, 80),
        scheduledAt: (scheduledAt.trim() || 'Tonight · 9:00 PM').slice(0, 60),
        stakes: stakes.trim().slice(0, 120),
        isPublic,
        needsUmpire: true,
        playersPerSide: requiredPlayers,
        teamACaptainId: capA.id,
        teamACaptainName: capA.name,
        teamBCaptainId: capB?.id ?? '',
        teamBCaptainName: capB?.name ?? '',
        teamALineup,
        teamBLineup: pickedB ? teamBLineup : [],
        requestedUmpireUid: reqUmp?.uid ?? '',
        requestedUmpireName: reqUmp ? `${reqUmp.firstName} ${reqUmp.lastName}` : '',
        requestedUmpireCricketId: reqUmp?.cricketId ?? '',
      });
      setTitle('');
      setCustomTeamB('');
      setVenue('');
      setStakes('');
      setTagCodeInput('');
      setTaggedTeam(null);
      setTagError('');
      setRequestedUmpireUid('');
      setShowHostForm(false);
      if (newId) onSelectMatch(newId);
    } finally {
      setCreating(false);
    }
  };

  const applyBall = async (match: Match, outcome: BallOutcome) => {
    if (match.status === 'completed' || !canControlScoreboard) return;
    await onUpdateMatchScore(computeNextMatchForBall(match, outcome));
  };

  const undoBall = async (match: Match) => {
    if (!canControlScoreboard || match.status === 'completed') return;
    const innKey = match.currentInnings === 1 ? 'innings1' : 'innings2';
    const inn = match[innKey];
    if (inn.history.length === 0) return;

    const last = inn.history[inn.history.length - 1];
    const nextHistory = inn.history.slice(0, -1);
    let runs = inn.runs;
    let wickets = inn.wickets;
    let balls = inn.balls;

    if (last === 'WD' || last === 'NB') {
      runs = Math.max(0, runs - 1);
    } else if (last === 'W') {
      wickets = Math.max(0, wickets - 1);
      balls = Math.max(0, balls - 1);
    } else {
      runs = Math.max(0, runs - parseInt(last, 10));
      balls = Math.max(0, balls - 1);
    }

    await onUpdateMatchScore({
      ...match,
      status: 'live',
      resultText: '',
      [innKey]: { runs, wickets, balls, history: nextHistory },
    });
  };

  const switchInnings = async (match: Match) => {
    if (!canControlScoreboard || match.status === 'completed') return;
    await onUpdateMatchScore({
      ...match,
      status: 'live',
      currentInnings: match.currentInnings === 1 ? 2 : 1,
    });
  };

  const finishMatchNow = async (match: Match) => {
    if (!canControlScoreboard || match.status === 'completed') return;
    const r1 = match.innings1.runs;
    const r2 = match.innings2.runs;
    let resultText = 'Match Tied';
    if (r1 > r2) resultText = `${match.teamAName} won by ${r1 - r2} runs`;
    if (r2 > r1)
      resultText = `${match.teamBName} won by ${Math.max(
        1,
        10 - match.innings2.wickets
      )} wickets`;
    await onUpdateMatchScore({
      ...match,
      status: 'completed',
      resultText,
    });
  };

  const handleBroadcastDecision = async (
    match: Match,
    signal: UmpireSignal,
    outcome?: BallOutcome
  ) => {
    if (!isAssignedUmpire || match.status === 'completed' || sendingDecision) return;
    const activeInn =
      match.currentInnings === 1 ? match.innings1 : match.innings2;
    const shouldApply = Boolean(syncToScoreboard && outcome);
    const updatedMatch = shouldApply && outcome
      ? computeNextMatchForBall(match, outcome)
      : undefined;

    setSendingDecision(true);
    try {
      await onSubmitUmpireDecision(
        match,
        {
          signal,
          dismissal: signal === 'OUT' ? dismissal : '',
          innings: match.currentInnings,
          overBall: formatOvers(activeInn.balls),
          note: decisionNote.trim().slice(0, 140),
          appliedToScore: shouldApply,
        },
        updatedMatch
      );
      setDecisionNote('');
    } finally {
      setSendingDecision(false);
    }
  };

  if (!isSignedIn && !isGuest) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14101C] p-10 sm:p-14 text-center my-6">
        <Trophy className="mx-auto h-8 w-8 text-[#FFB156]" />
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-white">
          Sign in to host, score &amp; umpire live matches
        </h1>
        <p className="mt-2 mx-auto max-w-md text-sm text-[#A69BB3]">
          Hosted matches, ball-by-ball scoreboards, and official umpire decisions sync in real time.
        </p>
        <button
          type="button"
          onClick={onRequireProfile}
          className="mt-6 h-11 rounded-lg px-6 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
        >
          Sign Up / Sign In or Guest
        </button>
      </div>
    );
  }

  if (activeMatch) {
    const activeInn =
      activeMatch.currentInnings === 1
        ? activeMatch.innings1
        : activeMatch.innings2;
    const battingTeamName =
      activeMatch.currentInnings === 1
        ? activeMatch.teamAName
        : activeMatch.teamBName;
    const target = activeMatch.innings1.runs + 1;
    const runsNeeded = Math.max(0, target - activeMatch.innings2.runs);
    const ballsLeft = Math.max(0, activeMatch.overs * 6 - activeMatch.innings2.balls);
    const rrr = ballsLeft > 0 ? ((runsNeeded / ballsLeft) * 6).toFixed(2) : '0.00';
    const latestDecision = activeMatchDecisions[0];
    const openForUmpire = isMatchOpenForUmpire(activeMatch);

    return (
      <div className="space-y-6 pb-20 md:pb-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectMatch(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#A69BB3] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            All Matches
          </button>
          <div className="flex items-center gap-4">
            <span className="text-xs text-[#A69BB3]">
              Hosted by{' '}
              <span className="font-mono text-[#FFB156]">
                {activeMatch.hostCricketId}
              </span>
            </span>
            {isHost && (
              <button
                type="button"
                onClick={async () => {
                  await onDeleteMatch(activeMatch.id);
                  onSelectMatch(null);
                }}
                aria-label="Delete match"
                className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>

        {/* Official Match Umpire Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#14101C] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1C1626] border border-white/10 text-[#FFB156]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {activeMatch.umpireStatus === 'accepted' && activeMatch.umpireName ? (
                <>
                  <p className="text-xs font-semibold text-[#FFB156]">
                    Official Match Umpire
                    {activeMatch.umpireLevel ? ` · ${activeMatch.umpireLevel}` : ''}
                    {isAssignedUmpire ? ' (You)' : ''}
                  </p>
                  <p className="truncate text-sm font-bold text-white">
                    {activeMatch.umpireName}{' '}
                    <span className="font-mono text-xs font-normal text-[#A69BB3]">
                      {activeMatch.umpireCricketId}
                    </span>
                  </p>
                </>
              ) : openForUmpire ? (
                <>
                  <p className="text-xs font-semibold text-[#FFB156]">
                    Open for Umpire
                    {activeMatch.requestedUmpireName
                      ? ` · Invited: ${activeMatch.requestedUmpireName}`
                      : ''}
                  </p>
                  <p className="text-sm text-[#D8CFE2]">
                    {activeMatch.requestedUmpireName
                      ? `Requested ${activeMatch.requestedUmpireName} (${activeMatch.requestedUmpireCricketId}) — any registered umpire can also accept.`
                      : 'Accept this match as umpire to broadcast live decisions from the app.'}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold text-[#A69BB3]">
                    Match Official
                  </p>
                  <p className="text-sm text-[#A69BB3]">
                    No umpire requested for this match.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {openForUmpire && isRegisteredUmpire && (
              <button
                type="button"
                disabled={acceptingId === activeMatch.id}
                onClick={async () => {
                  setAcceptingId(activeMatch.id);
                  try {
                    await onAcceptUmpire(activeMatch);
                  } finally {
                    setAcceptingId(null);
                  }
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Gavel className="h-3.5 w-3.5" />
                {acceptingId === activeMatch.id
                  ? 'Accepting...'
                  : 'Accept & Become Umpire'}
              </button>
            )}

            {openForUmpire && !isRegisteredUmpire && (
              <button
                type="button"
                onClick={onRequireProfile}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#1C1626] px-4 text-xs font-semibold text-white hover:border-[#FFB156] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#FFB156]" />
                Enable Umpire in Profile
              </button>
            )}

            {isAssignedUmpire && activeMatch.status !== 'completed' && (
              <button
                type="button"
                onClick={() => void onLeaveUmpire(activeMatch)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-medium text-[#D8CFE2] hover:border-rose-500/50 hover:text-rose-200 cursor-pointer"
              >
                <UserMinus className="h-3.5 w-3.5" />
                Step Down
              </button>
            )}

            {isHost &&
              !isAssignedUmpire &&
              activeMatch.umpireStatus === 'accepted' &&
              activeMatch.status !== 'completed' && (
                <button
                  type="button"
                  onClick={() => void onReleaseUmpire(activeMatch)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-medium text-rose-200 hover:bg-rose-600/20 cursor-pointer"
                >
                  Release Umpire
                </button>
              )}
          </div>
        </div>

        {/* Live Latest Umpire Signal Banner */}
        {latestDecision && (
          <div
            className={`rounded-2xl border p-5 sm:p-6 transition-all ${signalBannerStyle(
              latestDecision.signal
            )}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider opacity-80">
                  Official Umpire Decision · Inn {latestDecision.innings} · Ov{' '}
                  {latestDecision.overBall}
                  {latestDecision.createdAtMs
                    ? ` · ${formatDecisionTime(latestDecision.createdAtMs)}`
                    : ''}
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                  <span className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                    {latestDecision.signal}
                  </span>
                  {latestDecision.dismissal && (
                    <span className="text-sm font-semibold opacity-95">
                      ({latestDecision.dismissal})
                    </span>
                  )}
                  {latestDecision.appliedToScore && (
                    <span className="rounded bg-black/30 px-2 py-0.5 font-mono text-[11px]">
                      Synced to score
                    </span>
                  )}
                </div>
                {latestDecision.note && (
                  <p className="mt-1.5 text-sm opacity-90">{latestDecision.note}</p>
                )}
              </div>
              <div className="text-right text-xs opacity-80">
                <p className="font-semibold">{latestDecision.umpireName}</p>
                <p className="font-mono text-[11px]">
                  {latestDecision.umpireCricketId}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main Scoreboard Card */}
        <div className="rounded-2xl border border-white/10 bg-[#14101C] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#FFB156]">
                {activeMatch.status === 'live'
                  ? 'Live Scoring'
                  : activeMatch.status === 'completed'
                  ? 'Final Result (Locked)'
                  : 'Scheduled'}{' '}
                · {activeMatch.matchType || 'Turf'} · {activeMatch.format} ·{' '}
                {activeMatch.overs} Overs
                {activeMatch.taggedTeamCode
                  ? ` · Tag ${activeMatch.taggedTeamCode}`
                  : ''}
              </p>
              <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white">
                {activeMatch.title}
              </h1>
              <p className="mt-1 text-sm text-[#A69BB3]">
                {activeMatch.venue} · {activeMatch.scheduledAt}
              </p>
            </div>
            {activeMatch.stakes && (
              <p className="text-xs text-[#D8CFE2] max-w-xs">
                Stakes: {activeMatch.stakes}
              </p>
            )}
          </div>

          {activeMatch.resultText && (
            <div className="mt-6 flex items-center gap-3 rounded-xl px-5 py-4 text-white vice-gradient">
              <Trophy className="h-5 w-5 shrink-0" />
              <p className="font-display text-lg font-bold">
                {activeMatch.resultText}
              </p>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 border-y border-white/[0.08] py-6">
            <div
              className={
                activeMatch.currentInnings === 1 &&
                activeMatch.status !== 'completed'
                  ? 'opacity-100'
                  : 'opacity-70'
              }
            >
              <p className="text-xs text-[#A69BB3]">
                1st Innings · {activeMatch.teamAName} ({activeMatch.teamACode})
              </p>
              <p className="mt-2 font-mono text-4xl sm:text-5xl font-semibold tabular-nums text-white">
                {activeMatch.innings1.runs}/{activeMatch.innings1.wickets}
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-[#A69BB3]">
                Overs {formatOvers(activeMatch.innings1.balls)} /{' '}
                {activeMatch.overs}.0 · CRR{' '}
                {getRunRate(
                  activeMatch.innings1.runs,
                  activeMatch.innings1.balls
                )}
              </p>
            </div>

            <div
              className={
                activeMatch.currentInnings === 2 &&
                activeMatch.status !== 'completed'
                  ? 'opacity-100'
                  : 'opacity-70'
              }
            >
              <p className="text-xs text-[#A69BB3]">
                2nd Innings · {activeMatch.teamBName} ({activeMatch.teamBCode})
              </p>
              <p className="mt-2 font-mono text-4xl sm:text-5xl font-semibold tabular-nums text-white">
                {activeMatch.innings2.runs}/{activeMatch.innings2.wickets}
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-[#A69BB3]">
                Overs {formatOvers(activeMatch.innings2.balls)} /{' '}
                {activeMatch.overs}.0 · CRR{' '}
                {getRunRate(
                  activeMatch.innings2.runs,
                  activeMatch.innings2.balls
                )}
              </p>
            </div>
          </div>

          {activeMatch.currentInnings === 2 &&
            activeMatch.status !== 'completed' && (
              <p className="mt-4 font-mono text-sm tabular-nums text-[#FFB156]">
                Target {target}: {activeMatch.teamBName} need {runsNeeded} runs
                off {ballsLeft} balls (RRR {rrr})
              </p>
            )}

          <div className="mt-6">
            <p className="text-xs text-[#A69BB3]">
              Recent deliveries · {battingTeamName}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2 min-h-[38px]">
              {activeInn.history.length === 0 ? (
                <span className="text-xs text-white/35">
                  {isHost
                    ? 'Tap a scoring button below to bowl the first delivery.'
                    : isAssignedUmpire
                    ? 'Use your Umpire Decision Desk below to signal the first call.'
                    : 'Waiting for the first delivery.'}
                </span>
              ) : (
                activeInn.history.slice(-12).map((b, idx) => (
                  <span
                    key={`${b}-${idx}`}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg font-mono text-xs font-semibold tabular-nums ${
                      b === '6'
                        ? 'vice-gradient text-white'
                        : b === '4'
                        ? 'bg-[#FF6B35]/25 text-[#FFB156]'
                        : b === 'W'
                        ? 'bg-rose-600/30 text-rose-200'
                        : b === 'WD' || b === 'NB'
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-[#0B0810] text-white/85 border border-white/10'
                    }`}
                  >
                    {b}
                  </span>
                ))
              )}
            </div>
          </div>

          {activeMatch.status !== 'completed' && canControlScoreboard && (
            <div className="mt-8 space-y-4">
              <p className="text-xs font-semibold text-[#FFB156]">
                {isAssignedUmpire
                  ? 'Official Umpire Ball-by-Ball Scoreboard'
                  : 'Admin / Developer Scoreboard Override'}
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-9 gap-2.5">
                {BALL_BUTTONS.map((btn) => (
                  <button
                    key={btn.value}
                    type="button"
                    onClick={() => void applyBall(activeMatch, btn.value)}
                    className={`h-12 rounded-xl border font-mono text-sm font-semibold transition-all cursor-pointer active:scale-95 ${btn.tone}`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void undoBall(activeMatch)}
                  disabled={activeInn.history.length === 0}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-4 text-xs font-medium text-[#A69BB3] hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Undo Last Ball
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void switchInnings(activeMatch)}
                    className="h-10 rounded-lg border border-white/15 bg-[#1C1626] px-4 text-xs font-semibold text-white hover:border-[#FF6B35] cursor-pointer"
                  >
                    Switch to {activeMatch.currentInnings === 1 ? '2nd' : '1st'}{' '}
                    Innings
                  </button>
                  <button
                    type="button"
                    onClick={() => void finishMatchNow(activeMatch)}
                    className="h-10 rounded-lg border border-rose-500/40 bg-rose-600/15 px-4 text-xs font-semibold text-rose-200 hover:bg-rose-600/25 cursor-pointer"
                  >
                    End &amp; Lock Match
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeMatch.status !== 'completed' && !canControlScoreboard && (
            <p className="mt-6 text-xs text-[#A69BB3] border-t border-white/[0.08] pt-4">
              Scoreboard locked — <strong className="text-white">only the accepted Official Umpire</strong> can edit live scores and end the match.
            </p>
          )}
        </div>

        {/* Official Umpire Decision Desk (for the accepted umpire) */}
        {isAssignedUmpire && activeMatch.status !== 'completed' && (
          <div className="rounded-2xl border border-[#FFB156]/35 bg-[#14101C] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFB156]">
                  <Gavel className="h-4 w-4" />
                  Live Umpire Decision Desk
                </p>
                <h2 className="mt-1 text-xl font-bold text-white">
                  Give Official Decision
                </h2>
                <p className="mt-0.5 text-xs text-[#A69BB3]">
                  Every tap broadcasts instantly to everyone watching this match (Innings{' '}
                  {activeMatch.currentInnings}, Over {formatOvers(activeInn.balls)}).
                </p>
              </div>
              <label className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#0B0810] px-3 py-2 text-xs text-[#D8CFE2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncToScoreboard}
                  onChange={(e) => setSyncToScoreboard(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#FF2E7E]"
                />
                Auto-sync OUT / 4 / 6 / WD / NB to score
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <label className="sm:col-span-4 block">
                <span className="text-xs font-medium text-[#A69BB3]">
                  Dismissal Type (used for OUT)
                </span>
                <select
                  value={dismissal}
                  onChange={(e) =>
                    setDismissal(e.target.value as Exclude<DismissalType, ''>)
                  }
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FFB156] focus:outline-none"
                >
                  {DISMISSALS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sm:col-span-8 block">
                <span className="text-xs font-medium text-[#A69BB3]">
                  Decision Note (Optional)
                </span>
                <input
                  type="text"
                  maxLength={140}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  placeholder="Optional remark (e.g. front foot over line, clean catch)"
                  className="mt-1.5 h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FFB156] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {UMPIRE_SIGNALS.map((item) => (
                <button
                  key={item.signal}
                  type="button"
                  disabled={sendingDecision}
                  onClick={() =>
                    void handleBroadcastDecision(
                      activeMatch,
                      item.signal,
                      item.outcome
                    )
                  }
                  className={`h-12 rounded-xl border px-2 font-mono text-xs font-bold tracking-wide transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${item.tone}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Umpire Decision Log */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-white">
              Official Decision Log
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#A69BB3]">
              {activeMatchDecisions.length} call
              {activeMatchDecisions.length === 1 ? '' : 's'}
            </span>
          </div>

          {activeMatchDecisions.length === 0 ? (
            <p className="mt-4 text-xs text-[#A69BB3]">
              No umpire decisions recorded for this match yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-white/[0.08]">
              {activeMatchDecisions.map((dec) => (
                <div
                  key={dec.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-1 font-mono text-[11px] font-bold ${signalTagStyle(
                        dec.signal
                      )}`}
                    >
                      {dec.signal}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm text-white truncate">
                        {dec.dismissal ? `${dec.dismissal} · ` : ''}
                        {dec.note || `Inn ${dec.innings} · Over ${dec.overBall}`}
                      </p>
                      <p className="text-[11px] text-[#A69BB3] font-mono">
                        Inn {dec.innings} · Ov {dec.overBall}
                        {dec.createdAtMs
                          ? ` · ${formatDecisionTime(dec.createdAtMs)}`
                          : ''}{' '}
                        · {dec.umpireName}
                        {dec.appliedToScore ? ' · Score synced' : ''}
                      </p>
                    </div>
                  </div>
                  {(isAssignedUmpire || isHost) &&
                    activeMatch.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          void onDeleteUmpireDecision(activeMatch.id, dec.id)
                        }
                        title="Remove decision"
                        aria-label="Remove decision"
                        className="text-xs text-[#A69BB3] hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Playing Lineups, Captains & Positions */}
        {((activeMatch.teamALineup && activeMatch.teamALineup.length > 0) ||
          (activeMatch.teamBLineup && activeMatch.teamBLineup.length > 0)) && (
          <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#FF5E9C]" />
                <h2 className="text-base font-bold text-white">
                  Playing Lineups &amp; Positions
                </h2>
              </div>
              {activeMatch.playersPerSide && (
                <span className="font-mono text-xs text-[#FFB156]">
                  {activeMatch.playersPerSide}v{activeMatch.playersPerSide} ·{' '}
                  {activeMatch.matchType || `${activeMatch.playersPerSide} per side`}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeMatch.teamALineup && activeMatch.teamALineup.length > 0 && (
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white">
                      {activeMatch.teamAName}{' '}
                      <span className="font-mono text-xs text-[#A69BB3]">
                        ({activeMatch.teamACode})
                      </span>
                    </p>
                    {activeMatch.teamACaptainName && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF5E9C]">
                        <Crown className="h-3 w-3" />
                        {activeMatch.teamACaptainName}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {activeMatch.teamALineup.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] text-[#FFB156]">
                            #{String(p.jerseyNumber).padStart(2, '0')}
                          </span>
                          <span className="truncate font-medium text-white">
                            {p.name}
                          </span>
                          {p.isCaptain && (
                            <span className="rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF85C2]">
                              C
                            </span>
                          )}
                          {p.isViceCaptain && (
                            <span className="rounded bg-[#FFB156]/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFB156]">
                              VC
                            </span>
                          )}
                          {p.isWicketKeeper && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                              WK
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] text-[#A69BB3]">
                          {p.position}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeMatch.teamBLineup && activeMatch.teamBLineup.length > 0 && (
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white">
                      {activeMatch.teamBName}{' '}
                      <span className="font-mono text-xs text-[#A69BB3]">
                        ({activeMatch.teamBCode})
                      </span>
                    </p>
                    {activeMatch.teamBCaptainName && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FFB156]">
                        <Crown className="h-3 w-3" />
                        {activeMatch.teamBCaptainName}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {activeMatch.teamBLineup.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] text-[#FFB156]">
                            #{String(p.jerseyNumber).padStart(2, '0')}
                          </span>
                          <span className="truncate font-medium text-white">
                            {p.name}
                          </span>
                          {p.isCaptain && (
                            <span className="rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FF85C2]">
                              C
                            </span>
                          )}
                          {p.isViceCaptain && (
                            <span className="rounded bg-[#FFB156]/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFB156]">
                              VC
                            </span>
                          )}
                          {p.isWicketKeeper && (
                            <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-cyan-300">
                              WK
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] text-[#A69BB3]">
                          {p.position}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Match Photos & Video Clips Gallery */}
        <MatchMediaGallery
          matchId={activeMatch.id}
          hostUid={activeMatch.hostUid}
          isSignedIn={isSignedIn}
          isStaff={isStaff}
          isSuspended={Boolean(profile?.suspended && !isStaff)}
          profile={profile}
          mediaList={activeMatchMedia}
          onUploadMedia={onUploadMatchMedia}
          onDeleteMedia={onDeleteMatchMedia}
          onRequireProfile={onRequireProfile}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 md:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Host, Score &amp; Umpire Matches
          </h1>
          <p className="mt-1.5 text-sm text-[#A69BB3]">
            Schedule live turf matches, accept open matches as umpire, and broadcast every decision in real time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!profile) {
              onRequireProfile();
              return;
            }
            setShowHostForm((prev) => !prev);
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          {showHostForm ? 'Close Form' : 'Host Match'}
        </button>
      </div>

      {showHostForm && (
        <form
          onSubmit={handleHostSubmit}
          className="rounded-2xl border border-white/10 bg-[#14101C] p-6 space-y-5"
        >
          <h2 className="text-xl font-bold text-white">Schedule New Match</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <label className="block lg:col-span-2">
              <span className="text-xs font-medium text-[#A69BB3]">Match Title</span>
              <input
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Match title"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Date &amp; Time</span>
              <input
                type="text"
                required
                maxLength={60}
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                placeholder="Tonight · 9:00 PM"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
          </div>

          <div className="rounded-xl border border-[#FFB156]/30 bg-[#0B0810] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#FFB156]">
                Team Required · Select a registered team or tag one by invite code
              </p>
              {teams.length === 0 && (
                <button
                  type="button"
                  onClick={onGoToTeams}
                  className="text-xs font-semibold text-[#FF4DC4] underline underline-offset-4 cursor-pointer"
                >
                  Create or Join a Team →
                </button>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={tagCodeInput}
                onChange={(e) => setTagCodeInput(e.target.value.toUpperCase())}
                placeholder="Tag team by join code (optional if picked below)"
                className="h-10 flex-1 rounded-lg border border-white/10 bg-[#14101C] px-3 font-mono text-xs uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-white/35 focus:border-[#FFB156] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleResolveTagCode()}
                className="h-10 rounded-lg border border-white/15 bg-[#1C1626] px-4 text-xs font-semibold text-white hover:border-[#FFB156] cursor-pointer"
              >
                Tag Team
              </button>
            </div>
            {taggedTeam && (
              <p className="text-xs text-emerald-300">
                Tagged: <strong>{taggedTeam.name}</strong> ({taggedTeam.shortCode} · {taggedTeam.joinCode})
              </p>
            )}
            {tagError && <p className="text-xs text-rose-300">{tagError}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <label className="block">
                <span className="text-xs font-medium text-[#A69BB3]">Team A (Required)</span>
                <select
                  required
                  value={teamAId}
                  onChange={(e) => setTeamAId(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                >
                  {teams.length === 0 && !taggedTeam && (
                    <option value="">No team yet — tag or create one</option>
                  )}
                  {taggedTeam && !teams.some((t) => t.id === taggedTeam.id) && (
                    <option value={taggedTeam.id}>
                      {taggedTeam.name} ({taggedTeam.shortCode}) [Tagged]
                    </option>
                  )}
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortCode})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <label className="block">
                <span className="text-xs font-medium text-[#A69BB3]">Team B (Opponent)</span>
                <select
                  value={teamBId}
                  onChange={(e) => setTeamBId(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.shortCode})
                    </option>
                  ))}
                  <option value="custom_b">Opponent name...</option>
                </select>
              </label>
              {(teamBId === 'custom_b' || !teams.some((t) => t.id === teamBId)) && (
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={customTeamB}
                  onChange={(e) => setCustomTeamB(e.target.value)}
                  placeholder="Enter Opponent name"
                  className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                />
              )}
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Match Type</span>
              <select
                value={matchType}
                onChange={(e) => setMatchType(e.target.value as MatchType)}
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
              >
                {MATCH_TYPES.map((mt) => (
                  <option key={mt} value={mt}>
                    {mt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Format</span>
              <select
                value={format}
                onChange={(e) => {
                  const next = e.target.value as MatchFormat;
                  setFormat(next);
                  const found = FORMATS.find((f) => f.id === next);
                  if (found) setOvers(found.defaultOvers);
                }}
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
              >
                {FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Overs / Side</span>
              <input
                type="number"
                min={1}
                max={50}
                value={overs}
                onChange={(e) => setOvers(parseInt(e.target.value, 10) || 6)}
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 font-mono text-sm tabular-nums text-white focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Venue / Turf Name</span>
              <input
                type="text"
                maxLength={80}
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Venue or ground name"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Match Stakes (Optional)</span>
              <input
                type="text"
                maxLength={120}
                value={stakes}
                onChange={(e) => setStakes(e.target.value)}
                placeholder="Optional match stakes"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Invite Official Umpire</span>
              <select
                value={requestedUmpireUid}
                onChange={(e) => setRequestedUmpireUid(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FFB156] focus:outline-none"
              >
                <option value="">Open for any registered Umpire</option>
                {registeredUmpires.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.firstName} {u.lastName}
                    {u.umpireLevel ? ` · ${u.umpireLevel}` : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Required Playing Squad, Captain & Positions */}
          {(teams.find((t) => t.id === teamAId) || taggedTeam) && (
            <div className="space-y-4">
              <MatchLineupPicker
                label="Team A Playing Squad"
                teamName={
                  teams.find((t) => t.id === teamAId)?.name ||
                  taggedTeam?.name ||
                  'Team A'
                }
                requiredCount={requiredPlayers}
                isRequired={true}
                loading={loadingRosterA}
                roster={teamARoster}
                selected={teamALineup}
                onChange={setTeamALineup}
                onShrinkMatchType={(nextType) => setMatchType(nextType)}
                onManageTeam={onGoToTeams}
              />

              {teamBId &&
                teamBId !== 'custom_b' &&
                teamBId !== teamAId &&
                teams.some((t) => t.id === teamBId) && (
                  <MatchLineupPicker
                    label="Team B Playing Squad"
                    teamName={teams.find((t) => t.id === teamBId)?.name || 'Team B'}
                    requiredCount={requiredPlayers}
                    isRequired={false}
                    loading={loadingRosterB}
                    roster={teamBRoster}
                    selected={teamBLineup}
                    onChange={setTeamBLineup}
                  />
                )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <label className="inline-flex items-center gap-2.5 text-sm text-[#D8CFE2] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#FF2E7E]"
                />
                Public scoreboard
              </label>
              <span className="text-xs text-[#FFB156]">
                Scoreboard is Umpire-only (always open for an official umpire to accept).
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowHostForm(false)}
                className="h-10 rounded-lg border border-white/10 px-4 text-sm font-medium text-[#A69BB3] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  creating ||
                  (!teamAId && !taggedTeam) ||
                  teamALineup.length !== requiredPlayers ||
                  !teamALineup.some((p) => p.isCaptain)
                }
                className="h-10 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
              >
                {creating
                  ? 'Publishing...'
                  : teamALineup.length !== requiredPlayers
                  ? `Pick ${requiredPlayers - teamALineup.length} More Player${
                      requiredPlayers - teamALineup.length === 1 ? '' : 's'
                    }`
                  : !teamALineup.some((p) => p.isCaptain)
                  ? 'Select Team A Captain'
                  : 'Publish Match'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#14101C] border border-white/[0.08] p-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'live', label: 'Live' },
              { id: 'upcoming', label: 'Upcoming' },
              {
                id: 'needs_umpire',
                label:
                  openUmpireCount > 0
                    ? `Needs Umpire (${openUmpireCount})`
                    : 'Needs Umpire',
              },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#261D33] text-white'
                  : 'text-[#A69BB3] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A69BB3]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search matches, turf, umpire..."
            className="h-10 w-full rounded-lg border border-white/10 bg-[#14101C] pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
          />
        </div>
      </div>

      {filteredMatches.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-12 text-center">
          <p className="text-base font-semibold text-white">
            {filter === 'needs_umpire'
              ? 'No matches waiting for an umpire right now'
              : 'No matches hosted yet'}
          </p>
          <p className="mt-1 text-sm text-[#A69BB3]">
            {filter === 'needs_umpire'
              ? 'Check back when hosts publish new matches open for umpiring.'
              : 'Click Host Match above to schedule a match and start live scoring.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#14101C]">
          {filteredMatches.map((match) => {
            const openUmp = isMatchOpenForUmpire(match);
            const iAmUmp =
              profile?.uid &&
              match.umpireUid === profile.uid &&
              match.umpireStatus === 'accepted';

            return (
              <div
                key={match.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-6 hover:bg-white/[0.015] transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <p className="text-xs text-[#A69BB3]">
                    <span
                      className={
                        match.status === 'live'
                          ? 'font-semibold text-[#FF5E9C]'
                          : match.status === 'upcoming'
                          ? 'text-[#FFB156]'
                          : 'text-[#A69BB3]'
                      }
                    >
                      {match.status === 'live'
                        ? 'Live'
                        : match.status === 'upcoming'
                        ? 'Upcoming'
                        : 'Completed'}
                    </span>{' '}
                    {match.matchType ? `· ${match.matchType} ` : ''}· {match.format} · {match.overs} overs · {match.scheduledAt}
                  </p>
                  <h3 className="text-lg font-bold text-white">{match.title}</h3>
                  <p className="text-xs text-[#A69BB3]">
                    {match.venue}
                    {match.resultText
                      ? ` · ${match.resultText}`
                      : match.stakes
                      ? ` · Stakes: ${match.stakes}`
                      : ''}
                  </p>
                  <p className="text-xs text-[#D8CFE2]">
                    {match.umpireStatus === 'accepted' && match.umpireName ? (
                      <span className="inline-flex items-center gap-1 text-[#FFB156]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Umpire: {match.umpireName}
                        {iAmUmp ? ' (You)' : ''}
                      </span>
                    ) : openUmp ? (
                      <span className="text-[#A69BB3]">Open for Umpire</span>
                    ) : null}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 sm:gap-6 shrink-0">
                  <div className="grid grid-cols-2 gap-6 font-mono text-sm tabular-nums">
                    <div>
                      <p className="text-[11px] font-sans text-[#A69BB3]">
                        {match.teamACode}
                      </p>
                      <p className="font-semibold text-white">
                        {match.innings1.runs}/{match.innings1.wickets}{' '}
                        <span className="text-xs text-[#A69BB3]">
                          ({formatOvers(match.innings1.balls)})
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-sans text-[#A69BB3]">
                        {match.teamBCode}
                      </p>
                      <p className="font-semibold text-white">
                        {match.innings2.runs}/{match.innings2.wickets}{' '}
                        <span className="text-xs text-[#A69BB3]">
                          ({formatOvers(match.innings2.balls)})
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {openUmp && isRegisteredUmpire && (
                      <button
                        type="button"
                        disabled={acceptingId === match.id}
                        onClick={async () => {
                          setAcceptingId(match.id);
                          try {
                            await onAcceptUmpire(match);
                            onSelectMatch(match.id);
                          } finally {
                            setAcceptingId(null);
                          }
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#FFB156]/45 bg-[#FFB156]/10 px-3.5 text-xs font-semibold text-[#FFB156] hover:bg-[#FFB156]/20 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                      >
                        <Gavel className="h-3.5 w-3.5" />
                        {acceptingId === match.id
                          ? 'Accepting...'
                          : 'Accept as Umpire'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onSelectMatch(match.id)}
                      className={`h-10 rounded-lg px-4 text-xs font-semibold cursor-pointer whitespace-nowrap transition-all ${
                        match.status === 'live' || iAmUmp
                          ? 'vice-gradient text-white hover:brightness-110'
                          : 'border border-white/15 bg-[#1C1626] text-white hover:border-[#FF6B35]'
                      }`}
                    >
                      {iAmUmp && match.status !== 'completed'
                        ? 'Umpire Desk'
                        : match.status === 'live'
                        ? profile?.uid === match.hostUid
                          ? 'Score Live'
                          : 'Watch Live'
                        : match.status === 'upcoming'
                        ? profile?.uid === match.hostUid
                          ? 'Start Match'
                          : 'View Match'
                        : 'View Card'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
