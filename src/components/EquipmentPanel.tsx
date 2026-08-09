"use client";

import { formatPrice } from "@/lib/utils";

import { useState, useEffect } from "react";

interface EquipmentItem {
  id: number;
  name: string;
  categoryId: number | null;
  categoryName: string | null;
  description: string | null;
  unitPrice: string;
  pricePerPoint: boolean;
}

interface Category {
  id: number;
  name: string;
}

interface Param {
  id: number;
  categoryId: number | null;
  paramName: string;
  paramUnit: string | null;
  categoryName?: string | null;
}

export default function EquipmentPanel() {
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [params, setParams] = useState<Param[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showCatForm, setShowCatForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", categoryId: "", description: "", unitPrice: "0", pricePerPoint: false });
  const [catName, setCatName] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedCatForParams, setSelectedCatForParams] = useState<number | null>(null);
  const [newParamName, setNewParamName] = useState("");
  const [newParamUnit, setNewParamUnit] = useState("");
  const [showParamForm, setShowParamForm] = useState(false);
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editCatName, setEditCatName] = useState("");

  const loadData = () => {
    Promise.all([
      fetch("/api/equipment").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/equipment-params").then((r) => r.json()),
    ]).then(([e, c, p]) => {
      setEquipment(e);
      setCategories(c);
      setParams(p);
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    if (!form.name) return;
    setSaving(true);
    const payload = {
      name: form.name,
      categoryId: form.categoryId ? parseInt(form.categoryId) : null,
      description: form.description || null,
      unitPrice: form.unitPrice,
      pricePerPoint: form.pricePerPoint,
    };
    if (editingId) {
      await fetch(`/api/equipment/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch("/api/equipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    setForm({ name: "", categoryId: "", description: "", unitPrice: "0", pricePerPoint: false });
    setEditingId(null);
    setShowForm(false);
    setSaving(false);
    loadData();
  };

  const startEdit = (eq: EquipmentItem) => {
    setEditingId(eq.id);
    setForm({
      name: eq.name,
      categoryId: eq.categoryId?.toString() || "",
      description: eq.description || "",
      unitPrice: eq.unitPrice,
      pricePerPoint: eq.pricePerPoint,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("حذف تجهیز؟")) return;
    await fetch(`/api/equipment/${id}`, { method: "DELETE" });
    loadData();
  };

  const addCategory = async () => {
    if (!catName) return;
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName }),
    });
    setCatName("");
    setShowCatForm(false);
    loadData();
  };

  const updateCategory = async (catId: number) => {
    if (!editCatName) return;
    await fetch(`/api/categories/${catId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editCatName }),
    });
    setEditingCatId(null);
    setEditCatName("");
    loadData();
  };

  const deleteCategory = async (catId: number) => {
    if (!confirm("آیا از حذف این دسته‌بندی مطمئن هستید؟")) return;
    await fetch(`/api/categories/${catId}`, { method: "DELETE" });
    loadData();
  };

  const addParam = async () => {
    if (!newParamName || !selectedCatForParams) return;
    await fetch("/api/equipment-params", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: selectedCatForParams,
        paramName: newParamName,
        paramUnit: newParamUnit || null,
      }),
    });
    setNewParamName("");
    setNewParamUnit("");
    setShowParamForm(false);
    loadData();
  };

  const deleteParam = async (id: number) => {
    if (!confirm("حذف پارامتر؟")) return;
    await fetch(`/api/equipment-params/${id}`, { method: "DELETE" });
    loadData();
  };

  const getParamsForCategory = (catId: number | null) => {
    if (!catId) return [];
    return params.filter((p) => p.categoryId === catId);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-black">تجهیزات و پارامترها</h1>
        <div className="flex gap-3">
          <button
            onClick={() => setShowCatForm(!showCatForm)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition"
          >
            + دسته‌بندی جدید
          </button>
          <button
            onClick={() => { setEditingId(null); setForm({ name: "", categoryId: "", description: "", unitPrice: "0", pricePerPoint: false }); setShowForm(!showForm); }}
            className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg transition"
          >
            + تجهیز جدید
          </button>
        </div>
      </div>

      {showCatForm && (
        <div className="bg-purple-50 rounded-xl shadow-sm p-4 mb-4 flex gap-3">
          <input
            type="text"
            placeholder="نام دسته‌بندی (مثلا: انکوباتور)"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
          />
          <button onClick={addCategory} className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-purple-700">ذخیره</button>
          <button onClick={() => setShowCatForm(false)} className="text-gray-500 text-sm">انصراف</button>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="font-black text-lg mb-4">{editingId ? "ویرایش تجهیز" : "ثبت تجهیز جدید"}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">نام تجهیز *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white"
                placeholder="مثلا: انکوباتور دمایی"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">دسته‌بندی</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50"
              >
                <option value="">انتخاب کنید</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">قیمت واحد (ریال)</label>
              <input
                type="number"
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">توضیحات</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2.5 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50"
                placeholder="توضیحات"
              />
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                <input
                  type="checkbox"
                  checked={form.pricePerPoint}
                  onChange={(e) => setForm({ ...form, pricePerPoint: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm font-bold">قیمت بر اساس نقطه/پارامتر</span>
              </label>
            </div>
            {form.categoryId && getParamsForCategory(parseInt(form.categoryId)).length > 0 && (
              <div className="md:col-span-3 bg-blue-50 p-3 rounded-xl border border-blue-100">
                <div className="text-xs font-bold text-blue-700 mb-1">پارامترهای این دسته:</div>
                <div className="flex flex-wrap gap-2">
                  {getParamsForCategory(parseInt(form.categoryId)).map((p) => (
                    <span key={p.id} className="bg-white border border-blue-200 px-2 py-1 rounded-full text-xs">{p.paramName} {p.paramUnit ? `(${p.paramUnit})` : ""}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="px-4 py-2 border border-gray-300 rounded-xl text-sm">انصراف</button>
            <button
              onClick={handleSave}
              disabled={saving || !form.name}
              className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-6 py-2 rounded-xl text-sm font-bold disabled:opacity-50"
            >
              {saving ? "ذخیره..." : editingId ? "ویرایش" : "ذخیره"}
            </button>
          </div>
        </div>
      )}

      {/* Categories with params */}
      {categories.length > 0 && (
        <div className="mb-6 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-black mb-3 flex items-center gap-2"><span className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center">🏷️</span> دسته‌بندی‌ها و پارامترها</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((c) => {
              const catParams = getParamsForCategory(c.id);
              return (
                <div key={c.id} className="border border-gray-100 rounded-xl p-4 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    {editingCatId === c.id ? (
                      <div className="flex gap-2 flex-1 ml-2">
                        <input type="text" value={editCatName} onChange={(e) => setEditCatName(e.target.value)} className="flex-1 px-2 py-1 border rounded text-sm" />
                        <button onClick={() => updateCategory(c.id)} className="bg-indigo-600 text-white px-2 py-1 rounded text-xs">ذخیره</button>
                        <button onClick={() => setEditingCatId(null)} className="text-xs text-gray-500">✕</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{c.name}</span>
                        <button onClick={() => { setEditingCatId(c.id); setEditCatName(c.name); }} className="text-xs text-indigo-600 hover:text-indigo-800">✏️</button>
                        <button onClick={() => deleteCategory(c.id)} className="text-xs text-red-500 hover:text-red-700">🗑</button>
                      </div>
                    )}
                    <button
                      onClick={() => { setSelectedCatForParams(c.id); setShowParamForm(true); }}
                      className="text-xs bg-white border px-2 py-1 rounded-lg hover:bg-indigo-50"
                    >
                      + پارامتر
                    </button>
                  </div>
                  {catParams.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {catParams.map((p) => (
                        <span key={p.id} className="bg-white border px-2 py-1 rounded-full text-xs flex items-center gap-1">
                          {p.paramName} {p.paramUnit && <span className="text-gray-400">({p.paramUnit})</span>}
                          <button onClick={() => deleteParam(p.id)} className="text-red-400 hover:text-red-600 ml-1">✕</button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-gray-400">پارامتری تعریف نشده — مثلا: نقطه دمایی, نقطه رطوبتی, اندازه</div>
                  )}
                  {showParamForm && selectedCatForParams === c.id && (
                    <div className="mt-3 bg-white p-3 rounded-xl border flex gap-2">
                      <input
                        type="text"
                        placeholder="نام پارامتر"
                        value={newParamName}
                        onChange={(e) => setNewParamName(e.target.value)}
                        className="flex-1 px-2 py-1.5 border rounded text-sm"
                      />
                      <input
                        type="text"
                        placeholder="واحد"
                        value={newParamUnit}
                        onChange={(e) => setNewParamUnit(e.target.value)}
                        className="w-24 px-2 py-1.5 border rounded text-sm"
                      />
                      <button onClick={addParam} className="bg-indigo-600 text-white px-3 py-1.5 rounded text-xs">افزودن</button>
                      <button onClick={() => setShowParamForm(false)} className="text-xs">✕</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent mx-auto" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-right font-bold text-gray-600">نام تجهیز</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">دسته‌بندی</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">پارامترها</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">قیمت واحد</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">نقطه‌ای</th>
                <th className="px-4 py-3 text-right font-bold text-gray-600">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {equipment.map((e) => {
                const catParams = getParamsForCategory(e.categoryId);
                return (
                  <tr key={e.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{e.name}</td>
                    <td className="px-4 py-3">{e.categoryName || "-"}</td>
                    <td className="px-4 py-3">
                      {catParams.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {catParams.slice(0, 3).map((p) => (
                            <span key={p.id} className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded text-xs">{p.paramName}</span>
                          ))}
                          {catParams.length > 3 && <span className="text-xs text-gray-400">+{catParams.length - 3}</span>}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{formatPrice(e.unitPrice)} ریال</td>
                    <td className="px-4 py-3">{e.pricePerPoint ? "✅ نقطه‌ای/پارامتری" : "ثابت"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => startEdit(e)} className="text-indigo-600 hover:text-indigo-800 text-xs bg-indigo-50 px-2 py-1 rounded">ویرایش</button>
                        <button onClick={() => handleDelete(e.id)} className="text-red-500 hover:text-red-700 text-xs">حذف</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
