/**
 * PromoLens finance KPI utilities.
 *
 * Ratios are returned as decimals so the UI can format them with
 * `Intl.NumberFormat(..., { style: "percent" })` without converting twice.
 * Example: 0.253 means 25.3%.
 */

const FIELD_ALIASES = Object.freeze({
  grossSales: ["gross_sales", "gross_revenue", "grossSales", "grossRevenue"],
  discounts: ["discounts", "discount_amount", "discountAmount"],
  returns: ["returns", "return_amount", "refund_amount", "returnAmount", "refundAmount"],
  cogs: ["cogs", "cost_of_goods_sold", "costOfGoodsSold"],
  platformFee: ["platform_fee", "platform_fees", "platformFee", "platformFees"],
  paymentFee: ["payment_fee", "payment_fees", "paymentFee", "paymentFees"],
  ads: ["ads", "ad_cost", "ads_cost", "adCost", "adsCost"],
  affiliate: ["affiliate", "affiliate_cost", "affiliateCost"],
  shippingSubsidy: ["shipping_subsidy", "shipping_support", "shippingSubsidy"],
  packagingCost: ["packaging_cost", "packaging", "packagingCost"],
  variableCosts: ["variable_costs", "variable_cost", "variableCosts", "variableCost"],
  unitsSold: ["units_sold", "unitsSold"],
  unitsReturned: ["units_returned", "unitsReturned"],
});

/** @typedef {Record<string, string | number | null | undefined>} FinanceRow */

/**
 * Converts common CSV number formats to a finite JavaScript number.
 * Empty or invalid cells are treated as zero, which keeps one bad cell from
 * turning every aggregate into NaN.
 *
 * @param {unknown} value
 * @returns {number}
 */
export function toFiniteNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "bigint") return Number(value);
  if (value == null) return 0;

  const compact = String(value).trim().replace(/\s+/g, "");
  if (!compact) return 0;

  const direct = Number(compact);
  if (Number.isFinite(direct)) return direct;

  // Keep only numeric punctuation/signs after removing currency text.
  let normalized = compact.replace(/[^\d.,+\-eE]/g, "");
  const comma = normalized.lastIndexOf(",");
  const dot = normalized.lastIndexOf(".");

  if (comma !== -1 && dot !== -1) {
    // 1.234,56 (VN/EU) versus 1,234.56 (US).
    normalized = comma > dot
      ? normalized.replace(/\./g, "").replace(",", ".")
      : normalized.replace(/,/g, "");
  } else if (comma !== -1) {
    const commas = normalized.match(/,/g)?.length ?? 0;
    const decimalDigits = normalized.length - comma - 1;
    normalized = commas > 1 || decimalDigits === 3
      ? normalized.replace(/,/g, "")
      : normalized.replace(",", ".");
  } else if (dot !== -1) {
    const dots = normalized.match(/\./g)?.length ?? 0;
    if (dots > 1) normalized = normalized.replace(/\./g, "");
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Reads the first available alias without cloning or normalizing the row.
 *
 * @param {FinanceRow} row
 * @param {readonly string[]} aliases
 * @returns {number}
 */
function readNumber(row, aliases) {
  for (let index = 0; index < aliases.length; index += 1) {
    const value = row[aliases[index]];
    if (value !== undefined && value !== null && value !== "") {
      return toFiniteNumber(value);
    }
  }
  return 0;
}

function createAccumulator() {
  return {
    grossSales: 0,
    discounts: 0,
    returns: 0,
    cogs: 0,
    platformFee: 0,
    paymentFee: 0,
    ads: 0,
    affiliate: 0,
    shippingSubsidy: 0,
    packagingCost: 0,
    variableCosts: 0,
    unitsSold: 0,
    unitsReturned: 0,
    rowsProcessed: 0,
  };
}

/**
 * @param {ReturnType<typeof createAccumulator>} totals
 * @param {FinanceRow} row
 */
function addRow(totals, row) {
  if (!row || typeof row !== "object") return;

  totals.grossSales += readNumber(row, FIELD_ALIASES.grossSales);
  totals.discounts += readNumber(row, FIELD_ALIASES.discounts);
  totals.returns += readNumber(row, FIELD_ALIASES.returns);
  totals.cogs += readNumber(row, FIELD_ALIASES.cogs);
  totals.platformFee += readNumber(row, FIELD_ALIASES.platformFee);
  totals.paymentFee += readNumber(row, FIELD_ALIASES.paymentFee);
  totals.ads += readNumber(row, FIELD_ALIASES.ads);
  totals.affiliate += readNumber(row, FIELD_ALIASES.affiliate);
  totals.shippingSubsidy += readNumber(row, FIELD_ALIASES.shippingSubsidy);
  totals.packagingCost += readNumber(row, FIELD_ALIASES.packagingCost);
  totals.variableCosts += readNumber(row, FIELD_ALIASES.variableCosts);
  totals.unitsSold += readNumber(row, FIELD_ALIASES.unitsSold);
  totals.unitsReturned += readNumber(row, FIELD_ALIASES.unitsReturned);
  totals.rowsProcessed += 1;
}

/**
 * @param {ReturnType<typeof createAccumulator>} totals
 */
function finishCalculation(totals) {
  const netSales = totals.grossSales - totals.discounts - totals.returns;
  const contributionProfit =
    netSales -
    totals.cogs -
    totals.platformFee -
    totals.paymentFee -
    totals.ads -
    totals.affiliate -
    totals.shippingSubsidy -
    totals.packagingCost -
    totals.variableCosts;

  return {
    netSales,
    contributionProfit,
    contributionMargin: netSales !== 0 ? contributionProfit / netSales : 0,
    returnRate: totals.unitsSold !== 0 ? totals.unitsReturned / totals.unitsSold : 0,
    totals,
  };
}

/**
 * Calculates all four operating KPIs in one O(n) pass with O(1) extra memory.
 * A normal 10,000-row CSV is small enough to use this synchronous version.
 *
 * @param {FinanceRow[]} rows
 * @returns {{
 *   netSales: number,
 *   contributionProfit: number,
 *   contributionMargin: number,
 *   returnRate: number,
 *   totals: ReturnType<typeof createAccumulator>
 * }}
 */
export function calculateBusinessKPIs(rows) {
  const totals = createAccumulator();
  if (!Array.isArray(rows) || rows.length === 0) return finishCalculation(totals);

  for (let index = 0; index < rows.length; index += 1) {
    addRow(totals, rows[index]);
  }

  return finishCalculation(totals);
}

/**
 * Non-blocking variant for low-end devices or substantially larger datasets.
 * It yields between batches so React can paint and user interactions stay live.
 *
 * @param {FinanceRow[]} rows
 * @param {{
 *   batchSize?: number,
 *   signal?: AbortSignal,
 *   onProgress?: (progress: number) => void
 * }} [options]
 */
export async function calculateBusinessKPIsAsync(rows, options = {}) {
  const totals = createAccumulator();
  if (!Array.isArray(rows) || rows.length === 0) return finishCalculation(totals);

  const batchSize = Math.max(250, Math.floor(options.batchSize ?? 2_000));

  for (let start = 0; start < rows.length; start += batchSize) {
    if (options.signal?.aborted) {
      throw new DOMException("KPI calculation was cancelled", "AbortError");
    }

    const end = Math.min(start + batchSize, rows.length);
    for (let index = start; index < end; index += 1) {
      addRow(totals, rows[index]);
    }

    options.onProgress?.(end / rows.length);
    if (end < rows.length) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  return finishCalculation(totals);
}
