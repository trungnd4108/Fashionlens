"use client";

import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { AnimatePresence, motion } from "framer-motion";
import {
  BellRinging,
  ChartLineUp,
  CompassRose,
  Database,
  Eye,
  FileCsv,
  GitFork,
  ImageSquare,
  MagnifyingGlass,
  Package,
  SealCheck,
  Sparkle,
  TShirt,
  TrendUp,
  X,
} from "@phosphor-icons/react";
import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  analyzeSalesCsv,
  simulateUnitEconomics,
  type DatasetAnalysis,
  type ProductAnalytics,
} from "@/utils/businessAnalytics";

type Theme = "dark" | "light";
type AppView =
  | "overview"
  | "products"
  | "insights"
  | "scenarios"
  | "reports";
type ProductStatus =
  | "Phát triển"
  | "Duy trì"
  | "Đẩy bán"
  | "Xả tồn"
  | "Xem xét dừng"
  | "Cần thêm dữ liệu";

type Product = {
  id: string;
  sku: string;
  name: string;
  category: string;
  brand?: string;
  collection?: string;
  season?: string;
  seasonPhase?: ProductAnalytics["seasonPhase"];
  launchDate?: string;
  imageUrl?: string;
  colorFamily?: string;
  sizeRange?: string;
  leadTimeDays?: number;
  revenue: number;
  profit: number;
  margin: number;
  units: number;
  stockDays: number;
  weeksCover?: number;
  sellThrough?: number | null;
  gmroi?: number | null;
  inventoryUnits?: number;
  inventoryCost?: number;
  growth: number;
  demandMomentum?: number;
  returnRate: number;
  grossRevenue?: number;
  discountRate?: number;
  priorityScore?: number;
  confidence?: number;
  confidenceLabel?: ProductAnalytics["confidenceLabel"];
  statusReason?: string;
  returnRateInterval?: ProductAnalytics["returnRateInterval"];
  scoreBreakdown?: ProductAnalytics["scoreBreakdown"];
  historyPeriods?: number;
  unitEconomics?: ProductAnalytics["unitEconomics"];
  status: ProductStatus;
  insight: string;
  recommendation: string;
  spark: number[];
};

const DEMO_EMAIL = "demo@promolens.vn";
const DEMO_PASSWORD = "PromoLens2026";

const demoProducts: Product[] = [
  {
    id: "tra-sen-vang",
    sku: "TSV-001",
    name: "Trà sen vàng",
    category: "Trà & thảo mộc",
    revenue: 84.2,
    profit: 25.6,
    margin: 30.4,
    units: 842,
    stockDays: 18,
    growth: 18.2,
    returnRate: 1.8,
    status: "Phát triển",
    insight:
      "Doanh thu tăng liên tục ba tháng, biên lợi nhuận cao và tốc độ quay vòng tồn kho tốt.",
    recommendation:
      "Tăng ngân sách hiển thị 12%, bổ sung combo quà tặng và duy trì mức giảm dưới 10%.",
    spark: [42, 46, 49, 55, 61, 72, 84],
  },
  {
    id: "ca-phe-muoi",
    sku: "CPM-014",
    name: "Cà phê muối",
    category: "Cà phê",
    revenue: 72.4,
    profit: 18.1,
    margin: 25,
    units: 1_034,
    stockDays: 12,
    growth: 8.4,
    returnRate: 2.1,
    status: "Duy trì",
    insight:
      "Sản phẩm bán đều, tỷ lệ hoàn thấp nhưng tốc độ tăng trưởng đã chậm lại trong tháng gần nhất.",
    recommendation:
      "Giữ giá hiện tại, thử bán kèm bánh dừa thay vì giảm trực tiếp trên từng sản phẩm.",
    spark: [51, 54, 57, 60, 64, 67, 72],
  },
  {
    id: "combo-qua-que",
    sku: "CQQ-028",
    name: "Combo quà quê",
    category: "Combo quà tặng",
    revenue: 66.1,
    profit: 20.4,
    margin: 30.9,
    units: 441,
    stockDays: 24,
    growth: 27.1,
    returnRate: 2.6,
    status: "Phát triển",
    insight:
      "Combo có giá trị đơn hàng cao nhất danh mục và đang tăng nhanh nhờ nhu cầu quà biếu.",
    recommendation:
      "Ưu tiên phát triển hai phiên bản 299K và 499K, đồng thời giữ trải nghiệm đóng gói cao cấp.",
    spark: [26, 29, 35, 40, 44, 52, 66],
  },
  {
    id: "banh-dua",
    sku: "BDN-007",
    name: "Bánh dừa nướng",
    category: "Bánh đặc sản",
    revenue: 48.6,
    profit: 8.7,
    margin: 17.9,
    units: 694,
    stockDays: 64,
    growth: -4.2,
    returnRate: 3.4,
    status: "Đẩy bán",
    insight:
      "Sức bán giảm nhẹ trong khi lượng tồn đủ cho hơn hai tháng, tạo rủi ro vốn bị giữ lại.",
    recommendation:
      "Ghép cùng cà phê muối theo combo thay vì giảm sâu, mục tiêu giải phóng 25% tồn trong 30 ngày.",
    spark: [57, 55, 54, 52, 51, 49, 48],
  },
  {
    id: "mut-gung",
    sku: "MG-021",
    name: "Mứt gừng",
    category: "Đặc sản",
    revenue: 37.8,
    profit: 3.4,
    margin: 9,
    units: 472,
    stockDays: 91,
    growth: -16.3,
    returnRate: 4.6,
    status: "Xả tồn",
    insight:
      "Tồn kho cao, doanh thu giảm ba kỳ liên tiếp và biên lợi nhuận không đủ hấp thụ phí quảng cáo.",
    recommendation:
      "Dừng quảng cáo riêng, xả theo combo có điều kiện và đặt ngưỡng dừng nhập thêm trong 45 ngày.",
    spark: [61, 58, 54, 49, 45, 41, 37],
  },
  {
    id: "tra-gung",
    sku: "TGT-019",
    name: "Trà gừng túi lọc",
    category: "Trà & thảo mộc",
    revenue: 31.5,
    profit: 7.2,
    margin: 22.9,
    units: 525,
    stockDays: 43,
    growth: 2.4,
    returnRate: 2.9,
    status: "Duy trì",
    insight:
      "Biên lợi nhuận ổn định nhưng sản phẩm chưa tạo được tăng trưởng rõ ràng ngoài mùa lạnh.",
    recommendation:
      "Duy trì tồn kho vừa phải và thử thông điệp sử dụng hằng ngày trước khi tăng ngân sách.",
    spark: [28, 29, 30, 29, 31, 30, 31],
  },
  {
    id: "bot-cacao",
    sku: "BCC-032",
    name: "Bột cacao",
    category: "Đồ uống",
    revenue: 22.4,
    profit: -1.8,
    margin: -8,
    units: 249,
    stockDays: 76,
    growth: -22.1,
    returnRate: 8.7,
    status: "Xem xét dừng",
    insight:
      "Sau khi trừ phí và hoàn hàng, sản phẩm đang lỗ; dữ liệu hiện tại chưa cho thấy phù hợp với kênh bán.",
    recommendation:
      "Ngừng quảng cáo, kiểm tra nguyên nhân hoàn và chỉ nhập lại khi biên đóng góp dự kiến vượt 12%.",
    spark: [43, 39, 37, 34, 29, 25, 22],
  },
  {
    id: "keo-lac",
    sku: "KL-011",
    name: "Kẹo lạc",
    category: "Bánh kẹo",
    revenue: 19.8,
    profit: 2.2,
    margin: 11.1,
    units: 396,
    stockDays: 58,
    growth: -7.4,
    returnRate: 3.8,
    status: "Cần thêm dữ liệu",
    insight:
      "Doanh số và lợi nhuận đều thấp nhưng số kỳ dữ liệu chưa đủ để kết luận xu hướng dài hạn.",
    recommendation:
      "Theo dõi thêm một chu kỳ, giới hạn nhập hàng và thử vị trí bán kèm trong giỏ hàng.",
    spark: [21, 20, 22, 21, 19, 20, 19],
  },
];

const statusMeta: Record<
  ProductStatus,
  { className: string; short: string; priority: string }
> = {
  "Phát triển": {
    className: "status-grow",
    short: "Tăng trưởng",
    priority: "Cơ hội",
  },
  "Duy trì": {
    className: "status-hold",
    short: "Ổn định",
    priority: "Theo dõi",
  },
  "Đẩy bán": {
    className: "status-promote",
    short: "Đẩy bán",
    priority: "Quan trọng",
  },
  "Xả tồn": {
    className: "status-clear",
    short: "Xả tồn",
    priority: "Cao",
  },
  "Xem xét dừng": {
    className: "status-stop",
    short: "Xem xét dừng",
    priority: "Khẩn cấp",
  },
  "Cần thêm dữ liệu": {
    className: "status-data",
    short: "Thiếu dữ liệu",
    priority: "Theo dõi",
  },
};

const navItems: { id: AppView; label: string; icon: typeof CompassRose }[] = [
  { id: "overview", label: "Tổng quan", icon: CompassRose },
  { id: "products", label: "Sản phẩm", icon: TShirt },
  { id: "insights", label: "Insights", icon: Sparkle },
  { id: "scenarios", label: "What-if", icon: GitFork },
  { id: "reports", label: "Báo cáo", icon: SealCheck },
];

function money(value: number, suffix = "tr") {
  const maximumFractionDigits = Math.abs(value) >= 100 ? 0 : 1;
  return `${new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits,
  }).format(value)} ${suffix}`;
}

function number(value: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(value));
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function signedPercent(value: number) {
  return `${value >= 0 ? "+" : "−"}${Math.abs(value * 100)
    .toFixed(1)
    .replace(".", ",")}%`;
}

function signedPoints(value: number) {
  return `${value >= 0 ? "+" : "−"}${Math.abs(value)
    .toFixed(1)
    .replace(".", ",")} điểm`;
}

function ThemeToggle({
  theme,
  onToggle,
  compact = false,
}: {
  theme: Theme;
  onToggle: () => void;
  compact?: boolean;
}) {
  return (
    <button
      className={`theme-toggle ${theme} ${compact ? "compact" : ""}`}
      onClick={onToggle}
      aria-label={
        theme === "dark"
          ? "Chuyển sang giao diện sáng"
          : "Chuyển sang giao diện tối"
      }
      title={
        theme === "dark"
          ? "Đang ở chế độ tối"
          : "Đang ở chế độ sáng"
      }
    >
      <span className="theme-side theme-moon">☾</span>
      <span className="theme-side theme-sun">☼</span>
      <span className="theme-knob" />
    </button>
  );
}

function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className={`brand ${inverse ? "brand-inverse" : ""}`}>
      <span className="brand-mark" aria-hidden="true">
        <span />
      </span>
      <span className="brand-lockup">
        <span className="brand-word">PromoLens</span>
        <small>From Data to Action.</small>
      </span>
    </div>
  );
}

function SparkBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <div className="spark-bars" aria-label="Xu hướng doanh thu 7 kỳ">
      {values.map((value, index) => (
        <span
          key={`${value}-${index}`}
          style={{ height: `${Math.max(18, (value / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

function Landing({
  theme,
  onToggleTheme,
  onStart,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  onStart: () => void;
}) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");

  return (
    <main className="landing">
      <div className="landing-glow landing-glow-one" />
      <div className="landing-glow landing-glow-two" />
      <header className="landing-header">
        <a href="#top" aria-label="PromoLens - Trang chủ">
          <Brand />
        </a>
        <nav className="landing-nav" aria-label="Điều hướng trang giới thiệu">
          <a href="#how">Cách hoạt động</a>
          <a href="#story">Data story</a>
          <a href="#pricing">Bảng giá</a>
        </nav>
        <div className="landing-actions">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
          <button className="button button-ghost" onClick={onStart}>
            Đăng nhập
          </button>
          <button className="button button-primary" onClick={onStart}>
            Mở bản demo
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            Decision intelligence cho shop quần áo & thời trang
          </div>
          <h1>
            Từ dữ liệu bán hàng đến
            <em> hành động có bằng chứng.</em>
          </h1>
          <p className="hero-lead">
            PromoLens kết hợp Contribution Margin, sell-through, weeks of supply,
            GMROI, hoàn hàng và mùa vụ để xếp ưu tiên SKU — kèm mô phỏng What-if
            và bằng chứng có thể kiểm tra.
          </p>
          <div className="hero-buttons">
            <button className="button button-primary button-large" onClick={onStart}>
              Khám phá Pro Demo <span>→</span>
            </button>
            <a
              className="button button-secondary button-large"
              href="/may-boutique-fashion-data.csv"
              download
            >
              Tải dữ liệu mẫu
            </a>
          </div>
          <div className="hero-proof">
            <div>
              <strong>5 phút</strong>
              <span>Từ file CSV đến insight</span>
            </div>
            <div>
              <strong>01 báo cáo</strong>
              <span>Tóm tắt để ra quyết định</span>
            </div>
            <div>
              <strong>0đ</strong>
              <span>Trải nghiệm bản demo</span>
            </div>
          </div>
        </div>

        <div className="hero-visual" aria-label="Xem trước dashboard PromoLens">
          <div className="folk-orbit folk-orbit-one" />
          <div className="folk-orbit folk-orbit-two" />
          <div className="ribbon ribbon-one" />
          <div className="ribbon ribbon-two" />
          <div className="ribbon ribbon-three" />
          <div className="preview-window">
            <div className="preview-bar">
              <Brand />
              <span className="preview-period">Tháng 07/2026</span>
            </div>
            <div className="preview-heading">
              <div>
                <span>Tổng quan kinh doanh</span>
                <strong>Chào buổi sáng, Mây Boutique.</strong>
              </div>
              <span className="pro-badge">PRO DEMO</span>
            </div>
            <div className="preview-kpis">
              <article>
                <span>Doanh thu</span>
                <strong>353,4 tr</strong>
                <small>↑ 5,3%</small>
              </article>
              <article>
                <span>Lợi nhuận</span>
                <strong>98,6 tr</strong>
                <small>↑ 10,9%</small>
              </article>
              <article>
                <span>Biên LN</span>
                <strong>27,9%</strong>
                <small>+1,4 điểm</small>
              </article>
            </div>
            <div className="preview-body">
              <div className="preview-chart">
                <div className="mini-title">
                  <span>Doanh thu 6 tháng</span>
                  <strong>+41%</strong>
                </div>
                <div className="mini-columns">
                  {[46, 52, 59, 66, 78, 92].map((height, index) => (
                    <span key={height} style={{ height: `${height}%` }}>
                      {index === 5 && <i />}
                    </span>
                  ))}
                </div>
              </div>
              <div className="preview-insight">
                <span className="insight-icon"><Sparkle size={20} weight="duotone" /></span>
                <small>INSIGHT QUAN TRỌNG</small>
                <strong>Jeans Form 01 có momentum dương qua 4 kỳ</strong>
                <p>Net Sales +18,0% · Contribution Margin 21,6%</p>
              </div>
            </div>
          </div>
          <div className="floating-card floating-card-product">
            <span className="status-dot status-dot-green" />
            <div>
              <small>NÊN PHÁT TRIỂN</small>
              <strong>Đầm linen Hạ Vũ</strong>
            </div>
            <b>32,6%</b>
          </div>
          <div className="floating-card floating-card-action">
            <span>03</span>
            <div>
              <strong>Việc cần làm hôm nay</strong>
              <small>Đã ưu tiên theo tác động</small>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <span>DỮ LIỆU ĐƯỢC CHUYỂN HÓA THÀNH</span>
        <div>Dashboard</div>
        <i />
        <div>Product Portfolio</div>
        <i />
        <div>What-if</div>
        <i />
        <div>Decision Brief</div>
      </section>

      <section className="section-shell process-section" id="how">
        <div className="section-kicker">Một quy trình gọn nhẹ</div>
        <div className="section-heading">
          <h2>Một luồng quyết định dành riêng cho fashion retail.</h2>
          <p>
            Từ file CSV đến KPI bán lẻ, policy cấp SKU, sensitivity scenario và
            Action Inbox — không yêu cầu đội BI riêng.
          </p>
        </div>
        <div className="process-grid">
          {[
            {
              num: "01",
              title: "Đưa dữ liệu vào",
              text: "Tải CSV doanh thu, chi phí, hoàn hàng và tồn kho theo từng SKU.",
              className: "process-blue",
            },
            {
              num: "02",
              title: "Nhìn thấy điều quan trọng",
              text: "KPI chuẩn bán lẻ đối chiếu theo chính danh mục, collection và mùa của shop.",
              className: "process-pink",
            },
            {
              num: "03",
              title: "Thử trước khi quyết định",
              text: "Mô phỏng giá, markdown, elasticity, nhu cầu/mùa vụ, hoàn hàng và giới hạn tồn kho.",
              className: "process-violet",
            },
            {
              num: "04",
              title: "Mang kế hoạch đi hành động",
              text: "Xuất Decision Brief gọn một trang với ưu tiên và keyword rõ ràng.",
              className: "process-cyan",
            },
          ].map((item) => (
            <article className={`process-card ${item.className}`} key={item.num}>
              <span className="process-number">{item.num}</span>
              <div className="process-symbol" aria-hidden="true">
                <span />
              </div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="story-section" id="story">
        <div className="story-backdrop" />
        <div className="section-shell story-grid">
          <div className="story-copy">
            <div className="section-kicker">Explainable decision support</div>
            <h2>Một insight tốt phải cho thấy số liệu và policy đã kích hoạt.</h2>
            <p>
              PromoLens tách quan sát khỏi suy luận: số liệu → điều kiện quyết định
              → hành động có giới hạn → điểm cần đánh giá lại.
            </p>
            <ol className="story-steps">
              <li>
                <span>1</span>
                <div>
                  <strong>What happened?</strong>
                  <p>WOS của Cardigan Mộc cao hơn vùng chuẩn danh mục.</p>
                </div>
              </li>
              <li>
                <span>2</span>
                <div>
                  <strong>Why & so what?</strong>
                  <p>Momentum âm khi sản phẩm bước ra khỏi mùa FW.</p>
                </div>
              </li>
              <li>
                <span>3</span>
                <div>
                  <strong>Now what?</strong>
                  <p>Dừng nhập, thử markdown hai bước và kiểm tra contribution sau 7 ngày.</p>
                </div>
              </li>
            </ol>
          </div>
          <div className="story-card">
            <div className="story-card-top">
              <span className="priority-chip priority-red">Ưu tiên cao</span>
              <small>MỨC BẰNG CHỨNG: VỪA</small>
            </div>
            <span className="story-label">PHÁT HIỆN</span>
            <h3>Cardigan Mộc có rủi ro giữ vốn khi collection đã qua cao điểm.</h3>
            <div className="story-evidence">
              <div>
                <span>Doanh thu</span>
                <strong>46,8 tr</strong>
                <small>Momentum −18,4%</small>
              </div>
              <div>
                <span>Biên lợi nhuận</span>
                <strong>18,7%</strong>
                <small>Contribution dương</small>
              </div>
              <div>
                <span>Tồn kho</span>
                <strong>14,2 WOS</strong>
                <small>Cuối mùa FW</small>
              </div>
            </div>
            <div className="story-recommendation">
              <span>Khuyến nghị</span>
              <p>
                Dừng nhập thêm, thử markdown 8% trong 7 ngày và dừng thử nghiệm
                nếu Contribution Margin giảm dưới mức hiện tại của SKU.
              </p>
            </div>
            <div className="keyword-row">
              <span>#fashion_season</span>
              <span>#tồn_kho_cao</span>
              <span>#cần_hành_động</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell pricing-section" id="pricing">
        <div className="pricing-intro">
          <div>
            <div className="section-kicker">Mức giá phù hợp từng giai đoạn</div>
            <h2>Bắt đầu miễn phí. Nâng cấp khi cửa hàng lớn lên.</h2>
          </div>
          <div className="billing-toggle" aria-label="Chu kỳ thanh toán">
            <button
              className={billing === "monthly" ? "active" : ""}
              onClick={() => setBilling("monthly")}
            >
              Theo tháng
            </button>
            <button
              className={billing === "yearly" ? "active" : ""}
              onClick={() => setBilling("yearly")}
            >
              Theo năm <span>−20%</span>
            </button>
          </div>
        </div>
        <p className="pricing-note">
          Giá dự kiến — PromoLens chưa mở thanh toán.
        </p>
        <div className="pricing-grid">
          <PricingCard
            name="Free"
            description="Dành cho shop thời trang mới chuẩn hóa dữ liệu SKU."
            price="0đ"
            subline="Miễn phí, không cần thẻ"
            features={[
              "1 file dữ liệu mỗi tháng",
              "Tối đa 50 SKU và 3 tháng",
              "5 insights ưu tiên",
              "3 kịch bản What-if",
              "Decision Brief trên web",
            ]}
            onStart={onStart}
          />
          <PricingCard
            name="Plus"
            description="Dành cho boutique cần quyết định theo tuần/tháng."
            price={billing === "monthly" ? "199.000đ" : "1.908.000đ"}
            subline={
              billing === "monthly"
                ? "mỗi tháng"
                : "mỗi năm · tương đương 159.000đ/tháng"
            }
            features={[
              "10 file dữ liệu mỗi tháng",
              "Tối đa 500 SKU và 12 tháng",
              "Toàn bộ insights & khuyến nghị",
              "30 kịch bản What-if",
              "Xuất Decision Brief PDF",
            ]}
            onStart={onStart}
            featured
          />
          <PricingCard
            name="Pro"
            description="Dành cho thương hiệu thời trang đa kênh."
            price={billing === "monthly" ? "499.000đ" : "4.788.000đ"}
            subline={
              billing === "monthly"
                ? "mỗi tháng"
                : "mỗi năm · tương đương 399.000đ/tháng"
            }
            features={[
              "50 file dữ liệu mỗi tháng",
              "Tối đa 5.000 SKU và 36 tháng",
              "So sánh đa kỳ và đa kênh",
              "200 kịch bản What-if",
              "Xuất PDF, CSV và lịch sử",
            ]}
            onStart={onStart}
          />
        </div>
      </section>

      <section className="final-cta">
        <div className="final-pattern" />
        <div>
          <span className="section-kicker">Dữ liệu không chỉ để lưu trữ</span>
          <h2>Hãy để mỗi con số dẫn đến một hành động rõ ràng.</h2>
          <p>
            Khám phá bộ dữ liệu Mây Boutique với 8 SKU, 12 tháng, collection,
            mùa vụ, size, tồn kho và toàn bộ chi phí biến đổi.
          </p>
          <button className="button button-primary button-large" onClick={onStart}>
            Đăng nhập Pro Demo <span>→</span>
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <Brand />
        <p>From Data to Action. · Decision intelligence cho fashion retail.</p>
        <span>© 2026 PromoLens · Hiểu dữ liệu, quyết định sáng rõ.</span>
      </footer>
    </main>
  );
}

function PricingCard({
  name,
  description,
  price,
  subline,
  features,
  featured = false,
  onStart,
}: {
  name: string;
  description: string;
  price: string;
  subline: string;
  features: string[];
  featured?: boolean;
  onStart: () => void;
}) {
  return (
    <article className={`pricing-card ${featured ? "featured" : ""}`}>
      {featured && <span className="popular-badge">PHỔ BIẾN NHẤT</span>}
      <div className="plan-name">
        <span className={`plan-symbol plan-${name.toLowerCase()}`}>{name[0]}</span>
        <div>
          <h3>{name}</h3>
          <p>{description}</p>
        </div>
      </div>
      <div className="price">
        <strong>{price}</strong>
        <span>{subline}</span>
      </div>
      <button
        className={`button ${featured ? "button-primary" : "button-secondary"}`}
        onClick={onStart}
      >
        {name === "Free" ? "Bắt đầu miễn phí" : `Dùng thử ${name}`}
      </button>
      <ul>
        {features.map((feature) => (
          <li key={feature}>
            <span>✓</span>
            {feature}
          </li>
        ))}
      </ul>
    </article>
  );
}

function Login({
  theme,
  onToggleTheme,
  onBack,
  onSuccess,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function useDemoAccount() {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    window.setTimeout(() => {
      if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
        sessionStorage.setItem("promolens-demo-session", "active");
        onSuccess();
      } else {
        setError("Email hoặc mật khẩu chưa đúng. Hãy dùng tài khoản Pro Demo bên dưới.");
      }
      setLoading(false);
    }, 650);
  }

  return (
    <main className="login-page">
      <div className="login-ribbon login-ribbon-one" />
      <div className="login-ribbon login-ribbon-two" />
      <header className="login-header">
        <button className="brand-button" onClick={onBack} aria-label="Về trang chủ">
          <Brand />
        </button>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>
      <section className="login-shell">
        <div className="login-story">
          <div className="folk-medallion">
            <span />
          </div>
          <div className="eyebrow">
            <span className="eyebrow-dot" />
            Pro Demo · Mây Boutique
          </div>
          <h1>
            Từ dữ liệu thời trang đến
            <em> hành động có bằng chứng.</em>
          </h1>
          <p>
            Đăng nhập để khám phá toàn bộ hành trình từ dashboard đến quyết định
            sản phẩm, khuyến mãi và tồn kho.
          </p>
          <div className="login-quote">
            <span>“</span>
            <p>
              SKU nào nên scale, giữ, đẩy bán hay markdown trước khi sang mùa mới?
            </p>
          </div>
        </div>
        <div className="login-card">
          <div className="login-title">
            <span className="login-icon">◎</span>
            <h2>Chào mừng trở lại</h2>
            <p>Đăng nhập vào không gian phân tích của bạn.</p>
          </div>
          <form onSubmit={submit}>
            <label>
              Email
              <input
                type="email"
                placeholder="ban@cuahang.vn"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
            </label>
            <label>
              Mật khẩu
              <input
                type="password"
                placeholder="Nhập mật khẩu"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="button button-primary login-submit" disabled={loading}>
              {loading ? "Đang mở không gian phân tích…" : "Đăng nhập"}
            </button>
          </form>
          <div className="demo-credentials">
            <div>
              <span>TÀI KHOẢN PRO DEMO</span>
              <strong>{DEMO_EMAIL}</strong>
              <small>Mật khẩu: {DEMO_PASSWORD}</small>
            </div>
            <button onClick={useDemoAccount}>Điền tự động</button>
          </div>
          <p className="login-privacy">
            Dữ liệu demo là dữ liệu giả lập và không đại diện cho cửa hàng thật.
          </p>
        </div>
      </section>
    </main>
  );
}

function AppShell({
  theme,
  onToggleTheme,
  onLogout,
  initialAnalysis,
}: {
  theme: Theme;
  onToggleTheme: () => void;
  onLogout: () => void;
  initialAnalysis: DatasetAnalysis;
}) {
  const [view, setView] = useState<AppView>("overview");
  const [analysis, setAnalysis] = useState<DatasetAnalysis>(initialAnalysis);
  const initialProducts = initialAnalysis.snapshots[initialAnalysis.latestPeriod]?.products;
  const [selectedId, setSelectedId] = useState(
    initialProducts?.[0]?.id ?? demoProducts[0].id,
  );
  const [datasetName, setDatasetName] = useState("Mây Boutique · Fashion Demo");
  const [period, setPeriod] = useState(initialAnalysis.latestPeriod);
  const [showUpload, setShowUpload] = useState(false);
  const [showDataPreview, setShowDataPreview] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [readNotifications, setReadNotifications] = useState<Set<string>>(new Set());
  const [productImages, setProductImages] = useState<Record<string, string>>({});
  const [uploadState, setUploadState] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [uploadMessage, setUploadMessage] = useState("");
  const snapshot =
    analysis.snapshots[period] ?? analysis.snapshots[analysis.latestPeriod];
  const rawProducts: Product[] = snapshot?.products.length
    ? snapshot.products
    : demoProducts;
  const products = rawProducts.map((product) => ({
    ...product,
    imageUrl: productImages[product.id] || product.imageUrl,
  }));
  const selected =
    products.find((product) => product.id === selectedId) ?? products[0];
  const totals = {
    revenue: (snapshot?.totals.netSales ?? 0) / 1_000_000,
    grossRevenue: (snapshot?.totals.totals.grossSales ?? 0) / 1_000_000,
    profit: (snapshot?.totals.contributionProfit ?? 0) / 1_000_000,
    margin: (snapshot?.totals.contributionMargin ?? 0) * 100,
    units: snapshot?.totals.totals.unitsSold ?? 0,
    returnRate: (snapshot?.totals.returnRate ?? 0) * 100,
    changes: snapshot?.changes ?? {
      netSales: 0,
      contributionProfit: 0,
      contributionMargin: 0,
      returnRate: 0,
    },
  };

  function goToProduct(product: Product, destination: AppView) {
    setSelectedId(product.id);
    setView(destination);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleProductImage(productId: string, file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setUploadState("error");
      setUploadMessage("Ảnh phải là JPG/PNG/WebP và không quá 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProductImages((current) => ({ ...current, [productId]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleCsv(file?: File) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setUploadState("error");
      setUploadMessage("Vui lòng chọn đúng file CSV.");
      return;
    }
    setUploadState("loading");
    setUploadMessage("");
    try {
      const text = await file.text();
      const parsed = analyzeSalesCsv(text);
      await new Promise<void>((resolve) => window.setTimeout(resolve, 420));
      const latestProducts = parsed.snapshots[parsed.latestPeriod].products;
      setAnalysis(parsed);
      setPeriod(parsed.latestPeriod);
      setSelectedId(latestProducts[0]?.id ?? "");
      setDatasetName(file.name.replace(/\.csv$/i, ""));
      setProductImages({});
      setUploadState("success");
      setUploadMessage(
        `Đã kiểm tra ${parsed.rowCount} dòng, ${latestProducts.length} SKU, ${parsed.periods.length} kỳ · Data Health ${parsed.dataHealth.score}/100.`,
      );
    } catch (reason) {
      setUploadState("error");
      setUploadMessage(
        reason instanceof Error
          ? reason.message
          : "Không thể đọc file này. Hãy thử lại với dữ liệu mẫu.",
      );
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Brand />
          <div className="workspace-card">
            <span className="workspace-avatar">MB</span>
            <div>
              <strong>Mây Boutique</strong>
              <small>Fashion workspace</small>
            </div>
            <span className="workspace-arrow">⌄</span>
          </div>
          <nav aria-label="Điều hướng ứng dụng">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={view === item.id ? "active" : ""}
                  onClick={() => setView(item.id)}
                >
                  <span className="nav-icon"><Icon size={21} weight="duotone" /></span>
                  <span>{item.label}</span>
                  {item.id === "insights" && (
                    <i>{products.filter((product) => product.status !== "Duy trì").length}</i>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="usage-card">
            <div>
              <span>Gói hiện tại</span>
              <b>PRO DEMO</b>
            </div>
            <p>{products.length} / 5.000 SKU đã phân tích</p>
            <span className="usage-track">
              <i style={{ width: `${Math.max(4, Math.min(100, products.length / 50))}%` }} />
            </span>
          </div>
          <button className="user-row" onClick={onLogout}>
            <span className="user-avatar">TN</span>
            <span>
              <strong>Trung Nguyễn</strong>
              <small>Đăng xuất</small>
            </span>
            <span>↗</span>
          </button>
        </div>
      </aside>

      <section className="app-main">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand />
          </div>
          <div className="dataset-select">
            <span className="data-indicator"><Database size={15} weight="duotone" /></span>
            <div>
              <small>BỘ DỮ LIỆU ĐANG XEM</small>
              <strong>{datasetName}</strong>
            </div>
          </div>
          <div className="topbar-actions">
            <button
              className="topbar-icon-button"
              onClick={() => setShowDataPreview(true)}
              title="Xem trực tiếp dữ liệu CSV"
            >
              <Eye size={18} weight="duotone" />
              <span>Xem dữ liệu</span>
            </button>
            <button
              className="notification-button"
              onClick={() => setShowNotifications(true)}
              aria-label="Mở trung tâm thông báo"
            >
              <BellRinging size={20} weight="duotone" />
              <i>{products.filter((product) => product.status !== "Duy trì" && !readNotifications.has(product.id)).length}</i>
            </button>
            <select
              aria-label="Chọn kỳ phân tích"
              value={period}
              onChange={(event) => {
                const nextPeriod = event.target.value;
                setPeriod(nextPeriod);
                setSelectedId(analysis.snapshots[nextPeriod].products[0]?.id ?? "");
              }}
            >
              {[...analysis.periods].reverse().map((periodValue) => (
                <option value={periodValue} key={periodValue}>
                  {analysis.snapshots[periodValue].label}
                </option>
              ))}
            </select>
            <button
              className="button button-secondary change-data"
              onClick={() => {
                setUploadState("idle");
                setUploadMessage("");
                setShowUpload(true);
              }}
            >
              ↑ Đổi dữ liệu
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            <span className="pro-badge">PRO DEMO</span>
          </div>
        </header>

        <div className="app-content">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${view}-${period}`}
              className="view-motion"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
          {view === "overview" && (
            <Overview
              products={products}
              totals={totals}
              period={snapshot?.label ?? period}
              dataHealth={analysis.dataHealth}
              periodSeries={analysis.periodSeries.filter(
                (item) => item.period <= period,
              )}
              methodology={analysis.methodology}
              onOpenInbox={() => setShowNotifications(true)}
              onOpen={(product, destination) => goToProduct(product, destination)}
            />
          )}
          {view === "products" && (
            <Products
              products={products}
              onOpen={(product, destination) => goToProduct(product, destination)}
              onImageUpload={handleProductImage}
            />
          )}
          {view === "insights" && (
            <Insights
              products={products}
              selected={selected}
              onSelect={setSelectedId}
              onScenario={() => setView("scenarios")}
            />
          )}
          {view === "scenarios" && (
            <Scenarios
              key={selected.id}
              products={products}
              selected={selected}
              onSelect={setSelectedId}
              onReport={() => setView("reports")}
            />
          )}
          {view === "reports" && (
            <Reports
              products={products}
              totals={totals}
              period={snapshot?.label ?? period}
              dataHealth={analysis.dataHealth}
              datasetName={datasetName}
              methodology={analysis.methodology}
            />
          )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {showUpload && (
        <div className="modal-backdrop" role="presentation">
          <div className="upload-modal" role="dialog" aria-modal="true">
            <div className="modal-header">
              <div>
                <span className="page-kicker">Nguồn dữ liệu</span>
                <h2>Đổi dữ liệu phân tích</h2>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowUpload(false)}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>
            <label className="dropzone">
              <span className="upload-symbol"><FileCsv size={29} weight="duotone" /></span>
              <strong>Chọn file CSV từ máy tính</strong>
              <p>Tối đa 2 MB · Một dòng cho mỗi SKU theo tháng</p>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => handleCsv(event.target.files?.[0])}
              />
            </label>
            {uploadState === "loading" && (
              <div className="upload-loading">
                <Skeleton height={14} borderRadius={8} />
                <Skeleton height={14} width="68%" borderRadius={8} />
                <span>Đang kiểm tra và phân tích dữ liệu…</span>
              </div>
            )}
            {uploadMessage && (
              <p
                className={`upload-message ${
                  uploadState === "success" ? "success" : "error"
                }`}
              >
                {uploadState === "success" ? "✓" : "!"} {uploadMessage}
              </p>
            )}
            <div className="modal-template">
              <div>
                <strong>Chưa có file đúng cấu trúc?</strong>
                <p>Tải dữ liệu Mây Boutique gồm 96 dòng, 8 SKU và 12 tháng.</p>
              </div>
              <a href="/may-boutique-fashion-data.csv" download>
                Tải CSV thời trang ↓
              </a>
            </div>
            <div className="modal-actions">
              <button
                className="button button-secondary"
                onClick={() => {
                  setAnalysis(initialAnalysis);
                  setPeriod(initialAnalysis.latestPeriod);
                  setSelectedId(
                    initialAnalysis.snapshots[initialAnalysis.latestPeriod].products[0]?.id ?? "",
                  );
                  setDatasetName("Mây Boutique · Fashion Demo");
                  setUploadState("success");
                  setUploadMessage("Đã khôi phục bộ dữ liệu demo.");
                }}
              >
                Dùng dữ liệu demo
              </button>
              <button
                className="button button-primary"
                onClick={() => setShowUpload(false)}
              >
                Hoàn tất
              </button>
            </div>
          </div>
        </div>
      )}
      {showDataPreview && (
        <div className="modal-backdrop" role="presentation">
          <div className="data-preview-modal" role="dialog" aria-modal="true" aria-label="Xem dữ liệu CSV">
            <div className="modal-header">
              <div>
                <span className="page-kicker">DATA VIEWER</span>
                <h2>{datasetName}</h2>
                <p>{analysis.rowCount} dòng · {analysis.dataPreview.headers.length} cột · hiển thị tối đa 250 dòng</p>
              </div>
              <button className="modal-close" onClick={() => setShowDataPreview(false)} aria-label="Đóng">
                <X size={20} />
              </button>
            </div>
            <div className="data-preview-table-wrap">
              <table className="data-preview-table">
                <thead><tr>{analysis.dataPreview.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
                <tbody>
                  {analysis.dataPreview.rows.map((row, rowIndex) => (
                    <tr key={`${rowIndex}-${row.sku ?? "row"}`}>
                      {analysis.dataPreview.headers.map((header) => <td key={header}>{row[header] || "—"}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {analysis.dataPreview.truncated && <p className="preview-limit">Tệp lớn: viewer chỉ tải 250 dòng đầu để giao diện luôn mượt.</p>}
          </div>
        </div>
      )}
      {showNotifications && (
        <div className="drawer-backdrop" role="presentation" onClick={() => setShowNotifications(false)}>
          <aside className="notification-drawer" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <header>
              <div>
                <span className="page-kicker">ACTION INBOX</span>
                <h2>Phát hiện cần xử lý</h2>
                <p>Được tính lại theo dữ liệu và kỳ đang chọn.</p>
              </div>
              <button onClick={() => setShowNotifications(false)} aria-label="Đóng"><X size={20} /></button>
            </header>
            <div className="notification-tabs">
              <span>{products.length} tất cả</span>
              <span>{products.filter((product) => ["Xả tồn", "Xem xét dừng", "Đẩy bán"].includes(product.status)).length} cần hành động</span>
              <button onClick={() => setReadNotifications(new Set(products.map((product) => product.id)))}>Đánh dấu đã xem</button>
            </div>
            <div className="notification-list">
              {[...products].sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0)).map((product) => (
                <button
                  key={product.id}
                  className={readNotifications.has(product.id) ? "read" : ""}
                  onClick={() => {
                    setReadNotifications((current) => new Set([...current, product.id]));
                    setShowNotifications(false);
                    goToProduct(product, "insights");
                  }}
                >
                  <span className={`notification-status ${statusMeta[product.status].className}`}><Sparkle size={17} weight="duotone" /></span>
                  <div>
                    <small>{product.status} · {product.confidenceLabel ?? "Bằng chứng vừa"}</small>
                    <strong>{product.name}</strong>
                    <p>{product.statusReason ?? product.insight}</p>
                    <span>CM {product.margin}% · WOS {product.weeksCover ?? (product.stockDays / 7).toFixed(1)} · Momentum {product.demandMomentum ?? product.growth}%</span>
                  </div>
                  {!readNotifications.has(product.id) && <i />}
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}

function Overview({
  products,
  totals,
  period,
  dataHealth,
  periodSeries,
  methodology,
  onOpenInbox,
  onOpen,
}: {
  products: Product[];
  totals: {
    revenue: number;
    grossRevenue: number;
    profit: number;
    margin: number;
    units: number;
    returnRate: number;
    changes: {
      netSales: number;
      contributionProfit: number;
      contributionMargin: number;
      returnRate: number;
    };
  };
  period: string;
  dataHealth: DatasetAnalysis["dataHealth"];
  periodSeries: DatasetAnalysis["periodSeries"];
  methodology: DatasetAnalysis["methodology"];
  onOpenInbox: () => void;
  onOpen: (product: Product, destination: AppView) => void;
}) {
  const riskProduct = [...products].sort((a, b) => a.margin - b.margin)[0];
  const growthProduct = [...products].sort(
    (a, b) =>
      (b.status === "Phát triển" ? 100 : 0) + (b.priorityScore ?? b.growth) -
      ((a.status === "Phát triển" ? 100 : 0) + (a.priorityScore ?? a.growth)),
  )[0];
  const inventoryProduct = [...products].sort(
    (a, b) => b.stockDays - a.stockDays,
  )[0];
  const chart = periodSeries.length
    ? periodSeries
    : [
        {
          period,
          label: period,
          netSales: totals.revenue * 1_000_000,
          contributionProfit: totals.profit * 1_000_000,
          contributionMargin: totals.margin / 100,
          returnRate: totals.returnRate / 100,
          grossSales: totals.grossRevenue * 1_000_000,
          discounts: 0,
          returns: 0,
          cogs: 0,
          sellingCosts: 0,
        },
      ];
  const chartMax = Math.max(...chart.map((item) => item.netSales), 1);
  const scaleMax = Math.ceil(chartMax / 50_000_000) * 50;
  const marginMax = Math.max(40, Math.ceil(Math.max(...chart.map((item) => item.contributionMargin * 100), 1) / 10) * 10);
  const marginPoints = chart.map((item, index) => {
    const x = ((index + 0.5) / chart.length) * 100;
    const y = 92 - clamp((item.contributionMargin * 100) / marginMax, 0, 1) * 82;
    return `${x},${y}`;
  }).join(" ");
  const opportunityCount = products.filter((product) => product.status === "Phát triển").length;
  const warningCount = products.filter((product) =>
    ["Đẩy bán", "Xả tồn", "Xem xét dừng"].includes(product.status),
  ).length;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="page-kicker">TỔNG QUAN · {period}</span>
          <h1>Chào buổi sáng, Mây Boutique.</h1>
          <p>Các tín hiệu lợi nhuận, tồn kho và mùa vụ cần chú ý trong kỳ.</p>
        </div>
        <div className="data-health">
          <span className="health-ring">{dataHealth.score}</span>
          <div>
            <strong>{dataHealth.label}</strong>
            <small>{dataHealth.completeness}% đầy đủ · {dataHealth.periodCount} kỳ</small>
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard
          label="Doanh thu thuần"
          value={money(totals.revenue)}
          change={signedPercent(totals.changes.netSales)}
          tone="blue"
          detail={`Từ ${money(totals.grossRevenue)} doanh thu gộp`}
        />
        <KpiCard
          label="Lợi nhuận đóng góp"
          value={money(totals.profit)}
          change={signedPercent(totals.changes.contributionProfit)}
          tone="violet"
          detail="Sau phí, quảng cáo & hoàn hàng"
        />
        <KpiCard
          label="Biên lợi nhuận"
          value={`${totals.margin.toFixed(1).replace(".", ",")}%`}
          change={signedPoints(totals.changes.contributionMargin)}
          tone="pink"
          detail="Contribution Margin sau chi phí biến đổi"
        />
        <KpiCard
          label="Tỷ lệ hoàn"
          value={`${totals.returnRate.toFixed(1).replace(".", ",")}%`}
          change={signedPoints(totals.changes.returnRate)}
          tone="cyan"
          detail="Đánh giá theo Wilson interval ở cấp SKU"
        />
      </div>

      <div className="method-strip" aria-label="Phương pháp tính KPI">
        <span>LOGIC TÀI CHÍNH</span>
        <p><strong>Net Sales</strong> = {methodology.netSales}</p>
        <i />
        <p><strong>Contribution Profit</strong> = {methodology.contributionProfit}</p>
        <button title={methodology.decision}>{methodology.policyVersion}</button>
      </div>

      <div className="dashboard-grid">
        <article className="panel revenue-panel">
          <div className="panel-heading">
            <div>
              <span>NET SALES & CONTRIBUTION MARGIN</span>
              <h2>Xu hướng {chart.length} kỳ · hover để phân rã</h2>
            </div>
            <div className="legend">
              <span>
                <i className="legend-revenue" /> Net Sales
              </span>
              <span>
                <i className="legend-profit" /> Contribution Margin
              </span>
            </div>
          </div>
          <div className="bar-chart">
            <div className="chart-y">
              <span>{money(scaleMax)}</span>
              <span>{money(scaleMax * 0.75)}</span>
              <span>{money(scaleMax * 0.5)}</span>
              <span>{money(scaleMax * 0.25)}</span>
              <span>0</span>
            </div>
            <div className="chart-area">
              <div className="chart-grid-lines">
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
              <svg className="combo-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <motion.polyline
                  points={marginPoints}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="margin-axis"><span>{marginMax}%</span><span>0%</span></div>
              {chart.map((item, index) => (
                <div className="bar-group" key={item.period}>
                  <div className="bar-pair combo-bars">
                    <motion.span
                      className="revenue-bar revenue-bar-wide"
                      initial={{ height: 0 }}
                      animate={{ height: `${(item.netSales / chartMax) * 92}%` }}
                      transition={{ duration: 0.65, delay: index * 0.055, ease: [0.16, 1, 0.3, 1] }}
                    />
                    <span className="margin-dot" style={{ bottom: `${clamp((item.contributionMargin * 100) / marginMax, 0, 1) * 82 + 8}%` }}>
                      <i />
                    </span>
                    <div className="chart-tooltip">
                      <strong>{item.label}</strong>
                      <span>Gross Sales <b>{money(item.grossSales / 1_000_000)}</b></span>
                      <span>− Discount <b>{money(item.discounts / 1_000_000)}</b></span>
                      <span>− Refund <b>{money(item.returns / 1_000_000)}</b></span>
                      <span>= Net Sales <b>{money(item.netSales / 1_000_000)}</b></span>
                      <span>− COGS <b>{money(item.cogs / 1_000_000)}</b></span>
                      <span>− Selling costs <b>{money(item.sellingCosts / 1_000_000)}</b></span>
                      <span>Contribution Profit <b>{money(item.contributionProfit / 1_000_000)}</b></span>
                      <span>Contribution Margin <b>{(item.contributionMargin * 100).toFixed(1)}%</b></span>
                    </div>
                  </div>
                  <small>{item.label}</small>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="panel decision-panel">
          <div className="panel-heading">
            <div>
              <span>QUYẾT ĐỊNH ƯU TIÊN</span>
              <h2>Hôm nay nên làm gì?</h2>
            </div>
            <span className="count-badge">3 việc</span>
          </div>
          <div className="decision-list">
            <button onClick={() => onOpen(riskProduct, "insights")}>
              <span className="decision-rank rank-red">01</span>
              <div>
                <strong>Dừng quảng cáo {riskProduct.name}</strong>
                <p>Biên lợi nhuận {riskProduct.margin}% · Tồn {riskProduct.stockDays} ngày</p>
              </div>
              <span>→</span>
            </button>
            <button onClick={() => onOpen(growthProduct, "scenarios")}>
              <span className="decision-rank rank-green">02</span>
              <div>
                <strong>Tăng đầu tư {growthProduct.name}</strong>
                <p>Tăng trưởng +{growthProduct.growth}% · Biên {growthProduct.margin}%</p>
              </div>
              <span>→</span>
            </button>
            <button onClick={() => onOpen(inventoryProduct, "insights")}>
              <span className="decision-rank rank-orange">03</span>
              <div>
                <strong>Giảm tồn {inventoryProduct.name}</strong>
                <p>{inventoryProduct.stockDays} ngày tồn · Doanh thu đang giảm</p>
              </div>
              <span>→</span>
            </button>
          </div>
        </article>

        <article className="panel portfolio-panel decision-board-panel">
          <div className="panel-heading">
            <div>
              <span>SKU DECISION BOARD</span>
              <h2>Ưu tiên theo lợi nhuận × tồn kho × mùa vụ</h2>
            </div>
            <button className="text-button" onClick={() => onOpen(products[0], "products")}>
              Xem tất cả →
            </button>
          </div>
          <div className="decision-board">
            <div className="decision-board-head"><span>SKU</span><span>CM</span><span>WOS</span><span>Sell-through</span><span>Hành động</span></div>
            {[...products]
              .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0))
              .slice(0, 5)
              .map((product, index) => (
                <motion.button
                  key={product.id}
                  onClick={() => onOpen(product, "insights")}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.045 }}
                >
                  <span className="decision-product">
                    <i>{product.imageUrl ? <span className="thumb-photo" style={{ backgroundImage: `url(${product.imageUrl})` }} /> : product.name.slice(0, 1)}</i>
                    <b>{product.name}<small>{product.collection ?? product.category}</small></b>
                  </span>
                  <span className={product.margin < 0 ? "negative" : ""}>{product.margin}%</span>
                  <span>{product.weeksCover ?? (product.stockDays / 7).toFixed(1)}</span>
                  <span>{product.sellThrough ?? "—"}%</span>
                  <span className={`status-chip ${statusMeta[product.status].className}`}>{product.status}</span>
                </motion.button>
              ))}
          </div>
        </article>

        <article className="panel signal-panel">
          <div className="panel-heading">
            <div>
              <span>TÍN HIỆU THÁNG NÀY</span>
              <h2>{products.length} phát hiện được cập nhật</h2>
            </div>
            <button className="signal-inbox-button" onClick={onOpenInbox}>
              <BellRinging size={19} weight="duotone" /> Mở Action Inbox
            </button>
          </div>
          <div className="signal-highlight">
            <span className="priority-chip priority-green">Cơ hội tăng trưởng</span>
            <h3>{growthProduct.name}: tín hiệu tăng trưởng đáng kiểm tra.</h3>
            <p>
              Momentum {growthProduct.demandMomentum ?? growthProduct.growth}% và Contribution Margin{" "}
              {growthProduct.margin}%. Mức bằng chứng: {growthProduct.confidenceLabel ?? "Vừa"}.
            </p>
            <button onClick={() => onOpen(growthProduct, "insights")}>
              Xem bằng chứng & điều kiện <span>→</span>
            </button>
          </div>
          <div className="signal-stats">
            <div>
              <strong>{opportunityCount}</strong>
              <span>Cơ hội</span>
            </div>
            <div>
              <strong>{warningCount}</strong>
              <span>Cảnh báo</span>
            </div>
            <div>
              <strong>{Math.max(0, products.length - opportunityCount - warningCount)}</strong>
              <span>Cần theo dõi</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  change,
  tone,
  detail,
}: {
  label: string;
  value: string;
  change: string;
  tone: string;
  detail: string;
}) {
  const Icon = tone === "blue" ? ChartLineUp : tone === "violet" ? TrendUp : tone === "pink" ? SealCheck : Package;
  return (
    <article className={`kpi-card kpi-${tone}`}>
      <div className="kpi-top">
        <span>{label}</span>
        <i className="kpi-symbol"><Icon size={20} weight="duotone" /></i>
      </div>
      <strong>{value}</strong>
      <div className="kpi-bottom">
        <span>{change}</span>
        <small>{detail}</small>
      </div>
    </article>
  );
}

function Products({
  products,
  onOpen,
  onImageUpload,
}: {
  products: Product[];
  onOpen: (product: Product, destination: AppView) => void;
  onImageUpload: (productId: string, file?: File) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"Tất cả" | ProductStatus>("Tất cả");
  const [layout, setLayout] = useState<"grid" | "table">("grid");
  const filtered = products.filter(
    (product) =>
      (filter === "Tất cả" || product.status === filter) &&
      `${product.name} ${product.sku} ${product.category}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="page-kicker">DANH MỤC SẢN PHẨM</span>
          <h1>Mỗi sản phẩm, một quyết định rõ ràng.</h1>
          <p>
            So sánh sức khỏe kinh doanh và hành động ưu tiên theo từng SKU.
          </p>
        </div>
        <div className="page-summary-chip">
          <strong>{products.length}</strong>
          <span>Sản phẩm đã phân tích</span>
        </div>
      </div>

      <div className="product-toolbar">
        <label className="search-box">
          <span><MagnifyingGlass size={18} weight="duotone" /></span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm tên, SKU hoặc danh mục…"
          />
        </label>
        <div className="filter-chips">
          {[
            "Tất cả",
            "Phát triển",
            "Duy trì",
            "Đẩy bán",
            "Xả tồn",
            "Xem xét dừng",
          ].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item as "Tất cả" | ProductStatus)}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="layout-toggle">
          <button
            className={layout === "grid" ? "active" : ""}
            onClick={() => setLayout("grid")}
            aria-label="Hiển thị dạng thẻ"
          >
            ▦
          </button>
          <button
            className={layout === "table" ? "active" : ""}
            onClick={() => setLayout("table")}
            aria-label="Hiển thị dạng bảng"
          >
            ≡
          </button>
        </div>
      </div>

      {layout === "grid" ? (
        <div className="product-grid">
          {filtered.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              onOpen={onOpen}
              onImageUpload={onImageUpload}
            />
          ))}
        </div>
      ) : (
        <div className="product-table-wrap">
          <table className="product-table">
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Phân loại</th>
                <th>Doanh thu</th>
                <th>Lợi nhuận</th>
                <th>Biên LN</th>
                <th>Tồn kho</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((product, index) => (
                <tr key={product.id}>
                  <td>
                    <span className={`table-thumb visual-${index % 6}`}>
                      {product.imageUrl ? <span className="thumb-photo" style={{ backgroundImage: `url(${product.imageUrl})` }} /> : product.name.slice(0, 1)}
                    </span>
                    <div>
                      <strong>{product.name}</strong>
                      <small>
                        {product.sku} · {product.category}
                      </small>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`status-chip ${statusMeta[product.status].className}`}
                    >
                      {product.status}
                    </span>
                  </td>
                  <td>{money(product.revenue)}</td>
                  <td className={product.profit < 0 ? "negative" : ""}>
                    {money(product.profit)}
                  </td>
                  <td>{product.margin}%</td>
                  <td>{product.stockDays} ngày</td>
                  <td>
                    <button onClick={() => onOpen(product, "insights")}>
                      Phân tích →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!filtered.length && (
        <div className="empty-state">
          <span>⌕</span>
          <h3>Chưa tìm thấy sản phẩm phù hợp</h3>
          <p>Hãy thử từ khóa hoặc bộ lọc khác.</p>
        </div>
      )}
    </div>
  );
}

function ProductCard({
  product,
  index,
  onOpen,
  onImageUpload,
}: {
  product: Product;
  index: number;
  onOpen: (product: Product, destination: AppView) => void;
  onImageUpload: (productId: string, file?: File) => void;
}) {
  const meta = statusMeta[product.status];
  return (
    <motion.article
      className="product-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay: Math.min(index, 7) * 0.045, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className={`product-visual visual-${index % 6}`}>
        <div className="visual-pattern" />
        {product.imageUrl && (
          <span
            className="product-photo"
            role="img"
            aria-label={`Ảnh ${product.name}`}
            style={{ backgroundImage: `url(${product.imageUrl})` }}
          />
        )}
        <span className={`status-chip ${meta.className}`}>{product.status}</span>
        {!product.imageUrl && <TShirt className="product-fashion-icon" size={52} weight="duotone" />}
        <div className="visual-category">{product.category}</div>
        <label className="product-image-upload" title={`Thêm ảnh cho ${product.name}`}>
          <ImageSquare size={17} weight="duotone" />
          <span>{product.imageUrl ? "Đổi ảnh" : "Thêm ảnh"}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => onImageUpload(product.id, event.target.files?.[0])}
          />
        </label>
      </div>
      <div className="product-card-body">
        <small>
          {product.sku} · {product.category}
        </small>
        <h3>{product.name}</h3>
        <div className="product-primary-metrics">
          <div>
            <span>Doanh thu</span>
            <strong>{money(product.revenue)}</strong>
          </div>
          <div>
            <span>Lợi nhuận</span>
            <strong className={product.profit < 0 ? "negative" : ""}>
              {money(product.profit)}
            </strong>
          </div>
        </div>
        <div className="product-secondary-metrics">
          <div>
            <span>Biên LN</span>
            <strong>{product.margin}%</strong>
          </div>
          <div>
            <span>WOS</span>
            <strong>{product.weeksCover ?? (product.stockDays / 7).toFixed(1)} tuần</strong>
          </div>
          <div className="card-trend">
            <span>Xu hướng</span>
            <strong className={product.growth < 0 ? "negative" : "positive"}>
              {product.growth > 0 ? "+" : ""}
              {product.growth}%
            </strong>
          </div>
        </div>
        <SparkBars values={product.spark} />
        <div className="product-card-actions">
          <button
            className="button button-secondary"
            onClick={() => onOpen(product, "insights")}
          >
            Xem phân tích
          </button>
          <button
            className="button button-icon"
            onClick={() => onOpen(product, "scenarios")}
            aria-label={`Mở What-if cho ${product.name}`}
          >
            ↗
          </button>
        </div>
      </div>
    </motion.article>
  );
}

function Insights({
  products,
  selected,
  onSelect,
  onScenario,
}: {
  products: Product[];
  selected: Product;
  onSelect: (id: string) => void;
  onScenario: () => void;
}) {
  const sorted = [...products].sort((a, b) => {
    const rank: Record<ProductStatus, number> = {
      "Xem xét dừng": 0,
      "Xả tồn": 1,
      "Đẩy bán": 2,
      "Phát triển": 3,
      "Duy trì": 4,
      "Cần thêm dữ liệu": 5,
    };
    return (
      rank[a.status] - rank[b.status] ||
      (b.priorityScore ?? 0) - (a.priorityScore ?? 0)
    );
  });
  const confidence = selected.confidence ?? (selected.status === "Cần thêm dữ liệu" ? 48 : 72);
  const actionCount = products.filter((product) => product.status !== "Duy trì").length;
  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="page-kicker">INSIGHT CENTER</span>
          <h1>Phát hiện, bằng chứng và điều kiện hành động.</h1>
          <p>
            Không kết luận nhân quả; mọi nhãn đều có thể truy ngược về KPI và policy.
          </p>
        </div>
        <div className="insight-summary">
          <Sparkle size={25} weight="duotone" />
          <div>
            <strong>{actionCount} phát hiện cần chú ý</strong>
            <small>Xếp theo tác động × mức bằng chứng</small>
          </div>
        </div>
      </div>

      <div className="insight-layout">
        <aside className="insight-list">
          <div className="insight-list-top">
            <strong>Ưu tiên theo tác động</strong>
            <span>{sorted.length} sản phẩm</span>
          </div>
          {sorted.map((product) => (
            <button
              className={selected.id === product.id ? "active" : ""}
              onClick={() => onSelect(product.id)}
              key={product.id}
            >
              <div className="insight-list-meta">
                <span
                  className={`priority-dot ${statusMeta[product.status].className}`}
                />
                <small>{statusMeta[product.status].priority}</small>
                <time>Hôm nay</time>
              </div>
              <strong>{product.name}</strong>
              <p>{product.insight}</p>
              <div className="insight-mini-metrics">
                <span>
                  {product.growth > 0 ? "↑" : "↓"} {Math.abs(product.growth)}%
                </span>
                <span>Biên {product.margin}%</span>
                <span>Tồn {product.stockDays} ngày</span>
              </div>
            </button>
          ))}
        </aside>

        <article className="insight-detail">
          <header>
            <div>
              <span
                className={`status-chip ${statusMeta[selected.status].className}`}
              >
                {statusMeta[selected.status].priority}
              </span>
              <span className="confidence" title="Đây là mức bằng chứng tổng hợp, không phải xác suất khuyến nghị đúng.">
                Mức bằng chứng <strong>{selected.confidenceLabel ?? `${confidence}/100`}</strong>
              </span>
            </div>
            <small>
              {selected.sku} · {selected.category}
            </small>
          </header>
          <div className="insight-hero">
            <span className="story-label">TÍN HIỆU CHÍNH · {selected.status}</span>
            <h2>
              {selected.status === "Phát triển"
                ? `${selected.name} vượt chuẩn danh mục về lợi nhuận và động lực nhu cầu.`
                : selected.status === "Xem xét dừng"
                  ? `${selected.name} chưa vượt qua điều kiện an toàn contribution.`
                  : selected.status === "Xả tồn"
                    ? `${selected.name} có rủi ro tồn kho khi bước vào cuối hoặc ngoài mùa.`
                    : `${selected.name} được xếp theo vị trí tương đối trong danh mục.`}
            </h2>
            <p>{selected.statusReason ?? selected.insight}</p>
          </div>

          <div className="evidence-grid">
            <div>
              <span>Net Sales</span>
              <strong>{money(selected.revenue)}</strong>
              <small className={selected.growth < 0 ? "negative" : "positive"}>
                Momentum {selected.demandMomentum ?? selected.growth}% · MoM {selected.growth}%
              </small>
            </div>
            <div>
              <span>Lợi nhuận đóng góp</span>
              <strong className={selected.profit < 0 ? "negative" : ""}>
                {money(selected.profit)}
              </strong>
              <small>Contribution Margin {selected.margin}%</small>
            </div>
            <div>
              <span>Tồn kho</span>
              <strong>{selected.weeksCover ?? (selected.stockDays / 7).toFixed(1)} WOS</strong>
              <small>Sell-through {selected.sellThrough ?? "N/A"}% · GMROI {selected.gmroi ?? "N/A"}</small>
            </div>
            <div>
              <span>Tỷ lệ hoàn</span>
              <strong>{selected.returnRate}%</strong>
              <small>95% Wilson CI {selected.returnRateInterval?.low ?? "—"}–{selected.returnRateInterval?.high ?? "—"}%</small>
            </div>
          </div>

          <section className="narrative">
            <div className="narrative-step">
              <span>01</span>
              <div>
                <small>OBSERVATION</small>
                <h3>Số liệu quan sát</h3>
                <p>{selected.insight}</p>
              </div>
            </div>
            <div className="narrative-step">
              <span>02</span>
              <div>
                <small>DECISION RULE</small>
                <h3>Policy nào được kích hoạt?</h3>
                <p>{selected.statusReason ?? "So sánh robust với median/MAD của danh mục và kiểm tra safety gates."}</p>
              </div>
            </div>
            <div className="narrative-step narrative-action">
              <span>03</span>
              <div>
                <small>CONTROLLED ACTION</small>
                <h3>Hành động có điều kiện</h3>
                <p>{selected.recommendation}</p>
                <div className="action-meta">
                  <span>Điểm ưu tiên: <b>{selected.priorityScore ?? "—"}/100</b></span>
                  <span>Đánh giá lại: <b>7–14 ngày</b></span>
                </div>
              </div>
            </div>
          </section>

          <footer className="insight-footer">
            <div className="keyword-row">
              <span>#{selected.status.toLowerCase().replaceAll(" ", "_")}</span>
              <span>#{selected.stockDays > 60 ? "tồn_kho_cao" : "tồn_kho_an_toàn"}</span>
              <span>#{selected.margin < 12 ? "biên_thấp" : "biên_tốt"}</span>
            </div>
            <button className="button button-primary" onClick={onScenario}>
              Thử kịch bản What-if →
            </button>
          </footer>
          <p className="method-note">
            <em>
              Lưu ý: Policy so sánh SKU với chính danh mục của shop. “Xem xét dừng”
              là tín hiệu cần thẩm tra, không phải kết luận nhân quả hay dự báo thị trường.
            </em>
          </p>
        </article>
      </div>
    </div>
  );
}

function Scenarios({
  products,
  selected,
  onSelect,
  onReport,
}: {
  products: Product[];
  selected: Product;
  onSelect: (id: string) => void;
  onReport: () => void;
}) {
  const scenarioProduct = useMemo<ProductAnalytics>(() => {
    if (selected.unitEconomics) return selected as ProductAnalytics;
    const listPrice = (selected.revenue * 1_000_000) / Math.max(selected.units, 1);
    const baselineProfit = (selected.profit * 1_000_000) / Math.max(selected.units, 1);
    return {
      ...selected,
      brand: selected.brand ?? "Demo",
      collection: selected.collection ?? "Core",
      season: selected.season ?? "CORE",
      seasonPhase: selected.seasonPhase ?? "core",
      launchDate: selected.launchDate ?? "",
      imageUrl: selected.imageUrl ?? "",
      colorFamily: selected.colorFamily ?? "",
      sizeRange: selected.sizeRange ?? "",
      leadTimeDays: selected.leadTimeDays ?? 0,
      grossRevenue: selected.revenue,
      discountRate: 0,
      inventoryUnits: selected.inventoryUnits ?? selected.units,
      inventoryCost: selected.inventoryCost ?? 0,
      weeksCover: selected.weeksCover ?? selected.stockDays / 7,
      sellThrough: selected.sellThrough ?? null,
      gmroi: selected.gmroi ?? null,
      demandMomentum: selected.demandMomentum ?? selected.growth,
      returnRateInterval: selected.returnRateInterval ?? { low: 0, high: 100 },
      statusReason: selected.statusReason ?? "Fallback demo",
      priorityScore: 50,
      confidence: 60,
      confidenceLabel: "Vừa",
      historyPeriods: 1,
      scoreBreakdown: selected.scoreBreakdown ?? {
        profitQuality: 50,
        momentum: 50,
        inventoryEfficiency: 50,
        returnControl: 50,
      },
      unitEconomics: {
        listPrice,
        netPrice: listPrice,
        cogsPerUnit: Math.max(0, listPrice - baselineProfit),
        feeRate: 0,
        platformFeeRate: 0,
        paymentFeeRate: 0,
        affiliateFeeRate: 0,
        adCostPerUnit: 0,
        shippingPerUnit: 0,
        packagingPerUnit: 0,
        variableCostPerUnit: 0,
        discountRate: 0,
        refundRate: 0,
        elasticity: -1.2,
        elasticitySource: "prior",
        elasticityRSquared: null,
        elasticityObservations: 0,
      },
    };
  }, [selected]);
  const baselineDiscount = selected.discountRate ?? scenarioProduct.unitEconomics.discountRate * 100;
  const baselineAdPerOrder = scenarioProduct.unitEconomics.adCostPerUnit / 1_000;
  const [priceChange, setPriceChange] = useState(0);
  const [discount, setDiscount] = useState(baselineDiscount);
  const [adPerOrder, setAdPerOrder] = useState(baselineAdPerOrder);
  const [returnRate, setReturnRate] = useState(selected.returnRate);
  const [demandElasticity, setDemandElasticity] = useState(scenarioProduct.unitEconomics.elasticity);
  const [demandLift, setDemandLift] = useState(0);

  const result = useMemo(() => {
    return simulateUnitEconomics(scenarioProduct, {
      priceChange,
      discount,
      adPerOrder,
      returnRate,
      demandElasticity,
      demandLift,
      inventoryCap: Math.max(scenarioProduct.inventoryUnits, scenarioProduct.units),
    });
  }, [scenarioProduct, priceChange, discount, adPerOrder, returnRate, demandElasticity, demandLift]);

  const positive = result.totalContribution >= selected.profit * 1_000_000;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="page-kicker">WHAT-IF SIMULATOR</span>
          <h1>Mô phỏng giá, nhu cầu, hoàn hàng và giới hạn tồn kho.</h1>
          <p>
            Điều chỉnh các giả định để nhìn tác động lên lợi nhuận trước khi hành động.
          </p>
        </div>
        <div className="scenario-caveat">
          <span>i</span>
          <p>
            Kết quả là sensitivity range, không phải dự báo chắc chắn.
          </p>
        </div>
      </div>

      <div className="scenario-product-picker">
        <label>
          Sản phẩm đang mô phỏng
          <select value={selected.id} onChange={(event) => onSelect(event.target.value)}>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} · {product.sku}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span className={`status-chip ${statusMeta[selected.status].className}`}>
            {selected.status}
          </span>
          <span>Giá niêm yết ≈ {number(scenarioProduct.unitEconomics.listPrice)}đ</span>
          <span>{number(selected.units)} đơn vị/tháng</span>
        </div>
      </div>

      <div className="scenario-layout">
        <section className="scenario-controls panel">
          <div className="panel-heading">
            <div>
              <span>GIẢ ĐỊNH KỊCH BẢN</span>
              <h2>Điều chỉnh biến số</h2>
            </div>
            <button
              className="text-button"
              onClick={() => {
                setPriceChange(0);
                setDiscount(baselineDiscount);
                setAdPerOrder(baselineAdPerOrder);
                setReturnRate(selected.returnRate);
                setDemandElasticity(scenarioProduct.unitEconomics.elasticity);
                setDemandLift(0);
              }}
            >
              Đặt lại
            </button>
          </div>
          <SliderControl
            label="Thay đổi giá bán"
            value={priceChange}
            min={-20}
            max={20}
            step={1}
            suffix="%"
            onChange={setPriceChange}
            hint={`Giá mới: ${number(result.newPrice)}đ`}
          />
          <SliderControl
            label="Mức giảm giá"
            value={discount}
            min={0}
            max={35}
            step={1}
            suffix="%"
            onChange={setDiscount}
            hint={`Giảm ${number(result.newPrice * (discount / 100))}đ mỗi sản phẩm`}
          />
          <SliderControl
            label="Quảng cáo mỗi đơn"
            value={adPerOrder}
            min={0}
            max={25}
            step={1}
            suffix="K"
            onChange={setAdPerOrder}
            hint="Chi phí biến đổi theo từng đơn"
          />
          <SliderControl
            label="Tỷ lệ hoàn dự kiến"
            value={returnRate}
            min={0}
            max={15}
            step={0.5}
            suffix="%"
            onChange={setReturnRate}
            hint={`Hiện tại: ${selected.returnRate}%`}
          />
          <SliderControl
            label="Độ co giãn theo giá"
            value={demandElasticity}
            min={-2.5}
            max={-0.3}
            step={0.1}
            suffix=""
            onChange={setDemandElasticity}
            hint={scenarioProduct.unitEconomics.elasticitySource === "estimated"
              ? `Ước lượng từ ${scenarioProduct.unitEconomics.elasticityObservations} kỳ · R² ${scenarioProduct.unitEconomics.elasticityRSquared?.toFixed(2)}`
              : "Prior có thể chỉnh; chưa đủ dữ liệu để hiệu chỉnh theo SKU"}
          />
          <SliderControl
            label="Nhu cầu / mùa vụ ngoài tác động giá"
            value={demandLift}
            min={-30}
            max={40}
            step={2}
            suffix="%"
            onChange={setDemandLift}
            hint={`Season: ${selected.season ?? "CORE"} · Phase: ${selected.seasonPhase ?? "core"}`}
          />
          <div className="quick-scenarios">
            <span>Kịch bản nhanh</span>
            <button
              onClick={() => {
                setPriceChange(0);
                setDiscount(Math.min(25, baselineDiscount + 8));
                setAdPerOrder(Math.max(0, baselineAdPerOrder * 0.7));
                setDemandLift(15);
              }}
            >
              Xả tồn an toàn
            </button>
            <button
              onClick={() => {
                setPriceChange(5);
                setDiscount(Math.max(0, baselineDiscount - 2));
                setAdPerOrder(baselineAdPerOrder * 1.15);
                setDemandLift(10);
              }}
            >
              Tăng trưởng có lãi
            </button>
          </div>
        </section>

        <section className="scenario-results">
          <div className={`scenario-verdict ${positive ? "positive" : "negative"}`}>
            <span className="verdict-icon">{positive ? "↗" : "↘"}</span>
            <div>
              <small>KẾT LUẬN KỊCH BẢN</small>
              <h2>
                {positive
                  ? "Kịch bản giúp tăng lợi nhuận."
                  : result.contributionMargin > 0
                    ? "Kịch bản vẫn có lãi nhưng kém hơn hiện tại."
                    : "Kịch bản tạo lợi nhuận âm."}
              </h2>
              <p>
                Khoảng sản lượng sensitivity là {number(result.projectedUnitsLow)}–{number(result.projectedUnitsHigh)}
                đơn vị; điểm cơ sở {number(result.projectedUnits)} đơn vị và Contribution Profit{" "}
                {money(result.totalContribution / 1_000_000)}.
              </p>
            </div>
          </div>
          <div className="result-grid">
            <ResultCard
              label="Lợi nhuận / sản phẩm"
              value={`${number(result.contributionPerUnit)}đ`}
              change={`${result.contributionDeltaPerUnit >= 0 ? "+" : ""}${number(result.contributionDeltaPerUnit)}đ`}
              positive={result.contributionDeltaPerUnit >= 0}
            />
            <ResultCard
              label="Biên lợi nhuận mới"
              value={`${result.contributionMargin.toFixed(1).replace(".", ",")}%`}
              change={`${(result.contributionMargin - selected.margin).toFixed(1)} điểm`}
              positive={result.contributionMargin >= selected.margin}
            />
            <ResultCard
              label="Giá hòa vốn"
              value={`${number(result.breakEvenPrice)}đ`}
              change="Không thấp hơn mức này"
              neutral
            />
            <ResultCard
              label="Giảm tối đa an toàn"
              value={`${result.maxSafeDiscount.toFixed(1).replace(".", ",")}%`}
              change="Trước khi lợi nhuận về 0"
              neutral
            />
          </div>
          <div className="scenario-story panel">
            <div className="panel-heading">
              <div>
                <span>DATA STORY CỦA KỊCH BẢN</span>
                <h2>Nếu làm vậy, điều gì xảy ra?</h2>
              </div>
              <span className="confidence">
                Unit economics <strong>Có thể kiểm tra</strong>
              </span>
            </div>
            <div className="scenario-story-grid">
              <div>
                <span>01 · THAY ĐỔI</span>
                <p>
                  Giá {priceChange >= 0 ? "tăng" : "giảm"} {Math.abs(priceChange)}%,
                  giảm giá {discount}%, quảng cáo {adPerOrder}K/đơn, elasticity {demandElasticity.toFixed(1)}
                  và nhu cầu/mùa vụ {demandLift >= 0 ? "+" : ""}{demandLift}%.
                </p>
              </div>
              <div>
                <span>02 · TÁC ĐỘNG</span>
                <p>
                  Lợi nhuận mỗi sản phẩm còn {number(result.contributionPerUnit)}đ, biên
                  đạt {result.contributionMargin.toFixed(1)}% và sản lượng giả định
                  thay đổi {signedPercent(result.unitMultiplier - 1)}.
                </p>
              </div>
              <div>
                <span>03 · ĐIỀU KIỆN</span>
                <p>
                  Cần bán{" "}
                  {Number.isFinite(result.unitsToPreserve)
                    ? number(result.unitsToPreserve)
                    : "không thể xác định"}{" "}
                  sản phẩm để giữ tổng lợi nhuận hiện tại.
                </p>
              </div>
            </div>
            <div className="scenario-recommendation">
              <span>Khuyến nghị PromoLens</span>
              <p>
                {result.contributionMargin < 0
                  ? "Không nên áp dụng. Hãy giảm mức khuyến mãi hoặc chi phí quảng cáo trước khi triển khai."
                  : result.contributionMargin < 12
                    ? "Chỉ nên thử nghiệm trên một nhóm nhỏ và đặt ngưỡng dừng khi biên dưới 10%."
                    : "Có thể thử nghiệm trong 14 ngày, theo dõi lợi nhuận đóng góp thay vì chỉ nhìn doanh thu."}
              </p>
              <button className="button button-primary" onClick={onReport}>
                Thêm vào Decision Brief →
              </button>
            </div>
          </div>
          <p className="scenario-model-note">
            <strong>Phương pháp:</strong> cầu co giãn hằng số Q₁ = Q₀ × (P₁/P₀)<sup>ε</sup>,
            cộng điều chỉnh nhu cầu/mùa vụ do người dùng nhập và giới hạn bởi tồn khả dụng.
            Quảng cáo chỉ được tính là chi phí nếu chưa có dữ liệu hiệu chỉnh uplift; range dùng ε −0,8 đến −1,8.
          </p>
        </section>
      </div>
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  suffix,
  hint,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  hint: string;
  onChange: (value: number) => void;
}) {
  const percentage = ((value - min) / (max - min)) * 100;
  return (
    <label className="slider-control">
      <div>
        <span>{label}</span>
        <strong>
          {value > 0 && min < 0 ? "+" : ""}
          {String(value).replace(".", ",")}
          {suffix}
        </strong>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--range-progress": `${percentage}%` } as CSSProperties}
      />
      <small>{hint}</small>
    </label>
  );
}

function ResultCard({
  label,
  value,
  change,
  positive = false,
  neutral = false,
}: {
  label: string;
  value: string;
  change: string;
  positive?: boolean;
  neutral?: boolean;
}) {
  return (
    <article className="result-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small className={neutral ? "" : positive ? "positive" : "negative"}>
        {change}
      </small>
    </article>
  );
}

function Reports({
  products,
  totals,
  period,
  dataHealth,
  datasetName,
  methodology,
}: {
  products: Product[];
  totals: {
    revenue: number;
    grossRevenue: number;
    profit: number;
    margin: number;
    units: number;
    returnRate: number;
    changes: {
      netSales: number;
      contributionProfit: number;
      contributionMargin: number;
      returnRate: number;
    };
  };
  period: string;
  dataHealth: DatasetAnalysis["dataHealth"];
  datasetName: string;
  methodology: DatasetAnalysis["methodology"];
}) {
  const top = [...products].sort((a, b) => (b.demandMomentum ?? b.growth) - (a.demandMomentum ?? a.growth))[0];
  const risk = [...products].sort((a, b) => a.margin - b.margin)[0];
  const inventory = [...products].sort((a, b) => b.stockDays - a.stockDays)[0];
  const [actions, setActions] = useState([false, false, true, false]);
  function toggleAction(index: number) {
    setActions((current) =>
      current.map((value, itemIndex) => (itemIndex === index ? !value : value)),
    );
  }
  return (
    <div className="page report-page">
      <div className="page-heading no-print">
        <div>
          <span className="page-kicker">DECISION BRIEF</span>
          <h1>Báo cáo gọn để đi đến hành động.</h1>
          <p>
            Tóm tắt điều hành một trang, sẵn sàng in hoặc lưu thành PDF.
          </p>
        </div>
        <div className="report-actions">
          <button className="button button-secondary" onClick={() => window.print()}>
            Xem bản in
          </button>
          <button className="button button-primary" onClick={() => window.print()}>
            ↓ Tải Decision Brief
          </button>
        </div>
      </div>

      <section className="methodology-card no-print">
        <div>
          <span className="page-kicker">METHODOLOGY · {methodology.policyVersion}</span>
          <h2>Chuẩn chỉ số và giới hạn sử dụng</h2>
          <p>
            KPI tài chính và tồn kho theo định nghĩa kế toán quản trị/retail analytics;
            nhãn hành động là policy so sánh nội bộ theo median/MAD, không phải chuẩn bắt buộc cho mọi shop.
          </p>
        </div>
        <div className="methodology-links">
          <a href="https://docs.oracle.com/cd/E69213_01/pdf/1602/html/user_guide/metrics_list_apx.htm" target="_blank" rel="noreferrer">Oracle Retail · Sell-through & inventory metrics ↗</a>
          <a href="https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin" target="_blank" rel="noreferrer">OpenStax · Contribution Margin ↗</a>
          <a href="https://www.tandfonline.com/doi/full/10.1080/09296174.2013.799918" target="_blank" rel="noreferrer">Wilson interval evaluation ↗</a>
          <a href="https://otexts.com/fpp3/" target="_blank" rel="noreferrer">Forecasting: Principles & Practice ↗</a>
          <a href="https://www.anderson.ucla.edu/faculty_pages/felipe.caro/papers/pdf_FC15.pdf" target="_blank" rel="noreferrer">Fashion clearance pricing research ↗</a>
        </div>
      </section>

      <article className="decision-brief">
        <header className="brief-header">
          <Brand />
          <div>
            <span>DECISION BRIEF</span>
            <strong>{datasetName} · Kỳ {period}</strong>
          </div>
        </header>
        <section className="brief-title">
          <div>
            <span>BÁO CÁO ĐIỀU HÀNH</span>
            <h1>{products.filter((product) => product.status === "Phát triển").length} cơ hội phát triển · {products.filter((product) => ["Xả tồn", "Xem xét dừng", "Đẩy bán"].includes(product.status)).length} SKU cần hành động.</h1>
            <p>
              PromoLens đã phân tích {products.length} SKU từ dữ liệu doanh thu,
              chi phí, hoàn hàng và tồn kho.
            </p>
          </div>
          <div className="brief-score">
            <span>{dataHealth.score}</span>
            <strong>Data Health</strong>
            <small>{dataHealth.label}</small>
          </div>
        </section>
        <section className="brief-kpis">
          <div>
            <span>Doanh thu</span>
            <strong>{money(totals.revenue)}</strong>
            <small>{signedPercent(totals.changes.netSales)} so với kỳ trước</small>
          </div>
          <div>
            <span>Lợi nhuận đóng góp</span>
            <strong>{money(totals.profit)}</strong>
            <small>{signedPercent(totals.changes.contributionProfit)} so với kỳ trước</small>
          </div>
          <div>
            <span>Biên lợi nhuận</span>
            <strong>{totals.margin.toFixed(1)}%</strong>
            <small>{signedPoints(totals.changes.contributionMargin)} so với kỳ trước</small>
          </div>
          <div>
            <span>Tỷ lệ hoàn</span>
            <strong>{totals.returnRate.toFixed(1)}%</strong>
            <small>{signedPoints(totals.changes.returnRate)} so với kỳ trước</small>
          </div>
        </section>
        <section className="brief-body">
          <div className="brief-findings">
            <h2>Ba phát hiện quan trọng</h2>
            <article>
              <span className="brief-rank rank-green">01</span>
              <div>
                <strong>Phát triển {top.name}</strong>
                <p>
                  Momentum {top.demandMomentum ?? top.growth}% và Contribution Margin {top.margin}%.
                  {" "}{top.statusReason}
                </p>
              </div>
            </article>
            <article>
              <span className="brief-rank rank-red">02</span>
              <div>
                <strong>Xem xét dừng {risk.name}</strong>
                <p>
                  Contribution Margin {risk.margin}%, WOS {risk.weeksCover ?? (risk.stockDays / 7).toFixed(1)}.
                  {" "}{risk.statusReason}
                </p>
              </div>
            </article>
            <article>
              <span className="brief-rank rank-orange">03</span>
              <div>
                <strong>Giải phóng tồn {inventory.name}</strong>
                <p>
                  WOS {inventory.weeksCover ?? (inventory.stockDays / 7).toFixed(1)} và sell-through {inventory.sellThrough ?? "N/A"}%.
                </p>
              </div>
            </article>
          </div>
          <div className="brief-portfolio">
            <h2>Danh mục hành động</h2>
            <div className="brief-status-list">
              {(
                [
                  "Phát triển",
                  "Duy trì",
                  "Đẩy bán",
                  "Xả tồn",
                  "Xem xét dừng",
                ] as ProductStatus[]
              ).map((status) => (
                <div key={status}>
                  <span className={`status-dot ${statusMeta[status].className}`} />
                  <strong>{status}</strong>
                  <b>{products.filter((product) => product.status === status).length}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="brief-actions">
          <div className="brief-section-title">
            <h2>Kế hoạch 30 ngày</h2>
            <span>Ưu tiên theo tác động × mức khẩn cấp</span>
          </div>
          {[
            `Dừng quảng cáo ${risk.name} và kiểm tra nguyên nhân hoàn hàng`,
            `Thử tăng trưởng theo bước nhỏ cho ${top.name}; giữ CM không dưới mức hiện tại`,
            `Thử markdown hai bước cho ${inventory.name}; đánh giá lại sau 7 ngày`,
            "Theo dõi biên lợi nhuận đóng góp hằng tuần",
          ].map((action, index) => (
            <label key={action}>
              <button
                className={actions[index] ? "checked" : ""}
                onClick={() => toggleAction(index)}
                aria-label={
                  actions[index] ? "Đánh dấu chưa hoàn thành" : "Đánh dấu hoàn thành"
                }
              >
                {actions[index] ? "✓" : ""}
              </button>
              <span>
                <strong>{action}</strong>
                <small>
                  {index === 0
                    ? "Chủ shop · Hôm nay"
                    : index === 1
                      ? "Marketing · Trong 3 ngày"
                      : index === 2
                        ? "Vận hành · Trong 7 ngày"
                        : "Tài chính · Mỗi thứ Hai"}
                </small>
              </span>
              <b>{index < 2 ? "P0" : "P1"}</b>
            </label>
          ))}
        </section>
        <footer className="brief-footer">
          <div className="keyword-row">
            <span>#tăng_trưởng_có_lãi</span>
            <span>#xử_lý_tồn_kho</span>
            <span>#giảm_chi_phí</span>
            <span>#30_ngày</span>
          </div>
          <p>
            Tạo bởi PromoLens · {methodology.policyVersion} · From Data to Action. ·{" "}
            {new Date().toLocaleDateString("vi-VN")}
          </p>
        </footer>
      </article>
    </div>
  );
}

export default function PromoLensApp({
  initialAnalysis,
}: {
  initialAnalysis: DatasetAnalysis;
}) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [screen, setScreen] = useState<"landing" | "login" | "app">("landing");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const saved = localStorage.getItem("promolens-theme") as Theme | null;
      if (saved === "light" || saved === "dark") setTheme(saved);
      if (
        window.location.hash === "#demo" &&
        sessionStorage.getItem("promolens-demo-session")
      ) {
        setScreen("app");
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("promolens-theme", theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }

  let content;
  if (screen === "login") {
    content = (
      <Login
        theme={theme}
        onToggleTheme={toggleTheme}
        onBack={() => setScreen("landing")}
        onSuccess={() => {
          window.location.hash = "demo";
          setScreen("app");
        }}
      />
    );
  } else if (screen === "app") {
    content = (
      <AppShell
        theme={theme}
        onToggleTheme={toggleTheme}
        initialAnalysis={initialAnalysis}
        onLogout={() => {
          sessionStorage.removeItem("promolens-demo-session");
          window.location.hash = "";
          setScreen("landing");
        }}
      />
    );
  } else {
    content = (
      <Landing
        theme={theme}
        onToggleTheme={toggleTheme}
        onStart={() => setScreen("login")}
      />
    );
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={screen}
        className="screen-motion"
        initial={{ opacity: 0, scale: 0.995 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.005 }}
        transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
      >
        {content}
      </motion.div>
    </AnimatePresence>
  );
}
