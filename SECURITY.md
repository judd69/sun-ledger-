# Security

SunLedger is a static, client-side site: no backend, no accounts, no
analytics in this build. User inputs stay in the browser; queued packets
live in localStorage on the user's device.

If you find a vulnerability (e.g. XSS via CSV import), please open a
private report via GitHub Security Advisories on this repository rather
than a public issue. CSV-derived strings are HTML-escaped before rendering;
regressions there are treated as security bugs.
