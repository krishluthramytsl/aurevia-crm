// Local-only DB helper. Reads SUPABASE_DB_URL from .env.local.
// Usage:
//   node scripts/db.mjs file <path.sql>      apply a .sql file in one tx
//   node scripts/db.mjs q "<sql>"            run a query, print rows as JSON
//   node scripts/db.mjs reload               notify PostgREST to reload schema
import fs from "node:fs";
import pg from "pg";

const env = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8");
const m = env.match(/^SUPABASE_DB_URL=(.+)$/m);
if (!m) {
  console.error("SUPABASE_DB_URL not in .env.local");
  process.exit(1);
}
const url = m[1].trim();

const [, , cmd, arg] = process.argv;

const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 20000,
});

const run = async () => {
  await client.connect();
  if (cmd === "file") {
    const sql = fs.readFileSync(arg, "utf8");
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("commit");
      await client.query("notify pgrst, 'reload schema'");
      console.log("OK applied", arg);
    } catch (e) {
      await client.query("rollback");
      throw e;
    }
  } else if (cmd === "q") {
    const r = await client.query(arg);
    console.log(JSON.stringify(r.rows, null, 2));
  } else if (cmd === "reload") {
    await client.query("notify pgrst, 'reload schema'");
    console.log("OK reload");
  } else {
    console.error("unknown cmd", cmd);
    process.exitCode = 1;
  }
  await client.end();
};

run().catch((e) => {
  console.error("FAIL", e.message);
  process.exit(1);
});
