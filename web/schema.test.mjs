import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { vector } from '@electric-sql/pglite/vector'

const db = new PGlite({ extensions: { vector } })
const a = '00000000-0000-4000-8000-000000000001'
const b = '00000000-0000-4000-8000-000000000002'
await db.exec(`
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key);
  insert into auth.users values ('${a}'),('${b}');
  create function auth.uid() returns uuid language sql as $$ select '${a}'::uuid $$;
  grant usage on schema auth to authenticated;
`)
await db.exec(readFileSync('../supabase/migrations/20261221000100_initial.sql','utf8'))
await db.exec(`
  insert into scripts(id,owner_id,title,body,language,category) values
  ('${a}','${a}','Draft','வணக்கம்','tamil','story'),
  ('${b}','${b}','Other','Hello','english','story');
  set role service_role;
`)
const reserve = async id => (await db.query('select reserve_analysis($1,$2) as id',[a,id])).rows[0].id
await assert.rejects(reserve(b), /no rows/)
for(let i=0;i<5;i++) assert.ok(await reserve(a))
assert.equal(await reserve(a),null)
await db.exec('set role authenticated')
assert.equal((await db.query('select * from scripts')).rows.length,1)
const created = await db.query(`
  insert into scripts(title, body, language, category)
  values ('New', 'Vanakkam', 'tanglish', 'Comedy') returning id, owner_id`)
assert.equal(created.rows[0].owner_id, a)
assert.equal((await db.query("update scripts set body='Edited' where id=$1 returning body", [created.rows[0].id])).rows[0].body, 'Edited')
assert.equal((await db.query("update scripts set title='Blocked' where id=$1 returning id", [b])).rows.length, 0)
await assert.rejects(db.query("insert into scripts(owner_id,title,body,language,category) values ($1,'Bad','Bad','english','Review')",[b]), /row-level security/)
await assert.rejects(reserve(a),/permission denied/)
await assert.rejects(db.query('delete from analyses'),/permission denied/)
await assert.rejects(db.query('select * from examples'),/permission denied/)
await db.close()
console.log('Migration, ownership, permissions and five-slot limit passed')
