import { NextResponse } from "next/server";
import { pool } from "@/db";
import { db } from "@/db";
import { users, departments, settings, proformaTypes, companies, equipmentCategories, equipment } from "@/db/schema";

async function autoSeed() {
  try {
    const existingUsers = await db.select().from(users).limit(1);
    if (existingUsers.length > 0) return; // already seeded

    // Departments
    const deptRows = await db
      .insert(departments)
      .values([
        { name: "مدیریت" },
        { name: "واحد بازرگانی" },
        { name: "واحد فنی" },
        { name: "واحد مالی" },
        { name: "دبیرخانه" },
      ])
      .returning();

    // Users
    await db.insert(users).values([
      { username: "admin", password: "admin123", fullName: "مدیر سیستم", departmentId: deptRows[0].id, role: "admin" },
      { username: "manager", password: "manager123", fullName: "مدیر عامل", departmentId: deptRows[0].id, role: "manager" },
      { username: "commercial", password: "comm123", fullName: "کارشناس بازرگانی", departmentId: deptRows[1].id, role: "commercial" },
      { username: "secretary", password: "sec123", fullName: "مسئول دبیرخانه", departmentId: deptRows[4].id, role: "user" },
    ]);

    // Settings
    await db.insert(settings).values([
      { settingKey: "letter_format", settingValue: "{YEAR}/{SEQ}", year: 1404 },
      { settingKey: "letter_sequence", settingValue: "1", year: 1404 },
      { settingKey: "proforma_format", settingValue: "PF-{YEAR}-{SEQ}", year: 1404 },
      { settingKey: "proforma_sequence", settingValue: "1", year: 1404 },
      { settingKey: "tax_percent", settingValue: "10", year: 1404 },
      { settingKey: "insurance_percent", settingValue: "0", year: 1404 },
      { settingKey: "save_path", settingValue: "C:/Documents/Letters", year: null },
    ]);

    // Proforma types
    await db.insert(proformaTypes).values([
      {
        name: "کالیبراسیون",
        code: "calibration",
        defaultTextBefore: "با سلام و احترام\nبازگشت به استعلام شماره ... مورخ ... جنابعالی، پیش فاکتور کالیبراسیون تجهیزات به شرح ذیل تقدیم می‌گردد:",
        defaultTextAfter: "• مدت اعتبار پیش فاکتور ۳۰ روز از تاریخ صدور می‌باشد.\n• هزینه ایاب و ذهاب طبق جدول فوق محاسبه شده است.\n• پرداخت ۵۰٪ مبلغ فاکتور هنگام ثبت سفارش و مابقی پس از انجام کار.",
        defaultTextLastPage: "شرایط عمومی:\n۱- مدت اعتبار: ۳۰ روز\n۲- نحوه پرداخت: ۵۰٪ پیش پرداخت\n۳- مدت زمان انجام کار: بر اساس توافق",
        signatureText: "با تشکر و احترام\nمدیریت شرکت",
      },
      {
        name: "احراز کیفیت",
        code: "qualification",
        defaultTextBefore: "با سلام و احترام\nپیش فاکتور احراز کیفیت تجهیزات به شرح ذیل تقدیم می‌گردد:",
        defaultTextAfter: "• مدت اعتبار پیش فاکتور ۳۰ روز می‌باشد.\n• شامل صدور گواهینامه احراز کیفیت.",
        defaultTextLastPage: "شرایط عمومی احراز کیفیت",
        signatureText: "با تشکر\nمدیریت",
      },
      {
        name: "نقشه دمایی",
        code: "thermal_mapping",
        defaultTextBefore: "با سلام\nپیش فاکتور نقشه دمایی به شرح ذیل:",
        defaultTextAfter: "• شامل نقشه‌برداری دمایی کامل.",
        defaultTextLastPage: "شرایط نقشه دمایی",
        signatureText: "با تشکر\nمدیریت",
      },
      {
        name: "کالیبراسیون فروش",
        code: "calibration_sale",
        defaultTextBefore: "با سلام\nپیش فاکتور فروش تجهیزات کالیبراسیون:",
        defaultTextAfter: "• گارانتی یکساله.",
        defaultTextLastPage: "شرایط فروش",
        signatureText: "با تشکر\nمدیریت",
      },
      {
        name: "تعمیرات",
        code: "repair",
        defaultTextBefore: "با سلام\nپیش فاکتور تعمیرات تجهیزات:",
        defaultTextAfter: "• گارانتی تعمیرات ۳ ماه.",
        defaultTextLastPage: "شرایط تعمیرات",
        signatureText: "با تشکر\nمدیریت",
      },
      {
        name: "سامانه ستاد",
        code: "setad",
        defaultTextBefore: "با سلام و احترام\nبازگشت به درخواست سامانه ستاد، پیش فاکتور به شرح ذیل تقدیم می‌گردد:\nشماره نیاز: ...\nعنوان مناقصه: ...",
        defaultTextAfter: "• قیمت‌ها مطابق سامانه ستاد و با احتساب کلیه کسورات قانونی می‌باشد.\n• مدت اعتبار پیش فاکتور طبق ضوابط ستاد.\n• هزینه حمل و ایاب و ذهاب در صورت نیاز جداگانه محاسبه می‌گردد.",
        defaultTextLastPage: "شرایط سامانه ستاد:\n۱- ثبت در سامانه ستاد ایران\n۲- ارائه ضمانت‌نامه در صورت نیاز\n۳- تحویل مطابق برنامه زمان‌بندی",
        signatureText: "با تشکر و احترام\nمدیریت شرکت",
      },
      {
        name: "سایر",
        code: "other",
        defaultTextBefore: "با سلام و احترام",
        defaultTextAfter: "",
        defaultTextLastPage: "",
        signatureText: "با تشکر\nمدیریت",
      },
    ]);

    // Companies
    await db.insert(companies).values([
      { name: "شرکت داروسازی تهران", phone: "021-12345678", email: "info@tehranpharma.ir", address: "تهران" },
      { name: "شرکت پتروشیمی اصفهان", phone: "031-87654321", email: "info@isfahanpetro.ir", address: "اصفهان" },
    ]);

    // Equipment categories
    const cats = await db.insert(equipmentCategories).values([
      { name: "انکوباتور" },
      { name: "ترازو" },
      { name: "دماسنج" },
      { name: "فشارسنج" },
      { name: "رطوبت‌سنج" },
    ]).returning();

    // Equipment
    await db.insert(equipment).values([
      { name: "انکوباتور دمایی", categoryId: cats[0].id, pricePerPoint: true, unitPrice: "5000000" },
      { name: "انکوباتور CO2", categoryId: cats[0].id, pricePerPoint: true, unitPrice: "7000000" },
      { name: "ترازو آنالیتیکال", categoryId: cats[1].id, pricePerPoint: false, unitPrice: "3000000" },
      { name: "ترازو صنعتی", categoryId: cats[1].id, pricePerPoint: false, unitPrice: "2500000" },
      { name: "دماسنج دیجیتال", categoryId: cats[2].id, pricePerPoint: true, unitPrice: "2000000" },
      { name: "فشارسنج آنالوگ", categoryId: cats[3].id, pricePerPoint: false, unitPrice: "4000000" },
    ]);

    console.log("Auto-seed completed successfully");
  } catch (err) {
    console.error("Auto-seed error:", err);
  }
}

export async function GET() {
  try {
    // Check DB connection
    const client = await pool.connect();
    try {
      await client.query("SELECT 1");
    } finally {
      client.release();
    }

    // Auto-seed if needed
    await autoSeed();

    return NextResponse.json({ ok: true, db: "connected", timestamp: new Date().toISOString() });
  } catch (error) {
    console.error("Health check failed:", error);
    const msg = error instanceof Error ? error.message : "Unknown";
    return NextResponse.json({ ok: false, db: "disconnected", error: msg }, { status: 503 });
  }
}
