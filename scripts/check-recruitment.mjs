import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const read = path => readFileSync(path, "utf8");
const routes = [
  ...("job-reports applications sourcing projects events assessments verifications credits bd company-pages find-candidates talent-pool analytics".split(" ").map(slug => "/crm/"+slug)),
  "/portal/saved-jobs", "/portal/applications", "/portal/events", "/portal/verify", "/portal/assessments"
];
const sidebar = read("components/workspace-sidebar.tsx");
const chrome = read("components/crm/workspace-chrome.tsx");
const migrations = readdirSync("supabase/migrations").filter(name => /^20261219(000[3-9]|001[0-8])_/.test(name)).sort();
assert.equal(migrations.length, 16);
const sql = migrations.map(name => read("supabase/migrations/"+name)).join("\n").toLowerCase();
const tables = [...sql.matchAll(/create table (?:if not exists )?public\.(\w+)/g)].map(m => m[1]);
assert.equal(tables.length, 23);
for (const table of tables) assert(sql.includes("alter table public."+table+" enable row level security"),table);
let calls=0;
for(const route of routes){
  assert.equal(sidebar.split('"'+route+'"').length,2,route);
  assert(chrome.includes('"'+route+'"'),route);
  const dir="app/(workspace)"+route;
  for(const file of readdirSync(dir,{recursive:true}).filter(name=>/\.(ts|tsx)$/.test(name))){
    const code=read(dir+"/"+file);
    if(file.endsWith("page.tsx")) assert(code.includes("requireRole("),dir);
    for(const [,rpc] of code.matchAll(/(?:\.rpc|await run)\("([a-z_]+)"/g)){
      if(rpc==="staff_list_candidates") continue;
      assert(sql.includes("function public."+rpc+"("),rpc);
      calls++;
    }
  }
}
console.log({routes:routes.length,migrations:migrations.length,tablesWithRls:tables.length,rpcReferences:calls});
