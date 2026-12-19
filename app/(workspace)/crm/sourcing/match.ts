const noise = new Set("a an and or the with to of on for in is are as our we you your will work role job years experience required skills must have be hiring looking".split(" "));

function terms(text: string | null) {
  const words = text?.normalize("NFKC").toLowerCase().match(/\.?[\p{L}\p{N}]+(?:\.[\p{L}\p{N}]+)*(?:\+\+|#)?/gu) ?? [];
  return new Set(words.filter(word => !noise.has(word) && !/^\d+$/.test(word)));
}

export function matcher(title: string, description: string | null) {
  const primary = terms(title);
  const secondary = terms(description);
  return (domain: string | null) => {
    const words = [...terms(domain)];
    const titleHits = words.filter(word => primary.has(word));
    const detailHits = words.filter(word => !primary.has(word) && secondary.has(word));
    return { titleHits, detailHits, points: 3 * titleHits.length + detailHits.length };
  };
}

const generic = new Set("senior junior sr jr lead principal staff associate manager engineer developer specialist analyst consultant remote hybrid onsite full time part contract intern".split(" "));
type Opening = { id:string; title:string; location:string|null };

export function similarJobs(title:string, openings:Opening[], applied:Set<string>) {
  const source = terms(title);
  const matches = [];
  for (const job of openings) {
    if (applied.has(job.id)) continue;
    const target = terms(job.title);
    const shared = [...target].filter(word=>source.has(word));
    const specific = shared.filter(word=>!generic.has(word));
    const exact = shared.length===source.size && shared.length===target.size;
    if (!shared.length || (!specific.length && !exact)) continue;
    matches.push({job,keywords:specific.length?specific:shared,
      score:shared.length/(source.size+target.size-shared.length)});
  }
  return matches.sort((a,b)=>b.score-a.score).slice(0,3);
}
