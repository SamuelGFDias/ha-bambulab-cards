import { PRINT_STATUS_CARD_EDITOR_NAME } from "./const";
import { MANUFACTURER, PRINTER_MODELS } from "../../const";
import { state } from "lit/decorators.js";
import { customElement } from "../../utils/custom-element";
import { LitElement, html } from "lit";

const filterCombinations = PRINTER_MODELS.map((model) => ({
  manufacturer: MANUFACTURER,
  model: model,
}));


@customElement(PRINT_STATUS_CARD_EDITOR_NAME)
export class PrintControlCardEditor extends LitElement {
  @state() private _config?;
  @state() private hass: any;

  public setConfig(config): void {
    this._config = config;
  }

  // This method dynamically builds the schema based on current config
  _buildSchema() {
    const schema: any[] = [
      {
        name: "printer",
        label: "Impressora",
        selector: { device: { filter: filterCombinations } },
      },
      {
        name: "style",
        label: "Estilo do cartão",
        selector: {
          select: {
            options: [
              { label: "Simples", value: "simple" },
              { label: "Mínimo", value: "minimal" },
              { label: "Gráfico", value: "graphic" },
            ],
          },
        },
      },
    ];

    const coverProgress = {
      name: "cover_progress",
      label: "Preencher a imagem de capa com o progresso da impressão",
      selector: { boolean: true },
    };

    if (this._config?.style === "simple") {
      schema.push({
        name: "ams_style",
        label: "Exibição do AMS",
        selector: {
          select: {
            options: [
              { label: "Carretéis", value: "spool" },
              { label: "Medidores", value: "gauge" },
            ],
          },
        },
      });
      schema.push({
        name: "hide_controls",
        label: "Ocultar controles",
        selector: { boolean: true },
      });
      schema.push(coverProgress);
    }

    if (this._config?.style === "minimal") {
      schema.push({
        name: "show_printer_name",
        label: "Mostrar nome da impressora",
        selector: { boolean: true },
      });

      schema.push({
        name: "show_cover",
        label: "Mostrar capa",
        selector: { boolean: true },
      });

      if (this._config?.show_cover) {
        schema.push(coverProgress);
        schema.push({
          name: "cover_position",
          label: "Posição da capa",
          selector: {
            select: {
              options: [
                { label: "Esquerda", value: "left" },
                { label: "Direita", value: "right" },
              ],
            },
          },
        });
      }

      schema.push({
        name: "show_camera_feed",
        label: "Mostrar imagem da câmera",
        selector: { boolean: true },
      });

      if (this._config?.show_camera_feed) {
        schema.push({
          name: "camera_position",
          label: "Posição da câmera",
          selector: {
            select: {
              options: [
                { label: "Direita", value: "right" },
                { label: "Esquerda", value: "left" },
              ],
            },
          },
        });
      }
    }

    const customEntities: any[] = [
      {
        name: "custom_humidity",
        label: "Sensor de umidade personalizado",
        selector: { entity: { domain: "sensor" } },
      },
      {
        name: "custom_temperature",
        label: "Sensor de temperatura personalizado",
        selector: { entity: { domain: "sensor" } },
      },
      {
        name: "custom_light",
        label: "Luz personalizada",
        selector: { entity: { domain: "light" } },
      },
      // The minimal style has no room for the second light
      ...(this._config?.style !== "minimal"
        ? [{
            name: "custom_light_2",
            label: "Segunda luz",
            selector: { entity: { domain: ["light", "switch"] } },
          }]
        : []),
      {
        name: "custom_power",
        label: "Interruptor de energia",
        selector: { entity: { domain: "switch" } },
      },
    ];

    // The minimal style has no room for this
    if (this._config?.style !== "minimal") {
      customEntities.push({
        name: "custom_power_usage",
        label: "Sensor de consumo de energia",
        selector: { entity: { domain: "sensor", device_class: "power" } },
      });
    }

    if (this._config?.style === "simple") {
      customEntities.push({
        name: "custom_camera",
        label: "Câmera personalizada",
        selector: { entity: { domain: "camera" } },
      });
    }

    schema.push({
      name: "custom_entities",
      type: "expandable",
      title: "Entidades personalizadas",
      expanded: false,
      flatten: true,
      schema: customEntities,
    });

    return schema;
  }

  _handleValueChanged(ev) {
    const messageEvent = new CustomEvent("config-changed", {
      detail: { config: ev.detail.value },
      bubbles: true,
      composed: true,
    });
    this.dispatchEvent(messageEvent);
  }

  render() {
    const schema = this._buildSchema();
    return html`
      <ha-form
        .hass=${this.hass}
        .data=${{ ams_style: "spool", ...this._config }}
        .schema=${schema}
        .computeLabel=${(s) => s.label}
        @value-changed=${this._handleValueChanged}
      ></ha-form>
    `;
  }
}
