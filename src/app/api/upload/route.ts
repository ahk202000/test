import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    
    if (!file) {
      return NextResponse.json({ error: "فایلی انتخاب نشده" }, { status: 400 });
    }

    // Limit: 20MB
    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: "حجم فایل نباید بیشتر از ۲۰ مگابایت باشد" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    // Safe filename: keep original but sanitize
    const safeOriginal = file.name.replace(/[^a-zA-Z0-9._\u0600-\u06FF\- ]/g, "_");
    const timestamp = Date.now();
    const storedName = `${timestamp}-${safeOriginal}`;
    const filePath = path.join(uploadDir, storedName);
    
    await writeFile(filePath, buffer);

    return NextResponse.json({
      fileName: file.name,
      storedName,
      filePath: `/uploads/${storedName}`,
      fileSize: file.size,
      fileType: file.type,
    });
  } catch (error: unknown) {
    console.error("Upload error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: "خطا در آپلود فایل: " + msg }, { status: 500 });
  }
}
