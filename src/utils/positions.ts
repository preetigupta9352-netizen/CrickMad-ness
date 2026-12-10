import type { MatchType, PlayerRole, TeamPosition } from '../types';

export const TEAM_POSITIONS: TeamPosition[] = [
  'Opener',
  'Top Order',
  'Middle Order',
  'Finisher',
  'Wicket-Keeper',
  'All-Rounder',
  'Opening Bowler',
  'Middle Bowler',
  'Death Bowler',
  'Spin Bowler',
  'Slip / Close Fielder',
  'Boundary Fielder',
  'Impact Sub',
];

export const MATCH_TYPE_SIZE: Record<MatchType, number> = {
  '1v1 Single': 1,
  '2v2 Duo': 2,
  '3v3 Trio': 3,
  '4v4 Squad': 4,
  '5v5 Cage': 5,
  '6v6 Box': 6,
  '7v7 Turf': 7,
  '8v8 Turf': 8,
  '9v9 Club': 9,
  '10v10 Club': 10,
  '11v11 Full': 11,
};

export function getRequiredPlayersForMatchType(matchType: MatchType): number {
  return MATCH_TYPE_SIZE[matchType] ?? 6;
}

export function getMatchTypeForCount(count: number): MatchType {
  const clamped = Math.max(1, Math.min(11, Math.floor(count)));
  const entry = (Object.entries(MATCH_TYPE_SIZE) as [MatchType, number][]).find(
    ([, size]) => size === clamped
  );
  return entry ? entry[0] : '1v1 Single';
}

export function defaultPositionForRole(role: PlayerRole | string): TeamPosition {
  switch (role) {
    case 'Batsman':
      return 'Top Order';
    case 'Fast Bowler':
      return 'Opening Bowler';
    case 'Spin Wizard':
      return 'Spin Bowler';
    case 'Wicket-Keeper':
      return 'Wicket-Keeper';
    case 'All-Rounder':
      return 'All-Rounder';
    default:
      return 'Middle Order';
  }
}

export const OFFICIAL_TEAM_ID = 'tm_crickmad_ness_official';
export const OFFICIAL_TEAM_NAME = 'CrickMad-Ness';

export function normalizeTeamName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
}

