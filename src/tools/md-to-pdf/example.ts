import type { Localized } from "@/i18n/locales";

/**
 * Sample document for the "Load example" button, one per UI locale. Each
 * exercises every construct the parser supports, so it doubles as a
 * visible statement of scope: what is not in here is not supported. Keep
 * the translations structurally identical.
 *
 * Fictional throughout — reserved example.com domains, no real people or
 * organisations. See the catalog convention on placeholder copy.
 */
const EN = `# Quarterly Field Report

A short document showing what this tool renders. Everything below is
fictional.

## Summary

The **northern route** survey finished ahead of schedule. Coverage rose to
_94%_, and the two outstanding gaps are now scheduled for the next window.

> Field note: the eastern ridge is still unreachable after heavy rain.
> Re-survey once the access track dries out.

## Findings

1. Signal coverage improved across all three corridors.
2. Two relay masts need replacement hardware.
3. Battery life on the older units drops sharply below freezing.

### Outstanding items

- Replace the mast at waypoint 14
- Re-survey the eastern ridge
  - Requires dry access track
  - Allow two full days
- File the updated coverage map

## Measurements

| Corridor | Coverage | Change | Status |
| :------- | -------: | -----: | :----: |
| North    |      94% |    +6% |   OK   |
| Central  |      88% |    +2% |   OK   |
| East     |      61% |    -1% | Review |

## Model

Coverage follows $c = 1 - e^{-\\lambda t}$ for a survey rate $\\lambda$, and
the expected gap across $n$ corridors is

$$
\\bar{g} = \\frac{1}{n}\\sum_{i=1}^{n} (1 - c_i)
$$

## Sample configuration

The survey units read a small config file at boot:

\`\`\`json
{
  "interval_seconds": 300,
  "corridors": ["north", "central", "east"],
  "retry": { "attempts": 3, "backoff": "exponential" }
}
\`\`\`

Set \`interval_seconds\` no lower than 120 — below that the units drain
their batteries before the collection window closes.

## References

See [the survey handbook](https://example.com/handbook) for the full
methodology, or write to [surveys@example.org](mailto:surveys@example.org)
with corrections.

---

*Prepared by the field team. Figures are provisional until the coverage map
is filed.*
`;

const ES = `# Informe trimestral de campo

Un documento breve que muestra lo que convierte esta herramienta. Todo lo que
aparece abajo es ficticio.

## Resumen

El estudio de la **ruta norte** terminó antes de lo previsto. La cobertura subió
al _94 %_, y las dos zonas pendientes ya están programadas para el próximo periodo.

> Nota de campo: la cresta oriental sigue inaccesible después de las lluvias.
> Repetir el estudio cuando se seque el camino de acceso.

## Hallazgos

1. La cobertura de señal mejoró en los tres corredores.
2. Dos mástiles repetidores necesitan piezas de repuesto.
3. La batería de las unidades más antiguas se agota rápido bajo cero.

### Pendientes

- Reemplazar el mástil del punto de ruta 14
- Repetir el estudio de la cresta oriental
  - Requiere el camino de acceso seco
  - Reservar dos días completos
- Entregar el mapa de cobertura actualizado

## Mediciones

| Corredor | Cobertura | Cambio |  Estado |
| :------- | --------: | -----: | :-----: |
| Norte    |      94 % |   +6 % |   OK    |
| Central  |      88 % |   +2 % |   OK    |
| Este     |      61 % |   -1 % | Revisar |

## Modelo

La cobertura sigue $c = 1 - e^{-\\lambda t}$ para una tasa de estudio $\\lambda$, y
la brecha esperada en $n$ corredores es

$$
\\bar{g} = \\frac{1}{n}\\sum_{i=1}^{n} (1 - c_i)
$$

## Configuración de ejemplo

Las unidades de estudio leen un pequeño archivo de configuración al arrancar:

\`\`\`json
{
  "interval_seconds": 300,
  "corridors": ["north", "central", "east"],
  "retry": { "attempts": 3, "backoff": "exponential" }
}
\`\`\`

No configures \`interval_seconds\` por debajo de 120: con un valor menor, las
unidades agotan la batería antes de que cierre el periodo de recolección.

## Referencias

Consulta [el manual del estudio](https://example.com/handbook) para ver la
metodología completa, o escribe a [surveys@example.org](mailto:surveys@example.org)
con correcciones.

---

*Preparado por el equipo de campo. Las cifras son provisionales hasta que se
entregue el mapa de cobertura.*
`;

export const EXAMPLE_MARKDOWN: Localized<string> = { en: EN, es: ES };
