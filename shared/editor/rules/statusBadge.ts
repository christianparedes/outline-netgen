import type { StateInline } from "markdown-it";
import type MarkdownIt from "markdown-it";

// Valid status IDs
const VALID_STATUSES = [
  "on-hold",
  "todo",
  "in-progress",
  "in-review",
  "done",
  "rejected",
];

/**
 * Custom markdown-it inline rule to parse status badges in the format {status:status-id}
 *
 * @param state - The markdown-it state object for inline parsing.
 * @param silent - When true, only checks if the rule matches without creating tokens.
 * @returns True if the rule matched and processed content, false otherwise.
 */
function statusBadgeRule(state: StateInline, silent: boolean) {
  const start = state.pos;
  const max = state.posMax;

  // Must start with {status:
  if (state.src.slice(start, start + 8) !== "{status:") {
    return false;
  }

  // Find the closing brace
  let pos = start + 8;
  while (pos < max && state.src.charCodeAt(pos) !== 0x7d /* } */) {
    pos++;
  }

  // No closing brace found
  if (pos >= max) {
    return false;
  }

  // Extract the status content
  const statusContent = state.src.slice(start + 8, pos);

  // Validate that it's a known status
  if (!VALID_STATUSES.includes(statusContent)) {
    return false;
  }

  // If we're in silent mode (checking if rule matches), just return true
  if (!silent) {
    const token = state.push("status_badge", "", 0);
    token.attrSet("status", statusContent);
    token.content = statusContent;
  }

  state.pos = pos + 1;
  return true;
}

export default function statusBadge(md: MarkdownIt) {
  md.inline.ruler.push("status_badge", statusBadgeRule);
  return md;
}
