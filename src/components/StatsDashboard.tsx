"use client";

import { useState, useEffect } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, Legend
} from "recharts";
import type { UserInfo } from "@/app/page";
import { getPermissions } from "@/lib/permissions";
import { formatPrice } from "@/lib/utils";

interface StatsData {
  statusStats: Array<{ status: string; count: number; totalAmount: string }>;
  requestTypeStats: Array<{ requestType: string; count: number }>;
  topCompanies: Array<{ companyId: number | null; companyName: string | null; count: number; totalAmount: string }>;
  salesByType: Array<{ typeId: number | null; typeName: string | null; typeCode: string | null; count: number; totalAmount: string }>;
  monthlyTrend: Array<{ month: string; count: number; amount: string }>;
  recentProformas: Array<{ id: number; proformaNumber: string; companyName: string | null; typeName: string | null; status: string; totalAmount: string; issueDate: string }>;
  totals: { proformas: number; letters: number; companies: number; users: number; pending: number; confirmedSales?: number; confirmedSalesAmount?: string };
}

interface Props {
  user: UserInfo;
  setView: (v: string) => void;
}

const STATUS_COLORS: Record<string, string> = {
  draft: "#94a3b8",
  pending: "#f59e0b",
  approved: "#10b981",
  rejected: "#ef4444",
  revised: "#f97316",
  correction_send: "#8b5cf6",
  ready_to_send: "#06b6d4",
  sent: "#0ea5e9",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "پیش‌نویس",
  pending: "در انتظار",
  approved: "تایید شده",
  rejected: "رد شده",
  revised: "نیاز به اصلاح",
  correction_send: "اصلاح و ارسال",
  ready_to_send: "آماده ارسال",
  sent: "ارسال شده",
};

const REQUEST_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#14b8a6", "#f59e0b"];
const TYPE_COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#64748b"];

export default function StatsDashboard({ user, setView }: Props) {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [typeViewMode, setTypeViewMode] = useState<"amount" | "count">("amount");

  useEffect(() => {
    fetch("/api/stats/dashboard")
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const perms = getPermissions(user.role, user.permissions);
  const isManagerOrCommercial = perms.approveProforma || perms.createProforma || user.role === "manager" || user.role === "admin" || user.role === "commercial";

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white rounded-2xl p-6 shadow-sm animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          </div>
        ))}
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-12 text-gray-500">خطا در بارگذاری آمار</div>;
  }

  const pieData = data.statusStats.map((s) => ({
    name: STATUS_LABELS[s.status] || s.status,
    value: s.count,
    color: STATUS_COLORS[s.status] || "#6366f1",
  }));

  const barData = data.requestTypeStats.map((r, i) => ({
    name: r.requestType,
    count: r.count,
    fill: REQUEST_COLORS[i % REQUEST_COLORS.length],
  }));

  const salesByTypeData = (data.salesByType || []).map((t, i) => ({
    name: t.typeName || "نامشخص",
    count: t.count,
    amount: Math.round(parseFloat(t.totalAmount) || 0),
    amountFormatted: formatPrice(t.totalAmount),
    fill: TYPE_COLORS[i % TYPE_COLORS.length],
  }));

  const areaData = data.monthlyTrend.length > 0 ? data.monthlyTrend : [
    { month: "1404-01", count: 0, amount: "0" },
    { month: "1404-02", count: 0, amount: "0" },
  ];

  const totalSalesAmount = salesByTypeData.reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 rounded-3xl p-8 text-white">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-32 translate-x-32"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full blur-3xl translate-y-32 -translate-x-32"></div>
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black mb-2">سلام، {user.fullName} 👋</h1>
              <p className="text-white/80">
                {user.departmentName} • {user.role} • امروز {new Date().toLocaleDateString("fa-IR")}
              </p>
              <p className="text-white/60 text-sm mt-2">
                سیستم جامع مدیریت نامه‌ها و صدور پیش‌فاکتور • نسخه مدرن با کارتابل هوشمند
              </p>
            </div>
            <div className="bg-white/20 backdrop-blur rounded-2xl px-6 py-4 text-center">
              <div className="text-3xl font-black">{data.totals.pending}</div>
              <div className="text-xs text-white/80">در انتظار تایید</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover cursor-pointer" onClick={() => setView("letters")}>
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <span className="text-white text-xl">📨</span>
            </div>
            <span className="text-xs font-medium bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full">نامه‌ها</span>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black text-gray-900">{data.totals.letters.toLocaleString("fa-IR")}</div>
            <div className="text-sm text-gray-500">کل نامه‌های وارده</div>
          </div>
          <div className="mt-4 flex items-center text-xs text-blue-600 font-medium">
            <span>مشاهده نامه‌ها</span>
            <span className="mr-1 group-hover:mr-2 transition-all">←</span>
          </div>
        </div>

        <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover cursor-pointer" onClick={() => setView("proformas")}>
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/25">
              <span className="text-white text-xl">📋</span>
            </div>
            <span className="text-xs font-medium bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-full">
              {data.statusStats.find(s => s.status === "approved")?.count || 0} تایید شده
            </span>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black text-gray-900">{data.totals.proformas.toLocaleString("fa-IR")}</div>
            <div className="text-sm text-gray-500">کل پیش‌فاکتورها</div>
          </div>
          <div className="mt-4 flex items-center text-xs text-emerald-600 font-medium">
            <span>مشاهده پیش‌فاکتورها</span>
            <span className="mr-1 group-hover:mr-2 transition-all">←</span>
          </div>
        </div>

        <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover" >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center shadow-lg shadow-amber-500/25">
              <span className="text-white text-xl">⏳</span>
            </div>
            <span className="text-xs font-medium bg-amber-50 text-amber-600 px-2.5 py-1 rounded-full animate-pulse">نیاز به رسیدگی</span>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black text-gray-900">{data.totals.pending.toLocaleString("fa-IR")}</div>
            <div className="text-sm text-gray-500">در انتظار تایید مدیریت</div>
          </div>
          <div className="mt-4 w-full bg-gray-100 rounded-full h-2">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 h-2 rounded-full" style={{ width: `${data.totals.proformas ? (data.totals.pending / data.totals.proformas * 100) : 0}%` }}></div>
          </div>
        </div>

        <div className="group bg-white rounded-2xl p-6 shadow-sm border border-gray-100 card-hover cursor-pointer" onClick={() => setView("companies")}>
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/25">
              <span className="text-white text-xl">🏢</span>
            </div>
            <span className="text-xs font-medium bg-purple-50 text-purple-600 px-2.5 py-1 rounded-full">{data.totals.users} کاربر</span>
          </div>
          <div className="space-y-1">
            <div className="text-3xl font-black text-gray-900">{data.totals.companies.toLocaleString("fa-IR")}</div>
            <div className="text-sm text-gray-500">مشتریان فعال</div>
          </div>
          <div className="mt-4 flex items-center text-xs text-purple-600 font-medium">
            <span>مدیریت مشتریان</span>
            <span className="mr-1 group-hover:mr-2 transition-all">←</span>
          </div>
        </div>
      </div>

      {/* فروش قطعی - بنر ویژه */}
      {isManagerOrCommercial && (data.totals.confirmedSales !== undefined) && (
        <div className="relative overflow-hidden bg-gradient-to-br from-green-600 via-emerald-600 to-teal-600 rounded-3xl p-6 text-white">
          <div className="absolute top-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -translate-y-24 -translate-x-24"></div>
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl translate-y-32 translate-x-32"></div>
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center">
                <span className="text-3xl">💵</span>
              </div>
              <div>
                <div className="text-white/80 text-sm font-medium">فروش قطعی (تأیید نهایی شده توسط مشتری)</div>
                <div className="text-3xl font-black mt-1">
                  {formatPrice(data.totals.confirmedSalesAmount || "0")} ریال
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-center bg-white/20 backdrop-blur rounded-xl px-6 py-3">
                <div className="text-2xl font-black">{data.totals.confirmedSales}</div>
                <div className="text-xs text-white/80">تاییدیه استعلام</div>
              </div>
              <div className="text-xs text-white/70 max-w-[200px]">
                📌 این آمار بر اساس نامه‌های نوع «تاییدیه استعلام» که توسط مشتری یا کارشناس بازرگانی تأیید نهایی شده‌اند محاسبه می‌شود
              </div>
            </div>
          </div>
        </div>
      )}

      {/* آمار فروش بر حسب نوع پیش فاکتور - ویژه مدیریت و بازرگانی */}
      {isManagerOrCommercial && salesByTypeData.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="font-black text-gray-900 flex items-center gap-2">
                <span className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center text-white">💰</span>
                آمار فروش بر حسب نوع پیش‌فاکتور
              </h3>
              <p className="text-xs text-gray-500 mt-1">مجموع فروش: {formatPrice(totalSalesAmount)} ریال • {data.totals.proformas} پیش‌فاکتور</p>
            </div>
            <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
              <button
                onClick={() => setTypeViewMode("amount")}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${typeViewMode === "amount" ? "bg-white shadow text-indigo-600" : "text-gray-500"}`}
              >
                مبلغ فروش
              </button>
              <button
                onClick={() => setTypeViewMode("count")}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${typeViewMode === "count" ? "bg-white shadow text-indigo-600" : "text-gray-500"}`}
              >
                تعداد
              </button>
            </div>
          </div>

          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByTypeData} layout="vertical" margin={{ left: 30, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={true} vertical={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => typeViewMode === "amount" ? formatPrice(val) : val.toLocaleString("fa-IR")}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={110}
                  tick={{ fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", direction: "rtl" }}
                  formatter={(value: unknown) => {
                    const num = Number(value);
                    if (typeViewMode === "amount") {
                      return [`${formatPrice(num)} ریال`, "مبلغ فروش"] as unknown as string;
                    }
                    return [num, "تعداد"] as unknown as string;
                  }}
                  labelFormatter={(label) => `نوع: ${String(label)}`}
                />
                <Bar
                  dataKey={typeViewMode === "amount" ? "amount" : "count"}
                  radius={[0, 8, 8, 0]}
                  barSize={28}
                >
                  {salesByTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Summary table */}
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {salesByTypeData.map((t) => (
              <div key={t.name} className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
                <div className="w-8 h-8 rounded-lg mx-auto mb-2 flex items-center justify-center text-white text-xs font-bold" style={{ background: t.fill }}>{t.name.charAt(0)}</div>
                <div className="text-xs font-bold text-gray-700 truncate">{t.name}</div>
                <div className="text-xs text-gray-500 mt-1">{t.count} فقره</div>
                <div className="text-xs font-black text-indigo-600 mt-1">{t.amountFormatted} <span className="font-normal text-gray-400">ریال</span></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-gray-900">توزیع وضعیت پیش‌فاکتورها</h3>
            <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">Pie Chart</span>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 10px 30px rgba(0,0,0,0.1)", direction: "rtl" }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => <span className="text-sm text-gray-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Request Types */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-gray-900">انواع درخواست</h3>
            <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">Bar Chart</span>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 10px 30px rgba(0,0,0,0.1)" }}
                  cursor={{ fill: "#f8fafc" }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Trend & Top Companies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-gray-900">روند ماهانه صدور پیش‌فاکتور</h3>
            <span className="text-xs bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-3 py-1 rounded-full">Area Chart</span>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={areaData}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 10px 30px rgba(0,0,0,0.1)" }} />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCount)" name="تعداد" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="font-bold text-gray-900 mb-6">برترین مشتریان</h3>
          <div className="space-y-4">
            {data.topCompanies.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">داده‌ای وجود ندارد</p>
            ) : (
              data.topCompanies.map((company, idx) => (
                <div key={company.companyId || idx} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 ${
                    idx === 0 ? "bg-gradient-to-br from-yellow-400 to-orange-500" :
                    idx === 1 ? "bg-gradient-to-br from-gray-400 to-gray-600" :
                    idx === 2 ? "bg-gradient-to-br from-amber-600 to-yellow-700" :
                    "bg-gradient-to-br from-indigo-400 to-purple-500"
                  }`}>
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{company.companyName || "نامشخص"}</div>
                    <div className="text-xs text-gray-500">{company.count} پیش‌فاکتور • {formatPrice(company.totalAmount)} ریال</div>
                  </div>
                  <div className="text-xs bg-gray-100 px-2 py-1 rounded-full">{company.count}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Proformas & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-gray-900">آخرین پیش‌فاکتورها</h3>
            <button onClick={() => setView("proformas")} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">مشاهده همه ←</button>
          </div>
          <div className="space-y-3">
            {data.recentProformas.map((p) => (
              <div key={p.id} className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50/50 transition group">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-10 rounded-full ${
                    p.status === "approved" ? "bg-green-500" :
                    p.status === "pending" ? "bg-amber-500" :
                    p.status === "rejected" ? "bg-red-500" : "bg-gray-300"
                  }`}></div>
                  <div>
                    <div className="font-medium text-sm">{p.proformaNumber} <span className="text-xs text-gray-400">• {p.typeName || ""}</span></div>
                    <div className="text-xs text-gray-500">{p.companyName} • {p.issueDate}</div>
                  </div>
                </div>
                <div className="text-left">
                  <div className="font-bold text-sm">{formatPrice(p.totalAmount)} <span className="text-xs font-normal text-gray-500">ریال</span></div>
                  <div className={`text-xs px-2 py-1 rounded-full inline-block mt-1 ${
                    p.status === "approved" ? "bg-green-100 text-green-700" :
                    p.status === "pending" ? "bg-amber-100 text-amber-700" :
                    p.status === "rejected" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-600"
                  }`}>
                    {STATUS_LABELS[p.status] || p.status}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 rounded-2xl p-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          <h3 className="font-bold mb-4 relative">دسترسی سریع</h3>
          <div className="space-y-3 relative">
            {perms.manageLetters && (
              <button onClick={() => setView("letters")} className="w-full bg-white/10 backdrop-blur hover:bg-white/20 rounded-xl p-4 flex items-center gap-3 transition text-right">
                <span className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center">📨</span>
                <div>
                  <div className="font-medium text-sm">نامه جدید</div>
                  <div className="text-xs text-white/60">ثبت نامه وارده</div>
                </div>
              </button>
            )}
            {(perms.createProforma || perms.approveProforma) && (
              <button onClick={() => setView("proformas")} className="w-full bg-white/10 backdrop-blur hover:bg-white/20 rounded-xl p-4 flex items-center gap-3 transition text-right">
                <span className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center">📋</span>
                <div>
                  <div className="font-medium text-sm">پیش‌فاکتور جدید</div>
                  <div className="text-xs text-white/60">صدور پیش‌فاکتور</div>
                </div>
              </button>
            )}
            <button onClick={() => setView("reports")} className="w-full bg-white/10 backdrop-blur hover:bg-white/20 rounded-xl p-4 flex items-center gap-3 transition text-right">
              <span className="w-10 h-10 bg-purple-500 rounded-xl flex items-center justify-center">📈</span>
              <div>
                <div className="font-medium text-sm">سوابق مشتری</div>
                <div className="text-xs text-white/60">گزارش و آمار</div>
              </div>
            </button>
          </div>
          <div className="mt-6 p-4 bg-white/10 backdrop-blur rounded-xl">
            <div className="text-xs text-white/60 mb-1">نکته</div>
            <div className="text-sm">هر واحد کارتابل اختصاصی خود را دارد — اعلانات جدید را از 🔔 بالا ببینید</div>
          </div>
        </div>
      </div>
    </div>
  );
}
