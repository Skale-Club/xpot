# Xpot development journal

## 2026-11-29 - Add the local UI Explorer

Owner requested UI Explorer for Xpot after the Simula Gol and Xtimator tools.
Preserved the approved neutral grey/Skale Club blue workbench palette. Read
the actual Xpot agent files, UI kit, architecture, client configuration and
bounded Notion Journal; the code establishes current behavior.

Implemented an independent React18/Vite entry using real Xpot shared components
and pages. Nine explicit populated/empty/loading states cover Visits history,
Tags pieces and Admin overview; 23 interactive component fixtures cover the
shared kit. Other inventoried modules/exports remain honestly Source only.
The source-backed catalog observed 177 page/state modules, 147 exported
components, 256 editable files and 14 active app colour tokens.

The tool includes dense cached gallery screenshots, true desktop/tablet/phone
comparison, original source inspection/save/undo and native colour pickers.
Xpot's unconditional dark token overrides take precedence over root fallbacks;
saves retain comments, base declarations and scoped overrides. HSL syntax and
alpha are preserved. Shared surface/print design sources are explicitly
available in the protected editor.

Fixtures use an isolated QueryClient, local deterministic GET responses,
memory-only routes and a no-op geolocation context. Mutations/unknown/external
requests fail closed. Clipboard, location, media, NFC/USB/serial and external
navigation are unavailable in previews. The service starts no Express server,
database, migration, auth provider, CRM, AI, messaging, NFC or print hardware.
Vite uses the existing Tailwind configuration without loading environment files
or production plugins. No new dependency download or paid service was needed.

Source writes validate syntax and current revisions, reject linked/hard-linked
or out-of-inventory paths, retain exact backups and atomically replace files.
The server binds only to loopback; Host/Origin/JSON/key checks protect its API.
Content Security Policy and Permissions Policy provide separate browser bounds.

Verification: 18 focused workspace/cache/HTTP tests pass, including actual
active-dark token writes, preserved base values, exact backup/restoration,
stale revisions, traversal, links and bad write credentials/origin. Root Explorer
TypeScript passes over five tool files and the real imported component graph.
Isolated Vite build passes with existing use-client/sourcemap and large-chunk
warnings. Initial copied tests referenced the prior app paths; these were
adapted before the final passing run. The first premature build lacked the
still-authored fixture registry; the completed source builds successfully.

Actual browser checks pass catalog/search/reset, a cached screenshot, Visits,
Tags and Admin in twelve comparison frames with Button, original Button source,
three standalone Visits widths and phone gallery fit. Complete fixture, local
isolation and installed-worktree receipts follow under
`.local/ui-explorer/evidence/`; only observed outcomes are recorded there.
New ordinary app builds, real integrations and physical device acceptance are
Not run. Product publication is separate.

Delivery uses a separate `feat/ui-explorer` worktree based on the existing dev
baseline b8676ceb. The normal checkout and the two earlier Explorers are
preserved. Guide, decision rationale and roadmap: `docs/ui-explorer.md`.
Owner approved the adaptation scope and tool palette; explicit local Vite
fixture engineering remains Under Evaluation. Additional independent screens
need explicit adapters. No push, merge, production activation or publication.

Routing: GPT-6 handled architecture, isolation/security review, installation and
final verification. gpt-6.2-sol workers drafted the workspace/catalog,
React18 fixtures and cache/browser harness; root reran the observed checks.
Estimate: around 09:40 America/New_York, approximately 30 minutes; actual timing
and Journal readback are recorded in the completion receipt.


Completion receipt: all96 fixture/state/viewport cases, native Button/Switch/Tabs interactions,14 token pickers and deterministic viewer/mutation/external/hardware isolation checks pass. Installed-service browser acceptance,18 repeated focused tests, types and isolated build pass. Studio validator Incomplete45s; no global pass. Xpot Journal XPT-10 and affected Current State synchronized and both read back: https://app.notion.com/p/427b7a68612181068badc7d491cf6587. Evidence: .local/ui-explorer/evidence/delivery.json. Estimated30min, actual about20min. Local/uncommitted; dev checkout preserved, no publication.
