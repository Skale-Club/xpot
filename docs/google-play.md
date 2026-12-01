# Xpot on Google Play

Preparation started December 1, 2026, using the Xtimator and SimulaGol Bubblewrap/TWA pattern. The owner subsequently authorized completion through publication and confirmed the legal declarations and store title **Xpot: Field Sales**. The first signed build is published in internal testing; public production submission remains in progress.

## Release identity and status

| Item | Prepared value / observed state |
| --- | --- |
| Architecture | Trusted Web Activity using the existing HTTPS PWA; Chrome supplies the web runtime |
| Package | `com.xpot.app`, confirmed and registered in Play Console; app id `4975931536316650085` |
| Origin and launch | `https://xpot.place/dashboard`; PWA id `/`, scope `/` preserved |
| Android baseline | Min SDK 24, compile/target SDK 36; Bubblewrap Core 1.27.0 |
| Local Android project | Generated from tracked inputs into ignored `.cache/android/project`; signed artifacts in `.cache/android/signed` |
| Domain association | Public `/.well-known/assetlinks.json` includes the dedicated upload certificate and all three Play Console SHA-256 signing fingerprints; website release pending |
| Account deletion | Public `/delete-account`, `/pt/delete-account`, `/es/delete-account`; linked from Settings and privacy. Support-assisted requests, fulfilled through the existing admin deletion workflow |
| Store listing | EN/PT/ES copy, opaque 512px icon and three 1024×500 feature graphics in `android/store-listing/`; real release screenshots still required |
| Console / signing | RSA-4096 dedicated Xpot upload key outside Git, generated password protected with Windows DPAPI CurrentUser. Signed AAB/APK verification and bundletool validation pass. Version `0.1.0`/code 1 is available in internal testing (no testers selected yet). Portable key/password backup remains the owner's responsibility |

Signing and Console evidence: `docs/evidence/google-play-preparation-2026-12-01/signed-release.json`. The Console's **Copy all SHA-256 certificate fingerprints** supplied three Play signing certificates (current classical/post-quantum and previous); all are included alongside the upload certificate to cover installations signed by either generation. No signing-key rotation or protection setting was changed by this work.

The owner separately approved provisioning the Xpot organization/domain and passwordless non-admin support/reviewer mailboxes in Xmail after automatic approval review requested narrower authorization. Both mailboxes and six folders each were created in one bounded transaction; public DNS validation and Google reviewer identity remain in progress. No outreach or mailbox passwords were created.

The current target baseline is Android 16/API 36 for new submissions. Recheck at submission time: [Google Play target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en-en).

## Local verification on December 1

- Generated and compiled the unsigned Android release: 45 Gradle tasks passed in 1 minute 13 seconds, one worker and 768 MB heap. Bundletool 1.18.3 validates the AAB; packaged identity is `com.xpot.app`, version `0.1.0`/code 1, min/target SDK 24/36.
- The AAB and APK are unsigned and cannot be uploaded/installed as a release until signed. The packaged manifest requests notification permission and its internal receiver signature permission, without background location, SMS, contacts or broad storage permissions.
- 44 focused Vitest tests and 8 Android preparation tests pass; TypeScript and the complete production website build pass. Existing Vite large-chunk and build-script Node deprecation warnings remain.
- Public readback confirms the existing manifest, privacy page and configured support channel. Digital Asset Links and the new account deletion page are not deployed. No real WhatsApp request, account deletion, device acceptance, signing or Console submission was performed.
- Evidence and artifact SHA-256 hashes: [preparation receipt](evidence/google-play-preparation-2026-12-01/preparation.json). The generated binaries remain under ignored `.cache/android/project/app/build/outputs/`.

## Reproduce the Android project

```powershell
npm run android:check
npm run android:test
npm run android:inputs -- --out .cache/android/inputs
npm run android:generate -- --out .cache/android/project
```

Output directories must be new: the scripts refuse to overwrite previous projects or artifacts. Android inputs are tracked under `android/`; generated Gradle files, keys and binaries are not source. See [Android packaging](../android/README.md) for the pinned Bubblewrap dependency, toolchain and signing commands. The generator consumes local icons and a manifest snapshot, so it does not need a web server, a database, an account or production configuration. It retains public HTTPS launch/icon URLs in the generated manifest.

Do not reuse another app's package, key or fingerprints. Signing passwords belong in a terminal prompt/password manager, never chat, source, command arguments, evidence or Notion. A dedicated Xpot key and its backup must be arranged before signing. Confirm the package name first.

## Publish the website association before testing trust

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

## Data safety preparation

The following is a code inventory for completing the actual Console form, not a submitted declaration. Data processed by the first-party website and its integrations remains relevant when packaged as a TWA. Complete purpose, optional/required, retention, sharing/service-provider and ephemeral-processing choices from the actual release configuration; do not answer “no data collected” just because the Android wrapper is small.

| Data to review | Why it exists / code evidence |
| --- | --- |
| Name, email, phone, profile photo, account identifiers | Google/phone login, profile, access control; `server/auth/`, profile routes |
| Precise location | Visit check-in/out, active visit/map position, location-based prospecting; inspect `client/src/pages/xpot/hooks/GeoProvider.tsx` and visit routes. No background-location feature is requested by this wrapper |
| Voice recordings, transcripts and notes | Visit notes; audio can be sent to configured Groq/OpenAI transcription and transcript/business context to configured OpenRouter/Gemini |
| Photos and other uploaded business content | Private R2 business/visit files; public avatars and branding; `server/lib/files.ts` |
| Business contacts, messages, tasks and opportunities | User-entered work records, CRM synchronization and customer panel; check enabled module scope |
| Sales and order/purchase history | Sales/consignment records and physical kit orders. Payment-method recording is not payment-card processing |
| App interactions, device/browser info and diagnostics | QR/NFC scan statistics, client error reports and configured Sentry error reporting; `server/tags/`, `client/src/lib/errorReporting.ts`, `server/instrument.ts` |
| Device push subscription endpoint/keys | Optional web-push delivery; assess device/other identifiers based on actual enrollment behavior |

Review Google Identity Platform, Hetzner/Coolify, Cloudflare R2, configured AI providers, maps/tile services, Xphere/legacy CRM, notifications and Sentry against the actual production integrations. No advertising SDK was found in this preparation. Do not claim all external transfers are excluded from “sharing” without checking Google's service-provider definitions and contracts. Reference: [Data safety form guidance](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en).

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

Prepare a dedicated Google review identity, preapproved with Visits and Tags and deterministic demonstration data. The existing production sign-in must work without waiting for the owner's SMS/approval. Store credentials only in Play Console's restricted **App access** fields and the password manager. Test the exact sign-in journey without the owner's session; never enable a development-auth bypass in production. Include English instructions covering login, modules, route/visit permission handling, sales/pieces and deletion. If a GPS distance rule prevents a remote reviewer from completing a demo visit, provide an honest review path through seeded visit history or supported demonstrations and explain it; do not forge device location.

Reference: [Google's sign-in details requirements](https://support.google.com/googleplay/android-developer/answer/15748846).

Before any submission, complete all of these:

- Confirm app/package identity and a monitored support email; no new mailbox is provisioned here.
- Dedicated upload key, secure backup, signed AAB/APK, certificate verification and Play App Signing enrollment.
- Actual public website release and both role-specific fingerprints passing the public/device checks.
- Real demonstration screenshots and approved store copy/graphics.
- Privacy policy, Data safety, account deletion, ads, target audience and content-rating questionnaires, plus any other declarations shown by the Console. Rating is questionnaire-derived, not guessed from the business audience.
- Repeatable review access and physical acceptance described above.
- Confirm countries explicitly, including the owner's United States access; retain any existing countries. The SimulaGol Brazil-only visibility incident is not a pattern to repeat.
- Run the mandatory webhook/security launch checks if any inbound integration is enabled; this preparation does not certify production webhook configuration or send live test events.
- Owner authorization for pushing/releasing the website and for uploading/submitting Play changes. This task has made neither external release.
