import moment from "jalali-moment";

export function toJalali(date?: Date | string | null): string {
  if (!date) return moment().locale("fa").format("jYYYY/jMM/jDD");
  return moment(date).locale("fa").format("jYYYY/jMM/jDD");
}

export function currentJalaliYear(): number {
  return parseInt(moment().locale("fa").format("jYYYY"));
}

// فرمت قیمت بدون اعشار - ۰۰ بعد از اعشار حذف می‌شود
export function formatPrice(num: number | string | null | undefined): string {
  if (num === null || num === undefined || num === "") return "۰";
  const n = typeof num === "string" ? parseFloat(num) : num;
  if (isNaN(n)) return "۰";
  // رند به نزدیکترین ریال و بدون اعشار
  return Math.round(n).toLocaleString("fa-IR");
}

export function formatNumber(num: number | string | null | undefined): string {
  if (num === null || num === undefined) return "۰";
  const n = typeof num === "string" ? parseFloat(num) : num;
  if (isNaN(n)) return "۰";
  return Math.round(n).toLocaleString("fa-IR");
}

export function formatPriceWithUnit(num: number | string | null | undefined, unit = "ریال"): string {
  return `${formatPrice(num)} ${unit}`;
}

export function generateLetterNumber(format: string, sequence: number, year: number): string {
  return format
    .replace("{YEAR}", year.toString())
    .replace("{SEQ}", sequence.toString().padStart(4, "0"))
    .replace("{NUM}", sequence.toString());
}

export const REQUEST_TYPES = [
  "استعلام",
  "پیش فاکتور",
  "درخواست تعمیرات",
  "درخواست کالیبراسیون",
  "سایر",
];

export const COMMUNICATION_METHODS = [
  "بله",
  "ایمیل",
  "تلفن",
  "فکس",
  "حضوری",
  "واتساپ",
  "سایر",
];

export const ATTACHMENT_TYPES = [
  "تاییدیه استعلام",
  "نامه اصلی",
  "استعلام",
  "مدرک فنی",
  "سایر",
];

export const PROFORMA_TYPE_CODES = [
  { code: "calibration", name: "کالیبراسیون" },
  { code: "qualification", name: "احراز کیفیت" },
  { code: "thermal_mapping", name: "نقشه دمایی" },
  { code: "calibration_sale", name: "کالیبراسیون فروش" },
  { code: "repair", name: "تعمیرات" },
  { code: "setad", name: "سامانه ستاد" },
  { code: "other", name: "سایر" },
];

export const DEPARTMENTS = [
  "مدیریت",
  "واحد بازرگانی",
  "واحد فنی",
  "واحد مالی",
  "دبیرخانه",
];

export const PROFORMA_STATUS_LABELS: Record<string, string> = {
  draft: "پیش‌نویس",
  pending: "در انتظار تایید",
  approved: "تایید شده",
  rejected: "رد شده",
  revised: "نیاز به اصلاح",
  correction_send: "اصلاح و ارسال",
  ready_to_send: "آماده ارسال به مشتری",
  sent: "ارسال شده به مشتری",
  archived: "بایگانی",
};
