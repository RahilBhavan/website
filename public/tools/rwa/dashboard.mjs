import { maple, securitize, usyc } from "./calculations.mjs";
import packet from "./snapshot.mjs";

const currency = (amount, digits = 0) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: digits,
}).format(Math.abs(amount) < 0.005 ? 0 : amount);
const compact = amount => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2,
}).format(amount);

function element(parent, tag, content) {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  parent.append(node);
  return node;
}

function table(container, caption, headers, records) {
  const grid = element(container, "table");
  grid.className = "rwa-table";
  element(grid, "caption", caption);
  const headings = element(element(grid, "thead"), "tr");
  for (const label of headers) element(headings, "th", label).scope = "col";
  const body = element(grid, "tbody");
  for (const [label, ...values] of records) {
    const row = element(body, "tr");
    element(row, "th", label).scope = "row";
    for (const value of values) element(row, "td", value);
  }
}

function attach(id, fields, presets, run) {
  const section = document.getElementById(id);
  const form = section.querySelector("form");
  const fieldset = form.querySelector(".rwa-fields");
  const choices = form.querySelector("[data-presets]");
  const main = section.querySelector("[data-main]");
  const detail = section.querySelector("[data-detail]");
  const breakdown = section.querySelector("[data-breakdown]");
  const names = Object.keys(presets);
  for (const name of names) element(choices, "option", name).value = name;
  element(choices, "option", "Custom").value = "";
  choices.lastElementChild.disabled = true;
  const inputs = fields.map(([key, label, min, max, step]) => {
    const wrapper = element(fieldset, "label", label);
    const input = element(wrapper, "input");
    Object.assign(input, { type: "number", name: key, min, max, step, required: true });
    return input;
  });

  function update() {
    breakdown.replaceChildren();
    const invalid = inputs.find(input => !input.validity.valid);
    if (invalid) {
      main.textContent = "Check the scenario inputs";
      detail.textContent = invalid.parentElement.firstChild.textContent + ". " + invalid.validationMessage;
      invalid.setAttribute("aria-invalid", "true");
      return;
    }
    const values = Object.fromEntries(inputs.map(input => [input.name, input.valueAsNumber]));
    const result = run(values, breakdown);
    main.textContent = result.title;
    detail.textContent = result.detail;
  }

  function load(name) {
    choices.value = name;
    for (const input of inputs) {
      input.value = presets[name][input.name];
      input.removeAttribute("aria-invalid");
    }
    update();
  }

  choices.addEventListener("change", () => load(choices.value));
  for (const input of inputs) {
    input.addEventListener("input", () => {
      input.removeAttribute("aria-invalid");
      choices.value = "";
      update();
    });
  }
  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("reset", event => {
    event.preventDefault();
    load(names[0]);
  });
  load(names[0]);
  form.hidden = false;
}

const maplePresets = Object.fromEntries(packet.maple_scenarios.funding_cases.map(funding => [
  funding.name[0].toUpperCase() + funding.name.slice(1),
  { shock: 20, instant: funding.instant_realizable_pct, treasuryDelay: funding.treasury_delay_hours,
    loanDelay: funding.seven_day_loan_delay_hours, queue: packet.maple.pending_queue_usd },
]));
attach("maple", [
  ["shock", "New withdrawals (%)", 0, 100, 0.01],
  ["instant", "Instant liquidity available (%)", 0, 100, 0.01],
  ["treasuryDelay", "Treasury delay (hours)", 0, 720, 1],
  ["loanDelay", "Seven-day loan delay (hours)", 0, 720, 1],
  ["queue", "Existing queue (USD)", 0, packet.maple.deposits_usd, 0.01],
], maplePresets, (values, output) => {
  const rows = maple(packet.maple, values);
  const [first, day, , week] = rows;
  const names = ["1 hour", "24 hours", "3 days", "7 days"];
  table(output, "Cumulative payments to new requests and total outstanding queue", ["Deadline", "Paid", "Queued"],
    rows.map((row, i) => [names[i], compact(row.paid), compact(row.queued)]));
  return { title: compact(week.queued) + " queued by day seven",
    detail: compact(first.requests) + " in new requests. " + compact(day.queued) + " remains queued at 24 hours." };
});

const usycPresets = Object.fromEntries(packet.usyc_scenarios.map(caseData => [
  caseData.name[0].toUpperCase() + caseData.name.slice(1),
  { budget: caseData.budget_usd, need: caseData.cash_call_usd, cap: caseData.gross_redemption_capacity_usd,
    days: caseData.hold_days, yieldPct: caseData.net_annual_yield_pct,
    benchmark: caseData.usdc_annual_yield_pct ?? 0, haircut: caseData.deadline_nav_haircut_pct ?? 0 },
]));
attach("usyc", [
  ["budget", "Treasury budget (USD)", 0, 1e9, 0.01],
  ["need", "Cash call by deadline (USD)", 0, 1e9, 0.01],
  ["cap", "Gross redemption capacity (USD)", 0, 1e9, 0.01],
  ["days", "Holding period (days)", 0, 365, 1],
  ["yieldPct", "Annual USYC net yield (%)", -99, 100, 0.01],
  ["benchmark", "Annual USDC alternative yield (%)", -99, 100, 0.01],
  ["haircut", "USYC NAV haircut (%)", 0, 100, 0.01],
], usycPresets, (values, output) => {
  const result = usyc(packet.usyc_terms, values);
  if (result.shortfall !== undefined) {
    return { title: currency(result.shortfall, 2) + " cash shortfall", detail: "The cash call exceeds the entire treasury budget." };
  }
  table(output, "Allocation and modeled costs", ["Item", "USD"], [
    ["USYC principal", currency(result.principal, 2)], ["Gross redemption", currency(result.redemption, 2)],
    ["Subscription fee", currency(result.subFee, 2)], ["Redemption fee", currency(result.redFee, 2)],
    ["Incremental P&L vs. all USDC", currency(result.pnl, 2)],
  ]);
  const comparison = result.pnl < -0.005 ? "below" : "above";
  const detail = Math.abs(result.pnl) < 0.005 ? "Modeled P&L matches the all-USDC alternative."
    : currency(Math.abs(result.pnl), 2) + " " + comparison + " the all-USDC alternative over the holding period.";
  const title = result.principal > 0
    ? currency(result.buffer, 2) + " minimum USDC buffer"
    : currency(result.buffer, 2) + " held in USDC";
  return { title, detail };
});

const revenuePresets = Object.fromEntries(packet.securitize_scenarios.map(caseData => [
  caseData.name[0].toUpperCase() + caseData.name.slice(1),
  { assets: packet.securitize_calibration.average_fee_bearing_aum_usd[0] / 1e9,
    fee: packet.securitize_calibration.annual_fee_bps[0], growth: caseData.aum_change_pct,
    feeChange: caseData.fee_change_bps, activity: caseData.other_tokenization_change_pct,
    servicing: caseData.asset_servicing_change_pct },
]));
attach("securitize", [
  ["assets", "Opening fee-bearing assets (USD B)", 0, 50, 0.01],
  ["fee", "Opening annual fee rate (bps)", 0, 500, 0.01],
  ["growth", "Fee-bearing assets change (%)", -100, 500, 0.01],
  ["feeChange", "Annual fee rate change (bps)", -500, 500, 0.01],
  ["activity", "Other Tokenization change (%)", -100, 500, 0.01],
  ["servicing", "Asset Servicing change (%)", -100, 500, 0.01],
], revenuePresets, (values, output) => {
  const filing = packet.securitize;
  const result = securitize(filing, values);
  if (result.error) return { title: "This scenario falls outside the model", detail: result.error };
  table(output, "Revenue bridge from the reported quarter", ["Item", "USD"], [
    ["Reported Q3 revenue", currency(filing.total_usd)],
    ["Fee-bearing assets", currency(result.aumDelta, 2)], ["Fee rate", currency(result.feeDelta, 2)],
    ["Other Tokenization", currency(result.activityDelta, 2)], ["Asset Servicing", currency(result.servicingDelta, 2)],
    ["Scenario revenue", currency(result.total, 2)],
  ]);
  const delta = result.total - filing.total_usd;
  const comparison = delta < 0 ? "below" : "above";
  return { title: currency(result.total, 2) + " quarterly revenue",
    detail: Math.abs(delta) < 0.005 ? "Matches the reported Q3 2026 baseline."
      : currency(Math.abs(delta), 2) + " " + comparison + " the reported Q3 2026 baseline." };
});
