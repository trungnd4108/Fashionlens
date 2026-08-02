import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { calculateBusinessKPIs } from "../utils/financeLogic.js";
import {
  analyzeSalesCsv,
  parseCsvText,
  simulateUnitEconomics,
} from "../utils/businessAnalytics.js";

async function fixture() {
  return readFile(new URL("../public/may-boutique-fashion-data.csv", import.meta.url), "utf8");
}

test("fashion demo contains 12 periods, 8 SKUs and the complete unit economics", async () => {
  const source = await fixture();
  const { rows } = parseCsvText(source);
  const result = calculateBusinessKPIs(rows);

  assert.equal(rows.length, 96);
  assert.equal(result.netSales, 6_964_940_800);
  assert.equal(result.contributionProfit, 2_362_407_896);
  assert.ok(Math.abs(result.contributionMargin - 0.33918563902222976) < 1e-12);
  assert.ok(Math.abs(result.returnRate - 0.08787465940054497) < 1e-12);
  assert.equal(result.totals.paymentFee, 104_474_122);
  assert.equal(result.totals.shippingSubsidy, 82_208_000);
});

test("decision policy produces auditable fashion KPIs and multiple action states", async () => {
  const analysis = analyzeSalesCsv(await fixture());
  const latest = analysis.snapshots[analysis.latestPeriod];

  assert.equal(analysis.periods.length, 12);
  assert.equal(analysis.latestPeriod, "2026-08");
  assert.equal(latest.products.length, 8);
  assert.equal(latest.totals.netSales, 579_383_400);
  assert.equal(latest.totals.contributionProfit, 202_540_433);
  assert.equal(analysis.dataHealth.score, 100);
  assert.equal(analysis.dataPreview.rows.length, 96);

  const cardigan = latest.products.find((product) => product.sku === "MAY-KNT-415");
  const tee = latest.products.find((product) => product.sku === "MAY-TEE-820");
  const aoDai = latest.products.find((product) => product.sku === "MAY-AOD-710");
  assert.equal(cardigan?.status, "Phát triển");
  assert.equal(tee?.status, "Xem xét dừng");
  assert.equal(aoDai?.status, "Xả tồn");
  assert.ok((aoDai?.weeksCover ?? 0) > 10);
  assert.ok((cardigan?.returnRateInterval.high ?? 100) < 12);
});

test("baseline what-if reconciles to observed contribution and exposes sensitivity range", async () => {
  const analysis = analyzeSalesCsv(await fixture());
  const product = analysis.snapshots[analysis.latestPeriod].products[0];
  const result = simulateUnitEconomics(product, {
    priceChange: 0,
    discount: product.discountRate,
    adPerOrder: product.unitEconomics.adCostPerUnit / 1_000,
    returnRate: product.returnRate,
    demandElasticity: product.unitEconomics.elasticity,
    demandLift: 0,
    inventoryCap: Math.max(product.inventoryUnits, product.units),
  });

  assert.ok(Math.abs(result.projectedUnits - product.units) < 1);
  assert.ok(Math.abs(result.totalContribution - product.profit * 1_000_000) < 100_000);
  assert.ok(result.breakEvenPrice > 0);
  assert.ok(result.maxSafeDiscount > product.discountRate);
  assert.ok(result.projectedUnitsLow <= result.projectedUnitsHigh);
});
