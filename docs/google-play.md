# Xpot on Google Play

Preparation started December 1, 2026, using the Xtimator and SimulaGol Bubblewrap/TWA pattern. The owner authorized completion through publication and confirmed the store title **Xpot: Field Sales**. Version `0.1.0` (code `1`) is active in internal testing for the owner account. The same bundle and 13 associated changes were submitted for production review targeting Brazil and the United States. On December 1 at 21:01 EST, Publishing overview showed **Changes in review**, with Google automated pre-review checks still running.

## Release identity and status

| Item | Prepared value / observed state |
| --- | --- |
| Architecture | Trusted Web Activity using the existing HTTPS PWA; Chrome supplies the web runtime |
| Package | `com.xpot.app`, confirmed and registered in Play Console; app id `4975931536316650085` |
| Origin and launch | `https://xpot.place/dashboard`; PWA id `/`, scope `/` preserved |
| Android baseline | Min SDK 24, compile/target SDK 36; Bubblewrap Core 1.27.0 |
| Local Android project | Generated from tracked inputs into ignored `.cache/android/project`; signed artifacts in `.cache/android/signed` |
| Domain association | The deployed `/.well-known/assetlinks.json` includes the dedicated upload certificate and all three Play Console SHA-256 signing fingerprints. Public web checks pass. Play-installed device trust still needs verification |
| Account deletion | Public `/delete-account`, `/pt/delete-account`, `/es/delete-account`; linked from Settings and privacy. Support-assisted requests, fulfilled through the existing admin deletion workflow |
| Store listing | EN-US, PT-BR, and ES-419 listings saved and read back in Play Console. Portuguese and Spanish inherit the five English demonstration screenshots, the existing 512px icon, and the English feature graphic |
| Console / signing | RSA-4096 dedicated Xpot upload key outside Git, generated password protected with Windows DPAPI CurrentUser. Signed AAB/APK verification and bundletool validation pass. Version `0.1.0`/code 1 is active in internal testing for the owner. Portable key/password backup remains the owner's responsibility |

The Console's **Copy all SHA-256 certificate fingerprints** supplied three Play signing certificates (current classical/post-quantum and previous). The public association lists all three alongside the upload certificate. [Signed release receipt](evidence/google-play-preparation-2026-12-01/signed-release.json).

The owner expressly approved the Xpot organization and `xpot.place` domain in Xmail, including non-admin mailboxes `support@xpot.place` and `play-review@xpot.place`. They were initially passwordless. After the owner explicitly requested code-generated credentials, dedicated native-mail passwords were generated, protected with Windows DPAPI CurrentUser outside Git, and initialized through a bounded SSH operation. Both SMTP/TLS authentication checks passed; a second run reused the existing credentials without rotation. All six public DNS checks, exact DKIM and both Inbox self-tests also passed. The separately scoped app reviewer identity is now provisioned and verified. Mail receipts are under local `.cache/ops`.

## Reusable release workflow

The owner requested this process for all future owned apps, with code/API-first Xmail provisioning, agent-generated protected passwords, and reuse of applicable approvals. The global automatically discoverable skill is `~/.codex/skills/skale-google-play-release/SKILL.md`, with release and Xmail/reviewer references and a tested credential helper. It distinguishes mailbox access, app authentication and Play publication, resumes verified state, and reports actual API/tool gaps without repeated routine confirmation. The helper isolates app, address, environment/provider/project/tenant and purpose; it never rotates an existing secret on rerun or prints plaintext. Its 15 credential checks and the official skill validator passed. DPAPI still requires separate portable recovery.

The current target baseline is Android 16/API 36 for new submissions. Recheck at submission time: [Google Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-en).

## Verification on December 1

- Final runtime `709370dcfbf01afd0fbd36799067da34c7749bb8` passed [dev CI 46789370590](https://github.com/Skale-Club/xpot/actions/runs/46789370590), [main CI 46790028346](https://github.com/Skale-Club/xpot/actions/runs/46790028346), and [deploy 46790473280](https://github.com/Skale-Club/xpot/actions/runs/46790473280). Exact public SHA, all Android web checks, 43 live review checks and eight negative inbound-authentication probes passed. Browser verification covered clean sign-in, two customers, two completed visits, task/sale forms, route planning, two pieces and NFC controls, Settings/deletion, and all 30 catalog products without purchase links. [Review access evidence](evidence/google-play-preparation-2026-12-01/review-access.json) · [Submission receipt](evidence/google-play-preparation-2026-12-01/submission.json).

- Follow-up release `0658fbef966f564d5cbe9165cdd14307a4d1bd46` explicitly identifies Telegram's completed-application data in all three privacy policies. The 17 targeted legal/SEO tests, [dev CI 46755146466](https://github.com/Skale-Club/xpot/actions/runs/46755146466), [main CI 46755943887](https://github.com/Skale-Club/xpot/actions/runs/46755943887), and [deploy 46756566040](https://github.com/Skale-Club/xpot/actions/runs/46756566040) passed. Public `/api/version` matches that exact SHA; all public Android web checks passed again and browser readback confirmed the Telegram disclosure in EN/PT/ES.
- Commit `931b213ddd663dc0ab9f2b4d0c4ba9ec7ad976af` reached `main` and `dev`. CI and deployment succeeded. The deployment verified the exact release SHA through public readiness. [CI run 46743560497](https://github.com/Skale-Club/xpot/actions/runs/46743560497) · [Deploy run 46744345060](https://github.com/Skale-Club/xpot/actions/runs/46744345060).
- `npm run android:check-web` passed all public checks, including the manifest, Digital Asset Links, account-deletion page, configured support, and privacy page.
- The initial local unsigned build completed 45 Gradle tasks in 73 seconds with one worker and a 768 MB heap. Bundletool 1.18.3 validated that AAB. The packaged manifest requests notification permission and an internal receiver signature permission. [Initial preparation receipt](evidence/google-play-preparation-2026-12-01/preparation.json).
- 44 focused Vitest tests and 8 Android preparation tests passed, along with TypeScript and the complete production website build. Existing Vite large-chunk and build-script Node deprecation warnings remain.
- Signed AAB/APK signature verification and bundletool validation passed. Play Console shows the uploaded AAB in internal testing. Physical-device acceptance and a real support-assisted deletion request remain pending.
- The inbound source audit found no external payment-provider webhooks. It verified the configured bearer-authentication contracts for the internal integration APIs. Eight negative production checks returned HTTP 401 for missing and invalid credentials on `/api/integrations/stuscle/wholesale/verify`, `/api/integrations/stuscle/wholesale/orders`, `/api/xpot/inbound/prospects`, and `/api/xpot/inbound/tasks`. The unit suite covers the successful business path for the organization fix. No real production events were sent. The local receipt is `.cache/ops/negative-inbound-probes.json`.

## Reproduce the Android project

```powershell
npm run android:check
npm run android:test
npm run android:inputs -- --out .cache/android/inputs
npm run android:generate -- --out .cache/android/project
```

Output directories must be new: the scripts refuse to overwrite previous projects or artifacts. Android inputs are tracked under `android/`; generated Gradle files, keys and binaries are not source. See [Android packaging](../android/README.md) for the pinned Bubblewrap dependency, toolchain and signing commands. The generator consumes local icons and a manifest snapshot, so it does not need a web server, a database, an account or production configuration. It retains public HTTPS launch/icon URLs in the generated manifest.

Do not reuse another app's package, key or fingerprints. Generate signing passwords in code and use protected storage/password-manager integration, keeping plaintext out of chat, source, command arguments, evidence and Notion. The dedicated Xpot key has been provisioned; portable recovery remains pending. Confirm the package identity before any new signing setup.

## Verify website association and device trust

1. Register the dedicated Xpot upload certificate and Play App Signing certificate under their explicit roles in `android/release.config.json`, and synchronize the public list in `shared/androidTwa.ts`. `tests/android-twa.test.ts` checks these sources agree.
2. Validate the targeted tests and normal website release checks, then obtain the owner's release authorization before push/deploy.
3. After deployment, run `npm run android:check-web`. It uses only public GET requests and hides the support number. An HTTP 200 that contains the generic SPA shell is not accepted as a deletion page or Digital Asset Links response.
4. Compare the published certificate with **Play Console → App integrity → App signing key certificate**, not just the upload key. A sideloaded APK and a Play-installed app can have different signing certificates.
5. Install through internal testing and verify the app opens without a browser URL bar. A toolbar indicates unverified origin association. Confirm the actual package/certificate on the installed device.

Reference: [Android TWA quick start](https://developer.android.com/develop/ui/views/layout/webapps/guide-trusted-web-activities-version2).

## Account deletion operations

Google requires an in-app path plus a public web resource for requesting account/data deletion. Xpot's route opens its configured `XPOT_SUPPORT_WHATSAPP` with a prefilled request. The person still chooses whether to send it. No message is sent merely by opening the page, and opening WhatsApp is not reported as a completed request or deletion.

The route is available without a session, including blocked/pending users and people who uninstalled the app. Support verifies ownership using the account's contact details; never request a password or SMS code. Fulfillment remains the existing super-admin workflow and `server/accountDeletion.ts`; there is no new destructive self-service endpoint. The page describes retained accounting/inventory references, backup/CRM copies and shared Google identity accurately. Verify a real request can be received and processed with a disposable account before launch. If support is absent or unreachable, submission stays blocked.

Reference: [Google account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en).

## Data safety draft

Play Console Preview shows all 19 selected data types and their completed usage answers. The initial draft was finalized after saving review sign-in details and the adult target audience. The saved form declares encryption in transit, account creation using OAuth or username with other authentication, the public account-deletion URL, and no separate partial-data-deletion option.

| Data in the draft | Why it exists / code evidence |
| --- | --- |
| Name, email, user IDs, address, phone, other personal info | Account management, profile and access control. Seller applications require a vehicle-availability answer in `server/auth/phoneAuth.ts`, stored with application acknowledgments |
| Approximate and precise location | Required work city/region from signup. GPS supports visit check-in/out, active visit maps, and location-based prospecting in `client/src/pages/xpot/hooks/GeoProvider.tsx` and visit routes |
| Voice recordings, transcripts and notes | Visit notes; audio can be sent to configured Groq/OpenAI transcription and transcript/business context to configured OpenRouter/Gemini |
| Photos and files/documents | Private R2 business/visit files, public avatars and branding, and actual PDF artwork uploads for customer orders. See `server/lib/files.ts` and `server/customerOrders/service.ts` |
| Business contacts and other user-generated content | User-entered CRM contact details, notes, tasks, and opportunities. Visit transcripts and notes are included as user-generated content. WhatsApp support takes place in the separate WhatsApp app |
| Purchase history | Sale and physical order records persist amounts, payment method categories, payment status and paid amounts as transaction fields in `server/routes/xpot/sales.ts` |
| App interactions and in-app search history | Scan activity, lesson progress, search queries transmitted to Places, and persisted prospecting searches. See `server/routes/xpot/place-search.ts` and `shared/schema/prospecting.ts` |
| Crash logs and diagnostics | Client error reports and configured Sentry error reporting in `client/src/lib/errorReporting.ts` and `server/instrument.ts` |
| Device push subscription endpoint/keys | Optional web-push delivery; assess device/other identifiers based on actual enrollment behavior |

The draft marks name, email, user IDs, other personal info, approximate location, app interactions, crash logs and diagnostics as required. It marks the other types as optional feature data and all 19 as non-ephemeral because the relevant types have retained records or stored queries. The draft omits Other financial info and Other in-app messages.

The draft marks name, email, phone, other personal info and approximate location as shared because signup notifications send those fields to a Telegram admin group. For other relevant flows, the draft assumes providers process data on Xpot's behalf and that transfers from user-initiated Maps, AI transcription, and connected CRM actions are expected by the user. Google's exceptions depend on the recipient's role and on user expectations or consent for the transfer. [Google Play Data safety guidance](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en).

## Payments, permissions and device acceptance

Xpot records field sales and directs resellers to Stuscle for physical kits. No digital subscription checkout was found in this source review; Xtimator's Stripe/TWA purchase hiding is therefore not copied. Reassess if paid digital features are added. Reference: [Google Play Payments policy](https://support.google.com/googleplay/android-developer/answer/9858738?hl=en).

The wrapper uses Chrome for camera, audio, file selection and foreground web geolocation. Native location delegation and Play Billing are off; web-push notification delegation is on. Do not request background location, SMS inbox, contacts or broad storage permissions. Runtime behavior must be verified on a Play-installed phone:

- Google and phone sign-in, approval, relaunch/session persistence and sign-out.
- Visits-only and Tags-only accounts open their allowed home; normal browser marketing entry stays intact.
- Camera/file uploads, microphone/transcription, foreground location check-in/out and external map links.
- Notifications allowed/denied, background/closed-app receipt after opt-in, and notification click navigation.
- Hardware Back, external Google/support/store navigation, rotation policy, safe areas and poor/offline connectivity.
- Public deletion route from Settings, privacy and outside the installed app; one received/fulfilled disposable request.
- No unexpected sensitive permissions, URL bar or private information in listing screenshots.

## Reviewer access and Console checklist

The owner canceled the manual consumer-Google-account setup and requested code-first provisioning. The owner subsequently authorized the official Firebase CLI administration consent. Approval review rejected creating the reviewer in shared `skaleclub`, so the reviewer instead uses the separate project `xpot-play-review-4a3137`, with its own token audience, on the free Spark plan. Public signup and user deletion are disabled there; no billing account was attached. Its dedicated email/password identity passed normal provider login and signed-JWT verification. The password is generated and protected outside Git; it is never stored in Xpot or durable records.

The isolated `xpot-play-review` organization has one ordinary representative/member, two fictional customers, two completed visits and two demonstration stands. Its own-distribution mode closes the real wholesale checkout. No real user or customer data was copied. Eight runtime settings were saved only for this Xpot application; preview copies keep the feature disabled and omit production review identifiers. The `/api/auth/play-review` implementation was deployed at `4d44e1b913b4e6e9c4a60c25cc96b8dc9f8e4b23`; exact version readback, 39 live authentication/feature checks and a clean-session browser login passed. The catalog capability was then deployed at `709370dcfbf01afd0fbd36799067da34c7749bb8`; all 43 final checks and the visible 30-product catalog passed. App access was saved and read back with the generated credential and 483-character English directions. Optional feedback testing on Google/trusted-partner devices was left disabled. Phone and Google sign-in keep their existing primary project.

The authenticated `/api/xpot/me` response now exposes a catalog-only capability only after the existing central review-session guard passes. The reviewer can browse the normal physical catalog and published kit previews while wholesale code/ticket generation, external checkout and cart actions remain unavailable. EN/PT/ES text explains that two sample pieces are already supplied. Ordinary buyers and partner distribution retain their existing behavior. Ten independently rerun changed tests and 47 worker catalog/auth tests passed, along with TypeScript. The owner expressly authorized the existing wholesale secret to its documented destination `https://api.stuscle.com/xpot/wholesale-catalog` solely for reading products/prices; the exact configured HTTPS destination and owner repository contract were independently checked.

Reviewer JWTs must match the isolated project, exact UID, verified email and password provider, followed by an existing local binding and sole synthetic-organization membership. Review sessions are revalidated before API/OAuth actions and revoked if the feature, binding, role or isolation changes. The account cannot attach another sign-in method or use legacy phone login. No phone-test configuration or identity was changed in shared `skaleclub`.

`node scripts/provision-play-reviewer.mjs --plan` is offline. `--inspect` and `--apply` require the isolated project, verified subject and `play-review@xpot.place` email. The bounded SSH operator refuses ownership/privilege conflicts and separately reads back committed state. Its two PGlite tests cover creation, reuse, conflicts and rollback; production apply and readback passed. Store the existing app credential only in protected storage and Play Console's restricted **App access** fields. Before attesting access, test the actual sign-in journey, modules and synthetic history without the owner's session or SMS.

Reference: [Google's sign-in details requirements](https://support.google.com/googleplay/android-developer/answer/15748846).

Play Console has saved the privacy policy. The saved Ads, Advertising ID, and Government app answers are **No**, and both the Health features and Financial features answers are **None**. Target audience is saved as **18 and over**. Data safety was finalized for all 19 types. All App content gates were cleared before submission.

The **Business** category and store contact details (`support@xpot.place` and `https://xpot.place`) are published in Play Console. The saved English listing contains five 525×933 JPEGs captured from the running local app with the existing Ana demo account and fictional data in a 540×960 viewport. They cover Visits home, Sales, Customers, Tags home, and Pieces. Only the feature graphic carries the AI-assisted label. [Phone screenshots](../android/store-listing/screenshots).

The Portuguese and Latin American Spanish listings have their saved translations and inherit the English visuals. Play Console shows the inherited account trader status as **Yes**. The saved terms URL `https://xpot.place/terms` returned public HTTP 200.

The owner explicitly authorized accepting the IARC terms. The saved questionnaire returned **Brazil 12+**, **ESRB Teen**, and **PEGI Parental Guidance**, with **Users Interact** and **Shares Location** interactive elements.

The owner explicitly approved applying the **Xpot internal testers** list. Play Console readback showed the track **Active**, with the list selected and one owner account. [Internal test opt-in](https://play.google.com/apps/internaltest/4701237435366652878).

The production draft reuses the signed App Bundle from the library (version `0.1.0`, code `1`, min SDK 24, target SDK 36, Play delivery size 716 KB). Release notes are saved for EN-US, PT-BR, and ES-419. Publishing overview showed 11 pending changes after saving the draft. Brazil and the United States were saved and read back as the two targeted countries.

## Submitted state and remaining acceptance checks

Publishing overview accepted **13 changes** for review for production `0.1.0` (code `1`), Brazil and the United States, on December 1 at 21:01 EST. The observed heading was **Changes in review**; automated checks were still running, so neither human-review completion nor public availability is claimed. Managed publishing remains off. The submitted changes include the release, countries, three listings, rating, privacy, ads, target audience, Data safety, health, trader status and Business category. Sign-in instructions, Advertising ID, government and financial declarations are also saved for review. [Play Console](https://play.google.com/console/u/0/developers/9003252933054961379/app/4975931536316650085/publishing).

- Follow Google automatic checks and subsequent review to publication if that later endpoint is requested; preserve the reviewer identity, fixtures and restricted credential.
- Play-installed origin trust and physical-device acceptance remain unverified: no Android device was connected. GPS/NFC hardware behavior is not claimed from browser/API tests.
- Complete portable signing-key recovery and a disposable support-assisted deletion request. Existing mail delivery/authentication and the public deletion path passed their recorded checks.

The owner does not need to choose or type a reviewer password for supported code/API operations. The existing DPAPI credential was transferred using ephemeral RSA-OAEP encryption and decrypted only in the browser-control runtime for the legitimate app login and restricted Play field. No plaintext secret was logged or committed. The system clipboard used by an earlier transfer attempt was explicitly cleared through a local browser button. The reusable release skill now records this browser-only method, isolated authentication and full ordinary-feature coverage.

The initial 16:30 estimate moved to the manual handoff at approximately 17:15 local time after two browser file-dialog/export stalls and the additional privacy disclosure release. The local development server was stopped, with no process listening on port 2110. No CSV export was confirmed; persisted Data safety answers were verified by reopening the form instead. Documentation-only commits may follow the runtime SHA without another website deployment.

The final submission was observed at 21:01 EST after isolated Firebase provisioning, the catalog coverage correction, two gated website releases and intermittent browser-helper failures. The final 21:05 estimate was met for submission; documentation followed.
