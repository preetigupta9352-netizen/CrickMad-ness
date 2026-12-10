import { Crown, Users } from 'lucide-react';
import type { MatchLineupPlayer, MatchType, TeamMember, TeamPosition } from '../types';
import {
  defaultPositionForRole,
  getMatchTypeForCount,
  TEAM_POSITIONS,
} from '../utils/positions';

interface MatchLineupPickerProps {
  label: string;
  teamName: string;
  requiredCount: number;
  isRequired: boolean;
  loading: boolean;
  roster: TeamMember[];
  selected: MatchLineupPlayer[];
  onChange: (next: MatchLineupPlayer[]) => void;
  onShrinkMatchType?: (nextType: MatchType) => void;
  onManageTeam?: () => void;
}

export function buildLineupPlayer(member: TeamMember): MatchLineupPlayer {
  return {
    id: member.id,
    name: member.name,
    cricketId: member.cricketId || '',
    jerseyNumber: member.jerseyNumber || 1,
    role: member.role,
    position: member.position || defaultPositionForRole(member.role),
    isCaptain: Boolean(member.isCaptain),
    isViceCaptain: Boolean(member.isViceCaptain),
    isWicketKeeper: Boolean(member.isWicketKeeper || member.role === 'Wicket-Keeper'),
  };
}

export function autoPickLineup(
  roster: TeamMember[],
  count: number
): MatchLineupPlayer[] {
  const sorted = [...roster].sort((a, b) => {
    if (a.isCaptain !== b.isCaptain) return a.isCaptain ? -1 : 1;
    if (a.isViceCaptain !== b.isViceCaptain) return a.isViceCaptain ? -1 : 1;
    if (Boolean(a.isWicketKeeper) !== Boolean(b.isWicketKeeper)) {
      return a.isWicketKeeper ? -1 : 1;
    }
    return a.jerseyNumber - b.jerseyNumber;
  });
  const picked = sorted.slice(0, count).map(buildLineupPlayer);
  if (picked.length > 0 && !picked.some((p) => p.isCaptain)) {
    picked[0] = { ...picked[0], isCaptain: true, isViceCaptain: false };
  }
  return picked;
}

export default function MatchLineupPicker({
  label,
  teamName,
  requiredCount,
  isRequired,
  loading,
  roster,
  selected,
  onChange,
  onShrinkMatchType,
  onManageTeam,
}: MatchLineupPickerProps) {
  const selectedIds = new Set(selected.map((p) => p.id));
  const hasCaptain = selected.some((p) => p.isCaptain);
  const notEnoughInRoster = isRequired && !loading && roster.length < requiredCount;
  const isExact = selected.length === requiredCount;

  const toggleMember = (member: TeamMember) => {
    if (selectedIds.has(member.id)) {
      const next = selected.filter((p) => p.id !== member.id);
      if (next.length > 0 && !next.some((p) => p.isCaptain)) {
        next[0] = { ...next[0], isCaptain: true, isViceCaptain: false };
      }
      onChange(next);
      return;
    }
    if (selected.length >= requiredCount) return;
    const added = buildLineupPlayer(member);
    if (selected.some((p) => p.isCaptain)) {
      added.isCaptain = false;
    } else if (selected.length === 0) {
      added.isCaptain = true;
      added.isViceCaptain = false;
    }
    onChange([...selected, added]);
  };

  const setCaptain = (id: string) => {
    onChange(
      selected.map((p) => ({
        ...p,
        isCaptain: p.id === id,
        isViceCaptain: p.id === id ? false : p.isViceCaptain,
      }))
    );
  };

  const setViceCaptain = (id: string) => {
    onChange(
      selected.map((p) => ({
        ...p,
        isViceCaptain: p.id === id ? !p.isViceCaptain : false,
        isCaptain: p.id === id ? false : p.isCaptain,
      }))
    );
  };

  const toggleWK = (id: string) => {
    onChange(
      selected.map((p) => ({
        ...p,
        isWicketKeeper: p.id === id ? !p.isWicketKeeper : p.isWicketKeeper,
      }))
    );
  };

  const setPosition = (id: string, position: TeamPosition) => {
    onChange(selected.map((p) => (p.id === id ? { ...p, position } : p)));
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0B0810] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#FF5E9C]" />
          <p className="text-xs font-semibold text-white">
            {label}: <span className="text-[#FFB156]">{teamName}</span>
          </p>
          <span
            className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded ${
              isExact && (!isRequired || hasCaptain)
                ? 'bg-emerald-500/20 text-emerald-300'
                : isRequired
                ? 'bg-[#FF2E7E]/20 text-[#FF85C2]'
                : 'bg-white/10 text-[#D8CFE2]'
            }`}
          >
            {selected.length}/{requiredCount} {isRequired ? 'required' : 'optional'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {roster.length > 0 && (
            <button
              type="button"
              onClick={() => onChange(autoPickLineup(roster, Math.min(requiredCount, roster.length)))}
              className="rounded-md border border-white/15 bg-[#1C1626] px-2.5 py-1 text-[11px] font-medium text-[#D8CFE2] hover:border-[#FFB156] hover:text-white cursor-pointer"
            >
              Auto-Pick {Math.min(requiredCount, roster.length)}
            </button>
          )}
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="rounded-md px-2 py-1 text-[11px] text-[#A69BB3] hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-[#A69BB3]">Loading team squad...</p>
      ) : roster.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2.5 text-xs text-rose-200">
          <span>No players in this team roster yet. Add players in Teams first.</span>
          {onManageTeam && (
            <button
              type="button"
              onClick={onManageTeam}
              className="font-semibold text-[#FFB156] underline underline-offset-4 cursor-pointer"
            >
              Open Teams →
            </button>
          )}
        </div>
      ) : (
        <>
          {notEnoughInRoster && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-950/30 px-3 py-2.5 text-xs text-amber-200">
              <span>
                Need <strong>{requiredCount - roster.length}</strong> more player
                {requiredCount - roster.length === 1 ? '' : 's'} in{' '}
                <strong>{teamName}</strong> for this match size (roster has{' '}
                {roster.length}).
              </span>
              <div className="flex items-center gap-2">
                {onShrinkMatchType && roster.length >= 1 && (
                  <button
                    type="button"
                    onClick={() => onShrinkMatchType(getMatchTypeForCount(roster.length))}
                    className="rounded bg-amber-400/20 px-2.5 py-1 font-semibold text-amber-100 hover:bg-amber-400/30 cursor-pointer"
                  >
                    Switch to {getMatchTypeForCount(roster.length)}
                  </button>
                )}
                {onManageTeam && (
                  <button
                    type="button"
                    onClick={onManageTeam}
                    className="font-semibold text-[#FF85C2] underline underline-offset-4 cursor-pointer"
                  >
                    Add Players →
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#14101C]">
            {roster.map((member) => {
              const picked = selected.find((p) => p.id === member.id);
              const disabledAdd = !picked && selected.length >= requiredCount;
              return (
                <div
                  key={member.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3 py-2.5 transition-colors ${
                    picked ? 'bg-[#FF2E7E]/[0.07]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <label
                    className={`flex items-center gap-2.5 min-w-0 ${
                      disabledAdd ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(picked)}
                      disabled={disabledAdd}
                      onChange={() => toggleMember(member)}
                      className="h-4 w-4 rounded accent-[#FF2E7E] shrink-0"
                    />
                    <span className="font-mono text-[11px] text-[#FFB156] shrink-0">
                      #{String(member.jerseyNumber).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {member.name}
                        {member.isCaptain && !picked && (
                          <span className="ml-1.5 font-mono text-[10px] text-[#FF5E9C]">
                            (Team C)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-[11px] text-[#A69BB3]">
                        {member.role}
                        {member.position ? ` · ${member.position}` : ''}
                      </p>
                    </div>
                  </label>

                  {picked && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-6 sm:pl-0">
                      <select
                        value={picked.position}
                        onChange={(e) =>
                          setPosition(member.id, e.target.value as TeamPosition)
                        }
                        aria-label={`Position for ${member.name}`}
                        className="h-7 rounded border border-white/15 bg-[#0B0810] px-2 text-[11px] text-white focus:border-[#FF2E7E] focus:outline-none"
                      >
                        {TEAM_POSITIONS.map((pos) => (
                          <option key={pos} value={pos}>
                            {pos}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setCaptain(member.id)}
                        title="Match Captain"
                        className={`inline-flex h-7 items-center gap-0.5 rounded px-2 text-[10px] font-bold cursor-pointer ${
                          picked.isCaptain
                            ? 'bg-[#FF2E7E] text-white'
                            : 'border border-white/15 bg-[#0B0810] text-[#A69BB3] hover:text-white'
                        }`}
                      >
                        <Crown className="h-3 w-3" />C
                      </button>

                      <button
                        type="button"
                        onClick={() => setViceCaptain(member.id)}
                        title="Vice-Captain"
                        className={`h-7 rounded px-2 text-[10px] font-bold cursor-pointer ${
                          picked.isViceCaptain
                            ? 'bg-[#FFB156] text-[#0B0810]'
                            : 'border border-white/15 bg-[#0B0810] text-[#A69BB3] hover:text-white'
                        }`}
                      >
                        VC
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWK(member.id)}
                        title="Wicket-Keeper"
                        className={`h-7 rounded px-2 text-[10px] font-bold cursor-pointer ${
                          picked.isWicketKeeper
                            ? 'bg-cyan-400 text-[#0B0810]'
                            : 'border border-white/15 bg-[#0B0810] text-[#A69BB3] hover:text-white'
                        }`}
                      >
                        WK
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {isRequired && selected.length > 0 && !hasCaptain && (
            <p className="text-[11px] text-rose-300">
              Select a Match Captain (C) from the playing squad.
            </p>
          )}
        </>
      )}
    </div>
  );
}
