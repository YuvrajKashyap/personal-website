/**
 * Run with the path to a disposable npm prefix containing embedded-postgres
 * (tested with 17.12.0-beta.19). The website needs no additional packages.
 * Creates its own loopback database. No site environment variables are used.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

if (!process.argv[2]) throw new Error("Supply the test-only npm prefix containing embedded-postgres and pg.");
const resolveTool = createRequire(path.resolve(process.argv[2], "package.json")).resolve;
const { default: EmbeddedPostgres } = await import(pathToFileURL(resolveTool("embedded-postgres")));
const listener = createServer();
await new Promise((resolve) => listener.listen(0, "127.0.0.1", resolve));
const { port } = listener.address();
await new Promise((resolve) => listener.close(resolve));
const db = new EmbeddedPostgres({
  port,
  user: "postgres",
  password: randomUUID(),
  databaseDir: path.join(await mkdtemp(path.join(tmpdir(), "yk-authz-")), "pgdata"),
  persistent: false,
  onLog() {},
  onError() {},
});
const clients = [];
async function connect() {
  const client = db.getPgClient();
  await client.connect();
  clients.push(client);
  return client;
}
const roleError = (error) => error.code === "42501";
const guardError = (error) => error.code === "23514";
const scalar = async (client, sql, params = []) => Object.values((await client.query(sql, params)).rows[0])[0];
const owner = randomUUID(), secondOwner = randomUUID(), admin = randomUUID(), editor = randomUUID(), regular = randomUUID();
try {
  await db.initialise();
  await db.start();
  const root = await connect();
  await root.query(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
    $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;
    grant usage on schema auth to authenticated, service_role, anon;
  `);
  const dir = new URL("../../supabase/migrations/", import.meta.url);
  const migrations = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();
  for (const name of migrations) {
    await root.query(await readFile(new URL(name, dir), "utf8"));
    if (name.endsWith("_initial_schema.sql")) {
      await root.query("insert into auth.users select unnest($1::uuid[])", [[owner, secondOwner, admin, editor, regular]]);
      await root.query(`insert into public.admin_users(user_id, role, status)
        values ($1, 'owner', 'active'), ($2, 'owner', 'active'), ($3, 'admin', 'active'), ($4, 'editor', 'active')`,
        [owner, secondOwner, admin, editor]);
      await root.query("insert into public.content_audit_log(action,table_name) values ('historical','projects')");
    }
  }

  const client = await connect();
  async function signIn(subject) {
    await client.query("reset role");
    await client.query("select set_config('request.jwt.claim.sub', $1, false)", [subject ?? ""]);
    await client.query(subject ? "set role authenticated" : "set role anon");
  }

  const service = await connect();
  await service.query("set role service_role");
  const submission = await scalar(service, "insert into public.submissions(message) values ('private fixture') returning id");

  for (const subject of [regular, editor]) {
    await signIn(subject);
    assert.equal(await scalar(client, "select count(*)::int from public.submissions"), 0);
    assert.equal((await client.query("update public.submissions set status='reviewed'")).rowCount, 0);
    assert.equal((await client.query("delete from public.submissions")).rowCount, 0);
  }
  await signIn(null);
  await assert.rejects(client.query("select * from public.submissions"), roleError);
  await signIn(admin);
  assert.equal(await scalar(client, "select count(*)::int from public.submissions"), 1);
  assert.equal((await client.query("update public.submissions set status='reviewed'")).rowCount, 1);
  await assert.rejects(client.query("update public.submissions set message='changed'"), roleError);
  await assert.rejects(client.query("insert into public.submissions(message) values ('fixture')"), roleError);
  assert.equal((await client.query("delete from public.submissions")).rowCount, 0);
  for (const id of [owner, secondOwner]) {
    assert.equal((await client.query("update public.admin_users set status='disabled' where user_id=$1", [id])).rowCount, 0);
    assert.equal((await client.query("delete from public.admin_users where user_id=$1", [id])).rowCount, 0);
  }
  await assert.rejects(client.query("update public.admin_users set role='owner' where user_id=$1", [admin]), roleError);
  await assert.rejects(client.query("insert into public.admin_users(user_id,role,status) values ($1,'owner','active')",[regular]),roleError);

  await signIn(owner);
  await client.query("insert into public.admin_users(user_id,role,status) values ($1,'owner','active')", [regular]);
  assert.equal((await client.query("delete from public.admin_users where user_id=$1", [regular])).rowCount, 1);
  assert.equal((await client.query("delete from public.submissions where id=$1", [submission])).rowCount, 1);
  await assert.rejects(client.query("insert into public.content_audit_log(action,table_name) values ('fixture','projects')"), roleError);
  await assert.rejects(service.query("delete from public.content_audit_log"), roleError);
  assert.equal(await scalar(client, "select database_recorded from public.content_audit_log where action='historical'"), false);
  const audit = (await client.query("select * from public.content_audit_log where record_id=$1 order by created_at", [submission])).rows;
  assert.deepEqual(audit.map((row) => [row.action, row.actor_user_id]), [["INSERT",null],["UPDATE",admin],["DELETE",owner]]);
  assert.ok(audit.every((row) => row.database_recorded && row.table_name === "submissions" && row.before_data === null && row.after_data === null));
  assert.equal(await scalar(client, "select count(*)::int from pg_trigger where tgname='record_change' and not tgisinternal"), 16);

  const concurrent = await connect();
  await concurrent.query("set role authenticated");
  await concurrent.query("select set_config('request.jwt.claim.sub', $1, false)", [secondOwner]);
  await client.query("begin");
  await client.query("update public.admin_users set status='disabled' where user_id=$1", [owner]);
  const competingPid = await scalar(concurrent,"select pg_backend_pid()");
  const competing = assert.rejects(concurrent.query("delete from public.admin_users where user_id=$1", [secondOwner]),guardError);
  // Observe the second session waiting for the first transaction before committing.
  let waiting = false;
  for (let i = 0; i < 100 && !waiting; i++) {
    waiting = await scalar(root,"select cardinality(pg_blocking_pids($1)) > 0",[competingPid]);
    if (!waiting) await new Promise((resolve) => setTimeout(resolve, 20));
  }
  await client.query("commit");
  await competing;
  assert.ok(waiting, "both owner changes must overlap");
  assert.equal(await scalar(root,"select count(*)::int from public.admin_users where role='owner' and status='active'"),1);
  await assert.rejects(root.query("delete from auth.users where id=$1",[secondOwner]),guardError);
  await assert.rejects(root.query("truncate public.admin_users"),guardError);
  console.log("Passed migration replay, submission privileges, owner policies, concurrent final-owner protection and audit provenance.");
} finally {
  await Promise.allSettled(clients.map((client) => client.end()));
  await db.stop();
}
