"use client";

import { useState, useEffect, useMemo } from "react";
import type { UserInfo } from "@/app/page";
import PersianDatePicker from "@/components/PersianDatePicker";

interface LetterRow {
  id: number;
  letterNumber: string;
  companyName: string | null;
  registrationDate: string;
  letterDate: string;
  requestType: string;
  communicationMethod: string | null;
  referralDepartment: string | null;
  status: string;
  isFinalConfirmed: boolean;
}

interface Props {
  user: UserInfo;
  onNewLetter: () => void;
  onEditLetter: (id: number) => void;
  onCreateProforma: (letterId: number) => void;
}

const statusLabels: Record<string, string> = {
  received: "دریافت شده",
  referred: "ارجاع شده",
  processed: "پردازش شده",
};

const statusColors: Record<string, string> = {
  received: "bg-yellow-100 text-yellow-800",
  referred: "bg-blue-100 text-blue-800",
  processed: "bg-green-100 text-green-800",
};

export default function LettersList({ user, onNewLetter, onEditLetter, onCreateProforma }: Props) {
  const [letters, setLetters] = useState<LetterRow[]>([]);
  const [loading, setLoading] = useState(true);

  /* ── Search states ── */
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterRequestType, setFilterRequestType] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  useEffect(() => {
    fetch("/api/letters")
      .then((r) => r.json())
      .then((d) => { setLetters(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  /* ── Unique values for filter dropdowns ── */
  const requestTypes = useMemo(() => {
    const set = new Set(letters.map((l) => l.requestType).filter(Boolean));
    return Array.from(set).sort();
  }, [letters]);

  /* ── Filtered results ── */
  const filtered = useMemo(() => {
    let list = letters;

    // Free-text search
    if (searchText.trim()) {
      const q = searchText.trim().toLowerCase();
      list = list.filter(
        (l) =>
          l.letterNumber.toLowerCase().includes(q) ||
          (l.companyName || "").toLowerCase().includes(q) ||
          l.requestType.toLowerCase().includes(q) ||
          (l.referralDepartment || "").toLowerCase().includes(q) ||
          (l.communicationMethod || "").toLowerCase().includes(q)
      );
    }

    // Status filter
    if (filterStatus !== "all") {
      list = list.filter((l) => l.status === filterStatus);
    }

    // Request-type filter
    if (filterRequestType !== "all") {
      list = list.filter((l) => l.requestType === filterRequestType);
    }

    // Date range (registration date, jalali string comparison works for same-format dates)
    if (filterDateFrom) {
      list = list.filter((l) => l.registrationDate >= filterDateFrom);
    }
    if (filterDateTo) {
      list = list.filter((l) => l.registrationDate <= filterDateTo);
    }

    return list;
  }, [letters, searchText, filterStatus, filterRequestType, filterDateFrom, filterDateTo]);

  const hasActiveFilters =
    searchText.trim() !== "" ||
    filterStatus !== "all" ||
    filterRequestType !== "all" ||
    filterDateFrom !== "" ||
    filterDateTo !== "";

  const clearFilters = () => {
    setSearchText("");
    setFilterStatus("all");
    setFilterRequestType("all");
    setFilterDateFrom("");
    setFilterDateTo("");
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">نامه‌های وارده</h1>
          <p className="text-sm text-gray-500 mt-1">مدیریت و پیگیری نامه‌های دریافتی</p>
        </div>
        <button
          onClick={onNewLetter}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition"
        >
          + ثبت نامه جدید
        </button>
      </div>

      {/* ── Quick search bar (always visible) ── */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="جستجو در شماره، شرکت، نوع درخواست، ارجاع ..."
            className="w-full pr-10 pl-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition bg-white"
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
              ? "bg-blue-50 border-blue-300 text-blue-700"
              : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          فیلترها
          {hasActiveFilters && (
            <span className="w-5 h-5 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center">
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
              ? `${filtered.length} از ${letters.length} نامه`
              : `${letters.length} نامه`}
          </span>
        )}
      </div>

      {/* ── Advanced filters panel ── */}
      {searchOpen && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 mb-4 shadow-sm slide-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Status */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">وضعیت</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              >
                <option value="all">همه وضعیت‌ها</option>
                <option value="received">دریافت شده</option>
                <option value="referred">ارجاع شده</option>
                <option value="processed">پردازش شده</option>
              </select>
            </div>

            {/* Request Type */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">نوع درخواست</label>
              <select
                value={filterRequestType}
                onChange={(e) => setFilterRequestType(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              >
                <option value="all">همه انواع</option>
                {requestTypes.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Date From */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">از تاریخ ثبت</label>
              <PersianDatePicker
                value={filterDateFrom}
                onChange={setFilterDateFrom}
                placeholder="انتخاب تاریخ"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-1.5">تا تاریخ ثبت</label>
              <PersianDatePicker
                value={filterDateTo}
                onChange={setFilterDateTo}
                placeholder="انتخاب تاریخ"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
              />
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          {hasActiveFilters ? (
            <>
              <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl">🔍</span>
              </div>
              <p className="text-gray-500 font-medium">نتیجه‌ای یافت نشد</p>
              <p className="text-gray-400 text-sm mt-1">فیلترها را تغییر دهید یا پاک‌سازی کنید</p>
              <button
                onClick={clearFilters}
                className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                پاک‌سازی فیلترها
              </button>
            </>
          ) : (
            <p className="text-gray-500">هیچ نامه‌ای ثبت نشده است</p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">شماره دبیرخانه</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">شرکت</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">تاریخ ثبت</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">تاریخ نامه</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">نوع درخواست</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">ارجاع</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">وضعیت</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-600">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50 transition">
                    <td className="px-4 py-3 font-medium">{highlight(l.letterNumber, searchText)}</td>
                    <td className="px-4 py-3">{highlight(l.companyName || "-", searchText)}</td>
                    <td className="px-4 py-3">{l.registrationDate || "-"}</td>
                    <td className="px-4 py-3">{l.letterDate}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {highlight(l.requestType, searchText)}
                        {l.requestType === "تاییدیه استعلام" && (
                          l.isFinalConfirmed ? (
                            <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full">✓ فروش قطعی</span>
                          ) : (
                            <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">⏳ منتظر تأیید</span>
                          )
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">{highlight(l.referralDepartment || "-", searchText)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[l.status] || "bg-gray-100"}`}>
                        {statusLabels[l.status] || l.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => onEditLetter(l.id)}
                          className="text-blue-600 hover:text-blue-800 text-xs"
                        >
                          مشاهده/ویرایش
                        </button>
                        {(l.requestType === "استعلام" || l.requestType === "پیش فاکتور") && (
                          <button
                            onClick={() => onCreateProforma(l.id)}
                            className="text-green-600 hover:text-green-800 text-xs"
                          >
                            صدور پیش فاکتور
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
