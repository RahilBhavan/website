export default {
  "evidence": {
    "maple": {
      "url": "https://maple.finance/transparency/products/syrupusdc",
      "queue_as_of_utc": "2026-12-06T20:51:00Z",
      "basis": "Published liquidity table, rounded displayed principal and cumulative totals. Queue timestamp is shown separately from the liquidity table. Additional interest excluded."
    },
    "usyc": {
      "url": "https://www.circle.com/usyc",
      "terms_checked": "2026-12-06",
      "basis": "Published minimum and fee schedule. Capacity, deadline cash call, hold length and net yield are scenario inputs."
    },
    "securitize": {
      "url": "https://www.sec.gov/Archives/edgar/data/2094496/000162828026073937/a424b3-securitizecorpq32026.htm",
      "period_end": "2026-09-30",
      "basis": "Note 18 three-month revenue and Note 13 related-party management fee subset. Fee-bearing AUM and fees are exploratory."
    }
  },
  "maple": {
    "deposits_usd": 598860000,
    "pending_queue_usd": 0,
    "incremental_liquidity_usd": {
      "instant": 48610000,
      "24h": 0,
      "3d": 95000000,
      "7d": 25010000,
      "30d": 78720000,
      "30d_plus": 351520000
    },
    "published_cumulative_usd": {
      "instant": 48610000,
      "24h": 48610000,
      "3d": 143610000,
      "7d": 168620000,
      "30d": 247340000,
      "30d_plus": 598860000
    }
  },
  "maple_scenarios": {
    "withdrawal_percent": [
      5,
      10,
      20,
      25
    ],
    "funding_cases": [
      {
        "name": "published windows",
        "seven_day_loan_delay_hours": 0,
        "treasury_delay_hours": 0,
        "instant_realizable_pct": 100
      },
      {
        "name": "seven-day loan delayed",
        "seven_day_loan_delay_hours": 72,
        "treasury_delay_hours": 0,
        "instant_realizable_pct": 100
      },
      {
        "name": "Treasuries delayed beyond day seven",
        "seven_day_loan_delay_hours": 0,
        "treasury_delay_hours": 120,
        "instant_realizable_pct": 100
      },
      {
        "name": "half of instant bucket realizable",
        "seven_day_loan_delay_hours": 0,
        "treasury_delay_hours": 0,
        "instant_realizable_pct": 50
      }
    ]
  },
  "usyc_terms": {
    "minimum_subscription_usd": 100000,
    "daily_waiver_usd": 1000000,
    "subscription_bps": 4,
    "redemption_bps": 3
  },
  "usyc_scenarios": [
    {
      "name": "normal weekend",
      "budget_usd": 10000000,
      "cash_call_usd": 3000000,
      "gross_redemption_capacity_usd": 2000000,
      "hold_days": 30,
      "net_annual_yield_pct": 3.5
    },
    {
      "name": "limited weekend capacity",
      "budget_usd": 10000000,
      "cash_call_usd": 3000000,
      "gross_redemption_capacity_usd": 500000,
      "hold_days": 30,
      "net_annual_yield_pct": 3.5
    },
    {
      "name": "zero weekend capacity",
      "budget_usd": 10000000,
      "cash_call_usd": 3000000,
      "gross_redemption_capacity_usd": 0,
      "hold_days": 30,
      "net_annual_yield_pct": 3.5
    },
    {
      "name": "large call and short hold",
      "budget_usd": 10000000,
      "cash_call_usd": 7000000,
      "gross_redemption_capacity_usd": 500000,
      "hold_days": 3,
      "net_annual_yield_pct": 3.5
    },
    {
      "name": "3.5% alternative USDC yield",
      "budget_usd": 10000000,
      "cash_call_usd": 3000000,
      "gross_redemption_capacity_usd": 2000000,
      "hold_days": 30,
      "net_annual_yield_pct": 3.5,
      "usdc_annual_yield_pct": 3.5
    },
    {
      "name": "50 bps NAV haircut",
      "budget_usd": 10000000,
      "cash_call_usd": 3000000,
      "gross_redemption_capacity_usd": 2000000,
      "hold_days": 30,
      "net_annual_yield_pct": 3.5,
      "deadline_nav_haircut_pct": 0.5
    }
  ],
  "securitize": {
    "quarter_days": 92,
    "tokenization_usd": 11456572,
    "asset_servicing_usd": 7153698,
    "total_usd": 18610270,
    "related_party_management_fees_usd": 430157
  },
  "securitize_calibration": {
    "average_fee_bearing_aum_usd": [
      1000000000,
      3000000000
    ],
    "annual_fee_bps": [
      20,
      30
    ]
  },
  "securitize_scenarios": [
    {
      "name": "reported quarter",
      "aum_change_pct": 0,
      "fee_change_bps": 0,
      "other_tokenization_change_pct": 0,
      "asset_servicing_change_pct": 0
    },
    {
      "name": "AUM growth with fee compression",
      "aum_change_pct": 50,
      "fee_change_bps": -8,
      "other_tokenization_change_pct": 0,
      "asset_servicing_change_pct": 0
    },
    {
      "name": "broader adoption",
      "aum_change_pct": 50,
      "fee_change_bps": 0,
      "other_tokenization_change_pct": 15,
      "asset_servicing_change_pct": 10
    },
    {
      "name": "integration and activity slowdown",
      "aum_change_pct": -20,
      "fee_change_bps": -5,
      "other_tokenization_change_pct": -30,
      "asset_servicing_change_pct": -5
    }
  ]
};
