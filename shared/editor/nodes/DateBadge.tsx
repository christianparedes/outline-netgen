import type { Token } from "markdown-it";
import type {
  NodeSpec,
  Node as ProsemirrorNode,
  NodeType,
  Schema,
} from "prosemirror-model";
import type { Command } from "prosemirror-state";
import { TextSelection } from "prosemirror-state";
import type { Primitive } from "utility-types";
import Extension from "../lib/Extension";
import type { MarkdownSerializerState } from "../lib/markdown/serializer";
import type { ComponentProps } from "../types";
import { format, parseISO } from "date-fns";
import dateBadgeRule from "../rules/dateBadge";

/**
 * Format a date string from ISO to DD.MM.YYYY
 */
function formatDate(isoDate: string): string {
  try {
    const date = parseISO(isoDate);
    return format(date, "dd.MM.yyyy");
  } catch {
    return isoDate;
  }
}

export default class DateBadge extends Extension {
  get type() {
    return "node";
  }

  get name() {
    return "date_badge";
  }

  get rulePlugins() {
    return [dateBadgeRule];
  }

  get schema(): NodeSpec {
    return {
      attrs: {
        date: {
          default: null,
          validate: "string|null",
        },
      },
      inline: true,
      group: "inline",
      selectable: true,
      atom: true,
      parseDOM: [
        {
          tag: "span.date-badge",
          getAttrs: (dom: HTMLElement) => ({
            date: dom.dataset.date || null,
          }),
        },
      ],
      toDOM: (node) => {
        const dateStr = node.attrs.date;
        const displayText = dateStr ? formatDate(dateStr) : "Select date";

        return [
          "span",
          {
            class: "date-badge",
            "data-date": dateStr || "",
            contenteditable: "false",
            style: `
              display: inline-flex;
              align-items: center;
              padding: 2px 8px;
              background-color: #E3F2FD;
              color: #1565C0;
              border-radius: 4px;
              font-size: 0.875em;
              font-weight: 500;
              cursor: pointer;
              user-select: none;
            `.replace(/\s+/g, " ").trim(),
          },
          displayText,
        ];
      },
    };
  }

  component = (props: ComponentProps) => {
    const date = props.node.attrs.date;
    const displayText = date ? formatDate(date) : "Select date";

    return (
      <span
        className="date-badge"
        data-date={date || ""}
        contentEditable={false}
        style={{
          display: "inline-flex",
          alignItems: "center",
          padding: "2px 8px",
          backgroundColor: "#E3F2FD",
          color: "#1565C0",
          borderRadius: "4px",
          fontSize: "0.875em",
          fontWeight: 500,
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        {displayText}
      </span>
    );
  };

  commands({ type }: { type: NodeType; schema: Schema }) {
    return (attrs: Record<string, Primitive>): Command =>
      (state, dispatch) => {
        const { selection } = state;
        const position =
          selection instanceof TextSelection
            ? selection.$cursor?.pos
            : selection.$to.pos;
        if (position === undefined) {
          return false;
        }

        const node = type.create(attrs);
        const transaction = state.tr.insert(position, node);
        dispatch?.(transaction);
        return true;
      };
  }

  toMarkdown(state: MarkdownSerializerState, node: ProsemirrorNode) {
    const date = node.attrs.date;
    if (date) {
      state.write(`{date:${date}}`);
    }
  }

  parseMarkdown() {
    return {
      node: "date_badge",
      getAttrs: (tok: Token) => ({
        date: tok.attrGet("date") || null,
      }),
    };
  }
}
