"use client";
import {Button} from "@/components/ui/button";
export default function WorkspaceError({reset}:{reset:()=>void}){
 return <section className="panel"><h1>Workspace unavailable</h1><p>We couldn’t load this workspace. Try again in a moment.</p><Button onClick={reset}>Retry</Button></section>;
}