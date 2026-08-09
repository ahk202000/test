"use client";

import { useState, useEffect, useRef } from "react";
import type { UserInfo } from "@/app/page";
import { formatPrice } from "@/lib/utils";
import PersianDatePicker, { getTodayJalali } from "./PersianDatePicker";
import CompanySearch from "./CompanySearch";

interface Company {
  id: number;
  name: string;
  phone?: string | null;
  contactPerson?: string | null;
}

interface Attachment {
  id: number;
  attachmentType: string;
  fileName: string;
  filePath?: string;
  fileSize?: number;
}

interface Proforma {
  id: number;
  proformaNumber: string;
  issueDate: string;
  status: string;
  totalAmount: string;
}

interface WorkflowItem {
  id: number;
  action: string;
  comment: string | null;
  toDepartment: string | null;
  createdAt: string;
}

interface Props {
  user: UserInfo;
  letterId?: number | null;
  onBack: () => void;
  onSaved: () => void;
}

const REQUEST_TYPES = ["استعلام", "تاییدیه استعلام", "پیش فاکتور", "درخواست تعمیرات", "درخواست کالیبراسیون", "سایر"];
const COMM_METHODS = ["بله", "ایمیل", "تلفن", "فکس", "حضوری", "واتساپ", "سایر"];
const ATTACH_TYPES = ["تاییدیه استعلام", "نامه اصلی", "استعلام", "مدرک فنی", "سایر"];
const DEPARTMENTS = ["مدیریت", "واحد بازرگانی", "واحد فنی", "واحد مالی", "دبیرخانه"];

const statusLabels: Record<string, string> = {
  draft: "پیش‌نویس",
  pending: "در انتظار تایید",
  approved: "تایید شده",
  rejected: "رد شده",
  revised: "نیاز به اصلاح",
};

export default function LetterForm({ user, letterId, onBack, onSaved }: Props) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [nextLetterNumber, setNextLetterNumber] = useState("");
  
  const [form, setForm] = useState({
    companyId: "",
    registrationDate: "",
    letterDate: "",
    customerLetterNumber: "",
    requestType: "استعلام",
    communicationMethod: "",
    communicationId: "",
    description: "",
    phone: "",
    fax: "",
    contactPerson: "",
    referralDepartment: "",
    status: "received",
    isFinalConfirmed: false,
    confirmedProformaId: "",
  });
  
  const [existingLetterNumber, setExistingLetterNumber] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [proformas, setProformas] = useState<Proforma[]>([]); // پیش‌فاکتورهای مرتبط با این نامه
  const [companyProformas, setCompanyProformas] = useState<Proforma[]>([]); // پیش‌فاکتورهای این مشتری برای انتخاب
  const [loadingProformas, setLoadingProformas] = useState(false);
  const [workflow, setWorkflow] = useState<WorkflowItem[]>([]);
  const [newAttachType, setNewAttachType] = useState("تاییدیه استعلام");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Set today dates on client only for new letters
  useEffect(() => {
    if (!letterId) {
      const today = getTodayJalali();
      setForm(prev => ({
        ...prev,
        registrationDate: prev.registrationDate || today,
        letterDate: prev.letterDate || today,
      }));
    }
  }, [letterId]);

  // Auto-fill contactPerson when company changes
  const handleCompanySelect = (companyId: string) => {
    setForm(prev => {
      const newForm = { ...prev, companyId, confirmedProformaId: "" }; // Reset proforma selection
      if (companyId) {
        const comp = companies.find(c => c.id.toString() === companyId);
        if (comp?.contactPerson && !prev.contactPerson) {
          newForm.contactPerson = comp.contactPerson;
        }
        if (comp?.phone && !prev.phone) {
          newForm.phone = comp.phone;
        }
      }
      return newForm;
    });
  };

  // Load customer's proformas when company changes and request type is "تاییدیه استعلام"
  useEffect(() => {
    if (form.companyId && form.requestType === "تاییدیه استعلام") {
      setLoadingProformas(true);
      fetch(`/api/proforma?companyId=${form.companyId}`)
        .then((r) => r.json())
        .then((data) => {
          // Filter to only show proformas that can be confirmed (approved or sent)
          const confirmable = (data || []).filter((p: Proforma) => 
            ["approved", "sent", "ready_to_send"].includes(p.status)
          );
          setCompanyProformas(confirmable);
          setLoadingProformas(false);
        })
        .catch(() => {
          setCompanyProformas([]);
          setLoadingProformas(false);
        });
    } else {
      setCompanyProformas([]);
    }
  }, [form.companyId, form.requestType]);

  useEffect(() => {
    fetch("/api/companies").then((r) => r.json()).then((d) => setCompanies(Array.isArray(d) ? d : [])).catch(() => {});

    if (letterId) {
      fetch(`/api/letters/${letterId}`)
        .then((r) => r.json())
        .then((d) => {
          setExistingLetterNumber(d.letterNumber || "");
          setForm({
            companyId: d.companyId?.toString() || "",
            registrationDate: d.registrationDate || getTodayJalali(),
            letterDate: d.letterDate || getTodayJalali(),
            customerLetterNumber: d.customerLetterNumber || "",
            requestType: d.requestType || "استعلام",
            communicationMethod: d.communicationMethod || "",
            communicationId: d.communicationId || "",
            description: d.description || "",
            phone: d.phone || "",
            fax: d.fax || "",
            contactPerson: d.contactPerson || "",
            referralDepartment: d.referralDepartment || "",
            status: d.status || "received",
            isFinalConfirmed: d.isFinalConfirmed || false,
            confirmedProformaId: d.confirmedProformaId?.toString() || "",
          });
          const mappedAtts = (d.attachments || []).map((a: Record<string, unknown>) => ({
            id: a.id as number,
            attachmentType: a.attachmentType as string,
            fileName: a.fileName as string,
            filePath: (a.filePath as string) || (a.file_path as string) || "",
            fileSize: a.fileSize as number | undefined,
          }));
          setAttachments(mappedAtts);
          setProformas(d.proformas || []);
          setWorkflow(d.workflow || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      fetch("/api/letters/next-number")
        .then(r => r.json())
        .then(d => {
          setNextLetterNumber(d.letterNumber);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [letterId]);

  const handleSave = async () => {
    if (!form.registrationDate || !form.letterDate || !form.requestType || !form.contactPerson) {
      alert("لطفا فیلدهای ستاره‌دار شامل نام مسئول را پر کنید");
      return;
    }
    if (!form.companyId) {
      alert("لطفا شرکت را انتخاب کنید");
      return;
    }
    // Validation for تاییدیه استعلام
    if (form.requestType === "تاییدیه استعلام" && !form.confirmedProformaId) {
      alert("لطفا پیش‌فاکتور مورد تأیید را انتخاب کنید");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        companyId: form.companyId ? parseInt(form.companyId) : null,
        registrationDate: form.registrationDate,
        letterDate: form.letterDate,
        customerLetterNumber: form.customerLetterNumber || null,
        requestType: form.requestType,
        communicationMethod: form.communicationMethod || null,
        communicationId: form.communicationId || null,
        description: form.description || null,
        phone: form.phone || null,
        fax: form.fax || null,
        contactPerson: form.contactPerson,
        referralDepartment: form.referralDepartment || null,
        status: form.status,
        isFinalConfirmed: form.isFinalConfirmed,
        finalConfirmedBy: form.isFinalConfirmed ? user.id : null,
        confirmedProformaId: form.confirmedProformaId ? parseInt(form.confirmedProformaId) : null,
        createdBy: user.id,
        attachments: attachments.map(a => ({
          attachmentType: a.attachmentType,
          fileName: a.fileName,
          filePath: a.filePath || `/uploads/${a.fileName}`,
          fileSize: a.fileSize,
        })),
      };

      let savedLetterNumber = existingLetterNumber;
      let savedId = letterId;

      if (letterId) {
        const res = await fetch(`/api/letters/${letterId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "خطا در بروزرسانی");
        }
        const data = await res.json();
        savedLetterNumber = data.letterNumber || savedLetterNumber;
        if (form.referralDepartment) {
          await fetch("/api/workflow", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              letterId: letterId,
              fromUserId: user.id,
              toDepartment: form.referralDepartment,
              action: "refer",
              comment: `ارجاع نامه ${savedLetterNumber} به ${form.referralDepartment}`,
            }),
          });
        }
      } else {
        const res = await fetch("/api/letters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "خطا در ثبت");
        }
        const data = await res.json();
        savedId = data.id;
        savedLetterNumber = data.letterNumber;
        if (form.referralDepartment && savedId) {
          await fetch("/api/workflow", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              letterId: savedId,
              fromUserId: user.id,
              toDepartment: form.referralDepartment,
              action: "refer",
              comment: `ارجاع نامه ${savedLetterNumber} به ${form.referralDepartment}`,
            }),
          });
        }
      }

      onSaved();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "خطا در ذخیره";
      alert(msg);
    }
    setSaving(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
  };

  const handleAddAttachment = async () => {
    if (!selectedFile) {
      alert("لطفا فایل را انتخاب کنید");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "خطا در آپلود");
      }
      setAttachments([
        ...attachments,
        {
          id: Date.now(),
          attachmentType: newAttachType,
          fileName: data.fileName,
          filePath: data.filePath,
          fileSize: data.fileSize,
        },
      ]);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "خطا در آپلود";
      alert(msg);
    }
    setUploading(false);
  };

  const removeAttachment = (id: number) => {
    setAttachments(attachments.filter(a => a.id !== id));
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-indigo-500 border-t-transparent mx-auto" />
        <p className="text-sm text-gray-500 mt-3">در حال بارگذاری...</p>
      </div>
    );
  }

  const displayLetterNumber = existingLetterNumber || nextLetterNumber;

  return (
    <div className="space-y-6 slide-in">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center hover:bg-gray-50 transition">
          →
        </button>
        <h1 className="text-2xl font-black text-gray-900">{letterId ? "ویرایش نامه" : "ثبت نامه جدید"}</h1>
      </div>

      {/* Letter Number Display */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 rounded-2xl p-5 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-16 translate-x-16"></div>
        <div className="relative flex items-center justify-between">
          <div>
            <div className="text-white/80 text-sm">شماره دبیرخانه</div>
            <div className="text-2xl font-black mt-1">{displayLetterNumber || "..."}</div>
          </div>
          {!letterId && (
            <span className="bg-white/20 backdrop-blur px-3 py-1.5 rounded-full text-xs font-medium">
              خودکار • پس از ثبت تثبیت می‌شود
            </span>
          )}
        </div>
      </div>

      {/* Basic Info */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="font-black text-gray-900 mb-4 flex items-center gap-2">
          <span className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center text-white text-sm">۱</span>
          اطلاعات پایه
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">شرکت / مشتری *</label>
            <CompanySearch
              value={form.companyId}
              companies={companies}
              onSelect={handleCompanySelect}
              onCompanyAdded={(c) => setCompanies((prev) => [...prev, c])}
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">تاریخ ثبت *</label>
            <PersianDatePicker
              value={form.registrationDate}
              onChange={(val) => setForm({ ...form, registrationDate: val })}
              placeholder="تاریخ ثبت"
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">تاریخ نامه *</label>
            <PersianDatePicker
              value={form.letterDate}
              onChange={(val) => setForm({ ...form, letterDate: val })}
              placeholder="تاریخ نامه"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">نوع درخواست *</label>
            <select
              value={form.requestType}
              onChange={(e) => setForm({ ...form, requestType: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-gray-50 focus:bg-white transition"
            >
              {REQUEST_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          
          {/* Final Confirmation Box - Only shows for "تاییدیه استعلام" */}
          {form.requestType === "تاییدیه استعلام" && (
            <div className="md:col-span-3">
              <div className={`p-5 rounded-2xl border-2 transition ${
                form.isFinalConfirmed 
                  ? "bg-green-50 border-green-300" 
                  : "bg-amber-50 border-amber-300"
              }`}>
                {/* Proforma Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    🎯 انتخاب پیش‌فاکتور مورد تأیید *
                  </label>
                  {!form.companyId ? (
                    <div className="bg-white/50 rounded-xl p-3 text-sm text-gray-500 text-center">
                      ⚠️ ابتدا شرکت/مشتری را انتخاب کنید
                    </div>
                  ) : loadingProformas ? (
                    <div className="bg-white/50 rounded-xl p-3 text-sm text-gray-500 text-center flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></span>
                      در حال بارگذاری پیش‌فاکتورها...
                    </div>
                  ) : companyProformas.length === 0 ? (
                    <div className="bg-white/50 rounded-xl p-3 text-sm text-amber-600 text-center">
                      ⚠️ هیچ پیش‌فاکتور تأیید شده‌ای برای این مشتری وجود ندارد
                    </div>
                  ) : (
                    <select
                      value={form.confirmedProformaId}
                      onChange={(e) => setForm({ ...form, confirmedProformaId: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none bg-white transition text-sm"
                    >
                      <option value="">-- انتخاب پیش‌فاکتور --</option>
                      {companyProformas.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.proformaNumber} • {p.issueDate} • {formatPrice(p.totalAmount)} ریال
                        </option>
                      ))}
                    </select>
                  )}
                  {form.confirmedProformaId && (
                    <div className="mt-2 bg-white rounded-xl p-3 border border-green-200">
                      <div className="text-xs text-gray-500 mb-1">پیش‌فاکتور انتخاب شده:</div>
                      <div className="font-bold text-green-700">
                        {companyProformas.find(p => p.id.toString() === form.confirmedProformaId)?.proformaNumber}
                        {" — "}
                        {formatPrice(companyProformas.find(p => p.id.toString() === form.confirmedProformaId)?.totalAmount || "0")} ریال
                      </div>
                    </div>
                  )}
                </div>

                {/* Final Confirmation Checkbox */}
                <div className="flex items-start gap-3 pt-4 border-t border-gray-200/50">
                  <label className="flex items-center gap-3 cursor-pointer flex-1">
                    <input
                      type="checkbox"
                      checked={form.isFinalConfirmed}
                      onChange={(e) => setForm({ ...form, isFinalConfirmed: e.target.checked })}
                      disabled={!form.confirmedProformaId}
                      className="w-5 h-5 rounded border-2 border-gray-300 text-green-600 focus:ring-green-500 focus:ring-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <div>
                      <span className={`font-bold ${!form.confirmedProformaId ? "text-gray-400" : "text-gray-800"}`}>
                        {form.isFinalConfirmed ? "✅ تأیید نهایی شده (فروش قطعی)" : "⏳ در انتظار تأیید نهایی مشتری"}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">
                        {!form.confirmedProformaId 
                          ? "ابتدا پیش‌فاکتور را انتخاب کنید"
                          : form.isFinalConfirmed 
                            ? "این تاییدیه به عنوان فروش واقعی در گزارشات ثبت می‌شود"
                            : "تا زمان تأیید نهایی، این مورد در گزارش فروش محاسبه نمی‌شود"
                        }
                      </p>
                    </div>
                  </label>
                  {form.isFinalConfirmed && form.confirmedProformaId && (
                    <span className="bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                      فروش قطعی
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">شماره نامه مشتری</label>
            <input
              type="text"
              value={form.customerLetterNumber}
              onChange={(e) => setForm({ ...form, customerLetterNumber: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-gray-50 focus:bg-white transition"
              placeholder="اختیاری"
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">ارجاع به</label>
            <select
              value={form.referralDepartment}
              onChange={(e) => setForm({ ...form, referralDepartment: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-gray-50 focus:bg-white transition"
            >
              <option value="">انتخاب کنید</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">نام مسئول *</label>
            <input
              type="text"
              required
              placeholder="نام مسئول مربوط به نامه"
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none bg-gray-50 focus:bg-white transition"
            />
            <p className="text-xs text-gray-400 mt-1">به‌صورت خودکار از اطلاعات شرکت پر می‌شود</p>
          </div>
        </div>
      </div>

      {/* Communication */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="font-black text-gray-900 mb-4 flex items-center gap-2">
          <span className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center text-white text-sm">۲</span>
          اطلاعات تماس و ارتباط
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">طریقه ارتباط</label>
            <select
              value={form.communicationMethod}
              onChange={(e) => setForm({ ...form, communicationMethod: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white transition"
            >
              <option value="">انتخاب کنید</option>
              {COMM_METHODS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">شناسه ارتباط</label>
            <input
              type="text"
              placeholder="آیدی بله، ایمیل و..."
              value={form.communicationId}
              onChange={(e) => setForm({ ...form, communicationId: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white transition"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تلفن</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white transition ltr-input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">فکس</label>
            <input
              type="text"
              value={form.fax}
              onChange={(e) => setForm({ ...form, fax: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white transition ltr-input"
            />
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <label className="block text-sm font-bold text-gray-700 mb-2">شرح</label>
        <textarea
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-gray-50 focus:bg-white transition"
          placeholder="توضیحات نامه..."
        />
      </div>

      {/* Status (only for edit) */}
      {letterId && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="font-bold text-gray-900 mb-3">وضعیت</h2>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="w-full md:w-64 px-4 py-3 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="received">دریافت شده</option>
            <option value="referred">ارجاع شده</option>
            <option value="processed">پردازش شده</option>
          </select>
        </div>
      )}

      {/* Attachments - SIMPLE & REAL FILE UPLOAD */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-black text-gray-900 mb-1 flex items-center gap-2">
          <span className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center text-white">📎</span>
          پیوست‌ها
        </h3>
        <p className="text-xs text-gray-500 mb-4">فایل را انتخاب کنید — نام و مسیر به‌صورت خودکار ذخیره می‌شود</p>
        
        <div className="bg-gradient-to-r from-gray-50 to-indigo-50 border-2 border-dashed border-gray-200 rounded-2xl p-5">
          <div className="grid grid-cols-1 md:grid-cols-[180px_1fr_auto] gap-3 items-end">
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-2">نوع پیوست</label>
              <select
                value={newAttachType}
                onChange={(e) => setNewAttachType(e.target.value)}
                className="w-full px-3 py-3 border-2 border-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm"
              >
                {ATTACH_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-2">انتخاب فایل</label>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileSelect}
                className="w-full px-3 py-2.5 border-2 border-white rounded-xl bg-white shadow-sm text-sm file:mr-3 file:py-1 file:px-3 file:rounded-full file:border-0 file:bg-indigo-50 file:text-indigo-700 file:text-xs file:font-bold hover:file:bg-indigo-100 transition"
              />
              {selectedFile && (
                <div className="text-xs text-gray-600 mt-2 bg-white px-3 py-2 rounded-xl border flex items-center justify-between">
                  <span>📄 {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                  <button onClick={() => { setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="text-red-500 hover:text-red-700">✕</button>
                </div>
              )}
            </div>
            
            <button
              onClick={handleAddAttachment}
              disabled={uploading || !selectedFile}
              className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 h-[48px]"
            >
              {uploading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  در حال آپلود...
                </>
              ) : (
                <>+ افزودن پیوست</>
              )}
            </button>
          </div>
        </div>

        {attachments.length > 0 ? (
          <div className="mt-4 space-y-2">
            <div className="text-xs font-bold text-gray-600 mb-2">{attachments.length} پیوست ثبت شده:</div>
            {attachments.map((a) => (
              <div key={a.id} className="flex items-center justify-between p-3 bg-gray-50 border border-gray-100 rounded-xl hover:bg-white hover:shadow-sm transition">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 bg-white rounded-lg flex items-center justify-center border text-xs shrink-0">📎</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full font-bold">{a.attachmentType}</span>
                      <span className="text-sm font-medium truncate">{a.fileName}</span>
                    </div>
                    {a.filePath && (
                      <a href={a.filePath} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-600 hover:underline">مشاهده فایل →</a>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => removeAttachment(a.id)}
                  className="w-8 h-8 bg-white border border-gray-200 rounded-xl flex items-center justify-center hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition shrink-0"
                >
                  🗑
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 text-center py-6 text-gray-400 text-sm border-2 border-dashed border-gray-100 rounded-2xl bg-gray-50/50">
            هنوز پیوستی اضافه نشده — فایل را از بالا انتخاب و افزودن را بزنید
          </div>
        )}
      </div>

      {/* Case/Folder View - Only for existing letters */}
      {letterId && (proformas.length > 0 || workflow.length > 0) && (
        <div className="bg-white rounded-2xl shadow-sm border-2 border-purple-100 p-6">
          <h3 className="font-black text-purple-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center">📁</span>
            پرونده نامه
          </h3>
          
          {proformas.length > 0 && (
            <div className="mb-6">
              <h4 className="font-bold text-sm text-gray-700 mb-3">پیش فاکتورهای مرتبط:</h4>
              <div className="space-y-2">
                {proformas.map(p => (
                  <div key={p.id} className="flex items-center justify-between bg-gradient-to-r from-purple-50 to-indigo-50 p-4 rounded-xl border border-purple-100">
                    <div>
                      <span className="font-bold">{p.proformaNumber}</span>
                      <span className="text-xs text-gray-500 mr-3">{p.issueDate}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-green-700">
                        {formatPrice(p.totalAmount)} ریال
                      </span>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                        p.status === "approved" ? "bg-green-100 text-green-800" :
                        p.status === "rejected" ? "bg-red-100 text-red-800" :
                        p.status === "pending" ? "bg-amber-100 text-amber-800" :
                        "bg-gray-100 text-gray-800"
                      }`}>
                        {statusLabels[p.status] || p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {workflow.length > 0 && (
            <div>
              <h4 className="font-bold text-sm text-gray-700 mb-3">تاریخچه گردش کار:</h4>
              <div className="space-y-2">
                {workflow.map(w => (
                  <div key={w.id} className="flex items-center gap-3 text-sm bg-gray-50 p-3 rounded-xl border-r-4 border-purple-300">
                    <span className="text-xs bg-white px-2 py-1 rounded-full border">
                      {new Date(w.createdAt).toLocaleDateString("fa-IR")}
                    </span>
                    <span className="font-bold">{w.action}</span>
                    {w.toDepartment && <span className="text-gray-500">→ {w.toDepartment}</span>}
                    {w.comment && <span className="text-gray-600 truncate">: {w.comment}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex gap-3 justify-end">
          <button
            onClick={onBack}
            className="px-6 py-3 border-2 border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 font-medium transition"
          >
            انصراف
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !form.registrationDate || !form.letterDate || !form.requestType || !form.contactPerson}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white px-8 py-3 rounded-xl font-black shadow-lg shadow-indigo-500/25 transition disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                در حال ذخیره...
              </>
            ) : "ذخیره"}
          </button>
        </div>
      </div>
    </div>
  );
}
