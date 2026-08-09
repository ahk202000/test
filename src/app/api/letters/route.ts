import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { letters, companies, settings, letterAttachments } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";

export async function GET() {
  try {
    const rows = await db
      .select({
        id: letters.id,
        letterNumber: letters.letterNumber,
        companyId: letters.companyId,
        companyName: companies.name,
        registrationDate: letters.registrationDate,
        letterDate: letters.letterDate,
        customerLetterDate: letters.customerLetterDate,
        customerLetterNumber: letters.customerLetterNumber,
        requestType: letters.requestType,
        communicationMethod: letters.communicationMethod,
        communicationId: letters.communicationId,
        description: letters.description,
        phone: letters.phone,
        fax: letters.fax,
        contactPerson: letters.contactPerson,
        referralDepartment: letters.referralDepartment,
        savePath: letters.savePath,
        status: letters.status,
        isFinalConfirmed: letters.isFinalConfirmed,
        finalConfirmedAt: letters.finalConfirmedAt,
        confirmedProformaId: letters.confirmedProformaId,
        createdAt: letters.createdAt,
      })
      .from(letters)
      .leftJoin(companies, eq(letters.companyId, companies.id))
      .orderBy(desc(letters.id));
    return NextResponse.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// Get next letter number preview
export async function HEAD() {
  try {
    const yearSetting = 1404;
    const seqRows = await db
      .select()
      .from(settings)
      .where(and(eq(settings.settingKey, "letter_sequence"), eq(settings.year, yearSetting)));
    const fmtRows = await db
      .select()
      .from(settings)
      .where(and(eq(settings.settingKey, "letter_format"), eq(settings.year, yearSetting)));

    let seq = 1;
    if (seqRows.length > 0) {
      seq = parseInt(seqRows[0].settingValue) || 1;
    }
    const fmt = fmtRows.length > 0 ? fmtRows[0].settingValue : "{YEAR}/{SEQ}";
    const letterNumber = fmt.replace("{YEAR}", yearSetting.toString()).replace("{SEQ}", seq.toString().padStart(4, "0")).replace("{NUM}", seq.toString());

    return new NextResponse(null, {
      headers: { "X-Next-Letter-Number": letterNumber },
    });
  } catch {
    return new NextResponse(null, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Get current sequence
    const yearSetting = 1404;
    const seqRows = await db
      .select()
      .from(settings)
      .where(and(eq(settings.settingKey, "letter_sequence"), eq(settings.year, yearSetting)));
    const fmtRows = await db
      .select()
      .from(settings)
      .where(and(eq(settings.settingKey, "letter_format"), eq(settings.year, yearSetting)));

    let seq = 1;
    if (seqRows.length > 0) {
      seq = parseInt(seqRows[0].settingValue) || 1;
    }
    const fmt = fmtRows.length > 0 ? fmtRows[0].settingValue : "{YEAR}/{SEQ}";
    const letterNumber = fmt.replace("{YEAR}", yearSetting.toString()).replace("{SEQ}", seq.toString().padStart(4, "0")).replace("{NUM}", seq.toString());

    // Insert letter
    const result = await db
      .insert(letters)
      .values({
        letterNumber,
        companyId: body.companyId || null,
        registrationDate: body.registrationDate,
        letterDate: body.letterDate,
        customerLetterDate: body.customerLetterDate || null,
        customerLetterNumber: body.customerLetterNumber || null,
        requestType: body.requestType,
        communicationMethod: body.communicationMethod || null,
        communicationId: body.communicationId || null,
        description: body.description || null,
        phone: body.phone || null,
        fax: body.fax || null,
        contactPerson: body.contactPerson || null,
        referralDepartment: body.referralDepartment || null,
        savePath: body.savePath || (body.attachments && body.attachments[0]?.filePath) || null,
        status: "received",
        isFinalConfirmed: body.isFinalConfirmed || false,
        finalConfirmedAt: body.isFinalConfirmed ? new Date() : null,
        finalConfirmedBy: body.isFinalConfirmed ? body.finalConfirmedBy : null,
        confirmedProformaId: body.confirmedProformaId || null,
        createdBy: body.createdBy || null,
      })
      .returning();

    // Insert attachments if provided
    if (body.attachments && Array.isArray(body.attachments) && body.attachments.length > 0) {
      for (const att of body.attachments) {
        await db.insert(letterAttachments).values({
          letterId: result[0].id,
          attachmentType: att.attachmentType || "سایر",
          fileName: att.fileName,
          filePath: att.filePath || body.savePath || `/${letterNumber}/${att.fileName}`,
        });
      }
    }

    // Update sequence
    if (seqRows.length > 0) {
      await db
        .update(settings)
        .set({ settingValue: (seq + 1).toString() })
        .where(eq(settings.id, seqRows[0].id));
    }

    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
