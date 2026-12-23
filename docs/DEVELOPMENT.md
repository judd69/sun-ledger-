# Development

```sh
npm run build     # bundle src/ -> dist/
npm run check     # dist freshness + node:test + syntax check
npm run serve     # http://localhost:4173 (PORT=8080 to change)
```

- Edit `src/`, never `dist/` by hand. Commit rebuilt `dist/`.
- Core modules: top-level `export function/const/var` only, single-line
  named imports only (bundler contract, smoke-tested).
- Screenshot QA at 1440px and 390px before shipping UI changes; check
  console errors and horizontal overflow.
- No new dependencies without discussion (see CONTRIBUTING).
