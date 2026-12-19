import { z } from "zod";
import { requireRole } from "@/lib/access";
import { calendar } from "./format";

export async function GET(request:Request) {
  const { db, profile } = await requireRole(["user"]);
  const id = z.string().uuid().safeParse(new URL(request.url).searchParams.get("id"));
  if (!id.success) return new Response(null, { status:400 });
  const { data, error } = await db.from("interviews")
    .select("id,title,scheduled_at,location,mode")
    .eq("candidate_id",profile.id).eq("id",id.data).eq("status","scheduled")
    .gte("scheduled_at",new Date().toISOString()).maybeSingle();
  if (!data) return new Response(null, { status:error ? 503 : 404 });
  return new Response(calendar(data), { headers:{
    "Content-Type":"text/calendar; charset=utf-8",
    "Content-Disposition":'attachment; filename="interview.ics"',
    "Cache-Control":"private, no-store"
  }});
}
