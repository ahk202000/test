"use client";

import { useState, useEffect } from "react";
import type { UserInfo } from "@/app/page";

interface WorkflowItem {
  id: number;
  letterId: number | null;
  proformaId: number | null;
  fromUserName: string | null;
  toDepartment: string | null;
  action: string;
  comment: string | null;
  isRead: boolean;
  createdAt: string;
  letterNumber: string | null;
  proformaNumber: string | null;
}

interface Props {
  user: UserInfo;
  onViewLetter: (id: number) => void;
  onViewProforma: (id: number) => void;
}

const actionLabels: Record<string, string> = {
  refer: "ارجاع",
  submit: "ارسال برای تایید",
  approved: "تایید",
  rejected: "رد",
  revised: "نیاز به اصلاح",
};

export default function Kartabl({ user, onViewLetter, onViewProforma }: Props) {
  const [items, setItems] = useState<WorkflowItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "letters" | "proformas">("all");

  useEffect(() => {
    const params = new URLSearchParams();
    if (user.departmentName) params.set("department", user.departmentName);
    params.set("userId", user.id.toString());

    fetch(`/api/workflow?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        setItems(Array.isArray(d) ? d : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user]);

  const filtered = items.filter((it) => {
    if (filter === "letters") return !!it.letterId;
    if (filter === "proformas") return !!it.proformaId;
    return true;
  });

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mx-auto" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">📥 کارتابل {user.departmentName || ""}</h1>
        <p className="text-gray-500 text-sm mt-1">
          کاربر: {user.fullName} • واحد: {user.departmentName || "بدون واحد"} • {items.length} مورد ارجاعی
        </p>
      </div>

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setFilter("all")}
          className={`px-4 py-2 rounded-lg text-sm ${filter === "all" ? "bg-blue-600 text-white" : "bg-white border"}`}
        >
          همه ({items.length})
        </button>
        <button
          onClick={() => setFilter("letters")}
          className={`px-4 py-2 rounded-lg text-sm ${filter === "letters" ? "bg-blue-600 text-white" : "bg-white border"}`}
        >
          نامه‌ها ({items.filter((i) => i.letterId).length})
        </button>
        <button
          onClick={() => setFilter("proformas")}
          className={`px-4 py-2 rounded-lg text-sm ${filter === "proformas" ? "bg-blue-600 text-white" : "bg-white border"}`}
        >
          پیش‌فاکتورها ({items.filter((i) => i.proformaId).length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-gray-500">موردی در کارتابل شما وجود ندارد</p>
          <p className="text-xs text-gray-400 mt-2">
            نامه‌ها و پیش‌فاکتورهای ارجاع شده به "{user.departmentName}" اینجا نمایش داده می‌شوند
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((it) => (
            <div key={it.id} className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition border-r-4 border-blue-500">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      it.letterId ? "bg-blue-100 text-blue-800" : "bg-green-100 text-green-800"
                    }`}>
                      {it.letterId ? "📨 نامه" : "📋 پیش‌فاکتور"}
                    </span>
                    <span className="font-bold text-sm">
                      {it.letterNumber || it.proformaNumber || `#${it.letterId || it.proformaId}`}
                    </span>
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                      {actionLabels[it.action] || it.action}
                    </span>
                  </div>

                  <div className="text-sm text-gray-600">
                    {it.fromUserName && <span>از: {it.fromUserName} • </span>}
                    {it.toDepartment && <span>به: {it.toDepartment} • </span>}
                    <span className="text-xs text-gray-400">
                      {new Date(it.createdAt).toLocaleDateString("fa-IR")} {new Date(it.createdAt).toLocaleTimeString("fa-IR")}
                    </span>
                  </div>

                  {it.comment && (
                    <div className="mt-2 text-sm bg-yellow-50 border border-yellow-200 rounded p-2 text-yellow-800">
                      💬 {it.comment}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 ml-4">
                  {it.letterId && (
                    <button
                      onClick={() => onViewLetter(it.letterId!)}
                      className="bg-blue-600 text-white px-4 py-1.5 rounded text-xs hover:bg-blue-700"
                    >
                      مشاهده نامه
                    </button>
                  )}
                  {it.proformaId && (
                    <button
                      onClick={() => onViewProforma(it.proformaId!)}
                      className="bg-green-600 text-white px-4 py-1.5 rounded text-xs hover:bg-green-700"
                    >
                      مشاهده پیش‌فاکتور
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
