"use server";
import {redirect} from "next/navigation";
import {headers} from "next/headers";
import {database} from "@/lib/supabase";
import {z} from "zod";
const credentials=z.object({email:z.string().email().max(254),password:z.string().min(1).max(1024)});

const PROVIDERS = ["google", "linkedin_oidc"] as const;

// OAuth sign-in. Providers must be enabled in the Supabase dashboard; until then
// the redirect returns an error and the user lands back on /login.
export async function signInWithProvider(form: FormData) {
  const provider = String(form.get("provider") ?? "");
  if (!(PROVIDERS as readonly string[]).includes(provider)) redirect("/login?status=error");
  const h = await headers();
  const origin = h.get("origin") ?? (h.get("host") ? `https://${h.get("host")}` : "");
  const db = await database();
  const { data, error } = await db.auth.signInWithOAuth({
    provider: provider as (typeof PROVIDERS)[number],
    options: { redirectTo: `${origin}/auth/callback?next=/` },
  });
  if (error || !data.url) redirect("/login?status=error");
  redirect(data.url);
}
export async function signIn(form:FormData){
 const input=credentials.safeParse(Object.fromEntries(form));
 if(!input.success) redirect("/login?status=error");
 const db=await database();
 const {data,error}=await db.auth.signInWithPassword(input.data);
 if(error || !data.user) redirect("/login?status=error");
 const {data:profile}=await db.from("profiles").select("active,role").eq("id",data.user.id).maybeSingle();
 if(!profile?.active) redirect("/login?status=access");
 redirect("/");
}
export async function signOut(){const db=await database();await db.auth.signOut();redirect("/login");}