import { SPOOL_CARD_EDITOR_NAME } from "./const";
import { MANUFACTURER, AMS_MODELS_WITH_EXTERNAL_SPOOL, AMS_3H_3P_TRAYS } from "../../const";
import { state } from "lit/decorators.js";
import { customElement } from "../../utils/custom-element";
import { LitElement, html } from "lit";
import memoizeOne from "memoize-one";

// https://www.home-assistant.io/docs/blueprint/selectors/#select-selector
const filterCombinations = AMS_MODELS_WITH_EXTERNAL_SPOOL.map((model) => ({
  manufacturer: MANUFACTURER,
  model: model,
}));

@customElement(SPOOL_CARD_EDITOR_NAME)
export class SpoolCardEditor extends LitElement {
  @state() private _config?;
  @state() private hass: any;

  public setConfig(config): void {
    this._config = config;
  }

  // The AMS 3H has nine trays and the AMS 3P seven, every other AMS four
  private _schema = memoizeOne((showInfoBar: boolean, trayCount: number) => [
    {
      name: "spool",
      label: "Carretel",
      selector: {
        device: {
          filter: filterCombinations
        }
     },
    },
    { 
      name: "show_info_bar",
      label: "Mostrar barra de informações",
      selector: {
        boolean: true
      }
    },
    ...(showInfoBar ? [
        {
          name: "subtitle",
          label: "Subtítulo",
          selector: { text: {} },
        },
      ] : ""),
    {
      name: "tray",
      label: "Bandeja",
      selector: { number: { min: 1, max: trayCount, step: 1 } },
      default: 1,
    },
    {
      name: "show_slot_number",
      label: "Mostrar número do slot",
      selector: { boolean: true },
      default: true,
    },
    {
      name: "spool_label",
      label: "Rótulo do carretel",
      selector: {
        select: {
          mode: "list",
          options: [
            { label: "Desligado", value: "none" },
            { label: "Tipo de filamento", value: "type" },
            { label: "Nome do filamento", value: "name" },
          ],
        },
      },
    },
    {
      name: "spool_anim_reflection",
      label: "Animação do carretel ativo: reflexo de luz",
      selector: { boolean: true },
      default: true,
    },
    {
      name: "spool_anim_wiggle",
      label: "Animação do carretel ativo: balanço",
      selector: { boolean: true },
      default: true,
    },
  ]);

  render() {
    const trays = AMS_3H_3P_TRAYS[this.hass?.devices?.[this._config?.spool]?.model] ?? 4;
    const schema = this._schema(this._config?.show_info_bar, trays);
    
    return html`
      <div>
        <ha-form
          .hass=${this.hass}
          .data=${{
            ...this._config,
            show_slot_number: this._config?.show_slot_number !== false,
            spool_label:
              this._config?.label_mode === "none"
                ? "none"
                : this._config?.label_mode === "type" || this._config?.label_mode === "name"
                  ? this._config.label_mode
                  : this._config?.show_type
                    ? "name"
                    : "none",
          }}
          .schema=${schema}
          .computeLabel=${(s) => s.label}
          @value-changed=${this._valueChange}
        ></ha-form>
      </div>
    `;
  }

  private _valueChange(ev: CustomEvent): void {
    const { spool_label, ...config } = ev.detail.value;
    const nextConfig = {
      ...config,
      show_type: spool_label !== "none",
      ...(spool_label === "none" ? {} : { label_mode: spool_label }),
    };

    const event = new Event("config-changed", {
      bubbles: true,
      composed: true,
    });
    event["detail"] = { config: nextConfig };
    this.dispatchEvent(event);
  }
}
