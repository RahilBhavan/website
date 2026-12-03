// Public-facing summaries of specific model exhibits. The archived inputs and
// private dashboard metadata are separate from this publication.
export const exhibits = [
  {
    id: 'strategy', area: 'Strategy financing', basis: 'Hypothetical settlement',
    question: 'Can a preferred issuance meet a debt deadline?',
    result: '$239.3 million unpaid when settlement misses the cutoff',
    method: 'Hold the preferred issuance size, price, fees and obligation calendar fixed. Move settlement across the September 15, 2027 cutoff and recompute available cash.',
    limit: 'The trade timing and financing assumptions are hypothetical. The case assumes the modeled note put is exercised for cash.',
  },
  {
    id: 'bitcoin', area: 'Bitcoin', basis: 'Dated disclosures',
    question: 'How much Bitcoin can you attribute from selected filings?',
    result: '1,523,226 BTC attributed at year-end 2025',
    method: 'Match dated issuer disclosures to the observation period and count overlapping claims once. Compare the attributed BTC with the scheduled issuance upper bound.',
    limit: 'The result covers selected issuers. Filing dates and the observation period are different, and the residual cannot be assigned to specific owners.',
    source: ['Example filing on SEC EDGAR', 'https://www.sec.gov/Archives/edgar/data/1980994/000143774925006260/bit20241231_10k.htm'],
  },
  {
    id: 'ethereum', area: 'Ethereum', basis: 'Finalized transaction',
    question: 'What did it cost Base to post six blobs?',
    result: '610,389,089,893,872 wei in total posting fees',
    method: 'Add the execution base fee burned, validator tip and blob fee burned for Ethereum block 26,549,886.',
    limit: 'One finalized posting transaction. The result does not measure total rollup operating cost.',
    source: ['Ethereum transaction', 'https://etherscan.io/tx/0xf7da9b9dd2a51663709877e36d5d177a11cbf5da55c33a7ff49da8a7588e7588'],
  },
  {
    id: 'macro', area: 'Macro', basis: 'Conditional fiscal scenarios',
    question: 'What does a higher effective interest rate do to debt?',
    result: '5.08 percentage points higher debt-to-GDP by FY2030',
    method: 'Start from the FY2025 anchor and compare 109.95% debt-to-GDP in the baseline with 115.03% when the effective rate is 100 basis points higher. Hold the growth and primary-balance assumptions fixed.',
    limit: 'Uses the December 2, 2026 data vintage. The higher-rate path is a conditional scenario.',
    source: ['Federal debt held by the public on FRED', 'https://fred.stlouisfed.org/series/FYGFDPUN'],
  },
  {
    id: 'crypto-risk', area: 'Crypto risk', basis: 'Historical anchor and simulation',
    question: 'Why can a stablecoin redemption queue build up?',
    result: '$8 billion peak queue under the modeled orders',
    method: 'Start with historical USDC reserve disclosures from the SVB weekend and model the availability of bank cash and proceeds from a Treasury sale.',
    limit: 'The orders and liquidation are synthetic. The queue is a model output rather than a measure of actual redemption demand.',
    source: ['Circle reserve disclosure', 'https://www.circle.com/pressroom/3-3-billion-of-usdc-reserve-risk-removed-dollar-de-peg-closes'],
  },
  {
    id: 'credit', area: 'Credit and real estate', basis: 'Synthetic property',
    question: 'What happens when a refinance cannot cover the payoff?',
    result: '$380,219 in owner equity needed in the downside',
    method: 'Compare a $1.16 million balloon with refinance proceeds after fees. Size the new loan against loan-to-value and debt service coverage limits. The tighter loan-to-value cap binds in the downside.',
    limit: 'The property and lender terms are illustrative. Dollar amounts are rounded.',
  },
  {
    id: 'portfolio', area: 'Portfolio risk', basis: 'Hypothetical two-venue account',
    question: 'Can margin come due before cash arrives?',
    result: '$53.40 cash shortfall with $100 in transit',
    method: 'Track collateral, free cash, position changes and transfers at each venue. At the first deadline the transfer is still pending, so the recipient cannot use the cash.',
    limit: 'Uses hypothetical trading and settlement rules. The small dollar amounts make the accounting easier to inspect.',
  },
  {
    id: 'tokenized', area: 'Tokenized assets', basis: 'Finalized transaction',
    question: 'Where did the USDC go after a USTB redemption?',
    result: '115.599024 USDC reached the transaction sender',
    method: 'Trace the burn of 10.236033 USTB and compare the manager payout of 115.599031 USDC with the terminal transfer.',
    limit: 'The receipt leaves the 0.000007 USDC difference unattributed. It does not establish a fee or loss.',
    source: ['Ethereum transaction', 'https://etherscan.io/tx/0x042441f7569313764e6aaaab76319552a11a71d6580da8b37b43621a91629e26'],
  },
] as const;

export const publicResources = [
  {
    title: 'Economics',
    summary: 'Macro Lab studies the Treasury term premium, bank reserve scarcity, stablecoin demand for Treasury bills, downside growth risk and GDP nowcasting. The lab uses data vintages so a replay uses observations available at the time.',
    entries: [
      ['Treasury bill exposure', 'Study tokenized Treasury fund exposure, returns and redemption mechanics.', '/projects/openeden-rwa-intelligence-suite'],
    ],
  },
  {
    title: 'Bitcoin and crypto',
    summary: 'Models for how a loan, fund or treasury behaves when prices, funding or liquidity change.',
    entries: [
      ['Digital asset treasury accretion', 'Compare how financings change net coins per share at Strategy, BitMine and SharpLink.', '/projects/dat-accretion-monitor'],
      ['MARA secured credit', 'Trace the effect of lower bitcoin collateral values on the secured revolver.', '/projects/mara-credit-case'],
      ['Coinbase revenue bridge', 'Trace how trading, stablecoins and other business lines contribute to revenue.', '/projects/coin-revenue-bridge'],
    ],
  },
  {
    title: 'Strategy (MSTR)',
    summary: 'Models for the capital structure of a company that funds bitcoin purchases with common stock, preferred stock and convertibles.',
    entries: [
      ['Credit dashboard', 'Read the published exhibit on BTC price thresholds, liquidation order and upcoming cash calls.', '/tools/strategy-credit'],
      ['Preferred coverage workbook', 'Change workbook assumptions to test how cash, common issuance and bitcoin sales cover preferred dividends.', '/projects/strategy-preferred-coverage-model-dividend-runway'],
      ['Capital markets toolkit', 'Find code and worked examples for issuance costs, fair-value earnings, credit pricing, dividend accrual and the filing ledger.', '/projects/strategy-capital-markets-toolkit'],
      ['Funding exhaustion simulation', 'Run the open-source Monte Carlo with different funding assumptions.', 'https://github.com/RahilBhavan/strategy-coverage-montecarlo'],
      ['STRC rate controller', 'Replay monthly rate decisions and stress-test how the preferred might respond.', 'https://github.com/RahilBhavan/strc-rate-controller'],
    ],
  },
];
