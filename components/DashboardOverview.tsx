"use client";

import { motion, MotionConfig, useReducedMotion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

export type ExecutiveKPIs = {
  netSales: number;
  contributionProfit: number;
  /** Decimal ratio: 0.253 = 25.3%. */
  contributionMargin: number;
  /** Decimal ratio: 0.041 = 4.1%. */
  returnRate: number;
};

export type KPIChanges = Partial<Record<keyof ExecutiveKPIs, number>>;

type DashboardOverviewProps = {
  kpis: ExecutiveKPIs;
  changes?: KPIChanges;
  periodLabel?: string;
  currency?: string;
  locale?: string;
  className?: string;
};

type MetricCardProps = {
  eyebrow: string;
  title: string;
  value: string;
  description: string;
  formula: string;
  accent: string;
  change?: number;
  featured?: boolean;
  children?: ReactNode;
};

const EXPO_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      delayChildren: 0.08,
      staggerChildren: 0.055,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.99 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: EXPO_OUT },
  },
};

function formatMoney(value: number, locale: string, currency: string) {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: "compact",
    compactDisplay: "long",
    maximumFractionDigits: 1,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatPercent(value: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(Number.isFinite(value) ? value : 0);
}

function TrendBadge({ change }: { change?: number }) {
  if (change === undefined || !Number.isFinite(change)) return null;

  const isPositive = change >= 0;
  const sign = isPositive ? "+" : "";

  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1",
        "text-[11px] font-semibold tabular-nums tracking-[-0.01em]",
        isPositive
          ? "border-emerald-300/15 bg-emerald-300/[0.07] text-emerald-200"
          : "border-rose-300/15 bg-rose-300/[0.07] text-rose-200",
      ].join(" ")}
      aria-label={`${isPositive ? "Tăng" : "Giảm"} ${Math.abs(change * 100).toFixed(1)} phần trăm`}
    >
      <span aria-hidden="true">{isPositive ? "↗" : "↘"}</span>
      {sign}
      {(change * 100).toFixed(1)}%
    </span>
  );
}

function MetricCard({
  eyebrow,
  title,
  value,
  description,
  formula,
  accent,
  change,
  featured = false,
  children,
}: MetricCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.article
      variants={cardVariants}
      whileHover={
        reduceMotion
          ? undefined
          : {
              y: -4,
              borderColor: "rgba(255,255,255,0.12)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.09), 0 0 0 1px rgba(94,106,210,0.10), 0 28px 80px rgba(0,0,0,0.62), 0 0 44px rgba(94,106,210,0.15)",
              transition: { duration: 0.24, ease: EXPO_OUT },
            }
      }
      className={[
        "group relative isolate flex h-full min-h-[172px] overflow-hidden rounded-[24px]",
        "border border-white/[0.06] p-5 text-white sm:p-6",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.018),0_18px_60px_rgba(0,0,0,0.48)]",
        featured ? "min-h-[360px] flex-col justify-between sm:p-8" : "flex-col",
      ].join(" ")}
      style={{
        background: `radial-gradient(circle at 86% 4%, ${accent} 0%, transparent 44%), linear-gradient(145deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.018) 48%, rgba(255,255,255,0.032) 100%)`,
        willChange: "transform, box-shadow",
      }}
    >
      <div
        className="pointer-events-none absolute -right-20 -top-24 -z-10 h-56 w-56 rounded-full opacity-40 blur-[70px] transition-opacity duration-300 group-hover:opacity-70"
        style={{ backgroundColor: accent }}
        aria-hidden="true"
      />

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/42">
            {eyebrow}
          </p>
          <h3 className="mt-2 text-sm font-medium tracking-[-0.02em] text-white/74">
            {title}
          </h3>
        </div>
        <TrendBadge change={change} />
      </div>

      <div className={featured ? "my-auto py-9" : "mt-6"}>
        <p
          className={[
            "font-semibold tabular-nums tracking-[-0.055em] text-white",
            featured
              ? "text-[clamp(2.35rem,6vw,4.8rem)] leading-[0.98]"
              : "text-[clamp(1.75rem,3vw,2.55rem)] leading-none",
          ].join(" ")}
        >
          {value}
        </p>
        <p className="mt-3 max-w-md text-xs leading-5 text-white/44 sm:text-[13px]">
          {description}
        </p>
      </div>

      <div className={featured ? "mt-0" : "mt-auto pt-5"}>
        {children}
        <div className="mt-4 h-px w-full bg-gradient-to-r from-white/10 via-white/[0.035] to-transparent" />
        <p className="mt-3 font-mono text-[10px] leading-4 tracking-[-0.01em] text-white/28">
          {formula}
        </p>
      </div>
    </motion.article>
  );
}

/**
 * Tầng 1 — Executive overview for PromoLens.
 * Accepts the decimal ratios returned by utils/financeLogic.js.
 */
export default function DashboardOverview({
  kpis,
  changes,
  periodLabel = "Kỳ hiện tại",
  currency = "VND",
  locale = "vi-VN",
  className = "",
}: DashboardOverviewProps) {
  const reduceMotion = useReducedMotion();

  const netSales = formatMoney(kpis.netSales, locale, currency);
  const contributionProfit = formatMoney(kpis.contributionProfit, locale, currency);
  const contributionMargin = formatPercent(kpis.contributionMargin, locale);
  const returnRate = formatPercent(kpis.returnRate, locale);

  return (
    <MotionConfig reducedMotion="user">
      <section
        className={[
          "relative isolate overflow-hidden rounded-[32px] border border-white/[0.06]",
          "bg-[#050506] px-4 py-5 text-white sm:px-6 sm:py-7 lg:px-8 lg:py-8",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_0_0_1px_rgba(0,0,0,0.6),0_40px_120px_rgba(0,0,0,0.72)]",
          className,
        ].join(" ")}
        aria-labelledby="executive-overview-title"
      >
        {/* Multi-layer cinematic background: ambient gradient + technical texture. */}
        <div
          className="pointer-events-none absolute inset-0 -z-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 76% -15%, rgba(94,106,210,0.22), transparent 35%), radial-gradient(circle at 5% 108%, rgba(46,208,191,0.09), transparent 30%), linear-gradient(135deg, #07070a 0%, #050506 46%, #08080c 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 -z-20 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px), radial-gradient(rgba(255,255,255,0.16) 0.55px, transparent 0.7px)",
            backgroundSize: "72px 72px, 72px 72px, 5px 5px",
            maskImage: "linear-gradient(to bottom, black, transparent 82%)",
          }}
          aria-hidden="true"
        />

        {/* Slow ambient blob; intentionally slower than UI micro-interactions. */}
        <motion.div
          className="pointer-events-none absolute -right-24 -top-36 -z-10 h-[430px] w-[430px] rounded-full blur-[90px]"
          style={{
            background:
              "conic-gradient(from 120deg, rgba(94,106,210,0.52), rgba(115,86,225,0.28), rgba(55,190,206,0.18), rgba(94,106,210,0.52))",
            opacity: 0.62,
            willChange: "transform",
          }}
          animate={
            reduceMotion
              ? undefined
              : {
                  x: [0, -38, 18, 0],
                  y: [0, 24, -14, 0],
                  scale: [1, 1.08, 0.96, 1],
                  rotate: [0, 16, -8, 0],
                }
          }
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          aria-hidden="true"
        />

        <header className="relative mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end lg:mb-9">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.035] px-3 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7C86E8] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#8791F2]" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.17em] text-white/52">
                Tầng 1 · Executive
              </span>
            </div>
            <h2
              id="executive-overview-title"
              className="text-[clamp(1.75rem,4vw,3.25rem)] font-semibold leading-[1.03] tracking-[-0.055em] text-white"
            >
              Tổng quan điều hành
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/42">
              Bốn tín hiệu cốt lõi để đánh giá chất lượng doanh thu trước khi ra quyết định.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-xl border border-white/[0.06] bg-black/20 px-3.5 py-2.5 text-xs text-white/48 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:self-auto">
            <span className="h-1.5 w-1.5 rounded-full bg-[#5E6AD2] shadow-[0_0_12px_rgba(94,106,210,0.95)]" />
            {periodLabel}
          </div>
        </header>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="relative grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5"
        >
          <div className="lg:col-span-7">
            <MetricCard
              featured
              eyebrow="Revenue quality"
              title="Doanh thu thuần"
              value={netSales}
              description="Giá trị doanh thu thực giữ lại sau khi loại trừ chiết khấu và hoàn tiền."
              formula="Gross sales − Discounts − Returns"
              accent="rgba(94, 106, 210, 0.42)"
              change={changes?.netSales}
            >
              <div className="grid grid-cols-3 gap-2" aria-hidden="true">
                {[42, 68, 86].map((width, index) => (
                  <div key={width} className="rounded-full bg-white/[0.035] p-1">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${width}%` }}
                      transition={{ delay: 0.22 + index * 0.06, duration: 0.28, ease: EXPO_OUT }}
                      className="h-1 rounded-full bg-gradient-to-r from-[#5E6AD2] to-[#8F97F4]"
                    />
                  </div>
                ))}
              </div>
            </MetricCard>
          </div>

          <div className="grid gap-4 lg:col-span-5 lg:grid-rows-2 lg:gap-5">
            <MetricCard
              eyebrow="Profitability"
              title="Lợi nhuận đóng góp"
              value={contributionProfit}
              description="Phần còn lại để trang trải chi phí cố định và tạo lợi nhuận."
              formula="Net sales − COGS − Fees − Ads − Affiliate − Variable costs"
              accent="rgba(46, 208, 191, 0.26)"
              change={changes?.contributionProfit}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
              <MetricCard
                eyebrow="Efficiency"
                title="Biên đóng góp"
                value={contributionMargin}
                description="Hiệu quả lợi nhuận trên mỗi đồng doanh thu thuần."
                formula="Contribution profit ÷ Net sales"
                accent="rgba(126, 99, 234, 0.32)"
                change={changes?.contributionMargin}
              />

              <MetricCard
                eyebrow="Customer signal"
                title="Tỷ lệ hoàn"
                value={returnRate}
                description="Tỷ trọng sản phẩm bị hoàn trên tổng lượng bán."
                formula="Units returned ÷ Units sold"
                accent="rgba(232, 121, 249, 0.24)"
                change={changes?.returnRate}
              />
            </div>
          </div>
        </motion.div>

        <p className="relative mt-5 text-[10px] leading-4 text-white/25">
          Số liệu được tổng hợp trực tiếp từ tệp CSV trên thiết bị của người dùng.
        </p>
      </section>
    </MotionConfig>
  );
}
