"use client";

import {
  motion,
  MotionConfig,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState } from "react";

const ACCENT = "#5E6AD2";
const EXPO_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const MIN_DISCOUNT = 0;
const MAX_DISCOUNT = 30;
const DEFAULT_DISCOUNT = 8;
const MIN_AD_SPEND = 0;
const MAX_AD_SPEND = 20_000_000;
const DEFAULT_AD_SPEND = 6_000_000;

const CACAO_PRODUCT = Object.freeze({
  sku: "CACAO-250",
  name: "Bột cacao nguyên chất 250g",
  baseUnits: 520,
  listPrice: 150_000,
  cogsPerUnit: 63_000,
  variableCostPerUnit: 4_000,
  platformFeeRate: 0.08,
  affiliateRate: 0.025,
  returnRate: 0.028,
});

export type WhatIfResult = {
  estimatedUnits: number;
  grossSales: number;
  discountAmount: number;
  returnAmount: number;
  netSales: number;
  cogs: number;
  platformFee: number;
  affiliateCost: number;
  variableCosts: number;
  adSpend: number;
  contributionProfit: number;
  contributionMargin: number;
};

/**
 * Transparent rule-based scenario model — not an AI demand forecast.
 * Discount uplift is capped; advertising uses a diminishing-return curve.
 */
export function calculateCacaoScenario(
  discountPercent: number,
  adSpend: number,
): WhatIfResult {
  const safeDiscount = Math.min(MAX_DISCOUNT, Math.max(MIN_DISCOUNT, discountPercent));
  const safeAdSpend = Math.min(MAX_AD_SPEND, Math.max(MIN_AD_SPEND, adSpend));
  const discountRate = safeDiscount / 100;

  // Assumption: every 1% discount increases demand by 1.6%, capped at +42%.
  const discountUplift = 1 + Math.min(discountRate * 1.6, 0.42);
  // Assumption: ads increase demand with diminishing marginal returns.
  const adUplift = 1 + Math.log1p(safeAdSpend / 2_000_000) * 0.18;
  const estimatedUnits = Math.round(CACAO_PRODUCT.baseUnits * discountUplift * adUplift);

  const grossSales = estimatedUnits * CACAO_PRODUCT.listPrice;
  const discountAmount = grossSales * discountRate;
  const salesAfterDiscount = grossSales - discountAmount;
  const returnAmount = salesAfterDiscount * CACAO_PRODUCT.returnRate;
  const netSales = salesAfterDiscount - returnAmount;
  const cogs = estimatedUnits * CACAO_PRODUCT.cogsPerUnit;
  const platformFee = netSales * CACAO_PRODUCT.platformFeeRate;
  const affiliateCost = netSales * CACAO_PRODUCT.affiliateRate;
  const variableCosts = estimatedUnits * CACAO_PRODUCT.variableCostPerUnit;
  const contributionProfit =
    netSales -
    cogs -
    platformFee -
    affiliateCost -
    variableCosts -
    safeAdSpend;

  return {
    estimatedUnits,
    grossSales,
    discountAmount,
    returnAmount,
    netSales,
    cogs,
    platformFee,
    affiliateCost,
    variableCosts,
    adSpend: safeAdSpend,
    contributionProfit,
    contributionMargin: netSales !== 0 ? contributionProfit / netSales : 0,
  };
}

type SliderControlProps = {
  id: string;
  label: string;
  valueLabel: string;
  helper: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
};

function SliderControl({
  id,
  label,
  valueLabel,
  helper,
  min,
  max,
  step,
  value,
  onChange,
}: SliderControlProps) {
  const progress = ((value - min) / Math.max(max - min, 1)) * 100;

  return (
    <div className="rounded-[20px] border border-white/[0.06] bg-white/[0.025] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.045)]">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <label htmlFor={id} className="text-sm font-medium tracking-[-0.02em] text-white/78">
            {label}
          </label>
          <p className="mt-1 text-[11px] leading-4 text-white/34">{helper}</p>
        </div>
        <output
          htmlFor={id}
          className="shrink-0 rounded-lg border border-[#8791F2]/20 bg-[#5E6AD2]/10 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-[#B7BCFF]"
        >
          {valueLabel}
        </output>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
        className={[
          "h-2 w-full cursor-pointer appearance-none rounded-full outline-none",
          "focus-visible:ring-2 focus-visible:ring-[#7B85EA]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0A0A0D]",
          "[&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5",
          "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
          "[&::-webkit-slider-thumb]:border-[4px] [&::-webkit-slider-thumb]:border-[#111118]",
          "[&::-webkit-slider-thumb]:bg-[#8B93EF]",
          "[&::-webkit-slider-thumb]:shadow-[0_0_0_1px_rgba(255,255,255,0.2),0_0_24px_rgba(94,106,210,0.72)]",
          "[&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full",
          "[&::-moz-range-thumb]:border-[4px] [&::-moz-range-thumb]:border-[#111118]",
          "[&::-moz-range-thumb]:bg-[#8B93EF]",
          "[&::-moz-range-thumb]:shadow-[0_0_0_1px_rgba(255,255,255,0.2),0_0_24px_rgba(94,106,210,0.72)]",
        ].join(" ")}
        style={{
          background: `linear-gradient(to right, ${ACCENT} 0%, ${ACCENT} ${progress}%, rgba(255,255,255,0.09) ${progress}%, rgba(255,255,255,0.09) 100%)`,
        }}
        aria-valuetext={valueLabel}
      />

      <div className="mt-2.5 flex justify-between text-[10px] tabular-nums text-white/25">
        <span>{min === 0 ? "0" : min}</span>
        <span>{max >= 1_000_000 ? `${max / 1_000_000} triệu` : max}</span>
      </div>
    </div>
  );
}

function AnimatedCurrency({
  value,
  formatter,
}: {
  value: number;
  formatter: Intl.NumberFormat;
}) {
  const elementRef = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(value);
  const springValue = useSpring(motionValue, {
    stiffness: 170,
    damping: 26,
    mass: 0.72,
  });

  useEffect(() => {
    motionValue.set(value);
  }, [motionValue, value]);

  useMotionValueEvent(springValue, "change", (latest) => {
    if (elementRef.current) elementRef.current.textContent = formatter.format(latest);
  });

  return (
    <span ref={elementRef} className="tabular-nums">
      {formatter.format(value)}
    </span>
  );
}

type ProfitChartProps = {
  discount: number;
  adSpend: number;
  moneyFormatter: Intl.NumberFormat;
};

function ProfitChart({ discount, adSpend, moneyFormatter }: ProfitChartProps) {
  const reduceMotion = useReducedMotion();
  const gradientId = `profit-area-${useId().replace(/:/g, "")}`;
  const width = 640;
  const height = 230;
  const paddingX = 26;
  const paddingY = 24;

  const chart = useMemo(() => {
    const points = Array.from({ length: MAX_DISCOUNT + 1 }, (_, index) => ({
      discount: index,
      profit: calculateCacaoScenario(index, adSpend).contributionProfit,
    }));
    const profits = points.map((point) => point.profit);
    const minimum = Math.min(...profits);
    const maximum = Math.max(...profits);
    const range = Math.max(maximum - minimum, 1);
    const x = (value: number) =>
      paddingX + (value / MAX_DISCOUNT) * (width - paddingX * 2);
    const y = (value: number) =>
      paddingY + ((maximum - value) / range) * (height - paddingY * 2);
    const linePath = points
      .map((point, index) => `${index === 0 ? "M" : "L"}${x(point.discount)},${y(point.profit)}`)
      .join(" ");
    const areaPath = `${linePath} L${x(MAX_DISCOUNT)},${height - paddingY} L${x(0)},${height - paddingY} Z`;
    const active = calculateCacaoScenario(discount, adSpend).contributionProfit;

    return {
      linePath,
      areaPath,
      activeX: x(discount),
      activeY: y(active),
      minimum,
      maximum,
    };
  }, [adSpend, discount]);

  return (
    <div className="relative mt-5 overflow-hidden rounded-[20px] border border-white/[0.055] bg-black/25 p-3 sm:p-4">
      <div className="mb-2 flex items-center justify-between gap-4 px-1">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/34">
            Đường cong lợi nhuận
          </p>
          <p className="mt-1 text-[11px] text-white/27">Theo mức giảm giá · ngân sách ads hiện tại</p>
        </div>
        <div className="text-right text-[10px] leading-4 text-white/28">
          <p>Đỉnh {moneyFormatter.format(chart.maximum)}</p>
          <p>Đáy {moneyFormatter.format(chart.minimum)}</p>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Biểu đồ lợi nhuận đóng góp dự kiến theo mức giảm giá từ 0 đến 30 phần trăm"
        className="h-auto w-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={ACCENT} stopOpacity="0.34" />
            <stop offset="100%" stopColor={ACCENT} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={ratio}
            x1={paddingX}
            x2={width - paddingX}
            y1={paddingY + (height - paddingY * 2) * ratio}
            y2={paddingY + (height - paddingY * 2) * ratio}
            stroke="rgba(255,255,255,0.055)"
            strokeWidth="1"
          />
        ))}

        <motion.path
          initial={false}
          animate={{ d: chart.areaPath }}
          transition={{ duration: reduceMotion ? 0 : 0.26, ease: EXPO_OUT }}
          fill={`url(#${gradientId})`}
        />
        <motion.path
          initial={false}
          animate={{ d: chart.linePath }}
          transition={{ duration: reduceMotion ? 0 : 0.26, ease: EXPO_OUT }}
          fill="none"
          stroke="#8992F0"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 0 9px rgba(94,106,210,0.62))" }}
        />
        <motion.line
          animate={{ x1: chart.activeX, x2: chart.activeX }}
          y1={paddingY}
          y2={height - paddingY}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
          strokeDasharray="4 5"
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: EXPO_OUT }}
        />
        <motion.circle
          animate={{ cx: chart.activeX, cy: chart.activeY }}
          r="7"
          fill="#AEB4FF"
          stroke="#13131A"
          strokeWidth="4"
          style={{ filter: "drop-shadow(0 0 11px rgba(94,106,210,0.95))" }}
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: EXPO_OUT }}
        />

        <text x={paddingX} y={height - 4} fill="rgba(255,255,255,0.28)" fontSize="11">
          0% giảm giá
        </text>
        <text
          x={width - paddingX}
          y={height - 4}
          textAnchor="end"
          fill="rgba(255,255,255,0.28)"
          fontSize="11"
        >
          30% giảm giá
        </text>
      </svg>
    </div>
  );
}

function getRecommendation(result: WhatIfResult, baselineProfit: number, discount: number) {
  const delta = result.contributionProfit - baselineProfit;
  const deltaRate = baselineProfit !== 0 ? delta / Math.abs(baselineProfit) : 0;

  if (result.contributionMargin < 0.12) {
    return {
      tone: "risk" as const,
      label: "Cần thận trọng",
      copy: "Biên đóng góp đang xuống thấp. Hãy giảm mức ưu đãi hoặc ngân sách quảng cáo trước khi chạy thử.",
    };
  }
  if (discount >= 18 && deltaRate < 0) {
    return {
      tone: "risk" as const,
      label: "Giảm giá quá sâu",
      copy: "Lượng bán tăng nhưng chưa bù được phần doanh thu bị mất. Nên thử mức giảm giá thấp hơn.",
    };
  }
  if (deltaRate > 0.05) {
    return {
      tone: "positive" as const,
      label: "Có thể thử nghiệm",
      copy: "Kịch bản cải thiện lợi nhuận trên 5% so với cấu hình cơ sở. Nên chạy pilot nhỏ và theo dõi thực tế.",
    };
  }
  return {
    tone: "neutral" as const,
    label: "Gần mức cơ sở",
    copy: "Hiệu quả chưa tạo chênh lệch rõ rệt. Chỉ nên triển khai nếu còn mục tiêu tăng nhận diện hoặc giải phóng tồn kho.",
  };
}

export default function WhatIfSimulator({ className = "" }: { className?: string }) {
  const [discount, setDiscount] = useState(DEFAULT_DISCOUNT);
  const [adSpend, setAdSpend] = useState(DEFAULT_AD_SPEND);
  const moneyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        notation: "compact",
        compactDisplay: "long",
        maximumFractionDigits: 1,
      }),
    [],
  );
  const exactMoneyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
      }),
    [],
  );
  const percentFormatter = useMemo(
    () =>
      new Intl.NumberFormat("vi-VN", {
        style: "percent",
        maximumFractionDigits: 1,
        minimumFractionDigits: 1,
      }),
    [],
  );

  const baseline = useMemo(
    () => calculateCacaoScenario(DEFAULT_DISCOUNT, DEFAULT_AD_SPEND),
    [],
  );
  const result = useMemo(() => calculateCacaoScenario(discount, adSpend), [adSpend, discount]);
  const profitDelta = result.contributionProfit - baseline.contributionProfit;
  const profitDeltaRate =
    baseline.contributionProfit !== 0
      ? profitDelta / Math.abs(baseline.contributionProfit)
      : 0;
  const recommendation = getRecommendation(
    result,
    baseline.contributionProfit,
    discount,
  );

  const reset = () => {
    setDiscount(DEFAULT_DISCOUNT);
    setAdSpend(DEFAULT_AD_SPEND);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        className={[
          "relative isolate overflow-hidden rounded-[32px] border border-white/[0.06] bg-[#050506]",
          "px-4 py-5 text-white sm:px-6 sm:py-7 lg:px-8 lg:py-8",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(0,0,0,0.65),0_40px_120px_rgba(0,0,0,0.72)]",
          className,
        ].join(" ")}
        aria-labelledby="what-if-title"
      >
        <div
          className="pointer-events-none absolute inset-0 -z-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 82% -12%, rgba(94,106,210,0.25), transparent 37%), radial-gradient(circle at -8% 100%, rgba(46,208,191,0.07), transparent 30%), linear-gradient(135deg, #08080B 0%, #050506 52%, #09090D 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.13]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px), radial-gradient(rgba(255,255,255,0.14) 0.5px, transparent 0.7px)",
            backgroundSize: "72px 72px, 72px 72px, 5px 5px",
            maskImage: "linear-gradient(to bottom, black, transparent 90%)",
          }}
          aria-hidden="true"
        />

        <header className="mb-7 flex flex-col justify-between gap-5 lg:mb-8 lg:flex-row lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.035] px-3 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#8791F2] shadow-[0_0_12px_rgba(94,106,210,0.95)]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.17em] text-white/52">
                Rule-based simulator
              </span>
            </div>
            <h2
              id="what-if-title"
              className="text-[clamp(1.75rem,4vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.055em]"
            >
              Nếu thay đổi, lợi nhuận sẽ ra sao?
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/42">
              Thử mức giảm giá và ngân sách quảng cáo trước khi triển khai cho sản phẩm Bột cacao.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start rounded-[16px] border border-white/[0.06] bg-black/20 px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] lg:self-auto">
            <div className="grid h-8 w-8 place-items-center rounded-[10px] bg-[#5E6AD2]/14 text-sm text-[#AEB4FF]">
              C
            </div>
            <div>
              <p className="text-xs font-semibold text-white/76">{CACAO_PRODUCT.name}</p>
              <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-white/28">
                {CACAO_PRODUCT.sku} · dữ liệu mẫu
              </p>
            </div>
          </div>
        </header>

        <div className="grid gap-5 xl:grid-cols-[0.82fr_1.18fr]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: EXPO_OUT }}
            className="space-y-4"
          >
            <SliderControl
              id="discount-slider"
              label="Giảm giá"
              valueLabel={`${discount}%`}
              helper="Mức chiết khấu trực tiếp trên giá niêm yết"
              min={MIN_DISCOUNT}
              max={MAX_DISCOUNT}
              step={1}
              value={discount}
              onChange={setDiscount}
            />
            <SliderControl
              id="ad-spend-slider"
              label="Chi phí Quảng cáo"
              valueLabel={moneyFormatter.format(adSpend)}
              helper="Ngân sách quảng cáo biến đổi trong kỳ"
              min={MIN_AD_SPEND}
              max={MAX_AD_SPEND}
              step={500_000}
              value={adSpend}
              onChange={setAdSpend}
            />

            <div className="rounded-[20px] border border-white/[0.055] bg-white/[0.018] p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/32">
                    Giả định mô hình
                  </p>
                  <p className="mt-2 text-xs leading-5 text-white/42">
                    Giảm giá tạo tăng trưởng có giới hạn; quảng cáo tuân theo hiệu quả biên giảm dần.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={reset}
                  className="shrink-0 rounded-lg border border-white/[0.07] bg-white/[0.035] px-3 py-2 text-[11px] font-medium text-white/56 transition-[transform,background,border-color,color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/[0.07] hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B85EA]/70"
                >
                  Đặt lại
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] text-white/30">
                <span className="rounded-lg bg-black/20 px-2.5 py-2">Phí nền tảng 8%</span>
                <span className="rounded-lg bg-black/20 px-2.5 py-2">Tỷ lệ hoàn 2,8%</span>
                <span className="rounded-lg bg-black/20 px-2.5 py-2">Affiliate 2,5%</span>
                <span className="rounded-lg bg-black/20 px-2.5 py-2">COGS 63.000đ/SP</span>
              </div>
            </div>
          </motion.div>

          <motion.article
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.28, ease: EXPO_OUT }}
            className="relative overflow-hidden rounded-[24px] border border-white/[0.06] p-5 sm:p-6"
            style={{
              background:
                "radial-gradient(circle at 90% 0%, rgba(94,106,210,0.24), transparent 42%), linear-gradient(145deg, rgba(255,255,255,0.052), rgba(255,255,255,0.017) 52%, rgba(255,255,255,0.03))",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.065), 0 0 0 1px rgba(255,255,255,0.015), 0 22px 70px rgba(0,0,0,0.52)",
            }}
          >
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-white/36">
                  Lợi nhuận đóng góp dự kiến
                </p>
                <p
                  className={[
                    "mt-3 text-[clamp(2.25rem,5.2vw,4.25rem)] font-semibold leading-none tracking-[-0.06em]",
                    result.contributionProfit >= 0 ? "text-white" : "text-rose-300",
                  ].join(" ")}
                  aria-live="polite"
                >
                  <AnimatedCurrency
                    value={result.contributionProfit}
                    formatter={exactMoneyFormatter}
                  />
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={[
                      "rounded-full border px-2.5 py-1 text-[11px] font-semibold tabular-nums",
                      profitDelta >= 0
                        ? "border-emerald-300/15 bg-emerald-300/[0.07] text-emerald-200"
                        : "border-rose-300/15 bg-rose-300/[0.07] text-rose-200",
                    ].join(" ")}
                  >
                    {profitDelta >= 0 ? "↗ +" : "↘ "}
                    {percentFormatter.format(profitDeltaRate)} so với cơ sở
                  </span>
                  <span className="text-[11px] text-white/30">
                    Biên {percentFormatter.format(result.contributionMargin)}
                  </span>
                </div>
              </div>

              <div
                className={[
                  "rounded-xl border px-3 py-2 text-[11px] font-semibold",
                  recommendation.tone === "positive"
                    ? "border-emerald-300/15 bg-emerald-300/[0.06] text-emerald-200"
                    : recommendation.tone === "risk"
                      ? "border-rose-300/15 bg-rose-300/[0.06] text-rose-200"
                      : "border-[#8992F0]/16 bg-[#5E6AD2]/[0.08] text-[#BEC2FF]",
                ].join(" ")}
              >
                {recommendation.label}
              </div>
            </div>

            <ProfitChart
              discount={discount}
              adSpend={adSpend}
              moneyFormatter={moneyFormatter}
            />

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                ["Doanh thu thuần", moneyFormatter.format(result.netSales)],
                ["Sản lượng dự kiến", `${result.estimatedUnits.toLocaleString("vi-VN")} SP`],
                ["Tổng biến phí", moneyFormatter.format(result.cogs + result.platformFee + result.affiliateCost + result.variableCosts + result.adSpend)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="min-w-0 rounded-xl border border-white/[0.045] bg-black/20 px-3 py-3"
                >
                  <p className="truncate text-[9px] uppercase tracking-[0.1em] text-white/26">
                    {label}
                  </p>
                  <p className="mt-1.5 truncate text-xs font-semibold tabular-nums text-white/66">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <motion.div
              key={recommendation.label}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: EXPO_OUT }}
              className="mt-4 rounded-[16px] border border-[#8992F0]/10 bg-[#5E6AD2]/[0.055] p-4"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#AEB4FF]/65">
                PromoLens nhận xét
              </p>
              <p className="mt-2 text-xs leading-5 text-white/48">{recommendation.copy}</p>
            </motion.div>
          </motion.article>
        </div>

        <p className="mt-5 text-[10px] leading-4 text-white/25">
          Mô phỏng minh họa dựa trên dữ liệu tĩnh và giả định rule-based; không phải dự báo nhu cầu bằng AI.
        </p>
      </section>
    </MotionConfig>
  );
}

