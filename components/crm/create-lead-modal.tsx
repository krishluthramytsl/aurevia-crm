"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "@/components/crm/icons";
import { createLead } from "@/app/(workspace)/crm/leads/actions";

export function CreateLeadModal() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> Create Lead
      </Button>
      {open && (
        <div className="ws-modal-backdrop" role="dialog" aria-modal="true" aria-label="Create lead" onClick={() => setOpen(false)}>
          <div className="ws-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ws-modal-head">
              <h2>Create Lead</h2>
              <button type="button" className="ws-x" aria-label="Close" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>
            <form className="form two" action={createLead}>
              <label>
                Full Name
                <input name="name" required maxLength={120} />
              </label>
              <label>
                Phone
                <input name="phone" maxLength={40} />
              </label>
              <label>
                Email
                <input name="email" type="email" required maxLength={254} />
              </label>
              <label>
                Domain
                <input name="domain" maxLength={120} placeholder="e.g. Java, Data" />
              </label>
              <label>
                Visa Status
                <select name="visa_status" defaultValue="">
                  <option value="">Select…</option>
                  <option>Citizen</option>
                  <option>Green Card</option>
                  <option>H1B</option>
                  <option>OPT/EAD</option>
                  <option>Other</option>
                </select>
              </label>
              <label>
                Timezone
                <select name="timezone" defaultValue="">
                  <option value="">Select…</option>
                  <option>EST</option>
                  <option>CST</option>
                  <option>MST</option>
                  <option>PST</option>
                  <option>IST</option>
                </select>
              </label>
              <label>
                Lead Quality
                <select name="lead_quality" defaultValue="">
                  <option value="">Select…</option>
                  <option>Hot</option>
                  <option>Warm</option>
                  <option>Cold</option>
                </select>
              </label>
              <label>
                Lead Source
                <select name="lead_source" defaultValue="">
                  <option value="">Select…</option>
                  <option>LinkedIn</option>
                  <option>Referral</option>
                  <option>Job Board</option>
                  <option>Website</option>
                  <option>Cold Call</option>
                </select>
              </label>
              <label>
                LinkedIn URL
                <input name="linkedin_url" maxLength={300} placeholder="https://linkedin.com/in/…" />
              </label>
              <label className="ws-check">
                <input name="self_generated" type="checkbox" value="true" />
                Self-Generated lead
              </label>
              <div className="ws-modal-actions">
                <Button type="button" className="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Lead</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
