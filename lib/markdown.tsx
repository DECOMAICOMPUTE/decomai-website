import Link from "next/link";
import { Fragment } from "react";

// A small Markdown reader for blog posts. It covers what posts use and renders
// to React, so no HTML from a post is ever injected into the page.
//
// Blocks: ## and ### headings, paragraphs, - and 1. lists, ``` code, > notes,
// | tables |, ---. Inline: **bold**, *italic*, `code`, [links](/path).

export type Heading = { id: string; text: string; level: 2 | 3 };

type Block =
  | { type: "heading"; level: 2 | 3; text: string; id: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "code"; lang: string; text: string }
  | { type: "note"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "rule" };

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[`*]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

export function parseMarkdown(source: string): { blocks: Block[]; headings: Heading[]; words: number } {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  const used = new Set<string>();
  let i = 0;

  const isStart = (line: string) =>
    /^(#{2,3} |```|> |[-*] |\d+\. |\||---\s*$)/.test(line) || line.trim() === "";

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
    } else if (/^#{2,3} /.test(line)) {
      const level = line.startsWith("### ") ? 3 : 2;
      const text = line.replace(/^#{2,3} /, "").trim();
      let id = slugify(text);
      for (let n = 2; used.has(id); n++) id = `${slugify(text)}-${n}`;
      used.add(id);
      blocks.push({ type: "heading", level, text, id });
      i++;
    } else if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) body.push(lines[i++]);
      i++;
      blocks.push({ type: "code", lang, text: body.join("\n") });
    } else if (line.startsWith("> ")) {
      const body: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) body.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ type: "note", text: body.join(" ") });
    } else if (/^([-*]|\d+\.) /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const items: string[] = [];
      while (i < lines.length && /^([-*]|\d+\.) /.test(lines[i])) {
        let item = lines[i++].replace(/^([-*]|\d+\.) /, "");
        // Indented lines continue the item.
        while (i < lines.length && /^\s{2,}\S/.test(lines[i])) item += ` ${lines[i++].trim()}`;
        items.push(item);
      }
      blocks.push({ type: "list", ordered, items });
    } else if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        if (!/^\|[\s:|-]+\|?\s*$/.test(lines[i])) rows.push(cells(lines[i]));
        i++;
      }
      blocks.push({ type: "table", head: rows[0] ?? [], rows: rows.slice(1) });
    } else if (/^---\s*$/.test(line)) {
      blocks.push({ type: "rule" });
      i++;
    } else {
      const body: string[] = [];
      while (i < lines.length && !isStart(lines[i])) body.push(lines[i++].trim());
      if (body.length === 0) body.push(lines[i++].trim());
      blocks.push({ type: "paragraph", text: body.join(" ") });
    }
  }

  const headings = blocks.flatMap((block) =>
    block.type === "heading" ? [{ id: block.id, text: block.text.replace(/[`*]/g, ""), level: block.level }] : [],
  );
  const words = source.split(/\s+/).filter(Boolean).length;
  return { blocks, headings, words };
}

function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return <code key={index}>{part.slice(1, -1)}</code>;
        if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}><Inline text={part.slice(2, -2)} /></strong>;
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={index}>{part.slice(1, -1)}</em>;
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
        if (link) {
          const [, label, href] = link;
          return href.startsWith("/") || href.startsWith("#") ? (
            <Link key={index} href={href}>
              {label}
            </Link>
          ) : (
            <a key={index} href={href} rel="noopener noreferrer">
              {label}
            </a>
          );
        }
        return <Fragment key={index}>{part}</Fragment>;
      })}
    </>
  );
}

export function Markdown({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading": {
            const Tag = block.level === 2 ? "h2" : "h3";
            return (
              <Tag key={index} id={block.id}>
                <Inline text={block.text} />
              </Tag>
            );
          }
          case "paragraph":
            return (
              <p key={index}>
                <Inline text={block.text} />
              </p>
            );
          case "list": {
            const Tag = block.ordered ? "ol" : "ul";
            return (
              <Tag key={index}>
                {block.items.map((item, n) => (
                  <li key={n}>
                    <Inline text={item} />
                  </li>
                ))}
              </Tag>
            );
          }
          case "code":
            return (
              <pre key={index} tabIndex={0} aria-label={block.lang ? `${block.lang} example` : "Example"}>
                <code>{block.text}</code>
              </pre>
            );
          case "note":
            return (
              <aside key={index} className="post-note">
                <p>
                  <Inline text={block.text} />
                </p>
              </aside>
            );
          case "table":
            return (
              <div key={index} className="post-table" tabIndex={0} role="region" aria-label="Table">
                <table>
                  <thead>
                    <tr>
                      {block.head.map((cell, n) => (
                        <th key={n} scope="col">
                          <Inline text={cell} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, n) => (
                          <td key={n}>
                            <Inline text={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "rule":
            return <hr key={index} />;
        }
      })}
    </>
  );
}
