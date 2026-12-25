# Notes for coding agents

- Test: `npm test`. No install step, no network, no keys. Set `PHP_BINARY` if `php` is not on PATH, otherwise the collector tests skip.
- Plain ES modules, Node 22+, zero dependencies. Keep it that way.
- Flow: `src/parse.js` (report shapes) -> `src/classify.js` (drop / add / inline / review) -> `src/distill.js` (cluster, build draft) -> `src/render.js` (text). `src/policy.js` is the CSP model, `src/inline.js` does hashing.

Rules that must hold:

- Reports are hostile input. Nothing from a report enters the policy without passing the host check in `classify.js`. The one exception is `original-policy`, used only when `--base` is absent.
- Never add an `'unsafe-*'` keyword to the draft.
- Only hashes confirmed against `--html` enter the draft.
- Nothing is discarded silently: every dropped or skipped item is counted in the output.
- The README demo must equal real output (tested). Regenerate the fixture with `node scripts/make-fixture.js`.
- Do not run `publish.sh`.
