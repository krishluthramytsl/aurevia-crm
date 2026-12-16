"use server";
import {redirect} from "next/navigation";
import {database} from "@/lib/supabase";
import {z} from "zod";
const credentials=z.object({email:z.string().email().max(254),password:z.string().min(1).max(1024)});
export async function signIn(form:FormData){
 const input=credentials.safeParse(Object.fromEntries(form));
 if(!input.success) redirect("/login?status=error");
 const db=await database();
 const {data,error}=await db.auth.signInWithPassword(input.data);
 if(error || !data.user) redirect("/login?status=error");
 const {data:profile}=await db.from("profiles").select("active,role").eq("id",data.user.id).maybeSingle();
 if(!profile?.active) redirect("/login?status=access");
 redirect(profile.role==="user"?"/portal":"/crm");
}
export async function signOut(){const db=await database();await db.auth.signOut();redirect("/login");}