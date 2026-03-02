import { action } from "mobx";
import type { WidgetProps } from "@shared/editor/lib/Extension";
import Suggestion from "~/editor/extensions/Suggestion";
import StatusMenu from "../components/StatusMenu";

/**
 * Extension that provides a status picker menu triggered by ::
 */
export default class StatusMenuExtension extends Suggestion {
  get defaultOptions() {
    return {
      trigger: "::",
      allowSpaces: false,
      requireSearchTerm: false,
      enabledInCode: false,
    };
  }

  get name() {
    return "status-menu";
  }

  widget = ({ rtl }: WidgetProps) => (
    <StatusMenu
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
