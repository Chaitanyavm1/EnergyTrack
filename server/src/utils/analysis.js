// Basic, rule-based energy analysis (indicative estimates only).
const RULES = [
  { area: 'lighting', threshold: 20, factor: 0.5, text: 'Replace old lamps with LEDs and add occupancy sensors / daylight controls.' },
  { area: 'cooling', threshold: 40, factor: 0.15, text: 'Service AC units regularly, set thermostats to 24–26°C, seal air leaks and consider inverter units.' },
  { area: 'refrigeration', threshold: 25, factor: 0.1, text: 'Check door seals, defrost on schedule, keep condensers clean and avoid overloading units.' },
  { area: 'computing', threshold: 20, factor: 0.2, text: 'Enable power-saving modes, switch off idle equipment and use smart power strips.' },
  { area: 'other', threshold: 30, factor: 0.1, text: 'Identify the largest remaining loads and schedule them outside peak hours.' },
];
const r = (n) => Math.round(n * 100) / 100;

export function analyse(d) {
  if (!d || !d.monthlyKwh) return null;
  const b = d.breakdown || {};
  const suggestions = [];
  let saving = 0;
  for (const rule of RULES) {
    const share = b[rule.area] || 0;
    if (share > rule.threshold) {
      const kwh = d.monthlyKwh * (share / 100) * rule.factor;
      saving += kwh;
      suggestions.push({ area: rule.area, share, text: rule.text, estSavingKwh: r(kwh) });
    }
  }
  const tariff = d.monthlyBill ? d.monthlyBill / d.monthlyKwh : null;
  return {
    annualKwh: r(d.monthlyKwh * 12),
    tariff: tariff && r(tariff),
    intensity: d.floorArea ? r((d.monthlyKwh * 12) / d.floorArea) : null, // kWh/m²/year
    estMonthlySavingKwh: r(saving),
    estSavingPct: r((saving / d.monthlyKwh) * 100),
    estMonthlySavingCost: tariff ? r(saving * tariff) : null,
    suggestions,
  };
}
