"use client";

import { useMemo } from "react";
import { calculateBusinessKPIs, toFiniteNumber } from "@/utils/financeLogic";

type FinanceRow = Record<string, string | number | null | undefined>;

export type DecisionBriefKpis = {
  netSales: number;
  contributionProfit: number;
  contributionMargin: number;
  returnRate: number;
};

type InventorySignal = {
  productName: string;
  stockDays: number;
  endingInventory: number;
};

type DecisionBriefProps = {
  /** Pass raw parsed CSV rows to calculate the four KPIs with financeLogic. */
  rows?: FinanceRow[];
  /** Use this when the parent page has already called calculateBusinessKPIs. */
  kpis?: DecisionBriefKpis;
  shopName?: string;
  reportingPeriod?: string;
  generatedAt?: string;
  className?: string;
};

const LOW_MARGIN = 0.15;
const HIGH_RETURN_RATE = 0.05;
const HIGH_STOCK_DAYS = 45;

function getRowNumber(row: FinanceRow, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") return toFiniteNumber(value);
  }
  return 0;
}

function getInventorySignal(rows: FinanceRow[]): InventorySignal | null {
  let riskiest: InventorySignal | null = null;

  for (const row of rows) {
    const unitsSold = getRowNumber(row, ["units_sold", "unitsSold"]);
    const endingInventory = getRowNumber(row, ["ending_inventory", "endingInventory"]);
    if (unitsSold <= 0 || endingInventory < 0) continue;

    const stockDays = endingInventory / Math.max(unitsSold / 30, 0.1);
    if (!riskiest || stockDays > riskiest.stockDays) {
      riskiest = {
        productName: String(row.product_name ?? row.productName ?? row.sku ?? "Sản phẩm chưa đặt tên"),
        stockDays,
        endingInventory,
      };
    }
  }

  return riskiest;
}

function getExecutiveSummary(kpis: DecisionBriefKpis) {
  if (kpis.contributionProfit <= 0) {
    return "Doanh thu đang tạo ra nhưng lợi nhuận đóng góp chưa dương; ưu tiên dừng thất thoát chi phí trước khi tăng ngân sách bán hàng.";
  }
  if (kpis.contributionMargin < LOW_MARGIN) {
    return "Kinh doanh vẫn có lãi nhưng biên đóng góp đang mỏng; 30 ngày tới cần ưu tiên tối ưu chi phí và kiểm soát ưu đãi.";
  }
  return "Tình hình kinh doanh đang tạo lợi nhuận đóng góp tích cực; trọng tâm 30 ngày tới là tăng trưởng có kiểm soát và giải phóng vốn tồn kho.";
}

function InsightCard({
  label,
  title,
  description,
  tone,
}: {
  label: string;
  title: string;
  description: string;
  tone: "opportunity" | "risk" | "inventory";
}) {
  const toneClasses = {
    opportunity: "border-emerald-300/18 bg-emerald-300/[0.055]",
    risk: "border-rose-300/18 bg-rose-300/[0.055]",
    inventory: "border-amber-300/18 bg-amber-300/[0.055]",
  }[tone];

  const dotClasses = {
    opportunity: "bg-emerald-300 shadow-[0_0_14px_rgba(110,231,183,0.75)]",
    risk: "bg-rose-300 shadow-[0_0_14px_rgba(253,164,175,0.7)]",
    inventory: "bg-amber-300 shadow-[0_0_14px_rgba(252,211,77,0.65)]",
  }[tone];

  return (
    <article
      className={`decision-brief-print-card decision-brief-print-insight-${tone} rounded-[18px] border p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] ${toneClasses}`}
    >
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${dotClasses}`} aria-hidden="true" />
        <p className="decision-brief-print-muted text-[10px] font-semibold uppercase tracking-[0.16em] text-white/42">
          {label}
        </p>
      </div>
      <h3 className="mt-3 text-sm font-semibold tracking-[-0.02em] text-[#EDEDEF]">{title}</h3>
      <p className="decision-brief-print-muted mt-2 text-xs leading-5 text-white/48">{description}</p>
    </article>
  );
}

function KpiCard({ label, value, formula }: { label: string; value: string; formula: string }) {
  return (
    <article className="decision-brief-print-card rounded-[16px] border border-white/[0.06] bg-white/[0.028] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
      <p className="decision-brief-print-muted text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
        {label}
      </p>
      <p className="mt-3 text-2xl font-semibold tracking-[-0.055em] text-[#EDEDEF] tabular-nums">{value}</p>
      <p className="decision-brief-print-muted mt-2 font-mono text-[9px] leading-4 text-white/28">{formula}</p>
    </article>
  );
}

/**
 * Printable one-page management report.
 * It can calculate metrics from `rows` directly or receive previously calculated `kpis`.
 */
export default function DecisionBrief({
  rows = [],
  kpis,
  shopName = "PromoLens · Decision Brief",
  reportingPeriod = "Kỳ hiện tại",
  generatedAt = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date()),
  className = "",
}: DecisionBriefProps) {
  const computedKpis = useMemo(() => calculateBusinessKPIs(rows), [rows]);
  const effectiveKpis = kpis ?? computedKpis;
  const inventorySignal = useMemo(() => getInventorySignal(rows), [rows]);

  const moneyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        notation: "compact",
        compactDisplay: "short",
        maximumFractionDigits: 1,
      }),
    [],
  );
  const percentFormatter = useMemo(
    () =>
      new Intl.NumberFormat("vi-VN", {
        style: "percent",
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
    [],
  );

  const insights = [
    {
      label: "Cơ hội",
      tone: "opportunity" as const,
      title:
        effectiveKpis.contributionMargin >= LOW_MARGIN
          ? `Biên đóng góp ${percentFormatter.format(effectiveKpis.contributionMargin)} tạo dư địa tăng trưởng.`
          : "Có cơ hội tăng biên đóng góp bằng cách ưu tiên sản phẩm có chi phí biến đổi thấp.",
      description:
        effectiveKpis.contributionMargin >= LOW_MARGIN
          ? "Nên thử tăng đầu tư từng bước vào nhóm sản phẩm đang có biên tốt, thay vì giảm giá đồng loạt."
          : "Tách nhóm sản phẩm có lợi nhuận tốt để tập trung trưng bày, bán kèm và phân bổ ngân sách quảng cáo.",
    },
    {
      label: "Rủi ro",
      tone: "risk" as const,
      title:
        effectiveKpis.returnRate >= HIGH_RETURN_RATE
          ? `Tỷ lệ hoàn ${percentFormatter.format(effectiveKpis.returnRate)} đang vượt ngưỡng theo dõi.`
          : effectiveKpis.contributionMargin < LOW_MARGIN
            ? `Biên đóng góp ${percentFormatter.format(effectiveKpis.contributionMargin)} dưới ngưỡng an toàn 15%.`
            : "Rủi ro lớn nhất là chi phí biến đổi tăng nhanh khi mở rộng doanh số.",
      description:
        effectiveKpis.returnRate >= HIGH_RETURN_RATE
          ? "Rà soát chất lượng đóng gói, mô tả sản phẩm và lý do hoàn trước khi tăng ngân sách quảng cáo."
          : "Theo dõi từng kênh bán; không mở rộng khuyến mãi nếu lợi nhuận đóng góp trên mỗi đơn giảm.",
    },
    {
      label: "Tồn kho",
      tone: "inventory" as const,
      title: inventorySignal
        ? `${inventorySignal.productName} đang có mức phủ tồn khoảng ${Math.round(inventorySignal.stockDays)} ngày.`
        : "Cần bổ sung dữ liệu tồn kho để xác định vốn đang bị giữ ở sản phẩm nào.",
      description: inventorySignal
        ? inventorySignal.stockDays > HIGH_STOCK_DAYS
          ? "Ưu tiên giải phóng tồn bằng combo hoặc ưu đãi có điều kiện; tránh giảm giá sâu cho toàn bộ danh mục."
          : "Mức phủ tồn hiện vẫn kiểm soát được; duy trì theo dõi theo từng SKU thay vì chỉ nhìn tổng tồn kho."
        : "Tệp CSV nên có các cột ending_inventory, units_sold và product_name để PromoLens đưa ra hành động chính xác hơn.",
    },
  ];

  const plan = [
    {
      task: "Rà soát chi phí biến đổi và các đơn hoàn có giá trị cao.",
      owner: "Chủ shop / Tài chính",
      deadline: "Ngày 07",
    },
    {
      task: "Chạy thử một kịch bản khuyến mãi nhỏ trên nhóm sản phẩm có biên tốt.",
      owner: "Marketing",
      deadline: "Ngày 14",
    },
    {
      task: "Thiết lập combo hoặc ưu đãi có điều kiện cho SKU tồn lâu.",
      owner: "Vận hành / Kho",
      deadline: "Ngày 21",
    },
    {
      task: "Đối chiếu KPI thực tế với giả định What-if và chốt hành động kỳ tiếp theo.",
      owner: "Chủ shop",
      deadline: "Ngày 30",
    },
  ];

  return (
    <section
      className={`decision-brief-print relative isolate overflow-hidden rounded-[30px] border border-white/[0.06] bg-[#050506] p-5 text-[#EDEDEF] shadow-[inset_0_1px_0_rgba(255,255,255,0.055),0_28px_90px_rgba(0,0,0,0.55)] sm:p-7 lg:p-8 ${className}`}
      aria-labelledby="decision-brief-title"
    >
      <div
        className="no-print pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(circle at 92% -12%, rgba(94,106,210,0.28), transparent 38%), radial-gradient(circle at -8% 110%, rgba(46,208,191,0.08), transparent 29%), linear-gradient(145deg, #09090C 0%, #050506 50%, #08080C 100%)",
        }}
        aria-hidden="true"
      />
      <div
        className="no-print pointer-events-none absolute inset-0 -z-10 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.032) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage: "linear-gradient(to bottom, black, transparent 82%)",
        }}
        aria-hidden="true"
      />

      <header className="relative flex flex-col justify-between gap-5 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-start">
        <div>
          <p className="decision-brief-print-muted text-[10px] font-semibold uppercase tracking-[0.19em] text-white/42">
            PromoLens · báo cáo chiến lược
          </p>
          <h1 id="decision-brief-title" className="mt-3 text-2xl font-semibold tracking-[-0.05em] text-[#EDEDEF] sm:text-3xl">
            {shopName}
          </h1>
          <p className="decision-brief-print-muted mt-2 text-xs text-white/42">
            {reportingPeriod} · Cập nhật {generatedAt} · {rows.length > 0 ? `${rows.length} dòng dữ liệu CSV` : "Dữ liệu tổng hợp"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex shrink-0 items-center justify-center rounded-xl border border-[#8791F2]/24 bg-[#5E6AD2]/15 px-4 py-2.5 text-xs font-semibold text-[#D4D7FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.10),0_0_28px_rgba(94,106,210,0.16)] transition-[transform,background,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#AAB0FF]/45 hover:bg-[#5E6AD2]/24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8791F2] focus-visible:ring-offset-4 focus-visible:ring-offset-[#050506]"
        >
          Print / Save as PDF
        </button>
      </header>

      <div className="relative mt-7">
        <p className="decision-brief-print-muted text-[10px] font-semibold uppercase tracking-[0.16em] text-white/38">
          Executive summary
        </p>
        <p className="mt-3 max-w-4xl text-lg font-medium leading-7 tracking-[-0.025em] text-[#EDEDEF] sm:text-xl">
          {getExecutiveSummary(effectiveKpis)}
        </p>
      </div>

      <section className="relative mt-7" aria-labelledby="decision-kpis-heading">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id="decision-kpis-heading" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/38">
            4 KPI chủ đạo
          </h2>
          <span className="decision-brief-print-muted text-[10px] text-white/28">Từ financeLogic</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard label="Doanh thu thuần" value={moneyFormatter.format(effectiveKpis.netSales)} formula="Gross − Discount − Returns" />
          <KpiCard label="Lợi nhuận đóng góp" value={moneyFormatter.format(effectiveKpis.contributionProfit)} formula="Net sales − Variable costs" />
          <KpiCard label="Biên đóng góp" value={percentFormatter.format(effectiveKpis.contributionMargin)} formula="Contribution profit ÷ Net sales" />
          <KpiCard label="Tỷ lệ hoàn" value={percentFormatter.format(effectiveKpis.returnRate)} formula="Units returned ÷ Units sold" />
        </div>
      </section>

      <section className="relative mt-7" aria-labelledby="decision-findings-heading">
        <h2 id="decision-findings-heading" className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/38">
          3 phát hiện cần hành động
        </h2>
        <div className="grid gap-3 lg:grid-cols-3">
          {insights.map((insight) => (
            <InsightCard key={insight.label} {...insight} />
          ))}
        </div>
      </section>

      <section className="relative mt-7" aria-labelledby="decision-plan-heading">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <h2 id="decision-plan-heading" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/38">
              Kế hoạch 30 ngày
            </h2>
            <p className="decision-brief-print-muted mt-1 text-xs text-white/34">Kế hoạch được thiết kế để kiểm chứng và cải thiện các tín hiệu ở trên.</p>
          </div>
          <span className="decision-brief-print-muted hidden text-[10px] text-white/28 sm:inline">Ngày tính từ thời điểm phát hành báo cáo</span>
        </div>

        <div className="decision-brief-print-card overflow-hidden rounded-[18px] border border-white/[0.06] bg-white/[0.025] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <table className="w-full border-collapse text-left">
            <thead className="bg-white/[0.035] text-[10px] uppercase tracking-[0.14em] text-white/38">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Công việc</th>
                <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">Người phụ trách</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.055]">
              {plan.map((item) => (
                <tr key={item.deadline}>
                  <td className="px-4 py-3 text-xs leading-5 text-white/68">
                    {item.task}
                    <span className="decision-brief-print-muted mt-1 block text-[10px] text-white/30 sm:hidden">{item.owner}</span>
                  </td>
                  <td className="decision-brief-print-muted hidden px-4 py-3 text-xs text-white/42 sm:table-cell">{item.owner}</td>
                  <td className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-[#BBC0FF]">{item.deadline}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="decision-brief-print-muted relative mt-5 border-t border-white/[0.06] pt-4 text-[10px] leading-4 text-white/28">
        Báo cáo được tạo từ dữ liệu CSV người dùng tải lên. Nhận xét là khuyến nghị rule-based để hỗ trợ quyết định, không phải cam kết kết quả kinh doanh.
      </footer>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 11mm; }
          html, body { background: #ffffff !important; }
          body * { visibility: hidden !important; }
          .decision-brief-print,
          .decision-brief-print * { visibility: visible !important; }
          .decision-brief-print {
            position: absolute !important;
            inset: 0 !important;
            width: 100% !important;
            overflow: visible !important;
            border: 0 !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            box-shadow: none !important;
            color: #111827 !important;
            padding: 0 !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .decision-brief-print * {
            color: #111827 !important;
            text-shadow: none !important;
            box-shadow: none !important;
          }
          .decision-brief-print .decision-brief-print-muted { color: #4b5563 !important; }
          .decision-brief-print .decision-brief-print-card {
            background: #ffffff !important;
            border-color: #d1d5db !important;
          }
          .decision-brief-print .decision-brief-print-insight-opportunity {
            border-left: 3px solid #059669 !important;
            background: #ecfdf5 !important;
          }
          .decision-brief-print .decision-brief-print-insight-risk {
            border-left: 3px solid #e11d48 !important;
            background: #fff1f2 !important;
          }
          .decision-brief-print .decision-brief-print-insight-inventory {
            border-left: 3px solid #d97706 !important;
            background: #fffbeb !important;
          }
          .decision-brief-print .no-print {
            display: none !important;
            visibility: hidden !important;
          }
          .decision-brief-print table { page-break-inside: avoid; }
        }
      `}</style>
    </section>
  );
}

