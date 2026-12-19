"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { reviewApplication } from "../jobs/actions";
import { stages } from "./stages";

type Application = {
  job_id:string; applicant:string; applicant_name:string; created_at:string;
  revision:number; note:string; status:string; feedback:string|null;
};

export function ApplicationReview({application:a, inbox}:{application:Application; inbox?:Record<string,string>}) {
  const [status,setStatus]=useState(a.status);
  const declining=status==="Declined";
  const [message,setMessage]=useState(a.status==="Declined"?"":a.feedback??"");
  const [reason,setReason]=useState(a.status==="Declined"?a.feedback??"":"");
  return <article>
    <strong>{a.applicant_name}</strong> &middot; {new Date(a.created_at).toLocaleDateString("en-IN")}
    <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{a.note}</p>
    {a.status==="Withdrawn" ? <p>Withdrawn by candidate</p> : <form key={a.revision} action={reviewApplication} className="sourcing">
      {inbox && Object.entries({...inbox,inbox:"1"}).map(([key,value])=>
        <input key={key} type="hidden" name={key} value={value}/>)}
      <input type="hidden" name="job" value={a.job_id}/>
      <input type="hidden" name="revision" value={a.revision}/>
      <label>Status<select name="status" value={status} onChange={e=>setStatus(e.target.value)}>
        {stages.map(s=><option key={s}>{s}</option>)}
      </select></label>
      <label>{declining?"Reason for declining (sent to candidate)":"Message to candidate"}<textarea required={declining} name="feedback" maxLength={1000}
        value={declining?reason:message} onChange={e=>(declining?setReason:setMessage)(e.target.value)}/></label>
      <Button disabled={declining && !reason.trim()} name="applicant" value={a.applicant}>Send update</Button>
    </form>}
  </article>;
}
