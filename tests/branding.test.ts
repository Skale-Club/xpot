import express from "express";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

const getAppBranding = vi.fn();
vi.mock("../server/storage.js", () => ({ storage: { getAppBranding } }));

const { createBrandingPublicRouter, manifestIcons } = await import("../server/routes/xpot/branding.js");

describe("manifest icons", () => {
  it("declare the static PWA icons, with separate any and maskable entries", () => {
    const icons = manifestIcons();
    expect(icons.every((i) => i.type === "image/png" && i.src.startsWith("/pwa/"))).toBe(true);
    expect(icons.filter((i) => i.purpose === "any").map((i) => i.sizes)).toEqual(["192x192", "512x512"]);
    expect(icons.filter((i) => i.purpose === "maskable").map((i) => i.sizes)).toEqual(["192x192", "512x512"]);
  });
});

async function requestLogo(path = "/logo") {
  const app = express();
  app.use("/api/branding", createBrandingPublicRouter());

  return new Promise<Response>((resolve, reject) => {
    const server = app.listen(0, async () => {
      const { port } = server.address() as { port: number };
      try {
        resolve(await fetch(`http://127.0.0.1:${port}/api/branding${path}`, { redirect: "manual" }));
      } catch (error) {
        reject(error);
      } finally {
        server.close();
      }
    });
  });
}

describe("public branding logo", () => {
  afterEach(() => vi.restoreAllMocks());

  it("redirects to the horizontal logo configured by the super admin", async () => {
    getAppBranding.mockResolvedValue({ logoUrl: "https://cdn.example.test/xpot.svg" });

    const response = await requestLogo();

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://cdn.example.test/xpot.svg");
  });

  it("uses the built-in horizontal logo when branding storage is unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    getAppBranding.mockRejectedValue(new Error("database unavailable"));

    const response = await requestLogo();

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/xpot-logo.svg");
  });
});

it("keeps the Android manifest snapshot aligned with the actual PWA launch contract", async () => {
  const snapshot = JSON.parse(readFileSync(new URL("../android/web-manifest.json", import.meta.url), "utf8"));
  getAppBranding.mockResolvedValue({});
  const response = await requestLogo("/manifest.webmanifest");
  expect(response.status).toBe(200);
  const manifest = await response.json();
  for (const field of ["id", "start_url", "scope", "display", "orientation", "name", "short_name", "theme_color", "background_color"]) {
    expect(snapshot[field], field).toBe(manifest[field]);
  }
  expect(manifest.icons).toEqual(expect.arrayContaining(snapshot.icons));
});
