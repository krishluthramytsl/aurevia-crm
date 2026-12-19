"use server";
import { requireRole } from "@/lib/access";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { filters } from "./filters";

async function run(name:string,args:Record<string,unknown>){
  const {db}=await requireRole(["admin","super_admin"]);
  const {error}=await db.rpc(name,args);
  revalidatePath("/crm/talent-pool");
  redirect("/crm/talent-pool?result="+(error?"error":name));
}
export async function addToPool(form:FormData){
  await run("add_to_pool",{p_candidate:form.get("candidate"),p_tag:form.get("tag"),p_note:form.get("note")});
}
export async function removeFromPool(form:FormData){
  await run("remove_from_pool",{p_id:form.get("id")});
}
export async function saveSearch(form:FormData){
  const values=filters(Object.fromEntries(form));
  if(!Object.keys(values).length) redirect("/crm/talent-pool?result=empty");
  await run("save_search",{p_name:form.get("title"),p_filters:values});
}
