type Interview = { id:string; title:string; scheduled_at:string; location:string|null; mode:string };

const utc = (date:Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
const escapeText = (value:string) => value.replace(/[\\,;]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");

function fold(line:string) {
  let result = "", bytes = 0;
  for (const char of line) {
    const width = Buffer.byteLength(char);
    if (bytes + width > 75) {
      result += "\r\n ";
      bytes = 1;
    }
    result += char;
    bytes += width;
  }
  return result;
}

export function calendar(i:Interview) {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Aurevia//Interviews//EN",
    "BEGIN:VEVENT", "UID:"+i.id+"@aurevia.com", "DTSTAMP:"+utc(new Date()),
    "DTSTART:"+utc(new Date(i.scheduled_at)), "CLASS:PRIVATE",
    "SUMMARY:"+escapeText(i.title), "DESCRIPTION:"+escapeText(i.mode+" interview"),
    ...(i.location ? ["LOCATION:"+escapeText(i.location)] : []),
    "END:VEVENT", "END:VCALENDAR", ""
  ].map(fold).join("\r\n");
}
