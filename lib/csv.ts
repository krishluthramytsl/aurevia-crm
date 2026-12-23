// Minimal CSV parser + candidate-row mapper. Deterministic, no external deps.
// Handles double-quoted fields, embedded commas, escaped quotes ("") and CRLF.

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const s = text.replace(/\r\n?/g, "\n");

  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field); field = "";
    } else if (c === "\n") {
      row.push(field); field = "";
      rows.push(row); row = [];
    } else field += c;
  }
  // Trailing field/row (unless the input ended on a newline with nothing after).
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  // Drop fully empty rows.
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

export type CandidateRow = {
  name: string;
  email: string | null;
  contact: string | null;
  domain: string | null;
  visa_status: string | null;
};

const HEADER_ALIASES: Record<string, keyof CandidateRow> = {
  name: "name", "full name": "name", "candidate": "name",
  email: "email", "email id": "email", "e-mail": "email",
  contact: "contact", phone: "contact", mobile: "contact", "contact number": "contact",
  domain: "domain", skill: "domain", skills: "domain", "tech stack": "domain",
  visa: "visa_status", "visa status": "visa_status", "work authorization": "visa_status", "work auth": "visa_status",
};

export type ParseResult = { rows: CandidateRow[]; errors: string[] };

// First line is a header. `name` is required per row.
export function parseCandidates(text: string): ParseResult {
  const grid = parseCsv(text);
  const errors: string[] = [];
  if (grid.length < 2) {
    return { rows: [], errors: ["Need a header row and at least one data row."] };
  }
  const header = grid[0].map((h) => h.trim().toLowerCase());
  const map = header.map((h) => HEADER_ALIASES[h] ?? null);
  if (!map.includes("name")) {
    return { rows: [], errors: ["CSV must have a 'name' column."] };
  }

  const rows: CandidateRow[] = [];
  for (let r = 1; r < grid.length; r++) {
    const cells = grid[r];
    const rec: CandidateRow = { name: "", email: null, contact: null, domain: null, visa_status: null };
    for (let c = 0; c < map.length; c++) {
      const key = map[c];
      if (!key) continue;
      const val = (cells[c] ?? "").trim();
      if (key === "name") rec.name = val;
      else rec[key] = val || null;
    }
    if (!rec.name) { errors.push(`Row ${r + 1}: missing name — skipped.`); continue; }
    rows.push(rec);
  }
  return { rows, errors };
}
