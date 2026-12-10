export interface LevelTier {
  level: number;
  title: string;
  tagline: string;
  accent: string;
  targets: {
    matches: number;
    blogs: number;
    likes: number;
    friends: number;
    followers: number;
    teams: number;
    daysActive: number;
  };
  limits: {
    maxTeams: string;
    dailyBlogs: string;
    matchModes: string;
    perk: string;
  };
}

export const LEVELS: LevelTier[] = [
  {
    level: 1,
    title: 'Street Rookie',
    tagline: 'Claimed your @Cricket.Lover@App pass and stepped onto the turf.',
    accent: '#A69BB3',
    targets: { matches: 0, blogs: 0, likes: 0, friends: 0, followers: 0, teams: 0, daysActive: 0 },
    limits: {
      maxTeams: '2 teams',
      dailyBlogs: '3 blogs / day',
      matchModes: '1v1 – 11v11',
      perk: 'Starter Player Pass',
    },
  },
  {
    level: 2,
    title: 'Gully Striker',
    tagline: 'Hosted or umpired your first clash and posted your first Crick Blog.',
    accent: '#FF8547',
    targets: { matches: 1, blogs: 1, likes: 3, friends: 2, followers: 2, teams: 1, daysActive: 1 },
    limits: {
      maxTeams: '4 teams',
      dailyBlogs: '5 blogs / day',
      matchModes: 'All + Stakes',
      perk: 'Gully Striker Tag',
    },
  },
  {
    level: 3,
    title: 'Tape-Ball Hustler',
    tagline: 'Building a real night squad and pulling likes across your blogs.',
    accent: '#FFB156',
    targets: { matches: 3, blogs: 3, likes: 12, friends: 5, followers: 6, teams: 1, daysActive: 3 },
    limits: {
      maxTeams: '6 teams',
      dailyBlogs: '8 blogs / day',
      matchModes: 'All Formats',
      perk: 'Priority Open Match Listing',
    },
  },
  {
    level: 4,
    title: 'Box Turf Contender',
    tagline: 'Consistent scorer, umpire, and rising voice in Crick Blogs.',
    accent: '#FF5E9C',
    targets: { matches: 6, blogs: 6, likes: 30, friends: 10, followers: 15, teams: 2, daysActive: 7 },
    limits: {
      maxTeams: '10 teams',
      dailyBlogs: '12 blogs / day',
      matchModes: 'Full Club Suite',
      perk: 'Custom Sunset Theme Sharing',
    },
  },
  {
    level: 5,
    title: 'Floodlight Captain',
    tagline: 'Halfway to Legend. Commanding squads under rooftop floodlights.',
    accent: '#FF2E7E',
    targets: { matches: 12, blogs: 10, likes: 75, friends: 18, followers: 30, teams: 3, daysActive: 14 },
    limits: {
      maxTeams: '15 teams',
      dailyBlogs: '20 blogs / day',
      matchModes: 'Tournament Ready',
      perk: 'Verified Turf Captain Frame',
    },
  },
  {
    level: 6,
    title: 'Neon All-Rounder',
    tagline: 'Dominating matchboards, umpiring calls, and community feed.',
    accent: '#E040FB',
    targets: { matches: 22, blogs: 18, likes: 150, friends: 30, followers: 60, teams: 4, daysActive: 30 },
    limits: {
      maxTeams: '25 teams',
      dailyBlogs: '35 blogs / day',
      matchModes: 'All Modes + TV Review',
      perk: 'Featured Blog Spotlight',
    },
  },
  {
    level: 7,
    title: 'City League Pro',
    tagline: 'A recognized club leader across grounds and match officials.',
    accent: '#00E5FF',
    targets: { matches: 35, blogs: 28, likes: 300, friends: 50, followers: 120, teams: 5, daysActive: 60 },
    limits: {
      maxTeams: '40 teams',
      dailyBlogs: '60 blogs / day',
      matchModes: 'League Series',
      perk: 'Elite Umpire Priority',
    },
  },
  {
    level: 8,
    title: 'Vice Turf Veteran',
    tagline: 'Three months deep with massive match & blog momentum.',
    accent: '#34D399',
    targets: { matches: 55, blogs: 45, likes: 600, friends: 80, followers: 250, teams: 7, daysActive: 90 },
    limits: {
      maxTeams: '65 teams',
      dailyBlogs: '100 blogs / day',
      matchModes: 'Pro Hosting',
      perk: 'Veteran Neon Crest',
    },
  },
  {
    level: 9,
    title: 'National Icon',
    tagline: 'One final climb away from immortal CrickMad Legend status.',
    accent: '#FBBF24',
    targets: { matches: 85, blogs: 70, likes: 1200, friends: 130, followers: 500, teams: 10, daysActive: 180 },
    limits: {
      maxTeams: '100 teams',
      dailyBlogs: 'Unlimited',
      matchModes: 'Championship Tier',
      perk: 'Hall of Fame Contender',
    },
  },
  {
    level: 10,
    title: 'CrickMad Legend',
    tagline: 'Peak mastery across a full year of matches, blogs, likes, and brotherhood.',
    accent: '#FF47B3',
    targets: { matches: 125, blogs: 100, likes: 2500, friends: 200, followers: 1000, teams: 15, daysActive: 365 },
    limits: {
      maxTeams: 'Unlimited',
      dailyBlogs: 'Unlimited',
      matchModes: 'Legend All-Access',
      perk: 'Pinksh Legend Crown',
    },
  },
];

export interface PlayerProgressStats {
  matches: number;
  blogs: number;
  likes: number;
  friends: number;
  followers: number;
  teams: number;
  daysActive: number;
}

export function isTierComplete(stats: PlayerProgressStats, tier: LevelTier): boolean {
  const t = tier.targets;
  return (
    stats.matches >= t.matches &&
    stats.blogs >= t.blogs &&
    stats.likes >= t.likes &&
    stats.friends >= t.friends &&
    stats.followers >= t.followers &&
    stats.teams >= t.teams &&
    stats.daysActive >= t.daysActive
  );
}

export function computeTierPercent(stats: PlayerProgressStats, tier: LevelTier): number {
  const keys = [
    'matches',
    'blogs',
    'likes',
    'friends',
    'followers',
    'teams',
    'daysActive',
  ] as const;
  const activeKeys = keys.filter((k) => tier.targets[k] > 0);
  if (activeKeys.length === 0) return 100;
  const sum = activeKeys.reduce((acc, k) => {
    return acc + Math.min(1, stats[k] / tier.targets[k]);
  }, 0);
  return Math.round((sum / activeKeys.length) * 100);
}

export function getPlayerLevel(stats: PlayerProgressStats): {
  current: LevelTier;
  next: LevelTier | null;
  nextPercent: number;
} {
  let current = LEVELS[0];
  for (const tier of LEVELS) {
    if (isTierComplete(stats, tier)) {
      current = tier;
    } else {
      break;
    }
  }
  const next = LEVELS.find((l) => l.level === current.level + 1) ?? null;
  const nextPercent = next ? computeTierPercent(stats, next) : 100;
  return { current, next, nextPercent };
}
