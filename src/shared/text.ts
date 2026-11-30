const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function shorten(text: string, limit: number) {
  if (text.length <= limit) return text;
  let count = 0;
  let cut = 0;
  for (const { index } of graphemes.segment(text)) {
    if (count === limit - 1) cut = index;
    if (count === limit) return `${text.slice(0, cut).trimEnd()}…`;
    count++;
  }
  return text;
}
