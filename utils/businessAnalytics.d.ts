export type ProductStatus =
  | "Phát triển"
  | "Duy trì"
  | "Đẩy bán"
  | "Xả tồn"
  | "Xem xét dừng"
  | "Cần thêm dữ liệu";

export type ProductAnalytics = {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  collection: string;
  season: string;
  seasonPhase: "core" | "early" | "in-season" | "late" | "off-season";
  launchDate: string;
  imageUrl?: string;
  colorFamily: string;
  sizeRange: string;
  leadTimeDays: number;
  revenue: number;
  grossRevenue: number;
  profit: number;
  margin: number;
  units: number;
  inventoryUnits: number;
  inventoryCost: number;
  stockDays: number;
  weeksCover: number;
  sellThrough: number | null;
  gmroi: number | null;
  growth: number;
  demandMomentum: number;
  returnRate: number;
  returnRateInterval: { low: number; high: number };
  discountRate: number;
  status: ProductStatus;
  statusReason: string;
  priorityScore: number;
  confidence: number;
  confidenceLabel: "Mạnh" | "Vừa" | "Hạn chế";
  historyPeriods: number;
  insight: string;
  recommendation: string;
  spark: number[];
  scoreBreakdown: {
    profitQuality: number;
    momentum: number;
    inventoryEfficiency: number;
    returnControl: number;
  };
  unitEconomics: {
    listPrice: number;
    netPrice: number;
    cogsPerUnit: number;
    feeRate: number;
    platformFeeRate: number;
    paymentFeeRate: number;
    affiliateFeeRate: number;
    adCostPerUnit: number;
    shippingPerUnit: number;
    packagingPerUnit: number;
    variableCostPerUnit: number;
    discountRate: number;
    refundRate: number;
    elasticity: number;
    elasticitySource: "estimated" | "prior";
    elasticityRSquared: number | null;
    elasticityObservations: number;
  };
};

export type FinanceTotals = {
  netSales: number;
  contributionProfit: number;
  contributionMargin: number;
  returnRate: number;
  totals: {
    grossSales: number;
    discounts: number;
    returns: number;
    cogs: number;
    platformFee: number;
    paymentFee: number;
    ads: number;
    affiliate: number;
    shippingSubsidy: number;
    packagingCost: number;
    variableCosts: number;
    unitsSold: number;
    unitsReturned: number;
    rowsProcessed: number;
  };
};

export type PeriodSnapshot = {
  period: string;
  label: string;
  products: ProductAnalytics[];
  totals: FinanceTotals;
  changes: {
    netSales: number;
    contributionProfit: number;
    contributionMargin: number;
    returnRate: number;
  };
};

export type DatasetAnalysis = {
  periods: string[];
  latestPeriod: string;
  snapshots: Record<string, PeriodSnapshot>;
  periodSeries: Array<{
    period: string;
    label: string;
    netSales: number;
    contributionProfit: number;
    contributionMargin: number;
    returnRate: number;
    grossSales: number;
    discounts: number;
    returns: number;
    cogs: number;
    sellingCosts: number;
  }>;
  dataHealth: {
    score: number;
    label: string;
    completeness: number;
    validity: number;
    uniqueness: number;
    historyCoverage: number;
    periodCount: number;
    rowCount: number;
    costCoverage: number;
    warnings: string[];
  };
  rowCount: number;
  dataPreview: {
    headers: string[];
    rows: Array<Record<string, string>>;
    truncated: boolean;
  };
  methodology: Record<string, string>;
};

export function parseCsvText(source: string): {
  headers: string[];
  rows: Array<Record<string, string>>;
};

export function analyzeSalesCsv(source: string): DatasetAnalysis;

export function simulateUnitEconomics(
  product: ProductAnalytics,
  assumptions: {
    priceChange: number;
    discount: number;
    adPerOrder: number;
    returnRate: number;
    demandElasticity?: number;
    demandLift?: number;
    inventoryCap?: number;
  },
): {
  newPrice: number;
  projectedUnits: number;
  projectedUnitsLow: number;
  projectedUnitsHigh: number;
  unconstrainedUnits: number;
  inventoryCap: number;
  unitMultiplier: number;
  demandElasticity: number;
  contributionPerUnit: number;
  contributionMargin: number;
  totalContribution: number;
  baselineContributionPerUnit: number;
  contributionDeltaPerUnit: number;
  breakEvenPrice: number;
  maxSafeDiscount: number;
  unitsToPreserve: number;
};
