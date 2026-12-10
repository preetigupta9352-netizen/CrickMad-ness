import { useState } from 'react';
import {
  ArrowRight,
  Crown,
  Flame,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import turfNightImg from '../assets/images/stadium_turf_night_1796574663947.jpg';
import ballNeonImg from '../assets/images/cricket_ball_neon_1796574665645.jpg';
import type { AppTab, FollowDoc, PlayerProfile, Team } from '../types';
import { getInitials } from '../utils/id';
import { OFFICIAL_TEAM_ID, OFFICIAL_TEAM_NAME, normalizeTeamName } from '../utils/positions';

interface AboutViewProps {
  onNavigate: (tab: AppTab) => void;
  isSignedIn: boolean;
  isStaff: boolean;
  currentUid: string | null;
  players: PlayerProfile[];
  teams: Team[];
  follows: FollowDoc[];
  teamCount: number;
  matchCount: number;
  playerCount: number;
  themeCount: number;
  onToggleFollow: (target: {
    uid: string;
    name: string;
    cricketId: string;
  }) => Promise<void>;
  onOpenTeam: (teamId: string) => void;
  onEnsureOfficialClub: () => Promise<void>;
  onRequireAuth: () => void;
}

const WHY_BUILT = [
  {
    num: '01',
    title: 'Real Identity for Every Player',
    body: 'I was tired of messy group chats where nobody remembered who scored what. Here every player gets a custom @Cricket.Lover@App handle, role, city, and live follower count.',
  },
  {
    num: '02',
    title: 'Unique Teams, Real Positions',
    body: 'Every squad name on CrickMad-ness is unique — no copycat teams allowed. Assign Captains (C), Vice-Captains (VC), Wicket-Keepers (WK), and exact batting/bowling positions.',
  },
  {
    num: '03',
    title: 'Fair, Umpire-Only Scoring',
    body: 'No arguing over runs or outs. Matches from 1v1 Single to 11v11 Full require exact playing squads, and only the accepted Official Umpire controls the live scoreboard and decisions.',
  },
  {
    num: '04',
    title: 'Crick Blogs & 10-Level Grind',
    body: 'Share match-day photos, innings recaps, gear setups, and player bios on Crick Blogs, collect likes and followers, and climb all 10 club levels as you play.',
  },
];

const FORMAT_SPECS = [
  { name: 'Gully 6s', overs: '5 overs', ideal: '1v1 – 6v6 per side', vibe: 'Fast street & cage chases' },
  { name: 'Turf T8', overs: '6 overs', ideal: '6v6 – 8v8 per side', vibe: 'Floodlight rooftop box cricket' },
  { name: 'T10', overs: '10 overs', ideal: '8v8 – 11v11 per side', vibe: 'Evening weekend tournaments' },
  { name: 'T20', overs: '20 overs', ideal: '11v11 Full squad', vibe: 'Full ground club clashes' },
];

export default function AboutView({
  onNavigate,
  isSignedIn,
  isStaff,
  currentUid,
  players,
  teams,
  follows,
  teamCount,
  matchCount,
  playerCount,
  themeCount,
  onToggleFollow,
  onOpenTeam,
  onEnsureOfficialClub,
  onRequireAuth,
}: AboutViewProps) {
  const [initializingClub, setInitializingClub] = useState(false);

  const officialTeam =
    teams.find((t) => t.id === OFFICIAL_TEAM_ID) ||
    teams.find((t) => normalizeTeamName(t.name) === normalizeTeamName(OFFICIAL_TEAM_NAME)) ||
    null;

  const madhavProfile =
    players.find(
      (p) =>
        p.firstName.toLowerCase().includes('madhav') ||
        p.cricketIdLower.includes('madhav')
    ) ?? null;

  const divyanshProfile =
    players.find(
      (p) =>
        p.firstName.toLowerCase().includes('divyansh') ||
        p.cricketIdLower.includes('divyansh')
    ) ?? null;

  const isFollowing = (uid: string) =>
    Boolean(currentUid && follows.some((f) => f.followerUid === currentUid && f.targetUid === uid));

  const followerCountFor = (uid: string) =>
    follows.filter((f) => f.targetUid === uid).length;

  const founders = [
    {
      key: 'madhav',
      displayName: madhavProfile
        ? `${madhavProfile.firstName} ${madhavProfile.lastName}`.trim()
        : 'Madhav',
      handle: madhavProfile?.cricketId || 'ProMadhav@Cricket.Lover@App',
      tag: 'Creator & Admin',
      teamBadge: 'Captain (C) · IN-UP #18',
      position: `${madhavProfile?.role || 'All-Rounder'} · Opener · Meerut, UP (India)`,
      bio:
        madhavProfile?.bio ||
        'Enthusiastic pro cricket player from Meerut (Uttar Pradesh), night-turf captain (#18), and founder of CrickMad-ness.',
      themeStart: madhavProfile?.themeStart || '#FF2E7E',
      themeEnd: madhavProfile?.themeEnd || '#FF7A59',
      profile: madhavProfile,
    },
    {
      key: 'divyansh',
      displayName: divyanshProfile
        ? `${divyanshProfile.firstName} ${divyanshProfile.lastName}`.trim()
        : 'Divyansh',
      handle: divyanshProfile?.cricketId || 'ShadyDivyansh@Cricket.Lover@App',
      tag: 'Creator & Admin',
      teamBadge: 'Vice-Captain (VC) · IN-UP #05',
      position: `${divyanshProfile?.role || 'All-Rounder'} · Finisher · Ghaziabad, UP (India)`,
      bio:
        divyanshProfile?.bio ||
        'Co-admin & Vice-Captain (#05) from Ghaziabad (Uttar Pradesh), keeping matches sharp, fair, and live on CrickMad-ness.',
      themeStart: divyanshProfile?.themeStart || '#8A2EFF',
      themeEnd: divyanshProfile?.themeEnd || '#FF4DC4',
      profile: divyanshProfile,
    },
  ];

  return (
    <div className="space-y-14 pb-20 md:pb-16">
      {/* Founder Hero — Madhav's Story */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#14101C]">
        <img
          src={turfNightImg}
          alt="Rooftop night cricket turf pitch framed by dark city skyline and sunset sky"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B0810]/96 via-[#0B0810]/86 to-[#0B0810]/60"
        />
        <div className="relative p-7 sm:p-11 lg:p-14 max-w-3xl space-y-5">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFB156]">
            <Flame className="h-3.5 w-3.5 text-[#FF4DC4]" />
            Founder&apos;s Note · Why CrickMad-ness Exists
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
            Hey there, I&apos;m Madhav — an enthusiastic pro cricket player.
          </h1>
          <div className="space-y-3 text-sm sm:text-base leading-relaxed text-[#D8CFE2]">
            <p>
              Every night on the turf or out in the street, our biggest headache wasn&apos;t chasing 18 off the last over — it was organizing real squads, agreeing on who the captain and keeper were, tracking the exact score without disputes, and remembering the crazy knocks we played.
            </p>
            <p>
              That&apos;s why I built <strong className="text-white">CrickMad-ness</strong> together with <strong className="text-white">Divyansh</strong>. We wanted one bold, shady-sunset club hub where real cricketers can claim their own{' '}
              <span className="font-mono text-xs sm:text-sm text-[#FFB156]">@Cricket.Lover@App</span>{' '}
              ID, create unique teams with real positions, invite official umpires who control the live scoreboard, post match-day photos on Crick Blogs, and grind through 10 serious levels.
            </p>
            <p className="text-white font-medium">
              Come be part of the squad — follow my account, challenge our official team{' '}
              <span className="text-[#FF85C2]">CrickMad-Ness</span>, and bring the madness to every over!
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            {madhavProfile && madhavProfile.uid !== currentUid ? (
              <button
                type="button"
                onClick={() => {
                  if (!isSignedIn) {
                    onRequireAuth();
                    return;
                  }
                  void onToggleFollow({
                    uid: madhavProfile.uid,
                    name: `${madhavProfile.firstName} ${madhavProfile.lastName}`.trim(),
                    cricketId: madhavProfile.cricketId,
                  });
                }}
                className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4" />
                {isFollowing(madhavProfile.uid)
                  ? `Following Madhav (${followerCountFor(madhavProfile.uid)})`
                  : `Follow Madhav${followerCountFor(madhavProfile.uid) > 0 ? ` (${followerCountFor(madhavProfile.uid)})` : ''}`}
              </button>
            ) : !isSignedIn ? (
              <button
                type="button"
                onClick={onRequireAuth}
                className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="h-4 w-4" />
                Sign In to Follow Madhav
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                if (officialTeam) onOpenTeam(officialTeam.id);
                else onNavigate('teams');
              }}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-[#14101C]/85 px-5 text-sm font-medium text-white hover:border-[#FFB156] cursor-pointer whitespace-nowrap"
            >
              {officialTeam ? 'View CrickMad-Ness Team' : 'Explore Teams'}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('blogs')}
              className="inline-flex h-11 items-center rounded-lg border border-white/15 bg-[#14101C]/85 px-5 text-sm font-medium text-[#D8CFE2] hover:text-white cursor-pointer whitespace-nowrap"
            >
              Read Crick Blogs
            </button>
          </div>
        </div>
      </section>

      {/* Official Founders Team — CrickMad-Ness */}
      <section className="rounded-2xl border border-[#FF2E7E]/30 bg-[#14101C] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-gradient-to-r from-[#FF2E7E]/15 via-[#8A2EFF]/10 to-[#FFB156]/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/image_0ba71723.png"
              alt="CrickMad-Ness official team emblem"
              className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-[#FF2E7E]/45 shadow-[0_0_16px_rgba(255,46,126,0.35)]"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#FFB156]">
                  Official Creators Team
                </p>
                <span className="rounded bg-[#FF2E7E]/25 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF85C2]">
                  CMN
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {OFFICIAL_TEAM_NAME}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {officialTeam ? (
              <button
                type="button"
                onClick={() => onOpenTeam(officialTeam.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0810] px-4 text-xs font-semibold text-white hover:border-[#FFB156] cursor-pointer"
              >
                <Users className="h-3.5 w-3.5 text-[#FFB156]" />
                Open Official Roster
              </button>
            ) : isStaff ? (
              <button
                type="button"
                disabled={initializingClub}
                onClick={async () => {
                  setInitializingClub(true);
                  try {
                    await onEnsureOfficialClub();
                  } finally {
                    setInitializingClub(false);
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {initializingClub ? 'Creating Team...' : 'Create Official CrickMad-Ness Team'}
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
          {founders.map((f) => {
            const p = f.profile;
            const isMe = Boolean(p && currentUid && p.uid === currentUid);
            const following = p ? isFollowing(p.uid) : false;
            const count = p ? followerCountFor(p.uid) : 0;

            return (
              <div key={f.key} className="p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-white shadow-md"
                        style={{
                          backgroundImage: `linear-gradient(135deg, ${f.themeStart}, ${f.themeEnd})`,
                        }}
                      >
                        {getInitials(f.displayName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-base font-bold text-white truncate">
                            {f.displayName}
                          </h3>
                          <span className="inline-flex items-center gap-1 rounded bg-[#FF2E7E]/25 px-2 py-0.5 text-[10px] font-semibold text-[#FF85C2]">
                            <ShieldCheck className="h-3 w-3" />
                            {f.tag}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-[#FFB156] truncate">
                          {f.handle}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D8CFE2]">
                    <Crown className="h-3.5 w-3.5 text-[#FF5E9C]" />
                    {f.teamBadge} · <span className="text-[#A69BB3]">{f.position}</span>
                  </p>

                  <p className="text-xs leading-relaxed text-[#A69BB3]">{f.bio}</p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                  <span className="font-mono text-[11px] text-[#A69BB3]">
                    {p
                      ? `${count} ${count === 1 ? 'follower' : 'followers'} · Verified in ${OFFICIAL_TEAM_NAME}`
                      : `Team: ${OFFICIAL_TEAM_NAME}`}
                  </span>
                  {p && !isMe ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (!isSignedIn) {
                          onRequireAuth();
                          return;
                        }
                        void onToggleFollow({
                          uid: p.uid,
                          name: `${p.firstName} ${p.lastName}`.trim(),
                          cricketId: p.cricketId,
                        });
                      }}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer transition-colors ${
                        following
                          ? 'border-[#FFB156]/50 bg-[#FFB156]/15 text-[#FFB156]'
                          : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E]'
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {following ? 'Following' : 'Follow'}
                    </button>
                  ) : isMe ? (
                    <span className="text-[11px] font-semibold text-[#FFB156]">
                      Your Account
                    </span>
                  ) : !isSignedIn ? (
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-semibold text-white hover:border-[#FF2E7E] cursor-pointer"
                    >
                      Sign In to Follow
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#A69BB3]">
                      Awaiting first sign-in
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Club Numbers */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.08] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <div className="px-4 py-6">
          <p className="text-xs text-[#A69BB3]">Registered Players</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {playerCount}
          </p>
        </div>
        <div className="px-4 py-6">
          <p className="text-xs text-[#A69BB3]">Unique Live Teams</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {teamCount}
          </p>
        </div>
        <div className="px-4 py-6">
          <p className="text-xs text-[#A69BB3]">Hosted Matches</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {matchCount}
          </p>
        </div>
        <div className="px-4 py-6">
          <p className="text-xs text-[#A69BB3]">Custom Themes</p>
          <p className="mt-1.5 font-display text-3xl font-bold tabular-nums text-white">
            {themeCount}
          </p>
        </div>
      </section>

      {/* Why I Built It */}
      <section className="space-y-6">
        <div className="max-w-xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Why We Built CrickMad-ness
          </h2>
          <p className="mt-2 text-sm text-[#A69BB3]">
            Every profile, unique team roster, umpire decision, blog photo, and live scoreboard syncs in real time with zero fake data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {WHY_BUILT.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-6"
            >
              <p className="font-mono text-xs font-semibold text-[#FF7A59]">
                {step.num}.
              </p>
              <h3 className="mt-2 text-xl font-bold text-white">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A69BB3]">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Match Formats + Visual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#14101C] overflow-hidden flex flex-col justify-between">
          <div className="p-6 border-b border-white/[0.08]">
            <h2 className="text-xl font-bold text-white">Supported Match Formats</h2>
            <p className="mt-1 text-xs text-[#A69BB3]">
              Supports 1v1 Single through 11v11 Full squads and 1 to 50 custom overs per side.
            </p>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs text-[#A69BB3]">
                <tr>
                  <th className="px-6 py-3 font-medium">Format</th>
                  <th className="px-4 py-3 font-medium">Default Overs</th>
                  <th className="px-4 py-3 font-medium">Squad Size</th>
                  <th className="px-6 py-3 font-medium">Best For</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {FORMAT_SPECS.map((fmt) => (
                  <tr key={fmt.name}>
                    <td className="px-6 py-4 font-medium text-white">{fmt.name}</td>
                    <td className="px-4 py-4 font-mono text-xs tabular-nums text-[#FFB156]">
                      {fmt.overs}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#D8CFE2]">{fmt.ideal}</td>
                    <td className="px-6 py-4 text-xs text-[#A69BB3]">{fmt.vibe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-white/10 bg-[#14101C] min-h-[260px]">
          <img
            src={ballNeonImg}
            alt="Crimson leather cricket ball and willow bat on dark wet concrete reflecting sunset coral light"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B0810]/90 via-[#0B0810]/25 to-transparent"
          />
          <div className="absolute bottom-6 left-6 right-6">
            <p className="font-display text-xl font-bold text-white">
              One handle across every ground.
            </p>
            <p className="mt-1 font-mono text-xs text-[#FFB156]">
              Name + Surname + Adjective + @Cricket.Lover@App
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
