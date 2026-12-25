# Security

Please report vulnerabilities privately with **Security > Report a vulnerability** on
<https://github.com/vinay-tr/csp-distill>, not in a public issue. Only the latest release gets fixes.

In scope:

- A report that puts anything other than one plain source expression into the draft policy.
- A report that sends control characters to the terminal in text or header output.
- Input that hangs the tool or makes the PHP collector write outside `CSP_REPORT_LOG`.

Known and documented, so not a vulnerability: a report endpoint is public, and forged reports can suggest a
real host or a different starting policy. Use `--base`, `--site` and `--min`, and review the draft.
The PHP collector has a size cap but no rate limit; add one in your web server.
