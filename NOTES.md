# Notes

## Prior art (checked 2026-12-25)

Searches: web search with three wordings, GitHub repository search (`csp report policy`, `csp generator`, `csp violation report`, `csp report analyzer`, `csp collector` and others; some were rate-limited), npm, Packagist, and five guessed names on PyPI. Stars were read from the GitHub pages that day.

| Project | Stars | Last commit | Overlap |
|---|---|---|---|
| [sampsonc/csp_toolkit](https://github.com/sampsonc/csp_toolkit) | 14 | 2026-09-19 | Closest CLI. Groups reports and patches a policy. |
| [jmoniz/csp_scout](https://github.com/jmoniz/csp_scout) | 0 | 2026-10-01 | Closest in idea: both report formats, triage by directive and origin, policy generator. A server with a UI. |
| [yandex/csp-reporter](https://github.com/yandex/csp-reporter) | 46 | 2017-10-23 | Log summary, stale. |
| [tlauinger/csp-utils](https://github.com/tlauinger/csp-utils) | 15 | 2014-04-18 | Policy from reports, stale. |
| [4ARMED/csp-backend](https://github.com/4ARMED/csp-backend) | 1 | 2022-03-31 | Collector plus generator, stale. |
| [kravietz/cspbuilder](https://github.com/kravietz/cspbuilder) | 8 | 2021-10-22 | Receiver and builder, stale. |
| [jacobbednarz/go-csp-collector](https://github.com/jacobbednarz/go-csp-collector) | 132 | active | Collector only, writes no policy. |

Magento, Django, Laravel and Silverstripe modules also exist, each tied to its framework.

**Why the gate passed.** Nothing above 100 stars writes a policy from reports. Two small projects are active, so they were checked in code. `csp-toolkit` 0.9.0 was installed and run: NDJSON raised `JSONDecodeError`, a Reporting API body raised `IndexError`, `chrome-extension://` was added to `script-src`, and an inline block became `'unsafe-inline'`. `csp_scout` was read, not run: it has no extension filter, no hashing, and maps inline to `'unsafe-inline'`. This was a judgement call; see the last section.

## Decisions

- **Start from the served policy.** Reports only show what was blocked, so a policy built from them alone would lose everything already allowed. The base is `--base`, else the most common `original-policy`, else `default-src 'self'`.
- **Copy the fallback list when adding a directive**, because `img-src x` stops `default-src` from applying to images.
- **Write `-elem` and `-attr` findings to `script-src` / `style-src`** unless the base uses the narrower directive. Shorter, slightly wider.
- **Only `--html` hashes enter the draft.** CSP3 limits samples to 40 characters, and Chromium's `content_security_policy.cc` strips whitespace before cutting.
- **Hosts are checked against the CSP `host-char` grammar.** `new URL()` accepts hosts containing `;` or `*`, which would allow policy injection. IP addresses go to review.
- **The collector removes query strings and fragments**, stores no IP address or user agent header, and caps body and log size. Reporting API bodies do contain a `user_agent` field, which is kept.

Sources: [CSP3](https://www.w3.org/TR/CSP3/), [Reporting API](https://www.w3.org/TR/reporting-1/), Chromium source.

## Checked by hand

- One round trip in headless Chrome 152 with `report-uri`: collect, distill, serve the draft, collect again. The second run reported only the `eval` that is left out on purpose.
- The PHP file was linted and run with PHP 8.5.8 (built-in server).

Not checked: Firefox, Safari, `report-to` delivery from a real browser, the PHP file under FPM or Apache or on older PHP, and logs from a live site.

## Later

- The items in ISSUES.md.
- `require-trusted-types-for` guidance.
- An npm release, so that `npx csp-distill` works.

## Decisions for Vinay

1. **Novelty.** csp_scout and csp_toolkit are active and overlap in part. I continued because they are tiny and lack the noise filter, NDJSON and hashing. If you read the gate more strictly, do not publish.
2. **npm.** The name `csp-distill` was free on 2026-12-25. The README uses `git clone`, so nothing depends on it.
3. **`--min` defaults to 1**, so rare but real hosts are not missed. A higher default would resist forged reports better.
4. **`publish.sh` turns on private vulnerability reporting**, because SECURITY.md points there.
