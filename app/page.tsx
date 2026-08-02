import { readFile } from "node:fs/promises";
import path from "node:path";
import PromoLensApp from "@/components/PromoLensApp";
import { analyzeSalesCsv } from "@/utils/businessAnalytics";

export default async function Page() {
  const demoCsv = await readFile(
    path.join(process.cwd(), "public", "promolens-demo-data.csv"),
    "utf8",
  );
  const initialAnalysis = analyzeSalesCsv(demoCsv);

  return <PromoLensApp initialAnalysis={initialAnalysis} />;
}
