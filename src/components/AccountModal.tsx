import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Hash,
  Heart,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Palette,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type {
  BattingStyle,
  BowlingStyle,
  FollowDoc,
  IdStyle,
  KitPatternId,
  PlayerProfile,
  PlayerRole,
  ProfileLikeDoc,
  ThemeSpec,
  UmpireLevel,
} from '../types';
import {
  ADJECTIVE_SUGGESTIONS,
  buildCricketId,
  getInitials,
  gradientCss,
  PRESET_THEMES,
} from '../utils/id';
import { KIT_THEME_CATALOG, kitBackgroundStyle } from '../utils/kitThemes';
import { compressImageFile, isSafeDisplayImage } from '../utils/media';
import {
  buildStateNumberKey,
  canEmailClaimReservedNumber,
  COUNTRIES,
  formatStateNumberBadge,
  getCountryByCode,
  getStateByCode,
} from '../utils/regions';
import KitThemeStudio from './KitThemeStudio';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSignedIn: boolean;
  isGuest: boolean;
  authEmail: string | null;
  profile: PlayerProfile | null;
  staffTag: string;
  levelNumber: number;
  levelTitle: string;
  followers: FollowDoc[];
  following: FollowDoc[];
  profileLikesReceived: ProfileLikeDoc[];
  blogLikesCount: number;
  allThemes: ThemeSpec[];
  onContinueAsGuest: () => void;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (data: {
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
  }) => Promise<boolean | void>;
  onCreateTheme?: (data: {
    name: string;
    startColor: string;
    midColor: string;
    endColor: string;
    angle: number;
    pattern: KitPatternId;
    isPublic: boolean;
  }) => Promise<void>;
  onCopy: (text: string, label?: string) => void;
  onOpenAdminConsole?: () => void;
}

type ModalSection = 'identity' | 'kit' | 'social';

const ROLES: PlayerRole[] = [
  'Batsman',
  'Fast Bowler',
  'Spin Wizard',
  'All-Rounder',
  'Wicket-Keeper',
  'Umpire',
];

const BATTING_STYLES: BattingStyle[] = ['', 'Right-Hand Bat', 'Left-Hand Bat'];

const BOWLING_STYLES: BowlingStyle[] = [
  '',
  'Right-Arm Fast',
  'Right-Arm Medium',
  'Right-Arm Off Spin',
  'Right-Arm Leg Spin',
  'Left-Arm Fast',
  'Left-Arm Spin',
  'Wicket-Keeper / None',
];

const UMPIRE_LEVELS: Exclude<UmpireLevel, ''>[] = [
  'Club',
  'Turf Certified',
  'League',
];

export default function AccountModal({
  isOpen,
  onClose,
  isSignedIn,
  isGuest,
  authEmail,
  profile,
  staffTag,
  levelNumber,
  levelTitle,
  followers,
  following,
  profileLikesReceived,
  blogLikesCount,
  allThemes,
  onContinueAsGuest,
  onSignInGoogle,
  onSignOut,
  onSaveProfile,
  onCreateTheme,
  onCopy,
  onOpenAdminConsole,
}: AccountModalProps) {
  const defaultTheme = PRESET_THEMES[0];
  const [section, setSection] = useState<ModalSection>('identity');
  const [showKitStudio, setShowKitStudio] = useState(false);

  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [adjective, setAdjective] = useState(profile?.adjective ?? 'Shady');
  const [idStyle, setIdStyle] = useState<IdStyle>(profile?.idStyle ?? 'compact');
  const [role, setRole] = useState<PlayerRole>(profile?.role ?? 'All-Rounder');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>(
    profile?.battingStyle ?? ''
  );
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>(
    profile?.bowlingStyle ?? ''
  );
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl ?? '');
  const [avatarError, setAvatarError] = useState('');
  const [city, setCity] = useState(profile?.city ?? '');
  const [countryCode, setCountryCode] = useState(profile?.countryCode ?? 'IN');
  const [stateCode, setStateCode] = useState(profile?.stateCode ?? 'UP');
  const [jerseyInput, setJerseyInput] = useState(
    profile?.jerseyNumber ? String(profile.jerseyNumber) : ''
  );
  const [numStatus, setNumStatus] = useState<{
    state: 'idle' | 'checking' | 'available' | 'yours' | 'taken';
    message: string;
  }>({ state: 'idle', message: '' });
  const [findingFreeNum, setFindingFreeNum] = useState(false);

  const [bio, setBio] = useState(profile?.bio ?? '');
  const [themeStart, setThemeStart] = useState(
    profile?.themeStart ?? defaultTheme.startColor
  );
  const [themeMid, setThemeMid] = useState(
    profile?.themeMid ?? defaultTheme.midColor
  );
  const [themeEnd, setThemeEnd] = useState(
    profile?.themeEnd ?? defaultTheme.endColor
  );
  const [themeAngle, setThemeAngle] = useState(
    profile?.themeAngle ?? defaultTheme.angle
  );
  const [themePattern, setThemePattern] = useState<KitPatternId>(
    profile?.themePattern ?? 'solid'
  );
  const [isDiscoverable, setIsDiscoverable] = useState(
    profile?.isDiscoverable ?? true
  );
  const [isUmpire, setIsUmpire] = useState(Boolean(profile?.isUmpire));
  const [umpireLevel, setUmpireLevel] = useState<UmpireLevel>(
    profile?.umpireLevel || 'Club'
  );
  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [copied, setCopied] = useState(false);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSection('identity');
    setShowKitStudio(false);
    setFirstName(profile?.firstName ?? '');
    setLastName(profile?.lastName ?? '');
    setAdjective(profile?.adjective ?? '');
    setIdStyle(profile?.idStyle ?? 'compact');
    setRole(profile?.role ?? 'All-Rounder');
    setBattingStyle(profile?.battingStyle ?? '');
    setBowlingStyle(profile?.bowlingStyle ?? '');
    setAvatarUrl(profile?.avatarUrl ?? '');
    setAvatarError('');
    setCity(profile?.city ?? '');
    setCountryCode(profile?.countryCode ?? 'IN');
    setStateCode(profile?.stateCode ?? 'UP');
    setJerseyInput(profile?.jerseyNumber ? String(profile.jerseyNumber) : '');
    setBio(profile?.bio ?? '');
    setThemeStart(profile?.themeStart ?? defaultTheme.startColor);
    setThemeMid(profile?.themeMid ?? defaultTheme.midColor);
    setThemeEnd(profile?.themeEnd ?? defaultTheme.endColor);
    setThemeAngle(profile?.themeAngle ?? defaultTheme.angle);
    setThemePattern(profile?.themePattern ?? 'solid');
    setIsDiscoverable(profile?.isDiscoverable ?? true);
    setIsUmpire(Boolean(profile?.isUmpire));
    setUmpireLevel(profile?.umpireLevel || 'Club');
  }, [isOpen, profile, defaultTheme]);

  const parsedJersey = parseInt(jerseyInput, 10);
  const hasValidJersey =
    jerseyInput.trim() !== '' &&
    Number.isFinite(parsedJersey) &&
    parsedJersey >= 1 &&
    parsedJersey <= 999;

  useEffect(() => {
    if (!isOpen || !isSignedIn) return;
    if (!hasValidJersey) {
      setNumStatus({
        state: 'idle',
        message: 'Pick 1–999. Every state has its own unique numbers!',
      });
      return;
    }

    const key = buildStateNumberKey(countryCode, stateCode, parsedJersey);
    const badge = formatStateNumberBadge(countryCode, stateCode, parsedJersey);

    if (profile?.stateNumberKey === key) {
      setNumStatus({ state: 'yours', message: `${badge} is your active state number` });
      return;
    }

    const reserved = canEmailClaimReservedNumber(key, authEmail);
    if (reserved.reserved && !reserved.allowed && reserved.info) {
      setNumStatus({
        state: 'taken',
        message: `${badge} is reserved for ${reserved.info.ownerLabel} · ${reserved.info.city}`,
      });
      return;
    }

    let cancelled = false;
    setNumStatus({ state: 'checking', message: `Checking ${badge}...` });
    const timer = window.setTimeout(async () => {
      try {
        const snap = await getDoc(doc(db, 'stateNumbers', key));
        if (cancelled) return;
        if (!snap.exists()) {
          setNumStatus({
            state: 'available',
            message: `${badge} is available!`,
          });
        } else {
          const data = snap.data() as {
            uid?: string;
            playerName?: string;
            city?: string;
          };
          if (profile && data.uid === profile.uid) {
            setNumStatus({
              state: 'yours',
              message: `${badge} is already locked to you`,
            });
          } else {
            setNumStatus({
              state: 'taken',
              message: `${badge} is taken by ${data.playerName || 'another player'}${
                data.city ? ` (${data.city})` : ''
              }. Try another number or state.`,
            });
          }
        }
      } catch {
        if (!cancelled) {
          setNumStatus({
            state: 'available',
            message: `${badge} will be verified when saving`,
          });
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    isOpen,
    isSignedIn,
    hasValidJersey,
    parsedJersey,
    countryCode,
    stateCode,
    profile,
    authEmail,
  ]);

  const completeness = useMemo(() => {
    const checks = [
      Boolean(firstName.trim() && lastName.trim() && adjective.trim()),
      Boolean(city.trim()),
      Boolean(hasValidJersey),
      Boolean(bio.trim()),
      Boolean(avatarUrl && isSafeDisplayImage(avatarUrl)),
      Boolean(battingStyle || bowlingStyle),
      Boolean(themePattern !== 'solid' || themeStart !== defaultTheme.startColor),
    ];
    const score = checks.filter(Boolean).length;
    return Math.round((score / checks.length) * 100);
  }, [
    firstName,
    lastName,
    adjective,
    city,
    hasValidJersey,
    bio,
    avatarUrl,
    battingStyle,
    bowlingStyle,
    themePattern,
    themeStart,
    defaultTheme.startColor,
  ]);

  if (!isOpen) return null;

  const selectedCountry = getCountryByCode(countryCode);
  const selectedState = getStateByCode(countryCode, stateCode);
  const previewBadge = hasValidJersey
    ? formatStateNumberBadge(selectedCountry.code, selectedState.code, parsedJersey)
    : '';
  const previewId = buildCricketId(firstName, lastName, adjective, idStyle);
  const canSubmit =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    adjective.trim().length > 0 &&
    numStatus.state !== 'taken' &&
    numStatus.state !== 'checking';

  const handleShuffle = () => {
    const pool = ADJECTIVE_SUGGESTIONS.filter(
      (w) => w.toLowerCase() !== adjective.trim().toLowerCase()
    );
    setAdjective(pool[Math.floor(Math.random() * pool.length)] ?? 'Blazing');
  };

  const handleFindFreeNumber = async () => {
    if (findingFreeNum) return;
    setFindingFreeNum(true);
    try {
      const start = Math.floor(1 + Math.random() * 85);
      for (let offset = 0; offset < 25; offset += 1) {
        const candidate = ((start + offset) % 99) + 1;
        const key = buildStateNumberKey(
          selectedCountry.code,
          selectedState.code,
          candidate
        );
        const reserved = canEmailClaimReservedNumber(key, authEmail);
        if (reserved.reserved && !reserved.allowed) continue;
        try {
          const snap = await getDoc(doc(db, 'stateNumbers', key));
          if (!snap.exists()) {
            setJerseyInput(String(candidate));
            return;
          }
        } catch {
          setJerseyInput(String(candidate));
          return;
        }
      }
      setJerseyInput(String(Math.floor(100 + Math.random() * 899)));
    } finally {
      setFindingFreeNum(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError('');
    if (!file.type.startsWith('image/')) {
      setAvatarError('Pick a JPEG, PNG, or WebP photo.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, {
        maxSide: 320,
        maxChars: 130000,
        squareCrop: true,
      });
      setAvatarUrl(compressed);
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Could not process avatar');
    }
  };

  const handleCopyPreview = () => {
    onCopy(previewId, 'Cricket ID copied');
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || saving) return;
    setSaving(true);
    try {
      const ok = await onSaveProfile({
        firstName: firstName.trim().slice(0, 40),
        lastName: lastName.trim().slice(0, 40),
        adjective: adjective.trim().slice(0, 32),
        idStyle,
        role,
        battingStyle,
        bowlingStyle,
        avatarUrl,
        city: city.trim().slice(0, 60) || 'Meerut',
        countryCode: selectedCountry.code,
        countryName: selectedCountry.name,
        stateCode: selectedState.code,
        stateName: selectedState.name,
        jerseyNumber: hasValidJersey ? parsedJersey : undefined,
        bio: bio.trim().slice(0, 140),
        themeStart,
        themeMid,
        themeEnd,
        themeAngle,
        themePattern,
        isDiscoverable,
        isUmpire,
        umpireLevel: isUmpire ? umpireLevel || 'Club' : '',
      });
      if (ok !== false) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#14101C] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="account-modal-title" className="text-2xl font-bold text-white">
              {!isSignedIn
                ? 'Sign In to CrickMad-ness'
                : profile
                ? 'Player Profile & Identity Studio'
                : 'Claim Your Cricket ID'}
            </h2>
            <p className="mt-1 text-sm text-[#A69BB3]">
              {!isSignedIn
                ? 'Sign in with Google to save your @Cricket.Lover@App ID, join teams, and host live matches.'
                : 'Fast tabbed setup — customize your avatar, state jersey number, kit patterns, and playing style.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#A69BB3] hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isSignedIn ? (
          <div className="mt-8 space-y-5">
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-6 text-center">
              <p className="text-sm text-[#D8CFE2]">
                After signing in, enter your <strong className="text-white">First Name</strong>,{' '}
                <strong className="text-white">Surname</strong>, and an{' '}
                <strong className="text-white">Adjective</strong> to create your handle ending in{' '}
                <span className="font-mono text-[#FFB156]">@Cricket.Lover@App</span>.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
                  className="inline-flex h-11 items-center gap-2 rounded-lg px-6 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  {signingIn ? 'Opening Google Sign-In...' : 'Sign Up / Sign In with Google'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onContinueAsGuest();
                    onClose();
                  }}
                  className="inline-flex h-11 items-center rounded-lg border border-white/15 bg-[#1C1626] px-5 text-sm font-medium text-[#D8CFE2] hover:text-white cursor-pointer"
                >
                  {isGuest ? 'Keep Browsing as Guest' : 'Continue as Guest'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4 text-xs text-[#A69BB3]">
              <div className="flex flex-wrap items-center gap-2">
                <span>Signed in as {authEmail ?? 'Google Account'} (private)</span>
                {staffTag && onOpenAdminConsole && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminConsole();
                    }}
                    className="inline-flex items-center gap-1 rounded bg-[#FF2E7E]/25 px-2.5 py-1 text-[10px] font-semibold text-[#FF85C2] hover:bg-[#FF2E7E]/40 cursor-pointer"
                  >
                    <Lock className="h-3 w-3" />
                    {staffTag}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 text-rose-300 hover:text-rose-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>

            {/* Live Card Preview + Completeness Meter */}
            <div
              className="mt-5 rounded-xl p-5 text-white"
              style={kitBackgroundStyle(
                themeStart,
                themeMid,
                themeEnd,
                themeAngle,
                themePattern
              )}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {avatarUrl && isSafeDisplayImage(avatarUrl) ? (
                    <img
                      src={avatarUrl}
                      alt="Profile avatar"
                      className="h-14 w-14 shrink-0 rounded-xl object-cover ring-2 ring-white/40"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-black/35 font-display text-lg font-bold">
                      {hasValidJersey
                        ? `#${String(parsedJersey).padStart(2, '0')}`
                        : getInitials(`${firstName} ${lastName}`)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-display text-lg font-bold">
                        {firstName || 'Your'} {lastName || 'Name'}
                      </p>
                      {previewBadge && (
                        <span className="rounded bg-black/40 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide text-[#FFF3B0]">
                          {previewBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-white/90">
                      {role} · {city || 'City'}, {selectedState.code} ({selectedCountry.name})
                      {isUmpire ? ` · Umpire (${umpireLevel || 'Club'})` : ''}
                    </p>
                    {(battingStyle || bowlingStyle) && (
                      <p className="mt-0.5 text-[11px] text-white/80">
                        {[battingStyle, bowlingStyle].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPreview}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-black/30 px-3 text-xs font-medium text-white hover:bg-black/45 cursor-pointer transition-colors"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy ID'}
                </button>
              </div>
              <p className="mt-3.5 break-all font-mono text-xs sm:text-sm font-medium text-white bg-black/25 rounded-lg px-3 py-2">
                {previewId}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[11px] font-medium text-white/95">
                <div className="flex flex-wrap items-center gap-3">
                  {profile && (
                    <>
                      <span>Lv {levelNumber} · {levelTitle}</span>
                      <span>{followers.length} Followers</span>
                      <span>{following.length} Following</span>
                      <span>{profileLikesReceived.length + blogLikesCount} Likes</span>
                    </>
                  )}
                </div>
                <span className="rounded bg-black/35 px-2 py-0.5 font-mono">
                  Profile {completeness}% Ready
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/30">
                <div
                  className="h-full bg-white transition-all duration-300"
                  style={{ width: `${completeness}%` }}
                />
              </div>
            </div>

            {/* Clean Sub-Tabs for Profile Optimization */}
            <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#0B0810] p-1">
              <button
                type="button"
                onClick={() => setSection('identity')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold cursor-pointer ${
                  section === 'identity'
                    ? 'bg-[#1C1626] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                <User className="h-3.5 w-3.5 text-[#FF5E9C]" />
                Identity &amp; Style
              </button>
              <button
                type="button"
                onClick={() => setSection('kit')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold cursor-pointer ${
                  section === 'kit'
                    ? 'bg-[#1C1626] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                <Palette className="h-3.5 w-3.5 text-[#FFB156]" />
                State # &amp; Kit
              </button>
              <button
                type="button"
                onClick={() => setSection('social')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold cursor-pointer ${
                  section === 'social'
                    ? 'bg-[#1C1626] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Umpire &amp; Social
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {section === 'identity' && (
                <div className="space-y-4">
                  {/* Profile Avatar Upload */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0810] p-3.5">
                    <div className="flex items-center gap-3">
                      {avatarUrl && isSafeDisplayImage(avatarUrl) ? (
                        <img
                          src={avatarUrl}
                          alt="Avatar preview"
                          className="h-12 w-12 rounded-xl object-cover border border-white/20"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1C1626] text-white font-display font-bold">
                          {getInitials(`${firstName} ${lastName}`)}
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-semibold text-white">
                          Profile Photo / Avatar
                        </p>
                        <p className="text-[11px] text-[#A69BB3]">
                          Auto-cropped square &amp; compressed for blogs, chat, and cards.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={avatarFileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void handleAvatarUpload(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => avatarFileRef.current?.click()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-semibold text-white hover:border-[#FF2E7E] cursor-pointer"
                      >
                        <Camera className="h-3.5 w-3.5 text-[#FF5E9C]" />
                        {avatarUrl ? 'Change Photo' : 'Upload Photo'}
                      </button>
                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setAvatarUrl('');
                            if (avatarFileRef.current) avatarFileRef.current.value = '';
                          }}
                          aria-label="Remove avatar"
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#A69BB3] hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {avatarError && (
                      <p className="w-full text-xs text-rose-300">{avatarError}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-medium text-[#A69BB3]">First Name</span>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="e.g. Aarav"
                        className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-[#A69BB3]">Surname</span>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="e.g. Sharma"
                        className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-medium text-[#A69BB3]">Adjective</span>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          type="text"
                          required
                          maxLength={32}
                          value={adjective}
                          onChange={(e) => setAdjective(e.target.value)}
                          placeholder="e.g. Shady, Blazing, Clutch"
                          className="h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleShuffle}
                          title="Shuffle adjective"
                          aria-label="Shuffle adjective"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#1C1626] text-white hover:border-[#FF6B35] cursor-pointer"
                        >
                          <Shuffle className="h-4 w-4" />
                        </button>
                      </div>
                    </label>

                    <div>
                      <span className="text-xs font-medium text-[#A69BB3]">ID Format</span>
                      <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#0B0810] p-1 border border-white/10 h-11">
                        <button
                          type="button"
                          onClick={() => setIdStyle('compact')}
                          className={`rounded-md text-xs font-medium cursor-pointer transition-colors ${
                            idStyle === 'compact'
                              ? 'bg-[#1C1626] text-white'
                              : 'text-[#A69BB3] hover:text-white'
                          }`}
                        >
                          Compact
                        </button>
                        <button
                          type="button"
                          onClick={() => setIdStyle('dotted')}
                          className={`rounded-md text-xs font-medium cursor-pointer transition-colors ${
                            idStyle === 'dotted'
                              ? 'bg-[#1C1626] text-white'
                              : 'text-[#A69BB3] hover:text-white'
                          }`}
                        >
                          Dotted
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-medium text-[#A69BB3]">Playing Role</span>
                      <select
                        value={role}
                        onChange={(e) => {
                          const next = e.target.value as PlayerRole;
                          setRole(next);
                          if (next === 'Umpire') setIsUmpire(true);
                        }}
                        className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-[#A69BB3]">Home City / Turf</span>
                      <input
                        type="text"
                        maxLength={60}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Meerut, Ghaziabad, Mumbai"
                        className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-medium text-[#A69BB3]">
                        Batting Style
                      </span>
                      <select
                        value={battingStyle}
                        onChange={(e) => setBattingStyle(e.target.value as BattingStyle)}
                        className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                      >
                        <option value="">Not set</option>
                        {BATTING_STYLES.filter(Boolean).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs font-medium text-[#A69BB3]">
                        Bowling Style
                      </span>
                      <select
                        value={bowlingStyle}
                        onChange={(e) => setBowlingStyle(e.target.value as BowlingStyle)}
                        className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                      >
                        <option value="">Not set</option>
                        {BOWLING_STYLES.filter(Boolean).map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-medium text-[#A69BB3]">
                      Short Bio ({bio.length}/140)
                    </span>
                    <input
                      type="text"
                      maxLength={140}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Your signature shot or turf specialty"
                      className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                    />
                  </label>
                </div>
              )}

              {section === 'kit' && (
                <div className="space-y-4">
                  {/* State-Unique Jersey Number System */}
                  <div className="rounded-xl border border-[#FF2E7E]/25 bg-[#0B0810] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#FF4DC4]" />
                        <span className="text-xs font-semibold text-white">
                          Unique State Player Number
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={findingFreeNum}
                        onClick={() => void handleFindFreeNumber()}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-[#FFB156]/40 bg-[#FFB156]/15 px-2.5 text-[11px] font-semibold text-[#FFB156] hover:bg-[#FFB156]/25 disabled:opacity-40 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        {findingFreeNum ? 'Searching...' : 'Find Free Number'}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#A69BB3]">
                      Every state has its own unique numbers (e.g. India → Uttar Pradesh →{' '}
                      <span className="font-mono text-white">IN-UP #18</span> Madhav / Meerut,{' '}
                      <span className="font-mono text-white">IN-UP #05</span> Divyansh / Ghaziabad).
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="block">
                        <span className="text-[11px] text-[#A69BB3]">Country</span>
                        <select
                          value={selectedCountry.code}
                          onChange={(e) => {
                            const nextCountry = getCountryByCode(e.target.value);
                            setCountryCode(nextCountry.code);
                            setStateCode(nextCountry.states[0]?.code ?? 'INT');
                          }}
                          className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#14101C] px-2.5 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                        >
                          {COUNTRIES.map((c) => (
                            <option key={c.code} value={c.code}>
                              {c.name} ({c.code})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-[#A69BB3]">State / Region</span>
                        <select
                          value={selectedState.code}
                          onChange={(e) => setStateCode(e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#14101C] px-2.5 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                        >
                          {selectedCountry.states.map((s) => (
                            <option key={s.code} value={s.code}>
                              {s.name} ({s.code})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-[#A69BB3]">Your Number (1–999)</span>
                        <div className="relative mt-1">
                          <Hash className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#FFB156]" />
                          <input
                            type="number"
                            min={1}
                            max={999}
                            value={jerseyInput}
                            onChange={(e) => setJerseyInput(e.target.value.slice(0, 3))}
                            placeholder="e.g. 45"
                            className="h-10 w-full rounded-lg border border-white/10 bg-[#14101C] pl-8 pr-2.5 font-mono text-xs text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                          />
                        </div>
                      </label>
                    </div>
                    {numStatus.message && (
                      <p
                        className={`text-[11px] font-medium ${
                          numStatus.state === 'available'
                            ? 'text-emerald-400'
                            : numStatus.state === 'yours'
                            ? 'text-[#FFB156]'
                            : numStatus.state === 'taken'
                            ? 'text-rose-400'
                            : 'text-[#A69BB3]'
                        }`}
                      >
                        {numStatus.state === 'available' && '✓ '}
                        {numStatus.state === 'yours' && '★ '}
                        {numStatus.state === 'taken' && '✗ '}
                        {numStatus.message}
                      </p>
                    )}
                  </div>

                  {/* Kit & Card Themes */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#A69BB3]">
                        Kit &amp; Card Theme ({(KIT_THEME_CATALOG.length + allThemes.length - PRESET_THEMES.length).toLocaleString()}+ designs)
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowKitStudio((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#FF2E7E]/40 bg-[#FF2E7E]/15 px-2.5 py-1 text-[11px] font-semibold text-[#FF85C2] hover:bg-[#FF2E7E]/25 cursor-pointer"
                      >
                        <Palette className="h-3.5 w-3.5" />
                        {showKitStudio ? 'Hide Studio' : 'Browse 1,080+ Kits & Create Own'}
                      </button>
                    </div>

                    {showKitStudio ? (
                      <div className="mt-3">
                        <KitThemeStudio
                          customThemes={allThemes.filter((t) => !t.isPreset)}
                          currentUid={profile?.uid ?? null}
                          selectedTheme={{
                            startColor: themeStart,
                            midColor: themeMid,
                            endColor: themeEnd,
                            angle: themeAngle,
                            pattern: themePattern,
                          }}
                          jerseyCode={getInitials(`${firstName} ${lastName}`)}
                          jerseyNumber={hasValidJersey ? parsedJersey : 18}
                          regionBadge={`${selectedCountry.code}-${selectedState.code}`}
                          applyLabel="Use on Card"
                          onApplyTheme={(t) => {
                            setThemeStart(t.startColor);
                            setThemeMid(t.midColor);
                            setThemeEnd(t.endColor);
                            setThemeAngle(t.angle);
                            setThemePattern(t.pattern ?? 'solid');
                          }}
                          onCreateTheme={onCreateTheme}
                          onClose={() => setShowKitStudio(false)}
                        />
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {allThemes.slice(0, 12).map((t) => {
                          const selected =
                            t.startColor.toLowerCase() === themeStart.toLowerCase() &&
                            t.midColor.toLowerCase() === themeMid.toLowerCase() &&
                            t.endColor.toLowerCase() === themeEnd.toLowerCase() &&
                            (t.pattern ?? 'solid') === themePattern;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setThemeStart(t.startColor);
                                setThemeMid(t.midColor);
                                setThemeEnd(t.endColor);
                                setThemeAngle(t.angle);
                                setThemePattern(t.pattern ?? 'solid');
                              }}
                              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer transition-all ${
                                selected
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
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {section === 'social' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-white/10 bg-[#0B0810] p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <ShieldCheck className="h-5 w-5 shrink-0 text-[#FFB156] mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-white">
                            Match Umpire Section
                          </p>
                          <p className="mt-0.5 text-xs text-[#A69BB3]">
                            Enable this to accept open matches as official umpire and broadcast live decisions.
                          </p>
                        </div>
                      </div>
                      <label className="inline-flex items-center gap-2 shrink-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isUmpire}
                          onChange={(e) => setIsUmpire(e.target.checked)}
                          className="h-4 w-4 rounded accent-[#FF2E7E]"
                        />
                        <span className="text-xs font-semibold text-white">
                          {isUmpire ? 'Active' : 'Off'}
                        </span>
                      </label>
                    </div>

                    {isUmpire && (
                      <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-[#A69BB3]">Umpire Tier</span>
                        <div className="flex flex-wrap gap-1.5">
                          {UMPIRE_LEVELS.map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setUmpireLevel(lvl)}
                              className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                                (umpireLevel || 'Club') === lvl
                                  ? 'border-[#FFB156] bg-[#1C1626] text-white'
                                  : 'border-white/10 bg-[#14101C] text-[#A69BB3] hover:text-white'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <label className="inline-flex items-center gap-2.5 text-xs text-[#D8CFE2] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDiscoverable}
                      onChange={(e) => setIsDiscoverable(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#FF2E7E]"
                    />
                    Allow other players to discover my Cricket ID, chat, and send friend requests
                  </label>

                  {profile && (
                    <div className="space-y-4 pt-2 border-t border-white/[0.08]">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-3.5">
                          <p className="text-[11px] text-[#A69BB3]">Followers</p>
                          <p className="mt-1 font-mono text-2xl font-bold text-white">
                            {followers.length}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-3.5">
                          <p className="text-[11px] text-[#A69BB3]">Following</p>
                          <p className="mt-1 font-mono text-2xl font-bold text-white">
                            {following.length}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-3.5">
                          <p className="text-[11px] text-[#A69BB3]">Profile Likes</p>
                          <p className="mt-1 font-mono text-2xl font-bold text-[#FF4DC4]">
                            {profileLikesReceived.length}
                          </p>
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-3.5">
                          <p className="text-[11px] text-[#A69BB3]">Blog Likes</p>
                          <p className="mt-1 font-mono text-2xl font-bold text-[#FFB156]">
                            {blogLikesCount}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2.5">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                            <Users className="h-3.5 w-3.5 text-[#FFB156]" />
                            Followers ({followers.length})
                          </p>
                          {followers.length === 0 ? (
                            <p className="text-xs text-[#A69BB3]">No followers yet.</p>
                          ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                              {followers.map((f) => (
                                <div key={f.id} className="text-xs">
                                  <p className="font-semibold text-white truncate">
                                    {f.followerName}
                                  </p>
                                  <p className="font-mono text-[10px] text-[#A69BB3] truncate">
                                    {f.followerCricketId}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-4 space-y-2.5">
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
                            <Heart className="h-3.5 w-3.5 text-[#FF4DC4]" />
                            Profile Likes ({profileLikesReceived.length})
                          </p>
                          {profileLikesReceived.length === 0 ? (
                            <p className="text-xs text-[#A69BB3]">No profile likes yet.</p>
                          ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                              {profileLikesReceived.map((l) => (
                                <div key={l.id} className="text-xs">
                                  <p className="font-semibold text-white truncate">
                                    {l.likerName}
                                  </p>
                                  <p className="font-mono text-[10px] text-[#A69BB3] truncate">
                                    {l.likerCricketId}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 rounded-lg border border-white/10 px-4 text-sm font-medium text-[#A69BB3] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit || saving}
                  className="h-10 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {saving ? 'Saving...' : profile ? 'Save Changes' : 'Claim Cricket ID'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
