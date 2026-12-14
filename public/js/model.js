/* Pay-Mex-investment — financial engine. Pure functions, no DOM.
 * Every default below is a SUPUESTO (assumption), not observed data. */
(function (root) {
  'use strict';

  const HORIZON_MONTHS = 60;

  /** Scenario presets. All values are assumptions for simulation only. */
  const SCENARIOS = {
    A: {
      label: 'A · Conservador',
      startOrgs: 0, newOrgsM1: 2, newOrgsGrowth: 6, maxNewOrgs: 25, churn: 3.5, usersPerOrg: 2.5,
      arpa: 250, expansion: 0.2, implFee: 400,
      txStartMonth: 18, txPerOrg: 4, ticket: 10000, takeRate: 0.10, txCostShare: 40,
      inferencePerOrg: 40, hostingPerOrg: 12, supportPerOrg: 35, onboardingCost: 350, cac: 800,
      headcount0: 4, hiresPerQuarter: 0.5, loadedSalary: 4000, salaryInflation: 6,
      fixedOpex: 7000, opexGrowth: 15, capexMonthly: 800,
      dso: 45, badDebt: 3, dpo: 15, taxRate: 30,
      startCash: 50000, minCashBuffer: 60000,
      round1Amount: 0, round1Month: 4, round2Amount: 0, round2Month: 18
    },
    B: {
      label: 'B · Base',
      startOrgs: 0, newOrgsM1: 3, newOrgsGrowth: 9, maxNewOrgs: 45, churn: 2.5, usersPerOrg: 3,
      arpa: 350, expansion: 0.5, implFee: 700,
      txStartMonth: 12, txPerOrg: 6, ticket: 10000, takeRate: 0.12, txCostShare: 35,
      inferencePerOrg: 30, hostingPerOrg: 10, supportPerOrg: 25, onboardingCost: 300, cac: 650,
      headcount0: 5, hiresPerQuarter: 1, loadedSalary: 4500, salaryInflation: 6,
      fixedOpex: 9000, opexGrowth: 15, capexMonthly: 1000,
      dso: 30, badDebt: 2, dpo: 15, taxRate: 30,
      startCash: 50000, minCashBuffer: 80000,
      round1Amount: 0, round1Month: 4, round2Amount: 0, round2Month: 18
    },
    C: {
      label: 'C · Acelerado',
      startOrgs: 0, newOrgsM1: 4, newOrgsGrowth: 10, maxNewOrgs: 70, churn: 1.8, usersPerOrg: 3.5,
      arpa: 450, expansion: 0.8, implFee: 1000,
      txStartMonth: 9, txPerOrg: 8, ticket: 12000, takeRate: 0.15, txCostShare: 30,
      inferencePerOrg: 25, hostingPerOrg: 9, supportPerOrg: 18, onboardingCost: 250, cac: 700,
      headcount0: 6, hiresPerQuarter: 1.5, loadedSalary: 5000, salaryInflation: 6,
      fixedOpex: 12000, opexGrowth: 20, capexMonthly: 1500,
      dso: 30, badDebt: 1.5, dpo: 20, taxRate: 30,
      startCash: 50000, minCashBuffer: 120000,
      round1Amount: 0, round1Month: 4, round2Amount: 0, round2Month: 18
    }
  };

  const pct = (v) => (Number(v) || 0) / 100;

  /** Value of series at index i, delayed by `days` (fractional months), 0 before start. */
  function delayed(series, i, days) {
    const d = Math.max(0, (Number(days) || 0) / 30);
    const lo = Math.floor(d);
    const w = d - lo;
    const at = (k) => (k >= 0 ? series[k] : 0);
    return (1 - w) * at(i - lo) + w * at(i - lo - 1);
  }

  /**
   * Run the model.
   * @param {Record<string, number>} p inputs
   * @param {{ ignoreFunding?: boolean }} [opts]
   * @returns {{ months: object[], summary: object }}
   */
  function run(p, opts) {
    const ignoreFunding = Boolean(opts && opts.ignoreFunding);
    const months = [];
    const revenueSeries = [];
    const costSeries = [];
    let orgs = Number(p.startOrgs) || 0;
    let cash = Number(p.startCash) || 0;
    let nol = 0;

    for (let t = 1; t <= HORIZON_MONTHS; t++) {
      const i = t - 1;
      const year = Math.floor(i / 12);
      const newOrgs = Math.min(p.maxNewOrgs, p.newOrgsM1 * Math.pow(1 + pct(p.newOrgsGrowth), i));
      const churned = orgs * pct(p.churn);
      orgs = Math.max(0, orgs + newOrgs - churned);

      const arpa = p.arpa * Math.pow(1 + pct(p.expansion), i);
      const mrr = orgs * arpa;
      const implRevenue = newOrgs * p.implFee;
      const gmv = t >= p.txStartMonth ? orgs * p.txPerOrg * p.ticket : 0;
      const txRevenue = gmv * pct(p.takeRate);
      const revenue = mrr + implRevenue + txRevenue;

      const servingCost = orgs * (p.inferencePerOrg + p.hostingPerOrg + p.supportPerOrg);
      const cogs = servingCost + newOrgs * p.onboardingCost + txRevenue * pct(p.txCostShare);
      const grossProfit = revenue - cogs;

      const headcount = p.headcount0 + Math.floor((Math.floor(i / 3)) * p.hiresPerQuarter);
      const payroll = headcount * p.loadedSalary * Math.pow(1 + pct(p.salaryInflation), year);
      const acquisition = newOrgs * p.cac;
      const opex = p.fixedOpex * Math.pow(1 + pct(p.opexGrowth), year);
      const ebitda = grossProfit - payroll - acquisition - opex;

      let tax = 0;
      if (ebitda < 0) {
        nol += -ebitda;
      } else {
        const used = Math.min(nol, ebitda);
        nol -= used;
        tax = (ebitda - used) * pct(p.taxRate);
      }

      revenueSeries.push(revenue);
      costSeries.push(cogs + payroll + acquisition + opex);
      const collected = delayed(revenueSeries, i, p.dso) * (1 - pct(p.badDebt));
      const paid = delayed(costSeries, i, p.dpo);
      const operatingCF = collected - paid - tax;
      const capex = p.capexMonthly;
      const fcf = operatingCF - capex;

      let funding = 0;
      if (!ignoreFunding) {
        if (t === Number(p.round1Month)) funding += Number(p.round1Amount) || 0;
        if (t === Number(p.round2Month)) funding += Number(p.round2Amount) || 0;
      }
      cash += fcf + funding;

      months.push({
        t, newOrgs, churned, orgs, users: orgs * p.usersPerOrg, arpa, mrr, arr: mrr * 12,
        implRevenue, gmv, txRevenue, revenue, cogs, grossProfit,
        grossMargin: revenue > 0 ? grossProfit / revenue : 0,
        headcount, payroll, acquisition, opex, ebitda, tax,
        collected, paid, operatingCF, capex, fcf, funding, cash,
        burn: fcf < 0 ? -fcf : 0
      });
    }

    return { months, summary: summarize(months, p) };
  }

  function summarize(months, p) {
    const at = (t) => months[t - 1];
    let minCash = Infinity;
    let minCashMonth = 0;
    months.forEach((m) => { if (m.cash < minCash) { minCash = m.cash; minCashMonth = m.t; } });

    let breakeven = null;
    for (let k = 0; k < months.length; k++) {
      if (months.slice(k).every((m) => m.ebitda >= 0)) { breakeven = months[k].t; break; }
    }
    let cashBreakeven = null;
    for (let k = 0; k < months.length; k++) {
      if (months.slice(k).every((m) => m.fcf >= 0)) { cashBreakeven = months[k].t; break; }
    }

    const servingPerOrg = p.inferencePerOrg + p.hostingPerOrg + p.supportPerOrg;
    const unitGM = p.arpa > 0 ? (p.arpa - servingPerOrg) / p.arpa : 0;
    const contributionPerMonth = p.arpa * unitGM;
    const cacLoaded = p.cac + p.onboardingCost;
    const churn = pct(p.churn);
    // LTV capped at the 60-month model horizon so low churn cannot produce an unbounded value.
    const ltv = churn > 0
      ? contributionPerMonth * (1 - Math.pow(1 - churn, HORIZON_MONTHS)) / churn
      : contributionPerMonth * HORIZON_MONTHS;
    const payback = contributionPerMonth > 0 ? Math.max(0, cacLoaded) / contributionPerMonth : Infinity;

    const first3 = months.slice(0, 3);
    const avgBurn3 = first3.reduce((s, m) => s + m.burn, 0) / 3;

    return {
      arr12: at(12).arr, arr24: at(24).arr, arr36: at(36).arr,
      orgs36: at(36).orgs, users36: at(36).users,
      minCash, minCashMonth, breakeven, cashBreakeven,
      unitGM, ltv, cacLoaded, ltvCac: cacLoaded > 0 ? ltv / cacLoaded : Infinity, payback,
      burnStart: avgBurn3,
      runwayStart: avgBurn3 > 0 ? (Number(p.startCash) || 0) / avgBurn3 : Infinity
    };
  }

  /** Capital needed to keep cash above the minimum buffer with no rounds. */
  function capitalNeed(p) {
    const res = run(p, { ignoreFunding: true });
    const lowest = Math.min(...res.months.map((m) => m.cash));
    return { need: Math.max(0, (Number(p.minCashBuffer) || 0) - lowest), lowest };
  }

  function annual(months) {
    const years = [];
    for (let y = 0; y < HORIZON_MONTHS / 12; y++) {
      const slice = months.slice(y * 12, y * 12 + 12);
      const sum = (k) => slice.reduce((s, m) => s + m[k], 0);
      const last = slice[slice.length - 1];
      const revenue = sum('revenue');
      years.push({
        year: y + 1, saas: sum('mrr'), impl: sum('implRevenue'), tx: sum('txRevenue'), gmv: sum('gmv'),
        revenue, grossProfit: sum('grossProfit'), grossMargin: revenue > 0 ? sum('grossProfit') / revenue : 0,
        ebitda: sum('ebitda'), operatingCF: sum('operatingCF'), capex: sum('capex'), fcf: sum('fcf'),
        funding: sum('funding'), cash: last.cash, orgs: last.orgs, arr: last.arr, headcount: last.headcount
      });
    }
    return years;
  }

  const api = { HORIZON_MONTHS, SCENARIOS, run, capitalNeed, annual, delayed };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PMModel = api;
})(typeof window !== 'undefined' ? window : globalThis);
