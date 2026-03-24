## What does this PR do?

<!-- Brief description of the change and its motivation. -->

---

## Changes by layer

<!-- Check only what applies. -->

- [ ] `packages/db` — schema, migration, seed
- [ ] `packages/shared` — Zod schemas, utilities
- [ ] `apps/api` — tRPC router, business logic
- [ ] `apps/web` — UI, pages, components

### Detail

<!-- One line per relevant change. -->

-
-

---

## Acceptance criteria

<!-- Copy the criteria from the corresponding task doc and check off what applies. -->

- [ ]
- [ ]

---

## Tests

<!-- Describe what cases are covered or why no new tests were added. -->

- [ ] Existing tests still pass (`pnpm test`)
- [ ] New tests were added for the changes

---

## Checklist

- [ ] `pnpm build` passes without errors
- [ ] `pnpm test` passes without errors
- [ ] No half-connected flows that depend on a future branch
- [ ] If schema changed: migration included and seed updated

---

## Local setup to review

```bash
# If there are DB changes:
pnpm db:up
pnpm db:migrate
pnpm --filter @repo/db seed

pnpm dev
```

---

## Notes for the reviewer

<!-- Extra context, design decisions, trade-offs, things to review carefully. -->
