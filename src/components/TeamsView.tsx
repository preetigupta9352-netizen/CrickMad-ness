import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  KeyRound,
  LogOut,
  Palette,
  Plus,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  KitPatternId,
  MatchFormat,
  PlayerProfile,
  PlayerRole,
  Team,
  TeamMember,
  TeamPosition,
  ThemeSpec,
} from '../types';
import { gradientCss, PRESET_THEMES } from '../utils/id';
import { kitBackgroundStyle } from '../utils/kitThemes';
import {
  defaultPositionForRole,
  normalizeTeamName,
  TEAM_POSITIONS,
} from '../utils/positions';
import KitThemeStudio from './KitThemeStudio';

interface TeamsViewProps {
  isSignedIn: boolean;
  profile: PlayerProfile | null;
  teams: Team[];
  selectedTeamId: string | null;
  selectedMembers: TeamMember[];
  acceptedFriends: { uid: string; name: string; cricketId: string; role: string }[];
  customThemes: ThemeSpec[];
  onSelectTeam: (teamId: string | null) => void;
  onCreateTeam: (data: {
    name: string;
    shortCode: string;
    homeTurf: string;
    format: MatchFormat;
    theme: ThemeSpec;
    isOpenToJoin: boolean;
  }) => Promise<string | null>;
  onUpdateTeamTheme: (team: Team, theme: ThemeSpec) => Promise<void>;
  onToggleOpenToJoin: (team: Team) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<void>;
  onJoinTeam: (team: Team, jerseyNumber: number) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
  onLeaveTeam: (teamId: string) => Promise<void>;
  onAddRosterPlayer: (
    teamId: string,
    data: { name: string; cricketId: string; uid: string; role: PlayerRole; jerseyNumber: number }
  ) => Promise<void>;
  onSetCaptainRole: (
    teamId: string,
    memberId: string,
    kind: 'captain' | 'vice'
  ) => Promise<void>;
  onUpdateMemberPosition: (
    teamId: string,
    memberId: string,
    position: TeamPosition
  ) => Promise<void>;
  onToggleWicketKeeper: (
    teamId: string,
    memberId: string,
    nextVal: boolean
  ) => Promise<void>;
  onRemoveMember: (teamId: string, memberId: string) => Promise<void>;
  onCreateTheme: (data: {
    name: string;
    startColor: string;
    midColor: string;
    endColor: string;
    angle: number;
    pattern: KitPatternId;
    isPublic: boolean;
  }) => Promise<void>;
  onDeleteTheme: (themeId: string) => Promise<void>;
  onHostMatchWithTeam: (teamId: string) => void;
  onRequireProfile: () => void;
  onCopy: (text: string, label?: string) => void;
}

const FORMATS: MatchFormat[] = ['Gully 6s', 'Turf T8', 'T10', 'T20'];
const ROLES: PlayerRole[] = [
  'Batsman',
  'Fast Bowler',
  'Spin Wizard',
  'All-Rounder',
  'Wicket-Keeper',
];

export default function TeamsView({
  isSignedIn,
  profile,
  teams,
  selectedTeamId,
  selectedMembers,
  acceptedFriends,
  customThemes,
  onSelectTeam,
  onCreateTeam,
  onUpdateTeamTheme,
  onToggleOpenToJoin,
  onDeleteTeam,
  onJoinTeam,
  onJoinByCode,
  onLeaveTeam,
  onAddRosterPlayer,
  onSetCaptainRole,
  onUpdateMemberPosition,
  onToggleWicketKeeper,
  onRemoveMember,
  onCreateTheme,
  onDeleteTheme,
  onHostMatchWithTeam,
  onRequireProfile,
  onCopy,
}: TeamsViewProps) {
  const allThemes: ThemeSpec[] = [...PRESET_THEMES, ...customThemes];
  const [panel, setPanel] = useState<'none' | 'team' | 'theme'>('none');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joiningByCode, setJoiningByCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [homeTurf, setHomeTurf] = useState('');
  const [format, setFormat] = useState<MatchFormat>('Turf T8');
  const [chosenTheme, setChosenTheme] = useState<ThemeSpec>(PRESET_THEMES[0]);
  const [isOpenToJoin, setIsOpenToJoin] = useState(true);
  const [creatingTeam, setCreatingTeam] = useState(false);

  const [playerName, setPlayerName] = useState('');
  const [playerRole, setPlayerRole] = useState<PlayerRole>('Batsman');
  const [jerseyNumber, setJerseyNumber] = useState('11');
  const [myJoinJersey, setMyJoinJersey] = useState('10');
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    if (!selectedTeamId && teams.length > 0) {
      onSelectTeam(teams[0].id);
    }
  }, [selectedTeamId, teams, onSelectTeam]);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) ?? teams[0] ?? null;
  const isOwner = Boolean(profile && selectedTeam && selectedTeam.ownerId === profile.uid);
  const amMember = Boolean(
    profile && selectedMembers.some((m) => m.id === profile.uid || m.uid === profile.uid)
  );

  const handleJoinCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireProfile();
      return;
    }
    if (!joinCodeInput.trim() || joiningByCode) return;
    setJoiningByCode(true);
    try {
      await onJoinByCode(joinCodeInput.trim().toUpperCase());
      setJoinCodeInput('');
    } finally {
      setJoiningByCode(false);
    }
  };

  const handleCreateTeamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireProfile();
      return;
    }
    if (!name.trim() || creatingTeam) return;
    setCreatingTeam(true);
    try {
      const code =
        shortCode
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 4) ||
        name
          .trim()
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 3) ||
        'CMX';

      const newId = await onCreateTeam({
        name: name.trim().slice(0, 60),
        shortCode: code.length < 2 ? `${code}X` : code,
        homeTurf: homeTurf.trim().slice(0, 80) || 'Sunset Rooftop Turf',
        format,
        theme: chosenTheme,
        isOpenToJoin,
      });
      if (newId) onSelectTeam(newId);
      setName('');
      setShortCode('');
      setHomeTurf('');
      setPanel('none');
    } finally {
      setCreatingTeam(false);
    }
  };

  const handleAddCustomPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !isOwner || !playerName.trim()) return;
    const num = Math.max(1, Math.min(99, parseInt(jerseyNumber, 10) || 1));
    await onAddRosterPlayer(selectedTeam.id, {
      name: playerName.trim().slice(0, 80),
      cricketId: '',
      uid: '',
      role: playerRole,
      jerseyNumber: num,
    });
    setPlayerName('');
    setJerseyNumber(String(((num + 3) % 99) + 1));
  };

  if (!isSignedIn) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14101C] p-10 sm:p-14 text-center my-6">
        <Users className="mx-auto h-8 w-8 text-[#FFB156]" />
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-white">
          Sign in to create or join teams
        </h1>
        <p className="mt-2 mx-auto max-w-md text-sm text-[#A69BB3]">
          Teams, invite codes, squad rosters, and custom sunset themes are synced live across real players.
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

  return (
    <div className="space-y-8 pb-20 md:pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Teams & Themes
          </h1>
          <p className="mt-1.5 text-sm text-[#A69BB3]">
            Create a cricket squad, join an existing team with an invite code, or design custom kit themes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (!profile) {
                onRequireProfile();
                return;
              }
              setPanel(panel === 'theme' ? 'none' : 'theme');
            }}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium cursor-pointer whitespace-nowrap transition-colors ${
              panel === 'theme'
                ? 'border-[#FFB156] bg-[#1C1626] text-white'
                : 'border-white/15 bg-[#14101C] text-white hover:border-[#FF6B35]'
            }`}
          >
            <Palette className="h-4 w-4" />
            {panel === 'theme' ? 'Close Kit Studio' : '1,080+ Kits & Theme'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!profile) {
                onRequireProfile();
                return;
              }
              setPanel(panel === 'team' ? 'none' : 'team');
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {panel === 'team' ? 'Close Builder' : 'Create Team'}
          </button>
        </div>
      </div>

      <form
        onSubmit={handleJoinCodeSubmit}
        className="rounded-2xl border border-white/10 bg-[#14101C] p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="relative flex-1">
          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FFB156]" />
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            placeholder="Have a team invite code? Enter it to join (e.g. VCS-4821)"
            aria-label="Team invite code"
            maxLength={12}
            className="h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] pl-10 pr-3.5 font-mono text-sm uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!joinCodeInput.trim() || joiningByCode}
          className="h-11 shrink-0 rounded-lg border border-white/15 bg-[#1C1626] px-5 text-sm font-semibold text-white hover:border-[#FF2E7E] disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          {joiningByCode ? 'Joining...' : 'Join by Code'}
        </button>
      </form>

      {panel === 'theme' && (
        <KitThemeStudio
          customThemes={customThemes}
          currentUid={profile?.uid ?? null}
          selectedTheme={
            selectedTeam
              ? {
                  startColor: selectedTeam.themeStart,
                  midColor: selectedTeam.themeMid,
                  endColor: selectedTeam.themeEnd,
                  angle: selectedTeam.themeAngle,
                  pattern: selectedTeam.themePattern || 'solid',
                }
              : {
                  startColor: chosenTheme.startColor,
                  midColor: chosenTheme.midColor,
                  endColor: chosenTheme.endColor,
                  angle: chosenTheme.angle,
                  pattern: chosenTheme.pattern || 'solid',
                }
          }
          jerseyCode={selectedTeam?.shortCode || shortCode || 'CMN'}
          jerseyNumber={profile?.jerseyNumber || 18}
          regionBadge={`${profile?.countryCode || 'IN'}-${profile?.stateCode || 'UP'}`}
          applyLabel={selectedTeam && isOwner ? `Apply to ${selectedTeam.shortCode}` : 'Select Kit'}
          onApplyTheme={async (theme) => {
            setChosenTheme(theme);
            if (selectedTeam && isOwner) {
              await onUpdateTeamTheme(selectedTeam, theme);
            }
          }}
          onCreateTheme={onCreateTheme}
          onDeleteTheme={onDeleteTheme}
          onClose={() => setPanel('none')}
        />
      )}

      {panel === 'team' && (
        <form
          onSubmit={handleCreateTeamSubmit}
          className="rounded-2xl border border-white/10 bg-[#14101C] p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-white">Create New Squad</h2>
            <span className="text-xs text-[#A69BB3]">
              You will be added automatically as Captain with a shareable join code
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block lg:col-span-2">
              <span className="text-xs font-medium text-[#A69BB3]">Team Name</span>
              <input
                type="text"
                required
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Leonida Night Riders"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
              {name.trim() &&
                teams.some(
                  (t) => normalizeTeamName(t.name) === normalizeTeamName(name)
                ) && (
                  <p className="mt-1 text-xs text-rose-300">
                    A team with this name already exists — team names must be unique.
                  </p>
                )}
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Short Tag (2–4)</span>
              <input
                type="text"
                maxLength={4}
                value={shortCode}
                onChange={(e) => setShortCode(e.target.value.toUpperCase())}
                placeholder="LNR"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 font-mono text-sm uppercase text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Format</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as MatchFormat)}
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <label className="block">
              <span className="text-xs font-medium text-[#A69BB3]">Home Turf / Ground</span>
              <input
                type="text"
                maxLength={80}
                value={homeTurf}
                onChange={(e) => setHomeTurf(e.target.value)}
                placeholder="e.g. Skyline Rooftop Turf"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#A69BB3]">Team Theme</span>
                <button
                  type="button"
                  onClick={() => setPanel('theme')}
                  className="text-xs text-[#FFB156] hover:underline cursor-pointer"
                >
                  Browse 1,080+ kits / create own →
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {allThemes.slice(0, 10).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setChosenTheme(t)}
                    className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-medium cursor-pointer transition-colors ${
                      chosenTheme.id === t.id
                        ? 'border-white bg-[#1C1626] text-white'
                        : 'border-white/10 bg-[#0B0810] text-[#A69BB3] hover:text-white'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-sm"
                      style={{
                        backgroundImage: gradientCss(
                          t.startColor,
                          t.midColor,
                          t.endColor,
                          t.angle
                        ),
                      }}
                    />
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2.5 text-sm text-[#D8CFE2] cursor-pointer">
              <input
                type="checkbox"
                checked={isOpenToJoin}
                onChange={(e) => setIsOpenToJoin(e.target.checked)}
                className="h-4 w-4 rounded accent-[#FF2E7E]"
              />
              Open to join (players can browse & join using your invite code)
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPanel('none')}
                className="h-10 rounded-lg border border-white/10 px-4 text-sm font-medium text-[#A69BB3] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  creatingTeam ||
                  !name.trim() ||
                  teams.some(
                    (t) => normalizeTeamName(t.name) === normalizeTeamName(name)
                  )
                }
                className="h-10 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
              >
                {creatingTeam ? 'Creating...' : 'Create Team'}
              </button>
            </div>
          </div>
        </form>
      )}

      {teams.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#14101C] p-12 text-center">
          <Users className="mx-auto h-8 w-8 text-[#A69BB3]" />
          <h2 className="mt-3 text-xl font-bold text-white">No teams created yet</h2>
          <p className="mt-1 text-sm text-[#A69BB3]">
            Create the first real squad or paste an invite code above to join a friend&apos;s team.
          </p>
          <button
            type="button"
            onClick={() => {
              if (!profile) {
                onRequireProfile();
                return;
              }
              setPanel('team');
            }}
            className="mt-5 h-10 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
          >
            Create First Team
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3">
            {teams.map((team) => {
              const isSelected = selectedTeam?.id === team.id;
              const mine = profile?.uid === team.ownerId;
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => onSelectTeam(team.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#FF6B35]/70 bg-[#1C1626]'
                      : 'border-white/[0.08] bg-[#14101C] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold text-white"
                      style={{
                        backgroundImage: gradientCss(
                          team.themeStart,
                          team.themeMid,
                          team.themeEnd,
                          team.themeAngle
                        ),
                      }}
                    >
                      {team.shortCode}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base font-bold text-white">
                        {team.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#A69BB3] tabular-nums">
                        {team.format} · {mine ? 'Captain' : team.isOpenToJoin ? 'Open to join' : 'Invite only'} · {team.wins}W-{team.losses}L
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedTeam && (
            <div className="lg:col-span-8 space-y-6">
              <div
                className="rounded-2xl p-6 sm:p-7 text-white"
                style={kitBackgroundStyle(
                  selectedTeam.themeStart,
                  selectedTeam.themeMid,
                  selectedTeam.themeEnd,
                  selectedTeam.themeAngle,
                  selectedTeam.themePattern || 'solid'
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-white/85">
                      {selectedTeam.format} · {selectedTeam.homeTurf} · {selectedTeam.themeName}
                    </p>
                    <h2 className="mt-1 text-3xl font-bold tracking-tight">
                      {selectedTeam.name}
                    </h2>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-xs text-white/90">
                      <span>Code: {selectedTeam.joinCode}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onCopy(selectedTeam.joinCode, `Invite code ${selectedTeam.joinCode} copied`);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 1600);
                        }}
                        className="inline-flex items-center gap-1 rounded bg-black/25 px-2 py-0.5 text-[11px] font-sans font-semibold hover:bg-black/40 cursor-pointer"
                      >
                        {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedCode ? 'Copied' : 'Copy'}
                      </button>
                      <span className="tabular-nums">
                        · {selectedTeam.wins}W-{selectedTeam.losses}L · {selectedMembers.length} players
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!amMember && selectedTeam.isOpenToJoin && (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={myJoinJersey}
                          onChange={(e) => setMyJoinJersey(e.target.value)}
                          aria-label="Your jersey number"
                          title="Your jersey number"
                          className="h-10 w-14 rounded-lg bg-black/35 px-2 text-center font-mono text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={async () => {
                            if (!profile) {
                              onRequireProfile();
                              return;
                            }
                            setBusyAction(true);
                            try {
                              const num = Math.max(
                                1,
                                Math.min(99, parseInt(myJoinJersey, 10) || 10)
                              );
                              await onJoinTeam(selectedTeam, num);
                            } finally {
                              setBusyAction(false);
                            }
                          }}
                          className="h-10 rounded-lg bg-black/45 px-4 text-xs font-semibold text-white hover:bg-black/65 cursor-pointer whitespace-nowrap"
                        >
                          {busyAction ? 'Joining...' : 'Join Team'}
                        </button>
                      </div>
                    )}

                    {amMember && !isOwner && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={async () => {
                          setBusyAction(true);
                          try {
                            await onLeaveTeam(selectedTeam.id);
                          } finally {
                            setBusyAction(false);
                          }
                        }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-black/35 px-3.5 text-xs font-semibold text-white hover:bg-black/55 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Leave Team
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onHostMatchWithTeam(selectedTeam.id)}
                      className="h-10 rounded-lg bg-black/35 px-4 text-xs font-semibold text-white hover:bg-black/50 cursor-pointer whitespace-nowrap"
                    >
                      Host Match
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteTeam(selectedTeam.id);
                          const next = teams.find((t) => t.id !== selectedTeam.id);
                          onSelectTeam(next?.id ?? null);
                        }}
                        aria-label={`Delete ${selectedTeam.name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg bg-black/30 text-white hover:bg-black/55 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {isOwner && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#14101C] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#A69BB3] mr-1">Kit theme:</span>
                    {allThemes.slice(0, 10).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        title={t.name}
                        aria-label={`Apply ${t.name}`}
                        onClick={() => void onUpdateTeamTheme(selectedTeam, t)}
                        className="h-6 w-6 rounded-md cursor-pointer transition-transform hover:scale-110 ring-1 ring-white/20"
                        style={kitBackgroundStyle(
                          t.startColor,
                          t.midColor,
                          t.endColor,
                          t.angle,
                          t.pattern || 'solid'
                        )}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => setPanel('theme')}
                      className="ml-1 rounded-md border border-[#FF2E7E]/40 bg-[#FF2E7E]/15 px-2.5 py-1 text-[11px] font-semibold text-[#FF85C2] hover:bg-[#FF2E7E]/25 cursor-pointer"
                    >
                      1,080+ Kits →
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onToggleOpenToJoin(selectedTeam)}
                    className="text-xs font-medium text-[#FFB156] hover:underline cursor-pointer"
                  >
                    {selectedTeam.isOpenToJoin
                      ? 'Open to Join · Lock Roster'
                      : 'Locked · Open to Join'}
                  </button>
                </div>
              )}

              <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
                  <h3 className="text-base font-bold text-white">Live Squad Roster</h3>
                  <span className="font-mono text-xs tabular-nums text-[#A69BB3]">
                    Owner: {selectedTeam.ownerCricketId}
                  </span>
                </div>

                {selectedMembers.length === 0 ? (
                  <p className="px-6 py-8 text-sm text-[#A69BB3]">
                    No members listed yet. Share code{' '}
                    <span className="font-mono text-[#FFB156]">{selectedTeam.joinCode}</span>{' '}
                    so teammates can join.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-white/[0.08] text-xs text-[#A69BB3]">
                        <tr>
                          <th className="px-6 py-3 font-medium">No.</th>
                          <th className="px-4 py-3 font-medium">Player</th>
                          <th className="px-4 py-3 font-medium">Role</th>
                          <th className="px-4 py-3 font-medium">Position</th>
                          {isOwner && (
                            <th className="px-6 py-3 text-right font-medium">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {selectedMembers.map((player) => (
                          <tr
                            key={player.id}
                            className="hover:bg-white/[0.02] transition-colors"
                          >
                            <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-[#FFB156]">
                              {String(player.jerseyNumber).padStart(2, '0')}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-white">
                                {player.name}
                                {player.isCaptain && (
                                  <span className="ml-2 font-mono text-xs text-[#FF5E9C]">
                                    (C)
                                  </span>
                                )}
                                {player.isViceCaptain && (
                                  <span className="ml-2 font-mono text-xs text-[#FFB156]">
                                    (VC)
                                  </span>
                                )}
                                {player.isWicketKeeper && (
                                  <span className="ml-2 font-mono text-xs text-cyan-300">
                                    (WK)
                                  </span>
                                )}
                              </div>
                              {player.cricketId && (
                                <p className="font-mono text-[11px] text-[#A69BB3] truncate max-w-[260px]">
                                  {player.cricketId}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-[#D8CFE2]">
                              {player.role}
                            </td>
                            <td className="px-4 py-3.5 text-xs">
                              {isOwner ? (
                                <select
                                  value={
                                    player.position || defaultPositionForRole(player.role)
                                  }
                                  onChange={(e) =>
                                    void onUpdateMemberPosition(
                                      selectedTeam.id,
                                      player.id,
                                      e.target.value as TeamPosition
                                    )
                                  }
                                  aria-label={`Position for ${player.name}`}
                                  className="h-8 rounded-md border border-white/15 bg-[#0B0810] px-2 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                                >
                                  {TEAM_POSITIONS.map((pos) => (
                                    <option key={pos} value={pos}>
                                      {pos}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span className="text-[#D8CFE2]">
                                  {player.position || defaultPositionForRole(player.role)}
                                </span>
                              )}
                            </td>
                            {isOwner && (
                              <td className="px-6 py-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5 text-xs">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onSetCaptainRole(selectedTeam.id, player.id, 'captain')
                                    }
                                    title="Make Captain"
                                    className={`inline-flex items-center gap-1 rounded px-2 py-1 cursor-pointer transition-colors ${
                                      player.isCaptain
                                        ? 'text-[#FF5E9C] bg-white/[0.08]'
                                        : 'text-[#A69BB3] hover:text-white'
                                    }`}
                                  >
                                    <Crown className="h-3.5 w-3.5" />C
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onSetCaptainRole(selectedTeam.id, player.id, 'vice')
                                    }
                                    title="Make Vice-Captain"
                                    className={`rounded px-2 py-1 cursor-pointer transition-colors ${
                                      player.isViceCaptain
                                        ? 'text-[#FFB156] bg-white/[0.08]'
                                        : 'text-[#A69BB3] hover:text-white'
                                    }`}
                                  >
                                    VC
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onToggleWicketKeeper(
                                        selectedTeam.id,
                                        player.id,
                                        !player.isWicketKeeper
                                      )
                                    }
                                    title="Toggle Wicket-Keeper"
                                    className={`rounded px-2 py-1 cursor-pointer transition-colors ${
                                      player.isWicketKeeper
                                        ? 'text-cyan-300 bg-white/[0.08]'
                                        : 'text-[#A69BB3] hover:text-white'
                                    }`}
                                  >
                                    WK
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void onRemoveMember(selectedTeam.id, player.id)}
                                    aria-label={`Remove ${player.name}`}
                                    className="rounded p-1 text-[#A69BB3] hover:text-rose-400 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {isOwner && (
                  <form
                    onSubmit={handleAddCustomPlayer}
                    className="border-t border-white/[0.08] px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3"
                  >
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      placeholder="Add guest / offline player name"
                      className="sm:col-span-5 h-10 rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                    />
                    <select
                      value={playerRole}
                      onChange={(e) => setPlayerRole(e.target.value as PlayerRole)}
                      className="sm:col-span-3 h-10 rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={jerseyNumber}
                      onChange={(e) => setJerseyNumber(e.target.value)}
                      aria-label="Jersey number"
                      className="sm:col-span-2 h-10 rounded-lg border border-white/10 bg-[#0B0810] px-3 font-mono text-sm tabular-nums text-white focus:border-[#FF2E7E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 h-10 rounded-lg bg-[#1C1626] border border-white/15 px-3 text-xs font-semibold text-white hover:border-[#FF6B35] cursor-pointer whitespace-nowrap"
                    >
                      Add Player
                    </button>
                  </form>
                )}
              </div>

              {isOwner && acceptedFriends.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[#D8CFE2]">
                    Draft Accepted Friends
                  </h3>
                  <div className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#14101C]">
                    {acceptedFriends.map((friend) => {
                      const inSquad = selectedMembers.some(
                        (m) => m.uid === friend.uid || m.id === friend.uid
                      );
                      return (
                        <div
                          key={friend.uid}
                          className="flex items-center justify-between gap-4 px-5 py-3.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {friend.name}
                              <span className="ml-2 text-xs text-[#A69BB3]">
                                · {friend.role}
                              </span>
                            </p>
                            <p className="font-mono text-xs text-[#A69BB3] truncate">
                              {friend.cricketId}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={inSquad}
                            onClick={() =>
                              void onAddRosterPlayer(selectedTeam.id, {
                                name: friend.name,
                                cricketId: friend.cricketId,
                                uid: friend.uid,
                                role: (ROLES.includes(friend.role as PlayerRole)
                                  ? friend.role
                                  : 'All-Rounder') as PlayerRole,
                                jerseyNumber:
                                  ((selectedMembers.length * 7 + 4) % 99) || 1,
                              })
                            }
                            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                              inSquad
                                ? 'text-[#A69BB3] cursor-default'
                                : 'border border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E] cursor-pointer'
                            }`}
                          >
                            {inSquad ? (
                              'In Squad'
                            ) : (
                              <>
                                <UserPlus className="h-3.5 w-3.5" />
                                Draft
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
