import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  ANDROID_TWA_ORIGIN, ANDROID_TWA_PACKAGE_NAME, ANDROID_TWA_START_PATH, buildAssetLinks,
} from '../shared/androidTwa.ts';
import { assetLinks, loadInputs, readJson, root, twaManifest, validateConfig } from './lib.mjs';

const { config, web } = loadInputs();
const upload = Array(32).fill('A1').join(':');
const play = Array(32).fill('B2').join(':');

test('wrapper identity, launch path and association agree with the web app', () => {
  const manifest = twaManifest(config, web);
  assert.equal(manifest.packageId, ANDROID_TWA_PACKAGE_NAME);
  assert.equal(`https://${manifest.host}`, ANDROID_TWA_ORIGIN);
  assert.equal(manifest.startUrl, ANDROID_TWA_START_PATH);
  assert.equal(manifest.webManifestUrl, `${ANDROID_TWA_ORIGIN}/api/branding/manifest.webmanifest`);
  assert.equal(manifest.iconUrl, `${ANDROID_TWA_ORIGIN}/pwa/icon-512.png`);
  assert.equal(manifest.maskableIconUrl, `${ANDROID_TWA_ORIGIN}/pwa/icon-maskable-512.png`);
  assert.equal(manifest.minSdkVersion, 24);
  assert.equal(manifest.enableNotifications, true);
  assert.deepEqual(manifest.additionalTrustedOrigins, []);
  assert.deepEqual(manifest.signingKey, { path: '', alias: 'upload' });
  assert.deepEqual(assetLinks(config), buildAssetLinks());
});

test('certificate roles produce an empty or deduplicated public association', () => {
  const pending = { ...config, certificateRoles: { upload: [], playAppSigning: [] } };
  assert.deepEqual(assetLinks(pending), []);
  const configured = { ...config, certificateRoles: { upload: [upload.toLowerCase(), upload], playAppSigning: [play] } };
  assert.deepEqual(assetLinks(configured), buildAssetLinks([upload, play]));
  assert.throws(() => assetLinks({ ...configured, certificateRoles: { upload: ['A1'], playAppSigning: [] } }), /Invalid SHA-256/);
});

test('rejects a different wrapper identity, malformed SDK and unsafe icon references', () => {
  for (const overrides of [
    { packageId: 'com.example.app' }, { siteOrigin: 'https://xpot.place/' },
    { manifestPath: '/unrelated.webmanifest' }, { targetSdkVersion: 35 }, { minSdkVersion: 21 },
    { appVersionCode: 0 }, { appVersionName: 'invalid' },
  ]) assert.throws(() => validateConfig({ ...config, ...overrides }));

  assert.throws(() => twaManifest(config, { ...web, start_url: '//example.com' }), /start URL/);
  assert.throws(() => twaManifest(config, { ...web, icons: [...web.icons.slice(0, 1)] }), /maskable PNG/);
  assert.throws(() => twaManifest(config, { ...web, icons: [
    { ...web.icons[0], src: '/pwa/../other.png' }, web.icons[1],
  ] }), /local 512px any PNG/);
});

test('release configuration rejects extra signing fields', () => {
  assert.throws(() => validateConfig({ ...config, signingKey: { path: 'fixture.p12' } }), /only public metadata/);
  assert.throws(() => validateConfig({ ...config, password: 'test-fixture' }), /only public metadata/);
  assert.throws(() => validateConfig({ ...config, certificateRoles: {
    ...config.certificateRoles, keystore: 'fixture.p12',
  } }), /only the public upload and Play App Signing/);
});

test('preparation writes to a new directory and omits the association when certificates are pending', (t) => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'xpot-android-'));
  t.after(() => fs.rmSync(work, { recursive: true }));
  const destination = path.join(work, 'inputs');
  const configPath = path.join(work, 'release.config.json');
  fs.writeFileSync(configPath, JSON.stringify({ ...config, certificateRoles: { upload: [], playAppSigning: [] } }));
  const run = () => spawnSync(process.execPath, [path.join(root, 'android/prepare.mjs'), 'generate',
    '--out', destination, '--config', configPath], { encoding: 'utf8' });
  const generated = run();
  assert.equal(generated.status, 0, generated.stderr);
  assert.deepEqual(fs.readdirSync(destination).sort(), ['readiness.json', 'twa-manifest.json']);
  const report = readJson(path.join(destination, 'readiness.json'));
  assert.equal(report.releaseReady, false);
  assert.deepEqual(report.missingCertificates, ['upload', 'playAppSigning']);
  const before = fs.readFileSync(path.join(destination, 'twa-manifest.json'), 'utf8');
  fs.writeFileSync(configPath, JSON.stringify({ ...config, appVersionCode: config.appVersionCode + 1 }));
  const existing = run();
  assert.equal(existing.status, 1);
  assert.match(existing.stderr, /Output already exists/);
  assert.equal(fs.readFileSync(path.join(destination, 'twa-manifest.json'), 'utf8'), before);
  const generator = spawnSync(process.execPath, [path.join(root, 'android/generate-project.mjs'),
    '--out', destination], { encoding: 'utf8' });
  assert.equal(generator.status, 1);
  assert.match(generator.stderr, /Output already exists/);
  assert.equal(fs.readFileSync(path.join(destination, 'twa-manifest.json'), 'utf8'), before);
});

for (const locale of ['en-US', 'pt-BR', 'es-419']) {
  test(`${locale} store listing remains within Google Play character limits`, () => {
    const listing = readJson(path.join(root, `android/store-listing/${locale}.json`));
    for (const [field, limit] of [['title', 30], ['shortDescription', 80], ['fullDescription', 4000]]) {
      const value = listing[field];
      assert.equal(typeof value, 'string');
      assert.ok(value.trim().length > 0 && value.length <= limit, `${field} must have 1–${limit} characters`);
    }
  });
}
