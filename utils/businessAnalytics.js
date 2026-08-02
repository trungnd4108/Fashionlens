import { calculateBusinessKPIs, toFiniteNumber } from "./financeLogic.js";

const FIELD_ALIASES = Object.freeze({
  period: ["month", "period", "date", "reporting_period"],
  sku: ["sku", "product_sku", "product_code"],
  productName: ["product_name", "product", "name"],
  brand: ["brand", "product_brand"],
  category: ["category", "product_category"],
  collection: ["collection", "collection_name"],
  season: ["season", "fashion_season"],
  launchDate: ["launch_date", "first_sale_date"],
  imageUrl: ["image_url", "product_image", "image"],
  colorFamily: ["color_family", "color"],
  sizeRange: ["size_range", "sizes"],
  channel: ["channel", "sales_channel"],
  region: ["store_region", "region", "location"],
  grossSales: ["gross_sales", "gross_revenue"],
  discounts: ["discounts", "discount_amount"],
  refunds: ["returns", "return_amount", "refund_amount"],
  cogs: ["cogs", "cost_of_goods_sold"],
  platformFee: ["platform_fee", "platform_fees"],
  paymentFee: ["payment_fee", "payment_fees"],
  ads: ["ads", "ad_cost", "ads_cost"],
  affiliate: ["affiliate", "affiliate_cost"],
  shippingSubsidy: ["shipping_subsidy", "shipping_support"],
  packagingCost: ["packaging_cost", "packaging"],
  variableCosts: ["variable_costs", "variable_cost"],
  unitsSold: ["units_sold"],
  unitsReturned: ["units_returned"],
  beginningInventory: ["beginning_inventory", "inventory_beginning", "opening_stock"],
  unitsReceived: ["units_received", "receipts_units", "received_units"],
  endingInventory: ["ending_inventory", "inventory_ending", "stock_on_hand"],
  inventoryCost: ["ending_inventory_cost", "inventory_cost", "stock_cost"],
  leadTimeDays: ["lead_time_days", "supplier_lead_time"],
  promotionFlag: ["promotion_flag", "on_promotion"],
});

const POLICY_VERSION = "Fashion Decision Policy v2.0";
const WEEKS_PER_MONTH = 4.345;

function normalizeHeader(value) {
  return String(value)
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

function detectDelimiter(source) {
  const firstLine = source.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  return semicolons > commas ? ";" : ",";
}

/** Parse quoted CSV cells, escaped quotes, commas and line breaks. */
export function parseCsvText(source) {
  const delimiter = detectDelimiter(source);
  const table = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === delimiter) {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell.replace(/\r$/, ""));
      if (row.some((value) => value.trim() !== "")) table.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  row.push(cell.replace(/\r$/, ""));
  if (row.some((value) => value.trim() !== "")) table.push(row);
  if (table.length < 2) return { headers: [], rows: [] };

  const headers = table[0].map(normalizeHeader);
  const rows = table.slice(1).flatMap((values) => {
    const record = Object.fromEntries(
      headers.map((header, index) => [header, values[index]?.trim() ?? ""]),
    );
    return Object.values(record).some(Boolean) ? [record] : [];
  });
  return { headers, rows };
}

function firstAlias(headers, aliases) {
  return aliases.find((alias) => headers.includes(alias));
}

function readRaw(row, aliases) {
  for (const alias of aliases) {
    const value = row[alias];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return "";
}

function readNumber(row, aliases) {
  return toFiniteNumber(readRaw(row, aliases));
}

function sumRows(rows, aliases) {
  return rows.reduce((sum, row) => sum + readNumber(row, aliases), 0);
}

function safeDivide(numerator, denominator) {
  return denominator ? numerator / denominator : 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function median(values) {
  if (!values.length) return 0;
  const ordered = [...values].sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
}

function mad(values) {
  if (!values.length) return 0;
  const center = median(values);
  return median(values.map((value) => Math.abs(value - center)));
}

function robustScore(value, values, higherIsBetter = true) {
  const center = median(values);
  const spread = mad(values) * 1.4826 || Math.abs(center) * 0.1 || 1;
  const z = clamp((value - center) / spread, -3, 3) * (higherIsBetter ? 1 : -1);
  return clamp(50 + z * 15, 5, 95);
}

function formatPeriod(value) {
  const match = String(value).match(/^(\d{4})[-/]?(\d{2})$/);
  return match ? `${match[2]}/${match[1]}` : String(value || "Kỳ hiện tại");
}

function slugify(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function groupBy(rows, keyForRow) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyForRow(row);
    if (!key) continue;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }
  return groups;
}

function wilsonInterval(successes, trials, z = 1.96) {
  if (!trials) return { low: 0, high: 1 };
  const proportion = successes / trials;
  const denominator = 1 + (z * z) / trials;
  const center = (proportion + (z * z) / (2 * trials)) / denominator;
  const radius =
    (z / denominator) *
    Math.sqrt((proportion * (1 - proportion)) / trials + (z * z) / (4 * trials * trials));
  return { low: clamp(center - radius, 0, 1), high: clamp(center + radius, 0, 1) };
}

function linearElasticity(observations) {
  const valid = observations.filter((item) => item.units > 0 && item.price > 0);
  if (valid.length < 6) return null;
  const prices = valid.map((item) => item.price);
  const priceVariation = Math.sqrt(mean(prices.map((price) => (price - mean(prices)) ** 2))) / mean(prices);
  if (priceVariation < 0.03) return null;
  const x = valid.map((item) => Math.log(item.price));
  const y = valid.map((item) => Math.log(item.units));
  const xMean = mean(x);
  const yMean = mean(y);
  const denominator = x.reduce((sum, value) => sum + (value - xMean) ** 2, 0);
  if (!denominator) return null;
  const slope = x.reduce((sum, value, index) => sum + (value - xMean) * (y[index] - yMean), 0) / denominator;
  const predicted = x.map((value) => yMean + slope * (value - xMean));
  const total = y.reduce((sum, value) => sum + (value - yMean) ** 2, 0);
  const residual = y.reduce((sum, value, index) => sum + (value - predicted[index]) ** 2, 0);
  const rSquared = total ? 1 - residual / total : 0;
  if (slope >= -0.1 || rSquared < 0.2) return null;
  return { value: clamp(slope, -3, -0.1), rSquared, observations: valid.length };
}

function seasonPhase(season, period) {
  const month = Number(String(period).slice(-2));
  const normalized = String(season || "CORE").toUpperCase();
  const activeMonths = normalized.includes("TET")
    ? [12, 1, 2]
    : normalized.includes("SS")
      ? [2, 3, 4, 5, 6, 7]
      : normalized.includes("FW")
        ? [8, 9, 10, 11, 12, 1]
        : Array.from({ length: 12 }, (_, index) => index + 1);
  if (activeMonths.length === 12) return "core";
  const index = activeMonths.indexOf(month);
  if (index === -1) return "off-season";
  if (index <= 1) return "early";
  if (index >= activeMonths.length - 2) return "late";
  return "in-season";
}

function computeDataHealth(rows, headers, periodCount) {
  const criticalGroups = [
    FIELD_ALIASES.period,
    FIELD_ALIASES.sku,
    FIELD_ALIASES.grossSales,
    FIELD_ALIASES.cogs,
    FIELD_ALIASES.unitsSold,
    FIELD_ALIASES.endingInventory,
  ];
  let completeCells = 0;
  let validChecks = 0;
  let totalChecks = 0;
  const fingerprints = new Set();
  let duplicateRows = 0;

  for (const row of rows) {
    for (const aliases of criticalGroups) {
      if (String(readRaw(row, aliases)).trim() !== "") completeCells += 1;
    }
    const gross = readNumber(row, FIELD_ALIASES.grossSales);
    const discount = readNumber(row, FIELD_ALIASES.discounts);
    const refund = readNumber(row, FIELD_ALIASES.refunds);
    const sold = readNumber(row, FIELD_ALIASES.unitsSold);
    const returned = readNumber(row, FIELD_ALIASES.unitsReturned);
    const ending = readNumber(row, FIELD_ALIASES.endingInventory);
    const checks = [gross >= 0, discount >= 0, refund >= 0, sold >= 0, returned >= 0, returned <= sold, ending >= 0, discount + refund <= gross * 1.05];
    validChecks += checks.filter(Boolean).length;
    totalChecks += checks.length;
    const fingerprint = headers.map((header) => row[header] ?? "").join("\u241f");
    if (fingerprints.has(fingerprint)) duplicateRows += 1;
    fingerprints.add(fingerprint);
  }

  const completeness = safeDivide(completeCells, rows.length * criticalGroups.length);
  const validity = safeDivide(validChecks, totalChecks);
  const uniqueness = 1 - safeDivide(duplicateRows, rows.length);
  const historyCoverage = clamp(periodCount / 12, 0, 1);
  const costFields = [
    FIELD_ALIASES.discounts,
    FIELD_ALIASES.refunds,
    FIELD_ALIASES.platformFee,
    FIELD_ALIASES.paymentFee,
    FIELD_ALIASES.ads,
    FIELD_ALIASES.affiliate,
    FIELD_ALIASES.shippingSubsidy,
    FIELD_ALIASES.packagingCost,
  ];
  const costCoverage = costFields.filter((aliases) => firstAlias(headers, aliases)).length;
  const score = Math.round(
    (completeness * 0.35 + validity * 0.25 + uniqueness * 0.15 + historyCoverage * 0.15 + safeDivide(costCoverage, costFields.length) * 0.1) * 100,
  );
  const warnings = [];
  if (periodCount < 6) warnings.push("Dưới 6 kỳ: chưa đủ để đánh giá mùa vụ.");
  if (duplicateRows) warnings.push(`${duplicateRows} dòng trùng hoàn toàn cần kiểm tra.`);
  if (validity < 0.95) warnings.push("Có giá trị âm hoặc quan hệ số lượng/hoàn hàng bất hợp lý.");
  if (costCoverage < 6) warnings.push("Thiếu một số nhóm chi phí bán hàng; contribution profit có thể bị cao hơn thực tế.");

  return {
    score,
    label: score >= 90 ? "Sẵn sàng phân tích" : score >= 75 ? "Dùng được, có lưu ý" : "Cần bổ sung dữ liệu",
    completeness: Math.round(completeness * 100),
    validity: Math.round(validity * 100),
    uniqueness: Math.round(uniqueness * 100),
    historyCoverage: Math.round(historyCoverage * 100),
    periodCount,
    rowCount: rows.length,
    costCoverage,
    warnings,
  };
}

function historyObservation(entry) {
  const finance = entry.finance;
  const units = finance.totals.unitsSold;
  const endingInventory = sumRows(entry.rows, FIELD_ALIASES.endingInventory);
  const inventoryCost = sumRows(entry.rows, FIELD_ALIASES.inventoryCost) || endingInventory * safeDivide(finance.totals.cogs, units);
  return {
    period: entry.period,
    units,
    returns: finance.totals.unitsReturned,
    netSales: finance.netSales,
    contributionProfit: finance.contributionProfit,
    price: safeDivide(finance.totals.grossSales - finance.totals.discounts, units),
    inventoryCost,
  };
}

function buildProduct({ sku, rows, historyRows, dataHealth, period }) {
  const finance = calculateBusinessKPIs(rows);
  const observations = historyRows.map(historyObservation);
  const previous = observations.at(-2);
  const grossSales = finance.totals.grossSales;
  const units = finance.totals.unitsSold;
  const netUnits = Math.max(0, units - finance.totals.unitsReturned);
  const beginningInventory = sumRows(rows, FIELD_ALIASES.beginningInventory);
  const unitsReceived = sumRows(rows, FIELD_ALIASES.unitsReceived);
  const endingInventory = sumRows(rows, FIELD_ALIASES.endingInventory);
  const availableInventory = beginningInventory + unitsReceived;
  const revenue = finance.netSales;
  const profit = finance.contributionProfit;
  const margin = safeDivide(profit, revenue) * 100;
  const growth = previous?.netSales
    ? ((revenue - previous.netSales) / Math.abs(previous.netSales)) * 100
    : 0;
  const consecutiveGrowth = observations.slice(-4).slice(1).map((entry, index) => {
    const prior = observations.slice(-4)[index];
    return prior?.netSales ? ((entry.netSales - prior.netSales) / Math.abs(prior.netSales)) * 100 : 0;
  });
  const weights = consecutiveGrowth.map((_, index) => index + 1);
  const demandMomentum = weights.length
    ? consecutiveGrowth.reduce((sum, value, index) => sum + value * weights[index], 0) / weights.reduce((a, b) => a + b, 0)
    : growth;
  const returnRate = finance.returnRate * 100;
  const returnInterval = wilsonInterval(finance.totals.unitsReturned, units);
  const weeksCover = safeDivide(endingInventory, Math.max(netUnits / WEEKS_PER_MONTH, 0.1));
  const sellThrough = availableInventory > 0 ? safeDivide(netUnits, availableInventory) * 100 : null;
  const inventoryCost = sumRows(rows, FIELD_ALIASES.inventoryCost) || endingInventory * safeDivide(finance.totals.cogs, units);
  const rolling = observations.slice(-12);
  const rollingGrossMargin = rolling.reduce((sum, item) => {
    const matching = historyRows.find((entry) => entry.period === item.period);
    return sum + (item.netSales - (matching?.finance.totals.cogs ?? 0));
  }, 0);
  const averageInventoryCost = mean(rolling.map((item) => item.inventoryCost).filter((value) => value > 0));
  const gmroi = averageInventoryCost ? rollingGrossMargin / averageInventoryCost : null;
  const latestRow = rows[rows.length - 1] ?? {};
  const productName = readRaw(latestRow, FIELD_ALIASES.productName) || sku;
  const elasticity = linearElasticity(observations);
  const historyPeriods = historyRows.length;
  const evidenceScore = Math.round(clamp(
    dataHealth.score * 0.4 + clamp(historyPeriods / 12, 0, 1) * 35 + clamp(units / 150, 0, 1) * 25,
    0,
    100,
  ));
  const confidenceLabel = evidenceScore >= 80 ? "Mạnh" : evidenceScore >= 60 ? "Vừa" : "Hạn chế";
  const spark = observations.map((entry) => entry.netSales / 1_000_000);
  const feeRate = safeDivide(
    finance.totals.platformFee + finance.totals.paymentFee + finance.totals.affiliate,
    revenue,
  );
  const unitEconomics = {
    listPrice: safeDivide(grossSales, units),
    netPrice: safeDivide(revenue, units),
    cogsPerUnit: safeDivide(finance.totals.cogs, units),
    feeRate,
    platformFeeRate: safeDivide(finance.totals.platformFee, revenue),
    paymentFeeRate: safeDivide(finance.totals.paymentFee, revenue),
    affiliateFeeRate: safeDivide(finance.totals.affiliate, revenue),
    adCostPerUnit: safeDivide(finance.totals.ads, units),
    shippingPerUnit: safeDivide(finance.totals.shippingSubsidy, units),
    packagingPerUnit: safeDivide(finance.totals.packagingCost, units),
    variableCostPerUnit: safeDivide(finance.totals.variableCosts, units),
    discountRate: safeDivide(finance.totals.discounts, grossSales),
    refundRate: safeDivide(finance.totals.returns, grossSales),
    elasticity: elasticity?.value ?? -1.2,
    elasticitySource: elasticity ? "estimated" : "prior",
    elasticityRSquared: elasticity?.rSquared ?? null,
    elasticityObservations: elasticity?.observations ?? 0,
  };
  return {
    id: slugify(sku),
    sku,
    name: productName,
    brand: readRaw(latestRow, FIELD_ALIASES.brand) || "Chưa gắn nhãn",
    category: readRaw(latestRow, FIELD_ALIASES.category) || "Chưa phân loại",
    collection: readRaw(latestRow, FIELD_ALIASES.collection) || "Core",
    season: readRaw(latestRow, FIELD_ALIASES.season) || "CORE",
    seasonPhase: seasonPhase(readRaw(latestRow, FIELD_ALIASES.season), period),
    launchDate: readRaw(latestRow, FIELD_ALIASES.launchDate) || "",
    imageUrl: readRaw(latestRow, FIELD_ALIASES.imageUrl) || "",
    colorFamily: readRaw(latestRow, FIELD_ALIASES.colorFamily) || "",
    sizeRange: readRaw(latestRow, FIELD_ALIASES.sizeRange) || "",
    leadTimeDays: readNumber(latestRow, FIELD_ALIASES.leadTimeDays),
    revenue: revenue / 1_000_000,
    grossRevenue: grossSales / 1_000_000,
    profit: profit / 1_000_000,
    margin: Number(margin.toFixed(1)),
    units,
    inventoryUnits: endingInventory,
    inventoryCost: inventoryCost / 1_000_000,
    stockDays: Math.round(weeksCover * 7),
    weeksCover: Number(weeksCover.toFixed(1)),
    sellThrough: sellThrough === null ? null : Number(sellThrough.toFixed(1)),
    gmroi: gmroi === null ? null : Number(gmroi.toFixed(2)),
    growth: Number(growth.toFixed(1)),
    demandMomentum: Number(demandMomentum.toFixed(1)),
    returnRate: Number(returnRate.toFixed(1)),
    returnRateInterval: {
      low: Number((returnInterval.low * 100).toFixed(1)),
      high: Number((returnInterval.high * 100).toFixed(1)),
    },
    discountRate: Number((unitEconomics.discountRate * 100).toFixed(1)),
    status: "Cần thêm dữ liệu",
    statusReason: "Đang đối chiếu với danh mục.",
    priorityScore: 0,
    confidence: evidenceScore,
    confidenceLabel,
    historyPeriods,
    negativeContributionPeriods: observations.slice(-3).filter((item) => item.contributionProfit < 0).length,
    unitEconomics,
    spark: spark.length ? spark : [revenue / 1_000_000],
  };
}

function classifyPortfolio(products) {
  const margins = products.map((product) => product.margin);
  const momentums = products.map((product) => product.demandMomentum);
  const weeks = products.map((product) => product.weeksCover).filter(Number.isFinite);
  const sellThroughs = products.map((product) => product.sellThrough).filter((value) => value !== null);
  const returns = products.map((product) => product.returnRate);
  const benchmark = {
    margin: median(margins),
    momentum: median(momentums),
    weeksCover: median(weeks),
    sellThrough: median(sellThroughs),
    returnRate: median(returns),
    marginMad: mad(margins),
    momentumMad: mad(momentums),
    weeksMad: mad(weeks),
    returnMad: mad(returns),
  };

  return products.map((product) => {
    const highStock = product.weeksCover > benchmark.weeksCover + Math.max(benchmark.weeksMad, benchmark.weeksCover * 0.35);
    const severeStock = product.weeksCover > benchmark.weeksCover + Math.max(benchmark.weeksMad * 2, benchmark.weeksCover * 0.75);
    const weakDemand = product.demandMomentum < Math.min(0, benchmark.momentum - benchmark.momentumMad * 0.5);
    const strongDemand = product.demandMomentum > Math.max(0, benchmark.momentum + benchmark.momentumMad * 0.5);
    const healthyMargin = product.margin >= benchmark.margin - benchmark.marginMad * 0.5;
    const controlledReturns = product.returnRateInterval.high <= benchmark.returnRate + Math.max(benchmark.returnMad * 1.5, 2);
    let status = "Duy trì";
    let statusReason = "Contribution dương; hiệu quả đang gần vùng trung vị của danh mục.";

    if (product.historyPeriods < 3 || product.confidence < 55) {
      status = "Cần thêm dữ liệu";
      statusReason = "Cần tối thiểu 3 kỳ và mức bằng chứng từ 55/100 để gắn nhãn hành động.";
    } else if (product.negativeContributionPeriods >= 2 || (product.margin < 0 && !strongDemand)) {
      status = "Xem xét dừng";
      statusReason = "Contribution âm ít nhất 2/3 kỳ gần nhất hoặc kỳ hiện tại âm mà nhu cầu không cải thiện.";
    } else if ((severeStock && (weakDemand || product.seasonPhase === "off-season")) || (highStock && ["late", "off-season"].includes(product.seasonPhase) && weakDemand)) {
      status = "Xả tồn";
      statusReason = "Weeks of supply cao bất thường so với danh mục, nhu cầu giảm và sản phẩm đã cuối/ngoài mùa.";
    } else if (product.margin > 0 && highStock && (weakDemand || (product.sellThrough ?? 100) < benchmark.sellThrough)) {
      status = "Đẩy bán";
      statusReason = "Vẫn tạo contribution dương nhưng tốc độ bán thấp và lượng hàng phủ cao hơn chuẩn nội bộ.";
    } else if (healthyMargin && strongDemand && controlledReturns && !severeStock) {
      status = "Phát triển";
      statusReason = "Biên đóng góp và động lực nhu cầu cao hơn chuẩn danh mục; Wilson upper bound của tỷ lệ hoàn vẫn trong vùng kiểm soát.";
    }

    const profitQuality = robustScore(product.margin, margins, true);
    const momentum = robustScore(product.demandMomentum, momentums, true);
    const inventoryEfficiency = mean([
      robustScore(product.weeksCover, weeks, false),
      product.sellThrough === null ? 50 : robustScore(product.sellThrough, sellThroughs, true),
    ]);
    const returnControl = robustScore(product.returnRate, returns, false);
    const opportunityScore = profitQuality * 0.4 + momentum * 0.25 + inventoryEfficiency * 0.2 + returnControl * 0.15;
    const riskScore = (100 - profitQuality) * 0.4 + (100 - momentum) * 0.25 + (100 - inventoryEfficiency) * 0.2 + (100 - returnControl) * 0.15;
    const rawPriority = status === "Phát triển" ? opportunityScore : ["Xem xét dừng", "Xả tồn", "Đẩy bán"].includes(status) ? riskScore : 50;
    const priorityScore = Math.round(rawPriority * (product.confidence / 100));
    const growthText = `Net Sales ${product.demandMomentum >= 0 ? "tăng" : "giảm"} ${Math.abs(product.demandMomentum).toFixed(1)}% theo động lực có trọng số`;
    const evidence = `${growthText}; Contribution Margin ${product.margin.toFixed(1)}%; WOS ${product.weeksCover.toFixed(1)} tuần; sell-through ${product.sellThrough ?? "N/A"}%; hoàn ${product.returnRate.toFixed(1)}% (95% CI ${product.returnRateInterval.low}–${product.returnRateInterval.high}%).`;
    const recommendation = status === "Phát triển"
      ? "Thử tăng ngân sách hoặc lượng nhập theo bước nhỏ trong 14 ngày; giữ Contribution Margin không thấp hơn trung vị danh mục."
      : status === "Xả tồn"
        ? "Dừng nhập thêm, thử markdown theo 2 bước và kiểm tra contribution sau mỗi bước; ưu tiên kết thúc trước khi sang mùa mới."
        : status === "Đẩy bán"
          ? "Thử phối set/bán kèm trước khi giảm sâu; theo dõi sell-through và WOS hằng tuần."
          : status === "Xem xét dừng"
            ? "Tạm dừng chi phí tăng trưởng, kiểm tra giá vốn và hoàn hàng; chỉ tiếp tục nếu kịch bản phục hồi đưa contribution về dương."
            : status === "Cần thêm dữ liệu"
              ? "Bổ sung kỳ lịch sử, tồn đầu/nhập hàng và toàn bộ chi phí biến đổi trước khi ra quyết định mạnh."
              : "Giữ nhịp hiện tại; đặt cảnh báo khi WOS hoặc tỷ lệ hoàn vượt vùng chuẩn nội bộ.";
    return {
      ...product,
      status,
      statusReason,
      priorityScore,
      scoreBreakdown: {
        profitQuality: Math.round(profitQuality),
        momentum: Math.round(momentum),
        inventoryEfficiency: Math.round(inventoryEfficiency),
        returnControl: Math.round(returnControl),
      },
      insight: evidence,
      recommendation,
      benchmark,
    };
  });
}

function makePeriodSnapshot(period, rows, previousRows, historyBySku, dataHealth) {
  const finance = calculateBusinessKPIs(rows);
  const previousFinance = calculateBusinessKPIs(previousRows);
  const currentBySku = groupBy(rows, (row) => String(readRaw(row, FIELD_ALIASES.sku)).trim());
  const products = classifyPortfolio(
    [...currentBySku.entries()].map(([sku, skuRows]) => buildProduct({
      sku,
      rows: skuRows,
      historyRows: historyBySku.get(sku) ?? [],
      dataHealth,
      period,
    })),
  ).sort((a, b) => b.revenue - a.revenue);

  return {
    period,
    label: formatPeriod(period),
    products,
    totals: finance,
    changes: {
      netSales: previousFinance.netSales ? (finance.netSales - previousFinance.netSales) / previousFinance.netSales : 0,
      contributionProfit: previousFinance.contributionProfit
        ? (finance.contributionProfit - previousFinance.contributionProfit) / Math.abs(previousFinance.contributionProfit)
        : 0,
      contributionMargin: (finance.contributionMargin - previousFinance.contributionMargin) * 100,
      returnRate: (finance.returnRate - previousFinance.returnRate) * 100,
    },
  };
}

/** Turns one fashion-retail CSV into explainable period and SKU analytics. */
export function analyzeSalesCsv(source) {
  const { headers, rows } = parseCsvText(source);
  if (!rows.length) throw new Error("Không tìm thấy dòng dữ liệu hợp lệ trong tệp CSV.");
  const missing = [
    ["kỳ (month)", FIELD_ALIASES.period],
    ["mã sản phẩm (sku)", FIELD_ALIASES.sku],
    ["doanh thu gộp (gross_revenue)", FIELD_ALIASES.grossSales],
    ["giá vốn (cogs)", FIELD_ALIASES.cogs],
    ["số lượng bán (units_sold)", FIELD_ALIASES.unitsSold],
    ["tồn cuối kỳ (ending_inventory)", FIELD_ALIASES.endingInventory],
  ].filter(([, aliases]) => !firstAlias(headers, aliases));
  if (missing.length) throw new Error(`Thiếu cột bắt buộc: ${missing.map(([label]) => label).join(", ")}.`);

  const periodGroups = groupBy(rows, (row) => String(readRaw(row, FIELD_ALIASES.period)).trim());
  const periods = [...periodGroups.keys()].sort((a, b) => a.localeCompare(b));
  const dataHealth = computeDataHealth(rows, headers, periods.length);
  const historyBySku = new Map();
  const snapshots = {};

  for (let periodIndex = 0; periodIndex < periods.length; periodIndex += 1) {
    const period = periods[periodIndex];
    const currentRows = periodGroups.get(period) ?? [];
    const bySku = groupBy(currentRows, (row) => String(readRaw(row, FIELD_ALIASES.sku)).trim());
    for (const [sku, skuRows] of bySku.entries()) {
      const history = historyBySku.get(sku) ?? [];
      history.push({ period, finance: calculateBusinessKPIs(skuRows), rows: skuRows });
      historyBySku.set(sku, history);
    }
    snapshots[period] = makePeriodSnapshot(
      period,
      currentRows,
      periodIndex > 0 ? periodGroups.get(periods[periodIndex - 1]) ?? [] : [],
      historyBySku,
      dataHealth,
    );
  }

  const periodSeries = periods.map((period) => {
    const snapshot = snapshots[period];
    const totals = snapshot.totals.totals;
    return {
      period,
      label: snapshot.label,
      netSales: snapshot.totals.netSales,
      contributionProfit: snapshot.totals.contributionProfit,
      contributionMargin: snapshot.totals.contributionMargin,
      returnRate: snapshot.totals.returnRate,
      grossSales: totals.grossSales,
      discounts: totals.discounts,
      returns: totals.returns,
      cogs: totals.cogs,
      sellingCosts:
        totals.platformFee + totals.paymentFee + totals.ads + totals.affiliate +
        totals.shippingSubsidy + totals.packagingCost + totals.variableCosts,
    };
  });

  return {
    periods,
    latestPeriod: periods.at(-1),
    snapshots,
    periodSeries,
    dataHealth,
    rowCount: rows.length,
    dataPreview: {
      headers,
      rows: rows.slice(0, 250),
      truncated: rows.length > 250,
    },
    methodology: {
      policyVersion: POLICY_VERSION,
      netSales: "Doanh thu gộp − giảm giá − hoàn tiền",
      contributionProfit: "Doanh thu thuần − COGS − phí sàn/thanh toán − quảng cáo/affiliate − trợ giá vận chuyển/đóng gói − chi phí biến đổi",
      contributionMargin: "Contribution Profit / Net Sales",
      sellThrough: "Số lượng bán thuần / (tồn đầu kỳ + nhập trong kỳ)",
      weeksCover: "Tồn cuối kỳ / tốc độ bán thuần bình quân tuần",
      gmroi: "Gross Margin lũy kế / tồn kho bình quân theo giá vốn",
      returnRate: "Số lượng hoàn / số lượng bán; khoảng tin cậy 95% theo Wilson",
      evidence: "40% chất lượng dữ liệu + 35% độ dài lịch sử + 25% cỡ mẫu; dùng như mức bằng chứng, không phải xác suất đúng.",
      decision: "Safety gates trước, sau đó so sánh robust theo median/MAD của chính danh mục. Trọng số ưu tiên là policy có thể cấu hình, không phải chuẩn chung cho mọi shop.",
    },
  };
}

export function simulateUnitEconomics(product, assumptions) {
  const economics = product.unitEconomics;
  const priceChange = assumptions.priceChange / 100;
  const discountRate = assumptions.discount / 100;
  const returnRate = assumptions.returnRate / 100;
  const adCostPerUnit = assumptions.adPerOrder * 1_000;
  const demandElasticity = assumptions.demandElasticity ?? economics.elasticity ?? -1.2;
  const demandLift = (assumptions.demandLift ?? 0) / 100;
  const newPrice = economics.listPrice * (1 + priceChange);
  const baselineSalePrice = economics.listPrice * (1 - economics.discountRate);
  const newSalePrice = newPrice * (1 - discountRate);
  const priceRatio = Math.max(newSalePrice / Math.max(baselineSalePrice, 1), 0.05);
  const priceMultiplier = Math.pow(priceRatio, demandElasticity);
  const unconstrainedUnits = product.units * priceMultiplier * Math.max(0.1, 1 + demandLift);
  const inventoryCap = assumptions.inventoryCap ?? Math.max(product.inventoryUnits ?? 0, product.units);
  const projectedUnits = Math.min(unconstrainedUnits, Math.max(inventoryCap, 0));
  const unitMultiplier = safeDivide(projectedUnits, Math.max(product.units, 1));
  const realizedRevenuePerUnit = newSalePrice * (1 - returnRate);
  const feeRate = economics.feeRate ?? (economics.platformFeeRate + economics.affiliateFeeRate);
  const contributionPerUnit =
    realizedRevenuePerUnit * (1 - feeRate) -
    economics.cogsPerUnit -
    economics.variableCostPerUnit -
    (economics.shippingPerUnit ?? 0) -
    (economics.packagingPerUnit ?? 0) -
    adCostPerUnit;
  const contributionMargin = safeDivide(contributionPerUnit, realizedRevenuePerUnit) * 100;
  const totalContribution = contributionPerUnit * projectedUnits;
  const baselineContributionPerUnit = (product.profit * 1_000_000) / Math.max(product.units, 1);
  const fixedUnitCost =
    economics.cogsPerUnit + economics.variableCostPerUnit +
    (economics.shippingPerUnit ?? 0) + (economics.packagingPerUnit ?? 0) + adCostPerUnit;
  const breakEvenDenominator = Math.max((1 - discountRate) * (1 - returnRate) * (1 - feeRate), 0.01);
  const breakEvenPrice = fixedUnitCost / breakEvenDenominator;
  const maxSafeDiscount = clamp(
    1 - fixedUnitCost / Math.max(newPrice * (1 - returnRate) * (1 - feeRate), 1),
    0,
    1,
  ) * 100;
  const unitsToPreserve = contributionPerUnit > 0 ? (product.profit * 1_000_000) / contributionPerUnit : Number.POSITIVE_INFINITY;
  const sensitivityUnits = [-0.8, -1.8].map((elasticity) =>
    Math.min(product.units * Math.pow(priceRatio, elasticity) * Math.max(0.1, 1 + demandLift), Math.max(inventoryCap, 0)),
  );

  return {
    newPrice,
    projectedUnits,
    projectedUnitsLow: Math.min(...sensitivityUnits, projectedUnits),
    projectedUnitsHigh: Math.max(...sensitivityUnits, projectedUnits),
    unconstrainedUnits,
    inventoryCap,
    unitMultiplier,
    demandElasticity,
    contributionPerUnit,
    contributionMargin,
    totalContribution,
    baselineContributionPerUnit,
    contributionDeltaPerUnit: contributionPerUnit - baselineContributionPerUnit,
    breakEvenPrice,
    maxSafeDiscount,
    unitsToPreserve,
  };
}
