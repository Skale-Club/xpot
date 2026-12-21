import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';

const appId = 'fbsmztf61l9bk8p0vdhq2uhr';
const root = fileURLToPath(new URL('../', import.meta.url));
const usage = `Usage:
  node scripts/provision-play-reviewer.mjs [--plan]
  node scripts/provision-play-reviewer.mjs --inspect --project xpot-play-review-4a3137 --subject <verified-uid> --email play-review@xpot.place
  node scripts/provision-play-reviewer.mjs --apply --project xpot-play-review-4a3137 --subject <verified-uid> --email play-review@xpot.place

Verify the isolated Firebase project, signed UID and verified email belong to the dedicated reviewer before applying.
The operator accepts neither passwords nor verification codes.`;

export function parseArgs(args) {
  if (!args.length || (args.length === 1 && args[0] === '--plan')) return { mode: 'plan' };
  const [mode, ...pairs] = args;
  if (!['--inspect', '--apply'].includes(mode) || pairs.length !== 6) throw new Error('invalid_arguments');
  const values = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    const [key, value] = [pairs[i], pairs[i + 1]];
    if (!['--project', '--subject', '--email'].includes(key) || values.has(key)) throw new Error('invalid_arguments');
    values.set(key, value);
  }
  const project = values.get('--project');
  const subject = values.get('--subject');
  const email = values.get('--email');
  if (project !== 'xpot-play-review-4a3137' || !/^[a-zA-Z0-9_-]{20,128}$/.test(subject) || email !== 'play-review@xpot.place') {
    throw new Error('invalid_reviewer_identity');
  }
  return { mode: mode.slice(2), project, subject, email };
}

/** This function is also sent over stdin to Node in the running production container. */
export async function provisionPlayReviewer(db, { mode, project, subject, email }) {
  const slug = 'xpot-play-review';
  const name = 'Xpot Play Review';
  const fixtureSource = 'play-review-demo';
  const businessNames = ['Morning Bell Demo Cafe', 'Paper Lantern Demo Books'];
  const businessDomains = ['morning-bell-demo.invalid', 'paper-lantern-demo.invalid'];
  const visitSummary = 'Fictional completed visit. Demonstrated how a QR and NFC stand opens a customer link.';
  const query = async (sql, params = []) => (await db.query(sql, params)).rows;
  const assert = (condition, code) => {
    if (!condition) throw Object.assign(new Error('Reviewer provisioning refused'), { reviewerCode: code });
  };

  async function inspect() {
    const [company] = await query("SELECT id FROM organizations WHERE slug='xpot-company'");
    assert(company, 'unexpected_database');
    const [organization] = await query(`SELECT id, name, is_active, distribution, prints_own_pieces
      FROM organizations WHERE slug=$1`, [slug]);
    const identities = await query(`SELECT project_id, user_id, provider, email
      FROM auth_google_identities WHERE subject=$1 LIMIT 2`, [subject]);
    const [emailUse] = await query(`SELECT EXISTS (SELECT 1 FROM users WHERE lower(email)=$1)
      OR EXISTS (SELECT 1 FROM sales_reps WHERE lower(email)=$1) AS found`, [email]);
    assert(!emailUse.found, 'email_already_in_use');
    if (!organization && !identities.length) {
      assert((await query(`SELECT 1 FROM sales_products
        WHERE sku='stand-small' AND is_active AND kind='physical'`)).length === 1, 'demo_product_unavailable');
      return { state: 'ready', organizationSlug: slug };
    }

    const [identity] = identities;
    assert(organization && identities.length === 1 && identity.project_id === project && identity.provider === 'password'
      && identity.email === email, 'identity_or_organization_conflict');
    assert(organization.name === name && organization.is_active && organization.distribution === 'own'
      && !organization.prints_own_pieces, 'organization_policy_changed');

    const [account] = await query(`SELECT u.id AS user_id, r.id AS rep_id FROM users u JOIN sales_reps r ON r.user_id=u.id
      WHERE u.id=$1 AND u.is_admin IS FALSE AND u.email IS NULL AND u.phone IS NULL
        AND r.role='rep' AND r.is_active AND r.blocked_at IS NULL AND r.deleted_at IS NULL
        AND r.email IS NULL AND r.phone IS NULL AND r.wholesale_code IS NULL AND r.ghl_user_id IS NULL
        AND r.modules @> ARRAY['visits','tags']::text[] AND cardinality(r.modules)=2
        AND r.cost_policy='zero' AND r.cost_policy_configured_at IS NOT NULL
        AND (SELECT count(*) FROM auth_google_identities WHERE user_id=u.id)=1
        AND NOT EXISTS (SELECT 1 FROM xphere_integrations WHERE user_id=u.id)
        AND NOT EXISTS (SELECT 1 FROM auth_access_requests WHERE user_id=u.id)`, [identity.user_id]);
    assert(account, 'account_policy_changed');
    const memberships = await query(`SELECT organization_id, rep_id, role, is_active, blocked_at IS NOT NULL AS blocked
      FROM organization_memberships WHERE organization_id=$1 OR rep_id=$2 LIMIT 2`, [organization.id, account.rep_id]);
    const [membership] = memberships;
    assert(memberships.length === 1 && membership.organization_id === organization.id && membership.rep_id === account.rep_id
      && membership.role === 'member' && membership.is_active && !membership.blocked, 'membership_conflict');
    assert(!(await query(`SELECT 1 FROM organization_links
      WHERE producer_id=$1 OR seller_id=$1 LIMIT 1`, [organization.id])).length, 'organization_link_conflict');

    const leads = await query(`SELECT id, name, website, email, organization_id, owner_rep_id,
        phone IS NULL AND ghl_contact_id IS NULL AND ghl_company_id IS NULL
          AND xphere_ref IS NULL AND google_place_id IS NULL AS offline
      FROM sales_leads WHERE (organization_id=$1 OR owner_rep_id=$2) AND source=$3 ORDER BY id LIMIT 3`,
    [organization.id, account.rep_id, fixtureSource]);
    assert(leads.length === 2 && leads.every((lead, index) => lead.organization_id === organization.id
      && lead.owner_rep_id === account.rep_id && lead.offline && lead.name === businessNames[index]
      && lead.website === `https://${businessDomains[index]}` && lead.email === `hello@${businessDomains[index]}`), 'lead_fixtures_changed');
    const leadIds = leads.map(lead => lead.id);
    const visits = await query(`SELECT v.id, v.lead_id, v.rep_id,
        (v.status='completed' AND v.location_id IS NULL AND v.checked_out_at IS NOT NULL
          AND n.summary=$3 AND n.audio_url IS NULL AND n.audio_transcription IS NULL
          AND n.attendee_name IS NULL AND n.created_by_rep_id=$1) AS demo
      FROM sales_visits v
      LEFT JOIN sales_visit_notes n ON n.visit_id=v.id
      WHERE v.rep_id=$1 OR v.lead_id=ANY($2::int[]) ORDER BY v.id LIMIT 3`, [account.rep_id, leadIds, visitSummary]);
    assert(visits.length === 2 && visits.every((visit, index) => visit.lead_id === leadIds[index]
      && visit.rep_id === account.rep_id && visit.demo), 'visit_fixtures_changed');
    const pieces = await query(`SELECT t.id, t.public_code, t.organization_id, t.rep_id, t.custodian_rep_id,
        (t.status='assigned' AND t.stock_status='available' AND t.ownership_type='company'
          AND t.metadata->>'fixture'=$3 AND t.customer_order_line_id IS NULL AND t.lead_id IS NULL
          AND t.batch_id IS NULL AND t.kit_id IS NULL AND t.destination_url IS NULL
          AND p.kind='physical' AND p.sku='stand-small') AS demo
      FROM tags t LEFT JOIN sales_products p ON p.id=t.sales_product_id
      WHERE t.organization_id=$1 OR t.rep_id=$2 OR t.custodian_rep_id=$2 OR t.activated_by_rep_id=$2
        OR t.lead_id=ANY($4::int[]) ORDER BY t.label LIMIT 3`, [organization.id, account.rep_id, fixtureSource, leadIds]);
    assert(pieces.length === 2 && pieces.every(piece => piece.demo && piece.organization_id === organization.id
      && piece.rep_id === account.rep_id && piece.custodian_rep_id === account.rep_id), 'piece_fixtures_changed');
    const [unexpected] = await query(`SELECT
      EXISTS (SELECT 1 FROM sales_leads WHERE (organization_id=$1 OR owner_rep_id=$2) AND NOT (id=ANY($3::int[])))
      OR EXISTS (SELECT 1 FROM sales_sales WHERE organization_id=$1 OR rep_id=$2 OR lead_id=ANY($3::int[]))
      OR EXISTS (SELECT 1 FROM sales_consignments WHERE organization_id=$1 OR rep_id=$2 OR lead_id=ANY($3::int[]))
      OR EXISTS (SELECT 1 FROM sales_tasks WHERE organization_id=$1 OR rep_id=$2 OR lead_id=ANY($3::int[]))
      OR EXISTS (SELECT 1 FROM sales_lead_contacts WHERE lead_id=ANY($3::int[]))
      OR EXISTS (SELECT 1 FROM lead_customer_contacts WHERE lead_id=ANY($3::int[]))
      OR EXISTS (SELECT 1 FROM tag_kits WHERE organization_id=$1 OR source_organization_id=$1 OR rep_id=$2)
      OR EXISTS (SELECT 1 FROM tag_acquisitions WHERE organization_id=$1 OR rep_id=$2)
      AS found`, [organization.id, account.rep_id, leadIds]);
    assert(!unexpected.found, 'unexpected_business_data');

    return {
      state: 'present', organizationSlug: slug, organizationId: organization.id,
      userId: account.user_id, repId: account.rep_id, leadIds, visitIds: visits.map(visit => visit.id),
      pieces: pieces.map(piece => ({ id: piece.id, code: piece.public_code })),
    };
  }

  async function insert() {
    const [product] = await query("SELECT id FROM sales_products WHERE sku='stand-small' AND is_active AND kind='physical' FOR SHARE");
    assert(product, 'demo_product_unavailable');
    const [organization] = await query(`INSERT INTO organizations (name, slug, is_active, distribution, prints_own_pieces)
      VALUES ($1,$2,true,'own',false) RETURNING id`, [name, slug]);
    const userId = crypto.randomUUID();
    await query("INSERT INTO users (id, first_name, last_name, is_admin) VALUES ($1,'Play','Reviewer',false)", [userId]);
    await query(`INSERT INTO auth_google_identities (project_id,subject,user_id,provider,email)
      VALUES ($1,$2,$3,'password',$4)`, [project, subject, userId, email]);
    const [rep] = await query(`INSERT INTO sales_reps (user_id,display_name,role,is_active,modules,cost_policy,cost_policy_configured_at)
      VALUES ($1,'Play Reviewer','rep',true,ARRAY['visits','tags'],'zero',now()) RETURNING id`, [userId]);
    await query(`INSERT INTO organization_memberships (organization_id,rep_id,role,is_active)
      VALUES ($1,$2,'member',true)`, [organization.id, rep.id]);

    for (const [index, business] of businessNames.entries()) {
      const domain = businessDomains[index];
      const [lead] = await query(`INSERT INTO sales_leads (organization_id, owner_rep_id, name, website, email, source, status, last_visit_at)
        VALUES ($1,$2,$3,$4,$5,$6,'customer',now()-interval '2 days') RETURNING id`,
      [organization.id, rep.id, business, `https://${domain}`, `hello@${domain}`, fixtureSource]);
      const [visit] = await query(`INSERT INTO sales_visits (rep_id,lead_id,status,scheduled_at,checked_in_at,checked_out_at,
        duration_seconds,validation_status,source) VALUES ($1,$2,'completed',now()-interval '2 days',now()-interval '2 days',
        now()-interval '2 days'+interval '12 minutes',720,'gps_unavailable','manual') RETURNING id`, [rep.id, lead.id]);
      await query(`INSERT INTO sales_visit_notes (visit_id,summary,created_by_rep_id,summary_completed_at)
        VALUES ($1,$2,$3,now()-interval '2 days'+interval '12 minutes')`, [visit.id, visitSummary, rep.id]);

      const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
      const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), value => alphabet[value & 31]).join('');
      await query(`INSERT INTO tags (organization_id,rep_id,custodian_rep_id,public_code,product_type,sales_product_id,
        status,stock_status,ownership_type,label,metadata,assigned_at)
        VALUES ($1,$2,$2,$3,'small_stand',$4,'assigned','available','company',$5,jsonb_build_object('fixture',$6::text),now())`,
      [organization.id, rep.id, code, product.id, `Play demo stand ${index + 1}`, fixtureSource]);
    }
  }

  const apply = mode === 'apply';
  await db.query(apply ? 'BEGIN' : 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
  let created = false;
  try {
    await db.query("SET LOCAL lock_timeout = '3s'");
    await db.query("SET LOCAL statement_timeout = '6s'");
    await db.query("SET LOCAL idle_in_transaction_session_timeout = '10s'");
    if (apply) {
      await query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [slug]);
      await query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))', [`${project}/${subject}`]);
    }
    const before = await inspect();
    if (apply && before.state === 'ready') {
      await insert();
      assert((await inspect()).state === 'present', 'fixture_postconditions_failed');
      created = true;
    }
    await db.query('COMMIT');
    if (!apply) return { ...before, created };
  } catch (error) {
    await db.query('ROLLBACK').catch(() => {});
    throw error;
  }
  // Confirm committed state from a separate read-only snapshot.
  const readback = await provisionPlayReviewer(db, { mode: 'inspect', project, subject, email });
  assert(readback.state === 'present', 'committed_readback_failed');
  return { ...readback, created };
}

function remoteProgram(input) {
  // The command line contains only Docker/Node options. The target database URL
  // is resolved inside the already-running container and never leaves it.
  return `const { Client } = require('pg');
const input = ${JSON.stringify(input)};
const provision = ${provisionPlayReviewer.toString()};
const deadline = setTimeout(() => process.exit(124), 32000);
(async () => {
  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (process.env.NODE_ENV !== 'production' || process.env.GOOGLE_AUTH_ENABLED !== 'true' ||
      process.env.GOOGLE_AUTH_PROJECT_ID !== 'skaleclub' ||
      (process.env.PLAY_REVIEW_AUTH_PROJECT_ID && process.env.PLAY_REVIEW_AUTH_PROJECT_ID !== input.project) || !databaseUrl) {
    return { error: 'unexpected_runtime' };
  }
  const db = new Client({ connectionString: databaseUrl, connectionTimeoutMillis: 5000, query_timeout: 7500 });
  db.on('error', () => {});
  try {
    await db.connect();
    return { result: await provision(db, input) };
  } finally {
    await db.end().catch(() => {});
  }
})().catch(error => ({ error: error.reviewerCode || 'database_operation_failed' })).then(receipt => {
  process.stdout.write(JSON.stringify(receipt));
  if (receipt.error) process.exitCode = 1;
}).finally(() => clearTimeout(deadline));`;
}

function runRemote(input) {
  let host;
  try {
    host = parseEnv(readFileSync(resolve(root, '.env'), 'utf8')).XPOT_PROD_SSH;
  } catch {
    throw new Error('xpot_ssh_config_unavailable');
  }
  if (!host || !/^(?:[\w.-]+@)?[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(host)) throw new Error('invalid_xpot_ssh_target');
  const command = `set -eu; ids=$(docker ps --filter 'name=^/${appId}(-|$)' --format '{{.ID}}');
set -- $ids; [ "$#" -eq 1 ] || exit 37; exec timeout 40s docker exec -i -w /app "$1" node --input-type=commonjs -`;
  const ssh = spawnSync('ssh', ['-T', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', '-o', 'ForwardAgent=no',
    '-o', 'ConnectTimeout=8', '-o', 'ServerAliveInterval=5', '-o', 'ServerAliveCountMax=2', '--', host, command], {
    input: remoteProgram(input), encoding: 'utf8', timeout: 50_000, maxBuffer: 8192, windowsHide: true,
  });
  if (ssh.status === 37) throw new Error('expected_one_xpot_runtime');
  let output;
  try { output = JSON.parse(ssh.stdout || 'null'); } catch { /* Sanitized below. */ }
  if (ssh.status !== 0) {
    const code = typeof output?.error === 'string' && /^[a-z_]{3,45}$/.test(output.error) ? output.error : 'ssh_or_remote_execution_failed';
    throw new Error(code);
  }
  const result = output?.result;
  if (result?.organizationSlug !== 'xpot-play-review') throw new Error('invalid_remote_receipt');
  if (input.mode === 'inspect' && result.state === 'ready') {
    return { state: 'ready', organizationSlug: 'xpot-play-review', created: false };
  }
  const positiveId = value => Number.isSafeInteger(value) && value > 0;
  const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
  const pair = (values, check) => Array.isArray(values) && values.length === 2 && values.every(check);
  if (result.state !== 'present' || typeof result.created !== 'boolean' || !positiveId(result.organizationId)
    || !positiveId(result.repId) || !uuid(result.userId) || !pair(result.leadIds, positiveId)
    || !pair(result.visitIds, positiveId) || !pair(result.pieces, piece => uuid(piece?.id)
      && typeof piece.code === 'string' && /^[0123456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$/.test(piece.code))) {
    throw new Error('invalid_remote_receipt');
  }
  return { state: result.state, created: result.created, organizationSlug: 'xpot-play-review', organizationId: result.organizationId,
    repId: result.repId, userId: result.userId, leadIds: result.leadIds, visitIds: result.visitIds,
    pieces: result.pieces.map(({ id, code }) => ({ id, code })), counts: { leads: 2, visits: 2, pieces: 2 } };
}

function main() {
  const input = parseArgs(process.argv.slice(2));
  if (input.mode === 'plan') {
    console.log(usage);
    return;
  }
  const result = runRemote(input);
  if (input.mode === 'apply') {
    const now = new Date().toISOString().replaceAll(':', '-');
    const path = resolve(root, '.cache', 'ops', `xpot-play-reviewer-${now}.json`);
    try {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
      console.log(JSON.stringify({ ...result, receipt: basename(path) }));
    } catch {
      console.error('Committed readback succeeded, but the local receipt could not be saved.');
      console.log(JSON.stringify(result));
    }
    return;
  }
  console.log(JSON.stringify(result));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { main(); } catch (error) {
    const code = typeof error?.message === 'string' && /^[a-z_]{3,45}$/.test(error.message) ? error.message : 'operator_failed';
    console.error(`Play reviewer provisioning stopped (${code}). Inspect before retrying an apply.`);
    process.exitCode = 1;
  }
}
