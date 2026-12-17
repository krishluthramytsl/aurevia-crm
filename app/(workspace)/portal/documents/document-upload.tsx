"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase-browser";
import { Button } from "@/components/ui/button";
import { addUploadedDocument } from "../actions";

const TYPES = [
  { v: "resume", l: "Résumé" },
  { v: "visa", l: "Visa / work authorization" },
  { v: "id", l: "ID" },
  { v: "offer", l: "Offer letter" },
  { v: "other", l: "Other" },
];
const MAX = 15 * 1024 * 1024; // 15 MB

export function DocumentUpload({ profileId }: { profileId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file") as File | null;
    const docType = String(fd.get("doc_type") || "other");
    if (!file || file.size === 0) {
      setError("Choose a file.");
      return;
    }
    if (file.size > MAX) {
      setError("File is larger than 15 MB.");
      return;
    }
    setBusy(true);
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    const path = `${profileId}/${Date.now()}-${safe}`;
    const db = browserClient();
    const { error: upErr } = await db.storage
      .from("documents")
      .upload(path, file, { upsert: false });
    if (upErr) {
      setBusy(false);
      setError("Upload failed. Try again.");
      return;
    }
    const save = new FormData();
    save.set("doc_type", docType);
    save.set("file_name", safe);
    save.set("path", path);
    await addUploadedDocument(save);
    form.reset();
    setBusy(false);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {error && <div className="notice err" role="alert">{error}</div>}
      <div className="form two">
        <label>
          Type
          <select name="doc_type" defaultValue="resume">
            {TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </label>
        <label>
          File (max 15 MB)
          <input name="file" type="file" required />
        </label>
      </div>
      <div>
        <Button type="submit" disabled={busy} aria-busy={busy}>
          {busy ? <><span className="spinner" aria-hidden /> Uploading…</> : "Upload document"}
        </Button>
      </div>
    </form>
  );
}
