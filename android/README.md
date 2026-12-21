# Xpot Android packaging

The Bubblewrap Trusted Web Activity opens `https://xpot.place/dashboard` under the package `com.xpot.app`. It uses API 24 and later, with compile and target API 36. Android delegates Web Push notifications to the wrapper. Device acceptance covers the permission prompt, receipt and notification tap. The wrapper uses Chrome for Xpot's web experience.

## Generate an unsigned project

Use Node.js 22.18 or later, Bubblewrap CLI and Core 1.27.0, JDK 17 and Android SDK Platform 36. The checked-in `web-manifest.json` captures Xpot's default app name, colors, start path and 512px regular and maskable icon entries. Update it alongside changes to the corresponding fields in `server/routes/xpot/branding.ts`. The generator reads the PNGs from `client/public/pwa`. Generation uses checked-in inputs and installed tooling. The generated app keeps the production URLs for the manifest and icons.

From the repository root, run these commands in PowerShell. The generator finds a project-local Core installation or the standard Windows global CLI installation. For another npm layout, set `BUBBLEWRAP_CORE_DIR` to the directory containing Core's `package.json` and `dist`.

```powershell
node --test android/preparation.test.mjs
node android/prepare.mjs check
node android/generate-project.mjs --out .cache/android/project
```

The generator requires a new destination and writes `twa-manifest.json` and `generation-report.json` beside the Gradle project. The report records the generated package, launcher path, SDK and version. To generate inputs only, run `node android/prepare.mjs generate --out .cache/android/inputs`.

To compile the unsigned AAB and APK, point `JAVA_HOME` and `ANDROID_HOME` at the JDK and SDK. A first Gradle build may download dependencies. Run from the generated project directory. If Windows cannot find `gradlew.bat` through `cmd`, clear `NoDefaultCurrentDirectoryInExePath` for the build shell.

```powershell
./gradlew.bat --no-daemon --max-workers=1 '-Dorg.gradle.jvmargs=-Xmx768m -Dfile.encoding=UTF-8' :app:bundleRelease :app:assembleRelease
```

Gradle writes `app/build/outputs/bundle/release/app-release.aab` and `app/build/outputs/apk/release/app-release-unsigned.apk`. Keep generated projects and binaries in ignored or external folders. Update `appVersionCode` to a number greater than every previous Play release before generating an update.

## Sign with the Xpot upload key

Use PowerShell 7, Bubblewrap's local JDK/SDK configuration, SDK Build Tools 36.1.0 and bundletool 1.18.3. The owner provisions a dedicated PKCS12 Xpot upload key, with alias `upload`, outside the repository and backs it up with its password. Before signing the first build, inspect its public certificate with the JDK's `keytool`. Enter the password in `keytool`'s prompt and copy only the certificate's SHA-256 into the `upload` array in `release.config.json`.

```powershell
keytool -list -v -storetype PKCS12 -keystore 'C:/path/to/xpot-upload.p12' -alias upload
```

Supply the existing key path and bundletool path at the terminal. The signing script builds the unsigned artifacts, checks the bundle identity and prompts securely for the keystore password. It requires a matching upload certificate before producing the verified signed artifacts and receipt. It passes the password to signing tools through their process environment.

```powershell
./android/build-signed.ps1 -Keystore 'C:/path/to/xpot-upload.p12' -BundletoolJar 'C:/path/to/bundletool-all-1.18.3.jar'
```

The default destination is `.cache/android/signed`. `-ProjectDir` selects a generated project and `-OutputDir` selects a new signing destination. `signed-release.json` records the bundle/APK hashes and the public Xpot upload certificate SHA-256.

For an explicitly authorized new Xpot key, `./android/provision-upload-key.ps1` creates a dedicated RSA-4096 PKCS12 key under `~/.android-keys/xpot-upload/`, with a cryptographically random password protected by Windows DPAPI CurrentUser. It refuses existing directories and repository paths. After registering the returned public fingerprint, pass `-ProtectedPasswordFile ~/.android-keys/xpot-upload/password.dpapi` to the signing script to use that protected password without printing it. DPAPI depends on the Windows profile and is not a portable vault backup; preserve the key and arrange a portable password-manager backup deliberately.

## Verify the domain association

1. Compare `uploadCertificateSha256` in `signed-release.json` with the `upload` fingerprint in `release.config.json`.
2. After enrolling the app in Play App Signing, copy the SHA-256 of the **App signing key certificate** from Play Console's App integrity page into the `playAppSigning` array.
3. Update `ANDROID_TWA_SHA256_FINGERPRINTS` in `shared/androidTwa.ts` with the same public values in upload-then-Play order. `node --test android/preparation.test.mjs` checks agreement with the web route. The inputs command also produces an `assetlinks.json` preview when certificates are configured.
4. Verify that `https://xpot.place/.well-known/assetlinks.json` returns HTTP 200 with JSON on the launch origin. Verify the package and certificates, then install via Play internal testing and confirm the app opens without a browser address bar. A sideloaded APK tests the upload certificate. A Play-installed build tests the Play App Signing certificate.
