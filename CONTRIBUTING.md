# Contributing

Thanks for helping keep the ledger honest.

- Zero runtime dependencies is a feature. PRs adding dependencies need a
  strong reason.
- Every number shown to a user must be a range or carry its assumption and
  source. Cite primary sources (MNRE, CEA, SERC orders, Global Solar Atlas)
  with links and check dates.
- Core maths lives in `src/core/` as pure ES modules with tests in
  `tests/core.test.mjs`. UI wiring lives in `src/js/`.
- Run `npm run build && npm run check` before opening a PR. `dist/` is
  committed so GitHub Pages needs no build step — rebuild it in your PR.
- Honest-claims guardrails in `tests/smoke.test.mjs` are not negotiable:
  no first-in-India claims, no guaranteed savings, demo data labelled.
