// Turns raw log lines into a flat list of normalised violations.

const pick = (o, ...keys) => {
  for (const k of keys) if (typeof o[k] === 'string') return o[k];
  return '';
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function normalise(b) {
  // Old browsers put the whole directive in violated-directive ("script-src 'self'").
  const directive = pick(b, 'effective-directive', 'effectiveDirective') || pick(b, 'violated-directive');
  return {
    directive: directive.trim().split(/\s+/)[0].toLowerCase(),
    blocked: pick(b, 'blocked-uri', 'blockedURL').trim(),
    document: pick(b, 'document-uri', 'documentURL').trim(),
    source: pick(b, 'source-file', 'sourceFile').trim(),
    sample: pick(b, 'script-sample', 'sample'),
    policy: pick(b, 'original-policy', 'originalPolicy').trim(),
  };
}

/**
 * Accepts every shape seen on the wire: {"csp-report": {...}} (report-uri), a Reporting API
 * array or single {type, body} report (report-to), and an unwrapped legacy body.
 * Returns {violations, other}; `other` counts valid JSON that is not a CSP violation.
 */
export function extract(json) {
  const out = { violations: [], other: 0 };
  for (const item of Array.isArray(json) ? json : [json]) {
    let body = null;
    if (isObject(item)) {
      if (isObject(item['csp-report'])) body = item['csp-report'];
      else if (item.type === 'csp-violation' && isObject(item.body)) body = item.body;
      else if ('blocked-uri' in item) body = item;
    }
    const v = body && normalise(body);
    if (v && v.directive) out.violations.push(v);
    else out.other++;
  }
  return out;
}
