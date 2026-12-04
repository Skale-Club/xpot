import { execFileSync } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'

const site = 'https://docs.xpot.place'
const shaPattern = /^[a-f0-9]{40}$/
const productSources = [
  'client', 'server', 'shared', 'migrations', 'android', 'nfc-provisioner', 'print-pipeline',
  'Dockerfile', 'package.json', 'package-lock.json', 'vite.config.ts',
]
const releaseNotes = ['', 'pt/', 'es/'].map((locale) => `docs/documentation/guides/${locale}updates.md`)

export function checkReleaseNotes(paths) {
  const changedProduct = paths.some((path) => productSources.some(
    (source) => path === source || path.startsWith(`${source}/`),
  ))
  if (!changedProduct) return

  const missing = releaseNotes.filter((notes) => !paths.includes(notes))
  if (missing.length) {
    throw new Error(`Update all three release notes and review the affected guides. Missing: ${missing.join(', ')}`)
  }
}

async function readReleaseMarker(url, http) {
  const response = await http(url, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Documentation release marker returned HTTP ${response.status}.`)
  const { commit } = await response.json()
  if (!shaPattern.test(commit ?? '')) throw new Error('Documentation release marker is missing a full commit SHA.')
  return commit
}

export async function verifyDocumentationRelease(sha, { http = fetch, pause = delay } = {}) {
  const marker = new URL('/release.json', site)
  marker.searchParams.set('commit', sha)
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    const published = await readReleaseMarker(marker, http).catch(() => null)
    if (published === sha) return
    if (attempt < 10) await pause(5_000)
  }
  throw new Error(`Documentation did not serve Xpot release ${sha}.`)
}

async function checkRelease(sha, env) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(env.DOCUMENTATION_PAGES_PROJECT ?? '') ||
      !/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID ?? '') ||
      !env.CLOUDFLARE_API_TOKEN?.trim()) {
    throw new Error('Configure the documentation Pages project, Cloudflare account and deployment token.')
  }

  const previous = await readReleaseMarker(new URL('/release.json', site), fetch)
  const changed = execFileSync('git', [
    'diff', '--name-only', '--no-renames', '-z', previous, sha, '--',
  ], { encoding: 'utf8' }).split('\0')
  checkReleaseNotes(changed)
}

if (import.meta.main) {
  try {
    const sha = process.env.DEPLOY_SHA
    if (!shaPattern.test(sha ?? '')) throw new Error('DEPLOY_SHA must be a full Git commit SHA.')
    const command = process.argv[2]
    if (command === 'check') await checkRelease(sha, process.env)
    else if (command === 'verify') await verifyDocumentationRelease(sha)
    else throw new Error('Expected a documentation release command: check or verify.')
    console.log(`Documentation ${command} passed for ${sha}.`)
  } catch (error) {
    console.error(`::error::${error.message}`)
    process.exitCode = 1
  }
}
