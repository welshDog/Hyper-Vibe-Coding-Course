// Cuts a lesson's markdown into small steps, so it can be read one at a time.
// A step starts at each heading (# to ###). A heading with nothing under it joins the step after it.

const HEADING = /^#{1,3}\s+\S/;
const FENCE = /^\s*(```|~~~)/;
const RULE = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;

export function splitLesson(markdown: string): string[] {
  const chunks: string[][] = [[]];
  let inCode = false;
  for (const line of markdown.replace(/\r\n/g, '\n').split('\n')) {
    if (FENCE.test(line)) inCode = !inCode;
    // Inside a code block, "# something" is a comment, not a heading.
    if (!inCode && HEADING.test(line)) chunks.push([]);
    chunks[chunks.length - 1].push(line);
  }

  const steps: string[] = [];
  let carried = '';
  for (const chunk of chunks) {
    // Dividers between sections would dangle at the end of a step.
    while (chunk.length && (chunk[chunk.length - 1].trim() === '' || RULE.test(chunk[chunk.length - 1]))) chunk.pop();
    const text = chunk.join('\n').trim();
    if (!text) continue;
    const headingOnly = chunk.filter((l) => l.trim()).every((l) => HEADING.test(l));
    if (headingOnly) {
      carried += `${text}\n\n`;
      continue;
    }
    steps.push(carried + text);
    carried = '';
  }
  if (carried) steps.push(carried.trim());
  return steps;
}
