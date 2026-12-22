// Inputs are saved workbook values. All currency is in ₹ crore except per-share figures.
const annualSynergies = 3740.48 * (0.06 + 0.04 * 0.3); // Earnings B16
const baseWacc = 0.13513738794807123; // Capital B18

// Earnings rows 18–33 and Model E25:E39, E74:E88. New debt funds the
// non-stock portion of ordinary consideration, separate from assumed debt.
function merger(synergies, stock) {
  const shares = 7005 / 243.05 + 0.5974301 * stock;
  const interest = 2037.59 * 0.08 + 5824.44 * (1 - stock) * 0.085;
  const oneTime = ((54.87 + 8.64) * 0.073 * 3) / 12 + 13.92 + 120.58;
  return [0.35, 0.7, 1].map((fraction, i) => {
    const profit = 288.27 + synergies * fraction - 212.0228 - interest - (i ? 0 : oneTime);
    const eps = (7005 + profit * (1 - 0.25)) / shares;
    return { eps, impact: eps / 243.05 - 1 };
  });
}

// DCF C16:G16, G11, B24:B30 and Sensitivity C4:G8.
function dcf(wacc, growth) {
  const cashFlows = [
    1631.0015885999999, 1982.2350994368, 2364.4293399512635, 2747.902849975089, 3134.8318445284385,
  ];
  const explicit = cashFlows.reduce((pv, flow, i) => pv + flow / (1 + wacc) ** (i + 1), 0);
  const normalised = 3663.232212994423 * (1 + growth) * (1 - growth / 0.2);
  const terminal = normalised / (wacc - growth) / (1 + wacc) ** 5;
  return (explicit + terminal + 2027.9 - 477.4) / 15.645;
}

// Drivers rows 4–10, 29 and Detail rows 4–6, 33–35.
// Invert EBITDA / net sales to solve the direct cost assumption for FY27.
const baseMargin = (1 - 0.574 - 0.076 - 0.174) * 1.002;
function paints(growth, margin) {
  const directCost = margin === baseMargin ? 0.574 : 1 - 0.076 - 0.174 - margin / 1.002;
  const costs = [directCost, 0.57, 0.568, 0.567, 0.567];
  let sales = 35516.37 - 17438.2;
  return [growth, 0.09, 0.085, 0.08, 0.075].map((rate, i) => {
    sales = sales * (1 + rate) + (i ? 0 : 20475.3);
    const revenue = sales + sales * 0.002;
    const ebitda = revenue - revenue * costs[i] - revenue * 0.076 - revenue * 0.174;
    return { sales, revenue, ebitda, margin: ebitda / sales };
  });
}
