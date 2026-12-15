/* Pay-Mex-investment — router, architecture map, data room, IC questions, 90-day plan, deck. */
(function () {
  'use strict';
  const D = window.PAYMEX;
  const DR_KEY = 'paymex-dataroom-v1';
  const STATES = ['PENDIENTE', 'EN PREPARACIÓN', 'VALIDADO'];
  const TAGS = {
    val: ['t-val', 'VALIDADO'], rep: ['t-rep', 'REPORTADO POR EL EQUIPO'], hip: ['t-hip', 'HIPÓTESIS'],
    sup: ['t-sup', 'SUPUESTO'], sim: ['t-sim', 'SIMULACIÓN'], pen: ['t-pen', 'PENDIENTE DE EVIDENCIA']
  };

  const el = (tag, attrs, text) => {
    const n = document.createElement(tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const tag = (key) => el('span', { class: 'tag ' + TAGS[key][0] }, TAGS[key][1]);

  /* ---------- Router ---------- */
  function route() {
    const id = (location.hash || '#memo').slice(1).split('/')[0];
    const target = document.getElementById('view-' + id) ? id : 'memo';
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + target));
    document.querySelectorAll('.nav a').forEach((a) => {
      const on = a.getAttribute('href') === '#' + target;
      a.classList.toggle('active', on);
      if (on) {
        a.setAttribute('aria-current', 'page');
        a.scrollIntoView({ block: 'nearest', inline: 'center' });
      } else {
        a.removeAttribute('aria-current');
      }
    });
    window.scrollTo({ top: 0 });
  }

  /* ---------- Architecture map ---------- */
  function renderLayer(idx) {
    const L = D.LAYERS[idx];
    document.querySelectorAll('.layer-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
    const host = document.getElementById('layer-detail');
    const card = el('div', { class: 'card' });
    card.appendChild(el('div', { class: 'eyebrow' }, 'Capa ' + L.key));
    card.appendChild(el('h3', { class: 'mt0' }, L.name));
    card.appendChild(el('p', { class: 'muted' }, L.purpose));
    const ul = el('ul');
    L.items.forEach((t) => ul.appendChild(el('li', null, t)));
    card.appendChild(ul);
    const c = el('div', { class: 'callout' });
    c.appendChild(el('strong', null, 'Control clave: '));
    c.appendChild(document.createTextNode(L.control));
    card.appendChild(c);
    const m = el('p', { class: 'small muted' });
    m.appendChild(el('strong', null, 'Métricas: '));
    m.appendChild(document.createTextNode(L.metric));
    card.appendChild(m);
    host.replaceChildren(card);
  }

  function initArch() {
    const list = document.getElementById('layer-list');
    if (!list) return;
    D.LAYERS.forEach((L, i) => {
      const b = el('button', { class: 'layer-btn', type: 'button' });
      b.appendChild(el('span', { class: 'lk' }, L.key));
      b.appendChild(el('span', null, L.name));
      b.addEventListener('click', () => renderLayer(i));
      list.appendChild(b);
    });
    renderLayer(0);
  }

  /* ---------- Data room ---------- */
  function loadDR() {
    try { return JSON.parse(localStorage.getItem(DR_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveDR(s) {
    try { localStorage.setItem(DR_KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable: keep in memory */ }
  }

  function initDataRoom() {
    const host = document.getElementById('dr-grid');
    if (!host) return;
    let st = loadDR();
    const render = () => {
      let total = 0, done = 0, prep = 0;
      host.replaceChildren(...D.DATAROOM.map((cat, ci) => {
        const card = el('div', { class: 'card' });
        card.appendChild(el('h3', { class: 'mt0' }, cat.cat));
        cat.items.forEach((item, ii) => {
          const id = ci + '-' + ii;
          const s = Number(st[id]) || 0;
          total += 1; if (s === 2) done += 1; if (s === 1) prep += 1;
          const row = el('div', { class: 'dr-item' });
          row.appendChild(el('span', null, item));
          const btn = el('button', { class: 'state-btn state-' + s, type: 'button', 'aria-label': item + ': ' + STATES[s] + '. Cambiar estado.' }, STATES[s]);
          btn.addEventListener('click', () => { st = { ...st, [id]: (s + 1) % 3 }; saveDR(st); render(); });
          row.appendChild(btn);
          card.appendChild(row);
        });
        return card;
      }));
      document.getElementById('dr-bar').style.width = (total ? (done / total) * 100 : 0) + '%';
      document.getElementById('dr-count').textContent = done + ' validados · ' + prep + ' en preparación · ' + (total - done - prep) + ' pendientes de ' + total;
    };
    document.getElementById('dr-reset').addEventListener('click', () => { st = {}; saveDR(st); render(); });
    render();
  }

  /* ---------- IC questions ---------- */
  function initQuestions() {
    const host = document.getElementById('ic-list');
    if (!host) return;
    D.QUESTIONS.forEach(([q, t, a], i) => {
      const d = el('details', { class: 'q' });
      const s = el('summary');
      s.appendChild(el('span', null, (i + 1) + '. ' + q));
      s.appendChild(tag(t));
      d.appendChild(s);
      d.appendChild(el('div', { class: 'a' }, a));
      host.appendChild(d);
    });
  }

  /* ---------- 90-day plan ---------- */
  function initPlan() {
    const host = document.getElementById('plan-host');
    if (!host) return;
    let grand = 0;
    D.PLAN.forEach((ph) => {
      host.appendChild(el('h3', null, ph.phase));
      const wrap = el('div', { class: 'table-wrap' });
      const t = el('table');
      const hr = el('tr');
      ['Experimento', 'Hipótesis', 'Método', 'Criterio de éxito', 'Responsable', 'Presupuesto'].forEach((h, i) => hr.appendChild(el('th', i === 5 ? { class: 'num' } : null, h)));
      const th = el('thead'); th.appendChild(hr);
      const tb = el('tbody');
      ph.rows.forEach((r) => {
        const tr = el('tr');
        r.slice(0, 5).forEach((c) => tr.appendChild(el('td', null, c)));
        grand += r[5];
        tr.appendChild(el('td', { class: 'num' }, 'US$' + r[5].toLocaleString('en-US')));
        tb.appendChild(tr);
      });
      t.append(th, tb);
      wrap.appendChild(t);
      host.appendChild(wrap);
    });
    document.getElementById('plan-total').textContent = 'US$' + grand.toLocaleString('en-US');
  }

  /* ---------- Deck ---------- */
  function initDeck() {
    const slides = Array.from(document.querySelectorAll('.slide'));
    if (!slides.length) return;
    let i = 0;
    const dots = document.getElementById('deck-dots');
    const counter = document.getElementById('deck-count');
    slides.forEach((s, k) => {
      s.appendChild(el('span', { class: 's-num' }, String(k + 1).padStart(2, '0') + ' / ' + slides.length));
      const logo = el('img', { class: 's-logo', alt: 'Pay Mex', src: s.classList.contains('dark') ? 'assets/paymex-wordmark-white.png' : 'assets/paymex-wordmark.png', width: '99', height: '14' });
      s.appendChild(logo);
      const b = el('button', { type: 'button', 'aria-label': 'Diapositiva ' + (k + 1) });
      b.addEventListener('click', () => show(k));
      dots.appendChild(b);
    });
    function show(k) {
      i = (k + slides.length) % slides.length;
      slides.forEach((s, j) => s.classList.toggle('active', j === i));
      Array.from(dots.children).forEach((d, j) => d.classList.toggle('active', j === i));
      counter.textContent = (i + 1) + ' / ' + slides.length;
    }
    document.getElementById('deck-prev').addEventListener('click', () => show(i - 1));
    document.getElementById('deck-next').addEventListener('click', () => show(i + 1));
    document.addEventListener('keydown', (e) => {
      if (!document.getElementById('view-deck').classList.contains('active')) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') show(i + 1);
      if (e.key === 'ArrowLeft') show(i - 1);
    });
    show(0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    window.addEventListener('hashchange', route);
    route();
    initArch();
    initDataRoom();
    initQuestions();
    initPlan();
    initDeck();
  });
})();
