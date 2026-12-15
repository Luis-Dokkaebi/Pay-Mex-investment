/* Pay-Mex-investment — financial model UI (simulator, unit economics, use of funds). */
(function () {
  'use strict';
  const M = window.PMModel;

  const FIELDS = [
    ['Clientes y adopción', [
      ['startOrgs', 'Organizaciones de pago al inicio', 'org'],
      ['newOrgsM1', 'Nuevas organizaciones mes 1', 'org/mes'],
      ['newOrgsGrowth', 'Crecimiento mensual de altas', '%'],
      ['maxNewOrgs', 'Capacidad máx. de onboarding', 'org/mes'],
      ['churn', 'Churn mensual de clientes', '%'],
      ['usersPerOrg', 'Usuarios activos por organización', 'usuarios']
    ]],
    ['Ingresos', [
      ['arpa', 'ARPA SaaS', 'USD/mes'],
      ['expansion', 'Expansión mensual por módulos', '%'],
      ['implFee', 'Tarifa de implementación', 'USD'],
      ['txStartMonth', 'Mes de inicio transaccional', 'mes'],
      ['txPerOrg', 'Transacciones por organización', 'tx/mes'],
      ['ticket', 'Ticket promedio (GMV)', 'USD'],
      ['takeRate', 'Take rate neto', '%'],
      ['txCostShare', 'Coste de proveedor sobre ingreso tx', '%']
    ]],
    ['Coste de servir y adquisición', [
      ['inferencePerOrg', 'Inferencia y herramientas', 'USD/org/mes'],
      ['hostingPerOrg', 'Infraestructura por organización', 'USD/org/mes'],
      ['supportPerOrg', 'Soporte por organización', 'USD/org/mes'],
      ['onboardingCost', 'Coste de onboarding', 'USD/org'],
      ['cac', 'CAC combinado (ventas y marketing)', 'USD/org']
    ]],
    ['Equipo y gastos', [
      ['headcount0', 'Personas al inicio', 'FTE'],
      ['hiresPerQuarter', 'Contrataciones por trimestre', 'FTE'],
      ['loadedSalary', 'Coste cargado por persona', 'USD/mes'],
      ['salaryInflation', 'Incremento salarial anual', '%'],
      ['fixedOpex', 'Opex fijo: seguridad, auditoría, legal, G&A', 'USD/mes'],
      ['opexGrowth', 'Crecimiento anual del opex fijo', '%'],
      ['capexMonthly', 'Capex', 'USD/mes']
    ]],
    ['Capital de trabajo e impuestos', [
      ['dso', 'Días de cobro (DSO)', 'días'],
      ['badDebt', 'Impagos y devoluciones', '%'],
      ['dpo', 'Días de pago (DPO)', 'días'],
      ['taxRate', 'Tasa efectiva de impuestos', '%']
    ]],
    ['Caja y financiación (editable, no asumida)', [
      ['startCash', 'Caja inicial', 'USD'],
      ['minCashBuffer', 'Caja mínima requerida', 'USD'],
      ['round1Amount', 'Ronda 1: importe', 'USD'],
      ['round1Month', 'Ronda 1: mes', 'mes'],
      ['round2Amount', 'Ronda 2: importe', 'USD'],
      ['round2Month', 'Ronda 2: mes', 'mes']
    ]]
  ];

  const FUNDS = [
    ['Producto e ingeniería', 32], ['Infraestructura y seguridad', 10], ['Ventas y marketing', 18],
    ['Implementación y customer success', 14], ['Legal y cumplimiento', 10], ['Capital de trabajo', 6], ['Contingencia', 10]
  ];

  let state = { ...M.SCENARIOS.B };
  let scenarioKey = 'B';
  let funds = FUNDS.map(([name, share]) => ({ name, share }));

  const usd = (v, digits = 0) => {
    if (!isFinite(v)) return '—';
    const abs = Math.abs(v);
    if (abs >= 1e6) return (v < 0 ? '-' : '') + 'US$' + (abs / 1e6).toFixed(2) + ' M';
    if (abs >= 1e4) return (v < 0 ? '-' : '') + 'US$' + (abs / 1e3).toFixed(0) + ' k';
    return (v < 0 ? '-' : '') + 'US$' + abs.toLocaleString('en-US', { maximumFractionDigits: digits });
  };
  const num = (v, d = 0) => (isFinite(v) ? v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—');
  const pctf = (v) => (isFinite(v) ? (v * 100).toFixed(0) + '%' : '—');
  const el = (tag, attrs, text) => {
    const n = document.createElement(tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (text !== undefined) n.textContent = text;
    return n;
  };

  function renderInputs() {
    const host = document.getElementById('fin-inputs');
    host.replaceChildren();
    FIELDS.forEach(([group, fields]) => {
      const fs = el('fieldset');
      fs.appendChild(el('legend', null, group));
      const grid = el('div', { class: 'inputs' });
      fields.forEach(([key, label, unit]) => {
        const f = el('div', { class: 'field' });
        const id = 'in-' + key;
        f.appendChild(el('label', { for: id }, label + ' (' + unit + ')'));
        const input = el('input', { id, type: 'number', step: 'any', min: '0', inputmode: 'decimal' });
        input.value = String(state[key]);
        input.addEventListener('input', () => {
          const v = parseFloat(input.value);
          if (!Number.isFinite(v) || v < 0) return;
          state = { ...state, [key]: v };
          scenarioKey = 'custom';
          markScenario();
          recompute();
        });
        f.appendChild(input);
        grid.appendChild(f);
      });
      fs.appendChild(grid);
      host.appendChild(fs);
    });
  }

  function markScenario() {
    document.querySelectorAll('[data-scenario]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.scenario === scenarioKey));
    });
    const lbl = document.getElementById('fin-scn-label');
    lbl.textContent = scenarioKey === 'custom' ? 'Escenario personalizado' : M.SCENARIOS[scenarioKey].label;
  }

  function kpi(label, value, sub, tag) {
    const k = el('div', { class: 'kpi' });
    const l = el('div', { class: 'k-label' });
    l.appendChild(el('span', null, label));
    l.appendChild(el('span', { class: 'tag t-sim' }, tag || 'SIMULACIÓN'));
    k.appendChild(l);
    k.appendChild(el('div', { class: 'k-value' }, value));
    if (sub) k.appendChild(el('div', { class: 'k-sub' }, sub));
    return k;
  }

  function renderKpis(res, need) {
    const s = res.summary;
    const host = document.getElementById('fin-kpis');
    host.replaceChildren(
      kpi('ARR mes 12', usd(s.arr12), 'MRR × 12, sin implementación ni tx'),
      kpi('ARR mes 36', usd(s.arr36), num(s.orgs36) + ' organizaciones · ' + num(s.users36) + ' usuarios'),
      kpi('Punto de equilibrio EBITDA', s.breakeven ? 'Mes ' + s.breakeven : 'No en 60 meses', s.cashBreakeven ? 'Flujo libre ≥ 0 desde mes ' + s.cashBreakeven : 'Flujo libre negativo en el horizonte'),
      kpi('Necesidad de capital', usd(need.need), 'Para no bajar de la caja mínima sin rondas'),
      kpi('Caja mínima (con rondas)', usd(s.minCash), 'Mes ' + s.minCashMonth),
      kpi('Burn inicial / runway', usd(s.burnStart) + '/mes', isFinite(s.runwayStart) ? num(s.runwayStart, 1) + ' meses con caja inicial' : 'Sin burn'),
      kpi('LTV / CAC cargado', isFinite(s.ltvCac) ? num(s.ltvCac, 1) + 'x' : '—', 'LTV ' + usd(s.ltv) + ' · CAC ' + usd(s.cacLoaded)),
      kpi('CAC payback', isFinite(s.payback) ? num(s.payback, 1) + ' meses' : '—', 'Margen bruto unitario ' + pctf(s.unitGM))
    );
  }

  function lineChart(hostId, series, opts) {
    const host = document.getElementById(hostId);
    const W = 640, H = 220, L = 74, R = 12, T = 12, B = 26;
    const all = series.flatMap((s) => s.values);
    let min = Math.min(0, ...all), max = Math.max(0, ...all);
    if (max === min) max = min + 1;
    const n = series[0].values.length;
    const x = (i) => L + (i / (n - 1)) * (W - L - R);
    const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', opts.label);
    const add = (tag, attrs, text) => {
      const node = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
      if (text !== undefined) node.textContent = text;
      svg.appendChild(node);
      return node;
    };
    for (let g = 0; g <= 4; g++) {
      const v = min + (g / 4) * (max - min);
      add('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid-line' });
      add('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, usd(v));
    }
    if (min < 0) add('line', { x1: L, x2: W - R, y1: y(0), y2: y(0), class: 'zero' });
    [12, 24, 36, 48, 60].filter((m) => m <= n).forEach((m) => add('text', { x: x(m - 1), y: H - 8, 'text-anchor': 'middle' }, 'M' + m));
    series.forEach((s) => {
      const d = s.values.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
      add('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round' });
    });
    host.replaceChildren(svg);
    const legend = document.getElementById(hostId + '-legend');
    if (legend) {
      legend.replaceChildren(...series.map((s) => {
        const sp = el('span', { class: 'small' });
        const sw = el('span', { style: `display:inline-block;width:10px;height:3px;background:${s.color};margin-right:6px;vertical-align:middle` });
        sp.appendChild(sw);
        sp.appendChild(document.createTextNode(s.name));
        return sp;
      }));
    }
  }

  const MONTH_ROWS = [
    ['Organizaciones activas', 'orgs', 'n'], ['Nuevas organizaciones', 'newOrgs', 'n1'], ['MRR', 'mrr', 'u'], ['ARR', 'arr', 'u'],
    ['Ingreso implementación', 'implRevenue', 'u'], ['GMV coordinado (no es ingreso)', 'gmv', 'u'], ['Ingreso transaccional neto', 'txRevenue', 'u'],
    ['Ingreso total', 'revenue', 'u', true], ['Coste de ventas', 'cogs', 'u'], ['Margen bruto', 'grossProfit', 'u', true], ['Margen bruto %', 'grossMargin', 'p'],
    ['Nómina', 'payroll', 'u'], ['Adquisición (CAC)', 'acquisition', 'u'], ['Opex fijo', 'opex', 'u'], ['EBITDA', 'ebitda', 'u', true],
    ['Cobros', 'collected', 'u'], ['Pagos', 'paid', 'u'], ['Impuestos', 'tax', 'u'], ['Flujo operativo', 'operatingCF', 'u'], ['Capex', 'capex', 'u'],
    ['Flujo de caja libre', 'fcf', 'u', true], ['Financiación', 'funding', 'u'], ['Caja final', 'cash', 'u', true], ['Personas (FTE)', 'headcount', 'n']
  ];

  function fmtCell(v, kind) {
    if (kind === 'p') return pctf(v);
    if (kind === 'n') return num(v);
    if (kind === 'n1') return num(v, 1);
    return Math.round(v).toLocaleString('en-US');
  }

  function renderMonthly(months) {
    const host = document.getElementById('fin-monthly');
    const table = el('table', { class: 'dense' });
    const head = el('tr');
    head.appendChild(el('th', { class: 'sticky-col' }, 'USD · mes'));
    months.slice(0, 36).forEach((m) => head.appendChild(el('th', { class: 'num' }, 'M' + m.t)));
    const thead = el('thead');
    thead.appendChild(head);
    const tbody = el('tbody');
    MONTH_ROWS.forEach(([label, key, kind, strong]) => {
      const tr = el('tr', strong ? { class: 'row-strong' } : null);
      tr.appendChild(el('td', { class: 'sticky-col' }, label));
      months.slice(0, 36).forEach((m) => {
        const v = m[key];
        tr.appendChild(el('td', { class: 'num' + (v < 0 ? ' neg' : '') }, fmtCell(v, kind)));
      });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    host.replaceChildren(table);
  }

  function renderAnnual(months) {
    const years = M.annual(months);
    const rows = [
      ['Ingreso SaaS', 'saas'], ['Ingreso implementación', 'impl'], ['Ingreso transaccional neto', 'tx'], ['Ingreso total', 'revenue', true],
      ['GMV coordinado (no es ingreso)', 'gmv'], ['Margen bruto', 'grossProfit'], ['Margen bruto %', 'grossMargin', false, 'p'],
      ['EBITDA', 'ebitda', true], ['Flujo operativo', 'operatingCF'], ['Capex', 'capex'], ['Flujo de caja libre', 'fcf', true],
      ['Financiación', 'funding'], ['Caja al cierre', 'cash', true], ['ARR al cierre', 'arr'], ['Organizaciones al cierre', 'orgs', false, 'n'], ['FTE al cierre', 'headcount', false, 'n']
    ];
    const table = el('table', { class: 'dense' });
    const head = el('tr');
    head.appendChild(el('th', { class: 'sticky-col' }, 'USD · año'));
    years.forEach((y) => head.appendChild(el('th', { class: 'num' }, 'Año ' + y.year)));
    const thead = el('thead');
    thead.appendChild(head);
    const tbody = el('tbody');
    rows.forEach(([label, key, strong, kind]) => {
      const tr = el('tr', strong ? { class: 'row-strong' } : null);
      tr.appendChild(el('td', { class: 'sticky-col' }, label));
      years.forEach((y) => tr.appendChild(el('td', { class: 'num' + (y[key] < 0 ? ' neg' : '') }, fmtCell(y[key], kind || 'u'))));
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    document.getElementById('fin-annual').replaceChildren(table);
  }

  function renderFunds() {
    const amountInput = document.getElementById('uof-amount');
    const amount = Math.max(0, parseFloat(amountInput.value) || 0);
    const total = funds.reduce((s, f) => s + f.share, 0);
    const tbody = document.getElementById('uof-body');
    tbody.replaceChildren(...funds.map((f, idx) => {
      const tr = el('tr');
      tr.appendChild(el('td', null, f.name));
      const td = el('td', { class: 'num' });
      const inp = el('input', { type: 'number', min: '0', max: '100', step: '1', 'aria-label': 'Porcentaje ' + f.name, style: 'width:70px;padding:4px 6px;border:1px solid var(--line-2);border-radius:6px;text-align:right' });
      inp.value = String(f.share);
      inp.addEventListener('change', () => {
        const v = parseFloat(inp.value);
        if (!Number.isFinite(v) || v < 0 || v > 100) { inp.value = String(f.share); return; }
        funds = funds.map((g, j) => (j === idx ? { ...g, share: v } : g));
        renderFunds();
      });
      td.appendChild(inp);
      tr.appendChild(td);
      tr.appendChild(el('td', { class: 'num' }, amount > 0 ? usd(amount * f.share / 100) : 'Definir importe'));
      return tr;
    }));
    const foot = document.getElementById('uof-total');
    foot.textContent = 'Total: ' + total + '%' + (total !== 100 ? ' — debe sumar 100%' : '');
    foot.className = total !== 100 ? 'sum-bad' : 'muted';
  }

  function exportCsv(months) {
    const keys = ['t', 'orgs', 'newOrgs', 'mrr', 'arr', 'implRevenue', 'gmv', 'txRevenue', 'revenue', 'cogs', 'grossProfit', 'payroll', 'acquisition', 'opex', 'ebitda', 'collected', 'paid', 'tax', 'operatingCF', 'capex', 'fcf', 'funding', 'cash', 'headcount'];
    const lines = ['# Pay-Mex-investment · SIMULACIÓN con supuestos editables · no son datos observados', keys.join(',')];
    months.forEach((m) => lines.push(keys.map((k) => (typeof m[k] === 'number' ? m[k].toFixed(2) : m[k])).join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'paymex-modelo-' + scenarioKey + '.csv' });
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  let last = null;
  function recompute() {
    const res = M.run(state);
    const need = M.capitalNeed(state);
    last = res;
    renderKpis(res, need);
    const ms = res.months;
    lineChart('chart-rev', [
      { name: 'MRR', values: ms.map((m) => m.mrr), color: '#0e6b52' },
      { name: 'Ingreso total', values: ms.map((m) => m.revenue), color: '#111111' },
      { name: 'EBITDA', values: ms.map((m) => m.ebitda), color: '#b3541e' }
    ], { label: 'MRR, ingreso total y EBITDA mensual en 60 meses' });
    lineChart('chart-cash', [
      { name: 'Caja con rondas', values: ms.map((m) => m.cash), color: '#111111' },
      { name: 'Flujo de caja libre', values: ms.map((m) => m.fcf), color: '#2f6fb3' }
    ], { label: 'Caja y flujo de caja libre mensual en 60 meses' });
    renderMonthly(ms);
    renderAnnual(ms);
  }

  function init() {
    if (!document.getElementById('fin-inputs')) return;
    document.querySelectorAll('[data-scenario]').forEach((b) => {
      b.addEventListener('click', () => {
        scenarioKey = b.dataset.scenario;
        state = { ...M.SCENARIOS[scenarioKey] };
        renderInputs();
        markScenario();
        recompute();
      });
    });
    document.getElementById('fin-csv').addEventListener('click', () => last && exportCsv(last.months));
    document.getElementById('uof-amount').addEventListener('input', renderFunds);
    renderInputs();
    markScenario();
    recompute();
    renderFunds();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
