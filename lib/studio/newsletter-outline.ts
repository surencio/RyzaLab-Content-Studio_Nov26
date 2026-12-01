export type NewsletterSection = { heading: string; columns?: string[] };

export function newsletterHeading(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").trim();
}

export function newsletterBlocks(text: string) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Array<
    { kind: "heading"; text: string } |
    { kind: "paragraph"; text: string } |
    { kind: "table"; columns: string[]; rows: string[][] }
  > = [];
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line) continue;
    const heading = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) {
      blocks.push({ kind: "heading", text: heading[1] });
      continue;
    }
    const divider = lines[index + 1]?.trim();
    if (line.includes("|") && divider?.includes("|") &&
      cells(divider).length === cells(line).length && cells(divider).every((cell) => /^:?-{3,}:?$/.test(cell))) {
      const columns = cells(line);
      const rows: string[][] = [];
      index++;
      while (lines[index + 1]?.includes("|") && cells(lines[index + 1]).length === columns.length &&
        !/^\s*#/.test(lines[index + 1])) {
        rows.push(cells(lines[++index]));
      }
      blocks.push({ kind: "table", columns, rows });
      continue;
    }
    blocks.push({ kind: "paragraph", text: line });
  }
  return blocks;
}

export function newsletterStructureIssue(outline: NewsletterSection[], text: string) {
  if (!outline.length) return undefined;
  const blocks = newsletterBlocks(text);
  let start = 0;
  for (const section of outline) {
    const at = blocks.findIndex((block, index) => index >= start && block.kind === "heading" &&
      newsletterHeading(block.text) === newsletterHeading(section.heading));
    if (at < 0) return `Add “${section.heading}” in the template’s section order.`;
    start = at + 1;
    const nextSection = blocks.findIndex((block, index) => index > at && block.kind === "heading" &&
      outline.some(({ heading }) => newsletterHeading(block.text) === newsletterHeading(heading)));
    const contents = blocks.slice(start, nextSection < 0 ? undefined : nextSection);
    if (section.columns && !contents.some((block) => block.kind === "table" && block.rows.length &&
      block.columns.length === section.columns!.length &&
      block.columns.every((column, index) => newsletterHeading(column) === newsletterHeading(section.columns![index])))) {
      return `Add the template table under “${section.heading}”.`;
    }
    if (!contents.some((block) => block.kind === "paragraph" || (block.kind === "table" && block.rows.length)))
      return `Add content under “${section.heading}”.`;
  }
  return undefined;
}

/** Repair a missing Markdown separator where the template headers and data are already present. */
export function repairNewsletterTables(outline: NewsletterSection[], text: string) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const columnsByHeading = new Map(outline.map(section => [newsletterHeading(section.heading), section.columns]));
  const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());
  const isDivider = (row: string[]) => row.every(cell => /^:?-{3,}:?$/.test(cell));
  let columns: string[] | undefined;
  for (let index = 0; index < lines.length; index++) {
    const heading = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(lines[index].trim());
    if (heading) {
      columns = columnsByHeading.get(newsletterHeading(heading[1]));
      continue;
    }
    if (!columns || !lines[index].includes("|") || !lines[index + 1]?.includes("|")) continue;
    const header = cells(lines[index]), row = cells(lines[index + 1]);
    if (header.length === columns.length && row.length === columns.length &&
      header.every((cell, position) => newsletterHeading(cell) === newsletterHeading(columns![position])) &&
      !isDivider(row) && row.some(Boolean)) {
      lines.splice(++index, 0, "| " + columns.map(() => "---").join(" | ") + " |");
    }
  }
  // An adapter may express the cells as explicitly labeled prose instead of a pipe table.
  for (let index = lines.length - 1; index >= 0; index--) {
    const heading = /^#{1,6}\s+(.+?)\s*#*\s*$/.exec(lines[index].trim());
    const columns = heading && columnsByHeading.get(newsletterHeading(heading[1]));
    if (!columns) continue;
    let end = index + 1;
    while (end < lines.length && !/^\s*#{1,6}\s/.test(lines[end])) end++;
    const section = lines.slice(index + 1, end);
    if (newsletterBlocks(section.join("\n")).some(block => block.kind === "table")) continue;
    const entries: string[][] = columns.map(() => []);
    const used = new Set<number>();
    section.forEach((line, position) => {
      const match = /^(?:[-*+]\s+)?\*{0,2}([^:|]+):\*{0,2}\s*(\S[^|]*)$/.exec(line.trim());
      if (!match) return;
      const column = columns.findIndex(name => newsletterHeading(name) === newsletterHeading(match[1].replace(/\*+$/, "")));
      if (column < 0) return;
      entries[column].push(match[2]);
      used.add(position);
    });
    if (entries.some(entry => !entry.length)) continue;
    const row = (cells: string[]) => "| " + cells.join(" | ") + " |";
    const table = [row(columns), row(columns.map(() => "---")),
      ...Array.from({ length: Math.max(...entries.map(entry => entry.length)) },
        (_, position) => row(entries.map(entry => entry[position] || "")))];
    const first = Math.min(...used);
    lines.splice(index + 1, section.length,
      ...section.flatMap((line, position) => position === first ? ["", ...table, ""] : used.has(position) ? [] : [line]));
  }
  return lines.join("\n");
}
