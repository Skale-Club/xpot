import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { parseArgs, provisionPlayReviewer } from '../scripts/provision-play-reviewer.mjs';

const identity = { project: 'xpot-play-review-4a3137', subject: 'synthetic-test-review-uid-2026', email: 'play-review@xpot.place' };
const fixtureModes = Object.freeze({ inspect: 'inspect', apply: 'apply' });

describe('Xpot Play review operator', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`CREATE TABLE _xpot_migrations (name text PRIMARY KEY, applied_at timestamp DEFAULT now())`);
    const migrations = new URL('../migrations/', import.meta.url);
    for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
      await db.exec(readFileSync(new URL(file, migrations), 'utf8'));
    }
  });

  afterAll(async () => { await db.close(); });

  it('plans offline by default and requires the dedicated email and isolated project', () => {
    expect(parseArgs([])).toEqual({ mode: 'plan' });
    const args = ['--inspect', '--project', identity.project, '--subject', identity.subject, '--email', identity.email];
    expect(parseArgs(args)).toEqual({ mode: 'inspect', ...identity });
    expect(() => parseArgs(args.map(value => value === identity.project ? 'other-project' : value))).toThrow('invalid_reviewer_identity');
    expect(() => parseArgs(args.map(value => value === identity.email ? 'other@xpot.place' : value))).toThrow('invalid_reviewer_identity');
    expect(() => parseArgs([...args, '--code', '000000'])).toThrow('invalid_arguments');
  });

  it('inspects, creates, and safely reruns against the migrated database', async () => {
    const input = { ...identity, mode: fixtureModes.inspect };
    expect(await provisionPlayReviewer(db, input)).toMatchObject({ state: 'ready', created: false });
    const untouched = await db.query(`SELECT id FROM organizations WHERE slug='xpot-play-review'`);
    expect(untouched.rows).toEqual([]);

    let pieceInserts = 0;
    const interrupted = {
      query(sql: string, params: unknown[] = []) {
        if (sql.includes('INSERT INTO tags') && ++pieceInserts === 2) throw new Error('simulated fixture insert failure');
        return db.query(sql, params);
      },
    };
    await expect(provisionPlayReviewer(interrupted, { ...input, mode: fixtureModes.apply })).rejects.toThrow('simulated fixture insert failure');
    expect(await provisionPlayReviewer(db, input)).toMatchObject({ state: 'ready', created: false });

    const first = await provisionPlayReviewer(db, { ...input, mode: fixtureModes.apply });
    expect(first).toMatchObject({ state: 'present', created: true });
    expect(first.leadIds).toHaveLength(2);
    expect(first.visitIds).toHaveLength(2);
    expect(first.pieces).toHaveLength(2);
    expect(JSON.stringify(first)).not.toContain(identity.subject);
    expect(JSON.stringify(first)).not.toContain(identity.email);
    expect(await provisionPlayReviewer(db, input)).toEqual({ ...first, created: false });
    expect(await provisionPlayReviewer(db, { ...input, mode: fixtureModes.apply })).toEqual({ ...first, created: false });

    await expect(provisionPlayReviewer(db, { ...input, subject: 'different-synthetic-test-uid', mode: fixtureModes.apply }))
      .rejects.toMatchObject({ reviewerCode: 'identity_or_organization_conflict' });
    expect(await provisionPlayReviewer(db, input)).toEqual({ ...first, created: false });

    await db.query('UPDATE organization_memberships SET role=$1 WHERE rep_id=$2', ['admin', first.repId]);
    await expect(provisionPlayReviewer(db, { ...input, mode: fixtureModes.apply }))
      .rejects.toMatchObject({ reviewerCode: 'membership_conflict' });
    const membership = await db.query('SELECT role FROM organization_memberships WHERE rep_id=$1', [first.repId]);
    expect(membership.rows).toEqual([{ role: 'admin' }]);
    await db.query('UPDATE organization_memberships SET role=$1 WHERE rep_id=$2', ['member', first.repId]);

    await db.query('INSERT INTO users (id,email) VALUES ($1,$2)', ['existing-email-owner', identity.email]);
    await expect(provisionPlayReviewer(db, { ...input, mode: fixtureModes.apply }))
      .rejects.toMatchObject({ reviewerCode: 'email_already_in_use' });
    const emailOwner = await db.query('SELECT id FROM users WHERE email=$1', [identity.email]);
    expect(emailOwner.rows).toEqual([{ id: 'existing-email-owner' }]);
  });
});
