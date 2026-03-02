import { observer } from "mobx-react";
import * as React from "react";
import styled from "styled-components";
import { depths, s } from "@shared/styles";
import { Portal } from "~/components/Portal";
import { useEditor } from "./EditorContext";
import { STATUSES } from "@shared/editor/nodes/StatusBadge";

type Props = {
  rtl: boolean;
  isActive: boolean;
  search: string;
  trigger: string;
  onClose: () => void;
};

const StatusMenu = (props: Props) => {
  const { view, commands } = useEditor();
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [position, setPosition] = React.useState({ top: 0, left: 0 });

  // Filter statuses based on search
  const filteredStatuses = React.useMemo(() => {
    if (!props.search) return STATUSES;
    const search = props.search.toLowerCase();
    return STATUSES.filter(
      (s) =>
        s.label.toLowerCase().includes(search) ||
        s.id.toLowerCase().includes(search)
    );
  }, [props.search]);

  // Calculate position when active
  React.useEffect(() => {
    if (!props.isActive) return;

    const { selection } = view.state;
    try {
      const coords = view.coordsAtPos(selection.from);
      const offsetParent = menuRef.current?.offsetParent?.getBoundingClientRect() || { top: 0, left: 0 };

      setPosition({
        top: coords.bottom - offsetParent.top + 8,
        left: coords.left - offsetParent.left,
      });
    } catch {
      // Ignore positioning errors
    }

    // Reset selection when opened
    setSelectedIndex(0);
  }, [props.isActive, view]);

  // Handle keyboard and click outside
  React.useEffect(() => {
    if (!props.isActive) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Element)) {
        props.onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        props.onClose();
        view.focus();
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filteredStatuses.length - 1));
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        const status = filteredStatuses[selectedIndex];
        if (status) {
          handleSelectStatus(status.id);
        }
        return;
      }
    };

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [props.isActive, props, view, filteredStatuses, selectedIndex]);

  const clearTrigger = React.useCallback(() => {
    const { state, dispatch } = view;
    const { selection } = state;
    const searchLen = (props.search ?? "").length;
    const triggerLen = props.trigger.length;

    // Remove trigger and search text
    dispatch(
      state.tr.insertText(
        "",
        Math.max(0, selection.from - searchLen - triggerLen),
        selection.to
      )
    );
  }, [props.search, props.trigger, view]);

  const handleSelectStatus = React.useCallback((statusId: string) => {
    clearTrigger();

    commands.status_badge({ status: statusId });

    // Add a space after the badge
    const { dispatch } = view;
    dispatch(view.state.tr.insertText(" "));

    props.onClose();
    view.focus();
  }, [clearTrigger, commands, props, view]);

  if (!props.isActive) {
    return null;
  }

  return (
    <Portal>
      <Wrapper ref={menuRef} style={{ top: position.top, left: position.left }}>
        <StatusList>
          {filteredStatuses.map((status, index) => (
            <StatusItem
              key={status.id}
              $selected={index === selectedIndex}
              onClick={() => handleSelectStatus(status.id)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <StatusBadge
                style={{
                  backgroundColor: status.bgColor,
                  color: status.color,
                }}
              >
                {status.label}
              </StatusBadge>
            </StatusItem>
          ))}
          {filteredStatuses.length === 0 && (
            <NoResults>Keine Ergebnisse</NoResults>
          )}
        </StatusList>
      </Wrapper>
    </Portal>
  );
};

const Wrapper = styled.div`
  position: absolute;
  z-index: ${depths.editorToolbar};
  background: ${s("menuBackground")};
  border-radius: 8px;
  box-shadow:
    rgba(0, 0, 0, 0.05) 0px 0px 0px 1px,
    rgba(0, 0, 0, 0.08) 0px 4px 8px,
    rgba(0, 0, 0, 0.08) 0px 2px 4px;
  padding: 6px;
  min-width: 160px;
  font-family: ${s("fontFamily")};
`;

const StatusList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const StatusItem = styled.li<{ $selected: boolean }>`
  padding: 6px 8px;
  border-radius: 4px;
  cursor: pointer;
  background: ${(props) => (props.$selected ? s("listItemHoverBackground") : "transparent")};

  &:hover {
    background: ${s("listItemHoverBackground")};
  }
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
`;

const NoResults = styled.div`
  padding: 8px;
  color: ${s("textSecondary")};
  font-size: 13px;
  text-align: center;
`;

export default observer(StatusMenu);
