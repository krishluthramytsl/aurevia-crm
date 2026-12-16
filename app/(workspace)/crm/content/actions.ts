"use server";
import {revalidatePath,updateTag} from "next/cache";
import {redirect} from "next/navigation";
import {z} from "zod";
import {requireRole} from "@/lib/access";
const service=z.object({slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(70),title:z.string().trim().min(1).max(120),summary:z.string().trim().min(1).max(300),description:z.string().trim().min(1).max(5000),published:z.boolean()});
export async function saveService(form:FormData){
 const {db}=await requireRole(["super_admin"]);
 const parsed=service.safeParse({...Object.fromEntries(form),published:form.get("published")==="on"});
 if(!parsed.success) redirect("/crm/content?status=error");
 const {error}=await db.from("services").upsert(parsed.data);
 if(error) redirect("/crm/content?status=error");
 updateTag("services");
 revalidatePath("/crm/content");
}