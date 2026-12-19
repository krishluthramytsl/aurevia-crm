"use server";
import { requireRole } from "@/lib/access";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function setSavedJob(_:string, form:FormData) {
  const {db}=await requireRole(["user"]);
  const {error}=await db.rpc("set_saved_job",{p_job:form.get("job"),p_save:form.get("save")==="yes"});
  if(error) return "Could not update saved jobs. Refresh and try again.";
  revalidatePath("/jobs");
  revalidatePath("/portal/saved-jobs");
  return "";
}

export async function changeAlert(form:FormData) {
  const {db}=await requireRole(["user"]);
  const remove=form.get("remove");
  const {error}=remove
    ? await db.from("job_alerts").delete().eq("id",remove).select("id").single()
    : await db.from("job_alerts").insert({
        title:String(form.get("title")??"").trim(),
        location:String(form.get("location")??"").trim(),
        employment_type:String(form.get("employment_type")??"")
      });
  const result=error ? error.code==="23505"?"duplicate":"error" : remove?"removed":"added";
  revalidatePath("/portal/saved-jobs");
  redirect("/portal/saved-jobs?result="+result);
}
