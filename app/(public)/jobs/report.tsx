"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { reportJob } from "./report-action";

export function ReportJob({job}:{job:string}) {
  const [message,action,pending]=useActionState(reportJob,"");
  return <details>
    <summary>Report this job</summary>
    <form action={action} className="sourcing">
      <label>Reason<select name="reason">
        {["Scam or fee request","Misleading details","Discrimination","Other"].map(r=><option key={r}>{r}</option>)}
      </select></label>
      <label>Details (omit sensitive information)<textarea required maxLength={1500} name="details"/></label>
      <Button disabled={pending} name="job" value={job}>Submit report</Button>
    </form>
    {message && <p role="status">{message}</p>}
  </details>;
}
