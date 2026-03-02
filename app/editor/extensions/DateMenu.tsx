import { action } from "mobx";
import type { WidgetProps } from "@shared/editor/lib/Extension";
import Suggestion from "~/editor/extensions/Suggestion";
import DateMenu from "../components/DateMenu";

/**
 * Extension that provides a date picker menu triggered by //
 */
export default class DateMenuExtension extends Suggestion {
  get defaultOptions() {
    return {
      trigger: "//",
      allowSpaces: false,
      requireSearchTerm: false,
      enabledInCode: false,
    };
  }

  get name() {
    return "date-menu";
  }

  widget = ({ rtl }: WidgetProps) => (
    <DateMenu
      rtl={rtl}
      trigger={this.options.trigger}
      isActive={this.state.open}
      search={this.state.query}
      onClose={action(() => {
        this.state.open = false;
      })}
    />
  );
}
