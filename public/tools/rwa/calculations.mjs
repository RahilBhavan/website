// Browser port of model-build-catalog/rwa_models.py.
export const deadlines = [[1, "instant"], [24, "24h"], [72, "3d"], [168, "7d"]];

export function maple(snapshot, { shock, instant, treasuryDelay, loanDelay, queue }) {
  const buckets = snapshot.incremental_liquidity_usd;
  const requests = snapshot.deposits_usd * shock / 100;
  return deadlines.map(([hours, key]) => {
    let capacity = snapshot.published_cumulative_usd[key] - buckets.instant * (1 - instant / 100);
    if (hours >= 72 && hours < 72 + treasuryDelay) capacity -= buckets["3d"];
    if (hours >= 168 && hours < 168 + loanDelay) capacity -= buckets["7d"];
    const paidExisting = Math.min(queue, capacity);
    const paid = Math.min(requests, capacity - paidExisting);
    return { hours, requests, capacity, paidExisting, paid, queued: queue + requests - paidExisting - paid };
  });
}

export function usyc(terms, { budget, need, cap, days, yieldPct, benchmark, haircut }) {
  if (need > budget) return { shortfall: need - budget };
  const waiver = terms.daily_waiver_usd;
  const sub = terms.subscription_bps / 10000;
  const red = terms.redemption_bps / 10000;
  const nav = 1 - haircut / 100;
  const fee = gross => Math.max(0, gross - waiver) * red;
  const principalAt = buffer => {
    // Subtract whole cents before converting to dollars at the subscription boundary.
    const funding = (Math.round(budget * 100) - Math.round(buffer * 100)) / 100;
    const principal = Math.min(funding, waiver) + Math.max(0, funding - waiver) / (1 + sub);
    return principal + 1e-6 >= terms.minimum_subscription_usd ? principal : 0;
  };

  const meetsCall = cents => {
    const buffer = cents / 100;
    const gross = Math.min(principalAt(buffer) * nav, cap);
    return buffer + gross - fee(gross) + 1e-6 >= need;
  };
  // Coverage is monotone only while the remaining budget clears the subscription minimum.
  const minimum = terms.minimum_subscription_usd;
  const minimumCost = minimum + Math.max(0, minimum - waiver) * sub;
  let low = 0;
  let high = Math.min(Math.round(need * 100), Math.floor((budget - minimumCost) * 100 + 1e-6));
  const canInvest = high >= 0 && meetsCall(high);
  if (canInvest) {
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (meetsCall(mid)) high = mid;
      else low = mid + 1;
    }
  }
  const principal = canInvest ? principalAt(high / 100) : 0;
  const buffer = principal ? high / 100 : budget;
  const subFee = budget - buffer - principal;
  const needed = Math.max(0, need - buffer);
  const redemption = Math.min(needed, waiver) + Math.max(0, needed - waiver) / (1 - red);
  const redFee = fee(redemption);
  const endingValue = principal * (1 + yieldPct / 100) ** (days / 365) * nav;
  const alternative = (principal + subFee) * (1 + benchmark / 100) ** (days / 365);
  return { buffer, principal, subFee, redemption, redFee, pnl: endingValue - redFee - alternative };
}

export function securitize(filing, { assets, fee, growth, feeChange, activity, servicing }) {
  const initialAum = assets * 1e9;
  const baseManagement = initialAum * fee / 10000 * filing.quarter_days / 365;
  const residual = filing.tokenization_usd - baseManagement;
  if (baseManagement < filing.related_party_management_fees_usd || residual < 0) {
    return { error: "Change fee-bearing assets or the opening fee rate. Implied fees must fall between the disclosed management-fee subset and total Tokenization revenue." };
  }
  if (fee + feeChange < 0) return { error: "The fee change would make the ending fee rate negative." };
  const aumDelta = baseManagement * growth / 100;
  const feeDelta = initialAum * (1 + growth / 100) * feeChange / 10000 * filing.quarter_days / 365;
  const activityDelta = residual * activity / 100;
  const servicingDelta = filing.asset_servicing_usd * servicing / 100;
  const total = filing.total_usd + aumDelta + feeDelta + activityDelta + servicingDelta;
  return { total, baseManagement, residual, aumDelta, feeDelta, activityDelta, servicingDelta };
}
