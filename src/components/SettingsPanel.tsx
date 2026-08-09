"use client";

import { useState, useEffect } from "react";
import type { UserInfo } from "@/app/page";

interface Setting {
  id: number;
  settingKey: string;
  settingValue: string;
  year: number | null;
}

interface ProformaType {
  id: number;
  name: string;
  code: string;
  defaultTextBefore: string | null;
  defaultTextAfter: string | null;
  defaultTextLastPage: string | null;
  signatureText: string | null;
}

interface Props {
  user: UserInfo;
}

const settingLabels: Record<string, string> = {
  letter_format: "فرمت شماره نامه",
  letter_sequence: "شماره فعلی نامه",
  proforma_format: "فرمت شماره پیش فاکتور",
  proforma_sequence: "شماره فعلی پیش فاکتور",
  tax_percent: "درصد ارزش افزوده",
  insurance_percent: "درصد بیمه",
  save_path: "مسیر پایه ذخیره فایل‌ها",
};

export default function SettingsPanel({ user }: Props) {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [types, setTypes] = useState<ProformaType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<ProformaType | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/proforma-types").then((r) => r.json()),
    ]).then(([s, t]) => {
      setSettings(s);
      setTypes(t);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const updateSetting = async (id: number, settingValue: string) => {
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, settingValue }),
    });
    setSettings(settings.map((s) => (s.id === id ? { ...s, settingValue } : s)));
  };

  const saveType = async () => {
    if (!selectedType) return;
    setSaving(true);
    await fetch("/api/proforma-types", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selectedType),
    });
    setTypes(types.map((t) => (t.id === selectedType.id ? selectedType : t)));
    setSaving(false);
    alert("ذخیره شد");
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mx-auto" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">تنظیمات سیستم</h1>

      {/* General Settings */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h2 className="font-bold text-lg mb-4">تنظیمات عمومی</h2>
        <div className="space-y-4">
          {settings.map((s) => (
            <div key={s.id} className="flex items-center gap-4">
              <label className="w-48 text-sm font-medium text-gray-700">
                {settingLabels[s.settingKey] || s.settingKey}
              </label>
              <input
                type="text"
                value={s.settingValue}
                onChange={(e) => setSettings(settings.map((x) => (x.id === s.id ? { ...x, settingValue: e.target.value } : x)))}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none max-w-xs"
              />
              <button
                onClick={() => updateSetting(s.id, s.settingValue)}
                className="bg-blue-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                ذخیره
              </button>
              {s.year && <span className="text-xs text-gray-400">سال: {s.year}</span>}
            </div>
          ))}
        </div>
        <div className="mt-4 text-xs text-gray-400">
          <p>فرمت‌های قابل استفاده: {"{YEAR}"} - سال، {"{SEQ}"} - شماره (با صفر)، {"{NUM}"} - شماره (بدون صفر)</p>
        </div>
      </div>

      {/* Proforma Type Texts */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="font-bold text-lg mb-4">متون پیش‌فرض انواع پیش فاکتور</h2>
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
          {types.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedType(t)}
              className={`px-4 py-2 rounded-lg text-sm transition ${
                selectedType?.id === t.id ? "bg-blue-600 text-white" : "bg-gray-100 hover:bg-gray-200"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        {selectedType && (
          <div className="space-y-4 border-t pt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">متن قبل از اقلام</label>
              <textarea
                rows={4}
                value={selectedType.defaultTextBefore || ""}
                onChange={(e) => setSelectedType({ ...selectedType, defaultTextBefore: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">متن بعد از اقلام</label>
              <textarea
                rows={4}
                value={selectedType.defaultTextAfter || ""}
                onChange={(e) => setSelectedType({ ...selectedType, defaultTextAfter: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">متن امضا</label>
              <textarea
                rows={3}
                value={selectedType.signatureText || ""}
                onChange={(e) => setSelectedType({ ...selectedType, signatureText: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">صفحه آخر</label>
              <textarea
                rows={4}
                value={selectedType.defaultTextLastPage || ""}
                onChange={(e) => setSelectedType({ ...selectedType, defaultTextLastPage: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <button
              onClick={saveType}
              disabled={saving}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-xl font-medium transition disabled:opacity-50"
            >
              {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
