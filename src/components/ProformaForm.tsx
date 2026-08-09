"use client";

import { useState, useEffect, useCallback } from "react";
import type { UserInfo } from "@/app/page";
import { formatPrice } from "@/lib/utils";
import EquipmentSearch from "./EquipmentSearch";
import CompanySearch from "./CompanySearch";
import ParamSearch from "./ParamSearch";
import PersianDatePicker, { getTodayJalali } from "./PersianDatePicker";

interface Company { id: number; name: string; }
interface ProformaType { id: number; name: string; code: string; defaultTextBefore: string; defaultTextAfter: string; defaultTextLastPage: string; signatureText: string; }
interface EquipmentItem { id: number; name: string; categoryName: string | null; parentEquipmentId?: number | null; unitPrice: string; pricePerPoint: boolean; imagePath?: string | null; }
interface PriceHistoryItem { id: number; unitPrice: string; pointCount: number | null; quantity: string; priceDate: string; proformaNumber: string | null; }

interface LineItem {
  key: string;
  equipmentId: number | null;
  description: string;
  quantity: string;
  unitPrice: string;
  pointCount: string;
  paramName: string;
  paramUnit: string | null;
  totalPrice: string;
  isSelected: boolean;
  multiplierPercent: string;
  paramValues?: Record<string, unknown> | null;
}

interface Props {
  user: UserInfo;
  proformaId?: number | null;
  letterId?: number | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function ProformaForm({ user, proformaId, letterId, onBack, onSaved }: Props) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [types, setTypes] = useState<ProformaType[]>([]);
  const [equipmentList, setEquipmentList] = useState<EquipmentItem[]>([]);
  const [priceHistoryData, setPriceHistoryData] = useState<PriceHistoryItem[]>([]);
  const [showPriceHistory, setShowPriceHistory] = useState(false);
  const [phEquipId, setPhEquipId] = useState<number | null>(null);

  const [companyId, setCompanyId] = useState("");
  const [proformaTypeId, setProformaTypeId] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [validityDays, setValidityDays] = useState("30");
  const [showTotal, setShowTotal] = useState(true);
  const [textBefore, setTextBefore] = useState("");
  const [textAfter, setTextAfter] = useState("");
  const [textLastPage, setTextLastPage] = useState("");
  const [signatureText, setSignatureText] = useState("");
  const [taxPercent, setTaxPercent] = useState("10");
  const [insurancePercent, setInsurancePercent] = useState("0");
  const [travelCost, setTravelCost] = useState("0");
  const [transportCost, setTransportCost] = useState("0");
  const [discountPercent, setDiscountPercent] = useState("0");
  const [globalMultiplierPercent, setGlobalMultiplierPercent] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [roundStep, setRoundStep] = useState("1000");
  // هزینه‌ها بصورت چک‌باکسی
  const [enableTax, setEnableTax] = useState(true);
  const [enableInsurance, setEnableInsurance] = useState(false);
  const [enableTravel, setEnableTravel] = useState(false);
  const [enableTransport, setEnableTransport] = useState(false);
  const [enableDiscount, setEnableDiscount] = useState(false);
  const [items, setItems] = useState<LineItem[]>([]);
  // قراردادها و پیوست نامه
  const [companyContracts, setCompanyContracts] = useState<Array<{
    id: number; contractNumber: string; title: string | null;
    startDate: string; endDate: string; filePath: string | null; fileName: string | null; isActive: boolean;
  }>>([]);
  const [letterAttachments, setLetterAttachments] = useState<Array<{
    id: number; attachmentType: string; fileName: string; filePath: string;
  }>>([]);
  const [editingEquip, setEditingEquip] = useState<EquipmentItem | null>(null);
  const [showEquipEdit, setShowEquipEdit] = useState(false);
  const [equipEditForm, setEquipEditForm] = useState({ name: "", unitPrice: "0", pricePerPoint: false, categoryId: "" });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showTexts, setShowTexts] = useState(false);
  const [proformaDescription, setProformaDescription] = useState("");
  // چک‌باکس‌های انتخاب اقلام در پاپ‌آپ کپی
  const [copyChecked, setCopyChecked] = useState<Set<string>>(new Set());
  // سوابق مشتری برای کپی اقلام
  const [showCopyPanel, setShowCopyPanel] = useState(false);
  const [pastProformas, setPastProformas] = useState<Array<{
    id: number; proformaNumber: string; typeName: string | null; issueDate: string; status: string; totalAmount: string;
    items: Array<{ id: number; equipmentId: number | null; equipmentName: string | null; description: string; quantity: string; unitPrice: string; pointCount: number | null; totalPrice: string; paramValues: unknown }>;
  }>>([]);
  // تصاویر تجهیزات انتخاب شده برای نمایش در انتها
  const [selectedImages, setSelectedImages] = useState<Array<{ name: string; path: string }>>([]);

  const reloadEquipment = () => {
    fetch("/api/equipment").then((r) => r.json()).then(setEquipmentList).catch(() => {});
  };

  useEffect(() => {
    Promise.all([
      fetch("/api/companies").then((r) => r.json()),
      fetch("/api/proforma-types").then((r) => r.json()),
      fetch("/api/equipment").then((r) => r.json()),
    ]).then(([c, t, e]) => {
      setCompanies(c);
      setTypes(t);
      setEquipmentList(e);

      if (proformaId) {
        fetch(`/api/proforma/${proformaId}`)
          .then((r) => r.json())
          .then((d) => {
            setCompanyId(d.companyId?.toString() || "");
            setProformaTypeId(d.proformaTypeId?.toString() || "");
            setIssueDate(d.issueDate || "");
            setValidityDays(d.validityDays?.toString() || "30");
            setShowTotal(d.showTotal);
            setTextBefore(d.textBefore || "");
            setTextAfter(d.textAfter || "");
            setTextLastPage(d.textLastPage || "");
            setSignatureText(d.signatureText || "");
            const tp = d.taxPercent || "10";
            const ip = d.insurancePercent || "0";
            const trC = d.travelCost || "0";
            const tpC = d.transportCost || "0";
            const dp = d.discountPercent || "0";
            setTaxPercent(tp);
            setInsurancePercent(ip);
            setTravelCost(trC);
            setTransportCost(tpC);
            setDiscountPercent(dp);
            // چک‌باکس‌ها بر اساس مقدار
            setEnableTax(parseFloat(tp) > 0);
            setEnableInsurance(parseFloat(ip) > 0);
            setEnableTravel(parseFloat(trC) > 0);
            setEnableTransport(parseFloat(tpC) > 0);
            setEnableDiscount(parseFloat(dp) > 0);
            setGlobalMultiplierPercent(d.globalMultiplierPercent || "");
            setTargetAmount(d.targetAmount || "");
            if (d.items) {
              setItems(
                d.items.map((it: Record<string, unknown>, idx: number) => ({
                  key: `item-${idx}-${Date.now()}`,
                  equipmentId: it.equipmentId as number | null,
                  description: (it.description as string) || (it.equipmentName as string) || "",
                  quantity: (it.quantity as string) || "1",
                  unitPrice: (it.unitPrice as string) || "0",
                  pointCount: (it.pointCount as unknown as number)?.toString() || "",
                  paramName: (it.paramValues as unknown as { paramName?: string })?.paramName || (it as unknown as { paramName?: string }).paramName || "",
                  paramUnit: (it.paramValues as unknown as { paramUnit?: string })?.paramUnit || null,
                  totalPrice: (it.totalPrice as string) || "0",
                  isSelected: (it.isSelected as boolean) !== false,
                  multiplierPercent: (it.multiplierPercent as string) || "",
                  paramValues: (it.paramValues as unknown as Record<string, unknown>) || null,
                }))
              );
            }
            setLoading(false);
          })
          .catch(() => setLoading(false));
      } else {
        if (letterId) {
          fetch(`/api/letters/${letterId}`)
            .then((r) => r.json())
            .then((d) => {
              if (d.companyId) setCompanyId(d.companyId.toString());
              // Load letter attachments
              if (d.attachments && Array.isArray(d.attachments)) {
                setLetterAttachments(d.attachments.map((a: Record<string, unknown>) => ({
                  id: a.id as number,
                  attachmentType: (a.attachmentType as string) || "سایر",
                  fileName: (a.fileName as string) || "",
                  filePath: (a.filePath as string) || (a.file_path as string) || "",
                })));
              }
            })
            .catch(() => {});
        }
        // Set today for new proforma
        if (!issueDate) {
          try {
            setIssueDate(getTodayJalali());
          } catch {}
        }
        // پیش‌فرض چک‌باکس‌ها برای فاکتور جدید: مالیات روشن، بقیه خاموش
        setEnableTax(true);
        setEnableInsurance(false);
        setEnableTravel(false);
        setEnableTransport(false);
        setEnableDiscount(false);
        setLoading(false);
      }
    }).catch(() => setLoading(false));
  }, [proformaId, letterId]);

  // Load contracts and past proformas when company changes
  useEffect(() => {
    if (companyId) {
      fetch(`/api/contracts?companyId=${companyId}`)
        .then((r) => r.json())
        .then((d) => setCompanyContracts(Array.isArray(d) ? d : []))
        .catch(() => setCompanyContracts([]));
      fetch(`/api/proforma/copy-items?companyId=${companyId}`)
        .then((r) => r.json())
        .then((d) => setPastProformas(Array.isArray(d) ? d : []))
        .catch(() => setPastProformas([]));
    } else {
      setCompanyContracts([]);
      setPastProformas([]);
    }
  }, [companyId]);

  // بررسی تکراری بودن اقلام
  const isDuplicate = (equipId: number | null, desc: string) => {
    if (!equipId && !desc) return false;
    return items.some(it => {
      if (equipId && it.equipmentId === equipId) return true;
      if (!equipId && desc && it.description === desc) return true;
      return false;
    });
  };

  const showDuplicateToast = (count = 1) => {
    const w = window as unknown as { showToast?: (m: string) => void };
    const msg = count > 1 ? `${count} مورد تکراری بود و اضافه نشد` : "مورد تکراری بود و اضافه نشد";
    if (w.showToast) {
      w.showToast(msg);
    } else {
      alert(msg);
    }
  };

  // کپی اقلام انتخاب شده از پاپ‌آپ
  const copySelectedItems = (selectedItemsList: typeof pastProformas[0]["items"]) => {
    const nonDuplicate = selectedItemsList.filter(it => !isDuplicate(it.equipmentId, it.description || it.equipmentName || ""));
    const dupCount = selectedItemsList.length - nonDuplicate.length;

    if (nonDuplicate.length === 0) {
      showDuplicateToast(dupCount || 1);
      return;
    }

    const newItems: LineItem[] = nonDuplicate.map((it, idx) => ({
      key: `copy-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      equipmentId: it.equipmentId,
      description: it.description || it.equipmentName || "",
      quantity: it.quantity || "1",
      unitPrice: it.unitPrice || "0",
      pointCount: it.pointCount?.toString() || "",
      paramName: (it.paramValues as unknown as { paramName?: string })?.paramName || "",
      paramUnit: (it.paramValues as unknown as { paramUnit?: string })?.paramUnit || null,
      totalPrice: it.totalPrice || "0",
      isSelected: true,
      multiplierPercent: "",
      paramValues: it.paramValues as Record<string, unknown> | null,
    }));
    setItems(prev => [...prev, ...newItems]);

    const w = window as unknown as { showToast?: (m: string) => void };
    if (dupCount > 0) {
      if (w.showToast) w.showToast(`${newItems.length} ردیف کپی شد — ${dupCount} مورد تکراری اضافه نشد`);
    } else {
      if (w.showToast) w.showToast(`${newItems.length} ردیف از سوابق کپی شد`);
    }
  };

  // اضافه کردن زیرتجهیزات خودکار — بدون تکرار
  const handleSelectMultipleEquip = (equips: EquipmentItem[]) => {
    const nonDup = equips.filter(eq => !isDuplicate(eq.id, eq.name));
    const dupCount = equips.length - nonDup.length;
    if (nonDup.length === 0) {
      showDuplicateToast(dupCount || 1);
      return;
    }
    const newItems: LineItem[] = nonDup.map((eq, idx) => ({
      key: `multi-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      equipmentId: eq.id,
      description: eq.name,
      quantity: "1",
      unitPrice: eq.unitPrice || "0",
      pointCount: "",
      paramName: "",
      paramUnit: null,
      totalPrice: eq.unitPrice || "0",
      isSelected: true,
      multiplierPercent: "",
      paramValues: null,
    }));
    setItems(prev => [...prev, ...newItems]);
    // Check for images
    nonDup.forEach(eq => {
      if (eq.imagePath) {
        setSelectedImages(prev => {
          if (prev.some(img => img.path === eq.imagePath)) return prev;
          return [...prev, { name: eq.name, path: eq.imagePath! }];
        });
      }
    });
    const w = window as unknown as { showToast?: (m: string) => void };
    if (dupCount > 0) {
      if (w.showToast) w.showToast(`${newItems.length} تجهیز اضافه شد — ${dupCount} مورد تکراری اضافه نشد`);
    } else {
      if (w.showToast) w.showToast(`${newItems.length} تجهیز اضافه شد`);
    }
  };

  const handleTypeChange = (typeId: string) => {
    setProformaTypeId(typeId);
    const t = types.find((x) => x.id.toString() === typeId);
    if (t) {
      setTextBefore(t.defaultTextBefore || "");
      setTextAfter(t.defaultTextAfter || "");
      setTextLastPage(t.defaultTextLastPage || "");
      setSignatureText(t.signatureText || "");
    }
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        key: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        equipmentId: null,
        description: "",
        quantity: "1",
        unitPrice: "0",
        pointCount: "",
        paramName: "",
        paramUnit: null,
        totalPrice: "0",
        isSelected: true,
        multiplierPercent: "",
        paramValues: null,
      },
    ]);
  };

  const openEquipEdit = (equip: EquipmentItem) => {
    setEditingEquip(equip);
    setEquipEditForm({
      name: equip.name,
      unitPrice: equip.unitPrice,
      pricePerPoint: equip.pricePerPoint,
      categoryId: (equip as unknown as { categoryId?: number | null }).categoryId?.toString() || "",
    });
    setShowEquipEdit(true);
  };

  const saveEquipEdit = async () => {
    if (!editingEquip) return;
    const res = await fetch(`/api/equipment/${editingEquip.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: equipEditForm.name,
        unitPrice: equipEditForm.unitPrice,
        pricePerPoint: equipEditForm.pricePerPoint,
        categoryId: equipEditForm.categoryId ? parseInt(equipEditForm.categoryId) : null,
      }),
    });
    if (res.ok) {
      const updated = await res.json();
      setEquipmentList((prev) => prev.map((e) => (e.id === updated.id ? { ...e, ...updated } : e)));
      // Update items that use this equipment
      setItems((prev) =>
        prev.map((it) =>
          it.equipmentId === updated.id
            ? { ...it, description: updated.name, unitPrice: updated.unitPrice, totalPrice: (() => { const qty = parseFloat(it.quantity)||1; const points = parseInt(it.pointCount)||1; return (qty * parseFloat(updated.unitPrice||"0") * (updated.pricePerPoint ? points : 1)).toString(); })() }
            : it
        )
      );
      setShowEquipEdit(false);
      setEditingEquip(null);
    }
  };

  // کلید میانبر افزودن ردیف: Insert یا Ctrl+Enter یا Alt+N
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const isInsert = e.key === "Insert";
      const isCtrlEnter = e.ctrlKey && e.key === "Enter";
      const isAltN = e.altKey && (e.key.toLowerCase() === "n" || e.key === "ن");
      const isPlus = e.key === "+" && (e.ctrlKey || e.altKey);
      if (isInsert || isCtrlEnter || isAltN || isPlus) {
        const target = e.target as HTMLElement;
        const isTextArea = target?.tagName === "TEXTAREA";
        if (isTextArea && !e.ctrlKey && !e.altKey && e.key !== "Insert") return;
        e.preventDefault();
        addItem();
        const w = window as unknown as { showToast?: (msg: string) => void };
        if (w.showToast) w.showToast("➕ ردیف جدید اضافه شد (Insert / Ctrl+Enter)");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const removeItem = (key: string) => {
    setItems(items.filter((i) => i.key !== key));
  };

  const updateItem = (key: string, field: keyof LineItem, value: string | boolean | number | null) => {
    setItems(
      items.map((item) => {
        if (item.key !== key) return item;
        const updated = { ...item, [field]: value } as LineItem;

        if (field === "equipmentId" && value) {
          const eq = equipmentList.find((e) => e.id === value);
          if (eq) {
            updated.description = eq.name;
            updated.unitPrice = eq.unitPrice || "0";
            // keep paramName, but clear pointCount if not point-based? Keep for generic use
            // if equipment has params, suggest first param
          }
        }
        if (field === "paramName" as unknown as keyof LineItem) {
          updated.paramName = value as string;
          // store in paramValues for persistence
          updated.paramValues = { paramName: value, paramUnit: (updated as unknown as { paramUnit?: string }).paramUnit };
        }

        // Recalculate total - نقطه/پارامتر/اندازه generic: if pointCount has value, treat as multiplier; supports multiple params via pointCount
        const qty = parseFloat(updated.quantity) || 0;
        const price = parseFloat(updated.unitPrice) || 0;
        const points = parseInt(updated.pointCount) || 0;
        const pointMult = points > 0 ? points : 1;
        const mult = parseFloat(updated.multiplierPercent) || 0;

        let lineTotal = qty * price * pointMult;
        if (mult) {
          lineTotal = lineTotal * (1 + mult / 100);
        }
        updated.totalPrice = lineTotal.toString();

        return updated;
      })
    );
  };

  const viewPriceHistory = async (equipId: number) => {
    if (!companyId) {
      alert("ابتدا مشتری را انتخاب کنید");
      return;
    }
    setPhEquipId(equipId);
    try {
      const res = await fetch(`/api/price-history?equipmentId=${equipId}&companyId=${companyId}`);
      const data = await res.json();
      setPriceHistoryData(data);
      setShowPriceHistory(true);
    } catch {
      alert("خطا در دریافت سوابق قیمت");
    }
  };

  const calculateSubtotal = useCallback(() => {
    return items
      .filter((i) => i.isSelected)
      .reduce((sum, i) => sum + (parseFloat(i.totalPrice) || 0), 0);
  }, [items]);

  // محاسبه جمع قبل از ارزش افزوده (جمع اقلام - تخفیف - بیمه + ایاب‌ذهاب + سفر)
  const calculateBeforeTax = useCallback(() => {
    const sub = calculateSubtotal();
    const disc = enableDiscount ? sub * (parseFloat(discountPercent) || 0) / 100 : 0;
    const afterDiscount = sub - disc;
    const ins = enableInsurance ? afterDiscount * (parseFloat(insurancePercent) || 0) / 100 : 0;
    const travel = enableTravel ? parseFloat(travelCost) || 0 : 0;
    const transport = enableTransport ? parseFloat(transportCost) || 0 : 0;
    return afterDiscount - ins + travel + transport;
  }, [calculateSubtotal, discountPercent, insurancePercent, travelCost, transportCost, enableDiscount, enableInsurance, enableTravel, enableTransport]);

  // محاسبه ارزش افزوده: آخرین مرحله — روی جمع بعد از تخفیف/بیمه/هزینه‌ها
  const calculateTaxAmount = useCallback(() => {
    if (!enableTax) return 0;
    return calculateBeforeTax() * (parseFloat(taxPercent) || 0) / 100;
  }, [calculateBeforeTax, taxPercent, enableTax]);

  const calculateTotal = useCallback(() => {
    return calculateBeforeTax() + calculateTaxAmount();
  }, [calculateBeforeTax, calculateTaxAmount]);

  const applyGlobalMultiplier = () => {
    const mult = parseFloat(globalMultiplierPercent);
    if (isNaN(mult)) return;
    setItems(
      items.map((item) => {
        if (!item.isSelected) return item;
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.unitPrice) || 0;
        const eqForPoints = equipmentList.find((e) => e.id === item.equipmentId);
        const hasPoint = eqForPoints ? eqForPoints.pricePerPoint : !!item.pointCount;
        const points = parseInt(item.pointCount) || 0;
        const pointMult = points > 0 ? points : 1;
        const newPrice = price * (1 + mult / 100);
        const lineTotal = qty * newPrice * pointMult;
        return { ...item, unitPrice: newPrice.toFixed(0), totalPrice: lineTotal.toString(), multiplierPercent: mult.toString() };
      })
    );
  };

  const applyTargetAmount = () => {
    const target = parseFloat(targetAmount);
    if (isNaN(target) || target <= 0) return;
    const currentSub = calculateSubtotal();
    if (currentSub <= 0) return;
    const ratio = target / currentSub;
    setItems(
      items.map((item) => {
        if (!item.isSelected) return item;
        const qty = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.unitPrice) || 0;
        const eqForPoints = equipmentList.find((e) => e.id === item.equipmentId);
        const hasPoint = eqForPoints ? eqForPoints.pricePerPoint : !!item.pointCount;
        const points = hasPoint ? (parseInt(item.pointCount) || 1) : 1;
        const newPrice = price * ratio;
        const lineTotal = qty * newPrice * (hasPoint ? points : 1);
        return { ...item, unitPrice: newPrice.toFixed(0), totalPrice: lineTotal.toString() };
      })
    );
  };

  const applyRounding = () => {
    const step = parseInt(roundStep);
    if (isNaN(step) || step <= 0) return;
    if (!confirm(`آیا می‌خواهید قیمت اقلام انتخاب شده به نزدیک‌ترین ${step.toLocaleString("fa-IR")} رند شود؟`)) return;
    setItems(
      items.map((item) => {
        if (!item.isSelected) return item;
        const qty = parseFloat(item.quantity) || 0;
        const eqForPoints = equipmentList.find((e) => e.id === item.equipmentId);
        const hasPoint = eqForPoints ? eqForPoints.pricePerPoint : !!item.pointCount;
        const points = hasPoint ? (parseInt(item.pointCount) || 1) : 1;
        let price = parseFloat(item.unitPrice) || 0;
        price = Math.round(price / step) * step;
        const lineTotal = qty * price * (hasPoint ? points : 1);
        const roundedTotal = Math.round(lineTotal / step) * step;
        return { ...item, unitPrice: price.toFixed(0), totalPrice: roundedTotal.toString() };
      })
    );
  };

  const handleSave = async () => {
    if (!companyId || !proformaTypeId || !issueDate) {
      alert("لطفا فیلدهای اجباری را پر کنید");
      return;
    }
    setSaving(true);
    try {
      // مقادیر هزینه‌ها بر اساس چک‌باکس
      const effectiveTaxPercent = enableTax ? taxPercent : "0";
      const effectiveInsurancePercent = enableInsurance ? insurancePercent : "0";
      const effectiveTravelCost = enableTravel ? travelCost : "0";
      const effectiveTransportCost = enableTransport ? transportCost : "0";
      const effectiveDiscountPercent = enableDiscount ? discountPercent : "0";

      // محاسبه صحیح: ارزش افزوده آخرین مرحله — روی جمع بعد از تخفیف/بیمه/هزینه‌ها
      const subtotalVal = calculateSubtotal();
      const discAmount = enableDiscount ? subtotalVal * (parseFloat(effectiveDiscountPercent) || 0) / 100 : 0;
      const afterDiscount = subtotalVal - discAmount;
      const insAmount = enableInsurance ? afterDiscount * (parseFloat(effectiveInsurancePercent) || 0) / 100 : 0;
      const travelVal = enableTravel ? parseFloat(effectiveTravelCost) || 0 : 0;
      const transportVal = enableTransport ? parseFloat(effectiveTransportCost) || 0 : 0;
      const beforeTax = afterDiscount - insAmount + travelVal + transportVal;
      const taxAmount = enableTax ? beforeTax * (parseFloat(effectiveTaxPercent) || 0) / 100 : 0;
      const totalVal = beforeTax + taxAmount;

      const payload = {
        companyId: parseInt(companyId),
        proformaTypeId: parseInt(proformaTypeId),
        letterId: letterId || null,
        issueDate,
        validityDays: parseInt(validityDays) || 30,
        showTotal,
        subtotal: subtotalVal.toString(),
        discountPercent: effectiveDiscountPercent,
        discountAmount: discAmount.toString(),
        taxPercent: effectiveTaxPercent,
        taxAmount: taxAmount.toString(),
        insurancePercent: effectiveInsurancePercent,
        insuranceAmount: insAmount.toString(),
        travelCost: effectiveTravelCost,
        transportCost: effectiveTransportCost,
        totalAmount: totalVal.toString(),
        proformaDescription: proformaDescription || null,
        textBefore,
        textAfter,
        textLastPage,
        signatureText,
        globalMultiplierPercent: globalMultiplierPercent || null,
        targetAmount: targetAmount || null,
        createdBy: user.id,
        items: items.map((i, idx) => ({
          equipmentId: i.equipmentId,
          description: i.paramName ? `${i.description} (${i.paramName})` : i.description,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          pointCount: i.pointCount ? parseInt(i.pointCount) : null,
          totalPrice: i.totalPrice,
          rowOrder: idx,
          isSelected: i.isSelected,
          multiplierPercent: i.multiplierPercent || null,
          paramValues: i.paramName ? { paramName: i.paramName, paramUnit: i.paramUnit, pointCount: i.pointCount } : null,
        })),
      };

      if (proformaId) {
        await fetch(`/api/proforma/${proformaId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/proforma", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      onSaved();
    } catch {
      alert("خطا در ذخیره");
    }
    setSaving(false);
  };

  const submitToManager = async () => {
    if (!proformaId) {
      alert("ابتدا پیش فاکتور را ذخیره کنید");
      return;
    }
    await fetch(`/api/proforma/${proformaId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "pending" }),
    });
    await fetch("/api/workflow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        proformaId,
        fromUserId: user.id,
        toDepartment: "مدیریت",
        action: "submit",
        comment: "ارسال برای تایید مدیریت",
      }),
    });
    alert("پیش فاکتور به مدیریت ارسال شد");
    onSaved();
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
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="text-gray-500 hover:text-gray-800">→ بازگشت</button>
        <h1 className="text-2xl font-bold">{proformaId ? "ویرایش پیش فاکتور" : "صدور پیش فاکتور جدید"}</h1>
      </div>

      <div className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-bold text-lg mb-4">اطلاعات پایه</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">نوع پیش فاکتور *</label>
              <select
                value={proformaTypeId}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="">انتخاب کنید</option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">شرکت / مشتری * (جستجو)</label>
              <CompanySearch
                value={companyId}
                companies={companies}
                onSelect={setCompanyId}
                onCompanyAdded={(c) => setCompanies((prev) => [...prev, c])}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ صدور * (شمسی)</label>
              <PersianDatePicker
                value={issueDate}
                onChange={setIssueDate}
                placeholder="تاریخ صدور"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">مدت اعتبار (روز)</label>
              <input
                type="number"
                value={validityDays}
                onChange={(e) => setValidityDays(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">شرح پیش‌فاکتور</label>
            <textarea
              rows={2}
              value={proformaDescription}
              onChange={(e) => setProformaDescription(e.target.value)}
              placeholder="شرح مختصر پیش‌فاکتور — مدیریت این شرح را مشاهده خواهد کرد"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="mt-3 flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showTotal}
                onChange={(e) => setShowTotal(e.target.checked)}
                className="w-4 h-4"
              />
              <span className="text-sm">نمایش جمع کل</span>
            </label>
          </div>
        </div>

        {/* Past Proformas - Copy Items Button */}
        {companyId && pastProformas.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center text-white">📋</span>
              <div>
                <span className="font-bold text-sm">این مشتری {pastProformas.length} پیش‌فاکتور قبلی دارد</span>
                <div className="text-xs text-gray-500">می‌توانید اقلام را از سوابق کپی کنید</div>
              </div>
            </div>
            <button onClick={() => setShowCopyPanel(true)} className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg hover:shadow-xl transition">
              📥 کپی از سوابق
            </button>
          </div>
        )}

        {/* Copy Items Modal/Popup — با چک‌باکس */}
        {showCopyPanel && (() => {
          const allPastItems = pastProformas.flatMap(pp => pp.items.map(it => ({ ...it, pfNumber: pp.proformaNumber, pfId: pp.id })));
          const checkedCount = copyChecked.size;
          const getCheckedItems = () => allPastItems.filter(it => copyChecked.has(`${it.pfId}-${it.id}`));

          const toggleItem = (key: string) => {
            setCopyChecked(prev => {
              const next = new Set(prev);
              if (next.has(key)) next.delete(key); else next.add(key);
              return next;
            });
          };
          const toggleAllInPf = (pfId: number, pfItems: typeof allPastItems) => {
            setCopyChecked(prev => {
              const next = new Set(prev);
              const keys = pfItems.filter(it => it.pfId === pfId).map(it => `${it.pfId}-${it.id}`);
              const allChecked = keys.every(k => next.has(k));
              keys.forEach(k => allChecked ? next.delete(k) : next.add(k));
              return next;
            });
          };

          return (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-purple-600 to-pink-500 p-5 text-white flex items-center justify-between shrink-0">
                <div>
                  <h3 className="font-black text-lg">📥 کپی اقلام از سوابق مشتری</h3>
                  <p className="text-white/80 text-xs mt-1">اقلام مورد نظر را تیک بزنید سپس «کپی انتخاب شده‌ها» را بزنید — اقلام تکراری خودکار حذف می‌شوند</p>
                </div>
                <button onClick={() => { setShowCopyPanel(false); setCopyChecked(new Set()); }} className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center hover:bg-white/30 transition text-xl">✕</button>
              </div>
              
              {/* Content */}
              <div className="flex-1 overflow-auto p-5 space-y-4 scrollbar-thin">
                {pastProformas.map(pp => {
                  const pfKeys = pp.items.map(it => `${pp.id}-${it.id}`);
                  const allCheckedInPf = pfKeys.length > 0 && pfKeys.every(k => copyChecked.has(k));
                  const someCheckedInPf = pfKeys.some(k => copyChecked.has(k));

                  return (
                  <div key={pp.id} className={`border rounded-2xl overflow-hidden transition ${someCheckedInPf ? "border-purple-400 shadow-md" : "border-gray-200"}`}>
                    {/* Proforma header */}
                    <div className="bg-gray-50 px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b">
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allCheckedInPf}
                            onChange={() => toggleAllInPf(pp.id, allPastItems)}
                            className="w-4 h-4 accent-purple-600"
                          />
                        </label>
                        <span className="w-8 h-8 bg-white rounded-lg flex items-center justify-center border font-bold text-sm text-purple-600">📋</span>
                        <div>
                          <span className="font-black text-sm">{pp.proformaNumber}</span>
                          <span className="text-xs text-gray-500 mr-3">{pp.issueDate}</span>
                          {pp.typeName && <span className="text-xs bg-gray-200 px-2 py-0.5 rounded mr-2">{pp.typeName}</span>}
                          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${pp.status === "approved" ? "bg-green-100 text-green-700" : pp.status === "pending" ? "bg-yellow-100 text-yellow-700" : "bg-gray-100 text-gray-600"}`}>
                            {pp.status === "approved" ? "تایید شده" : pp.status === "pending" ? "در انتظار" : pp.status}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">{pp.items.length} قلم</span>
                    </div>
                    {/* Items with checkboxes */}
                    <div className="divide-y divide-gray-50">
                      {pp.items.map(it => {
                        const key = `${pp.id}-${it.id}`;
                        const checked = copyChecked.has(key);
                        const alreadyExists = isDuplicate(it.equipmentId, it.description || it.equipmentName || "");
                        return (
                        <label key={it.id} className={`flex items-center gap-3 px-5 py-3 cursor-pointer transition ${checked ? "bg-purple-50" : "hover:bg-gray-50"} ${alreadyExists ? "opacity-50" : ""}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={alreadyExists}
                            onChange={() => toggleItem(key)}
                            className="w-4 h-4 accent-purple-600 shrink-0"
                          />
                          <span className="w-6 h-6 bg-gray-100 rounded flex items-center justify-center text-xs text-gray-500 shrink-0">📦</span>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium">{it.description || it.equipmentName}</span>
                            {it.pointCount && <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded mr-2">×{it.pointCount}</span>}
                            <span className="text-xs text-gray-400 mr-2">تعداد: {it.quantity}</span>
                            {alreadyExists && <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded mr-2">تکراری</span>}
                          </div>
                          <span className="text-sm font-bold text-green-700 shrink-0">{formatPrice(it.unitPrice)} ریال</span>
                        </label>
                        );
                      })}
                    </div>
                  </div>
                  );
                })}
              </div>

              {/* Footer with action */}
              <div className="border-t bg-gray-50 p-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${checkedCount > 0 ? "bg-purple-600 text-white" : "bg-gray-200 text-gray-500"}`}>{checkedCount}</span>
                  <span className="text-sm text-gray-600">{checkedCount > 0 ? `${checkedCount} قلم انتخاب شده` : "هیچ قلمی انتخاب نشده"}</span>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => { setShowCopyPanel(false); setCopyChecked(new Set()); }} className="px-5 py-2.5 border border-gray-300 rounded-xl text-sm font-bold hover:bg-gray-100 transition">بستن</button>
                  <button
                    onClick={() => {
                      const selected = getCheckedItems();
                      if (selected.length === 0) { alert("هیچ قلمی انتخاب نشده"); return; }
                      copySelectedItems(selected);
                      setCopyChecked(new Set());
                      setShowCopyPanel(false);
                    }}
                    disabled={checkedCount === 0}
                    className="bg-gradient-to-r from-purple-600 to-pink-500 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-lg hover:shadow-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    📥 کپی {checkedCount} قلم انتخاب شده
                  </button>
                </div>
              </div>
            </div>
          </div>
          );
        })()}

        {/* Contract & Attachments Info */}
        {companyId && (companyContracts.length > 0 || letterAttachments.length > 0) && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
            {/* Contracts */}
            {companyContracts.length > 0 && (
              <div>
                <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center text-white">📄</span>
                  قراردادهای مشتری ({companyContracts.length})
                </h3>
                <div className="space-y-2">
                  {companyContracts.map((ct) => {
                    const isExpired = (() => {
                      try {
                        const parts = ct.endDate.split("/");
                        const today = getTodayJalali().split("/");
                        return (parseInt(parts[0]) * 10000 + parseInt(parts[1]) * 100 + parseInt(parts[2])) < (parseInt(today[0]) * 10000 + parseInt(today[1]) * 100 + parseInt(today[2]));
                      } catch { return false; }
                    })();
                    return (
                      <div key={ct.id} className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border ${isExpired ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"}`}>
                        <div className="flex items-center gap-3">
                          <span className={`w-2 h-8 rounded-full ${isExpired ? "bg-red-500" : "bg-green-500"}`}></span>
                          <div>
                            <div className="font-bold text-sm">{ct.contractNumber} {ct.title && `— ${ct.title}`}</div>
                            <div className="text-xs text-gray-600">
                              📅 {ct.startDate} الی {ct.endDate}
                              <span className={`mr-2 px-2 py-0.5 rounded-full text-xs font-bold ${isExpired ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                                {isExpired ? "منقضی" : "فعال"}
                              </span>
                            </div>
                          </div>
                        </div>
                        {ct.filePath && (
                          <a href={ct.filePath} target="_blank" rel="noopener noreferrer" className="bg-white text-amber-700 px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-300 hover:bg-amber-100">
                            📥 مشاهده قرارداد
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Letter Attachments */}
            {letterAttachments.length > 0 && (
              <div>
                <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2">
                  <span className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center text-white">📎</span>
                  پیوست‌های نامه مرتبط
                </h3>
                <div className="flex flex-wrap gap-2">
                  {letterAttachments.map((att) => (
                    <div key={att.id} className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-2 rounded-xl">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-bold">{att.attachmentType}</span>
                      <span className="text-sm">{att.fileName}</span>
                      {att.filePath && (
                        <a href={att.filePath} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 text-xs font-bold">
                          مشاهده →
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Items */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-black text-gray-900 flex items-center gap-2">
                <span className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center text-white">📦</span>
                اقلام پیش فاکتور
              </h2>
              <p className="text-xs text-gray-500 mt-1">کلید میانبر افزودن ردیف: <kbd className="bg-gray-100 border border-gray-300 rounded px-1.5 py-0.5 font-mono text-xs">Insert</kbd> یا <kbd className="bg-gray-100 border border-gray-300 rounded px-1.5 py-0.5 font-mono text-xs">Ctrl+Enter</kbd> یا <kbd className="bg-gray-100 border border-gray-300 rounded px-1.5 py-0.5 font-mono text-xs">Alt+N</kbd></p>
            </div>
            <button
              onClick={addItem}
              title="میانبر: Insert / Ctrl+Enter / Alt+N"
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-emerald-500/20 transition flex items-center gap-2"
            >
              <span className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">+</span>
              افزودن ردیف
              <span className="hidden md:inline text-xs bg-white/20 px-2 py-1 rounded-full">Insert</span>
            </button>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-8 text-gray-400">اقلام را اضافه کنید</div>
          ) : (
            <div className="space-y-4">
              {items.map((item, idx) => {
                const eqForThis = equipmentList.find((e) => e.id === item.equipmentId);
                const categoryId = (eqForThis as unknown as { categoryId?: number | null })?.categoryId || null;
                return (
                <div key={item.key} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={item.isSelected}
                        onChange={(e) => updateItem(item.key, "isSelected", e.target.checked)}
                        className="w-4 h-4"
                      />
                      <span className="font-medium text-sm">ردیف {idx + 1}</span>
                      {eqForThis && (
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded">{eqForThis.categoryName || ""} {eqForThis.pricePerPoint ? "• نقطه‌ای" : ""}</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {item.equipmentId && (
                        <>
                          <button
                            onClick={() => viewPriceHistory(item.equipmentId!)}
                            className="text-purple-600 hover:text-purple-800 text-xs bg-purple-50 px-2 py-1 rounded"
                          >
                            📊 سوابق
                          </button>
                          <button
                            onClick={() => {
                              const eq = equipmentList.find((e) => e.id === item.equipmentId);
                              if (eq) openEquipEdit(eq);
                            }}
                            className="text-indigo-600 hover:text-indigo-800 text-xs bg-indigo-50 px-2 py-1 rounded"
                            title="اصلاح تجهیز"
                          >
                            ✏️ اصلاح تجهیز
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => removeItem(item.key)}
                        className="text-red-500 hover:text-red-700 text-xs"
                      >
                        🗑 حذف
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-8 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">تجهیز (جستجو کنید)</label>
                      <EquipmentSearch
                        value={item.equipmentId}
                        equipmentList={equipmentList}
                        onEquipmentAdded={reloadEquipment}
                        onSelectMultiple={handleSelectMultipleEquip}
                        onSelect={(equip) => {
                          if (equip) {
                            const otherItems = items.filter(it => it.key !== item.key);
                            const dup = otherItems.some(it => it.equipmentId === equip.id);
                            if (dup) {
                              showDuplicateToast(1);
                              return;
                            }
                            setItems(items.map((it) => {
                              if (it.key !== item.key) return it;
                              const qty = parseFloat(it.quantity) || 1;
                              const price = parseFloat(equip.unitPrice) || 0;
                              const points = parseInt(it.pointCount) || 0;
                              const pointMult = points > 0 ? points : 1;
                              const lineTotal = qty * price * pointMult;
                              return {
                                ...it,
                                equipmentId: equip.id,
                                description: equip.name,
                                unitPrice: equip.unitPrice || "0",
                                totalPrice: lineTotal.toString(),
                              };
                            }));
                            if (equip.imagePath) {
                              const addImg = confirm(`تجهیز "${equip.name}" دارای تصویر است. آیا می‌خواهید در انتهای پیش‌فاکتور نمایش داده شود؟`);
                              if (addImg) {
                                setSelectedImages(prev => {
                                  if (prev.some(img => img.path === equip.imagePath)) return prev;
                                  return [...prev, { name: equip.name, path: equip.imagePath! }];
                                });
                              }
                            }
                          } else {
                            updateItem(item.key, "equipmentId", null);
                          }
                        }}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">شرح</label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(item.key, "description", e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">تعداد</label>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.key, "quantity", e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">نوع پارامتر</label>
                      <ParamSearch
                        value={item.paramName || ""}
                        categoryId={categoryId}
                        onSelect={(name, unit) => {
                          setItems((prev) => prev.map((it) => it.key === item.key ? { ...it, paramName: name, paramUnit: unit || null, paramValues: { paramName: name, paramUnit: unit } } : it));
                        }}
                        placeholder="مثلا: نقطه دمایی"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">تعداد نقطه/پارامتر/اندازه</label>
                      <input
                        type="number"
                        placeholder="مثلا: 3"
                        value={item.pointCount}
                        onChange={(e) => updateItem(item.key, "pointCount", e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                      <div className="text-xs text-gray-400 mt-1 truncate">
                        {item.paramName ? item.paramName : eqForThis?.pricePerPoint ? "نقطه‌ای" : "اختیاری - برای چند پارامتری"}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">قیمت واحد (ریال)</label>
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(item.key, "unitPrice", e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">ضریب درصدی ردیف</label>
                      <input
                        type="number"
                        placeholder="مثلا: 10"
                        value={item.multiplierPercent}
                        onChange={(e) => updateItem(item.key, "multiplierPercent", e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">مبلغ کل ردیف</label>
                      <div className="px-2 py-1.5 bg-gray-50 rounded text-sm font-medium">
                        {formatPrice(item.totalPrice)} ریال
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Multiplier & Target */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-bold text-lg mb-4">ضرایب و تنظیمات قیمت</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">افزایش/کاهش درصدی همه اقلام</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="درصد (مثلا: 15)"
                  value={globalMultiplierPercent}
                  onChange={(e) => setGlobalMultiplierPercent(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  onClick={applyGlobalMultiplier}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition"
                >
                  اعمال
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">رساندن به مبلغ مشخص</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="مبلغ هدف (ریال)"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  onClick={applyTargetAmount}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-purple-700 transition"
                >
                  اعمال
                </button>
              </div>
            </div>
            <div>
              <label className="flex items-center gap-2 mb-1">
                <input type="checkbox" checked={enableDiscount} onChange={(e) => setEnableDiscount(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm font-medium text-gray-700">تخفیف (%)</span>
              </label>
              <input
                type="number"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(e.target.value)}
                disabled={!enableDiscount}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
              />
            </div>
          </div>

          {/* Rounding */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <h3 className="text-sm font-bold text-gray-700 mb-3">🔄 رند کردن اقلام</h3>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">مبنای رند کردن</label>
                <select
                  value={roundStep}
                  onChange={(e) => setRoundStep(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                >
                  <option value="100">۱۰۰ ریال</option>
                  <option value="1000">۱,۰۰۰ ریال</option>
                  <option value="10000">۱۰,۰۰۰ ریال</option>
                  <option value="100000">۱۰۰,۰۰۰ ریال</option>
                  <option value="1000000">۱,۰۰۰,۰۰۰ ریال</option>
                  <option value="10000000">۱۰,۰۰۰,۰۰۰ ریال</option>
                </select>
              </div>
              <button
                onClick={applyRounding}
                className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2 rounded-lg text-sm font-medium transition"
              >
                رند کردن قیمت اقلام انتخاب شده
              </button>
              <span className="text-xs text-gray-400">
                قیمت واحد هر قلم انتخاب شده به نزدیک‌ترین مقدار انتخاب شده رند می‌شود
              </span>
            </div>
          </div>
        </div>

        {/* Costs - چک‌باکسی */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="font-bold text-lg mb-4">هزینه‌ها و مالیات (چک‌باکسی)</h2>
          <p className="text-xs text-gray-500 mb-4">هر هزینه را با تیک فعال کنید. در صورت بدون جمع کل بودن، هزینه‌ها همچنان ذخیره شده و می‌توانند در چاپ نمایش داده شوند.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`border rounded-xl p-3 ${enableTax ? "border-blue-300 bg-blue-50" : "border-gray-200 bg-gray-50"}`}>
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input type="checkbox" checked={enableTax} onChange={(e) => setEnableTax(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm font-bold text-gray-700">ارزش افزوده (%)</span>
              </label>
              <input
                type="number"
                value={taxPercent}
                onChange={(e) => setTaxPercent(e.target.value)}
                disabled={!enableTax}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
              />
            </div>
            <div className={`border rounded-xl p-3 ${enableInsurance ? "border-orange-300 bg-orange-50" : "border-gray-200 bg-gray-50"}`}>
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input type="checkbox" checked={enableInsurance} onChange={(e) => setEnableInsurance(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm font-bold text-gray-700">بیمه (% - کسر)</span>
              </label>
              <input
                type="number"
                value={insurancePercent}
                onChange={(e) => setInsurancePercent(e.target.value)}
                disabled={!enableInsurance}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
              />
            </div>
            <div className={`border rounded-xl p-3 ${enableTravel ? "border-green-300 bg-green-50" : "border-gray-200 bg-gray-50"}`}>
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input type="checkbox" checked={enableTravel} onChange={(e) => setEnableTravel(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm font-bold text-gray-700">ایاب و ذهاب (ریال)</span>
              </label>
              <input
                type="number"
                value={travelCost}
                onChange={(e) => setTravelCost(e.target.value)}
                disabled={!enableTravel}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
              />
            </div>
            <div className={`border rounded-xl p-3 ${enableTransport ? "border-purple-300 bg-purple-50" : "border-gray-200 bg-gray-50"}`}>
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input type="checkbox" checked={enableTransport} onChange={(e) => setEnableTransport(e.target.checked)} className="w-4 h-4" />
                <span className="text-sm font-bold text-gray-700">هزینه سفر (ریال)</span>
              </label>
              <input
                type="number"
                value={transportCost}
                onChange={(e) => setTransportCost(e.target.value)}
                disabled={!enableTransport}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
              />
            </div>
          </div>

          {/* Totals - ترتیب صحیح: جمع → تخفیف → بیمه → ایاب‌ذهاب → سفر → جمع قبل مالیات → ارزش افزوده → جمع کل */}
          <div className="mt-6 bg-gray-50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>جمع اقلام:</span>
              <span className="font-medium">{formatPrice(calculateSubtotal())} ریال</span>
            </div>
            {enableDiscount && parseFloat(discountPercent) > 0 && (
              <div className="flex justify-between text-sm text-red-600">
                <span>تخفیف ({discountPercent}%):</span>
                <span>-{formatPrice(calculateSubtotal() * parseFloat(discountPercent) / 100)} ریال</span>
              </div>
            )}
            {enableInsurance && parseFloat(insurancePercent) > 0 && (
              <div className="flex justify-between text-sm text-orange-600">
                <span>بیمه ({insurancePercent}%):</span>
                <span>-{formatPrice((calculateSubtotal() - (enableDiscount ? calculateSubtotal() * (parseFloat(discountPercent) || 0) / 100 : 0)) * parseFloat(insurancePercent) / 100)} ریال</span>
              </div>
            )}
            {enableTravel && parseFloat(travelCost) > 0 && (
              <div className="flex justify-between text-sm">
                <span>ایاب و ذهاب:</span>
                <span>+{formatPrice(travelCost)} ریال</span>
              </div>
            )}
            {enableTransport && parseFloat(transportCost) > 0 && (
              <div className="flex justify-between text-sm">
                <span>هزینه سفر:</span>
                <span>+{formatPrice(transportCost)} ریال</span>
              </div>
            )}
            {/* جمع قبل از ارزش افزوده */}
            {enableTax && parseFloat(taxPercent) > 0 && (
              <>
                <div className="flex justify-between text-sm pt-2 border-t border-gray-200">
                  <span className="font-medium">جمع قبل از ارزش افزوده:</span>
                  <span className="font-medium">{formatPrice(calculateBeforeTax())} ریال</span>
                </div>
                <div className="flex justify-between text-sm text-blue-600">
                  <span>ارزش افزوده ({taxPercent}%):</span>
                  <span>+{formatPrice(calculateTaxAmount())} ریال</span>
                </div>
              </>
            )}
            {showTotal ? (
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-300">
                <span>جمع کل نهایی:</span>
                <span className="text-green-700">{formatPrice(calculateTotal())} ریال</span>
              </div>
            ) : (
              <div className="pt-2 border-t border-dashed border-gray-300">
                <div className="text-center text-sm text-gray-500 bg-yellow-50 py-2 rounded">این پیش‌فاکتور بدون جمع کل است</div>
                <div className="flex justify-between text-sm text-gray-600 mt-2">
                  <span>جمع محاسباتی (ذخیره):</span>
                  <span>{formatPrice(calculateTotal())} ریال</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Texts */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <button
            onClick={() => setShowTexts(!showTexts)}
            className="flex items-center gap-2 font-bold text-lg mb-4"
          >
            <span>{showTexts ? "▼" : "◀"}</span>
            <span>متون پیش فاکتور (قابل ویرایش)</span>
          </button>
          {showTexts && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">متن قبل از اقلام</label>
                <textarea
                  rows={4}
                  value={textBefore}
                  onChange={(e) => setTextBefore(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">متن بعد از اقلام</label>
                <textarea
                  rows={4}
                  value={textAfter}
                  onChange={(e) => setTextAfter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">متن و امضا</label>
                <textarea
                  rows={3}
                  value={signatureText}
                  onChange={(e) => setSignatureText(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">صفحه آخر (شرایط عمومی)</label>
                <textarea
                  rows={4}
                  value={textLastPage}
                  onChange={(e) => setTextLastPage(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Equipment Images for print */}
        {selectedImages.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-black text-gray-900 mb-3 flex items-center gap-2">
              <span className="w-8 h-8 bg-gradient-to-br from-pink-500 to-rose-500 rounded-xl flex items-center justify-center text-white">🖼</span>
              تصاویر تجهیزات (نمایش در انتهای پیش‌فاکتور)
            </h3>
            <div className="flex flex-wrap gap-4">
              {selectedImages.map((img, idx) => (
                <div key={idx} className="relative group">
                  <img src={img.path} alt={img.name} className="w-32 h-32 rounded-xl object-cover border-2 border-gray-200" />
                  <div className="text-xs text-center mt-1 text-gray-600">{img.name}</div>
                  <button
                    onClick={() => setSelectedImages(prev => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1 left-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">این تصاویر در انتهای PDF پیش‌فاکتور نمایش داده خواهند شد. برای حذف روی × کلیک کنید.</p>
          </div>
        )}

        {/* Actions */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-wrap gap-3 justify-end">
            <button onClick={onBack} className="px-6 py-2.5 border border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 transition">
              انصراف
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-medium transition disabled:opacity-50"
            >
              {saving ? "در حال ذخیره..." : "ذخیره پیش فاکتور"}
            </button>
            {proformaId && (user.role === "commercial" || user.role === "admin") && (
              <button
                onClick={submitToManager}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-xl font-medium transition"
              >
                ارسال به مدیریت
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Equipment Edit Modal */}
      {showEquipEdit && editingEquip && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="p-6">
              <h3 className="font-black text-lg mb-4">✏️ اصلاح تجهیز: {editingEquip.name}</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold mb-1">نام تجهیز</label>
                  <input
                    type="text"
                    value={equipEditForm.name}
                    onChange={(e) => setEquipEditForm({ ...equipEditForm, name: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-bold mb-1">قیمت واحد (ریال)</label>
                    <input
                      type="number"
                      value={equipEditForm.unitPrice}
                      onChange={(e) => setEquipEditForm({ ...equipEditForm, unitPrice: e.target.value })}
                      className="w-full px-3 py-2 border-2 border-gray-100 rounded-xl outline-none"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 cursor-pointer bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
                      <input
                        type="checkbox"
                        checked={equipEditForm.pricePerPoint}
                        onChange={(e) => setEquipEditForm({ ...equipEditForm, pricePerPoint: e.target.checked })}
                        className="w-4 h-4"
                      />
                      <span className="text-sm font-bold">نقطه‌ای/پارامتری</span>
                    </label>
                  </div>
                </div>
                <p className="text-xs text-gray-500">تغییرات این تجهیز برای این ردیف و تمام ردیف‌های همین تجهیز اعمال می‌شود.</p>
              </div>
              <div className="flex gap-3 mt-6 justify-end">
                <button onClick={() => setShowEquipEdit(false)} className="px-4 py-2 border rounded-xl">انصراف</button>
                <button onClick={saveEquipEdit} className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold">ذخیره اصلاح</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Price History Modal */}
      {showPriceHistory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[80vh] overflow-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg">سوابق قیمت (مشتری فعلی)</h3>
                <button onClick={() => setShowPriceHistory(false)} className="text-gray-500 hover:text-gray-800 text-xl">✕</button>
              </div>
              {priceHistoryData.length === 0 ? (
                <p className="text-gray-500 text-center py-8">سابقه‌ای یافت نشد</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-right">تاریخ</th>
                      <th className="px-3 py-2 text-right">شماره پیش فاکتور</th>
                      <th className="px-3 py-2 text-right">قیمت واحد</th>
                      <th className="px-3 py-2 text-right">تعداد نقطه</th>
                      <th className="px-3 py-2 text-right">تعداد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {priceHistoryData.map((h) => (
                      <tr key={h.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2">{h.priceDate}</td>
                        <td className="px-3 py-2">{h.proformaNumber || "-"}</td>
                        <td className="px-3 py-2">{formatPrice(h.unitPrice)} ریال</td>
                        <td className="px-3 py-2">{h.pointCount || "-"}</td>
                        <td className="px-3 py-2">{h.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
