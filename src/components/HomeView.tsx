import { useState } from 'react';
import { ArrowRight, Check, Copy, LogIn, ShieldCheck, Shuffle } from 'lucide-react';
import heroStadiumImg from '../assets/images/hero_cricket_vice_1796574663036.jpg';
import turfNightImg from '../assets/images/stadium_turf_night_1796574663947.jpg';
import ballNeonImg from '../assets/images/cricket_ball_neon_1796574665645.jpg';
import PWAInstallButton from './PWAInstallButton';
import type {
  AppTab,
  IdStyle,
  Match,
  PlayerProfile,
  PlayerRole,
  UmpireLevel,
} from '../types';
import {
  ADJECTIVE_SUGGESTIONS,
  buildCricketId,
  formatOvers,
  getInitials,
  gradientCss,
  PRESET_THEMES,
} from '../utils/id';

interface HomeViewProps {
  authReady: boolean;
  isSignedIn: boolean;
  isGuest: boolean;
  staffTag: string;
  profile: PlayerProfile | null;
  levelNumber: number;
  levelTitle: string;
  followerCount: number;
  totalLikesCount: number;
  teamCount: number;
  matchCount: number;
  blogCount: number;
  friendCount: number;
  pendingRequests: number;
  themeCount: number;
  featuredMatch: Match | undefined;
  onContinueAsGuest: () => void;
  onSignInGoogle: () => Promise<void>;
  onSaveQuickProfile: (data: {
    firstName: string;
    lastName: string;
    adjective: string;
    idStyle: IdStyle;
    role: PlayerRole;
    city: string;
    bio: string;
    themeStart: string;
    themeMid: string;
    themeEnd: string;
    themeAngle: number;
    isDiscoverable: boolean;
    isUmpire: boolean;
    umpireLevel: UmpireLevel;
  }) => Promise<void>;
  onNavigate: (tab: AppTab) => void;
  onOpenMatchScorer: (matchId: string) => void;
  onOpenAccountModal: () => void;
  onCopy: (text: string, label?: string) => void;
}

export default function HomeView({
  authReady,
  isSignedIn,
  isGuest,
  staffTag,
  profile,
  levelNumber,
  levelTitle,
  followerCount,
  totalLikesCount,
  teamCount,
  matchCount,
  blogCount,
  friendCount,
  pendingRequests,
  featuredMatch,
  onContinueAsGuest,
  onSignInGoogle,
  onSaveQuickProfile,
  onNavigate,
  onOpenMatchScorer,
  onOpenAccountModal,
  onCopy,
}: HomeViewProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [adjective, setAdjective] = useState('');
  const [role, setRole] = useState<PlayerRole>('All-Rounder');
  const [isUmpire, setIsUmpire] = useState(false);
  const [idStyle, setIdStyle] = useState<IdStyle>('compact');
  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const previewId = buildCricketId(firstName, lastName, adjective, idStyle);
  const canCreate =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    adjective.trim().length > 0;

  const shuffleAdjective = () => {
    const options = ADJECTIVE_SUGGESTIONS.filter(
      (a) => a.toLowerCase() !== adjective.trim().toLowerCase()
    );
    setAdjective(options[Math.floor(Math.random() * options.length)] ?? 'Clutch');
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate || saving) return;
    setSaving(true);
    try {
      const def = PRESET_THEMES[0];
      await onSaveQuickProfile({
        firstName: firstName.trim().slice(0, 40),
        lastName: lastName.trim().slice(0, 40),
        adjective: adjective.trim().slice(0, 32),
        idStyle,
        role,
        city: 'Night Turf',
        bio: '',
        themeStart: def.startColor,
        themeMid: def.midColor,
        themeEnd: def.endColor,
        themeAngle: def.angle,
        isDiscoverable: true,
        isUmpire,
        umpireLevel: isUmpire ? 'Club' : '',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = (value: string) => {
    onCopy(value, 'Cricket ID copied');
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1600);
  };

  return (
    <div className="space-y-14 pb-20 md:pb-16">
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#14101C]">
        <img
          src={heroStadiumImg}
          alt="Urban night cricket stadium beneath a dusty coral and tangerine twilight sky with palm silhouettes"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0810]/95 via-[#0B0810]/80 to-[#14101C]/70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B0810] via-transparent to-transparent"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch p-6 sm:p-10 lg:p-12">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-3 text-sm font-medium">
              <span className="text-[#FFB156]">Night Turf Club · Live Edition</span>
              <span className="text-white/25">·</span>
              <span className="font-display font-bold tracking-widest uppercase pinksh-bright">
                PINKSH
              </span>
            </div>
            <h1 className="mt-3 max-w-xl text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.05] tracking-tight text-white [text-wrap:balance]">
              Build shady squads. Host <span className="vice-gradient-text">after-dark</span> cricket.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-[#D8CFE2]">
              Claim your real{' '}
              <span className="font-mono text-sm text-white">@Cricket.Lover@App</span>{' '}
              handle, create or join teams with invite codes, design custom kit themes, add friends, and score matches live ball by ball.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('teams')}
                className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
              >
                Create or Join Team
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('matches')}
                className="inline-flex h-11 items-center rounded-lg border border-white/15 bg-[#14101C]/80 px-5 text-sm font-medium text-white hover:border-white/35 transition-colors cursor-pointer whitespace-nowrap"
              >
                Host a Match
              </button>
              <PWAInstallButton />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center">
            {!authReady ? (
              <div className="rounded-2xl border border-white/10 bg-[#14101C]/90 p-8 text-center">
                <p className="text-sm text-[#A69BB3]">Connecting to CrickMad-ness...</p>
              </div>
            ) : !isSignedIn ? (
              <div className="rounded-2xl border border-white/15 bg-[#14101C]/95 p-6 sm:p-7 backdrop-blur-md shadow-2xl">
                <h2 className="text-xl font-bold text-white">Join the Live Club</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#A69BB3]">
                  Sign in with Google, then type your name, surname, and an adjective to lock in your real{' '}
                  <span className="font-mono text-xs text-[#FFB156]">@Cricket.Lover@App</span>{' '}
                  handle across every device.
                </p>

                <div className="mt-5 rounded-xl border border-white/[0.08] bg-[#0B0810] p-3.5">
                  <p className="text-[11px] text-[#A69BB3]">Handle format</p>
                  <p className="mt-1 font-mono text-xs text-[#FFB156] break-all">
                    AdjectiveFirstLast@Cricket.Lover@App
                  </p>
                </div>

                <button
                  type="button"
                  disabled={signingIn}
                  onClick={async () => {
                    setSigningIn(true);
                    try {
                      await onSignInGoogle();
                    } finally {
                      setSigningIn(false);
                    }
                  }}
                  className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-50 cursor-pointer transition-all"
                >
                  <LogIn className="h-4 w-4" />
                  {signingIn ? 'Signing in...' : 'Sign Up / Sign In with Google'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onContinueAsGuest();
                    onNavigate('blogs');
                  }}
                  className="mt-2.5 inline-flex h-10 w-full items-center justify-center rounded-lg border border-white/15 bg-[#0B0810] text-xs font-semibold text-[#D8CFE2] hover:text-white hover:border-[#FF4DC4]/60 cursor-pointer transition-colors"
                >
                  {isGuest ? 'Browsing as Guest · View Crick Blogs' : 'Continue as Guest'}
                </button>
              </div>
            ) : profile ? (
              <div
                className="rounded-2xl p-6 text-white shadow-2xl"
                style={{
                  backgroundImage: gradientCss(
                    profile.themeStart,
                    profile.themeMid,
                    profile.themeEnd,
                    profile.themeAngle
                  ),
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-white/85">
                    Player Pass · {profile.city}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenAccountModal}
                    className="text-xs font-semibold text-white underline underline-offset-4 hover:text-white/80 cursor-pointer"
                  >
                    Edit Profile
                  </button>
                </div>

                <div className="mt-5 flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-black/30 font-display text-xl font-bold">
                    {getInitials(`${profile.firstName} ${profile.lastName}`)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-2xl font-bold leading-tight">
                      {profile.firstName} {profile.lastName}
                    </p>
                    <p className="mt-0.5 text-sm text-white/90">
                      {profile.adjective} · {profile.role}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white/95">
                      <span>Lv {levelNumber} · {levelTitle}</span>
                      {staffTag && (
                        <span className="rounded bg-black/35 px-1.5 py-0.5">
                          {staffTag}
                        </span>
                      )}
                      {profile.isUmpire && (
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Umpire
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-xl bg-black/30 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-white/75">Your Cricket ID</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(profile.cricketId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-white/80 cursor-pointer"
                    >
                      {copiedId ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedId ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-1 break-all font-mono text-xs sm:text-sm font-medium text-white">
                    {profile.cricketId}
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-black/25 p-2.5 text-center text-xs">
                  <div>
                    <p className="font-mono text-base font-bold">{followerCount}</p>
                    <p className="text-[10px] text-white/75">Followers</p>
                  </div>
                  <div>
                    <p className="font-mono text-base font-bold">{totalLikesCount}</p>
                    <p className="text-[10px] text-white/75">Total Likes</p>
                  </div>
                </div>

                {profile.bio && (
                  <p className="mt-3 text-xs text-white/90 leading-relaxed">
                    {profile.bio}
                  </p>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleQuickSubmit}
                className="rounded-2xl border border-white/15 bg-[#14101C]/95 p-6 backdrop-blur-md shadow-2xl"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-lg font-bold text-white">Finish Your Cricket ID</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setIdStyle(idStyle === 'compact' ? 'dotted' : 'compact')
                    }
                    className="text-xs text-[#FFB156] hover:underline cursor-pointer"
                  >
                    {idStyle === 'compact' ? 'Use dots' : 'Use compact'}
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#A69BB3]">
                  Enter your name, surname, and an adjective to save your live handle.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                    aria-label="First name"
                    className="h-10 rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Surname"
                    aria-label="Surname"
                    className="h-10 rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
                  />
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={adjective}
                    onChange={(e) => setAdjective(e.target.value)}
                    placeholder="Adjective (e.g. Shady)"
                    aria-label="Adjective"
                    className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={shuffleAdjective}
                    title="Random adjective"
                    aria-label="Random adjective"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#1C1626] text-white hover:border-[#FF6B35] cursor-pointer"
                  >
                    <Shuffle className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 space-y-2.5">
                  <select
                    aria-label="Playing role"
                    value={role}
                    onChange={(e) => {
                      const next = e.target.value as PlayerRole;
                      setRole(next);
                      if (next === 'Umpire') setIsUmpire(true);
                    }}
                    className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                  >
                    <option value="All-Rounder">All-Rounder</option>
                    <option value="Batsman">Batsman</option>
                    <option value="Fast Bowler">Fast Bowler</option>
                    <option value="Spin Wizard">Spin Wizard</option>
                    <option value="Wicket-Keeper">Wicket-Keeper</option>
                    <option value="Umpire">Umpire (Match Official)</option>
                  </select>

                  <label className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#0B0810] px-3 py-2 text-xs text-[#D8CFE2] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isUmpire}
                      onChange={(e) => setIsUmpire(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#FF2E7E]"
                    />
                    <span className="flex-1">
                      Register as <strong className="text-white">Match Umpire</strong> (accept matches &amp; give live decisions)
                    </span>
                  </label>
                </div>

                <div className="mt-4 rounded-xl bg-[#0B0810] border border-white/[0.08] p-3">
                  <span className="text-[11px] text-[#A69BB3]">Generated ID preview</span>
                  <p className="mt-1 break-all font-mono text-xs font-medium text-[#FFB156]">
                    {previewId}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={!canCreate || saving}
                  className="mt-4 h-11 w-full rounded-lg text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  {saving ? 'Saving ID...' : 'Save & Claim Cricket ID'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.08] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <button
          type="button"
          onClick={() => onNavigate('teams')}
          className="px-4 py-6 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A69BB3]">Teams</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {isSignedIn ? teamCount : '—'}
          </p>
          <p className="mt-1 text-xs text-[#FF8547]">Create or join squad</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('matches')}
          className="px-4 py-6 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A69BB3]">Matches</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {isSignedIn ? matchCount : '—'}
          </p>
          <p className="mt-1 text-xs text-[#FF8547]">Host or score live</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('friends')}
          className="px-4 py-6 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A69BB3]">Friends</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {isSignedIn ? friendCount : '—'}
          </p>
          <p className="mt-1 text-xs text-[#FF8547]">
            {pendingRequests > 0 ? `${pendingRequests} pending requests` : 'Find by Cricket ID'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('blogs')}
          className="px-4 py-6 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <p className="text-xs text-[#A69BB3]">Crick Blogs</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {blogCount}
          </p>
          <p className="mt-1 text-xs text-[#FF4DC4]">Photos, bios &amp; likes</p>
        </button>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-white/10 bg-[#14101C] flex flex-col justify-end min-h-[340px]">
          <img
            src={turfNightImg}
            alt="Rooftop box cricket turf illuminated at night against a warm sunset skyline"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B0810] via-[#0B0810]/75 to-transparent"
          />
          {featuredMatch ? (
            <div className="relative p-6 sm:p-8">
              <p className="text-xs font-medium text-[#FFB156]">
                {featuredMatch.status === 'live'
                  ? 'Live Match'
                  : featuredMatch.status === 'upcoming'
                  ? 'Upcoming Match'
                  : 'Recent Match'}{' '}
                · {featuredMatch.format} · {featuredMatch.overs} Overs
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
                {featuredMatch.title}
              </h2>
              <p className="mt-1 text-sm text-[#D8CFE2]">
                {featuredMatch.venue} · {featuredMatch.scheduledAt}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-6 border-t border-white/15 pt-5">
                <div>
                  <p className="text-xs text-[#A69BB3]">{featuredMatch.teamAName}</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                    {featuredMatch.innings1.runs}/{featuredMatch.innings1.wickets}
                    <span className="ml-2 text-sm text-[#A69BB3]">
                      ({formatOvers(featuredMatch.innings1.balls)})
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#A69BB3]">{featuredMatch.teamBName}</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
                    {featuredMatch.innings2.runs}/{featuredMatch.innings2.wickets}
                    <span className="ml-2 text-sm text-[#A69BB3]">
                      ({formatOvers(featuredMatch.innings2.balls)})
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#D8CFE2]">
                  {featuredMatch.resultText || `Stakes: ${featuredMatch.stakes || 'Bragging rights'}`}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenMatchScorer(featuredMatch.id)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer whitespace-nowrap"
                >
                  Open Scoreboard
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="relative p-8">
              <p className="text-xs font-medium text-[#FFB156]">Live Match Board</p>
              <h2 className="mt-2 text-2xl font-bold text-white">
                No matches hosted yet
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#D8CFE2]">
                Create your first squad and host a live turf match with ball-by-ball scoring and real-time umpire decisions.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('matches')}
                className="mt-5 h-10 rounded-lg px-4 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
              >
                Host First Match
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14101C] overflow-hidden">
          <div className="relative h-40 overflow-hidden">
            <img
              src={ballNeonImg}
              alt="Red stitched leather cricket ball next to a willow bat on wet dark asphalt reflecting sunset tones"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#14101C] via-[#14101C]/40 to-transparent"
            />
            <div className="absolute bottom-3 left-6 right-6">
              <h2 className="text-xl font-bold text-white">About CrickMad-ness</h2>
            </div>
          </div>

          <div className="flex-1 px-6 py-5 space-y-3 text-sm text-[#D8CFE2] leading-relaxed">
            <p>
              Real-time cricket club for gully, box, and rooftop turf players. Share your invite code so teammates can join your roster directly from their own devices.
            </p>
            <p className="text-xs text-[#A69BB3]">
              Real Google Auth · Firestore live sync · Custom 3-stop kit themes · Live ball-by-ball scoreboard.
            </p>
          </div>

          <div className="border-t border-white/[0.08] px-6 py-4 flex items-center justify-between gap-3">
            <span className="text-xs text-[#A69BB3]">Formats & how it works</span>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="h-9 rounded-lg border border-white/15 bg-[#1C1626] px-3.5 text-xs font-semibold text-white hover:border-[#FF2E7E]/60 cursor-pointer whitespace-nowrap"
            >
              Read About
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
