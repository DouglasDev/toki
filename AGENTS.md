# AGENTS.md

## Cursor Cloud specific instructions

This is a client-side Vite + React + TypeScript puzzle game with no backend services or databases.

### Quick reference

| Task | Command |
|---|---|
| Install deps | `npm ci` |
| Dev server | `npm run dev` (serves at `localhost:5173` with HMR) |
| Type-check | `npm run check` (`tsc --noEmit`) |
| Build | `npm run build` (output in `dist/`) |

### Caveats

- `npm run check` currently reports errors in `vite.config.ts` because `@types/node` is not installed. This is a pre-existing issue and does not affect `npm run build` or `npm run dev`, which both work correctly. The source files under `src/` type-check cleanly.
- There is no linter (ESLint) or formatter (Prettier) configured in this project. `tsc --noEmit` is the only static analysis check available.
- There are no automated tests configured in this project.
- The dev server opens a browser by default (`server.open: true` in `vite.config.ts`). Use `--host 0.0.0.0` when running in a headless/cloud environment.
