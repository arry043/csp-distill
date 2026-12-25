// Minimal CSP model: Map<directive, string[]>. Fallback order follows CSP3 section 6.8.3.

const FALLBACK = {
  'script-src-elem': ['script-src', 'default-src'],
  'script-src-attr': ['script-src', 'default-src'],
  'style-src-elem': ['style-src', 'default-src'],
  'style-src-attr': ['style-src', 'default-src'],
  'worker-src': ['child-src', 'script-src', 'default-src'],
  'frame-src': ['child-src', 'default-src'],
  'script-src': ['default-src'],
  'style-src': ['default-src'],
  'child-src': ['default-src'],
  'connect-src': ['default-src'],
  'font-src': ['default-src'],
  'img-src': ['default-src'],
  'manifest-src': ['default-src'],
  'media-src': ['default-src'],
  'object-src': ['default-src'],
};

export const isFetchDirective = (d) => Object.hasOwn(FALLBACK, d);
const isCode = (d) => /^(script|style|worker|child)-src/.test(d);

export const NONCE_PLACEHOLDER = "'nonce-{RANDOM}'";

export function parsePolicy(text) {
  const policy = new Map();
  for (const part of text.split(';')) {
    const [name, ...values] = part.trim().split(/\s+/);
    const key = name.toLowerCase();
    if (!/^[a-z][a-z0-9-]*$/.test(key) || policy.has(key)) continue; // first duplicate wins, per spec
    // A nonce from a report was valid for one response. Never copy it into a policy.
    policy.set(key, [...new Set(values.map((v) => (/^'nonce-/i.test(v) ? NONCE_PLACEHOLDER : v)))]);
  }
  return policy;
}

export const formatPolicy = (policy) =>
  [...policy].map(([name, values]) => [name, ...values].join(' ')).join('; ');

/** The directive that governs `directive` in this policy, or null if nothing restricts it. */
export function governing(policy, directive) {
  return [directive, ...(FALLBACK[directive] ?? [])].find((d) => policy.has(d)) ?? null;
}

/** Where an addition has to be written so that browsers actually honour it. */
export function targetFor(policy, directive) {
  if (policy.has(directive)) return directive;
  return directive.replace(/-(elem|attr)$/, '');
}

/** Add a source, first copying the inherited list so that narrowing the fallback breaks nothing. */
export function addSource(policy, target, source) {
  if (!policy.has(target)) {
    const from = governing(policy, target);
    const inherited = from ? policy.get(from) : isFetchDirective(target) ? ["'self'"] : [];
    policy.set(
      target,
      isCode(target)
        ? [...inherited]
        : inherited.filter((s) => !/^'(unsafe-|wasm-|nonce-|sha\d|strict-dynamic|report-sample)/i.test(s)),
    );
  }
  const list = policy.get(target).filter((s) => s.toLowerCase() !== "'none'");
  if (!list.includes(source)) list.push(source);
  policy.set(target, list);
}

const has = (list, re) => list.some((s) => re.test(s));
export const usesStrictDynamic = (list) => has(list, /^'strict-dynamic'$/i);
export const usesUnsafeInline = (list) => has(list, /^'unsafe-inline'$/i);
/** Browsers ignore 'unsafe-inline' once the same list carries a nonce or a hash. */
export const inlineIsNeutralised = (list) => has(list, /^'(nonce-|sha(256|384|512)-)/i);
