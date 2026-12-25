# Day-one issues

`publish.sh` creates one GitHub issue from each `##` section below.

## Read go-csp-collector JSON logs

[go-csp-collector](https://github.com/jacobbednarz/go-csp-collector) can log violations as JSON, using its own field names. Today those lines count as "not a CSP violation".

**Do:** check the field names in that project's current source, then map them in `normalise()` in `src/parse.js`.

**Done when:** a test feeds one realistic log line and gets the right directive and source.

## Add `--ignore <host>` for known injected hosts

Some noise comes from ordinary https hosts, such as antivirus or ISP proxies that inject scripts. There is no way to drop those yet.

**Do:** add a repeatable `--ignore` option with the same matching as `--site` (exact host, or `*.example.com`). Count matches in the dropped list as `ignored by --ignore`.

**Done when:** exact and wildcard matches are tested, and `--help` and the README mention the option.

## Accept a pretty-printed JSON file

A file with one indented report, or an indented array, currently fails with "no CSP violations found".

**Do:** when a named file yields no valid line, read it again as a single JSON document. Stdin can stay as it is.

**Done when:** an indented array gives the same draft as its NDJSON form, and a truly broken file still exits with code 1.

## Print the draft as an nginx, Apache or PHP snippet

The draft has to be pasted into a server config with the right quoting.

**Do:** add `--format nginx`, `apache` and `php`, printing one ready line each. Note that sources use single quotes, so the outer quotes must be double.

**Done when:** each format has a test with a policy containing `'self'` and a hash.

## Say which `--html` files had no match

If you pass the wrong saved page, nothing tells you that none of its inline blocks were reported.

**Do:** keep the file name with each block and add a warning for every `--html` file with zero matches.

**Done when:** a test passes two pages, one useful and one not, and sees exactly one warning.

## Hash `on*` and `style` attributes found in `--html`

Attribute violations are listed with advice only. A verified hash would help people who cannot change the markup yet.

**Do:** find attribute values in the saved HTML, decode character references, match them to the sample and print the hash as a suggestion. It must stay out of the draft, because it needs `'unsafe-hashes'`.

**Done when:** a value containing `&quot;` hashes correctly in a test and the draft does not change.

## Show when each source was first and last seen

Old reports can keep a host in the draft long after it was removed from the site. The PHP collector does not store a time.

**Do:** have the collector wrap or annotate each line with a UTC timestamp, read it in `src/parse.js`, and show the last-seen date per added source. Logs without a timestamp must keep working.

**Done when:** both log shapes are tested, including the collector test.
