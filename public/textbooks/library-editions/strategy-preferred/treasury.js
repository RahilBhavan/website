"use strict";

const data = JSON.parse(document.querySelector("#model-data").textContent);
const funding = document.body.dataset.model === "funding-window";
const definitions = funding ? [
  ["treasury_move_bps", "Treasury yield change (bp)", -5000, 5000],
  ["spread_move_bps", "Preferred spread change (bp)", -5000, 5000],
  ["volume_multiplier", "Trading volume (× average)", 0, 10],
  ["participation_pct", "Share of trading volume (%)", 0, 100],
  ["target", "Net funding target ($M)", 0.01, 100000],
  ["ceiling", "Annual dividend cost ceiling (%)", 0.01, 100],
  ["commission", "ATM commission (bp)", 0, 9999],
  ["sessions", "Trading sessions", 1, 252, 1],
] : [
  ["cash_yield_pct", "Cash yield (%)", -100, 100],
  ["annual_dividend_per_share_usd", "Annual dividend per share ($)", 0, 100],
  ["cashFloor", "USD Cash floor ($M)", 0, 100000],
];

const preset = document.querySelector("#preset");
const fields = document.querySelector("#fields");
const results = document.querySelector("#results");
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const millions = value => money.format(value / 1e6) + "M";
const percent = value => value.toFixed(2) + "%";

data.scenarios.forEach((scenario, index) => preset.add(new Option(scenario.name, index)));
for (const [name, title, min, max, step = "any"] of definitions) {
  const label = document.createElement("label");
  label.textContent = title;
  const field = document.createElement("input");
  Object.assign(field, { type: "number", name, min, max, step, required: true });
  label.append(field);
  fields.append(label);
}

const form = document.querySelector("form");
const inputs = [...fields.querySelectorAll("input")];
const custom = new Option("Custom", "custom");

function applyPreset() {
  const scenario = data.scenarios[Number(preset.value)];
  const values = {
    ...scenario,
    target: data.target_net_usd / 1e6,
    ceiling: data.max_annual_dividend_per_net_dollar_pct,
    commission: data.commission_bps,
    sessions: data.session_count,
    cashFloor: data.illustrative_cash_floor_usd / 1e6,
  };
  for (const input of inputs) input.value = values[input.name];
  custom.remove();
  update();
}

function renderCard(title, values, status) {
  const article = document.createElement("article");
  const heading = document.createElement("h3");
  heading.textContent = title;
  const list = document.createElement("dl");
  for (const [label, value] of values) {
    const row = document.createElement("div");
    row.className = "measure";
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    row.append(term, description);
    list.append(row);
  }
  article.append(heading, list);
  if (status) {
    const flag = document.createElement("p");
    flag.className = "flag";
    flag.textContent = status;
    article.append(flag);
  }
  return article;
}

function fundingCards(values) {
  return data.instruments.map(instrument => {
    const baseYield = 100 * instrument.annual_dividend_usd / instrument.close_usd;
    const yieldPct = baseYield + (values.treasury_move_bps + values.spread_move_bps) / 100;
    const netFactor = 1 - values.commission / 10000;
    const cost = yieldPct / netFactor;
    const volumeCap = instrument.adv30_usd * values.volume_multiplier *
      values.participation_pct / 100 * values.sessions;
    const netCapacity = Math.min(volumeCap, instrument.remaining_atm_gross_usd) * netFactor;
    const target = values.target * 1e6;
    const passes = cost <= values.ceiling;
    const net = passes ? Math.min(target, netCapacity) : 0;
    const spreadLimit = 100 * (values.ceiling * netFactor - baseYield) - values.treasury_move_bps;
    const status = !passes ? "Dividend cost exceeds ceiling" :
      net >= target ? "Funding target met" :
      volumeCap < instrument.remaining_atm_gross_usd ? "Trading volume limits proceeds" : "ATM authorization limits proceeds";
    return renderCard(instrument.ticker, [
      ["Indicative share price", money.format(100 * instrument.annual_dividend_usd / yieldPct)],
      ["Annual dividend cost on net proceeds", percent(cost)],
      ["Net capacity before cost ceiling", millions(netCapacity)],
      ["Modeled net raised", millions(net)],
      ["Funding gap", millions(target - net)],
      ["Annual dividends added", millions(net * cost / 100)],
      ["Max spread change within cost ceiling", spreadLimit.toFixed(1) + " bp"],
    ], status);
  });
}

function carryCard(values) {
  const spent = data.repurchase_cost_usd;
  const savings = data.shares_repurchased * values.annual_dividend_per_share_usd;
  const interest = spent * values.cash_yield_pct / 100;
  const cash = data.cash_after_buyback_usd;
  return renderCard("STRC repurchase", [
    ["Cash spent", millions(spent)],
    ["USD Cash after repurchase", millions(cash)],
    ["USD Cash without repurchase", millions(cash + spent)],
    ["Headroom over cash floor", millions(cash - values.cashFloor * 1e6)],
    ["Annual dividends avoided", millions(savings)],
    ["Annual interest forgone", millions(interest)],
    ["Annual pre-tax carry improvement", millions(savings - interest)],
    ["Break-even cash yield", percent(100 * savings / spent)],
  ]);
}

function update() {
  if (inputs.some(input => !input.validity.valid)) {
    results.textContent = "Enter a valid number in each scenario field.";
    return;
  }
  const values = Object.fromEntries(inputs.map(input => [input.name, input.valueAsNumber]));
  if (funding && data.instruments.some(item =>
    100 * item.annual_dividend_usd / item.close_usd + (values.treasury_move_bps + values.spread_move_bps) / 100 <= 0
  )) {
    results.textContent = "Adjust your rate and spread shocks so both modeled yields stay above zero.";
    return;
  }
  results.replaceChildren(...(funding ? fundingCards(values) : [carryCard(values)]));
}

preset.addEventListener("change", () => {
  if (preset.value !== "custom") applyPreset();
});
fields.addEventListener("input", () => {
  if (!custom.isConnected) preset.add(custom);
  preset.value = custom.value;
  update();
});
form.addEventListener("submit", event => event.preventDefault());
preset.value = data.scenarios.findIndex(scenario => scenario.name === "Reference");
applyPreset();
