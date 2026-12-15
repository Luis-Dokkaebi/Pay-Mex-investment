# Pay-Mex-investment

Sitio estático para presentar Pay Mex — Semantic Financial Operating System — a fondos de Venture Capital.

Secciones (rutas por hash en `public/index.html`):

- `#memo` — Investment memo con etiquetas de evidencia
- `#arquitectura` — Whitepaper técnico: orquestación semántica recursiva, autoevolución gobernada, niveles de autonomía
- `#demo` — Demo web en modo sintético: flujo semántico, panel de agentes, métricas, cohortes, módulos y riesgos
- `#modelo` — Modelo financiero editable (36 meses mensual, 5 años anual, escenarios A/B/C, uso de fondos)
- `#mercado` — Método de dimensionamiento, segmentos y mapa competitivo
- `#deck` — Deck de 10 diapositivas
- `#dataroom` — Checklist de data room (estado guardado en `localStorage`)
- `#plan` — Plan de validación de 90 días
- `#comite` — 24 preguntas del comité de inversión

Todas las cifras financieras son simulaciones sobre supuestos editables. Ningún dato está marcado como VALIDADO.

## Desarrollo

Sin build. Servir `public/` con cualquier servidor estático. `vercel.json` publica `public/` con cabeceras de seguridad.

El motor financiero (`public/js/model.js`) es puro y se puede probar con Node:

```bash
node -e 'const M=require("./public/js/model.js"); console.log(M.run(M.SCENARIOS.B).summary)'
```
