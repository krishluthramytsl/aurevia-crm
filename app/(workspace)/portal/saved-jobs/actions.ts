"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";

export async function setSavedJob(_:string, form:FormData) {
  const {db}=await requireRole(["user"]);
  const {error}=await db.rpc("set_saved_job",{p_job:form.get("job"),p_save:form.get("save")==="yes"});
  if(error) return "Could not update saved jobs. Refresh and try again.";
  revalidatePath("/jobs");
  revalidatePath("/portal/saved-jobs");
  return "";
}
