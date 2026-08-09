import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET() {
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
    const letterNumber = fmt
      .replace("{YEAR}", yearSetting.toString())
      .replace("{SEQ}", seq.toString().padStart(4, "0"))
      .replace("{NUM}", seq.toString());

    return NextResponse.json({ letterNumber, sequence: seq });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
