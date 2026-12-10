import type { AppTab, PlayerProfile } from '../types';
import PWAInstallButton from './PWAInstallButton';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isSignedIn: boolean;
  isGuest: boolean;
  staffTag: string;
  profile: PlayerProfile | null;
  pendingRequests: number;
  onOpenAccountModal: () => void;
  onAppInstalled?: () => void;
  logoSlotRef?: (el: HTMLElement | null) => void;
  logoDetached?: boolean;
  onLogoPointerDown?: (e: React.PointerEvent<HTMLImageElement>) => void;
}

const BASE_NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'teams', label: 'Teams' },
  { id: 'matches', label: 'Matches' },
  { id: 'blogs', label: 'Blogs' },
  { id: 'levels', label: 'Levels' },
  { id: 'friends', label: 'Friends' },
  { id: 'chat', label: 'Chat' },
  { id: 'about', label: 'About' },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  isSignedIn,
  isGuest,
  staffTag,
  profile,
  pendingRequests,
  onOpenAccountModal,
  onAppInstalled,
  logoSlotRef,
  logoDetached = false,
  onLogoPointerDown,
}: NavbarProps) {
  const navItems = BASE_NAV_ITEMS;

  const buttonLabel = profile
    ? `${profile.adjective} ${profile.firstName}`
    : isSignedIn
    ? 'Finish ID'
    : isGuest
    ? 'Guest · Sign Up'
    : 'Sign In';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0810]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6 lg:px-8">
          <div className="group flex items-center gap-2.5 shrink-0">
            <span
              ref={logoSlotRef}
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <img
                src="/assets/aistudio/image_0ba71723.png"
                alt="CrickMad-ness spinning emblem — drag and throw!"
                title="Drag & throw the ball!"
                draggable={false}
                onPointerDown={onLogoPointerDown}
                className={`h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-[#FF2E7E]/45 shadow-[0_0_14px_rgba(255,46,126,0.4)] animate-logo-spin touch-none select-none cursor-grab active:cursor-grabbing transition-opacity duration-150 ${
                  logoDetached ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              />
            </span>
            <button
              type="button"
              onClick={() => onSelectTab('home')}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF2E7E]"
            >
              Crick<span className="vice-gradient-text">Mad-ness</span>
            </button>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-5 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF2E7E] ${
                    isActive
                      ? 'text-white'
                      : 'text-[#A69BB3] hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.id === 'friends' && pendingRequests > 0 && (
                    <span className="ml-1 font-mono text-xs tabular-nums text-[#FF7A59]">
                      ({pendingRequests})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[21px] h-[2px] vice-gradient"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact onInstalled={onAppInstalled} />
            <button
              type="button"
              onClick={onOpenAccountModal}
              className={`h-9 sm:h-10 rounded-lg px-3 sm:px-4 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF2E7E] ${
                profile
                  ? 'border border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E]/60 max-w-[165px] sm:max-w-[200px] truncate'
                  : 'vice-gradient text-white shadow-sm hover:brightness-110'
              }`}
              title={
                profile
                  ? `${profile.cricketId}${staffTag ? ` · ${staffTag}` : ''}`
                  : buttonLabel
              }
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex lg:hidden items-center justify-start sm:justify-around overflow-x-auto border-t border-white/[0.08] bg-[#0B0810]/95 backdrop-blur-md px-2 h-14 gap-1"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[44px] px-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'text-[#FF4DC4]'
                  : 'text-[#A69BB3] hover:text-white'
              }`}
            >
              {item.label}
              {item.id === 'friends' && pendingRequests > 0
                ? ` (${pendingRequests})`
                : ''}
            </button>
          );
        })}
      </nav>
    </>
  );
}
