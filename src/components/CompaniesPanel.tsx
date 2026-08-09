"use client";

import { useState, useEffect, useRef } from "react";
import { formatPrice } from "@/lib/utils";
import PersianDatePicker, { getTodayJalali } from "./PersianDatePicker";

interface Company {
  id: number;
  name: string;
  phone: string | null;
  fax: string | null;
  email: string | null;
  address: string | null;
  contactPerson: string | null;
}

interface Contract {
  id: number;
  companyId: number;
  companyName: string | null;
  contractNumber: string;
  title: string | null;
  startDate: string;
  endDate: string;
  description: string | null;
  filePath: string | null;
  fileName: string | null;
  isActive: boolean;
}

export default function CompaniesPanel() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", fax: "", email: "", address: "", contactPerson: "" });
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"companies" | "contracts">("companies");
  
  // Contract form
  const [showContractForm, setShowContractForm] = useState(false);
  const [contractForm, setContractForm] = useState({
    companyId: "", contractNumber: "", title: "", startDate: "", endDate: "", description: "",
  });
  const [contractFile, setContractFile] = useState<File | null>(null);
  const [uploadingContract, setUploadingContract] = useState(false);
  const contractFileRef = useRef<HTMLInputElement>(null);
  const [selectedCompanyContracts, setSelectedCompanyContracts] = useState<number | null>(null);

  const loadData = () => {
    Promise.all([
      fetch("/api/companies").then((r) => r.json()),
      fetch("/api/contracts").then((r) => r.json()),
    ]).then(([c, ct]) => {
      setCompanies(c);
      setContracts(ct);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    if (!form.name) return;
    setSaving(true);
    await fetch("/api/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ name: "", phone: "", fax: "", email: "", address: "", contactPerson: "" });
    setShowForm(false);
    setSaving(false);
    loadData();
  };

  const getCompanyContracts = (companyId: number) => contracts.filter(c => c.companyId === companyId);
  const hasActiveContract = (companyId: number) => contracts.some(c => c.companyId === companyId && c.isActive);

  const handleSaveContract = async () => {
    if (!contractForm.companyId || !contractForm.contractNumber || !contractForm.startDate || !contractForm.endDate) {
      alert("فیلدهای اجباری را پر کنید"); return;
    }
    setUploadingContract(true);
    let filePath = null;
    let fileName = null;

    // Upload file if selected
    if (contractFile) {
      const fd = new FormData();
      fd.append("file", contractFile);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      if (upRes.ok) {
        const upData = await upRes.json();
        // Build path: قرارداد_نام مشتری_شماره قرارداد
        const company = companies.find(c => c.id.toString() === contractForm.companyId);
        const companyName = company?.name || "نامشخص";
        const safeName = `قرارداد_${companyName}_${contractForm.contractNumber}`.replace(/[\\/:*?"<>|]/g, "-");
        filePath = `/uploads/${safeName}/${upData.storedName}`;
        fileName = upData.fileName;
      }
    }

    await fetch("/api/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...contractForm,
        filePath,
        fileName,
      }),
    });

    setContractForm({ companyId: "", contractNumber: "", title: "", startDate: "", endDate: "", description: "" });
    setContractFile(null);
    if (contractFileRef.current) contractFileRef.current.value = "";
    setShowContractForm(false);
    setUploadingContract(false);
    loadData();
  };

  const isExpiringSoon = (endDate: string) => {
    try {
      const parts = endDate.split("/");
      const today = getTodayJalali().split("/");
      const endNum = parseInt(parts[0]) * 10000 + parseInt(parts[1]) * 100 + parseInt(parts[2]);
      const todayNum = parseInt(today[0]) * 10000 + parseInt(today[1]) * 100 + parseInt(today[2]);
      const diff = endNum - todayNum;
      return diff <= 30 && diff > 0; // 30 days or less
    } catch { return false; }
  };

  const isExpired = (endDate: string) => {
    try {
      const parts = endDate.split("/");
      const today = getTodayJalali().split("/");
      const endNum = parseInt(parts[0]) * 10000 + parseInt(parts[1]) * 100 + parseInt(parts[2]);
      const todayNum = parseInt(today[0]) * 10000 + parseInt(today[1]) * 100 + parseInt(today[2]);
      return endNum < todayNum;
    } catch { return false; }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-black text-gray-900">شرکت‌ها / مشتریان</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowForm(!showForm)} className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg transition">+ شرکت جدید</button>
          <button onClick={() => setShowContractForm(!showContractForm)} className="bg-gradient-to-r from-amber-500 to-orange-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg transition">📄 قرارداد جدید</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-2xl w-fit">
        <button onClick={() => setTab("companies")} className={`px-5 py-2.5 rounded-xl text-sm font-bold transition ${tab === "companies" ? "bg-white shadow text-gray-900" : "text-gray-500"}`}>
          🏢 شرکت‌ها ({companies.length})
        </button>
        <button onClick={() => setTab("contracts")} className={`px-5 py-2.5 rounded-xl text-sm font-bold transition flex items-center gap-2 ${tab === "contracts" ? "bg-white shadow text-gray-900" : "text-gray-500"}`}>
          📄 قراردادها ({contracts.length})
          {contracts.filter(c => isExpiringSoon(c.endDate)).length > 0 && (
            <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
          )}
        </button>
      </div>

      {/* New Company Form */}
      {showForm && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="font-black text-lg mb-4">ثبت شرکت جدید</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">نام شرکت *</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">تلفن</label>
              <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl outline-none ltr-input bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">ایمیل</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl outline-none ltr-input bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">فکس</label>
              <input type="text" value={form.fax} onChange={(e) => setForm({ ...form, fax: e.target.value })} className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl outline-none ltr-input bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">مسئول</label>
              <input type="text" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl outline-none bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">آدرس</label>
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl outline-none bg-gray-50" />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border rounded-xl text-sm">انصراف</button>
            <button onClick={handleSave} disabled={saving || !form.name} className="bg-indigo-600 text-white px-6 py-2 rounded-xl text-sm font-bold disabled:opacity-50">{saving ? "ذخیره..." : "ذخیره"}</button>
          </div>
        </div>
      )}

      {/* New Contract Form */}
      {showContractForm && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-200 p-6 mb-6">
          <h2 className="font-black text-lg mb-4 flex items-center gap-2">📄 ثبت قرارداد جدید</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">شرکت *</label>
              <select value={contractForm.companyId} onChange={(e) => setContractForm({ ...contractForm, companyId: e.target.value })} className="w-full px-3 py-2.5 border-2 border-white rounded-xl outline-none bg-white">
                <option value="">انتخاب شرکت</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">شماره قرارداد *</label>
              <input type="text" value={contractForm.contractNumber} onChange={(e) => setContractForm({ ...contractForm, contractNumber: e.target.value })} className="w-full px-3 py-2.5 border-2 border-white rounded-xl outline-none bg-white" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">عنوان</label>
              <input type="text" value={contractForm.title} onChange={(e) => setContractForm({ ...contractForm, title: e.target.value })} className="w-full px-3 py-2.5 border-2 border-white rounded-xl outline-none bg-white" placeholder="عنوان قرارداد" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">تاریخ شروع *</label>
              <PersianDatePicker value={contractForm.startDate} onChange={(v) => setContractForm({ ...contractForm, startDate: v })} placeholder="شروع قرارداد" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">تاریخ پایان *</label>
              <PersianDatePicker value={contractForm.endDate} onChange={(v) => setContractForm({ ...contractForm, endDate: v })} placeholder="پایان قرارداد" />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">فایل قرارداد</label>
              <input ref={contractFileRef} type="file" onChange={(e) => setContractFile(e.target.files?.[0] || null)} className="w-full px-3 py-2 border-2 border-white rounded-xl bg-white text-sm file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:bg-amber-100 file:text-amber-800 file:text-xs" />
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-bold text-gray-700 mb-1">توضیحات</label>
              <textarea rows={2} value={contractForm.description} onChange={(e) => setContractForm({ ...contractForm, description: e.target.value })} className="w-full px-3 py-2 border-2 border-white rounded-xl outline-none bg-white" />
            </div>
          </div>
          <p className="text-xs text-amber-700 mt-3">💡 مسیر ذخیره فایل: قرارداد_نام‌مشتری_شماره‌قرارداد</p>
          <div className="flex gap-3 mt-4">
            <button onClick={() => setShowContractForm(false)} className="px-4 py-2 border rounded-xl text-sm">انصراف</button>
            <button onClick={handleSaveContract} disabled={uploadingContract} className="bg-amber-600 text-white px-6 py-2 rounded-xl text-sm font-bold disabled:opacity-50">
              {uploadingContract ? "ذخیره..." : "ذخیره قرارداد"}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent mx-auto" /></div>
      ) : tab === "companies" ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right font-bold text-gray-600">نام شرکت</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">تلفن</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">ایمیل</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">مسئول</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">قرارداد</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {companies.map((c) => {
                const compContracts = getCompanyContracts(c.id);
                const hasContract = compContracts.length > 0;
                const activeContr = hasActiveContract(c.id);
                const expiring = compContracts.some(ct => isExpiringSoon(ct.endDate));
                const expired = compContracts.some(ct => isExpired(ct.endDate) && ct.isActive);
                return (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3">{c.phone || "-"}</td>
                    <td className="px-4 py-3">{c.email || "-"}</td>
                    <td className="px-4 py-3">{c.contactPerson || "-"}</td>
                    <td className="px-4 py-3">
                      {hasContract ? (
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            expired ? "bg-red-100 text-red-700" :
                            expiring ? "bg-orange-100 text-orange-700 animate-pulse" :
                            activeContr ? "bg-green-100 text-green-700" :
                            "bg-gray-100 text-gray-700"
                          }`}>
                            {expired ? "منقضی!" : expiring ? "رو به اتمام" : activeContr ? `${compContracts.length} قرارداد فعال` : `${compContracts.length} قرارداد`}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">بدون قرارداد</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {hasContract && (
                        <button
                          onClick={() => setSelectedCompanyContracts(selectedCompanyContracts === c.id ? null : c.id)}
                          className="bg-amber-50 text-amber-700 hover:bg-amber-100 px-3 py-1.5 rounded-lg text-xs font-bold transition"
                        >
                          📄 مشاهده قراردادها
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Expanded contracts for selected company */}
          {selectedCompanyContracts && (
            <div className="border-t-2 border-amber-200 bg-amber-50 p-6">
              <h3 className="font-black text-amber-800 mb-4 flex items-center gap-2">
                📄 سابقه قراردادهای {companies.find(c => c.id === selectedCompanyContracts)?.name}
              </h3>
              <div className="space-y-3">
                {getCompanyContracts(selectedCompanyContracts).map(ct => (
                  <div key={ct.id} className={`bg-white rounded-xl p-4 border ${isExpired(ct.endDate) ? "border-red-300" : isExpiringSoon(ct.endDate) ? "border-orange-300" : "border-gray-200"}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold">{ct.contractNumber}</span>
                          {ct.title && <span className="text-sm text-gray-600">— {ct.title}</span>}
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                            isExpired(ct.endDate) ? "bg-red-100 text-red-700" :
                            isExpiringSoon(ct.endDate) ? "bg-orange-100 text-orange-700" :
                            "bg-green-100 text-green-700"
                          }`}>
                            {isExpired(ct.endDate) ? "منقضی شده" : isExpiringSoon(ct.endDate) ? "رو به اتمام" : "فعال"}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>📅 شروع: {ct.startDate}</span>
                          <span className="mx-3">—</span>
                          <span>📅 پایان: {ct.endDate}</span>
                        </div>
                        {ct.description && <p className="text-xs text-gray-500 mt-2">{ct.description}</p>}
                      </div>
                      <div className="flex gap-2">
                        {ct.filePath && (
                          <a href={ct.filePath} target="_blank" rel="noopener noreferrer" className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100">
                            📥 دانلود فایل
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Contracts Tab - All contracts list */
        <div className="space-y-4">
          {contracts.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3"><span className="text-2xl">📄</span></div>
              <p className="text-gray-500">هیچ قراردادی ثبت نشده است</p>
            </div>
          ) : (
            contracts.map(ct => (
              <div key={ct.id} className={`bg-white rounded-2xl shadow-sm border p-5 ${isExpired(ct.endDate) ? "border-red-200 bg-red-50/30" : isExpiringSoon(ct.endDate) ? "border-orange-200 bg-orange-50/30" : "border-gray-100"}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600 font-bold">📄</span>
                      <div>
                        <div className="font-bold">{ct.companyName}</div>
                        <div className="text-sm text-gray-500">قرارداد: {ct.contractNumber} {ct.title && `— ${ct.title}`}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600 mt-2">
                      <span>📅 شروع: <b>{ct.startDate}</b></span>
                      <span>📅 پایان: <b>{ct.endDate}</b></span>
                    </div>
                    {ct.description && <p className="text-xs text-gray-500 mt-2">{ct.description}</p>}
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                      isExpired(ct.endDate) ? "bg-red-100 text-red-700" :
                      isExpiringSoon(ct.endDate) ? "bg-orange-100 text-orange-700 animate-pulse" :
                      "bg-green-100 text-green-700"
                    }`}>
                      {isExpired(ct.endDate) ? "⚠️ منقضی شده" : isExpiringSoon(ct.endDate) ? "⏰ رو به اتمام" : "✅ فعال"}
                    </span>
                    {ct.filePath && (
                      <a href={ct.filePath} target="_blank" rel="noopener noreferrer" className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100">
                        📥 دانلود
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
