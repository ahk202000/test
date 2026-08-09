import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { proformaInvoices, proformaItems, companies, proformaTypes, equipment } from "@/db/schema";
import { eq } from "drizzle-orm";
import { generateProformaPDF, buildSavePath, ProformaPDFData } from "@/lib/pdf-helper";
import { promises as fs } from "fs";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    // Fetch proforma
    const rows = await db
      .select({
        id: proformaInvoices.id,
        proformaNumber: proformaInvoices.proformaNumber,
        proformaTypeId: proformaInvoices.proformaTypeId,
        typeName: proformaTypes.name,
        companyId: proformaInvoices.companyId,
        companyName: companies.name,
        companyPhone: companies.phone,
        companyAddress: companies.address,
        issueDate: proformaInvoices.issueDate,
        showTotal: proformaInvoices.showTotal,
        subtotal: proformaInvoices.subtotal,
        discountPercent: proformaInvoices.discountPercent,
        discountAmount: proformaInvoices.discountAmount,
        taxPercent: proformaInvoices.taxPercent,
        taxAmount: proformaInvoices.taxAmount,
        insurancePercent: proformaInvoices.insurancePercent,
        insuranceAmount: proformaInvoices.insuranceAmount,
        travelCost: proformaInvoices.travelCost,
        transportCost: proformaInvoices.transportCost,
        totalAmount: proformaInvoices.totalAmount,
        textBefore: proformaInvoices.textBefore,
        textAfter: proformaInvoices.textAfter,
        textLastPage: proformaInvoices.textLastPage,
        signatureText: proformaInvoices.signatureText,
      })
      .from(proformaInvoices)
      .leftJoin(companies, eq(proformaInvoices.companyId, companies.id))
      .leftJoin(proformaTypes, eq(proformaInvoices.proformaTypeId, proformaTypes.id))
      .where(eq(proformaInvoices.id, parseInt(id)));

    if (rows.length === 0) {
      return NextResponse.json({ error: "پیش فاکتور یافت نشد" }, { status: 404 });
    }

    const proforma = rows[0];

    // Fetch items
    const items = await db
      .select({
        id: proformaItems.id,
        description: proformaItems.description,
        equipmentName: equipment.name,
        paramValues: proformaItems.paramValues,
        pointCount: proformaItems.pointCount,
        quantity: proformaItems.quantity,
        unitPrice: proformaItems.unitPrice,
        totalPrice: proformaItems.totalPrice,
      })
      .from(proformaItems)
      .leftJoin(equipment, eq(proformaItems.equipmentId, equipment.id))
      .where(eq(proformaItems.proformaId, parseInt(id)));

    // Prepare data
    const pdfData: ProformaPDFData = {
      proformaNumber: proforma.proformaNumber,
      issueDate: proforma.issueDate,
      companyName: proforma.companyName || "",
      companyPhone: proforma.companyPhone ?? undefined,
      companyAddress: proforma.companyAddress ?? undefined,
      typeName: proforma.typeName || "",
      textBefore: proforma.textBefore ?? undefined,
      textAfter: proforma.textAfter ?? undefined,
      textLastPage: proforma.textLastPage ?? undefined,
      signatureText: proforma.signatureText ?? undefined,
      showTotal: proforma.showTotal,
      items: items.map((it) => {
        const pv = it.paramValues as unknown as { paramName?: string; paramUnit?: string } | null;
        return {
          description: it.description || "",
          equipmentName: it.equipmentName ?? undefined,
          paramName: pv?.paramName,
          pointCount: it.pointCount ?? undefined,
          quantity: it.quantity ?? "0",
          unitPrice: it.unitPrice ?? "0",
          totalPrice: it.totalPrice ?? "0",
        };
      }),
      subtotal: proforma.subtotal ?? "0",
      discountPercent: proforma.discountPercent ?? "0",
      discountAmount: proforma.discountAmount ?? "0",
      taxPercent: proforma.taxPercent ?? "0",
      taxAmount: proforma.taxAmount ?? "0",
      insurancePercent: proforma.insurancePercent ?? "0",
      insuranceAmount: proforma.insuranceAmount ?? "0",
      travelCost: proforma.travelCost ?? "0",
      transportCost: proforma.transportCost ?? "0",
      totalAmount: proforma.totalAmount ?? "0",
    };

    // Build save path: year/month/day/proformaNumber.pdf
    const savePath = await buildSavePath(proforma.proformaNumber);

    // Generate PDF and save
    await generateProformaPDF(pdfData, savePath);

    // Verify file exists
    const stat = await fs.stat(savePath);
    const relativePath = savePath.replace(process.cwd() + "/public", "");

    return NextResponse.json({
      success: true,
      path: savePath,
      relativePath: relativePath,
      size: stat.size,
      downloadUrl: `/api/proforma/${id}/pdf`,
    });
  } catch (error) {
    console.error("PDF generation error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: `خطا در ساخت PDF: ${msg}` }, { status: 500 });
  }
}
