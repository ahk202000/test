import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  proformaInvoices,
  proformaItems,
  companies,
  proformaTypes,
  settings,
  priceHistory,
  letters,
} from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const companyId = req.nextUrl.searchParams.get("companyId");
    
    const selectFields = {
      id: proformaInvoices.id,
      proformaNumber: proformaInvoices.proformaNumber,
      proformaTypeId: proformaInvoices.proformaTypeId,
      typeName: proformaTypes.name,
      letterId: proformaInvoices.letterId,
      companyId: proformaInvoices.companyId,
      companyName: companies.name,
      issueDate: proformaInvoices.issueDate,
      showTotal: proformaInvoices.showTotal,
      subtotal: proformaInvoices.subtotal,
      totalAmount: proformaInvoices.totalAmount,
      status: proformaInvoices.status,
      createdAt: proformaInvoices.createdAt,
    };

    let rows;
    if (companyId) {
      rows = await db
        .select(selectFields)
        .from(proformaInvoices)
        .leftJoin(companies, eq(proformaInvoices.companyId, companies.id))
        .leftJoin(proformaTypes, eq(proformaInvoices.proformaTypeId, proformaTypes.id))
        .where(eq(proformaInvoices.companyId, parseInt(companyId)))
        .orderBy(desc(proformaInvoices.id));
    } else {
      rows = await db
        .select(selectFields)
        .from(proformaInvoices)
        .leftJoin(companies, eq(proformaInvoices.companyId, companies.id))
        .leftJoin(proformaTypes, eq(proformaInvoices.proformaTypeId, proformaTypes.id))
        .orderBy(desc(proformaInvoices.id));
    }

    return NextResponse.json(rows);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    let proformaNumber = "";

    // If linked to a letter, use letter number as proforma number
    if (body.letterId) {
      const letterRows = await db
        .select({ letterNumber: letters.letterNumber })
        .from(letters)
        .where(eq(letters.id, body.letterId));
      if (letterRows.length > 0) {
        proformaNumber = letterRows[0].letterNumber;
      }
    }

    // If no letter or letter not found, generate proforma number
    if (!proformaNumber) {
      const yearSetting = 1404;
      const seqRows = await db
        .select()
        .from(settings)
        .where(and(eq(settings.settingKey, "proforma_sequence"), eq(settings.year, yearSetting)));
      const fmtRows = await db
        .select()
        .from(settings)
        .where(and(eq(settings.settingKey, "proforma_format"), eq(settings.year, yearSetting)));

      let seq = 1;
      if (seqRows.length > 0) seq = parseInt(seqRows[0].settingValue) || 1;
      const fmt = fmtRows.length > 0 ? fmtRows[0].settingValue : "PF-{YEAR}-{SEQ}";
      proformaNumber = fmt
        .replace("{YEAR}", yearSetting.toString())
        .replace("{SEQ}", seq.toString().padStart(4, "0"))
        .replace("{NUM}", seq.toString());

      // Update sequence only if we used it
      if (seqRows.length > 0) {
        await db
          .update(settings)
          .set({ settingValue: (seq + 1).toString() })
          .where(eq(settings.id, seqRows[0].id));
      }
    }

    // Get default texts from proforma type
    let textBefore = body.textBefore || "";
    let textAfter = body.textAfter || "";
    let textLastPage = body.textLastPage || "";
    let signatureText = body.signatureText || "";

    if (body.proformaTypeId && !body.textBefore) {
      const typeRows = await db
        .select()
        .from(proformaTypes)
        .where(eq(proformaTypes.id, body.proformaTypeId));
      if (typeRows.length > 0) {
        textBefore = typeRows[0].defaultTextBefore || "";
        textAfter = typeRows[0].defaultTextAfter || "";
        textLastPage = typeRows[0].defaultTextLastPage || "";
        signatureText = typeRows[0].signatureText || "";
      }
    }

    // Get tax/insurance from settings
    const taxRows = await db.select().from(settings).where(eq(settings.settingKey, "tax_percent"));
    const insRows = await db.select().from(settings).where(eq(settings.settingKey, "insurance_percent"));
    const taxPercent = taxRows.length > 0 ? taxRows[0].settingValue : "10";
    const insurancePercent = insRows.length > 0 ? insRows[0].settingValue : "0";

    const result = await db
      .insert(proformaInvoices)
      .values({
        proformaNumber,
        proformaTypeId: body.proformaTypeId,
        letterId: body.letterId || null,
        companyId: body.companyId,
        issueDate: body.issueDate,
        validityDays: body.validityDays || 30,
        showTotal: body.showTotal !== undefined ? body.showTotal : true,
        taxPercent,
        insurancePercent,
        textBefore,
        textAfter,
        textLastPage,
        signatureText,
        status: "draft",
        createdBy: body.createdBy || null,
      })
      .returning();

    // Insert items if provided
    if (body.items && Array.isArray(body.items)) {
      for (const item of body.items) {
        await db.insert(proformaItems).values({
          proformaId: result[0].id,
          equipmentId: item.equipmentId || null,
          description: item.description,
          quantity: item.quantity || "1",
          unitPrice: item.unitPrice || "0",
          pointCount: item.pointCount || null,
          totalPrice: item.totalPrice || "0",
          rowOrder: item.rowOrder || 0,
          isSelected: item.isSelected !== undefined ? item.isSelected : true,
          paramValues: item.paramValues || null,
        });

        // Save price history
        if (item.equipmentId && body.companyId) {
          await db.insert(priceHistory).values({
            equipmentId: item.equipmentId,
            companyId: body.companyId,
            proformaId: result[0].id,
            unitPrice: item.unitPrice || "0",
            pointCount: item.pointCount || null,
            quantity: item.quantity || "1",
            priceDate: body.issueDate,
          });
        }
      }
    }

    return NextResponse.json(result[0]);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
