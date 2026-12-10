export type AppTab =
  | 'home'
  | 'teams'
  | 'matches'
  | 'blogs'
  | 'levels'
  | 'friends'
  | 'chat'
  | 'about'
  | 'suggestions'
  | 'admin';

export type StaffRole = 'admin_dev' | 'developer';

export type PlayerRole =
  | 'Batsman'
  | 'Fast Bowler'
  | 'Spin Wizard'
  | 'All-Rounder'
  | 'Wicket-Keeper'
  | 'Umpire';

export type BattingStyle = '' | 'Right-Hand Bat' | 'Left-Hand Bat';

export type BowlingStyle =
  | ''
  | 'Right-Arm Fast'
  | 'Right-Arm Medium'
  | 'Right-Arm Off Spin'
  | 'Right-Arm Leg Spin'
  | 'Left-Arm Fast'
  | 'Left-Arm Spin'
  | 'Wicket-Keeper / None';

export type TeamPosition =
  | 'Opener'
  | 'Top Order'
  | 'Middle Order'
  | 'Finisher'
  | 'Wicket-Keeper'
  | 'All-Rounder'
  | 'Opening Bowler'
  | 'Middle Bowler'
  | 'Death Bowler'
  | 'Spin Bowler'
  | 'Slip / Close Fielder'
  | 'Boundary Fielder'
  | 'Impact Sub';

export type UmpireLevel = '' | 'Club' | 'Turf Certified' | 'League';

export type MatchFormat = 'Gully 6s' | 'Turf T8' | 'T10' | 'T20';

export type MatchType =
  | '1v1 Single'
  | '2v2 Duo'
  | '3v3 Trio'
  | '4v4 Squad'
  | '5v5 Cage'
  | '6v6 Box'
  | '7v7 Turf'
  | '8v8 Turf'
  | '9v9 Club'
  | '10v10 Club'
  | '11v11 Full';

export type IdStyle = 'compact' | 'dotted';

export type BlogCategory =
  | 'Match Day'
  | 'Turf Highlights'
  | 'Batting Tips'
  | 'Bowling Clips'
  | 'Gear & Bats'
  | 'Squad Story'
  | 'Umpire Call';

export type KitPatternId =
  | 'solid'
  | 'stripes'
  | 'diagonal'
  | 'chevrons'
  | 'hex'
  | 'diamonds'
  | 'lightning'
  | 'camo'
  | 'pinstripes'
  | 'waves'
  | 'halftone'
  | 'stars';

export interface ThemeSpec {
  id: string;
  name: string;
  startColor: string;
  midColor: string;
  endColor: string;
  angle: number;
  pattern?: KitPatternId;
  category?: string;
  ownerId?: string;
  ownerCricketId?: string;
  isPublic?: boolean;
  isPreset?: boolean;
}

export interface PlayerProfile {
  uid: string;
  firstName: string;
  lastName: string;
  adjective: string;
  cricketId: string;
  cricketIdLower: string;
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
  stateNumberKey?: string;
  bio: string;
  themeStart: string;
  themeMid: string;
  themeEnd: string;
  themeAngle: number;
  themePattern?: KitPatternId;
  isDiscoverable: boolean;
  isUmpire?: boolean;
  umpireLevel?: UmpireLevel;
  suspended?: boolean;
  suspendReason?: string;
  staffTag?: '' | 'Creator & Admin' | 'Admin & Developer' | 'Developer';
  createdAtMs?: number;
}

export interface StaffRoleDoc {
  uid: string;
  role: StaffRole;
  tag: 'Creator & Admin' | 'Admin & Developer' | 'Developer';
  displayHandle: string;
  grantedByUid: string;
  createdAtMs: number;
}

export interface FollowDoc {
  id: string;
  followerUid: string;
  targetUid: string;
  followerName: string;
  followerCricketId: string;
  targetName: string;
  targetCricketId: string;
  createdAtMs: number;
}

export interface ProfileLikeDoc {
  id: string;
  likerUid: string;
  targetUid: string;
  likerName: string;
  likerCricketId: string;
  createdAtMs: number;
}

export interface BlogPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorCricketId: string;
  authorRole: string;
  authorBio: string;
  authorStaffTag?: string;
  authorThemeStart: string;
  authorThemeEnd: string;
  authorAvatarUrl?: string;
  title: string;
  body: string;
  category: BlogCategory;
  imageUrl: string;
  galleryUrls?: string[];
  videoUrl?: string;
  location?: string;
  linkedMatchId?: string;
  linkedMatchTitle?: string;
  hashtags?: string[];
  taggedTeamId: string;
  taggedTeamName: string;
  isPublic: boolean;
  createdAtMs: number;
}

export interface BlogLikeDoc {
  id: string;
  blogId: string;
  authorUid: string;
  uid: string;
  likerName: string;
  likerCricketId: string;
  createdAtMs: number;
}

export interface BlogComment {
  id: string;
  blogId: string;
  uid: string;
  authorName: string;
  authorCricketId: string;
  authorStaffTag?: string;
  authorThemeStart: string;
  authorThemeEnd: string;
  text: string;
  replyToName?: string;
  createdAtMs: number;
}

export interface BlogSaveDoc {
  id: string;
  blogId: string;
  uid: string;
  createdAtMs: number;
}

export interface MatchMedia {
  id: string;
  matchId: string;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  caption: string;
  uploaderUid: string;
  uploaderName: string;
  uploaderCricketId: string;
  createdAtMs: number;
}

export interface ChatThread {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  participantCricketIds: Record<string, string>;
  participantStaffTags?: Record<string, string>;
  lastMessage: string;
  lastSenderUid: string;
  updatedAtMs: number;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderUid: string;
  senderName: string;
  senderCricketId: string;
  senderStaffTag?: string;
  text: string;
  createdAtMs: number;
}

export type SuggestionCategory =
  | 'Feature Idea'
  | 'Match & Scoring'
  | 'Blogs & Media'
  | 'Profile & Kits'
  | 'Bug Report'
  | 'Other';

export type SuggestionStatus = 'new' | 'reviewing' | 'planned' | 'done';

export interface SuggestionDoc {
  id: string;
  uid: string;
  authorName: string;
  authorCricketId: string;
  category: SuggestionCategory;
  title: string;
  details: string;
  status: SuggestionStatus;
  adminReply: string;
  repliedBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface TeamMember {
  id: string;
  teamId: string;
  uid: string;
  name: string;
  cricketId: string;
  role: PlayerRole;
  position?: TeamPosition;
  jerseyNumber: number;
  isCaptain: boolean;
  isViceCaptain: boolean;
  isWicketKeeper?: boolean;
}

export interface MatchLineupPlayer {
  id: string;
  name: string;
  cricketId: string;
  jerseyNumber: number;
  role: string;
  position: TeamPosition;
  isCaptain: boolean;
  isViceCaptain: boolean;
  isWicketKeeper: boolean;
}

export interface Team {
  id: string;
  ownerId: string;
  ownerCricketId: string;
  name: string;
  shortCode: string;
  joinCode: string;
  homeTurf: string;
  format: MatchFormat;
  themeName: string;
  themeStart: string;
  themeMid: string;
  themeEnd: string;
  themeAngle: number;
  themePattern?: KitPatternId;
  isOpenToJoin: boolean;
  wins: number;
  losses: number;
}

export type BallOutcome = '0' | '1' | '2' | '3' | '4' | '6' | 'W' | 'WD' | 'NB';

export interface InningsState {
  runs: number;
  wickets: number;
  balls: number;
  history: BallOutcome[];
}

export type MatchStatus = 'upcoming' | 'live' | 'completed';

export type UmpireStatus = 'open' | 'accepted' | 'none';

export type UmpireSignal =
  | 'OUT'
  | 'NOT OUT'
  | 'WIDE'
  | 'NO BALL'
  | 'FOUR'
  | 'SIX'
  | 'FREE HIT'
  | 'DEAD BALL'
  | 'LEG BYE'
  | 'BYE'
  | 'THIRD UMPIRE'
  | 'OVER COMPLETE';

export type DismissalType =
  | ''
  | 'Bowled'
  | 'Caught'
  | 'LBW'
  | 'Run Out'
  | 'Stumped'
  | 'Hit Wicket';

export interface UmpireDecision {
  id: string;
  matchId: string;
  umpireUid: string;
  umpireName: string;
  umpireCricketId: string;
  signal: UmpireSignal;
  dismissal: DismissalType;
  innings: 1 | 2;
  overBall: string;
  note: string;
  appliedToScore: boolean;
  createdAtMs: number;
}

export interface Match {
  id: string;
  hostUid: string;
  hostCricketId: string;
  title: string;
  teamAId: string;
  teamBId: string;
  teamAName: string;
  teamBName: string;
  teamACode: string;
  teamBCode: string;
  taggedTeamCode?: string;
  matchType?: MatchType;
  format: MatchFormat;
  overs: number;
  venue: string;
  scheduledAt: string;
  stakes: string;
  isPublic: boolean;
  status: MatchStatus;
  currentInnings: 1 | 2;
  innings1: InningsState;
  innings2: InningsState;
  resultText: string;
  needsUmpire?: boolean;
  umpireUid?: string;
  umpireName?: string;
  umpireCricketId?: string;
  umpireLevel?: UmpireLevel;
  umpireStatus?: UmpireStatus;
  requestedUmpireUid?: string;
  requestedUmpireName?: string;
  requestedUmpireCricketId?: string;
  playersPerSide?: number;
  teamACaptainId?: string;
  teamACaptainName?: string;
  teamBCaptainId?: string;
  teamBCaptainName?: string;
  teamALineup?: MatchLineupPlayer[];
  teamBLineup?: MatchLineupPlayer[];
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  fromCricketId: string;
  fromRole: string;
  fromThemeStart: string;
  fromThemeEnd: string;
  toName: string;
  toCricketId: string;
  toRole: string;
  toThemeStart: string;
  toThemeEnd: string;
  participants: string[];
  status: FriendRequestStatus;
}
