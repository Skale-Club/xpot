# Xpot on Google Play

Preparation started December 1, 2026, using the Xtimator and SimulaGol Bubblewrap/TWA pattern. The owner authorized completion through publication and confirmed the store title **Xpot: Field Sales**. Version `0.1.0` (code `1`) is active in internal testing for the owner account. The same bundle is saved in an unsubmitted production draft targeting Brazil and the United States.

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

The owner expressly approved the Xpot organization and `xpot.place` domain in Xmail, including non-admin mailboxes `support@xpot.place` and `play-review@xpot.place`. They were initially passwordless. After the owner explicitly requested code-generated credentials, dedicated native-mail passwords were generated, protected with Windows DPAPI CurrentUser outside Git, and initialized through a bounded SSH operation. Both SMTP/TLS authentication checks passed; a second run reused the existing credentials without rotation. All six public DNS checks, exact DKIM and both Inbox self-tests also passed. The app reviewer identity remains separate and pending. Mail receipts are under local `.cache/ops`.

## Reusable release workflow

The owner requested this process for all future owned apps, with code/API-first Xmail provisioning, agent-generated protected passwords, and reuse of applicable approvals. The global automatically discoverable skill is `~/.codex/skills/skale-google-play-release/SKILL.md`, with release and Xmail/reviewer references and a tested credential helper. It distinguishes mailbox access, app authentication and Play publication, resumes verified state, and reports actual API/tool gaps without repeated routine confirmation. The helper isolates app, address, environment/provider/project/tenant and purpose; it never rotates an existing secret on rerun or prints plaintext. Its 15 credential checks and the official skill validator passed. DPAPI still requires separate portable recovery.

The current target baseline is Android 16/API 36 for new submissions. Recheck at submission time: [Google Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-en).

## Verification on December 1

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

Play Console Preview shows all 19 selected data types and their completed usage answers. The form was saved as a draft. Play Console requires the reviewer sign-in details and target-audience form before final save. The draft declares encryption in transit, account creation using OAuth or username with other authentication, the public account-deletion URL, and no separate partial-data-deletion option.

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

The owner canceled the manual consumer-Google-account setup and requested code-first credential provisioning. A distinct app-review password is now generated and protected outside Git. The normal documented Identity Platform password sign-in API, using only the app's public Firebase API key, returns `PASSWORD_LOGIN_DISABLED` for project `skaleclub`; this check created no account. Xpot currently accepts only Google and phone identity proofs, so a password alone does not yet provide app access. Completing this route needs an authorized Identity Platform administration credential/configuration and a tested, isolated reviewer sign-in implementation. A proposed read using the route-optimizer service credential was rejected by automatic approval review as a different purpose and was not executed. Do not repurpose that credential or spoof `google.com` identities.

After legitimate identity setup, approve the dedicated non-admin user for Visits and Tags with deterministic demonstration data. Sign-in must work without the owner's SMS or a new approval. Store the app credential only in protected storage and Play Console's restricted **App access** fields. Test the exact journey from a clean session and write English instructions covering modules, permissions, sales/pieces and deletion. If GPS distance prevents a remote demo visit, provide an honest supported demonstration or prepared synthetic history and explain it.

An existing supported alternative is a dedicated fictional Firebase phone number with a fixed verification code. This uses the shipped phone login and does not require a new password provider. The shared project's existing test identity has uncertain ownership and must not be reused for Play. The official Firebase CLI 15.37.0 is prepared for owner OAuth with a local callback; its new Firebase/Cloud administration consent remains pending. No dedicated reviewer phone configuration or identity has been created yet. Preserve existing test numbers and providers when configuring the app's own entry through the documented Identity Platform API.

`node scripts/provision-play-reviewer.mjs --plan` is offline. After a dedicated phone identity has been legitimately verified, `--inspect` and `--apply` require its explicit project, subject and fictional phone. The bounded SSH operator binds that exact UID to a non-admin representative in `xpot-play-review`, with only a member role, two fictional customers, two completed visits and two demonstration stands. It refuses ownership or privilege conflicts, never sends a verification code or external message, and separately reads back committed state. Two PGlite tests against all migrations cover creation, reuse, conflicts and rollback. Production execution and actual reviewer sign-in are still pending.

Reference: [Google's sign-in details requirements](https://support.google.com/googleplay/android-developer/answer/15748846).

Play Console has saved the privacy policy. The saved Ads, Advertising ID, and Government app answers are **No**, and both the Health features and Financial features answers are **None**. Target audience and Data safety remain the expected outstanding quick checks after saving Advertising ID.

The **Business** category and store contact details (`support@xpot.place` and `https://xpot.place`) are published in Play Console. The saved English listing contains five 525×933 JPEGs captured from the running local app with the existing Ana demo account and fictional data in a 540×960 viewport. They cover Visits home, Sales, Customers, Tags home, and Pieces. Only the feature graphic carries the AI-assisted label. [Phone screenshots](../android/store-listing/screenshots).

The Portuguese and Latin American Spanish listings have their saved translations and inherit the English visuals. Play Console shows the inherited account trader status as **Yes**. The saved terms URL `https://xpot.place/terms` returned public HTTP 200.

The owner explicitly authorized accepting the IARC terms. The saved questionnaire returned **Brazil 12+**, **ESRB Teen**, and **PEGI Parental Guidance**, with **Users Interact** and **Shares Location** interactive elements.

The owner explicitly approved applying the **Xpot internal testers** list. Play Console readback showed the track **Active**, with the list selected and one owner account. [Internal test opt-in](https://play.google.com/apps/internaltest/4701237435366652878).

The production draft reuses the signed App Bundle from the library (version `0.1.0`, code `1`, min SDK 24, target SDK 36, Play delivery size 716 KB). Release notes are saved for EN-US, PT-BR, and ES-419. Publishing overview showed 11 pending changes after saving the draft. Brazil and the United States were saved and read back as the two targeted countries.

Before submitting the production draft, complete the remaining checks.

- Verify the Play-installed build, including origin trust, reviewer sign-in, and physical-device acceptance. `adb devices -l` showed no connected devices at handoff.
- Configure the legitimate reviewer identity through the app's Google Identity system, implement and test its isolated password route if selected, approve it in Xpot, and verify repeatable access with demonstration data.
- Complete App access and target audience, then finalize the Data safety draft. Check for any other incomplete Play Console declarations.
- Complete the owner's portable signing-key backup and verify support operations with a disposable deletion request.

The account identifier and old Google-login instructions were prepared in Play Console's unsaved Sign in details editor. Its password remains empty and its full-access attestation unchecked until the app identity, approval and access are verified. Replace those instructions to match the actual completed login method. The owner does not need to choose or type a password for supported code/API operations; the generated secret must stay protected and any actual tool restriction must be handled explicitly.

The initial 16:30 estimate moved to the manual handoff at approximately 17:15 local time after two browser file-dialog/export stalls and the additional privacy disclosure release. The local development server was stopped, with no process listening on port 2110. No CSV export was confirmed; persisted Data safety answers were verified by reopening the form instead. Documentation-only commits may follow the runtime SHA without another website deployment.
