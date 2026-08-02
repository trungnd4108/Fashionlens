"use client";

import { useCallback, useRef, useState } from "react";
import DashboardOverview, { type ExecutiveKPIs } from "@/components/DashboardOverview";
import DecisionBrief from "@/components/DecisionBrief";
import WhatIfSimulator from "@/components/WhatIfSimulator";
import { calculateBusinessKPIs } from "@/utils/financeLogic";

type CsvRow = Record<string, string>;
type AppScreen = "upload" | "ready";

const REQUIRED_HEADER_GROUPS = [
  ["gross_revenue", "gross_sales"],
  ["cogs", "cost_of_goods_sold"],
  ["units_sold"],
];

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

function detectDelimiter(source: string) {
  const firstLine = source.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  return semicolons > commas ? ";" : ",";
}

/** Handles quoted values, escaped quotes and line breaks inside a quoted cell. */
function parseCsvText(source: string): CsvRow[] {
  const delimiter = detectDelimiter(source);
  const table: string[][] = [];
  let row: string[] = [];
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
      continue;
    }

    if (character === '"') {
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
  if (table.length < 2) return [];

  const headers = table[0].map(normalizeHeader);
  return table.slice(1).flatMap((values) => {
    const item = Object.fromEntries(
      headers.map((header, index) => [header, values[index]?.trim() ?? ""]),
    );
    return Object.values(item).some(Boolean) ? [item] : [];
  });
}

function validateCsvRows(rows: CsvRow[]) {
  if (rows.length === 0) {
    return "Không tìm thấy dòng dữ liệu hợp lệ. Hãy kiểm tra lại tệp CSV.";
  }

  const headers = new Set(Object.keys(rows[0]));
  const isValid = REQUIRED_HEADER_GROUPS.every((group) => group.some((header) => headers.has(header)));

  if (!isValid) {
    return "Tệp cần có tối thiểu: gross_revenue (hoặc gross_sales), cogs và units_sold.";
  }

  return null;
}

function UploadScreen({
  onFile,
  error,
  processing,
}: {
  onFile: (file: File) => void;
  error: string | null;
  processing: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const chooseFile = () => inputRef.current?.click();

  return (
    <section className="main-app-fade-in relative isolate overflow-hidden mx-auto w-full max-w-3xl rounded-[32px] border border-white/[0.06] bg-[#050506] p-5 text-[#EDEDEF] shadow-[inset_0_1px_0_rgba(255,255,255,0.055),0_30px_100px_rgba(0,0,0,0.6)] sm:p-8">
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-60"
        style={{
          background:
            "radial-gradient(circle at 75% 0%, rgba(94,106,210,0.28), transparent 33%), radial-gradient(circle at 0% 100%, rgba(46,208,191,0.08), transparent 28%)",
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-[#8791F2]/20 bg-[#5E6AD2]/12 text-lg font-semibold text-[#C3C7FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.11),0_0_28px_rgba(94,106,210,0.22)]">
          P
        </div>
        <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.19em] text-white/42">
          PromoLens · Data to decision
        </p>
        <h1 className="mt-3 text-[clamp(2rem,5vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.065em] text-[#EDEDEF]">
          Bắt đầu từ dữ liệu bán hàng.
        </h1>
        <p className="mt-4 text-sm leading-6 text-white/44">
          Tải tệp CSV để chuyển doanh thu, chi phí, hoàn hàng và tồn kho thành quyết định rõ ràng.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) onFile(file);
          event.currentTarget.value = "";
        }}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={chooseFile}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            chooseFile();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const file = event.dataTransfer.files?.[0];
          if (file) onFile(file);
        }}
        className={[
          "mt-9 cursor-pointer rounded-[24px] border border-dashed p-7 text-center outline-none transition-[transform,border-color,background,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-10",
          isDragging
            ? "border-[#9BA3FF]/70 bg-[#5E6AD2]/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.10),0_0_44px_rgba(94,106,210,0.23)]"
            : "border-white/[0.14] bg-white/[0.018] hover:-translate-y-1 hover:border-[#9BA3FF]/52 hover:bg-[#5E6AD2]/[0.07] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_0_42px_rgba(94,106,210,0.16)]",
          "focus-visible:border-[#AEB4FF] focus-visible:ring-2 focus-visible:ring-[#7B85EA]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#050506]",
        ].join(" ")}
        aria-label="Chọn hoặc kéo thả tệp CSV"
      >
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.05] text-xl text-[#AEB4FF] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          ↑
        </div>
        <p className="mt-4 text-sm font-semibold tracking-[-0.02em] text-[#EDEDEF]">
          {processing ? "Đang đọc và phân tích dữ liệu…" : "Kéo thả tệp CSV vào đây"}
        </p>
        <p className="mt-2 text-xs text-white/38">hoặc nhấn để chọn tệp từ máy tính</p>
        <span className="mt-5 inline-flex rounded-full border border-white/[0.07] bg-black/20 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/38">
          CSV · xử lý trên thiết bị
        </span>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-rose-300/16 bg-rose-300/[0.07] px-4 py-3 text-xs leading-5 text-rose-200" role="alert">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-2 text-[10px] text-white/32">
        {["gross_revenue", "cogs", "units_sold", "ending_inventory", "units_returned"].map((column) => (
          <span key={column} className="rounded-md border border-white/[0.055] bg-white/[0.025] px-2 py-1 font-mono">
            {column}
          </span>
        ))}
      </div>
    </section>
  );
}

export default function MainApp() {
  const [screen, setScreen] = useState<AppScreen>("upload");
  const [rows, setRows] = useState<CsvRow[]>([]);
  const [kpis, setKpis] = useState<ExecutiveKPIs | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setError("PromoLens hiện chỉ hỗ trợ tệp CSV. Hãy xuất dữ liệu từ Excel hoặc Google Sheets dưới dạng .csv.");
      return;
    }

    setError(null);
    setProcessing(true);

    try {
      const text = await file.text();
      const parsedRows = parseCsvText(text);
      const validationError = validateCsvRows(parsedRows);
      if (validationError) throw new Error(validationError);

      const result = calculateBusinessKPIs(parsedRows);
      // Hold the upload state briefly so its exit and the result entry both feel intentional.
      await new Promise<void>((resolve) => window.setTimeout(resolve, 180));

      setRows(parsedRows);
      setKpis(result);
      setFileName(file.name);
      setScreen("ready");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể đọc tệp CSV này.");
    } finally {
      setProcessing(false);
    }
  }, []);

  const reset = () => {
    setScreen("upload");
    setRows([]);
    setKpis(null);
    setFileName("");
    setError(null);
  };

  return (
    <main className="min-h-screen bg-[#050506] px-4 py-7 text-[#EDEDEF] sm:px-6 sm:py-10 lg:px-8">
      {screen === "upload" || !kpis ? (
        <UploadScreen onFile={handleFile} error={error} processing={processing} />
      ) : (
        <div className="main-app-fade-in mx-auto w-full max-w-7xl space-y-6 lg:space-y-8">
          <div className="flex flex-col justify-between gap-3 border-b border-white/[0.06] pb-5 sm:flex-row sm:items-center">
            <p className="text-xs text-white/38">
              Đang phân tích <span className="font-medium text-white/70">{fileName}</span> · {rows.length.toLocaleString("vi-VN")} dòng dữ liệu
            </p>
            <button
              type="button"
              onClick={reset}
              className="inline-flex w-fit items-center rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[11px] font-medium text-white/54 transition-[transform,border-color,background] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-white/16 hover:bg-white/[0.065] hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B85EA]/70"
            >
              Tải tệp CSV khác
            </button>
          </div>

          <DashboardOverview kpis={kpis} periodLabel="Dữ liệu vừa tải lên" />
          <WhatIfSimulator />
          <DecisionBrief
            rows={rows}
            kpis={kpis}
            shopName="PromoLens · Decision Brief"
            reportingPeriod="Phân tích từ tệp CSV vừa tải lên"
          />
        </div>
      )}

      <style>{`
        .main-app-fade-in {
          animation: main-app-fade-in 300ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes main-app-fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .main-app-fade-in { animation: none; }
        }
      `}</style>
    </main>
  );
}
