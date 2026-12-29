// Search words taken from what people actually wrote.
const STOP = new Set(('a an and are as at be been but by can do for from get got has have he her his how i if in into is it its just me my need not of on or our out she so some that the their them then there they this to up us was we what when where which who why will with you your am im dont more very want any all also').split(' '));

export const hashtags = (text: string) =>
  Array.from(new Set((text.match(/#[\p{L}\p{N}_]{2,40}/gu) || []).map((t) => t.slice(1))));

export function words(text: string, max = 8): string[] {
  const count = new Map<string, number>();
  for (const w of text.toLowerCase().match(/[\p{L}\p{N}]{3,30}/gu) || []) {
    if (!STOP.has(w) && !/^\d+$/.test(w)) count.set(w, (count.get(w) || 0) + 1);
  }
  return Array.from(count.entries()).sort((a, b) => b[1] - a[1]).slice(0, max).map(([w]) => w);
}

export const unique = (...list: (string | undefined | null | false)[]) =>
  Array.from(new Set(list.filter(Boolean) as string[]));

// keeps text inside a JSON-LD script tag from closing it
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
