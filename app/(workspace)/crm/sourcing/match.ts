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
