import { html, LitElement } from "lit";
import { state } from "lit/decorators.js";
import { customElement } from "../../utils/custom-element";
import { amsDeviceModel, variantFromModel, ams3h3pSlotCount } from "./geo";
import memoizeOne from "memoize-one";

import { AMS_LITE_MODEL, AMS_MODELS, MANUFACTURER } from "../../const";
import { AMS_GRAPHIC_CARD_EDITOR_NAME } from "./const";
import { resolveInfoOptions } from "../../utils/info-options";
import { findConnectedNozzleEntity } from "../shared-components/nozzle-badge/nozzle-badge";

/* The AMS 3H and AMS 3P use vector geometry; only AMS Lite lacks a supported view. */
const AMS_FILTER = AMS_MODELS.filter((m) => m !== AMS_LITE_MODEL).map((model) => ({
  manufacturer: MANUFACTURER,
  model,
}));

@customElement(AMS_GRAPHIC_CARD_EDITOR_NAME)
export class AmsGraphicCardEditor extends LitElement {
  @state() private _config?: any;
  @state() private hass: any;

  // The graphic card's AMS HT picture shows the readings itself
  protected _readingsOnArt = true;

  public setConfig(config: any): void {
    this._config = config;
  }

  private _spoolLabelValue(): string {
    if (this._config?.show_labels === false || this._config?.label_mode === "none") return "none";
    return this._config?.label_mode === "name" ? "name" : "type";
  }

  private _schema = memoizeOne(
    (
      showLabels: boolean,
      slotCount: number,
      hideReadings: boolean,
      dualNozzle: boolean,
    ): any[] => [
      {
        name: "ams",
        label: "AMS",
        selector: { device: { filter: AMS_FILTER } },
      },
      {
        name: "subtitle",
        label: "Título",
        selector: { text: {} },
      },
      ...(dualNozzle
        ? [
            {
              name: "show_nozzle",
              label: "Mostrar bico",
              selector: { boolean: {} },
            },
          ]
        : []),
      ...(slotCount || hideReadings
        ? []
        : [
            {
              name: "show_temperature",
              label: "Mostrar temperatura",
              selector: { boolean: {} },
            },
            {
              name: "show_humidity",
              label: "Mostrar umidade",
              selector: { boolean: {} },
            },
          ]),
      {
        name: "show_remaining",
        label: "Mostrar porcentagem restante",
        selector: { boolean: {} },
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
      ...(!slotCount && showLabels
        ? [
            {
              name: "show_empty_label",
              label: "Mostrar rótulo em slots vazios",
              selector: { boolean: {} },
            },
          ]
        : []),
      ...(slotCount && showLabels
        ? [
            {
              name: "show_empty_label",
              label: "Mostrar rótulo em slots vazios",
              selector: { boolean: {} },
            },
          ]
        : []),
      {
        name: "custom_entities",
        type: "expandable",
        title: "Entidades personalizadas",
        expanded: false,
        flatten: true,
        schema: [
          {
            name: "custom_temperature",
            label: "Sensor de temperatura personalizado",
            selector: { entity: { domain: "sensor" } },
          },
          {
            name: "custom_humidity",
            label: "Sensor de umidade personalizado",
            selector: { entity: { domain: "sensor" } },
          },
          ...(slotCount
            ? [
                ...([] as any[]).concat(
                  ...[1, 2].map((zone) =>
                    ["temperature", "humidity"].map((key) => ({
                      name: `zone_${zone}_${key}_entity`,
                      label: `${slotCount === 7 ? `Zona ${zone}` : zone === 1 ? "Zona de secagem direita" : "Câmara esquerda"}: ${key === "temperature" ? "temperatura" : "umidade"}`,
                      selector: { entity: { domain: "sensor" } },
                    }))
                  )
                ),
              ]
            : []),
        ],
      },
    ]
  );

  protected render() {
    const variantKey = variantFromModel(amsDeviceModel(this.hass?.devices?.[this._config?.ams], this.hass));
    const slotCount = ams3h3pSlotCount(variantKey);
    const show = resolveInfoOptions(this._config, variantKey === "ht", true, this._readingsOnArt);
    const formData = {
      ...this._config,
      show_nozzle: show.nozzle,
      show_temperature: show.temperature,
      show_humidity: show.humidity,
      show_remaining: this._config?.show_remaining !== false,
    };
    const schema = this._schema(
      this._config?.show_labels !== false,
      slotCount,
      this._readingsOnArt && variantKey === "ht",
      !!findConnectedNozzleEntity(this.hass, this._config?.ams)
    );

    return html`
      <ha-form
        .hass=${this.hass}
        .data=${{ ...formData, spool_label: this._spoolLabelValue() }}
        .schema=${schema}
        .computeLabel=${(s: any) => s.label}
        @value-changed=${this._valueChange}
      ></ha-form>
    `;
  }

  private _valueChange(ev: CustomEvent): void {
    let config = (ev as any).detail.value;
    const { spool_label, show_info_bar, ...existingConfig } = config;
    config = {
      ...existingConfig,
      show_labels: spool_label !== "none",
      ...(spool_label === "none" ? {} : { label_mode: spool_label }),
    };
    const event = new Event("config-changed", {
      bubbles: true,
      composed: true,
    });
    (event as any).detail = { config };
    this.dispatchEvent(event);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [AMS_GRAPHIC_CARD_EDITOR_NAME]: AmsGraphicCardEditor;
  }
}
