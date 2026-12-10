import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export default function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-6 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-[#1C1626] px-3.5 py-2 text-xs font-medium text-amber-200 shadow-2xl"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      Offline Mode — Showing cached app shell.
    </div>
  );
}
