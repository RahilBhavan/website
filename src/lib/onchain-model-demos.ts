import { input, number, percent, select, type Demo } from './model-demo-types.ts';

const perShare = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 6, maximumFractionDigits: 6,
});
const basisPoints = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2, maximumFractionDigits: 4,
});
const millions = (dollars: number) => '$' + (dollars / 1000000).toFixed(2) + 'M';

// Published-counts fixture in rwa-nav-feed-audit, Ethereum block 26,503,879.
// Each price is in millionths of a dollar per USTB share.
const chainlinkDays = [
  { date:'2024-07-29', label:'July 29, 2024 · largest full-history gap', feed:10290755, issuer:10296792 },
  { date:'2024-08-31', label:'August 31, 2024 · Labor Day weekend', feed:10343571, issuer:10349578 },
  { date:'2025-10-14', label:'October 14, 2025 · review-window maximum', feed:10852878, issuer:10857540 },
  { date:'2025-11-11', label:'November 11, 2025 · Veterans Day', feed:10884770, issuer:10888154 },
  { date:'2026-10-03', label:'October 3, 2026 · weekend carry', feed:11231053, issuer:11232233 },
];

const currentYear = { labels:224, chainlink:222, chronicle:205, chainlinkUnseen:0, chronicleUnseen:11, near:3 };
const activationYear = { labels:116, chainlink:115, chronicle:31, chainlinkUnseen:1, chronicleUnseen:82, near:0 };

const basketCeiling = 9179057896.15;
// Retained output of rwa-allowlist-leakage/scripts/kill_test.py, September 30, 2026.
const directUpper = 0.6219968878126139;
const backing = {
  technical: { verified:90485300.80089719, upper:directUpper, hasAttestation:false },
  noDust: { verified:15043210.41520924, upper:directUpper, hasAttestation:false },
  custodyChain: { verified:245747729.9808972, upper:1, hasAttestation:false },
  custodyAll: { verified:623182008.9808972, upper:1, hasAttestation:true },
};

export const onchainDemos = {
  'ustb-chainlink-nav': {
    chart: 'Absolute NAV gap and selected threshold (basis points)',
    controls: [
      select('date', 'Pinned UTC close', ...chainlinkDays.map(({date,label}): [string,string] => [date,label])),
      input('threshold', 'Retrospective screening threshold (basis points)', 2, 0, 12, 0.25),
    ],
    note: 'Compare the onchain quote at 23:59:59 UTC with the issuer’s same-date label from the retained series. The issuer’s actual publication time is unknown.',
    calculate: ({ date, threshold }) => {
      const row = chainlinkDays.find(candidate => candidate.date === date) ?? chainlinkDays[0];
      const gap = 10000 * (row.feed - row.issuer) / row.issuer;
      const size = Math.abs(gap);
      const screen = Number(threshold);
      return [
        ['Absolute gap', basisPoints.format(size) + ' bp', size],
        ['Screening threshold', basisPoints.format(screen) + ' bp', screen],
        ['Chainlink at UTC close', perShare.format(row.feed / 1000000) + ' per share'],
        ['Issuer’s same-date label', perShare.format(row.issuer / 1000000) + ' per share'],
        ['Signed gap (Chainlink minus issuer)', basisPoints.format(gap) + ' bp'],
        ['Retrospective screen', size > screen ? 'Exceeds threshold' : 'Within threshold'],
      ];
    },
  },
  'ustb-chronicle-nav': {
    chart: 'Exact matches on the next issuer NAV change date (issuer values)',
    controls: [
      select('cohort', 'Shared issuer label cohort', ['2026', 'Jan–Nov 2026 · like-for-like'],
        ['2025', 'Jul–Dec 2025 · router activation period'], ['all', 'Full shared period']),
      select('tolerance', 'Inspect unseen Chronicle values', ['exact', 'Exact matching only'],
        ['near', 'Show differences within 0.1 bp']),
    ],
    note: 'Both feeds are checked through Ethereum block 26,503,879. “Unseen” means that the exact issuer value did not appear by the pin. The near-write check leaves exact counts unchanged.',
    calculate: ({ cohort, tolerance }) => {
      const row = cohort === '2025' ? activationYear : cohort === 'all' ? {
        labels:currentYear.labels + activationYear.labels,
        chainlink:currentYear.chainlink + activationYear.chainlink,
        chronicle:currentYear.chronicle + activationYear.chronicle,
        chainlinkUnseen:currentYear.chainlinkUnseen + activationYear.chainlinkUnseen,
        chronicleUnseen:currentYear.chronicleUnseen + activationYear.chronicleUnseen,
        near:currentYear.near + activationYear.near,
      } : currentYear;
      const inspectNear = tolerance === 'near';
      return [
        ['Chainlink on the next change date', number.format(row.chainlink), row.chainlink],
        ['Chronicle on the next change date', number.format(row.chronicle), row.chronicle],
        ['Shared issuer labels', number.format(row.labels)],
        ['Exact values unseen by Chainlink', number.format(row.chainlinkUnseen)],
        ['Exact values unseen by Chronicle', number.format(row.chronicleUnseen)],
        ['Unseen Chronicle values with a write within 0.1 bp', inspectNear ? number.format(row.near) : 'Near-write check off'],
        ['Unseen Chronicle values without a near write', inspectNear ? number.format(row.chronicleUnseen-row.near) : 'Near-write check off'],
      ];
    },
  },
  'tokenized-allowlist': {
    chart: 'Backing lower bound and test threshold (share of modeled basket)',
    controls: [
      select('scope', 'Evidence counted', ['technical', 'Direct contracts · includes dust-only routes'],
        ['noDust', 'Direct contracts · excludes dust-only routes'],
        ['custodyChain', 'Include custody · pinned balances only'],
        ['custodyAll', 'Include custody · pinned and attested balances']),
      input('threshold', 'Share threshold (%)', 5, 0.25, 75, 0.25),
    ],
    note: 'The September 30, 2026 snapshot keeps the same $9.17906 billion basket ceiling. Each treatment changes which backing counts. A quote at dust size establishes technical access at that size.',
    calculate: ({ scope, threshold }) => {
      const selected = Object.entries(backing).find(([key]) => key === scope)?.[1] ?? backing.technical;
      const cutoff = Number(threshold);
      const lower = 100 * selected.verified / basketCeiling;
      const upper = 100 * selected.upper;
      const displayedLower = Math.floor(lower * 100) / 100;
      const displayedUpper = Math.ceil(upper * 100) / 100;
      const verdict = lower >= cutoff ? 'Lower bound meets threshold'
        : upper < cutoff ? 'Upper bound falls below threshold' : 'Threshold remains unresolved';
      return [
        ['Verified lower share (rounded down)', percent(displayedLower), displayedLower],
        ['Share threshold', percent(cutoff), cutoff],
        ['Conditional upper share (rounded up)', percent(displayedUpper)],
        ['Backing counted under this treatment', millions(selected.verified)],
        ['Modeled basket ceiling', millions(basketCeiling)],
        ['Threshold result', verdict],
        ['Attestation-only balances', selected.hasAttestation ? '$377.43M included' : 'Excluded from this treatment'],
      ];
    },
  },
} satisfies Record<string, Demo>;

export const onchainExhibits = [
  {
    id: 'ustb-chainlink-nav', catalogTitle: 'USTB Chainlink NAV timing', area: 'Tokenized assets', basis: 'Pinned Chainlink rounds and issuer labels',
    question: 'How far was the onchain USTB mark from the issuer label at selected UTC closes?',
    result: '5.8630 basis points below the issuer label on July 29, 2024',
    method: 'Choose a retained case. Compare the Chainlink mark at 23:59:59 UTC with the same-date issuer label, then screen the absolute gap against a threshold.',
    limit: 'These price differences are retrospective. The date label supplies no publication timestamp or evidence of when a contemporaneous user could see it.',
    source: ['USTB Chainlink proxy on Ethereum', 'https://etherscan.io/address/0x289B5036cd942e619E1Ee48670F98d214E745AAC'],
  },
  {
    id: 'ustb-chronicle-nav', catalogTitle: 'USTB Chronicle NAV timing', area: 'Tokenized assets', basis: 'Pinned Ethereum feed writes and common issuer labels',
    question: 'How often did Chronicle and Chainlink post the same NAV on the next issuer change date?',
    result: 'Chronicle 205 and Chainlink 222 of the same 224 issuer values in 2026',
    method: 'Switch between the common cohorts and compare exact matches. Inspect whether otherwise unseen Chronicle values had a write within 0.1 basis point by the issuer’s successor date.',
    limit: 'The 2025 window includes the start of the Chronicle consumer’s coverage. The next date the issuer label changed is a calendar proxy, and the actual release time is unknown.',
    source: ['Chronicle USTB consumer on Ethereum', 'https://eth.blockscout.com/address/0x15Fe07Bc9019a0dEc7De49c29E816261a047d252'],
  },
  {
    id: 'tokenized-allowlist', catalogTitle: 'Tokenized Treasury allow-list exposure', area: 'Tokenized assets', basis: 'Pinned positions and conditional backing bounds',
    question: 'Does evidenced public-market backing clear a 5% share of the five-fund basket?',
    result: 'Direct contracts put the share between 0.98% and 62.20%; 5% remains unresolved',
    method: 'Hold the basket ceiling fixed and vary the treatment of dust-only routes, custody and bank-attested balances. Compare the resulting lower and upper bounds with the selected threshold.',
    limit: 'The bounds are conditional on supply and route evidence. Public-market exposure measures indirect backing; primary fund redemption still follows issuer eligibility.',
    source: ['September 30 holder study and source receipts', 'https://github.com/RahilBhavan/rwa-allowlist-leakage/blob/main/docs/RESULTS.md'],
  },
] as const;
