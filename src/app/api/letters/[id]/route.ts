import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { letters, companies, letterAttachments, proformaInvoices, workflowItems } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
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
        finalConfirmedBy: letters.finalConfirmedBy,
        confirmedProformaId: letters.confirmedProformaId,
        createdAt: letters.createdAt,
      })
      .from(letters)
      .leftJoin(companies, eq(letters.companyId, companies.id))
      .where(eq(letters.id, parseInt(id)));

    if (rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const attachments = await db
      .select()
      .from(letterAttachments)
      .where(eq(letterAttachments.letterId, parseInt(id)));

    // Get related proformas for this letter (پرونده)
    const proformas = await db
      .select({
        id: proformaInvoices.id,
        proformaNumber: proformaInvoices.proformaNumber,
        issueDate: proformaInvoices.issueDate,
        status: proformaInvoices.status,
        totalAmount: proformaInvoices.totalAmount,
      })
      .from(proformaInvoices)
      .where(eq(proformaInvoices.letterId, parseInt(id)))
      .orderBy(desc(proformaInvoices.id));

    // Get workflow history
    const workflow = await db
      .select()
      .from(workflowItems)
      .where(eq(workflowItems.letterId, parseInt(id)))
      .orderBy(desc(workflowItems.createdAt));

    return NextResponse.json({ ...rows[0], attachments, proformas, workflow });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    // Check if finalConfirmed status is changing
    const existingLetter = await db.select().from(letters).where(eq(letters.id, parseInt(id)));
    const wasFinalConfirmed = existingLetter.length > 0 ? existingLetter[0].isFinalConfirmed : false;
    const isFinalConfirmedNow = body.isFinalConfirmed || false;
    
    const result = await db
      .update(letters)
      .set({
        companyId: body.companyId,
        registrationDate: body.registrationDate,
        letterDate: body.letterDate,
        customerLetterDate: body.customerLetterDate,
        customerLetterNumber: body.customerLetterNumber,
        requestType: body.requestType,
        communicationMethod: body.communicationMethod,
        communicationId: body.communicationId,
        description: body.description,
        phone: body.phone,
        fax: body.fax,
        contactPerson: body.contactPerson,
        referralDepartment: body.referralDepartment,
        savePath: body.savePath,
        status: body.status,
        isFinalConfirmed: isFinalConfirmedNow,
        // Only set finalConfirmedAt when transitioning to confirmed
        finalConfirmedAt: isFinalConfirmedNow && !wasFinalConfirmed ? new Date() : (isFinalConfirmedNow ? existingLetter[0]?.finalConfirmedAt : null),
        finalConfirmedBy: isFinalConfirmedNow ? (body.finalConfirmedBy || existingLetter[0]?.finalConfirmedBy) : null,
        confirmedProformaId: body.confirmedProformaId || existingLetter[0]?.confirmedProformaId || null,
        updatedAt: new Date(),
      })
      .where(eq(letters.id, parseInt(id)))
      .returning();

    // Handle attachments if provided
    if (body.attachments && Array.isArray(body.attachments)) {
      // Delete old and insert new? Simple approach: delete all and re-insert
      await db.delete(letterAttachments).where(eq(letterAttachments.letterId, parseInt(id)));
      for (const att of body.attachments) {
        await db.insert(letterAttachments).values({
          letterId: parseInt(id),
          attachmentType: att.attachmentType || "سایر",
          fileName: att.fileName,
          filePath: att.filePath || body.savePath || `/${result[0].letterNumber}/${att.fileName}`,
        });
      }
    }

    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
