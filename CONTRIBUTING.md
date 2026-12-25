# Contributing

Run `npm test` before and after your change. It needs Node 22+, no network and no install step.

## What gets merged quickly

- A real report shape that is read wrongly: the raw JSON (remove private URLs), a failing test, the fix.
- A new noise rule, with the report that shows it and one line on where it comes from.
- A case where the draft would break a page or allow more than it should.
- Clearer wording in the output or README. If output changes, update the demo in the README; a test compares them.

## What gets closed

- Runtime dependencies.
- Anything that makes the tool use the network.
- Adding `'unsafe-inline'`, `'unsafe-eval'` or `'unsafe-hashes'` to the draft, even behind a flag.
- Wildcard hosts worked out automatically (`*.example.com` from three subdomains).
- Dashboards, databases and hosted services. Good ideas, different project.
- Reformatting or refactoring with no change in behaviour.

One change per pull request. Link the specification section when you change how something is interpreted.
