import { observer } from "mobx-react";
import * as React from "react";
import styled from "styled-components";
import { format, parseISO, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isSameDay } from "date-fns";
import { de } from "date-fns/locale";
import { depths, s } from "@shared/styles";
import { Portal } from "~/components/Portal";
import { useEditor } from "./EditorContext";
import { TextSelection } from "prosemirror-state";

type Props = {
  rtl: boolean;
  isActive: boolean;
  search: string;
  trigger: string;
  onClose: () => void;
};

const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

const DateMenu = (props: Props) => {
  const { view, commands } = useEditor();
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [currentMonth, setCurrentMonth] = React.useState(new Date());
  const [position, setPosition] = React.useState({ top: 0, left: 0 });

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
  }, [props.isActive, view]);

  // Handle click outside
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
      }
    };

    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [props.isActive, props, view]);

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

  const handleSelectDate = React.useCallback((date: Date) => {
    clearTrigger();

    const isoDate = format(date, "yyyy-MM-dd");
    commands.date_badge({ date: isoDate });

    // Add a space after the badge
    const { dispatch } = view;
    dispatch(view.state.tr.insertText(" "));

    props.onClose();
    view.focus();
  }, [clearTrigger, commands, props, view]);

  const generateCalendarDays = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Monday start
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const days: Date[] = [];
    let day = startDate;
    while (day <= endDate) {
      days.push(day);
      day = addDays(day, 1);
    }
    return days;
  };

  const days = generateCalendarDays();
  const today = new Date();

  if (!props.isActive) {
    return null;
  }

  return (
    <Portal>
      <Wrapper ref={menuRef} style={{ top: position.top, left: position.left }}>
        <Header>
          <NavButton onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
            ‹
          </NavButton>
          <MonthYear>
            {format(currentMonth, "MMMM yyyy", { locale: de })}
          </MonthYear>
          <NavButton onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
            ›
          </NavButton>
        </Header>

        <WeekdaysRow>
          {WEEKDAYS.map((day) => (
            <Weekday key={day}>{day}</Weekday>
          ))}
        </WeekdaysRow>

        <DaysGrid>
          {days.map((day, index) => (
            <DayCell
              key={index}
              $isCurrentMonth={isSameMonth(day, currentMonth)}
              $isToday={isSameDay(day, today)}
              onClick={() => handleSelectDate(day)}
            >
              {format(day, "d")}
            </DayCell>
          ))}
        </DaysGrid>

        <TodayButton onClick={() => handleSelectDate(today)}>
          Heute
        </TodayButton>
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
  padding: 12px;
  width: 280px;
  font-family: ${s("fontFamily")};
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
`;

const NavButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px 8px;
  font-size: 18px;
  color: ${s("textSecondary")};
  border-radius: 4px;

  &:hover {
    background: ${s("listItemHoverBackground")};
  }
`;

const MonthYear = styled.span`
  font-weight: 600;
  font-size: 14px;
  color: ${s("text")};
`;

const WeekdaysRow = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
  margin-bottom: 4px;
`;

const Weekday = styled.div`
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: ${s("textSecondary")};
  padding: 4px;
`;

const DaysGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
`;

const DayCell = styled.button<{ $isCurrentMonth: boolean; $isToday: boolean }>`
  background: ${(props) => (props.$isToday ? s("accent") : "transparent")};
  color: ${(props) => {
    if (props.$isToday) return "white";
    if (!props.$isCurrentMonth) return s("textTertiary");
    return s("text");
  }};
  border: none;
  border-radius: 4px;
  padding: 8px;
  cursor: pointer;
  font-size: 13px;
  text-align: center;
  opacity: ${(props) => (props.$isCurrentMonth ? 1 : 0.4)};

  &:hover {
    background: ${(props) => (props.$isToday ? s("accent") : s("listItemHoverBackground"))};
  }
`;

const TodayButton = styled.button`
  width: 100%;
  margin-top: 8px;
  padding: 8px;
  background: ${s("listItemHoverBackground")};
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  color: ${s("text")};

  &:hover {
    background: ${s("backgroundSecondary")};
  }
`;

export default observer(DateMenu);
