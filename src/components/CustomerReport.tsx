"use client";

import { formatPrice } from "@/lib/utils";

import { useState, useEffect } from "react";
import CompanySearch from "./CompanySearch";

interface Company {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
}

interface ReportData {
  proformas: Array<{
    id: number;
    proformaNumber: string;
    letterId: number | null;
    issueDate: string;
    status: string;
    showTotal: boolean;
    totalAmount: string;
    itemCount: number;
    items: Array<{ id: number; description: string; equipmentName: string | null; quantity: string; unitPrice: string; pointCount: number | null; totalPrice: string }>;
  }>;
  letters: Array<{ id: number; letterNumber: string; letterDate: string; registrationDate: string; requestType: string; status: string }>;
  priceHistory: Array<{ id: number; equipmentId: number; equipmentName: string | null; unitPrice: string; priceDate: string; pointCount: number | null }>;
  equipmentSummary: Array<{ equipmentId: number; name: string | null; count: number; latestPrice: string; latestDate: string; allPrices: unknown[] }>;
  stats: { totalProformas: number; totalLetters: number; totalAmountAll: number; approvedCount: number; pendingCount: number };
}

const statusLabels: Record<string, string> = {
  draft: "پیش‌نویس",
  pending: "در انتظار تایید",
  approved: "تایید شده",
  rejected: "رد شده",
  revised: "نیاز به اصلاح",
};

export default function CustomerReport() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/companies").then((r) => r.json()).then(setCompanies).catch(() => {});
  }, []);

  const handleCompanyAdded = (c: Company) => {
    setCompanies((prev) => [...prev, c]);
  };

  const loadReport = async () => {
    if (!selectedCompanyId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/reports/customer?companyId=${selectedCompanyId}`);
      const json = await res.json();
      setData(json);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    if (selectedCompanyId) {
      loadReport();
    } else {
      setData(null);
    }
  }, [selectedCompanyId]);

  const selectedCompany = companies.find((c) => c.id.toString() === selectedCompanyId);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">📊 سوابق و گزارش بر حسب مشتری</h1>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">انتخاب مشتری</label>
        <CompanySearch
          value={selectedCompanyId}
          companies={companies}
          onSelect={setSelectedCompanyId}
          onCompanyAdded={handleCompanyAdded}
          label="نام شرکت را جستجو کنید..."
        />
        {selectedCompany && (
          <div className="mt-3 text-sm text-gray-500">
            مشتری انتخاب شده: <span className="font-bold text-gray-800">{selectedCompany.name}</span>
          </div>
        )}
      </div>

      {!selectedCompanyId ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center text-gray-400">
          <div className="text-4xl mb-3">🔍</div>
          <p>مشتری را انتخاب کنید تا سوابق و گزارش کامل او نمایش داده شود</p>
        </div>
      ) : loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mx-auto" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white rounded-xl p-4 shadow-sm text-center">
              <div className="text-2xl font-bold text-blue-600">{data.stats.totalProformas}</div>
              <div className="text-xs text-gray-500">تعداد پیش‌فاکتور</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm text-center">
              <div className="text-2xl font-bold text-green-600">{data.stats.approvedCount}</div>
              <div className="text-xs text-gray-500">تایید شده</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm text-center">
              <div className="text-2xl font-bold text-yellow-600">{data.stats.pendingCount}</div>
              <div className="text-xs text-gray-500">در انتظار</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm text-center">
              <div className="text-2xl font-bold text-purple-600">{data.stats.totalLetters}</div>
              <div className="text-xs text-gray-500">تعداد نامه</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm text-center">
              <div className="text-lg font-bold text-gray-800">{formatPrice(data.stats.totalAmountAll)}</div>
              <div className="text-xs text-gray-500">جمع کل (ریال)</div>
            </div>
          </div>

          {/* Equipment Summary - Price History per Equipment for this customer */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-lg mb-4">🔧 خلاصه قیمت تجهیزات برای این مشتری</h2>
            {data.equipmentSummary.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">سابقه قیمتی برای تجهیزات این مشتری ثبت نشده</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">تجهیز</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">تعداد دفعات</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">آخرین قیمت واحد</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">آخرین تاریخ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.equipmentSummary.map((e) => (
                      <tr key={e.equipmentId} className="hover:bg-gray-50">
                        <td className="px-3 py-2 font-medium">{e.name || `تجهیز #${e.equipmentId}`}</td>
                        <td className="px-3 py-2">
                          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs">{e.count} بار</span>
                        </td>
                        <td className="px-3 py-2 font-medium text-green-700">{formatPrice(e.latestPrice)} ریال</td>
                        <td className="px-3 py-2 text-xs text-gray-500">{e.latestDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Proformas */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-lg mb-4">📋 پیش‌فاکتورهای مشتری ({data.proformas.length})</h2>
            {data.proformas.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">پیش‌فاکتوری برای این مشتری صادر نشده</p>
            ) : (
              <div className="space-y-3">
                {data.proformas.map((p) => (
                  <div key={p.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-3">
                        <span className="font-bold">{p.proformaNumber}</span>
                        <span className="text-xs text-gray-400">{p.issueDate}</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          p.status === "approved" ? "bg-green-100 text-green-800" :
                          p.status === "pending" ? "bg-yellow-100 text-yellow-800" :
                          p.status === "rejected" ? "bg-red-100 text-red-800" :
                          "bg-gray-100 text-gray-700"
                        }`}>
                          {statusLabels[p.status] || p.status}
                        </span>
                      </div>
                      <div className="text-sm">
                        {p.showTotal ? (
                          <span className="font-bold text-green-700">{formatPrice(p.totalAmount)} ریال</span>
                        ) : (
                          <span className="text-xs bg-gray-100 px-2 py-1 rounded">بدون جمع کل</span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 mb-2">
                      {p.itemCount} قلم • {p.letterId ? `مرتبط با نامه #${p.letterId}` : "بدون نامه"}
                    </div>
                    {p.items.length > 0 && (
                      <div className="bg-gray-50 rounded-lg p-2 mt-2">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-gray-400">
                              <th className="text-right font-normal pb-1">شرح</th>
                              <th className="text-right font-normal pb-1">تعداد</th>
                              <th className="text-right font-normal pb-1">قیمت واحد</th>
                              <th className="text-right font-normal pb-1">مبلغ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {p.items.map((it) => (
                              <tr key={it.id}>
                                <td className="py-1">{it.description || it.equipmentName}</td>
                                <td className="py-1">{it.quantity}{it.pointCount ? ` × ${it.pointCount} نقطه` : ""}</td>
                                <td className="py-1">{formatPrice(it.unitPrice)}</td>
                                <td className="py-1 font-medium">{formatPrice(it.totalPrice)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Letters */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-lg mb-4">📨 نامه‌های مشتری ({data.letters.length})</h2>
            {data.letters.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">نامه‌ای برای این مشتری ثبت نشده</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">شماره دبیرخانه</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">تاریخ نامه</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">تاریخ ثبت</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">نوع درخواست</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">وضعیت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.letters.map((l) => (
                      <tr key={l.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2 font-mono text-xs">{l.letterNumber}</td>
                        <td className="px-3 py-2">{l.letterDate}</td>
                        <td className="px-3 py-2">{l.registrationDate}</td>
                        <td className="px-3 py-2">{l.requestType}</td>
                        <td className="px-3 py-2"><span className="bg-gray-100 px-2 py-1 rounded text-xs">{l.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Detailed Price History */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="font-bold text-lg mb-4">📈 سوابق قیمتی تفصیلی (مختص این مشتری)</h2>
            {data.priceHistory.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">سابقه‌ای وجود ندارد</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">تاریخ</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">تجهیز</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">قیمت واحد</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">نقطه</th>
                      <th className="px-3 py-2 text-right font-medium text-gray-600">پیش‌فاکتور</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.priceHistory.slice(0, 50).map((h) => (
                      <tr key={h.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-xs">{h.priceDate}</td>
                        <td className="px-3 py-2">{h.equipmentName || `تجهیز #${h.equipmentId}`}</td>
                        <td className="px-3 py-2 font-medium">{formatPrice(h.unitPrice)}</td>
                        <td className="px-3 py-2">{h.pointCount || "—"}</td>
                        <td className="px-3 py-2 text-xs text-gray-400">#{h.priceDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
