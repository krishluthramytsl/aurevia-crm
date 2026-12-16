"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "@/components/crm/icons";
import { createClient } from "./actions";

export function CreateClientModal() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> Add Client
      </Button>
      {open && (
        <div className="ws-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add client" onClick={() => setOpen(false)}>
          <div className="ws-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ws-modal-head">
              <h2>Add Client</h2>
              <button type="button" className="ws-x" aria-label="Close" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
            <form className="form two" action={createClient}>
              <label>
                Company Name
                <input name="name" required maxLength={160} />
              </label>
              <label>
                Industry
                <input name="industry" maxLength={120} placeholder="e.g. Healthcare, FinTech" />
              </label>
              <label>
                Website
                <input name="website" maxLength={300} placeholder="https://…" />
              </label>
              <label>
                Status
                <select name="status" defaultValue="prospect">
                  <option value="prospect">Prospect</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <label>
                Location
                <input name="location" maxLength={160} placeholder="City, State" />
              </label>
              <label style={{ gridColumn: "1 / -1" }}>
                Notes
                <textarea name="notes" maxLength={4000} rows={3} />
              </label>
              <div className="ws-modal-actions">
                <Button type="button" className="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Client</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
