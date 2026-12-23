"use server";
import { requireRole } from "@/lib/access";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseCandidates } from "@/lib/csv";

const MAX_ROWS = 500;

export async function importCandidates(form: FormData) {
  const { db, profile } = await requireRole(["super_admin", "admin"]);
  const text = String(form.get("csv") ?? "");
  if (!text.trim()) redirect("/crm/bulk-import?status=empty");

  const { rows, errors } = parseCandidates(text);
  if (!rows.length) redirect("/crm/bulk-import?status=none");
  if (rows.length > MAX_ROWS) redirect(`/crm/bulk-import?status=toomany`);

  const payload = rows.map((r) => ({
    name: r.name.slice(0, 200),
    email: r.email,
    contact: r.contact,
    domain: r.domain,
    visa_status: r.visa_status,
    created_by: profile.id,
  }));

  const { data, error } = await db.from("candidates").insert(payload).select("id");
  if (error) redirect("/crm/bulk-import?status=error");
  const inserted = (data as { id: string }[] | null)?.length ?? 0;
  revalidatePath("/crm/candidates");
  redirect(`/crm/bulk-import?status=ok&n=${inserted}&skipped=${errors.length}`);
}
