import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { promises as fs } from 'fs';
import path from 'path';

// Load Vazirmatn font as base64
let vazirRegularBase64: string | null = null;
let vazirBoldBase64: string | null = null;

async function loadFonts() {
  if (vazirRegularBase64 && vazirBoldBase64) return;

  const regPath = path.join(process.cwd(), 'src', 'lib', 'fonts', 'Vazirmatn-Regular.ttf');
  const boldPath = path.join(process.cwd(), 'src', 'lib', 'fonts', 'Vazirmatn-Bold.ttf');

  try {
    const [regBuf, boldBuf] = await Promise.all([
      fs.readFile(regPath),
      fs.readFile(boldPath),
    ]);
    vazirRegularBase64 = regBuf.toString('base64');
    vazirBoldBase64 = boldBuf.toString('base64');
  } catch (err) {
    console.error('Failed to load fonts:', err);
    throw new Error('فونت فارسی یافت نشد');
  }
}

function setPersianFont(doc: jsPDF, bold: boolean = false) {
  doc.setFont('Vazirmatn', bold ? 'bold' : 'normal');
}

export interface ProformaPDFData {
  proformaNumber: string;
  issueDate: string;
  companyName: string;
  companyPhone?: string;
  companyAddress?: string;
  typeName: string;
  textBefore?: string;
  textAfter?: string;
  textLastPage?: string;
  signatureText?: string;
  showTotal: boolean;
  items: Array<{
    description: string;
    equipmentName?: string;
    paramName?: string;
    pointCount?: number | null;
    quantity: string | number;
    unitPrice: string | number;
    totalPrice: string | number;
  }>;
  subtotal: string;
  discountPercent?: string;
  discountAmount?: string;
  taxPercent?: string;
  taxAmount?: string;
  insurancePercent?: string;
  insuranceAmount?: string;
  travelCost?: string;
  transportCost?: string;
  totalAmount: string;
}

export async function generateProformaPDF(data: ProformaPDFData, savePath?: string): Promise<string> {
  await loadFonts();

  // Create doc with RTL support
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Add fonts
  if (vazirRegularBase64) {
    doc.addFileToVFS('Vazirmatn-Regular.ttf', vazirRegularBase64);
    doc.addFont('Vazirmatn-Regular.ttf', 'Vazirmatn', 'normal');
  }
  if (vazirBoldBase64) {
    doc.addFileToVFS('Vazirmatn-Bold.ttf', vazirBoldBase64);
    doc.addFont('Vazirmatn-Bold.ttf', 'Vazirmatn', 'bold');
  }

  // ── Header ──
  setPersianFont(doc, true);
  doc.setFontSize(18);
  doc.text('پیش فاکتور', 105, 20, { align: 'center' });

  setPersianFont(doc, false);
  doc.setFontSize(10);
  doc.text(`شماره: ${data.proformaNumber}`, 190, 32, { align: 'right' });
  doc.text(`تاریخ: ${data.issueDate}`, 190, 39, { align: 'right' });
  doc.text(`نوع: ${data.typeName}`, 190, 46, { align: 'right' });

  // ── Company Info ──
  setPersianFont(doc, true);
  doc.setFontSize(11);
  doc.text('مشتری:', 190, 60, { align: 'right' });
  setPersianFont(doc, false);
  doc.setFontSize(10);
  doc.text(data.companyName || '-', 170, 60, { align: 'right' });
  if (data.companyPhone) {
    doc.text(`تلفن: ${data.companyPhone}`, 170, 67, { align: 'right' });
  }
  if (data.companyAddress) {
    doc.text(`آدرس: ${data.companyAddress}`, 170, 74, { align: 'right' });
  }

  // ── Text before items ──
  let yPos = 88;
  if (data.textBefore) {
    setPersianFont(doc, false);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(data.textBefore, 180);
    doc.text(lines, 190, yPos, { align: 'right' });
    yPos += lines.length * 5 + 5;
  }

  // ── Items Table ──
  const tableData = data.items.map((item, idx) => {
    const desc = item.paramName
      ? `${item.description || item.equipmentName || ''} - ${item.paramName}`
      : (item.description || item.equipmentName || '');
    const point = item.pointCount ? ` (${item.pointCount} نقطه)` : '';
    return [
      (idx + 1).toString(),
      desc + point,
      item.quantity.toString(),
      formatNumber(item.unitPrice),
      formatNumber(item.totalPrice),
    ];
  });

  autoTable(doc, {
    startY: yPos,
    head: [['ردیف', 'شرح / تجهیز', 'تعداد', 'قیمت واحد (ریال)', 'قیمت کل (ریال)']],
    body: tableData,
    theme: 'grid',
    styles: {
      font: 'Vazirmatn',
      fontSize: 9,
      halign: 'center',
      cellPadding: 3,
    },
    headStyles: {
      font: 'Vazirmatn',
      fontStyle: 'bold',
      fillColor: [99, 102, 241],
      textColor: [255, 255, 255],
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 80, halign: 'right' },
      2: { cellWidth: 18, halign: 'center' },
      3: { cellWidth: 40, halign: 'left' },
      4: { cellWidth: 40, halign: 'left' },
    },
    margin: { right: 15, left: 15 },
  });

  // ── Totals ──
  // @ts-ignore - autoTable adds finalY
  let finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable?.finalY || yPos + 20;
  finalY += 10;

  const totalsX = 190;
  const totalsValueX = 20;
  const lineHeight = 7;

  setPersianFont(doc, false);
  doc.setFontSize(10);

  if (data.showTotal) {
    doc.text('جمع اقلام:', totalsX, finalY, { align: 'right' });
    doc.text(formatNumber(data.subtotal) + ' ریال', totalsValueX, finalY, { align: 'left' });
    finalY += lineHeight;
  }

  if (data.discountAmount && parseFloat(data.discountAmount) > 0) {
    doc.text(`تخفیف (${data.discountPercent || 0}%):`, totalsX, finalY, { align: 'right' });
    doc.text('-' + formatNumber(data.discountAmount) + ' ریال', totalsValueX, finalY, { align: 'left' });
    finalY += lineHeight;
  }

  if (data.insuranceAmount && parseFloat(data.insuranceAmount) > 0) {
    doc.text(`بیمه (${data.insurancePercent || 0}%):`, totalsX, finalY, { align: 'right' });
    doc.text('-' + formatNumber(data.insuranceAmount) + ' ریال', totalsValueX, finalY, { align: 'right' });
    doc.text('-' + formatNumber(data.insuranceAmount) + ' ریال', totalsValueX, finalY, { align: 'left' });
    finalY += lineHeight;
  }

  if (data.travelCost && parseFloat(data.travelCost) > 0) {
    doc.text('ایاب و ذهاب:', totalsX, finalY, { align: 'right' });
    doc.text(formatNumber(data.travelCost) + ' ریال', totalsValueX, finalY, { align: 'left' });
    finalY += lineHeight;
  }

  if (data.transportCost && parseFloat(data.transportCost) > 0) {
    doc.text('هزینه سفر:', totalsX, finalY, { align: 'right' });
    doc.text(formatNumber(data.transportCost) + ' ریال', totalsValueX, finalY, { align: 'left' });
    finalY += lineHeight;
  }

  if (data.taxAmount && parseFloat(data.taxAmount) > 0) {
    doc.text(`ارزش افزوده (${data.taxPercent || 0}%):`, totalsX, finalY, { align: 'right' });
    doc.text(formatNumber(data.taxAmount) + ' ریال', totalsValueX, finalY, { align: 'left' });
    finalY += lineHeight;
  }

  if (data.showTotal) {
    finalY += 3;
    setPersianFont(doc, true);
    doc.setFontSize(12);
    doc.text('جمع کل:', totalsX, finalY, { align: 'right' });
    doc.text(formatNumber(data.totalAmount) + ' ریال', totalsValueX, finalY, { align: 'left' });
    finalY += lineHeight;
  } else {
    setPersianFont(doc, false);
    doc.setFontSize(9);
    doc.text('این پیش فاکتور بدون جمع کل است', 105, finalY, { align: 'center' });
    finalY += lineHeight;
  }

  // ── Text after items ──
  if (data.textAfter) {
    finalY += 5;
    setPersianFont(doc, false);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(data.textAfter, 180);
    doc.text(lines, 190, finalY, { align: 'right' });
    finalY += lines.length * 5;
  }

  // ── Signature ──
  if (data.signatureText) {
    finalY = Math.max(finalY + 20, 250);
    setPersianFont(doc, false);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(data.signatureText, 80);
    doc.text(lines, 60, finalY, { align: 'right' });
  }

  // ── Last page text on a new page ──
  if (data.textLastPage) {
    doc.addPage();
    setPersianFont(doc, true);
    doc.setFontSize(12);
    doc.text('شرایط و ضوابط', 105, 20, { align: 'center' });
    setPersianFont(doc, false);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(data.textLastPage, 180);
    doc.text(lines, 190, 35, { align: 'right' });
  }

  // ── Save file ──
  if (savePath) {
    await fs.mkdir(path.dirname(savePath), { recursive: true });
    const buffer = doc.output('arraybuffer');
    await fs.writeFile(savePath, Buffer.from(buffer));
  }

  return doc.output('datauristring');
}

function formatNumber(num: string | number): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n) || n === 0) return '۰';
  return Math.floor(n).toLocaleString('fa-IR');
}

export async function buildSavePath(proformaNumber: string): Promise<string> {
  const jalaali = require('jalaali-js');
  const now = new Date();
  const j = jalaali.toJalaali(now.getFullYear(), now.getMonth() + 1, now.getDate());

  // مسیر: uploads/proformas/سال/ماه/روز/شماره_پیش_فاکتور.pdf
  const safeName = proformaNumber.replace(/[\/\\:*?"<>|]/g, '-');
  const dir = path.join(process.cwd(), 'public', 'uploads', 'proformas',
    j.jy.toString(),
    j.jm.toString().padStart(2, '0'),
    j.jd.toString().padStart(2, '0')
  );
  return path.join(dir, `${safeName}.pdf`);
}
