"use server";
import { requireRole } from "@/lib/access";

export async function reportJob(_:string,form:FormData) {
  const {db}=await requireRole(["user"]);
  const {error}=await db.rpc("report_job",{
    p_job:form.get("job"),p_reason:form.get("reason"),p_details:String(form.get("details")??"").trim()
  });
  if(error?.code==="23505") return "Your earlier report is under review.";
  return error?"Could not submit this report. Check the details and try again.":"Report received for review.";
}
