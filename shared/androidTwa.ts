/** Public Android identity. Confirm the package before the first Play upload; it is permanent after publication. */
export const ANDROID_TWA_PACKAGE_NAME = "com.xpot.app";
export const ANDROID_TWA_ORIGIN = "https://xpot.place";
export const ANDROID_TWA_START_PATH = "/dashboard";

/**
 * Add the Xpot Play App Signing certificate and the Xpot upload certificate here.
 * Fingerprints are public, unlike keystores/passwords. An empty list deliberately
 * grants no Android app control of this origin until real certificates exist.
 */
export const ANDROID_TWA_SHA256_FINGERPRINTS: readonly string[] = [
  // Dedicated Xpot upload certificate, followed by Play Console's current/previous signing certificates.
  "A5:65:33:B3:3B:5F:BF:69:D7:1D:3B:A9:7F:D3:0B:14:DF:AA:B7:10:D1:0B:B5:5C:6F:F2:16:E6:40:F2:91:CC",
  "75:20:C9:59:4C:90:B3:41:3D:7A:8D:18:F7:D2:FF:E8:52:FD:58:47:9F:25:A0:FE:45:77:E7:E7:BC:2B:DA:22",
  "CB:32:B8:34:C3:83:58:68:3E:B5:AC:1D:46:E0:32:EB:76:A2:B9:E1:C3:CD:C0:AF:9B:3D:7A:F7:54:63:78:F4",
  "00:89:D8:25:DF:AB:14:71:DA:9B:C6:08:51:3D:4F:4E:88:1A:32:E7:97:58:87:2F:D2:87:0B:C6:F4:63:35:24",
];

export function buildAssetLinks(fingerprints: readonly string[] = ANDROID_TWA_SHA256_FINGERPRINTS) {
  const valid = Array.from(new Set(fingerprints.map((value) => value.trim().toUpperCase())))
    .filter((value) => /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(value));
  if (!valid.length) return [];
  return [{
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: ANDROID_TWA_PACKAGE_NAME,
      sha256_cert_fingerprints: valid,
    },
  }];
}

/** Chrome supplies this referrer for an Android TWA launch. It is a display hint, never authorization. */
export function isAndroidTwaReferrer(referrer: string): boolean {
  try {
    const url = new URL(referrer);
    return url.protocol === "android-app:" && url.hostname === ANDROID_TWA_PACKAGE_NAME && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}
