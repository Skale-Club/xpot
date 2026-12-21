import { ANDROID_TWA_ORIGIN, ANDROID_TWA_PACKAGE_NAME, ANDROID_TWA_START_PATH } from "../shared/androidTwa.js";
import { publicSeoMetadata } from "../shared/seo.js";

// Read-only release gate. This never starts an app, opens a database or submits to Play.
const args = process.argv.slice(2);
if (args.length > 1) throw new Error("Usage: npm run android:check-web -- [https://origin]");
const origin = new URL(args[0] ?? ANDROID_TWA_ORIGIN);
if (origin.protocol !== "https:" || origin.username || origin.password || origin.pathname !== "/" || origin.search || origin.hash) {
  throw new Error("Supply an HTTPS origin without credentials, path, query or fragment.");
}

let failures = 0;
function check(ok: boolean, description: string) {
  console.log(`${ok ? "PASS" : "FAIL"} ${description}`);
  if (!ok) failures++;
}
async function get(path: string, type: "json" | "html") {
  try {
    const response = await fetch(new URL(path, origin), { redirect: "manual", signal: AbortSignal.timeout(15_000) });
    const valid = response.status === 200 && (response.headers.get("content-type") ?? "").includes(type === "json" ? "json" : "text/html");
    check(valid, `${path}: public HTTP 200 ${type}, without redirect`);
    if (!valid) return null;
    return type === "json" ? await response.json() : await response.text();
  } catch {
    check(false, `${path}: request failed or exceeded 15 seconds`);
    return null;
  }
}

async function main() {
  console.log(`Checking ${origin.origin} for ${ANDROID_TWA_PACKAGE_NAME}`);
  const statements = await get("/.well-known/assetlinks.json", "json");
  if (statements) {
    const linked = Array.isArray(statements) && statements.some((statement) =>
      statement?.relation?.includes("delegate_permission/common.handle_all_urls") &&
      statement?.target?.namespace === "android_app" &&
      statement?.target?.package_name === ANDROID_TWA_PACKAGE_NAME &&
      Array.isArray(statement?.target?.sha256_cert_fingerprints) &&
      statement.target.sha256_cert_fingerprints.some((value: unknown) => typeof value === "string" && /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(value)));
    check(Boolean(linked), "Digital Asset Links contains a real Xpot signing certificate (compare it with Play App Signing manually)");
  }
  const manifest = await get("/api/branding/manifest.webmanifest", "json");
  if (manifest) {
    check(manifest.id === "/" && manifest.start_url === ANDROID_TWA_START_PATH && manifest.scope === "/" && manifest.display === "standalone", "PWA identity, workspace launch and scope match Android");
    check(Array.isArray(manifest.icons) && ["any", "maskable"].every((purpose) => manifest.icons.some((icon: { purpose?: string; sizes?: string; type?: string }) => icon.purpose === purpose && icon.sizes === "512x512" && icon.type === "image/png")), "PWA supplies 512px standard and maskable PNG icons");
  }
  for (const path of ["/privacy", "/delete-account"]) {
    const html = await get(path, "html");
    if (typeof html === "string") {
      const metadata = publicSeoMetadata(path === "/privacy" ? "privacy" : "delete-account", "en");
      check(html.includes(metadata.canonical) && html.includes(metadata.title), `${path}: route-specific public metadata (not a generic SPA fallback)`);
    }
  }
  const auth = await get("/api/auth/phone/config", "json");
  if (auth) {
    check(typeof auth.supportWhatsapp === "string" && /^\+?[1-9]\d{6,14}$/.test(auth.supportWhatsapp), "Account deletion has a configured public support channel (value hidden)");
  }
  console.log("Manual gates remain: Play signing certificate match, reviewer access, Data safety, real screenshots and an installed Android device check.");
  process.exitCode = failures ? 1 : 0;
}

main().catch(() => {
  console.error("Release web checks could not complete.");
  process.exitCode = 1;
});
