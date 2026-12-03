const teslaQuarterly = 'https://www.sec.gov/Archives/edgar/data/1318605/000162828026066775/tsla-20260930.htm';
const spaceXQuarterly = 'https://www.sec.gov/Archives/edgar/data/1181412/000162828026066880/spcx-20260930.htm';
const teslaProxy = 'https://www.sec.gov/Archives/edgar/data/1318605/000110465926116700/tm267596-1_def14a.htm';

const coverShares = {
  date: '2026-10-15',
  tesla: 3952757946,
  spaceXClassA: 8246541218,
  spaceXClassB: 5334522491,
  spaceXTotal: 13581063709,
} as const;

export const mergerEvidence = {
  teslaReferenceClose: {
    date: '2026-12-02',
    label: 'Dec. 2, 2026',
    checkedAt: '2026-12-03',
    price: 424.59,
    source: 'https://finance.yahoo.com/quote/TSLA/history/',
    corroboration: 'https://investor.wedbush.com/wedbush/quote/detailedquote?Symbol=nq%3Atsla',
  },
  checkedAt: '2026-12-03',
  status: 'Special committees disclosed. No definitive terms found in the SEC filings reviewed.',
  summary: 'Both companies disclosed special committees in their October 22 quarterly filings. The SEC check through December 3 found no filed definitive agreement, exchange ratio, consideration terms, or merger voting materials. Tesla’s published December 3 annual-meeting agenda lists director elections, an advisory compensation vote, and auditor ratification.',
  coverShares,
  disclosures: [
    {
      company: 'Tesla and SpaceX',
      date: '2026-10-22',
      metric: 'Exploration process',
      value: 'Both boards formed special committees',
      definition: 'Tesla disclosed a committee of disinterested directors. SpaceX said its committee had made no determination. Both filings describe further approvals if a combination proceeds.',
      source: {label:'SpaceX Q3 2026 Form 10-Q · MD&A, Evaluation of Potential Combination with Tesla',url:spaceXQuarterly},
    },
    {
      company: 'Tesla',
      date: coverShares.date,
      metric: 'Common shares outstanding',
      value: '3,952,757,946',
      definition: 'Point-in-time common shares outstanding on the cover, before any modeled issuance.',
      source: {label:'Tesla Q3 2026 Form 10-Q · cover',url:teslaQuarterly},
    },
    {
      company: 'SpaceX',
      date: coverShares.date,
      metric: 'Class A and B shares outstanding',
      value: '13,581,063,709',
      definition: 'Sum of 8,246,541,218 Class A and 5,334,522,491 Class B shares disclosed on the same date. This is the outstanding A and B share base, before modeled issuance.',
      source: {label:'SpaceX Q3 2026 Form 10-Q · cover',url:spaceXQuarterly},
    },
    {
      company: 'SpaceX',
      date: '2026-09-30',
      metric: 'Votes per share under existing classes',
      value: 'Class A 1 · Class B 10 · Class C generally 0',
      definition: 'Note 12 describes Class C as nonvoting except where required by law. Existing class rights do not establish the voting rights of any hypothetical merger consideration.',
      source: {label:'SpaceX Q3 2026 Form 10-Q · Note 12, Voting Rights',url:spaceXQuarterly},
    },
    {
      company: 'Tesla',
      date: '2026-10-13',
      metric: 'Annual meeting votes',
      value: '1 vote per eligible common share',
      definition: 'The proxy reports 3,952,730,153 outstanding shares entitled to vote at the December 3 annual meeting. This is the proxy record date, two days before the 10-Q cover count.',
      source: {label:'Tesla 2026 definitive proxy · Voting Q&A and record date',url:teslaProxy},
    },
    {
      company: 'Tesla',
      date: '2026-09-30',
      metric: 'Q3 weighted-average EPS shares',
      value: '3,240 million basic · 3,541 million diluted',
      definition: 'A three-month EPS denominator. Tesla added 301 million stock-based awards in its diluted EPS calculation and excludes restricted awards until deemed earned. A transaction requires its own point-in-time dilution calculation.',
      source: {label:'Tesla Q3 2026 Form 10-Q · Note 1, Net Income per Share',url:teslaQuarterly},
    },
    {
      company: 'SpaceX',
      date: '2026-09-30',
      metric: 'Q3 weighted-average EPS shares',
      value: '11,942 million basic · 12,475 million diluted',
      definition: 'A three-month EPS denominator. The diluted calculation includes weighted-average common equivalents from options, restricted stock units, and the employee stock purchase plan. It excludes instruments under the reported anti-dilution and unmet-condition rules.',
      source: {label:'SpaceX Q3 2026 Form 10-Q · Note 13, Earnings per Share',url:spaceXQuarterly},
    },
    {
      company: 'Tesla',
      date: '2026-09-30',
      metric: 'Existing SpaceX investment',
      value: '$2.865 billion carrying fair value',
      definition: 'Tesla disclosed a March 2026 investment of approximately $2.00 billion for less than 1% of SpaceX. The September figure marks Tesla’s stake. A transaction valuation would need to address how that stake is treated.',
      source: {label:'Tesla Q3 2026 Form 10-Q · Notes 2 and 13',url:teslaQuarterly},
    },
  ],
  sources: [
    {label:'Tesla Q3 2026 Form 10-Q · cover, notes and Part II Item 5',url:teslaQuarterly},
    {label:'SpaceX Q3 2026 Form 10-Q · cover, Notes 12–13 and MD&A',url:spaceXQuarterly},
    {label:'Tesla December 3 annual-meeting agenda and voting record',url:teslaProxy},
    {label:'Tesla December 2 supplemental annual-meeting materials',url:'https://www.sec.gov/Archives/edgar/data/1318605/000110465926133875/tm267596d19_defa14a.htm'},
    {label:'Tesla SEC submissions history',url:'https://data.sec.gov/submissions/CIK0001318605.json'},
    {label:'SpaceX SEC submissions history',url:'https://data.sec.gov/submissions/CIK0001181412.json'},
  ],
} as const;
