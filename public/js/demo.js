/* Pay-Mex-investment — demo mode. Synthetic case only: no real company, bank or person. */
(function () {
  'use strict';

  const STEPS = [
    {
      name: 'Ingesta', layer: 'A',
      log: [
        ['mu', 'tenant=demo-ferretera-sintetica · objetivo recibido'],
        ['', 'objetivo: "Pagar proforma PI-2291 (USD 48,200) antes del día 9 sin romper caja mínima"'],
        ['ok', '✓ OC-1043.pdf          fuente=ERP        hash=9f2a…  consentimiento=ok'],
        ['ok', '✓ PI-2291.pdf          fuente=correo     hash=41c7…  consentimiento=ok'],
        ['ok', '✓ edo-cta-bancoA-MXN   fuente=API banco  hash=b803…  vigencia=hoy 07:00'],
        ['ok', '✓ edo-cta-bancoB-USD   fuente=API banco  hash=6e11…  vigencia=hoy 07:00'],
        ['ok', '✓ BL-SZX-88217.pdf     fuente=logística  hash=c2d9…'],
        ['wa', '! PI-2291 (copia 2) duplicado detectado → descartado, enlazado al original'],
        ['ok', '✓ 5 documentos válidos · 1 duplicado · 0 sin consentimiento']
      ],
      hot: ['oc', 'pi', 'bl', 'ba', 'bb'], flag: []
    },
    {
      name: 'Interpretación', layer: 'B',
      log: [
        ['', 'extracción estructurada + resolución de entidades'],
        ['ok', '✓ proveedor "Shenzhen Tools Co. (sintético)" = mismo ente en OC, PI y BL (3 fuentes)'],
        ['ok', '✓ incoterm FOB · moneda USD · vencimiento día 9'],
        ['er', '✗ contradicción: PI = USD 48,200 vs OC = USD 47,900'],
        ['mu', '  evidencia: PI-2291 p.1 línea "Freight surcharge USD 300"; OC-1043 sin flete'],
        ['wa', '! incertidumbre registrada: diferencia explicada por flete, requiere confirmación de compras']
      ],
      hot: ['sup', 'pi', 'oc'], flag: ['pi']
    },
    {
      name: 'Contexto', layer: 'C',
      log: [
        ['', 'estado de caja y obligaciones (13 semanas)'],
        ['ok', '✓ saldo USD (banco B): 21,400   saldo MXN (banco A): 1,182,000'],
        ['ok', '✓ obligaciones próximas 30 días: nómina, IVA, 2 proveedores nacionales'],
        ['ok', '✓ caja mínima según política del cliente: MXN 600,000'],
        ['mu', '  linaje: cada saldo apunta a su extracto y hora de corte; nada de otros tenants']
      ],
      hot: ['ba', 'bb', 'emp'], flag: []
    },
    {
      name: 'Plan recursivo', layer: 'D',
      log: [
        ['', 'planificador: max_depth=3 · presupuesto=USD 0.40 · deadline=24h'],
        ['', '1 Pagar PI-2291 dentro de política'],
        ['', '  1.1 Resolver contradicción de monto      → agente proveedores'],
        ['', '  1.2 Fondear USD faltante (≈ 26,800)      → agente tesorería'],
        ['', '      1.2.1 Verificar caja mínima tras conversión'],
        ['', '      1.2.2 Solicitar cotización FX       → agente riesgo FX'],
        ['', '  1.3 Preparar orden de pago               → agente pagos'],
        ['', '  1.4 Conciliar al confirmar               → agente conciliación'],
        ['ok', '✓ sin ciclos · sin tareas duplicadas · coste estimado USD 0.11']
      ],
      hot: ['pi', 'bb', 'ba'], flag: []
    },
    {
      name: 'Agentes', layer: 'E',
      log: [
        ['ok', '✓ [proveedores] flete confirmado por compras (canal interno) → monto objetivo USD 48,200'],
        ['ok', '✓ [tesorería] MXN tras conversión ≈ 691,000 > caja mínima 600,000'],
        ['ok', '✓ [riesgo FX] cotización de proveedor autorizado: válida 15 min'],
        ['ok', '✓ [pagos] orden preparada · NO ejecutada (Nivel 2)'],
        ['mu', '  cada agente usó solo herramientas de su manifiesto; coste real USD 0.09']
      ],
      hot: ['sup', 'bb', 'ba', 'pay'], flag: []
    },
    {
      name: 'Validación', layer: 'F',
      log: [
        ['', 'validadores independientes (reglas deterministas + segundo evaluador)'],
        ['ok', '✓ invariante: monto orden = monto PI confirmado'],
        ['ok', '✓ invariante: beneficiario = cuenta registrada hace 14 meses, sin cambios'],
        ['ok', '✓ invariante: caja proyectada ≥ caja mínima en las 13 semanas'],
        ['ok', '✓ 100% de afirmaciones con puntero a evidencia'],
        ['wa', '! acción financiera irreversible → requiere aprobación humana']
      ],
      hot: ['pay', 'sup'], flag: []
    },
    {
      name: 'Aprobación humana', layer: 'F',
      log: [
        ['', 'solicitud enviada a: rol "Director financiero" (MFA requerido)'],
        ['', 'resumen: pagar USD 48,200 a proveedor existente · FX cotizado · caja mínima respetada'],
        ['wa', '⏸ esperando aprobación… (en esta demo se aprueba de forma simulada)'],
        ['ok', '✓ aprobado (SIMULACIÓN) · firma registrada en ledger']
      ],
      hot: ['pay', 'emp'], flag: []
    },
    {
      name: 'Ejecución y conciliación', layer: 'G',
      log: [
        ['', 'ejecución solo vía proveedor autorizado (sandbox en modo demo)'],
        ['ok', '✓ conversión MXN→USD confirmada por proveedor'],
        ['ok', '✓ pago enviado · referencia SBX-000123'],
        ['ok', '✓ conciliación: cargo en banco B = orden = PI-2291 · estado: cerrado'],
        ['mu', '  Pay Mex no custodia fondos ni ejecuta transferencias por cuenta propia']
      ],
      hot: ['pay', 'bb', 'pi'], flag: []
    },
    {
      name: 'Evidencia y mejora', layer: 'G',
      log: [
        ['ok', '✓ registro inmutable: 31 eventos, 6 documentos, 4 agentes, 1 aprobación'],
        ['', 'observación: 3 de las últimas 10 PI incluyen flete no presente en la OC'],
        ['', 'hipótesis: añadir regla "flete en PI" al validador de proveedores'],
        ['', 'evaluación offline contra 120 casos sintéticos y autorizados: +2.5 pp contradicciones resueltas'],
        ['wa', '! cambio pendiente de aprobación humana → canary 10% → rollback automático si regresión'],
        ['mu', '  aprendizaje con datos de este tenant; no se comparte con otros clientes']
      ],
      hot: ['oc', 'pi'], flag: []
    }
  ];

  const NODES = [
    { id: 'emp', x: 260, y: 30, t: 'Empresa (sintética)', s: 'tenant demo' },
    { id: 'oc', x: 60, y: 120, t: 'OC-1043', s: 'USD 47,900' },
    { id: 'pi', x: 260, y: 120, t: 'PI-2291', s: 'USD 48,200 · vence d9' },
    { id: 'bl', x: 460, y: 120, t: 'BL-SZX-88217', s: 'embarque FOB' },
    { id: 'sup', x: 260, y: 210, t: 'Proveedor', s: 'Shenzhen Tools (sint.)' },
    { id: 'ba', x: 60, y: 290, t: 'Cuenta banco A', s: 'MXN' },
    { id: 'bb', x: 460, y: 290, t: 'Cuenta banco B', s: 'USD' },
    { id: 'pay', x: 260, y: 290, t: 'Orden de pago', s: 'preparada · N2' }
  ];
  const EDGES = [
    ['emp', 'oc', 'emite'], ['emp', 'pi', 'recibe'], ['oc', 'pi', 'respalda'], ['pi', 'bl', 'embarca'],
    ['pi', 'sup', 'emitida por'], ['emp', 'ba', 'titular'], ['emp', 'bb', 'titular'], ['pay', 'sup', 'beneficiario'],
    ['bb', 'pay', 'fondea'], ['ba', 'bb', 'FX']
  ];

  let step = 0;
  let timer = null;

  const el = (tag, attrs, text) => {
    const n = document.createElement(tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (text !== undefined) n.textContent = text;
    return n;
  };

  function renderGraph(hot, flag) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 600 340');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Grafo semántico del caso sintético');
    const mk = (tag, attrs, text) => {
      const n = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      if (text !== undefined) n.textContent = text;
      return n;
    };
    const pos = Object.fromEntries(NODES.map((n) => [n.id, n]));
    const W = 128, H = 40;
    EDGES.forEach(([a, b, label]) => {
      const A = pos[a], B = pos[b];
      const isHot = hot.includes(a) && hot.includes(b);
      const x1 = A.x + W / 2, y1 = A.y + H / 2, x2 = B.x + W / 2, y2 = B.y + H / 2;
      svg.appendChild(mk('line', { x1, y1, x2, y2, class: 'edge' + (isHot ? ' hot' : '') }));
      svg.appendChild(mk('text', { x: (x1 + x2) / 2 + 4, y: (y1 + y2) / 2 - 3, class: 'elabel' }, label));
    });
    NODES.forEach((n) => {
      const cls = 'node' + (flag.includes(n.id) ? ' flag' : hot.includes(n.id) ? ' hot' : '');
      const g = mk('g', { class: cls, transform: `translate(${n.x},${n.y})` });
      g.appendChild(mk('rect', { width: W, height: H, rx: 7 }));
      g.appendChild(mk('text', { x: 10, y: 17 }, n.t));
      g.appendChild(mk('text', { x: 10, y: 31, class: 't2' }, n.s));
      svg.appendChild(g);
    });
    document.getElementById('demo-graph').replaceChildren(svg);
  }

  function render() {
    const s = STEPS[step];
    const bar = document.getElementById('demo-steps');
    bar.replaceChildren(...STEPS.map((st, i) => {
      const b = el('button', { class: 'flow-step' + (i < step ? ' done' : i === step ? ' current' : ''), type: 'button' }, (i + 1) + '. ' + st.name);
      b.addEventListener('click', () => { stop(); step = i; render(); });
      return b;
    }));
    const log = document.getElementById('demo-log');
    const lines = [];
    STEPS.slice(0, step + 1).forEach((st, i) => {
      lines.push(el('div', { class: 'mu' }, `── ${i + 1}. ${st.name} · capa ${st.layer} ──`));
      st.log.forEach(([cls, text]) => lines.push(el('div', cls ? { class: cls } : null, text)));
    });
    log.replaceChildren(...lines);
    log.scrollTop = log.scrollHeight;
    document.getElementById('demo-layer').textContent = 'Capa ' + s.layer;
    document.getElementById('demo-stepname').textContent = (step + 1) + ' / ' + STEPS.length + ' · ' + s.name;
    renderGraph(s.hot, s.flag);
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
    const p = document.getElementById('demo-play');
    if (p) p.textContent = '▶ Reproducir';
  }

  function play() {
    if (timer) { stop(); return; }
    if (step >= STEPS.length - 1) step = 0;
    document.getElementById('demo-play').textContent = '⏸ Pausa';
    render();
    timer = setInterval(() => {
      if (step >= STEPS.length - 1) { stop(); return; }
      step += 1;
      render();
    }, 2600);
  }

  function renderAgents() {
    const tbody = document.getElementById('agents-body');
    if (!tbody) return;
    tbody.replaceChildren(...window.PAYMEX.AGENTS.map((a) => {
      const tr = el('tr');
      tr.appendChild(el('td', null, a.name));
      tr.appendChild(el('td', { class: 'mono' }, a.level));
      tr.appendChild(el('td', null, a.perms));
      tr.appendChild(el('td', null, a.tools));
      tr.appendChild(el('td', null, a.abstain));
      return tr;
    }));
  }

  function renderModules() {
    const tbody = document.getElementById('modules-body');
    if (!tbody) return;
    tbody.replaceChildren(...window.PAYMEX.MODULES.map((m) => {
      const tr = el('tr');
      tr.appendChild(el('td', null, m.m));
      tr.appendChild(el('td', null, m.phase));
      const td = el('td');
      td.appendChild(el('span', { class: 'tag t-pen' }, 'PENDIENTE DE EVIDENCIA'));
      tr.appendChild(td);
      return tr;
    }));
  }

  function renderRisks() {
    const tbody = document.getElementById('risks-body');
    if (!tbody) return;
    tbody.replaceChildren(...window.PAYMEX.RISKS.map((r) => {
      const tr = el('tr');
      tr.appendChild(el('td', null, r.r));
      const td = el('td');
      td.appendChild(el('span', { class: 'chip ' + (r.sev === 'Alta' ? 'block' : 'hold') }, r.sev));
      tr.appendChild(td);
      tr.appendChild(el('td', null, r.mit));
      return tr;
    }));
  }

  /* Synthetic cohort example: clearly labelled, never presented as Pay Mex data. */
  function renderCohorts(show) {
    const host = document.getElementById('cohort-table');
    const note = document.getElementById('cohort-note');
    if (!show) {
      const t = el('table', { class: 'dense heat' });
      const hr = el('tr');
      ['Cohorte', 'Altas', 'D7', 'D30', 'D60', 'D90'].forEach((h, i) => hr.appendChild(el('th', i ? { class: 'num' } : null, h)));
      const th = el('thead'); th.appendChild(hr);
      const tb = el('tbody');
      const tr = el('tr');
      const td = el('td', { colspan: '6' });
      td.appendChild(el('span', { class: 'tag t-pen' }, 'PENDIENTE DE EVIDENCIA'));
      td.appendChild(document.createTextNode(' Se calcula al cargar el export del tracker: id seudonimizado, fecha de alta y eventos con fecha.'));
      tr.appendChild(td); tb.appendChild(tr);
      t.append(th, tb);
      host.replaceChildren(t);
      note.textContent = '';
      return;
    }
    const cohorts = [['Sem 1', 14, [64, 43, 36, 29]], ['Sem 2', 11, [73, 45, 36, null]], ['Sem 3', 9, [56, 44, null, null]], ['Sem 4', 12, [67, null, null, null]], ['Sem 5', 6, [null, null, null, null]]];
    const t = el('table', { class: 'dense heat' });
    const hr = el('tr');
    ['Cohorte (ejemplo)', 'Altas', 'D7', 'D30', 'D60', 'D90'].forEach((h, i) => hr.appendChild(el('th', i ? { class: 'num' } : null, h)));
    const th = el('thead'); th.appendChild(hr);
    const tb = el('tbody');
    cohorts.forEach(([name, n, vals]) => {
      const tr = el('tr');
      tr.appendChild(el('td', null, name));
      tr.appendChild(el('td', { class: 'num' }, String(n)));
      vals.forEach((v) => {
        const style = v === null ? '' : `background: rgba(14,107,82,${(v / 100 * 0.55).toFixed(2)}); color:${v > 55 ? '#fff' : 'inherit'}`;
        tr.appendChild(el('td', { class: 'num', style }, v === null ? '·' : v + '%'));
      });
      tb.appendChild(tr);
    });
    t.append(th, tb);
    host.replaceChildren(t);
    note.textContent = 'SIMULACIÓN: números inventados para mostrar el formato. No describen a los 52 usuarios ni a ningún cliente.';
  }

  function init() {
    if (!document.getElementById('demo-log')) return;
    document.getElementById('demo-prev').addEventListener('click', () => { stop(); step = Math.max(0, step - 1); render(); });
    document.getElementById('demo-next').addEventListener('click', () => { stop(); step = Math.min(STEPS.length - 1, step + 1); render(); });
    document.getElementById('demo-play').addEventListener('click', play);
    const toggle = document.getElementById('cohort-toggle');
    toggle.addEventListener('click', () => {
      const on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', String(on));
      renderCohorts(on);
    });
    render();
    renderAgents();
    renderModules();
    renderRisks();
    renderCohorts(false);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
