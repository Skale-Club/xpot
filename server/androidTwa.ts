import { Router } from "express";
import { buildAssetLinks } from "#shared/androidTwa.js";

/** Mount before authentication and the SPA fallback: Android needs public JSON, including when signed out. */
export function createAndroidTwaRouter() {
  const router = Router();
  router.get("/.well-known/assetlinks.json", (_req, res) => {
    res.set("Cache-Control", "public, max-age=300");
    res.json(buildAssetLinks());
  });
  return router;
}
