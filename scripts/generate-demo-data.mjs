import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const periods = [
  "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02",
  "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08",
];

const products = [
  {
    sku: "MAY-DRS-101", name: "Đầm linen Hạ Vũ", brand: "Mây Boutique", category: "Đầm",
    collection: "Hạ Vũ 2026", season: "SS", launch: "2025-02-18", color: "Ivory / Sage",
    sizes: "S-XL", price: 890_000, cost: 335_000, base: 92, returns: 0.105, lead: 28,
    factors: [0.65, 0.55, 0.50, 0.60, 0.75, 1.00, 1.20, 1.40, 1.55, 1.50, 1.25, 0.95],
  },
  {
    sku: "MAY-BLS-204", name: "Sơ mi lụa Nguyệt", brand: "Mây Boutique", category: "Áo sơ mi",
    collection: "Essential Silk", season: "CORE", launch: "2024-10-06", color: "Pearl / Black",
    sizes: "S-XL", price: 760_000, cost: 278_000, base: 118, returns: 0.082, lead: 24,
    factors: [0.90, 1.00, 1.05, 1.00, 1.10, 1.05, 1.00, 1.00, 0.95, 0.90, 0.95, 1.00],
  },
  {
    sku: "MAY-JKT-310", name: "Blazer cropped Atelier", brand: "Mây Boutique", category: "Áo khoác",
    collection: "Atelier FW25", season: "FW", launch: "2025-08-15", color: "Charcoal / Oat",
    sizes: "S-L", price: 1_390_000, cost: 585_000, base: 76, returns: 0.128, lead: 35,
    factors: [1.30, 1.40, 1.50, 1.35, 1.20, 0.90, 0.70, 0.55, 0.50, 0.45, 0.55, 0.80],
  },
  {
    sku: "MAY-KNT-415", name: "Cardigan dệt Mộc", brand: "Mây Boutique", category: "Áo len",
    collection: "Mộc Đông", season: "FW", launch: "2025-07-21", color: "Cocoa / Cream",
    sizes: "Free size", price: 820_000, cost: 326_000, base: 88, returns: 0.030, lead: 32,
    factors: [1.20, 1.35, 1.55, 1.50, 1.25, 0.80, 0.55, 0.40, 0.35, 0.35, 0.45, 0.90],
  },
  {
    sku: "MAY-SKT-522", name: "Chân váy midi xếp Lyra", brand: "Mây Boutique", category: "Chân váy",
    collection: "Lyra Core", season: "CORE", launch: "2025-01-12", color: "Navy / Sand",
    sizes: "S-XL", price: 690_000, cost: 246_000, base: 104, returns: 0.092, lead: 21,
    factors: [0.90, 1.00, 1.10, 1.00, 1.15, 1.10, 1.05, 1.00, 0.95, 0.90, 0.85, 0.95],
  },
  {
    sku: "MAY-DNM-630", name: "Jeans ống rộng Form 01", brand: "Mây Boutique", category: "Quần",
    collection: "Denim Form", season: "CORE", launch: "2025-03-08", color: "Indigo / Washed blue",
    sizes: "26-32", price: 790_000, cost: 318_000, base: 126, returns: 0.142, lead: 30,
    factors: [0.80, 0.84, 0.88, 0.91, 0.95, 0.98, 1.02, 1.06, 1.10, 1.14, 1.18, 1.22],
  },
  {
    sku: "MAY-AOD-710", name: "Áo dài cách tân Tân Nguyệt", brand: "Mây Boutique", category: "Áo dài",
    collection: "Tết Tân Nguyệt", season: "TET", launch: "2025-10-20", color: "Ruby / Jade",
    sizes: "S-XL", price: 1_590_000, cost: 648_000, base: 72, returns: 0.061, lead: 42,
    factors: [0.30, 0.40, 0.70, 1.30, 2.20, 1.80, 0.50, 0.25, 0.20, 0.20, 0.25, 0.30],
  },
  {
    sku: "MAY-TEE-820", name: "Áo thun Supima Essential", brand: "Mây Boutique", category: "Áo thun",
    collection: "Everyday Essential", season: "CORE", launch: "2024-06-02", color: "White / Ink / Taupe",
    sizes: "XS-XXL", price: 390_000, cost: 255_000, base: 182, returns: 0.056, lead: 18,
    factors: [0.80, 0.75, 0.70, 0.70, 0.75, 0.90, 1.15, 1.30, 1.40, 1.35, 1.20, 1.00],
  },
];

const headers = [
  "month", "sku", "product_name", "brand", "category", "collection", "season", "launch_date",
  "color_family", "size_range", "channel", "store_region", "units_sold", "units_returned",
  "beginning_inventory", "units_received", "ending_inventory", "ending_inventory_cost",
  "gross_revenue", "discount_amount", "refund_amount", "cogs", "platform_fee", "payment_fee",
  "ad_cost", "affiliate_cost", "shipping_subsidy", "packaging_cost", "variable_costs",
  "lead_time_days", "promotion_flag", "image_url",
];

const rows = [];
for (const [productIndex, product] of products.entries()) {
  let beginningInventory = Math.round(product.base * 2.1);
  for (const [periodIndex, period] of periods.entries()) {
    const trend = 1 + periodIndex * (product.sku === "MAY-DNM-630" ? 0.018 : 0.006);
    const unitsSold = Math.max(8, Math.round(product.base * product.factors[periodIndex] * trend));
    const unitsReturned = Math.round(unitsSold * product.returns * (1 + ((periodIndex + productIndex) % 3 - 1) * 0.08));
    const targetEnding = Math.round(unitsSold * (product.season === "CORE" ? 1.25 : 1.55));
    const unitsReceived = Math.max(0, targetEnding + unitsSold - unitsReturned - beginningInventory);
    const endingInventory = Math.max(0, beginningInventory + unitsReceived - unitsSold + unitsReturned);
    const promotion = periodIndex === 2 || periodIndex === 5 || periodIndex === 9 ||
      (["FW", "TET"].includes(product.season) && periodIndex >= 6 && periodIndex <= 8);
    const discountRate = promotion ? 0.12 : product.category === "Áo thun" ? 0.07 : 0.035;
    const grossRevenue = unitsSold * product.price;
    const discount = Math.round(grossRevenue * discountRate);
    const refund = Math.round(unitsReturned * product.price * (1 - discountRate));
    const netSales = grossRevenue - discount - refund;
    const cogs = (unitsSold - unitsReturned) * product.cost;
    const platformFee = Math.round(netSales * 0.065);
    const paymentFee = Math.round(netSales * 0.015);
    const adRate = product.sku === "MAY-TEE-820"
      ? (periodIndex >= 9 ? 0.20 : 0.12)
      : product.sku === "MAY-AOD-710" && [3, 4, 5].includes(periodIndex)
        ? 0.11
        : 0.075;
    const adCost = Math.round(netSales * adRate);
    const affiliate = Math.round(netSales * (promotion ? 0.035 : 0.022));
    const shipping = unitsSold * 8_000;
    const packaging = unitsSold * (product.price > 1_000_000 ? 7_000 : 4_500);
    const qualityCost = unitsReturned * 12_000;
    rows.push([
      period, product.sku, product.name, product.brand, product.category, product.collection, product.season,
      product.launch, product.color, product.sizes, "Omnichannel", "TP. Hồ Chí Minh", unitsSold,
      unitsReturned, beginningInventory, unitsReceived, endingInventory, endingInventory * product.cost,
      grossRevenue, discount, refund, cogs, platformFee, paymentFee, adCost, affiliate, shipping,
      packaging, qualityCost, product.lead, promotion ? "TRUE" : "FALSE", "",
    ]);
    beginningInventory = endingInventory;
  }
}

const escape = (value) => {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\n") + "\n";
await mkdir(path.join(root, "public"), { recursive: true });
await writeFile(path.join(root, "public", "may-boutique-fashion-data.csv"), csv, "utf8");
await writeFile(path.join(root, "public", "promolens-demo-data.csv"), csv, "utf8");
console.log(`Generated ${rows.length} fashion retail rows across ${periods.length} periods.`);
