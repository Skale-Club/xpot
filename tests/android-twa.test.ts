import express from "express";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { ANDROID_TWA_PACKAGE_NAME, buildAssetLinks, isAndroidTwaReferrer } from "../shared/androidTwa.js";
import { createAndroidTwaRouter } from "../server/androidTwa.js";
import { isStandaloneDisplay } from "../client/src/lib/pwa.js";

describe("Android origin verification", () => {
  it("grants no trust when no real certificates are supplied", () => {
    expect(buildAssetLinks([])).toEqual([]);
    expect(buildAssetLinks(["", "placeholder", "AA:BB"])).toEqual([]);
  });

  it("normalizes and deduplicates valid SHA-256 fingerprints", () => {
    const fingerprint = Array(32).fill("AB").join(":");
    const result = buildAssetLinks([` ${fingerprint.toLowerCase()} `, fingerprint, "bad"]);
    expect(result).toEqual([{
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: ANDROID_TWA_PACKAGE_NAME, sha256_cert_fingerprints: [fingerprint] },
    }]);
  });

  it("keeps native packaging and public domain certificates in sync", () => {
    const config = JSON.parse(readFileSync(new URL("../android/release.config.json", import.meta.url), "utf8"));
    expect(config.packageId).toBe(ANDROID_TWA_PACKAGE_NAME);
    expect(config.siteOrigin).toBe("https://xpot.place");
    expect(buildAssetLinks([...config.certificateRoles.upload, ...config.certificateRoles.playAppSigning])).toEqual(buildAssetLinks());
  });

  it("serves public JSON before a downstream login guard or HTML fallback", async () => {
    const app = express();
    app.use(createAndroidTwaRouter());
    app.use((_req, res) => res.status(401).send("Sign in"));
    const server = app.listen(0);
    try {
      const port = (server.address() as { port: number }).port;
      const response = await fetch(`http://127.0.0.1:${port}/.well-known/assetlinks.json`, { redirect: "manual" });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("application/json");
      expect(response.headers.get("cache-control")).toBe("public, max-age=300");
      expect(response.headers.get("location")).toBeNull();
      expect(await response.json()).toEqual(buildAssetLinks());
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });
});

describe("Android installed-app display hint", () => {
  it("recognizes the TWA launch when display-mode media queries do not match", () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }), navigator: {} });
    try {
      vi.stubGlobal("document", { referrer: `android-app://${ANDROID_TWA_PACKAGE_NAME}` });
      expect(isStandaloneDisplay()).toBe(true);
      vi.stubGlobal("document", { referrer: "https://xpot.place/" });
      expect(isStandaloneDisplay()).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("accepts only Xpot's android-app referrer", () => {
    expect(isAndroidTwaReferrer(`android-app://${ANDROID_TWA_PACKAGE_NAME}`)).toBe(true);
    expect(isAndroidTwaReferrer(`android-app://${ANDROID_TWA_PACKAGE_NAME}/`)).toBe(true);
    for (const value of ["", "invalid", "android-app://com.xtimator.app", "android-app://com.xpot.app.evil", "https://com.xpot.app", "android-app://user@com.xpot.app", "android-app://com.xpot.app:80"]) {
      expect(isAndroidTwaReferrer(value)).toBe(false);
    }
  });
});
