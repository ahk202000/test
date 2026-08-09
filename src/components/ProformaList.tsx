"use client";

import { useState, useEffect, useMemo } from "react";
import type { UserInfo } from "@/app/page";
import { formatPrice } from "@/lib/utils";
import PersianDatePicker from "@/components/PersianDatePicker";

interface ProformaRow {
  id: number;
  proformaNumber: string;
  typeName: string | null;
  companyName: string | null;
  issueDate: string;
  totalAmount: string;
  showTotal: boolean;
  status: string;
}

interface Props {
  user: UserInfo;
  onNewProforma: () => void;
  onEditProforma: (id: number) => void;
  onViewProforma: (id: number) => void;
}

const statusLabels: Record<string, string> = {
  draft: "پیش‌نویس",
  pending: "در انتظار تایید",
  approved: "تایید شده",
  rejected: "رد شده",
  revised: "نیاز به اصلاح",
  correction_send: "اصلاح و ارسال",
  ready_to_send: "آماده ارسال",
  sent: "ارسال شده",
};

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800",
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  revised: "bg-orange-100 text-orange-800",
  correction_send: "bg-violet-100 text-violet-800",
  ready_to_send: "bg-cyan-100 text-cyan-800",
  sent: "bg-emerald-100 text-emerald-800",
};

type Tab = "all" | "active" | "approved" | "rejected" | "sent";

export default function ProformaList({ user, onNewProforma, onEditProforma, onViewProforma }: Props) {
  const [proformas, setProformas] = useState<ProformaRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("all");

  /* ── Search states ── */
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [filterAmountMin, setFilterAmountMin] = useState("");
  const [filterAmountMax, setFilterAmountMax] = useState("");

  useEffect(() => {
    fetch("/api/proforma")
      .then((r) => r.json())
      .then((d) => { setProformas(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const formatAmount = (amount: string, showTotal: boolean) => {
    if (!showTotal) return "بدون جمع کل";
    const n = parseFloat(amount);
    if (isNaN(n) || n === 0) return "-";
    return formatPrice(n) + " ریال";
  };

  /* ── Unique proforma types ── */
  const proformaTypeNames = useMemo(() => {
    const set = new Set(proformas.map((p) => p.typeName).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [proformas]);

  /* ── Tab-based base lists ── */
  const activeList = proformas.filter(p => ["draft", "pending", "revised", "correction_send", "ready_to_send"].includes(p.status));
  const approvedList = proformas.filter(p => p.status === "approved");
  const rejectedList = proformas.filter(p => p.status === "rejected");
  const sentList = proformas.filter(p => p.status === "sent");

  const tabList = (() => {
    switch (tab) {
      case "active": return activeList;
      case "approved": return approvedList;
      case "rejected": return rejectedList;
      case "sent": return sentList;
      default: return proformas;
    }
  })();

  /* ── Apply search / filters on top of tab ── */
  const filtered = useMemo(() => {
    let list = tabList;

    // Free-text search
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.proformaNumber.toLowerCase().includes(q) ||
          (p.companyName || "").toLowerCase().includes(q) ||
          (p.typeName || "").toLowerCase().includes(q)
      );
    }

    // Status filter (additional to tab)
    if (filterStatus !== "all") {
      list = list.filter((p) => p.status === filterStatus);
    }

    // Type filter
    if (filterType !== "all") {
      list = list.filter((p) => p.typeName === filterType);
    }

    // Date range
    if (filterDateFrom) {
      list = list.filter((p) => p.issueDate >= filterDateFrom);
    }
    if (filterDateTo) {
      list = list.filter((p) => p.issueDate <= filterDateTo);
    }

    // Amount range
    if (filterAmountMin) {
      const min = parseFloat(filterAmountMin);
      if (!isNaN(min)) list = list.filter((p) => parseFloat(p.totalAmount) >= min);
    }
    if (filterAmountMax) {
      const max = parseFloat(filterAmountMax);
      if (!isNaN(max)) list = list.filter((p) => parseFloat(p.totalAmount) <= max);
    }

    return list;
  }, [tabList, searchText, filterStatus, filterType, filterDateFrom, filterDateTo, filterAmountMin, filterAmountMax]);

  const hasActiveFilters =
    searchText.trim() !== "" ||
    filterStatus !== "all" ||
    filterType !== "all" ||
    filterDateFrom !== "" ||
    filterDateTo !== "" ||
    filterAmountMin !== "" ||
    filterAmountMax !== "";

  const clearFilters = () => {
    setSearchText("");
    setFilterStatus("all");
    setFilterType("all");
    setFilterDateFrom("");
    setFilterDateTo("");
    setFilterAmountMin("");
    setFilterAmountMax("");
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-black text-gray-900">پیش فاکتورها</h1>
          <p className="text-sm text-gray-500 mt-1">مدیریت، پیگیری و بایگانی پیش‌فاکتورها</p>
        </div>
        <button
          onClick={onNewProforma}
          className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-emerald-500/20 transition flex items-center gap-2"
        >
          <span className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">+</span>
          صدور پیش فاکتور جدید
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          onClick={() => setTab("all")}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition ${tab === "all" ? "bg-white shadow-md text-gray-900 border border-gray-200" : "bg-gray-100 text-gray-500 hover:text-gray-700"}`}
        >
          📋 همه ({proformas.length})
        </button>
        <button
          onClick={() => setTab("active")}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition ${tab === "active" ? "bg-white shadow-md text-blue-700 border border-blue-200" : "bg-gray-100 text-gray-500 hover:text-gray-700"}`}
        >
          ⏳ فعال ({activeList.length})
        </button>

        <div className="w-px bg-gray-300 mx-1 self-stretch"></div>
        <span className="text-xs text-gray-400 self-center font-bold">بایگانی:</span>

        <button
          onClick={() => setTab("approved")}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${tab === "approved" ? "bg-green-600 text-white shadow-md" : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"}`}
        >
          <span className="w-2 h-2 bg-green-400 rounded-full"></span>
          تایید شده ({approvedList.length})
        </button>
        <button
          onClick={() => setTab("rejected")}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${tab === "rejected" ? "bg-red-600 text-white shadow-md" : "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"}`}
        >
          <span className="w-2 h-2 bg-red-400 rounded-full"></span>
          رد شده ({rejectedList.length})
        </button>
        <button
          onClick={() => setTab("sent")}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition flex items-center gap-1.5 ${tab === "sent" ? "bg-emerald-600 text-white shadow-md" : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"}`}
        >
          <span className="w-2 h-2 bg-emerald-400 rounded-full"></span>
          ارسال شده ({sentList.length})
        </button>
      </div>

      {/* ── Quick search bar ── */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="جستجو در شماره، شرکت، نوع پیش‌فاکتور ..."
            className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition bg-white"
          />
          {searchText && (
            <button
              onClick={() => setSearchText("")}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>

        <button
          onClick={() => setSearchOpen(!searchOpen)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition ${
            searchOpen || hasActiveFilters
              ? "bg-indigo-50 border-indigo-300 text-indigo-700"
              : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          فیلترها
          {hasActiveFilters && (
            <span className="w-5 h-5 bg-indigo-600 text-white rounded-full text-xs flex items-center justify-center">
              !
            </span>
          )}
        </button>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-red-500 hover:text-red-700 text-xs font-medium flex items-center gap-1 transition"
          >
            ✕ پاک‌سازی فیلترها
          </button>
        )}

        {/* Result count */}
        {!loading && (
          <span className="text-xs text-gray-400 mr-auto">
            {hasActiveFilters
              ? `${filtered.length} از ${tabList.length} پیش‌فاکتور`
              : `${tabList.length} پیش‌فاکتور`}
          </span>
        )}
      </div>

      {/* ── Advanced filters panel ── */}
      {searchOpen && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 mb-4 shadow-sm slide-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Status */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">وضعیت</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50"
              >
                <option value="all">همه وضعیت‌ها</option>
                {Object.entries(statusLabels).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            {/* Type */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">نوع پیش‌فاکتور</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50"
              >
                <option value="all">همه انواع</option>
                {proformaTypeNames.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Date From */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">از تاریخ صدور</label>
              <PersianDatePicker
                value={filterDateFrom}
                onChange={setFilterDateFrom}
                placeholder="انتخاب تاریخ"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">تا تاریخ صدور</label>
              <PersianDatePicker
                value={filterDateTo}
                onChange={setFilterDateTo}
                placeholder="انتخاب تاریخ"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50"
              />
            </div>

            {/* Amount Min */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">حداقل مبلغ (ریال)</label>
              <input
                type="text"
                value={filterAmountMin}
                onChange={(e) => setFilterAmountMin(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="مثلا 10000000"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50 ltr-input"
              />
            </div>

            {/* Amount Max */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">حداکثر مبلغ (ریال)</label>
              <input
                type="text"
                value={filterAmountMax}
                onChange={(e) => setFilterAmountMax(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="مثلا 500000000"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50 ltr-input"
              />
            </div>
          </div>
        </div>
      )}

      {/* Info banner for archive tabs */}
      {(tab === "approved" || tab === "rejected" || tab === "sent") && (
        <div className={`rounded-2xl p-4 mb-4 flex items-start gap-3 ${
          tab === "approved" ? "bg-green-50 border border-green-200" :
          tab === "rejected" ? "bg-red-50 border border-red-200" :
          "bg-emerald-50 border border-emerald-200"
        }`}>
          <span className="text-xl">{tab === "approved" ? "✅" : tab === "rejected" ? "❌" : "📤"}</span>
          <div className="text-sm">
            <div className="font-bold">
              {tab === "approved" ? "بایگانی — پیش‌فاکتورهای تایید شده" :
               tab === "rejected" ? "بایگانی — پیش‌فاکتورهای رد شده" :
               "بایگانی — پیش‌فاکتورهای ارسال شده به مشتری"}
            </div>
            <div className="text-gray-500 mt-1">
              {tab === "approved" ? "پیش‌فاکتورهایی که توسط مدیریت تایید شده‌اند" :
               tab === "rejected" ? "پیش‌فاکتورهایی که توسط مدیریت رد شده‌اند" :
               "پیش‌فاکتورهایی که به مشتری ارسال شده‌اند"}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">{hasActiveFilters ? "🔍" : tab === "approved" ? "✅" : tab === "rejected" ? "❌" : tab === "sent" ? "📤" : "📋"}</span>
          </div>
          {hasActiveFilters ? (
            <>
              <p className="text-gray-500 font-medium">نتیجه‌ای یافت نشد</p>
              <p className="text-gray-400 text-sm mt-1">فیلترها را تغییر دهید یا پاک‌سازی کنید</p>
              <button
                onClick={clearFilters}
                className="mt-4 text-indigo-600 hover:text-indigo-800 text-sm font-medium"
              >
                پاک‌سازی فیلترها
              </button>
            </>
          ) : (
            <p className="text-gray-500">
              {tab === "approved" ? "هیچ پیش‌فاکتور تایید شده‌ای وجود ندارد" :
               tab === "rejected" ? "هیچ پیش‌فاکتور رد شده‌ای وجود ندارد" :
               tab === "sent" ? "هیچ پیش‌فاکتور ارسال شده‌ای وجود ندارد" :
               "هیچ پیش فاکتوری صادر نشده است"}
            </p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">شماره</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">نوع</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">شرکت</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">تاریخ</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">مبلغ</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">وضعیت</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-medium">{highlight(p.proformaNumber, searchText)}</td>
                    <td className="px-4 py-3">{highlight(p.typeName || "-", searchText)}</td>
                    <td className="px-4 py-3">{highlight(p.companyName || "-", searchText)}</td>
                    <td className="px-4 py-3">{p.issueDate}</td>
                    <td className="px-4 py-3">{formatAmount(p.totalAmount, p.showTotal)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${statusColors[p.status] || "bg-gray-100"}`}>
                        {statusLabels[p.status] || p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => onViewProforma(p.id)}
                          className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold transition"
                        >
                          مشاهده
                        </button>
                        {!["approved", "rejected", "sent"].includes(p.status) && (
                          <button
                            onClick={() => onEditProforma(p.id)}
                            className="bg-gray-50 text-gray-600 hover:bg-gray-100 px-3 py-1.5 rounded-lg text-xs font-bold transition"
                          >
                            ویرایش
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Highlight matching text ── */
function highlight(text: string, query: string) {
  if (!query.trim()) return text;
  const q = query.trim();
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-yellow-200 text-yellow-900 rounded px-0.5">{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}
