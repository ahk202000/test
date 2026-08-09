import { NextResponse } from "next/server";
import { db, pool } from "@/db";
import { proformaInvoices, letters, companies, users, proformaTypes } from "@/db/schema";
import { sql, desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    // Proforma stats by status
    const statusStats = await db
      .select({
        status: proformaInvoices.status,
        count: sql<number>`count(*)::int`,
        totalAmount: sql<string>`COALESCE(SUM(CAST(${proformaInvoices.totalAmount} AS NUMERIC)), 0)`,
      })
      .from(proformaInvoices)
      .groupBy(proformaInvoices.status);

    const requestTypeStats = await db
      .select({
        requestType: letters.requestType,
        count: sql<number>`count(*)::int`,
      })
      .from(letters)
      .groupBy(letters.requestType);

    const topCompanies = await db
      .select({
        companyId: proformaInvoices.companyId,
        companyName: companies.name,
        count: sql<number>`count(*)::int`,
        totalAmount: sql<string>`COALESCE(SUM(CAST(${proformaInvoices.totalAmount} AS NUMERIC)), 0)`,
      })
      .from(proformaInvoices)
      .leftJoin(companies, eq(proformaInvoices.companyId, companies.id))
      .groupBy(proformaInvoices.companyId, companies.name)
      .orderBy(desc(sql`count(*)`))
      .limit(5);

    // آمار فروش بر حسب نوع پیش فاکتور — فقط تایید شده
    const salesByType = await db
      .select({
        typeId: proformaTypes.id,
        typeName: proformaTypes.name,
        typeCode: proformaTypes.code,
        count: sql<number>`count(${proformaInvoices.id})::int`,
        totalAmount: sql<string>`COALESCE(SUM(CAST(${proformaInvoices.totalAmount} AS NUMERIC)), 0)`,
      })
      .from(proformaInvoices)
      .leftJoin(proformaTypes, eq(proformaInvoices.proformaTypeId, proformaTypes.id))
      .where(eq(proformaInvoices.status, "approved"))
      .groupBy(proformaTypes.id, proformaTypes.name, proformaTypes.code)
      .orderBy(desc(sql`COALESCE(SUM(CAST(${proformaInvoices.totalAmount} AS NUMERIC)), 0)`));

    // Monthly trend via raw pool query
    let monthlyTrend: Array<{ month: string; count: number; amount: string }> = [];
    try {
      const result = await pool.query(`
        SELECT 
          TO_CHAR(created_at, 'YYYY-MM') as month,
          COUNT(*)::int as count,
          COALESCE(SUM(CAST(total_amount AS NUMERIC)), 0)::text as amount
        FROM proforma_invoices 
        GROUP BY TO_CHAR(created_at, 'YYYY-MM')
        ORDER BY month DESC
        LIMIT 6
      `);
      monthlyTrend = result.rows.reverse(); // chronological order
    } catch {}

    const recentProformas = await db
      .select({
        id: proformaInvoices.id,
        proformaNumber: proformaInvoices.proformaNumber,
        companyName: companies.name,
        typeName: proformaTypes.name,
        status: proformaInvoices.status,
        totalAmount: proformaInvoices.totalAmount,
        issueDate: proformaInvoices.issueDate,
      })
      .from(proformaInvoices)
      .leftJoin(companies, eq(proformaInvoices.companyId, companies.id))
      .leftJoin(proformaTypes, eq(proformaInvoices.proformaTypeId, proformaTypes.id))
      .orderBy(desc(proformaInvoices.createdAt))
      .limit(5);

    const totalProformas = await db.select({ count: sql<number>`count(*)::int` }).from(proformaInvoices);
    const totalLetters = await db.select({ count: sql<number>`count(*)::int` }).from(letters);
    const totalCompanies = await db.select({ count: sql<number>`count(*)::int` }).from(companies);
    const totalUsers = await db.select({ count: sql<number>`count(*)::int` }).from(users);

    const pendingApprovals = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(proformaInvoices)
      .where(eq(proformaInvoices.status, "pending"));
    
    // فروش قطعی - نامه‌هایی که تأیید نهایی (isFinalConfirmed=true) دارند
    const confirmedSales = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(letters)
      .where(eq(letters.isFinalConfirmed, true));
    
    // مبلغ فروش قطعی - پیش‌فاکتورهای مرتبط با نامه‌های تأیید نهایی شده
    let confirmedSalesAmount = "0";
    try {
      const result = await pool.query(`
        SELECT COALESCE(SUM(CAST(pi.total_amount AS NUMERIC)), 0)::text as amount
        FROM proforma_invoices pi
        JOIN letters l ON pi.letter_id = l.id
        WHERE l.is_final_confirmed = true
      `);
      confirmedSalesAmount = result.rows[0]?.amount || "0";
    } catch {}

    return NextResponse.json({
      statusStats,
      requestTypeStats,
      topCompanies,
      salesByType,
      monthlyTrend,
      recentProformas,
      totals: {
        proformas: totalProformas[0]?.count || 0,
        letters: totalLetters[0]?.count || 0,
        companies: totalCompanies[0]?.count || 0,
        users: totalUsers[0]?.count || 0,
        pending: pendingApprovals[0]?.count || 0,
        // فروش قطعی
        confirmedSales: confirmedSales[0]?.count || 0,
        confirmedSalesAmount,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("Stats error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
