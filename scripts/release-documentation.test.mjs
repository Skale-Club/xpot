import assert from 'node:assert/strict'
import test from 'node:test'
import { checkReleaseNotes, verifyDocumentationRelease } from './release-documentation.mjs'

const notes = ['', 'pt/', 'es/'].map((locale) => `docs/documentation/guides/${locale}updates.md`)
const release = 'a'.repeat(40)
const previous = 'b'.repeat(40)

test('every product release updates notes in English, Portuguese, and Spanish', () => {
  for (const updated of notes) {
    assert.throws(() => checkReleaseNotes(['client/src/App.tsx', ...notes.filter((note) => note !== updated)]),
      { message: new RegExp(updated) })
  }
  assert.doesNotThrow(() => checkReleaseNotes(['server/index.ts', ...notes]))
})

test('a docs-only change does not require a product release note', () => {
  assert.doesNotThrow(() => checkReleaseNotes(['docs/documentation/guides/pt/visits.md']))
})

test('the release verifier waits for the exact public version', async () => {
  const received = []
  const http = async (url) => {
    received.push(url.href)
    return Response.json({ commit: received.length === 1 ? previous : release })
  }
  await verifyDocumentationRelease(release, { http, pause: async () => {} })
  assert.deepEqual(received, Array(2).fill(`https://docs.xpot.place/release.json?commit=${release}`))
})

test('a stale documentation version fails verification', async () => {
  const http = async () => Response.json({ commit: previous })
  await assert.rejects(verifyDocumentationRelease(release, { http, pause: async () => {} }), /did not serve Xpot release/)
})
