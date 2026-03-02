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
import statusBadgeRule from "../rules/statusBadge";

/**
 * Status definitions with colors
 */
export const STATUSES = [
  { id: "on-hold", label: "On Hold", color: "#6B7280", bgColor: "#F3F4F6" },
  { id: "todo", label: "Todo", color: "#3B82F6", bgColor: "#EFF6FF" },
  {
    id: "in-progress",
    label: "In Progress",
    color: "#D97706",
    bgColor: "#FEF3C7",
  },
  { id: "in-review", label: "In Review", color: "#8B5CF6", bgColor: "#F3E8FF" },
  { id: "done", label: "Done", color: "#059669", bgColor: "#D1FAE5" },
  { id: "rejected", label: "Rejected", color: "#DC2626", bgColor: "#FEE2E2" },
] as const;

export type StatusId = (typeof STATUSES)[number]["id"];

/**
 * Get status info by ID
 */
export function getStatusById(
  id: string
): (typeof STATUSES)[number] | undefined {
  return STATUSES.find((s) => s.id === id);
}

export default class StatusBadge extends Extension {
  get type() {
    return "node";
  }

  get name() {
    return "status_badge";
  }

  get rulePlugins() {
    return [statusBadgeRule];
  }

  get schema(): NodeSpec {
    return {
      attrs: {
        status: {
          default: "todo",
          validate: "string",
        },
      },
      inline: true,
      group: "inline",
      selectable: true,
      atom: true,
      parseDOM: [
        {
          tag: "span.status-badge",
          getAttrs: (dom: HTMLElement) => ({
            status: dom.dataset.status || "todo",
          }),
        },
      ],
      toDOM: (node) => {
        const statusId = node.attrs.status;
        const statusInfo = getStatusById(statusId);
        const label = statusInfo?.label || statusId;
        const color = statusInfo?.color || "#6B7280";
        const bgColor = statusInfo?.bgColor || "#F3F4F6";

        return [
          "span",
          {
            class: `status-badge status-${statusId}`,
            "data-status": statusId,
            contenteditable: "false",
            style: `
              display: inline-flex;
              align-items: center;
              padding: 2px 8px;
              background-color: ${bgColor};
              color: ${color};
              border-radius: 4px;
              font-size: 0.875em;
              font-weight: 500;
              cursor: pointer;
              user-select: none;
            `
              .replace(/\s+/g, " ")
              .trim(),
          },
          label,
        ];
      },
    };
  }

  component = (props: ComponentProps) => {
    const statusId = props.node.attrs.status;
    const statusInfo = getStatusById(statusId);
    const label = statusInfo?.label || statusId;
    const color = statusInfo?.color || "#6B7280";
    const bgColor = statusInfo?.bgColor || "#F3F4F6";

    return (
      <span
        className={`status-badge status-${statusId}`}
        data-status={statusId}
        contentEditable={false}
        style={{
          display: "inline-flex",
          alignItems: "center",
          padding: "2px 8px",
          backgroundColor: bgColor,
          color: color,
          borderRadius: "4px",
          fontSize: "0.875em",
          fontWeight: 500,
          cursor: "pointer",
          userSelect: "none",
        }}
      >
        {label}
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
    const status = node.attrs.status;
    if (status) {
      state.write(`{status:${status}}`);
    }
  }

  parseMarkdown() {
    return {
      node: "status_badge",
      getAttrs: (tok: Token) => ({
        status: tok.attrGet("status") || "todo",
      }),
    };
  }
}
