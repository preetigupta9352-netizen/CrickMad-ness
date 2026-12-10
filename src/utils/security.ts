const TRUSTED_HOST_SUFFIXES = [
  '.google.com',
  '.googleusercontent.com',
  '.usercontent.goog',
  '.run.app',
];

const BLOCKED_MARKUP_REGEX =
  /(<\s*\/?\s*(iframe|script|object|embed|applet|form|meta|link|base|svg|style|a|img|video|audio|frame|frameset)\b|\bhref\s*=|\bsrcdoc\s*=|\bjavascript\s*:|\bvbscript\s*:|data\s*:\s*text\/html|\bon(error|load|click|mouseover|focus|blur|submit)\s*=)/i;

const BLOCKED_PATH_PREFIXES = [
  '/.env',
  '/.git',
  '/wp-admin',
  '/wp-login',
  '/phpmyadmin',
  '/phpinfo',
  '/cgi-bin',
  '/admin',
  '/administrator',
  '/actuator',
  '/server-status',
];

export function isTrustedFrameHostname(hostname: string): boolean {
  const clean = hostname.toLowerCase().trim();
  if (!clean) return true;
  if (clean === window.location.hostname.toLowerCase()) return true;
  if (clean === 'localhost' || clean === '127.0.0.1') return true;
  if (clean === 'aistudio.google.com') return true;
  return TRUSTED_HOST_SUFFIXES.some((suffix) => clean.endsWith(suffix));
}

export function isUnauthorizedIframeEmbed(): boolean {
  try {
    if (window.self === window.top) return false;

    const ancestors = window.location.ancestorOrigins;
    if (ancestors && ancestors.length > 0) {
      for (let i = 0; i < ancestors.length; i += 1) {
        try {
          const parsed = new URL(ancestors[i]);
          if (!isTrustedFrameHostname(parsed.hostname)) {
            return true;
          }
        } catch {
          return true;
        }
      }
      return false;
    }

    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (!isTrustedFrameHostname(ref.hostname)) {
        return true;
      }
    }

    return false;
  } catch {
    return true;
  }
}

export function hasBlockedUrlPayload(): boolean {
  const path = window.location.pathname.toLowerCase();
  if (
    BLOCKED_PATH_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}.`)
    )
  ) {
    return true;
  }

  const raw = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (BLOCKED_MARKUP_REGEX.test(raw)) return true;

  try {
    const decoded = decodeURIComponent(raw);
    if (BLOCKED_MARKUP_REGEX.test(decoded)) return true;
  } catch {
    return true;
  }

  return false;
}

export function shouldRefuseConnection(): boolean {
  return isUnauthorizedIframeEmbed() || hasBlockedUrlPayload();
}

export function containsBlockedMarkup(value: string): boolean {
  if (!value) return false;
  return BLOCKED_MARKUP_REGEX.test(value);
}

export function assertNoBlockedMarkup(fields: string[]): string | null {
  for (const field of fields) {
    if (containsBlockedMarkup(field)) {
      return 'HTML tags, href links, iframes, and scripts are blocked on CrickMad-ness.';
    }
  }
  return null;
}
