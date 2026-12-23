# CI

The connector used to push this repo cannot write `.github/workflows/`
(403), so paste this file as `.github/workflows/ci.yml` in the GitHub UI
to enable CI:

```yaml
name: CI
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm run check
```

`npm run check` verifies committed `dist/` is fresh, runs the full
`node:test` suite (core maths, CSV, pricing, honest-claims guardrails)
and syntax-checks the bundle. No install step: zero dependencies.
