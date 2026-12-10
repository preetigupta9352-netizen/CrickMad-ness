import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Palette,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { KitPatternId, ThemeSpec } from '../types';
import {
  KIT_CATEGORIES,
  KIT_PATTERNS,
  KIT_THEME_CATALOG,
  kitBackgroundStyle,
  randomHexColor,
} from '../utils/kitThemes';

interface KitThemeStudioProps {
  customThemes: ThemeSpec[];
  currentUid: string | null;
  selectedTheme?: {
    startColor: string;
    midColor: string;
    endColor: string;
    angle: number;
    pattern?: KitPatternId;
  };
  jerseyCode?: string;
  jerseyNumber?: number;
  regionBadge?: string;
  onApplyTheme: (theme: ThemeSpec) => void | Promise<void>;
  onCreateTheme?: (data: {
    name: string;
    startColor: string;
    midColor: string;
    endColor: string;
    angle: number;
    pattern: KitPatternId;
    isPublic: boolean;
  }) => Promise<void>;
  onDeleteTheme?: (themeId: string) => Promise<void>;
  onClose?: () => void;
  title?: string;
  applyLabel?: string;
  defaultTab?: 'browse' | 'create';
}

const PAGE_SIZE = 24;

export function JerseyPreview({
  startColor,
  midColor,
  endColor,
  angle,
  pattern = 'solid',
  code = 'CMN',
  number = 18,
  regionBadge = 'IN-UP',
  compact = false,
}: {
  startColor: string;
  midColor: string;
  endColor: string;
  angle: number;
  pattern?: KitPatternId;
  code?: string;
  number?: number;
  regionBadge?: string;
  compact?: boolean;
}) {
  const bgStyle = kitBackgroundStyle(startColor, midColor, endColor, angle, pattern);
  const clipPath =
    'polygon(24% 4%, 38% 12%, 62% 12%, 76% 4%, 98% 22%, 88% 44%, 77% 36%, 79% 96%, 21% 96%, 23% 36%, 12% 44%, 2% 22%)';

  return (
    <div
      className={`relative flex items-center justify-center select-none ${
        compact ? 'h-20 w-20' : 'h-40 w-40 sm:h-44 sm:w-44'
      }`}
    >
      <div
        className="relative h-full w-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.55)]"
        style={{ clipPath, ...bgStyle }}
      >
        {/* Subtle torso lighting */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-black/35"
        />
        {/* Collar trim */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[9%] h-2.5 w-[28%] -translate-x-1/2 rounded-b-full border-b-2 border-white/70 bg-black/35"
        />
        {/* Chest branding & number */}
        <div className="relative flex h-full flex-col items-center justify-center pt-3 text-center text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
          {!compact && regionBadge && (
            <span className="font-mono text-[9px] font-bold tracking-widest uppercase text-white/90">
              {regionBadge}
            </span>
          )}
          <span
            className={`font-display font-extrabold tracking-wider uppercase ${
              compact ? 'text-[10px]' : 'text-xs'
            }`}
          >
            {code.slice(0, 4)}
          </span>
          <span
            className={`font-mono font-black leading-none tabular-nums ${
              compact ? 'text-xl mt-0.5' : 'text-4xl mt-1'
            }`}
          >
            {String(number).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function KitThemeStudio({
  customThemes,
  currentUid,
  selectedTheme,
  jerseyCode = 'CMN',
  jerseyNumber = 18,
  regionBadge = 'IN-UP',
  onApplyTheme,
  onCreateTheme,
  onDeleteTheme,
  onClose,
  title = 'Kit Theme Studio · 1,080+ Designs',
  applyLabel = 'Apply Kit',
  defaultTab = 'browse',
}: KitThemeStudioProps) {
  const [tab, setTab] = useState<'browse' | 'create'>(defaultTab);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('ALL');
  const [patternFilter, setPatternFilter] = useState<KitPatternId | 'ALL'>('ALL');
  const [page, setPage] = useState(0);

  // Create own kit state
  const [themeName, setThemeName] = useState('');
  const [startColor, setStartColor] = useState(selectedTheme?.startColor || '#FF2E7E');
  const [midColor, setMidColor] = useState(selectedTheme?.midColor || '#8A2EFF');
  const [endColor, setEndColor] = useState(selectedTheme?.endColor || '#FFB156');
  const [angle, setAngle] = useState(selectedTheme?.angle ?? 135);
  const [pattern, setPattern] = useState<KitPatternId>(selectedTheme?.pattern || 'chevrons');
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);

  const totalCount = KIT_THEME_CATALOG.length + customThemes.length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const source: ThemeSpec[] =
      category === 'CUSTOM'
        ? customThemes
        : category === 'ALL'
        ? [...customThemes, ...KIT_THEME_CATALOG]
        : KIT_THEME_CATALOG.filter((t) => t.category === category);

    return source.filter((t) => {
      if (patternFilter !== 'ALL' && (t.pattern || 'solid') !== patternFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q) ||
        (t.pattern || 'solid').toLowerCase().includes(q)
      );
    });
  }, [category, customThemes, patternFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = useMemo(
    () => filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE),
    [filtered, safePage]
  );

  const handleRandomize = () => {
    setStartColor(randomHexColor());
    setMidColor(randomHexColor());
    setEndColor(randomHexColor());
    setAngle(Math.floor(Math.random() * 360));
    const randPat = KIT_PATTERNS[Math.floor(Math.random() * KIT_PATTERNS.length)];
    setPattern(randPat.id);
  };

  const handlePickRandomCatalog = () => {
    const pick =
      KIT_THEME_CATALOG[Math.floor(Math.random() * KIT_THEME_CATALOG.length)];
    if (pick) void onApplyTheme(pick);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = themeName.trim().slice(0, 40);
    if (!cleaned || saving) return;

    const draftTheme: ThemeSpec = {
      id: `draft_${Date.now()}`,
      name: cleaned,
      startColor,
      midColor,
      endColor,
      angle,
      pattern,
      isPublic,
    };

    if (onCreateTheme) {
      setSaving(true);
      try {
        await onCreateTheme({
          name: cleaned,
          startColor,
          midColor,
          endColor,
          angle,
          pattern,
          isPublic,
        });
        await onApplyTheme(draftTheme);
        setThemeName('');
        setTab('browse');
        setCategory('CUSTOM');
        setPage(0);
      } finally {
        setSaving(false);
      }
    } else {
      await onApplyTheme(draftTheme);
    }
  };

  const isSelected = (t: ThemeSpec) =>
    Boolean(
      selectedTheme &&
        t.startColor.toLowerCase() === selectedTheme.startColor.toLowerCase() &&
        t.midColor.toLowerCase() === selectedTheme.midColor.toLowerCase() &&
        t.endColor.toLowerCase() === selectedTheme.endColor.toLowerCase() &&
        (t.pattern || 'solid') === (selectedTheme.pattern || 'solid')
    );

  return (
    <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Palette className="h-5 w-5 text-[#FF4DC4]" />
              {title}
            </h2>
            <span className="rounded bg-[#FF2E7E]/20 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FF85C2]">
              {totalCount.toLocaleString()} Kits
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#A69BB3]">
            15 style collections × 90 colorways × 12 pro cricket jersey patterns — or design &amp; save your own custom kit.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePickRandomCatalog}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-semibold text-[#FFB156] hover:border-[#FFB156] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Surprise Kit
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close kit studio"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A69BB3] hover:bg-white/5 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#0B0810] p-1">
        <button
          type="button"
          onClick={() => setTab('browse')}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold cursor-pointer transition-colors ${
            tab === 'browse'
              ? 'vice-gradient text-white'
              : 'text-[#A69BB3] hover:text-white'
          }`}
        >
          Browse {totalCount.toLocaleString()} Kit Designs
        </button>
        <button
          type="button"
          onClick={() => setTab('create')}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold cursor-pointer transition-colors ${
            tab === 'create'
              ? 'vice-gradient text-white'
              : 'text-[#A69BB3] hover:text-white'
          }`}
        >
          Create Your Own Kit
        </button>
      </div>

      {tab === 'browse' ? (
        <div className="space-y-4">
          {/* Search + Pattern Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="relative sm:col-span-2 block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A69BB3]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search 1,080+ kits (e.g. Meerut, Pink, Volt, Mumbai, Gold, Hex)..."
                className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] pl-9 pr-3 text-xs text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>
            <select
              value={patternFilter}
              onChange={(e) => {
                setPatternFilter(e.target.value as KitPatternId | 'ALL');
                setPage(0);
              }}
              aria-label="Filter by kit pattern"
              className="h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
            >
              <option value="ALL">All 12 Patterns</option>
              {KIT_PATTERNS.map((p) => (
                <option key={p.id} value={p.id}>
                  Pattern: {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Collection Filter Strip */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategory('ALL');
                setPage(0);
              }}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                category === 'ALL'
                  ? 'border-[#FF2E7E] bg-[#FF2E7E]/20 text-white'
                  : 'border-white/10 bg-[#0B0810] text-[#A69BB3] hover:text-white'
              }`}
            >
              All ({totalCount.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => {
                setCategory('CUSTOM');
                setPage(0);
              }}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                category === 'CUSTOM'
                  ? 'border-[#FFB156] bg-[#FFB156]/20 text-white'
                  : 'border-white/10 bg-[#0B0810] text-[#A69BB3] hover:text-white'
              }`}
            >
              Community Custom ({customThemes.length})
            </button>
            {KIT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(0);
                }}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  category === cat
                    ? 'border-white bg-[#1C1626] text-white'
                    : 'border-white/10 bg-[#0B0810] text-[#A69BB3] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Results info + pagination */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A69BB3]">
            <span>
              Showing{' '}
              <strong className="text-white">
                {filtered.length === 0 ? 0 : safePage * PAGE_SIZE + 1}–
                {Math.min(filtered.length, (safePage + 1) * PAGE_SIZE)}
              </strong>{' '}
              of <strong className="text-white">{filtered.length.toLocaleString()}</strong> matching kits
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0B0810] text-white disabled:opacity-35 cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 font-mono text-[11px] tabular-nums text-white">
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-[#0B0810] text-white disabled:opacity-35 cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Kit Grid */}
          {visible.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-8 text-center text-xs text-[#A69BB3]">
              No kits match that filter yet. Try clearing your search or switch to{' '}
              <button
                type="button"
                onClick={() => setTab('create')}
                className="text-[#FFB156] underline cursor-pointer"
              >
                Create Your Own Kit
              </button>
              .
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {visible.map((t) => {
                const active = isSelected(t);
                const canDelete = Boolean(
                  onDeleteTheme && !t.isPreset && currentUid && t.ownerId === currentUid
                );
                return (
                  <div
                    key={t.id}
                    className={`group relative overflow-hidden rounded-xl border transition-all ${
                      active
                        ? 'border-white ring-2 ring-[#FF2E7E]/70 bg-[#1C1626]'
                        : 'border-white/10 bg-[#0B0810] hover:border-white/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void onApplyTheme(t)}
                      className="block w-full text-left cursor-pointer"
                    >
                      <div
                        className="relative flex h-24 items-center justify-center p-2"
                        style={kitBackgroundStyle(
                          t.startColor,
                          t.midColor,
                          t.endColor,
                          t.angle,
                          t.pattern || 'solid'
                        )}
                      >
                        <JerseyPreview
                          startColor={t.startColor}
                          midColor={t.midColor}
                          endColor={t.endColor}
                          angle={t.angle}
                          pattern={t.pattern || 'solid'}
                          code={jerseyCode}
                          number={jerseyNumber}
                          compact
                        />
                        {active && (
                          <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#0B0810]">
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <div className="p-2.5">
                        <p className="truncate text-xs font-semibold text-white">
                          {t.name}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] text-[#A69BB3]">
                          {t.category || 'Custom'} ·{' '}
                          <span className="capitalize">{t.pattern || 'solid'}</span>
                        </p>
                      </div>
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void onDeleteTheme?.(t.id)}
                        aria-label={`Delete ${t.name}`}
                        className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-black/60 text-rose-300 hover:bg-rose-600 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Create Your Own Kit Tab */
        <form onSubmit={handleCreateSubmit} className="space-y-5">
          {/* Live Banner + Cricket Jersey Preview */}
          <div
            className="flex flex-col sm:flex-row items-center justify-between gap-5 rounded-xl p-5 sm:p-6 text-white shadow-lg"
            style={kitBackgroundStyle(startColor, midColor, endColor, angle, pattern)}
          >
            <div className="space-y-1.5 text-center sm:text-left bg-black/30 rounded-xl p-4 backdrop-blur-[2px]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
                Live Kit Preview · {angle}° · {KIT_PATTERNS.find((p) => p.id === pattern)?.label}
              </p>
              <p className="font-display text-2xl font-bold">
                {themeName.trim() || 'Your Custom Cricket Kit'}
              </p>
              <p className="font-mono text-xs text-white/90">
                {startColor.toUpperCase()} → {midColor.toUpperCase()} → {endColor.toUpperCase()}
              </p>
            </div>

            <JerseyPreview
              startColor={startColor}
              midColor={midColor}
              endColor={endColor}
              angle={angle}
              pattern={pattern}
              code={jerseyCode}
              number={jerseyNumber}
              regionBadge={regionBadge}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <label className="block lg:col-span-2">
              <span className="text-xs font-medium text-[#A69BB3]">Kit / Theme Name</span>
              <input
                type="text"
                required
                maxLength={40}
                value={themeName}
                onChange={(e) => setThemeName(e.target.value)}
                placeholder="e.g. Meerut Night Strikers"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
              />
            </label>

            {[
              { label: 'Primary Color', val: startColor, set: setStartColor },
              { label: 'Mid Color', val: midColor, set: setMidColor },
              { label: 'Accent Color', val: endColor, set: setEndColor },
            ].map((c) => (
              <label key={c.label} className="block">
                <span className="text-xs font-medium text-[#A69BB3]">{c.label}</span>
                <div className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-white/10 bg-[#0B0810] px-2.5">
                  <input
                    type="color"
                    value={c.val}
                    onChange={(e) => c.set(e.target.value)}
                    className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <span className="font-mono text-xs text-white uppercase">{c.val}</span>
                </div>
              </label>
            ))}
          </div>

          {/* 12 Pattern Picker */}
          <div>
            <span className="text-xs font-medium text-[#A69BB3]">
              Choose Kit Pattern (12 Pro Designs)
            </span>
            <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
              {KIT_PATTERNS.map((p) => {
                const active = pattern === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPattern(p.id)}
                    className={`overflow-hidden rounded-lg border text-left cursor-pointer transition-all ${
                      active
                        ? 'border-white ring-1 ring-[#FF2E7E]'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div
                      className="h-10 w-full"
                      style={kitBackgroundStyle(startColor, midColor, endColor, angle, p.id)}
                    />
                    <div className="bg-[#0B0810] px-2 py-1 text-[10px] font-semibold text-white truncate">
                      {p.short}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Angle + Randomize + Save */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2.5 text-xs text-[#A69BB3]">
                <span>Angle</span>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={angle}
                  onChange={(e) => setAngle(parseInt(e.target.value, 10))}
                  className="w-28 accent-[#FF2E7E]"
                />
                <span className="font-mono tabular-nums text-white">{angle}°</span>
              </label>
              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-medium text-white hover:border-[#FF6B35] cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Randomize
              </button>
              {onCreateTheme && (
                <label className="inline-flex items-center gap-2 text-xs text-[#D8CFE2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="h-4 w-4 accent-[#FF2E7E]"
                  />
                  Share publicly
                </label>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void onApplyTheme({
                    id: `quick_${Date.now()}`,
                    name: themeName.trim() || 'Custom Kit',
                    startColor,
                    midColor,
                    endColor,
                    angle,
                    pattern,
                  })
                }
                className="h-10 rounded-lg border border-white/15 bg-[#1C1626] px-4 text-xs font-semibold text-white hover:border-white/40 cursor-pointer"
              >
                {applyLabel} Now
              </button>
              {onCreateTheme && (
                <button
                  type="submit"
                  disabled={!themeName.trim() || saving}
                  className="h-10 rounded-lg px-5 text-xs font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
                >
                  {saving ? 'Saving Kit...' : 'Save & Apply Kit'}
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
