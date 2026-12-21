# UI Explorer

Local interface workbench for Xpot, adapted from the Simula Gol and Xtimator
Explorers at the owner's request on 2026-11-29. The tool uses neutral grey
surfaces and Skale Club blue details; product previews retain Xpot's own palette.

## Run

From this Xpot checkout:

```powershell
npm run ui:explorer:open
```

Open http://127.0.0.1:5192/ui-explorer/. The PowerShell launcher checks/reuses
only a matching checkout's local service, or starts Node in a hidden window.
`scripts/open-ui-explorer.ps1 -NoBrowser` starts/checks without opening a browser;
`-Port 5193` selects another port. `npm run ui:explorer` runs in the foreground.
Its PID and logs live under `.local/ui-explorer/`. Stop only that identified
process. The ordinary `npm run dev` is unnecessary and would start unrelated
database migration/server work.

Requires the existing installed Node packages and the free `agent-browser` CLI.
`AGENT_BROWSER_CLI` selects another CLI executable. No package download, paid
service, login, real database or ordinary Express listener is needed.

## Workspace

- Screens: automatically discover actual page modules. Explicit populated,
  empty and loading fixtures cover Visits history, Tags pieces and Admin
  overview. Fixtures import real page components with deterministic fictional
  query responses; unadapted modules are honestly labeled Source only.
- Components: discover actual shared exports automatically and use explicit
  interactive fixtures for the Xpot UI kit. Components without an independent
  adapter remain Source only, rather than receiving invented stand-in artwork.
- Inspect: compare actual 1440 x 900 desktop, 768 x 1024 tablet and 390 x 844
  phone frames, or select one device, zoom/reload, open the fixture and inspect
  the original source. The gallery uses cached serial screenshots; only
  inspection mounts live frames. Prior completed images remain during refresh.
- Tokens: edit the actual active app colours in `client/src/index.css`. Xpot is
  dark by default: an unconditional `.dark` declaration takes precedence over
  `:root`; tokens present only in `:root` remain editable there. The picker
  preserves bare HSL channels and alpha. Experiments affect preview frames only;
  Save changes the selected original declaration while retaining base values,
  comments and conditional overrides. Reset discards the experiment.
- Files: inspect/edit enumerated original page/component CSS/TSX and explicit
  shared design-token files. Save validates syntax and the last-read content
  revision, preserves exact previous bytes and replaces the source atomically.
  Undo is another revision-checked save. This is a source editor, not a freeform
  drag editor or a native design-document editor.

Refresh the catalog after external edits. Source/capture revisions follow the
transitive client fixture dependencies, styles and shared design modules.

## Isolation

The service binds to 127.0.0.1 and rejects unexpected hosts/origins. Writes need
JSON and a per-process key. Traversal, server/API/secret modules, linked paths
and hard links are outside the source inventory. Backups, logs, cache and
evidence live under ignored `.local/ui-explorer/`.

The dedicated Vite entry does not load environment files, Express, Drizzle,
database migrations, provider workers or normal application startup. In-preview
query responses are deterministic local data; mutations and unknown requests
fail closed. A dedicated geolocation context reports location as unavailable.
Permissions Policy denies actual location, microphone, camera, USB, serial and
Bluetooth; Content Security Policy blocks external resources and connections.
Real sign-in, GPS check-in, prospecting, CRM/AI, messages, files, NFC and print
hardware are not exercised by a fixture. Nothing is sent or written to them.

The top-level `ui-explorer/` entry is separate from the ordinary production
client build. An isolated tool build is verification output and needs the local
editing API to function. Product changes saved through the tool still require
normal review and an authorized release.

## Verification and decision

```powershell
npm run ui:explorer:test
npm run ui:explorer:check
npm run ui:explorer:build
npm run ui:explorer:verify
npm run ui:explorer:fixtures
```

Browser checks require the local service. Actual results and screenshots live
in `.local/ui-explorer/evidence/`; the dated journal records what ran. No
ordinary app build, live integration, physical-device acceptance or publication
is implied by the isolated tool's checks.

Owner authorization covers the UI Explorer adaptation and the neutral/blue
palette. The local Vite/explicit-fixture implementation remains Under Evaluation.
Reusing the workbench and existing shared components avoids a duplicated screen
gallery. An ordinary full-app instance would involve unrelated database and
provider setup; an external gallery adds infrastructure without replacing the
local source editor. Trade-off: more independent screen states need adapters.

Roadmap: implement and verify the isolated catalog, real fixtures, comparison,
serial captures and protected source/token editing. Preserve Source only labels
for unsupported modules; expand explicit fixture coverage as needed. Stop the
identified local process to remove the tool's runtime effect. Retain backups
and use ordinary history-aware reversal for product source edits already saved.
