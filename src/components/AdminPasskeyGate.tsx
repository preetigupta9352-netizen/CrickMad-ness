import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';

interface AdminPasskeyGateProps {
  staffTag: string;
  onUnlocked: (token: string) => void;
  onCancel: () => void;
}

export default function AdminPasskeyGate({
  staffTag,
  onUnlocked,
  onCancel,
}: AdminPasskeyGateProps) {
  const [status, setStatus] = useState<'loading' | 'unclaimed' | 'ready'>('loading');
  const [source, setSource] = useState<'env' | 'claimed' | 'unclaimed'>('unclaimed');
  const [passkey, setPasskey] = useState('');
  const [confirmPasskey, setConfirmPasskey] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/status', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { configured?: boolean; source?: 'env' | 'claimed' | 'unclaimed' }) => {
        if (!active) return;
        const src = data.source ?? (data.configured ? 'env' : 'unclaimed');
        setSource(src);
        setStatus(data.configured ? 'ready' : 'unclaimed');
      })
      .catch(() => {
        if (!active) return;
        setStatus('ready');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = passkey.trim();
    if (!trimmed) {
      setError('Enter your passkey.');
      return;
    }

    if (status === 'unclaimed') {
      if (trimmed.length < 8) {
        setError('Passkey must be at least 8 characters.');
        return;
      }
      if (trimmed !== confirmPasskey.trim()) {
        setError('Passkeys do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = status === 'unclaimed' ? '/api/admin/claim' : '/api/admin/unlock';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passkey: trimmed }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Access denied.');
        return;
      }
      setPasskey('');
      setConfirmPasskey('');
      onUnlocked(data.token);
    } catch {
      setError('Unable to reach server verification.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-12 sm:py-16">
      <div className="rounded-2xl border border-white/[0.1] bg-[#14101C] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF4DC4]">
            <ShieldCheck className="h-4 w-4" />
            {staffTag || 'Admin & Developer'}
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 text-xs text-[#A69BB3] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF2E7E]/15 text-[#FF4DC4]">
            {status === 'unclaimed' ? (
              <KeyRound className="h-5 w-5" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">
              {status === 'unclaimed' ? 'Set Private Admin Passkey' : 'Unlock Admin Console'}
            </h1>
            <p className="text-xs text-[#A69BB3]">
              {status === 'unclaimed'
                ? 'One-time setup for this session. Set ADMIN_PASSKEY in environment secrets for persistence.'
                : source === 'env'
                ? 'Verified against your private server passkey.'
                : 'Verified against your claimed server passkey.'}
            </p>
          </div>
        </div>

        {status === 'loading' ? (
          <p className="mt-6 text-xs text-[#A69BB3]">Checking verification status...</p>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-passkey-input"
                className="block text-xs font-medium text-[#D8CFE2]"
              >
                {status === 'unclaimed' ? 'Create Passkey (8+ characters)' : 'Admin Passkey'}
              </label>
              <input
                id="admin-passkey-input"
                type="password"
                autoComplete="current-password"
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                placeholder="Enter private passkey"
                className="mt-1.5 h-11 w-full rounded-lg border border-white/15 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-[#6E637C] focus:border-[#FF2E7E] focus:outline-none"
                required
              />
            </div>

            {status === 'unclaimed' && (
              <div>
                <label
                  htmlFor="admin-passkey-confirm"
                  className="block text-xs font-medium text-[#D8CFE2]"
                >
                  Confirm Passkey
                </label>
                <input
                  id="admin-passkey-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPasskey}
                  onChange={(e) => setConfirmPasskey(e.target.value)}
                  placeholder="Re-enter passkey"
                  className="mt-1.5 h-11 w-full rounded-lg border border-white/15 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-[#6E637C] focus:border-[#FF2E7E] focus:outline-none"
                  required
                />
              </div>
            )}

            {error && (
              <p className="rounded-lg border border-rose-500/30 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-lg text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Verifying...'
                : status === 'unclaimed'
                ? 'Claim & Unlock Console'
                : 'Unlock Console'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
