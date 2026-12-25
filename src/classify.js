import { isFetchDirective } from './policy.js';

const EXTENSION = /^(chrome-extension|moz-extension|safari-extension|safari-web-extension|ms-browser-extension|webkit-masked-url)(:|$)/i;
const INTERNAL = /^(about|chrome|resource|edge|devtools|view-source)(:|$)/i;
const HOST = /^(?=.*[a-z])[a-z0-9-]+(\.[a-z0-9-]+)*\.?$/; // CSP host-part, minus wildcards and IPs

// Where a bare data: or blob: source is ordinary practice. Anywhere else it is a hole or an oddity.
const SCHEME_OK = {
  data: new Set(['img-src', 'font-src', 'media-src']),
  blob: new Set(['img-src', 'media-src', 'worker-src']),
};

const httpUrl = (s) => {
  try {
    const u = new URL(s);
    return /^(https?|wss?):$/.test(u.protocol) ? u : null;
  } catch {
    return null;
  }
};

/**
 * Decide what one violation means. Returns one of
 *   {action: 'drop',   reason}          noise, counted but never in the policy
 *   {action: 'add',    source}          a source expression for the draft
 *   {action: 'inline'}                  an inline block, handled separately
 *   {action: 'review', source, reason}  real, but a human has to decide
 */
export function classify(v) {
  const { blocked, directive } = v;
  if (EXTENSION.test(blocked) || EXTENSION.test(v.source) || EXTENSION.test(v.document)) {
    return { action: 'drop', reason: 'browser extension' };
  }
  if (INTERNAL.test(blocked) || INTERNAL.test(v.source)) return { action: 'drop', reason: 'browser internal page' };
  if (v.document && !/^https?:/i.test(v.document)) return { action: 'drop', reason: 'document is not http(s)' };

  const review = (source, reason) => ({ action: 'review', source, reason });
  const word = blocked.toLowerCase();

  if (!isFetchDirective(directive) && directive !== 'form-action') {
    const u = httpUrl(blocked);
    return review(u ? u.host : blocked, 'not an allowlist decision this tool should make');
  }
  if (word === 'inline' || (word === '' && v.sample)) return { action: 'inline' };
  if (word === '') return { action: 'drop', reason: 'empty blocked-uri' };
  if (word === 'self') return { action: 'add', source: "'self'" };
  if (word === 'eval') return review('eval', "needs 'unsafe-eval'; find the eval/new Function call and remove it");
  if (word === 'wasm-eval') return review('wasm-eval', "needs 'wasm-unsafe-eval' if you do ship WebAssembly");

  const scheme = /^(data|blob)(:|$)/.exec(word)?.[1];
  if (scheme) {
    return SCHEME_OK[scheme].has(directive)
      ? { action: 'add', source: `${scheme}:` }
      : review(`${scheme}:`, `${scheme}: in ${directive} is broad; often injected, check before allowing`);
  }

  const url = httpUrl(blocked);
  if (!url) return review(blocked, 'no host in the report');
  // Reports are untrusted input: new URL() accepts hosts such as "a;b" or "*", a policy must not.
  if (!HOST.test(url.hostname)) return review(url.host, 'IP address or host that CSP cannot express');
  return { action: 'add', source: url.origin === documentOrigin(v) ? "'self'" : `${url.protocol}//${url.host}` };
}

const documentOrigin = (v) => httpUrl(v.document)?.origin;

export function siteMatches(document, sites) {
  const host = httpUrl(document)?.hostname;
  if (!host) return false;
  return sites.some((s) => (s.startsWith('*.') ? host.endsWith(s.slice(1)) : host === s));
}
