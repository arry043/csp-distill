// Regenerates test/fixtures/reports.ndjson. All data is synthetic (example.com, .test, .example).
import { writeFileSync } from 'node:fs';

const policy = "default-src 'self'; script-src 'self' 'report-sample'; style-src 'self' 'report-sample'; report-uri /csp-report.php";
const page = 'https://shop.example.com/cart';
const legacy = (directive, blocked, extra = {}) => ({
  'csp-report': {
    'document-uri': page, referrer: '', 'violated-directive': directive, 'effective-directive': directive,
    'original-policy': policy, disposition: 'report', 'blocked-uri': blocked, 'status-code': 200, 'script-sample': '', ...extra,
  },
});
const modern = (effectiveDirective, blockedURL, extra = {}) => ({
  age: 12, type: 'csp-violation', url: page, user_agent: 'synthetic',
  body: { documentURL: page, blockedURL, effectiveDirective, originalPolicy: policy, disposition: 'report', statusCode: 200, sample: '', ...extra },
});

const boot = 'window.shop = { currency: "INR", locale: "en-IN" };';
const lines = [
  ...Array(6).fill(legacy('script-src-elem', 'https://js.payments.example/v3/pay.js')),
  ...Array(4).fill([modern('script-src-elem', 'https://js.payments.example/v3/pay.js')]),
  [modern('frame-src', 'https://js.payments.example'), modern('connect-src', 'https://api.payments.example/tokens')],
  ...Array(3).fill(legacy('img-src', 'https://img.cdn.example/p/1.webp')),
  legacy('img-src', 'https://img.cdn.example/p/2.webp'),
  ...Array(5).fill(legacy('img-src', 'data')),
  legacy('font-src', 'https://fonts.cdn.example/inter.woff2'),
  ...Array(3).fill([modern('script-src-elem', 'inline', { sample: boot.slice(0, 40) })]),
  legacy('style-src-elem', 'inline', { 'script-sample': '.hero{color:#123}' }),
  legacy('script-src-attr', 'inline', { 'script-sample': 'openCart()' }),
  legacy('script-src', 'eval'),
  ...Array(7).fill(legacy('script-src-elem', 'chrome-extension')),
  ...Array(2).fill(legacy('script-src-elem', 'moz-extension://0c5e-synthetic/inject.js')),
  legacy('style-src-elem', 'inline', { 'source-file': 'safari-web-extension://synthetic/a.js', 'script-sample': '.ad{display:none}' }),
  legacy('img-src', 'https://tracker.example/x.gif', { 'document-uri': 'about' }),
  legacy('script-src-elem', 'blob'),
  [{ type: 'deprecation', age: 1, url: page, body: { id: 'synthetic' } }],
].map((x) => JSON.stringify(x));
lines.push('{"csp-report": {"document-uri": "https://shop.exa');

writeFileSync(new URL('../test/fixtures/reports.ndjson', import.meta.url), lines.join('\n') + '\n');
