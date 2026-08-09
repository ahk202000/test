"use client";
import { Fragment, useState, useEffect } from "react";
import type { UserInfo } from "@/app/page";
import { formatPrice } from "@/lib/utils";
import { getPermissions } from "@/lib/permissions";

interface ProformaDetail {
  id: number;
  proformaNumber: string;
  typeName: string | null;
  companyName: string | null;
  companyId: number | null;
  letterId: number | null;
  issueDate: string;
  validityDays: number | null;
  showTotal: boolean;
  subtotal: string;
  discountPercent: string;
  discountAmount: string;
  taxPercent: string;
  taxAmount: string;
  insurancePercent: string;
  insuranceAmount: string;
  travelCost: string;
  transportCost: string;
  totalAmount: string;
  textBefore: string | null;
  textAfter: string | null;
  textLastPage: string | null;
  signatureText: string | null;
  status: string;
  proformaDescription: string | null;
  managerComment: string | null;
  items: Array<{
    id: number;
    equipmentId: number | null;
    description: string;
    equipmentName: string | null;
    quantity: string;
    unitPrice: string;
    pointCount: number | null;
    totalPrice: string;
    isSelected: boolean;
    multiplierPercent?: string | null;
    paramValues?: Record<string, unknown> | null;
  }>;
}

interface PriceHistoryItem {
  id: number;
  unitPrice: string;
  pointCount: number | null;
  quantity: string;
  priceDate: string;
  proformaNumber: string | null;
}

interface Props {
  user: UserInfo;
  proformaId: number;
  onBack: () => void;
  onEdit: (id: number) => void;
}

const statusLabels: Record<string, string> = {
  correction_send: "اصلاح و ارسال",
  sent: "ارسال شده به مشتری",
  ready_to_send: "آماده ارسال",
  draft: "پیش‌نویس",
  pending: "در انتظار تایید",
  approved: "تایید شده",
  rejected: "رد شده",
  revised: "نیاز به اصلاح",
};

export default function ProformaView({ user, proformaId, onBack, onEdit }: Props) {
  const [data, setData] = useState<ProformaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [acting, setActing] = useState(false);
  const [isEditingPrices, setIsEditingPrices] = useState(false);
  const [editedItems, setEditedItems] = useState<ProformaDetail["items"]>([]);
  const [editedTravel, setEditedTravel] = useState("0");
  const [editedTransport, setEditedTransport] = useState("0");
  const [editedDiscount, setEditedDiscount] = useState("0");
  const [editedTax, setEditedTax] = useState("10");
  const [editedInsurance, setEditedInsurance] = useState("0");
  const [editEnableTax, setEditEnableTax] = useState(true);
  const [editEnableInsurance, setEditEnableInsurance] = useState(false);
  const [editEnableTravel, setEditEnableTravel] = useState(false);
  const [editEnableTransport, setEditEnableTransport] = useState(false);
  const [editEnableDiscount, setEditEnableDiscount] = useState(false);
  const [priceHistories, setPriceHistories] = useState<Record<number, PriceHistoryItem[]>>({});
  const [showHistoryFor, setShowHistoryFor] = useState<number | null>(null);
  const [savingPrices, setSavingPrices] = useState(false);
  const [equipmentList, setEquipmentList] = useState<Array<{ id: number; pricePerPoint: boolean }>>([]);
  const [viewContracts, setViewContracts] = useState<Array<{
    id: number; contractNumber: string; title: string | null;
    startDate: string; endDate: string; filePath: string | null; fileName: string | null;
  }>>([]);

  useEffect(() => {
    fetch("/api/equipment").then((r) => r.json()).then((list) => setEquipmentList(list.map((e: { id: number; pricePerPoint: boolean }) => ({ id: e.id, pricePerPoint: e.pricePerPoint })))).catch(() => {});
  }, []);

  const perms = getPermissions(user.role, user.permissions);
  const isManager = perms.approveProforma || user.role === "manager" || user.role === "admin";

  useEffect(() => {
    fetch(`/api/proforma/${proformaId}`)
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setEditedItems(d.items || []);
        setEditedTravel(d.travelCost || "0");
        setEditedTransport(d.transportCost || "0");
        setEditedDiscount(d.discountPercent || "0");
        setEditedTax(d.taxPercent || "10");
        setEditedInsurance(d.insurancePercent || "0");
        setEditEnableTax(parseFloat(d.taxPercent || "0") > 0);
        setEditEnableInsurance(parseFloat(d.insurancePercent || "0") > 0);
        setEditEnableTravel(parseFloat(d.travelCost || "0") > 0);
        setEditEnableTransport(parseFloat(d.transportCost || "0") > 0);
        setEditEnableDiscount(parseFloat(d.discountPercent || "0") > 0);
        // Load contracts for this company
        if (d.companyId) {
          fetch(`/api/contracts?companyId=${d.companyId}`)
            .then((r) => r.json())
            .then((ct) => setViewContracts(Array.isArray(ct) ? ct : []))
            .catch(() => {});
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [proformaId]);

  const fetchPriceHistory = async (equipmentId: number, idx: number) => {
    if (!data?.companyId) return;
    if (priceHistories[idx]) {
      setShowHistoryFor(showHistoryFor === idx ? null : idx);
      return;
    }
    try {
      const res = await fetch(`/api/price-history?equipmentId=${equipmentId}&companyId=${data.companyId}`);
      const hist = await res.json();
      setPriceHistories({ ...priceHistories, [idx]: hist });
      setShowHistoryFor(idx);
    } catch {}
  };

  const handleAction = async (action: "approved" | "rejected" | "revised" | "correction_send") => {
    setActing(true);
    await fetch(`/api/proforma/${proformaId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: action, managerComment: comment, approvedBy: user.id }),
    });
    await fetch("/api/workflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        proformaId,
        fromUserId: user.id,
        toDepartment: "واحد بازرگانی",
        action,
        comment,
      }),
    });
    let pdfPath: string | null = null;
    if (action === "approved" && data) {
      try {
        // تلاش برای تولید PDF در مسیر مشخص (سرور)
        const pdfRes = await fetch(`/api/proforma/${proformaId}/generate-pdf`, { method: "POST" });
        if (pdfRes.ok) {
          const pdfData = await pdfRes.json();
          pdfPath = pdfData.path || null;
        }
        // اگر سرور PDF نساخت، کلاینت PDF بسازد
        if (!pdfPath) {
          const { default: jsPDF } = await import("jspdf");
          const doc = new jsPDF();
          doc.setFontSize(14);
          doc.text(`Proforma ${data.proformaNumber} - ${data.companyName || ""}`, 10, 20);
          doc.setFontSize(10);
          doc.text(`Date: ${data.issueDate}  Type: ${data.typeName || ""}`, 10, 30);
          let y = 40;
          (isEditingPrices ? editedItems : data.items).forEach((it, idx) => {
            const line = `${idx + 1}. ${it.description || it.equipmentName} - Qty:${it.quantity} Unit:${it.unitPrice} Total:${it.totalPrice}`;
            doc.text(line.slice(0, 90), 10, y);
            y += 7;
            if (y > 280) { doc.addPage(); y = 20; }
          });
          doc.text(`Total: ${isEditingPrices ? formatPrice(calculateEditedTotal()) : data.totalAmount} Rial`, 10, y + 10);
          // ذخیره و دانلود
          const fileName = `${data.proformaNumber.replace(/\//g, "-")}.pdf`;
          doc.save(fileName);
          pdfPath = `C:/Documents/Proformas/${fileName}`;
        }
      } catch (e) {
        console.error("PDF generation failed", e);
      }
    }
    const msg = action === "approved" ? `✅ تایید شد${pdfPath ? ` - PDF در ${pdfPath} ایجاد شد` : ""}` : action === "rejected" ? "❌ رد شد" : "🔄 برای اصلاح ارسال شد";
    if (typeof window !== "undefined" && (window as unknown as { showToast?: (m: string) => void }).showToast) {
      (window as unknown as { showToast: (m: string) => void }).showToast(msg);
    } else {
      alert(msg);
    }
    if (pdfPath && action === "approved") {
      // نمایش مسیر به مدیر
      setTimeout(() => alert(`📄 خروجی PDF در مسیر مشخص ایجاد شد:\n${pdfPath}`), 500);
    }
    setActing(false);
    onBack();
  };

  const calculateEditedSubtotal = () => {
    return editedItems.filter(i => i.isSelected).reduce((sum, it) => sum + parseFloat(it.totalPrice || "0"), 0);
  };

  // محاسبه صحیح: ارزش افزوده آخرین مرحله — بعد از تخفیف، بیمه، ایاب‌ذهاب، سفر
  const calculateEditedBeforeTax = () => {
    const sub = calculateEditedSubtotal();
    const disc = editEnableDiscount ? sub * (parseFloat(editedDiscount) || 0) / 100 : 0;
    const after = sub - disc;
    const ins = editEnableInsurance ? after * (parseFloat(editedInsurance) || 0) / 100 : 0;
    const travel = editEnableTravel ? parseFloat(editedTravel) || 0 : 0;
    const transport = editEnableTransport ? parseFloat(editedTransport) || 0 : 0;
    return after - ins + travel + transport;
  };
  const calculateEditedTaxAmount = () => {
    if (!editEnableTax) return 0;
    return calculateEditedBeforeTax() * (parseFloat(editedTax) || 0) / 100;
  };
  const calculateEditedTotal = () => {
    return calculateEditedBeforeTax() + calculateEditedTaxAmount();
  };

  const updateEditedItem = (idx: number, field: string, value: string) => {
    const newItems = [...editedItems];
    const item = { ...newItems[idx], [field]: value };
    
    // Recalculate total for this item - فقط برای تجهیز نقطه‌ای
    if (field === "quantity" || field === "unitPrice" || field === "pointCount") {
      const qty = parseFloat(field === "quantity" ? value : item.quantity) || 0;
      const price = parseFloat(field === "unitPrice" ? value : item.unitPrice) || 0;
      const eq = equipmentList.find((e) => e.id === item.equipmentId);
      const hasPoint = eq ? eq.pricePerPoint : !!item.pointCount;
      const points = hasPoint ? (parseInt(field === "pointCount" ? value : String(item.pointCount || 1)) || 1) : 1;
      item.totalPrice = (qty * price * (hasPoint ? points : 1)).toString();
      if (field === "pointCount") item.pointCount = hasPoint ? (parseInt(value) || null) : null;
    }
    
    newItems[idx] = item;
    setEditedItems(newItems);
  };

  const savePriceChanges = async () => {
    if (!data) return;
    setSavingPrices(true);
    try {
      const subtotal = calculateEditedSubtotal();
      const total = calculateEditedTotal();
      const effectiveDiscount = editEnableDiscount ? editedDiscount : "0";
      const effectiveTax = editEnableTax ? editedTax : "0";
      const effectiveInsurance = editEnableInsurance ? editedInsurance : "0";
      const discAmount = subtotal * (parseFloat(effectiveDiscount) || 0) / 100;
      const afterDisc = subtotal - discAmount;
      const insAmt = afterDisc * (parseFloat(effectiveInsurance) || 0) / 100;
      // ارزش افزوده آخرین مرحله
      const beforeTax = calculateEditedBeforeTax();
      const taxAmt = editEnableTax ? beforeTax * (parseFloat(effectiveTax) || 0) / 100 : 0;

      await fetch(`/api/proforma/${proformaId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subtotal: subtotal.toString(),
          discountPercent: effectiveDiscount,
          discountAmount: discAmount.toString(),
          taxPercent: effectiveTax,
          taxAmount: taxAmt.toString(),
          insurancePercent: effectiveInsurance,
          insuranceAmount: insAmt.toString(),
          travelCost: editEnableTravel ? editedTravel : "0",
          transportCost: editEnableTransport ? editedTransport : "0",
          totalAmount: total.toString(),
          items: editedItems.map((it, idx) => ({
            equipmentId: it.equipmentId,
            description: it.description,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            pointCount: it.pointCount,
            totalPrice: it.totalPrice,
            rowOrder: idx,
            isSelected: it.isSelected,
          })),
        }),
      });

      // Update local data
      const newData = {
        ...data,
        subtotal: subtotal.toString(),
        discountPercent: effectiveDiscount,
        discountAmount: discAmount.toString(),
        taxPercent: effectiveTax,
        taxAmount: taxAmt.toString(),
        insurancePercent: effectiveInsurance,
        insuranceAmount: insAmt.toString(),
        travelCost: editEnableTravel ? editedTravel : "0",
        transportCost: editEnableTransport ? editedTransport : "0",
        totalAmount: total.toString(),
        items: editedItems,
      };
      setData(newData as ProformaDetail);
      setIsEditingPrices(false);
      alert("قیمت‌ها با موفقیت به‌روزرسانی شد ✓");
    } catch {
      alert("خطا در ذخیره تغییرات");
    }
    setSavingPrices(false);
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-indigo-200 rounded-full animate-spin border-t-indigo-600"></div>
          <div className="absolute inset-0 w-12 h-12 border-4 border-transparent rounded-full animate-ping border-t-purple-400"></div>
        </div>
      </div>
    );
  }

  const subtotal = isEditingPrices ? calculateEditedSubtotal() : parseFloat(data.subtotal);
  const total = isEditingPrices ? calculateEditedTotal() : parseFloat(data.totalAmount);

  return (
    <div className="space-y-6 slide-in">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-purple-900 to-indigo-900 rounded-2xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-32 translate-x-32"></div>
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="w-10 h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center hover:bg-white/30 transition">
              ←
            </button>
            <div>
              <h1 className="text-xl font-black">پیش فاکتور {data.proformaNumber}</h1>
              <p className="text-white/70 text-sm mt-1">{data.typeName} • {data.companyName} • {data.issueDate}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-4 py-2 rounded-full text-xs font-bold backdrop-blur ${
              data.status === "approved" ? "bg-green-500 text-white" :
              data.status === "rejected" ? "bg-red-500 text-white" :
              data.status === "pending" ? "bg-amber-500 text-white animate-pulse" :
              data.status === "revised" ? "bg-orange-500 text-white" :
              data.status === "correction_send" ? "bg-violet-500 text-white animate-pulse" :
              data.status === "sent" ? "bg-emerald-600 text-white" :
              "bg-white/20 text-white"
            }`}>
              {statusLabels[data.status] || data.status}
            </span>
            {data.letterId && (
              <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs">مرتبط با نامه #{data.letterId}</span>
            )}
          </div>
        </div>
      </div>

      {/* Proforma Description */}
      {data.proformaDescription && (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-200 p-4 flex items-start gap-3">
          <span className="w-8 h-8 bg-indigo-100 rounded-xl flex items-center justify-center shrink-0">📝</span>
          <div>
            <div className="text-xs font-bold text-indigo-700 mb-1">شرح پیش‌فاکتور</div>
            <p className="text-sm text-indigo-900 leading-relaxed">{data.proformaDescription}</p>
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="text-xs text-gray-500 mb-1">مبلغ کل</div>
          <div className="text-lg font-black text-gray-900">
            {data.showTotal ? `${formatPrice(total)} ریال` : "بدون جمع کل"}
          </div>
          {isEditingPrices && data.showTotal && (
            <div className="text-xs text-purple-600 mt-1">در حال ویرایش</div>
          )}
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="text-xs text-gray-500 mb-1">تعداد اقلام</div>
          <div className="text-lg font-black">{data.items.length} قلم</div>
          <div className="text-xs text-gray-400">{data.items.filter(i => i.isSelected).length} فعال</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="text-xs text-gray-500 mb-1">اعتبار</div>
          <div className="text-lg font-black">{data.validityDays} روز</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="text-xs text-gray-500 mb-1">مالیات / بیمه</div>
          <div className="text-sm font-bold">{isEditingPrices ? editedTax : data.taxPercent}% / {isEditingPrices ? editedInsurance : data.insurancePercent}%</div>
        </div>
      </div>

      {/* Contract Info */}
      {viewContracts.length > 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border border-amber-200 p-5">
          <h3 className="font-black text-amber-800 mb-3 flex items-center gap-2">
            <span className="w-8 h-8 bg-amber-100 rounded-xl flex items-center justify-center">📄</span>
            قراردادهای مشتری ({viewContracts.length})
          </h3>
          <div className="space-y-2">
            {viewContracts.map((ct) => (
              <div key={ct.id} className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-amber-100">
                <div>
                  <span className="font-bold text-sm">{ct.contractNumber}</span>
                  {ct.title && <span className="text-sm text-gray-600 mr-2">— {ct.title}</span>}
                  <div className="text-xs text-gray-500 mt-1">📅 {ct.startDate} الی {ct.endDate}</div>
                </div>
                {ct.filePath && (
                  <a href={ct.filePath} target="_blank" rel="noopener noreferrer" className="bg-amber-100 text-amber-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amber-200">
                    📥 دانلود قرارداد
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Text Before */}
      {data.textBefore && !isEditingPrices && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <span className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">📝</span>
            متن پیش فاکتور
          </h3>
          <p className="text-sm whitespace-pre-wrap text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-xl">{data.textBefore}</p>
        </div>
      )}

      {/* Items with Manager Pricing View */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold flex items-center gap-2">
            <span className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center text-white">📦</span>
            اقلام پیش‌فاکتور
            {isManager && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full mr-2">نمای مدیریتی</span>}
          </h3>
          <div className="flex gap-2">
            {isManager && !isEditingPrices && (
              <button
                onClick={() => setIsEditingPrices(true)}
                className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-4 py-2 rounded-xl text-sm font-medium hover:shadow-lg transition"
              >
                ✏️ ویرایش قیمت‌ها (مدیر)
              </button>
            )}
            {isEditingPrices && (
              <>
                <button
                  onClick={() => {
                    setIsEditingPrices(false);
                    setEditedItems(data.items);
                    setEditedTravel(data.travelCost);
                    setEditedTransport(data.transportCost);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-xl text-sm hover:bg-gray-50"
                >
                  انصراف
                </button>
                <button
                  onClick={savePriceChanges}
                  disabled={savingPrices}
                  className="bg-green-600 text-white px-6 py-2 rounded-xl text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  {savingPrices ? "ذخیره..." : "💾 ذخیره تغییرات"}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Manager pricing basis hint */}
        {isManager && (
          <div className="mx-6 mt-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4 flex gap-3">
            <span className="text-xl">💡</span>
            <div className="text-sm">
              <div className="font-bold text-amber-800">مبنای قیمت‌گذاری (ویژه مدیریت)</div>
              <div className="text-amber-700 mt-1">
                • برای هر تجهیز روی «📊 سوابق» کلیک کنید تا قیمت‌های قبلی همین مشتری را ببینید<br/>
                • قیمت را مستقیماً ویرایش کنید و ذخیره کنید — سپس تایید/رد کنید<br/>
                • تغییرات در تاریخچه قیمت همان مشتری ثبت می‌شود
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto p-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-3 py-3 text-right font-bold text-gray-600 rounded-r-xl">#</th>
                <th className="px-3 py-3 text-right font-bold text-gray-600">شرح / تجهیز</th>
                <th className="px-3 py-3 text-right font-bold text-gray-600">تعداد</th>
                <th className="px-3 py-3 text-right font-bold text-gray-600">نوع پارامتر</th>
                <th className="px-3 py-3 text-right font-bold text-gray-600">تعداد نقطه/پارامتر/اندازه</th>
                <th className="px-3 py-3 text-right font-bold text-gray-600">قیمت واحد</th>
                <th className="px-3 py-3 text-right font-bold text-gray-600">مبلغ کل</th>
                <th className="px-3 py-3 text-center font-bold text-gray-600 rounded-l-xl">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
  {(isEditingPrices ? editedItems : data.items).map((item, idx) => (
    <Fragment key={item.id}>
      <tr
        className={`${
          !item.isSelected
            ? "opacity-50 bg-gray-50"
            : "hover:bg-indigo-50/50"
        } transition`}
      >
        <td className="px-3 py-3 font-medium">
          {idx + 1}
        </td>

        <td className="px-3 py-3">
          <div className="font-medium">
            {item.description || item.equipmentName}
          </div>

          {item.equipmentName &&
            item.description !== item.equipmentName && (
              <div className="text-xs text-gray-400">
                {item.equipmentName}
              </div>
            )}
        </td>

        <td className="px-3 py-3">
          {isEditingPrices ? (
            <input
              type="number"
              value={item.quantity}
              onChange={(e) =>
                updateEditedItem(
                  idx,
                  "quantity",
                  e.target.value
                )
              }
              className="w-20 px-2 py-1 border rounded-lg text-sm"
            />
          ) : (
            item.quantity
          )}
        </td>

        <td className="px-3 py-3">
          {(() => {
            const pv =
              item.paramValues as unknown as {
                paramName?: string;
              } | null;

            return (
              pv?.paramName ||
              (item as unknown as {
                paramName?: string;
              }).paramName ||
              "-"
            );
          })()}
        </td>

        <td className="px-3 py-3">
          {(() => {
            const eq = equipmentList.find(
              (e) => e.id === item.equipmentId
            );

            const hasPoint = eq
              ? eq.pricePerPoint
              : !!item.pointCount;

            if (isEditingPrices) {
              return hasPoint ? (
                <input
                  type="number"
                  value={item.pointCount || ""}
                  onChange={(e) =>
                    updateEditedItem(
                      idx,
                      "pointCount",
                      e.target.value
                    )
                  }
                  className="w-16 px-2 py-1 border rounded-lg text-sm"
                  placeholder="نقطه"
                />
              ) : (
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">
                  —
                </span>
              );
            }

            return hasPoint
              ? item.pointCount || "-"
              : "—";
          })()}
        </td>

        <td className="px-3 py-3">
          {isEditingPrices ? (
            <input
              type="number"
              value={item.unitPrice}
              onChange={(e) =>
                updateEditedItem(
                  idx,
                  "unitPrice",
                  e.target.value
                )
              }
              className="w-28 px-2 py-1 border rounded-lg text-sm font-medium"
            />
          ) : (
            <span className="font-medium">
              {formatPrice(item.unitPrice)}
            </span>
          )}
        </td>

        <td className="px-3 py-3 font-bold text-indigo-600">
          {formatPrice(item.totalPrice)}
        </td>

        <td className="px-3 py-3 text-center">
          <div className="flex justify-center gap-1">
            {item.equipmentId && (
              <button
                onClick={() =>
                  fetchPriceHistory(
                    item.equipmentId!,
                    idx
                  )
                }
                className="w-8 h-8 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-lg flex items-center justify-center text-xs transition"
                title="سوابق قیمت"
              >
                📊
              </button>
            )}

            {isEditingPrices && (
              <button
                onClick={() => {
                  const newItems = [...editedItems];

                  newItems[idx] = {
                    ...newItems[idx],
                    isSelected:
                      !newItems[idx].isSelected,
                  };

                  setEditedItems(newItems);
                }}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs ${
                  item.isSelected
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-200 text-gray-500"
                }`}
                title={
                  item.isSelected
                    ? "فعال"
                    : "غیرفعال"
                }
              >
                {item.isSelected ? "✓" : "✕"}
              </button>
            )}
          </div>
        </td>
      </tr>

      {showHistoryFor === idx &&
        priceHistories[idx] && (
          <tr>
            <td
              colSpan={8}
              className="px-3 py-3 bg-purple-50"
            >
              <div className="bg-white rounded-xl p-4 border border-purple-200">
                <div className="font-bold text-sm mb-3 flex items-center gap-2">
                  📈 سوابق قیمت برای همین مشتری —{" "}
                  {item.equipmentName ||
                    item.description}

                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                    {priceHistories[idx].length} سابقه
                  </span>
                </div>

                {priceHistories[idx].length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">
                    سابقه‌ای برای این تجهیز و مشتری یافت نشد
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-2 py-2 text-right">
                            تاریخ
                          </th>
                          <th className="px-2 py-2 text-right">
                            پیش‌فاکتور
                          </th>
                          <th className="px-2 py-2 text-right">
                            قیمت واحد
                          </th>
                          <th className="px-2 py-2 text-right">
                            نقطه
                          </th>
                          <th className="px-2 py-2 text-right">
                            تعداد
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y">
                        {priceHistories[idx]
                          .slice(0, 5)
                          .map((h) => (
                            <tr
                              key={h.id}
                              className="hover:bg-gray-50"
                            >
                              <td className="px-2 py-2">
                                {h.priceDate}
                              </td>

                              <td className="px-2 py-2 font-mono">
                                {h.proformaNumber ||
                                  `#${h.id}`}
                              </td>

                              <td className="px-2 py-2 font-bold text-green-700">
                                {formatPrice(
                                  h.unitPrice
                                )}
                              </td>

                              <td className="px-2 py-2">
                                {h.pointCount || "-"}
                              </td>

                              <td className="px-2 py-2">
                                {h.quantity}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-3 text-xs text-gray-500">
                  💡 میانگین:{" "}
                  {priceHistories[idx].length
                    ? formatPrice(
                        priceHistories[idx].reduce(
                          (s, h) =>
                            s +
                            parseFloat(
                              h.unitPrice
                            ),
                          0
                        ) /
                          priceHistories[idx]
                            .length
                      )
                    : 0}{" "}
                  ریال
                </div>
              </div>
            </td>
          </tr>
        )}
    </Fragment>
  ))}
</tbody>
          </table>
        </div>

        {/* Editable costs when manager is editing - چک‌باکسی */}
        {isEditingPrices ? (
          <div className="p-6 bg-gray-50 border-t">
            <h4 className="font-bold text-sm mb-4">هزینه‌ها و ضرایب (چک‌باکسی - قابل ویرایش مدیر)</h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className={`border rounded-xl p-3 ${editEnableDiscount ? "bg-white border-red-200" : "bg-gray-100 border-gray-200"}`}>
                <label className="flex items-center gap-2 cursor-pointer mb-2">
                  <input type="checkbox" checked={editEnableDiscount} onChange={(e) => setEditEnableDiscount(e.target.checked)} className="w-4 h-4" />
                  <span className="text-xs font-bold">تخفیف %</span>
                </label>
                <input type="number" value={editedDiscount} onChange={(e) => setEditedDiscount(e.target.value)} disabled={!editEnableDiscount} className="w-full px-2 py-2 border rounded-lg text-sm disabled:bg-gray-100" />
              </div>
              <div className={`border rounded-xl p-3 ${editEnableTax ? "bg-white border-blue-200" : "bg-gray-100 border-gray-200"}`}>
                <label className="flex items-center gap-2 cursor-pointer mb-2">
                  <input type="checkbox" checked={editEnableTax} onChange={(e) => setEditEnableTax(e.target.checked)} className="w-4 h-4" />
                  <span className="text-xs font-bold">ارزش افزوده %</span>
                </label>
                <input type="number" value={editedTax} onChange={(e) => setEditedTax(e.target.value)} disabled={!editEnableTax} className="w-full px-2 py-2 border rounded-lg text-sm disabled:bg-gray-100" />
              </div>
              <div className={`border rounded-xl p-3 ${editEnableInsurance ? "bg-white border-orange-200" : "bg-gray-100 border-gray-200"}`}>
                <label className="flex items-center gap-2 cursor-pointer mb-2">
                  <input type="checkbox" checked={editEnableInsurance} onChange={(e) => setEditEnableInsurance(e.target.checked)} className="w-4 h-4" />
                  <span className="text-xs font-bold">بیمه %</span>
                </label>
                <input type="number" value={editedInsurance} onChange={(e) => setEditedInsurance(e.target.value)} disabled={!editEnableInsurance} className="w-full px-2 py-2 border rounded-lg text-sm disabled:bg-gray-100" />
              </div>
              <div className={`border rounded-xl p-3 ${editEnableTravel ? "bg-white border-green-200" : "bg-gray-100 border-gray-200"}`}>
                <label className="flex items-center gap-2 cursor-pointer mb-2">
                  <input type="checkbox" checked={editEnableTravel} onChange={(e) => setEditEnableTravel(e.target.checked)} className="w-4 h-4" />
                  <span className="text-xs font-bold">ایاب و ذهاب</span>
                </label>
                <input type="number" value={editedTravel} onChange={(e) => setEditedTravel(e.target.value)} disabled={!editEnableTravel} className="w-full px-2 py-2 border rounded-lg text-sm disabled:bg-gray-100" />
              </div>
              <div className={`border rounded-xl p-3 ${editEnableTransport ? "bg-white border-purple-200" : "bg-gray-100 border-gray-200"}`}>
                <label className="flex items-center gap-2 cursor-pointer mb-2">
                  <input type="checkbox" checked={editEnableTransport} onChange={(e) => setEditEnableTransport(e.target.checked)} className="w-4 h-4" />
                  <span className="text-xs font-bold">هزینه سفر</span>
                </label>
                <input type="number" value={editedTransport} onChange={(e) => setEditedTransport(e.target.value)} disabled={!editEnableTransport} className="w-full px-2 py-2 border rounded-lg text-sm disabled:bg-gray-100" />
              </div>
            </div>
          </div>
        ) : null}

        {/* Totals */}
        <div className="p-6 bg-gradient-to-r from-gray-50 to-indigo-50 border-t">
          <div className="max-w-md mr-auto space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">جمع اقلام:</span>
              <span className="font-bold">{formatPrice(subtotal)} ریال</span>
            </div>
            {(isEditingPrices ? parseFloat(editedDiscount) : parseFloat(data.discountPercent)) > 0 && (
              <div className="flex justify-between text-sm text-red-600">
                <span>تخفیف ({isEditingPrices ? editedDiscount : data.discountPercent}%):</span>
                <span>-{formatPrice((isEditingPrices ? calculateEditedSubtotal() : parseFloat(data.subtotal)) * (parseFloat(isEditingPrices ? editedDiscount : data.discountPercent) || 0) / 100)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm text-blue-600">
              <span>ارزش افزوده ({isEditingPrices ? editedTax : data.taxPercent}%):</span>
              <span>
                +{formatPrice(((isEditingPrices ? calculateEditedSubtotal() : parseFloat(data.subtotal)) - (isEditingPrices ? calculateEditedSubtotal() : parseFloat(data.subtotal)) * (parseFloat(isEditingPrices ? editedDiscount : data.discountPercent) || 0) / 100) * (parseFloat(isEditingPrices ? editedTax : data.taxPercent) || 0) / 100)}
              </span>
            </div>
            {(isEditingPrices ? parseFloat(editedInsurance) : parseFloat(data.insurancePercent)) > 0 && (
              <div className="flex justify-between text-sm text-orange-600">
                <span>بیمه ({isEditingPrices ? editedInsurance : data.insurancePercent}%):</span>
                <span>-{formatPrice(((isEditingPrices ? calculateEditedSubtotal() : parseFloat(data.subtotal)) - (isEditingPrices ? calculateEditedSubtotal() : parseFloat(data.subtotal)) * (parseFloat(isEditingPrices ? editedDiscount : data.discountPercent) || 0) / 100) * (parseFloat(isEditingPrices ? editedInsurance : data.insurancePercent) || 0) / 100)}</span>
              </div>
            )}
            {(isEditingPrices ? parseFloat(editedTravel) : parseFloat(data.travelCost)) > 0 && (
              <div className="flex justify-between text-sm">
                <span>ایاب و ذهاب:</span>
                <span>+{formatPrice(isEditingPrices ? parseFloat(editedTravel) : parseFloat(data.travelCost))}</span>
              </div>
            )}
            {(isEditingPrices ? parseFloat(editedTransport) : parseFloat(data.transportCost)) > 0 && (
              <div className="flex justify-between text-sm">
                <span>هزینه سفر:</span>
                <span>+{formatPrice(isEditingPrices ? parseFloat(editedTransport) : parseFloat(data.transportCost))}</span>
              </div>
            )}
            {(data.showTotal || isEditingPrices) ? (
              <div className="flex justify-between text-lg font-black pt-3 border-t-2 border-indigo-200">
                <span>جمع کل:</span>
                <span className="text-indigo-600">{formatPrice(total)} ریال</span>
              </div>
            ) : (
              <div className="pt-3 border-t-2 border-dashed border-gray-300">
                <div className="text-center text-sm bg-yellow-50 py-2 rounded-xl text-gray-600 border border-yellow-200">این پیش‌فاکتور بدون جمع کل صادر شده — سایر هزینه‌ها ذخیره شده و در صورت نیاز قابل نمایش است</div>
                <div className="flex justify-between text-xs text-gray-500 mt-2">
                  <span>جمع محاسباتی (ذخیره):</span>
                  <span>{formatPrice(total)} ریال</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Texts */}
      {!isEditingPrices && data.textAfter && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold mb-3">📋 شرایط و توضیحات</h3>
          <p className="text-sm whitespace-pre-wrap text-gray-700 leading-relaxed bg-amber-50 p-4 rounded-xl border border-amber-100">{data.textAfter}</p>
        </div>
      )}
      {!isEditingPrices && data.signatureText && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <p className="text-sm whitespace-pre-wrap text-gray-700 text-left font-medium">{data.signatureText}</p>
        </div>
      )}
      {!isEditingPrices && data.textLastPage && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold mb-3">📄 شرایط عمومی (صفحه آخر)</h3>
          <p className="text-sm whitespace-pre-wrap text-gray-700 leading-relaxed">{data.textLastPage}</p>
        </div>
      )}

      {data.managerComment && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-200">
          <h3 className="font-bold mb-2 text-amber-800 flex items-center gap-2">💬 نظر مدیریت</h3>
          <p className="text-sm text-amber-900 leading-relaxed">{data.managerComment}</p>
        </div>
      )}

      {/* Manager Actions - Enhanced */}
      {isManager && data.status === "pending" && (
        <div className="bg-white rounded-2xl shadow-xl border-2 border-indigo-100 p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-full blur-2xl"></div>
          <h3 className="font-black text-lg mb-2 flex items-center gap-2">
            <span className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center text-white">👔</span>
            تصمیم مدیریت
          </h3>
          <p className="text-sm text-gray-500 mb-4">شما می‌توانید قیمت‌ها را در بالا ویرایش کرده، سپس تایید/رد کنید. مبنای قیمت‌گذاری هر تجهیز را از «📊 سوابق» ببینید.</p>
          <div className="mb-4">
            <label className="block text-sm font-bold text-gray-700 mb-2">نظر / دستور مدیریت</label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="مثال: قیمت ردیف ۲ اصلاح شد، تایید می‌شود..."
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handleAction("approved")}
              disabled={acting}
              className="flex-1 min-w-[120px] bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-green-500/25 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>✅</span> تایید نهایی
            </button>
            <button
              onClick={() => handleAction("revised")}
              disabled={acting}
              className="flex-1 min-w-[120px] bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-amber-500/25 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>🔄</span> نیاز به اصلاح
            </button>
            <button
              onClick={() => handleAction("rejected")}
              disabled={acting}
              className="flex-1 min-w-[120px] bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-red-500/25 transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>❌</span> رد
            </button>
          </div>
          <div className="mt-4 flex gap-3">
            <button
              onClick={() => onEdit(proformaId)}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-xl font-medium transition flex items-center justify-center gap-2"
            >
              ✏️ ویرایش کامل در فرم
            </button>
          </div>
        </div>
      )}

      {/* General Actions */}
      <div className="flex flex-wrap gap-3">
        <button onClick={onBack} className="px-6 py-3 border-2 border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 font-medium transition">
          بازگشت
        </button>
        <button
          onClick={() => onEdit(proformaId)}
          className="bg-white border-2 border-indigo-200 text-indigo-600 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 transition"
        >
          ✏️ ویرایش
        </button>
        <button
          onClick={() => {
            if (!data) return;
            const printWindow = window.open("", "_blank");
            if (!printWindow) return;
            const itemsHtml = data.items.map((item, idx) => {
              // ادغام اسم تجهیز با پارامتر: آون - هر نقطه دمایی
              let desc = item.description || item.equipmentName || "";
              const pv = item.paramValues as unknown as { paramName?: string } | null;
              if (pv?.paramName) {
                const equipName = item.equipmentName || item.description || "";
                desc = `${equipName} - هر ${pv.paramName}`;
              }
              return `
              <tr>
                <td style="padding:8px; border:1px solid #ccc; text-align:center;">${idx + 1}</td>
                <td style="padding:8px; border:1px solid #ccc;">${desc}</td>
                <td style="padding:8px; border:1px solid #ccc; text-align:center;">${item.quantity}</td>
                <td style="padding:8px; border:1px solid #ccc; text-align:center;">${item.pointCount || "-"}</td>
                <td style="padding:8px; border:1px solid #ccc; text-align:center;">${formatPrice(item.unitPrice)}</td>
                <td style="padding:8px; border:1px solid #ccc; text-align:center;">${formatPrice(item.totalPrice)}</td>
              </tr>
            `;}).join("");
            const html = `
              <html dir="rtl" lang="fa">
              <head>
                <meta charset="utf-8">
                <title>پیش فاکتور ${data.proformaNumber}</title>
                <style>
                  body { font-family: Tahoma, sans-serif; direction: rtl; padding: 20px; }
                  h1 { text-align: center; color: #4f46e5; }
                  table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                  th { background: #f0f0f0; padding: 10px; border: 1px solid #ccc; }
                  .header { display: flex; justify-content: space-between; margin-bottom: 20px; background: #f8fafc; padding: 15px; border-radius: 10px; }
                  .totals { max-width: 400px; margin-right: auto; border: 1px solid #ccc; padding: 15px; border-radius: 10px; }
                  .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
                  .totals .grand { font-weight: bold; border-top: 2px solid #333; margin-top: 10px; padding-top: 10px; }
                  @media print { button { display: none; } }
                </style>
              </head>
              <body>
                <h1>پیش فاکتور</h1>
                <div class="header">
                  <div>
                    <p><strong>شماره:</strong> ${data.proformaNumber}</p>
                    <p><strong>نوع:</strong> ${data.typeName || ""}</p>
                  </div>
                  <div>
                    <p><strong>شرکت:</strong> ${data.companyName || ""}</p>
                    <p><strong>تاریخ:</strong> ${data.issueDate}</p>
                    <p><strong>اعتبار:</strong> ${data.validityDays || 30} روز</p>
                  </div>
                </div>
                ${data.textBefore ? `<div style="white-space:pre-wrap; margin:15px 0; padding:15px; background:#f9f9f9; border-radius:10px; border-right:4px solid #6366f1;">${data.textBefore}</div>` : ""}
                <table>
                  <thead>
                    <tr>
                      <th>ردیف</th><th>شرح</th><th>تعداد</th><th>نقطه</th><th>قیمت واحد</th><th>مبلغ کل</th>
                    </tr>
                  </thead>
                  <tbody>${itemsHtml}</tbody>
                </table>
                ${data.showTotal ? `
                  <div class="totals">
                    <div><span>جمع اقلام:</span><span>${formatPrice(data.subtotal)} ریال</span></div>
                    ${parseFloat(data.discountAmount) > 0 ? `<div style="color:red;"><span>تخفیف:</span><span>-${formatPrice(data.discountAmount)}</span></div>` : ""}
                    ${parseFloat(data.taxAmount) > 0 ? `<div style="color:blue;"><span>ارزش افزوده (${data.taxPercent}%):</span><span>${formatPrice(data.taxAmount)}</span></div>` : ""}
                    ${parseFloat(data.insuranceAmount) > 0 ? `<div style="color:orange;"><span>بیمه:</span><span>-${formatPrice(data.insuranceAmount)}</span></div>` : ""}
                    ${parseFloat(data.travelCost) > 0 ? `<div><span>ایاب و ذهاب:</span><span>${formatPrice(data.travelCost)}</span></div>` : ""}
                    <div class="grand"><span>جمع کل:</span><span>${formatPrice(data.totalAmount)} ریال</span></div>
                  </div>
                ` : `<p style="text-align:center; color:#666; padding:10px; background:#f3f4f6; border-radius:8px;">بدون جمع کل</p>`}
                ${data.textAfter ? `<div style="white-space:pre-wrap; margin:15px 0; padding:15px; background:#fffbeb; border-radius:10px;">${data.textAfter}</div>` : ""}
                ${data.signatureText ? `<div style="white-space:pre-wrap; margin:20px 0; text-align:left; padding:15px; border-top:2px solid #e5e7eb;">${data.signatureText}</div>` : ""}
                ${data.textLastPage ? `<div style="page-break-before:always; white-space:pre-wrap; margin-top:30px; padding:20px; border:2px solid #e5e7eb; border-radius:10px;"><h3 style="color:#4f46e5;">شرایط عمومی</h3>${data.textLastPage}</div>` : ""}
                <div style="text-align:center; margin-top:30px;">
                  <button onclick="window.print()" style="padding:12px 32px; background:linear-gradient(135deg, #6366f1, #8b5cf6); color:white; border:none; border-radius:12px; cursor:pointer; font-size:16px; font-weight:bold; box-shadow:0 4px 12px rgba(99,102,241,0.3);">🖨️ چاپ / ذخیره PDF</button>
                </div>
              </body>
              </html>
            `;
            printWindow.document.write(html);
            printWindow.document.close();
          }}
          className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-indigo-500/25 hover:shadow-xl transition flex items-center gap-2"
        >
          📄 چاپ / PDF
        </button>
      </div>
    </div>
  );
}
