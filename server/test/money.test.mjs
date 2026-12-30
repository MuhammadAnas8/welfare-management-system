/**
 * The money rules live in the database, so they are tested there: a Postgres
 * in memory with every migration applied. Run with `pnpm test:db`.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp';

const MIGRATIONS = new URL('../supabase/migrations/', import.meta.url);

const USER = '00000000-0000-4000-8000-000000000001';
const LAHORE = '00000000-0000-4000-8000-000000000011';
const DUBAI = '00000000-0000-4000-8000-000000000012';
const HEAD_OFFICE = null;

const VOIDED = {
  is_voided: true,
  void_reason: 'Mistake',
  voided_by: USER,
  voided_at: new Date(),
};

let db;

async function createDatabase() {
  const database = new PGlite({ extensions: { uuid_ossp, pgcrypto } });

  // What Supabase has before the first migration
  await database.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA extensions; CREATE SCHEMA auth; CREATE SCHEMA vault;
    CREATE EXTENSION "uuid-ossp" SCHEMA extensions;
    CREATE EXTENSION pgcrypto SCHEMA extensions;
    CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
    CREATE PUBLICATION supabase_realtime;
  `);

  for (const file of readdirSync(MIGRATIONS).sort()) {
    let sql = readFileSync(new URL(file, MIGRATIONS), 'utf8');
    if (file.includes('remote_schema')) {
      // Extensions that only exist on Supabase
      sql = sql.replace(/(CREATE EXTENSION|COMMENT ON SCHEMA)[^;]*;/g, '');
    }
    await database.exec(sql);
    await database.exec(
      'SET search_path = public, extensions; SET row_security = on;',
    );
  }
  return database;
}

beforeEach(async () => {
  db ??= await createDatabase();
  // CASCADE would also empty the currencies and rates
  await db.exec(`
    SET session_replication_role = replica;
    RESET request.headers; DELETE FROM audit_logs;
    DELETE FROM donations; DELETE FROM donors; DELETE FROM expenses; DELETE FROM donation_transfers;
    DELETE FROM opening_balances; DELETE FROM user_invites;
    DELETE FROM user_branch_roles; DELETE FROM branches; DELETE FROM users;
    DELETE FROM auth.users;
    SET session_replication_role = origin;
  `);
  await db.query("INSERT INTO auth.users VALUES ($1, 'a@x.test', '{}')", [
    USER,
  ]);
  await db.query(
    `INSERT INTO users (id, email) VALUES ($1, 'a@x.test') ON CONFLICT DO NOTHING`,
    [USER],
  );
  await db.query(
    `INSERT INTO branches (id, name, currency_code)
     VALUES ($1, 'Lahore', 'PKR'), ($2, 'Dubai', 'AED')`,
    [LAHORE, DUBAI],
  );
});

async function insert(table, values) {
  const columns = Object.keys(values);
  const { rows } = await db.query(
    `INSERT INTO ${table} (${columns.join(', ')})
     VALUES (${columns.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
    Object.values(values),
  );
  return rows[0].id;
}

/** By one of the money rules, not by a mistake in the test */
const assertRefused = (promise, message = /./) =>
  assert.rejects(promise, { code: 'P0001', message });

function update(table, id, values) {
  const columns = Object.keys(values);
  return db.query(
    `UPDATE ${table} SET ${columns.map((c, i) => `${c} = $${i + 2}`).join(', ')}
     WHERE id = $1`,
    [id, ...Object.values(values)],
  );
}

/** Makes a record older, which the rules themselves would refuse */
async function makeOlder(table, id, column, days) {
  await db.exec('SET session_replication_role = replica');
  await db.query(
    `UPDATE ${table} SET ${column} = now() - make_interval(days => $2) WHERE id = $1`,
    [id, days],
  );
  await db.exec('SET session_replication_role = origin');
}

async function getBalance(branch) {
  const { rows } = await db.query(
    branch
      ? `SELECT get_branch_balance('${branch}') AS balance`
      : 'SELECT get_head_office_balance() AS balance',
  );
  return Number(rows[0].balance);
}

const donate = (branch_id, amount, more = {}) =>
  insert('donations', {
    branch_id,
    amount,
    donor_name: 'Ali',
    created_by: USER,
    ...more,
  });

const send = (from_branch_id, to_branch_id, amount_original) =>
  insert('donation_transfers', {
    from_branch_id,
    to_branch_id,
    amount_original,
    status: 'pending',
    submitted_by: USER,
  });

const receive = (id, received_amount) =>
  update('donation_transfers', id, {
    status: 'received',
    received_amount,
    received_by: USER,
    received_at: new Date(),
  });

let expenseNumber = 0;
const spend = (branch_id, amount, more = {}) =>
  insert('expenses', {
    branch_id,
    amount,
    expense_number: `T-${++expenseNumber}`,
    title: 'Books',
    category: 'education',
    fund_source: 'local',
    status: 'approved',
    approved_at: new Date(),
    created_by: USER,
    ...more,
  });

test('Head Office can get donations, in rupees, and spend them', async () => {
  const donation = await donate(HEAD_OFFICE, 1000);
  const { rows } = await db.query('SELECT currency FROM donations');
  assert.equal(rows[0].currency, 'PKR');

  await spend(DUBAI, 400, { fund_source: 'ho' });
  assert.equal(await getBalance(HEAD_OFFICE), 600);
  assert.equal(await getBalance(DUBAI), 0);

  await assertRefused(spend(DUBAI, 601, { fund_source: 'ho' }));
  await assertRefused(update('donations', donation, VOIDED));
  assert.equal(await getBalance(HEAD_OFFICE), 600);
});

test('an opening balance can be spent, and then not lowered', async () => {
  const opening = await insert('opening_balances', {
    branch_id: DUBAI,
    amount: 500,
  });
  await insert('opening_balances', { branch_id: HEAD_OFFICE, amount: 70 });
  assert.equal(await getBalance(DUBAI), 500);
  assert.equal(await getBalance(HEAD_OFFICE), 70);

  await spend(DUBAI, 300);
  await assertRefused(
    update('opening_balances', opening, { amount: 299 }),
    /already been spent/,
  );
  await update('opening_balances', opening, { amount: 300 });
  assert.equal(await getBalance(DUBAI), 0);
});

test('Head Office and each branch have one opening balance', async () => {
  for (const branch_id of [HEAD_OFFICE, DUBAI]) {
    await insert('opening_balances', { branch_id, amount: 1 });
    await assert.rejects(insert('opening_balances', { branch_id, amount: 2 }), {
      code: '23505',
    });
  }
});

test('an approved expense can be corrected for 7 days', async () => {
  await donate(DUBAI, 1000);
  const expense = await spend(DUBAI, 100);

  await update('expenses', expense, { amount: 900, title: 'School books' });
  assert.equal(await getBalance(DUBAI), 100);
  await assertRefused(update('expenses', expense, { amount: 1001 }));

  // It would move the money to another place
  await assertRefused(update('expenses', expense, { branch_id: LAHORE }));
  await assertRefused(update('expenses', expense, { fund_source: 'ho' }));

  await makeOlder('expenses', expense, 'approved_at', 8);
  await assertRefused(update('expenses', expense, { amount: 800 }));
  await assertRefused(update('expenses', expense, { title: 'Pens' }));

  // Voiding is always possible
  await update('expenses', expense, VOIDED);
  assert.equal(await getBalance(DUBAI), 1000);
});

test('a received transfer can be corrected for 7 days', async () => {
  await donate(DUBAI, 1000);
  const transfer = await send(DUBAI, HEAD_OFFICE, 500);
  assert.equal(await getBalance(DUBAI), 500);
  assert.equal(await getBalance(HEAD_OFFICE), 0);

  await receive(transfer, 38000);
  await update('donation_transfers', transfer, { received_amount: 37000 });
  await update('donation_transfers', transfer, { amount_original: 490 });
  assert.equal(await getBalance(DUBAI), 510);
  assert.equal(await getBalance(HEAD_OFFICE), 37000);
  await assertRefused(
    update('donation_transfers', transfer, { amount_original: 1001 }),
  );

  await assertRefused(
    update('donation_transfers', transfer, { to_branch_id: LAHORE }),
  );
  await assertRefused(
    update('donation_transfers', transfer, { status: 'rejected' }),
  );

  await makeOlder('donation_transfers', transfer, 'received_at', 8);
  await assertRefused(
    update('donation_transfers', transfer, { received_amount: 36000 }),
  );
  await assertRefused(
    update('donation_transfers', transfer, {
      status: 'pending',
      received_amount: null,
      received_at: null,
      received_by: null,
    }),
  );
});

test('a confirmation can be taken back, unless the money was spent', async () => {
  await donate(DUBAI, 1000);
  const transfer = await send(DUBAI, HEAD_OFFICE, 500);
  await receive(transfer, 38000);
  const undo = () =>
    update('donation_transfers', transfer, {
      status: 'pending',
      received_amount: null,
      received_at: null,
      received_by: null,
    });

  const expense = await spend(DUBAI, 1000, { fund_source: 'ho' });
  await assertRefused(undo());
  await assertRefused(
    update('donation_transfers', transfer, { received_amount: 999 }),
  );

  await update('expenses', expense, VOIDED);
  await undo();
  assert.equal(await getBalance(HEAD_OFFICE), 0);

  // Sent back: the sender has it again, and that is final
  await update('donation_transfers', transfer, {
    status: 'rejected',
    rejected_by: USER,
    rejected_at: new Date(),
    rejection_reason: 'Never sent',
  });
  assert.equal(await getBalance(DUBAI), 1000);
  await assertRefused(
    update('donation_transfers', transfer, { status: 'pending' }),
  );
});

test('nobody can send more than they have', async () => {
  await donate(DUBAI, 100);
  await assertRefused(send(DUBAI, HEAD_OFFICE, 101));
  const transfer = await send(DUBAI, HEAD_OFFICE, 100);
  await assertRefused(
    update('donation_transfers', transfer, { amount_original: 101 }),
  );
});

test('a real transfer replaces the reference rate', async () => {
  await donate(DUBAI, 1000);
  const getDubaiFunds = async () => {
    const { rows } = await db.query(
      'SELECT get_dashboard_stats(NULL) AS stats',
    );
    return rows[0].stats.currencies.find(({ currency }) => currency === 'AED');
  };

  let funds = await getDubaiFunds();
  assert.equal(funds.is_reference_rate, true);
  assert.ok(Number(funds.rate) > 0);

  await receive(await send(DUBAI, HEAD_OFFICE, 100), 8000);
  funds = await getDubaiFunds();
  assert.equal(funds.is_reference_rate, false);
  assert.equal(Number(funds.rate), 80);
});

test('the dashboard and the report agree with the balances', async () => {
  await insert('opening_balances', { branch_id: DUBAI, amount: 50 });
  await insert('opening_balances', { branch_id: HEAD_OFFICE, amount: 5000 });
  await donate(DUBAI, 1000);
  await donate(DUBAI, 200, { donation_date: '2026-01-15' });
  await donate(HEAD_OFFICE, 3000);
  await spend(DUBAI, 150);
  await spend(DUBAI, 700, { fund_source: 'ho' });
  await receive(await send(DUBAI, HEAD_OFFICE, 100), 7600);

  const dubai = await getBalance(DUBAI);
  const headOffice = await getBalance(HEAD_OFFICE);
  assert.equal(dubai, 50 + 1000 + 200 - 150 - 100);
  assert.equal(headOffice, 5000 + 3000 - 700 + 7600);

  const { rows } = await db.query(`
    SELECT get_dashboard_stats(NULL) AS stats,
      get_report(NULL, date_trunc('month', now())::date,
        (date_trunc('month', now()) + interval '1 month')::date,
        (date_trunc('month', now()) - interval '1 month')::date) AS report
  `);
  const { stats, report } = rows[0];
  const funds = stats.currencies.find(({ currency }) => currency === 'AED');
  assert.equal(Number(funds.available), dubai);
  assert.equal(Number(funds.opening), 50);
  assert.equal(Number(stats.head_office.available), headOffice);

  const reported = report.currencies.find(({ currency }) => currency === 'AED');
  assert.equal(Number(reported.closing), dubai);
  // Money from before this month, by the day it was given
  assert.equal(Number(reported.opening), 250);
  assert.equal(Number(reported.donated), 1000);
  assert.equal(Number(report.head_office.closing), headOffice);
  assert.equal(Number(report.head_office.opening), 5000);
  assert.equal(Number(report.head_office.donated), 3000);
});

const asUser = (table, ...actions) =>
  db.query("SELECT set_config('request.headers', $1, false)", [
    JSON.stringify({
      'x-audit': JSON.stringify({ user: USER, table, actions }),
    }),
  ]);
const getAudit = async () =>
  (await db.query('SELECT * FROM audit_logs ORDER BY created_at')).rows;
const getDonor = async (name) =>
  (await db.query('SELECT * FROM donor_summaries WHERE name = $1', [name]))
    .rows[0];
const covers = (covers_from, covers_to) => ({ covers_from, covers_to });

test('a donation adds its donor, and months are paid once', async () => {
  await donate(DUBAI, 60, covers('2026-01-01', '2026-06-01'));
  const ali = await getDonor('Ali');
  assert.equal(ali.currency, 'AED');
  assert.equal(ali.paid_until.toISOString().slice(0, 7), '2026-06');

  const again = (from, to) =>
    donate(DUBAI, 60, { donor_id: ali.id, ...covers(from, to) });
  await assertRefused(
    again('2026-06-01', '2026-08-01'),
    /Ali has already paid for June 2026/,
  );
  const next = await again('2026-07-01', '2026-12-01');
  await assertRefused(
    update('donations', next, { covers_from: '2026-05-01' }),
    /already paid for May 2026/,
  );

  // Voided months can be paid again
  await update('donations', next, VOIDED);
  await again('2026-07-01', '2026-09-01');
  assert.equal(Number((await getDonor('Ali')).donation_count), 2);

  await assert.rejects(again('2026-10-15', '2026-11-01'), { code: '23514' });
  await assert.rejects(again('2026-11-01', '2026-10-01'), { code: '23514' });
});

test('the same phone is the same donor, the same name alone is not', async () => {
  const phone = { donor_phone: '0300 1234567' };
  await donate(DUBAI, 10, phone);
  await donate(DUBAI, 10, { donor_phone: '0300-1234567', donor_name: ' ALI ' });
  await donate(DUBAI, 10);
  await donate(DUBAI, 10);
  await donate(LAHORE, 10, phone);
  const { rows } = await db.query('SELECT count(*)::int AS count FROM donors');
  assert.equal(rows[0].count, 4);
});

test('a donor moves without moving money, and is renamed everywhere', async () => {
  const donation = await donate(DUBAI, 100);
  await makeOlder('donations', donation, 'edit_locked_at', 1);
  const { id } = await getDonor('Ali');

  await update('donors', id, { branch_id: LAHORE, name: 'Ali Khan' });
  assert.equal(await getBalance(DUBAI), 100);
  const { rows } = await db.query('SELECT donor_name FROM donations');
  assert.equal(rows[0].donor_name, 'Ali Khan');

  await donate(LAHORE, 5, { donor_id: id });
  await assertRefused(donate(DUBAI, 5, { donor_id: id }), /another branch/);
  await assertRefused(update('donations', donation, { amount: 1 }));
  await assertRefused(update('donations', donation, { donor_name: 'Zaid' }));
});

test('a change and its audit entry are saved together', async () => {
  await asUser('donations', 'CREATE');
  const id = await donate(DUBAI, 100);
  await asUser('donations', 'UPDATE');
  await update('donations', id, { amount: 90, donor_name: 'Ali' });
  // Nothing changed
  await update('donations', id, { amount: 90, updated_at: new Date() });

  const [created, edited, ...others] = await getAudit();
  assert.equal(others.length, 0);
  assert.equal(created.action, 'CREATE');
  assert.equal(created.branch_id, DUBAI);
  assert.equal(created.user_id, USER);
  assert.equal(created.old_data, null);
  assert.equal(edited.old_data.amount, 100);
  assert.equal(edited.new_data.amount, 90);
  assert.equal(edited.new_data.donor_name, undefined);

  // An entry that can't be saved takes the change with it
  await db.query("SELECT set_config('request.headers', $1, false)", [
    JSON.stringify({
      'x-audit': JSON.stringify({
        user: LAHORE,
        table: 'donations',
        actions: ['UPDATE'],
      }),
    }),
  ]);
  await assert.rejects(update('donations', id, { amount: 80 }), {
    code: '23503',
  });
  assert.equal(await getBalance(DUBAI), 90);
});

test('an invite stops working when the access changes', async () => {
  const isOpen = async () =>
    (await db.query('SELECT expires_at > now() AS open FROM user_invites'))
      .rows[0].open;
  const invite = await insert('user_invites', {
    user_id: USER,
    token_hash: 'x',
    expires_at: new Date(Date.now() + 1e9),
    created_by: USER,
  });
  await update('users', USER, { full_name: 'Ali' });
  assert.equal(await isOpen(), true);
  await update('users', USER, { global_role: 'admin' });
  assert.equal(await isOpen(), false);

  await update('user_invites', invite, {
    expires_at: new Date(Date.now() + 1e9),
  });
  const role = await insert('user_branch_roles', {
    user_id: USER,
    branch_id: DUBAI,
    branch_role: 'branch_editor',
    assigned_by: USER,
  });
  assert.equal(await isOpen(), true, 'given by the person with the link');
  await update('user_branch_roles', role, { assigned_by: null });
  assert.equal(await isOpen(), false);
});
