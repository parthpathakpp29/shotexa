export interface TextPlan { lines: string[]; size: number; lineHeight: number; fits: boolean }
export type MeasureText = (text: string, size: number) => number;
const graphemes = (text: string) => Array.from(new Intl.Segmenter("hi", { granularity: "grapheme" }).segment(text), part => part.segment);

/** Wrap without splitting a Devanagari conjunct; preserve intentional paragraph breaks. */
export function wrapText(text: string, width: number, size: number, measure: MeasureText): string[] {
  const lines: string[] = [];
  for (const paragraph of text.replace(/\r/g, "").split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      if (measure(line ? line + " " + word : word, size) <= width) { line = line ? line + " " + word : word; continue; }
      if (line) { lines.push(line); line = ""; }
      if (measure(word, size) <= width) { line = word; continue; }
      for (const part of graphemes(word)) {
        if (line && measure(line + part, size) > width) { lines.push(line); line = ""; }
        line += part;
      }
    }
    lines.push(line);
  }
  return lines;
}
export function fitText(text: string, width: number, height: number, maximum: number, minimum: number, measure: MeasureText, leading=1.5): TextPlan {
  for (let size = Math.floor(Math.max(minimum,maximum)); size >= minimum; size--) {
    const lines = wrapText(text, width, size, measure);
    const lineHeight = size * leading;
    if (lines.length * lineHeight <= height && lines.every(line => measure(line, size) <= width)) return { lines, size, lineHeight, fits: true };
  }
  return { lines: wrapText(text, width, minimum, measure), size: minimum, lineHeight: minimum * leading, fits: false };
}


/** Zero is a valid cap-only descender; do not substitute a synthetic descent. */
export function textBaseline(bounds:{actualBoundingBoxAscent?:number;actualBoundingBoxDescent?:number},size:number,lineHeight:number):number {
 const ascent=Number.isFinite(bounds.actualBoundingBoxAscent)?bounds.actualBoundingBoxAscent!:size*.9;
 const descent=Number.isFinite(bounds.actualBoundingBoxDescent)?bounds.actualBoundingBoxDescent!:size*.25;
 return (lineHeight-ascent-descent)/2+ascent;
}
