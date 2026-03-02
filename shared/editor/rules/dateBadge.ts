import type { StateInline } from "markdown-it";
import type MarkdownIt from "markdown-it";

/**
 * Custom markdown-it inline rule to parse date badges in the format {date:YYYY-MM-DD}
 *
 * @param state - The markdown-it state object for inline parsing.
 * @param silent - When true, only checks if the rule matches without creating tokens.
 * @returns True if the rule matched and processed content, false otherwise.
 */
function dateBadgeRule(state: StateInline, silent: boolean) {
  const start = state.pos;
  const max = state.posMax;

  // Must start with {date:
  if (state.src.slice(start, start + 6) !== "{date:") {
    return false;
  }

  // Find the closing brace
  let pos = start + 6;
  while (pos < max && state.src.charCodeAt(pos) !== 0x7d /* } */) {
    pos++;
  }

  // No closing brace found
  if (pos >= max) {
    return false;
  }

  // Extract the date content
  const dateContent = state.src.slice(start + 6, pos);

  // Basic validation: check if it looks like a date (YYYY-MM-DD format)
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateContent)) {
    return false;
  }

  // If we're in silent mode (checking if rule matches), just return true
  if (!silent) {
    const token = state.push("date_badge", "", 0);
    token.attrSet("date", dateContent);
    token.content = dateContent;
  }

  state.pos = pos + 1;
  return true;
}

export default function dateBadge(md: MarkdownIt) {
  md.inline.ruler.push("date_badge", dateBadgeRule);
  return md;
}
