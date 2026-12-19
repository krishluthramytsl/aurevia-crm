"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { setSavedJob } from "./actions";

export function Bookmark({job,saved}:{job:string;saved:boolean}) {
  const [error,action,pending]=useActionState(setSavedJob,"");
  return <form action={action}>
    <input type="hidden" name="job" value={job}/>
    <Button className="ghost" name="save" value={saved?"no":"yes"} disabled={pending}>
      {pending?"Updating...":saved?"Remove from saved":"Save job"}
    </Button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
