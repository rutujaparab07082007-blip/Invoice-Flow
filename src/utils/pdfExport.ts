import { jsPDF } from 'jspdf';
import { Invoice, InvoicePartySnapshot } from '../types/invoice';
import {
  computeInvoiceTotals,
  formatCurrency,
  formatDateShort,
  INVOICE_LANGUAGE_LABELS,
} from './formatters';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return [37, 99, 235]; // Fallback Cobalt Blue
}

/**
 * Standard PDF Type1 Helvetica cannot render Unicode '₹' or some non-Latin symbols.
 * Replace unsupported currency glyphs cleanly so numbers always read accurately.
 */
function pdfSafeText(value: string): string {
  return (value || '').replace(/₹/g, 'INR ');
}

function formatPartyLines(p: InvoicePartySnapshot): string[] {
  const cityLine = [p.city, p.state, p.postalCode].filter(Boolean).join(', ');
  return [
    p.addressLine,
    cityLine,
    p.country,
    p.email,
    p.phone,
    p.taxId ? `Tax ID: ${p.taxId}` : '',
  ].filter(Boolean);
}

async function normalizeLogoToPng(
  dataUrl: string
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (!dataUrl) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 200;
        const h = img.naturalHeight || 80;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: w,
          height: h,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function downloadInvoicePdf(invoice: Invoice): Promise<string> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const labels = INVOICE_LANGUAGE_LABELS[invoice.language] || INVOICE_LANGUAGE_LABELS.en;
  const accentRgb = hexToRgb(invoice.accentColor || '#2563EB');
  const isExecutiveBand = invoice.templateId === 'executive-band';
  const isModernSplit = invoice.templateId === 'modern-split';
  const isMinimalClean = invoice.templateId === 'minimal-clean';

  const totals = computeInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const logo = invoice.logoUrl ? await normalizeLogoToPng(invoice.logoUrl) : null;

  let y = margin;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // 1. Header
  if (isExecutiveBand) {
    doc.setFillColor(...accentRgb);
    doc.rect(0, 0, pageWidth, 34, 'F');

    let textStartX = margin;
    if (logo) {
      const maxH = 14;
      const ratio = logo.width / Math.max(1, logo.height);
      const drawW = Math.min(36, maxH * ratio);
      const drawH = drawW / ratio;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin, 9, drawW + 4, drawH + 4, 1.5, 1.5, 'F');
      doc.addImage(logo.dataUrl, 'PNG', margin + 2, 11, drawW, drawH);
      textStartX = margin + drawW + 9;
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(pdfSafeText(invoice.billFrom.name || 'Your Business'), textStartX, 17);

    if (invoice.billFrom.email) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(pdfSafeText(invoice.billFrom.email), textStartX, 23);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(pdfSafeText(labels.invoice), pageWidth - margin, 17, { align: 'right' });

    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.text(pdfSafeText(`#${invoice.invoiceNumber}`), pageWidth - margin, 24, {
      align: 'right',
    });

    y = 43;

    // Dates bar under banner
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(pdfSafeText(labels.issueDate), margin, y);
    doc.text(pdfSafeText(labels.dueDate), margin + 52, y);
    doc.text(pdfSafeText(labels.paymentMethod), margin + 104, y);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(pdfSafeText(formatDateShort(invoice.issueDate)), margin, y + 5);
    doc.text(pdfSafeText(formatDateShort(invoice.dueDate)), margin + 52, y + 5);
    doc.text(pdfSafeText(invoice.paymentMethod || 'Bank Transfer'), margin + 104, y + 5);

    y += 11;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;
  } else {
    let leftBottomY = y;
    if (logo) {
      const maxH = 14;
      const ratio = logo.width / Math.max(1, logo.height);
      const drawW = Math.min(44, maxH * ratio);
      const drawH = drawW / ratio;
      doc.addImage(logo.dataUrl, 'PNG', margin, y, drawW, drawH);
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(pdfSafeText(invoice.billFrom.name || ''), margin, y + drawH + 5);
      leftBottomY = y + drawH + 8;
    } else {
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.text(pdfSafeText(invoice.billFrom.name || 'Your Business'), margin, y + 6);
      leftBottomY = y + 11;
    }

    if (invoice.billFrom.taxId) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text(pdfSafeText(`Tax ID: ${invoice.billFrom.taxId}`), margin, leftBottomY + 2);
      leftBottomY += 6;
    }

    // Right Header Title + Dates
    if (isMinimalClean) {
      doc.setTextColor(15, 23, 42);
    } else {
      doc.setTextColor(...accentRgb);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(pdfSafeText(labels.invoice), pageWidth - margin, y + 6, { align: 'right' });

    doc.setTextColor(30, 41, 59);
    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.text(pdfSafeText(`#${invoice.invoiceNumber}`), pageWidth - margin, y + 12, {
      align: 'right',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      pdfSafeText(`${labels.issueDate}: ${formatDateShort(invoice.issueDate)}`),
      pageWidth - margin,
      y + 18,
      { align: 'right' }
    );
    doc.text(
      pdfSafeText(`${labels.dueDate}: ${formatDateShort(invoice.dueDate)}`),
      pageWidth - margin,
      y + 23,
      { align: 'right' }
    );

    const headerEndY = Math.max(leftBottomY, y + 26) + 3;
    if (isMinimalClean) {
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
    } else {
      doc.setDrawColor(...accentRgb);
      doc.setLineWidth(0.8);
    }
    doc.line(margin, headerEndY, pageWidth - margin, headerEndY);
    y = headerEndY + 8;
  }

  // 2. Bill From & Bill To
  const colHalf = (contentWidth - 10) / 2;
  const fromLines = formatPartyLines(invoice.billFrom);
  const toLines = formatPartyLines(invoice.billTo);

  const billFromWrapped = fromLines.flatMap((line) =>
    doc.splitTextToSize(pdfSafeText(line), colHalf - 6)
  );
  const billToWrapped = [
    ...(invoice.billTo.contactName ? [`Attn: ${invoice.billTo.contactName}`] : []),
    ...toLines,
  ].flatMap((line) => doc.splitTextToSize(pdfSafeText(line), colHalf - 6));

  const partyHeight = Math.max(billFromWrapped.length, billToWrapped.length) * 4.2 + 18;
  ensureSpace(partyHeight);

  if (isModernSplit) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, y - 3, contentWidth, partyHeight, 2, 2, 'FD');
  }

  const boxPad = isModernSplit ? 4 : 0;
  const rightColX = margin + colHalf + 10;

  // Bill From block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(pdfSafeText(labels.billFrom.toUpperCase()), margin + boxPad, y + 2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(pdfSafeText(invoice.billFrom.name || 'Your Business'), margin + boxPad, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  billFromWrapped.forEach((line, idx) => {
    doc.text(line, margin + boxPad, y + 13 + idx * 4.2);
  });

  // Bill To block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(pdfSafeText(labels.billTo.toUpperCase()), rightColX, y + 2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(pdfSafeText(invoice.billTo.name || 'Client Name'), rightColX, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  billToWrapped.forEach((line, idx) => {
    doc.text(line, rightColX, y + 13 + idx * 4.2);
  });

  y += partyHeight + 4;

  // 3. Line Items Table
  const colDescX = margin + 3;
  const colQtyX = margin + contentWidth - 76;
  const colRateX = margin + contentWidth - 40;
  const colAmtX = margin + contentWidth - 3;

  const drawTableHeader = () => {
    if (isMinimalClean) {
      doc.setFillColor(248, 250, 252);
      doc.setTextColor(51, 65, 85);
    } else {
      doc.setFillColor(...accentRgb);
      doc.setTextColor(255, 255, 255);
    }
    doc.rect(margin, y, contentWidth, 9, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(pdfSafeText(labels.description), colDescX, y + 6);
    doc.text(pdfSafeText(labels.qty), colQtyX, y + 6, { align: 'right' });
    doc.text(pdfSafeText(labels.rate), colRateX, y + 6, { align: 'right' });
    doc.text(pdfSafeText(labels.amount), colAmtX, y + 6, { align: 'right' });

    y += 9;
  };

  ensureSpace(24);
  drawTableHeader();

  if (invoice.items.length === 0) {
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 12, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    doc.text('No services listed', pageWidth / 2, y + 7.5, { align: 'center' });
    y += 12;
  } else {
    for (const item of invoice.items) {
      const descWidth = contentWidth - 92;
      const titleLines = doc.splitTextToSize(
        pdfSafeText(item.name || 'Untitled Service'),
        descWidth
      );
      const subLines = item.description
        ? doc.splitTextToSize(pdfSafeText(item.description), descWidth)
        : [];
      const rowHeight = Math.max(
        11,
        4 + titleLines.length * 4.5 + subLines.length * 3.8 + 3
      );

      if (y + rowHeight > pageHeight - margin - 10) {
        doc.addPage();
        y = margin;
        drawTableHeader();
      }

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
      doc.line(margin, y, margin, y + rowHeight);
      doc.line(pageWidth - margin, y, pageWidth - margin, y + rowHeight);

      let textY = y + 5.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      titleLines.forEach((line: string) => {
        doc.text(line, colDescX, textY);
        textY += 4.5;
      });

      if (subLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        subLines.forEach((line: string) => {
          doc.text(line, colDescX, textY);
          textY += 3.8;
        });
      }

      const lineTotal = (Number(item.quantity) || 0) * (Number(item.unitRate) || 0);
      doc.setFont('courier', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      doc.text(String(item.quantity), colQtyX, y + 5.5, { align: 'right' });
      doc.text(
        pdfSafeText(formatCurrency(item.unitRate, invoice.currency)),
        colRateX,
        y + 5.5,
        { align: 'right' }
      );

      doc.setFont('courier', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(
        pdfSafeText(formatCurrency(lineTotal, invoice.currency)),
        colAmtX,
        y + 5.5,
        { align: 'right' }
      );

      y += rowHeight;
    }
  }

  y += 8;

  // 4. Totals & Payment Info
  const totalsBoxW = 74;
  const totalsBoxX = pageWidth - margin - totalsBoxW;
  const notesMaxW = contentWidth - totalsBoxW - 10;

  const paymentLines = [
    invoice.paymentMethod ? invoice.paymentMethod : '',
    ...(invoice.paymentInstructions
      ? doc.splitTextToSize(pdfSafeText(invoice.paymentInstructions), notesMaxW)
      : []),
  ].filter(Boolean);

  const noteLines = invoice.notes
    ? doc.splitTextToSize(pdfSafeText(invoice.notes), notesMaxW)
    : [];
  const termLines = invoice.terms
    ? doc.splitTextToSize(pdfSafeText(invoice.terms), notesMaxW)
    : [];

  const leftFooterHeight =
    (paymentLines.length ? 8 + paymentLines.length * 4.2 : 0) +
    (noteLines.length ? 8 + noteLines.length * 4.2 : 0) +
    (termLines.length ? 8 + termLines.length * 4.2 : 0);

  const totalsBoxHeight = totals.discountAmount > 0 ? 36 : 30;
  ensureSpace(Math.max(leftFooterHeight, totalsBoxHeight) + 6);

  // Left Payment & Notes
  let leftY = y;
  if (paymentLines.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafeText(labels.paymentMethod), margin, leftY + 3);
    leftY += 7;
    paymentLines.forEach((line, idx) => {
      doc.setFont('helvetica', idx === 0 && invoice.paymentMethod ? 'bold' : 'normal');
      doc.setFontSize(idx === 0 && invoice.paymentMethod ? 9.5 : 8.5);
      doc.setTextColor(idx === 0 && invoice.paymentMethod ? 15 : 71, idx === 0 ? 23 : 85, idx === 0 ? 42 : 105);
      doc.text(pdfSafeText(line), margin, leftY);
      leftY += 4.3;
    });
    leftY += 3;
  }

  if (noteLines.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafeText(labels.notes), margin, leftY + 3);
    leftY += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    noteLines.forEach((line: string) => {
      doc.text(line, margin, leftY);
      leftY += 4.2;
    });
    leftY += 3;
  }

  if (termLines.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafeText(labels.terms), margin, leftY + 3);
    leftY += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    termLines.forEach((line: string) => {
      doc.text(line, margin, leftY);
      leftY += 4.2;
    });
  }

  // Right Totals Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(totalsBoxX, y, totalsBoxW, totalsBoxHeight, 2, 2, 'FD');

  let ty = y + 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(pdfSafeText(labels.subtotal), totalsBoxX + 4, ty);
  doc.setFont('courier', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(
    pdfSafeText(formatCurrency(totals.subtotal, invoice.currency)),
    totalsBoxX + totalsBoxW - 4,
    ty,
    { align: 'right' }
  );
  ty += 6.5;

  if (totals.discountAmount > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const discLabel =
      invoice.discountType === 'percent'
        ? `${labels.discount} (${invoice.discountValue}%)`
        : labels.discount;
    doc.text(pdfSafeText(discLabel), totalsBoxX + 4, ty);
    doc.setFont('courier', 'normal');
    doc.setTextColor(5, 150, 105);
    doc.text(
      pdfSafeText(`-${formatCurrency(totals.discountAmount, invoice.currency)}`),
      totalsBoxX + totalsBoxW - 4,
      ty,
      { align: 'right' }
    );
    ty += 6.5;
  }

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(pdfSafeText(`${labels.tax} (${invoice.taxRate}%)`), totalsBoxX + 4, ty);
  doc.setFont('courier', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(
    pdfSafeText(formatCurrency(totals.taxAmount, invoice.currency)),
    totalsBoxX + totalsBoxW - 4,
    ty,
    { align: 'right' }
  );
  ty += 4;

  doc.setDrawColor(226, 232, 240);
  doc.line(totalsBoxX + 4, ty, totalsBoxX + totalsBoxW - 4, ty);
  ty += 6.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(pdfSafeText(labels.total), totalsBoxX + 4, ty);

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...accentRgb);
  doc.text(
    pdfSafeText(formatCurrency(totals.totalAmount, invoice.currency)),
    totalsBoxX + totalsBoxW - 4,
    ty,
    { align: 'right' }
  );

  const safeNum = (invoice.invoiceNumber || 'draft').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Invoice-${safeNum}.pdf`;
  doc.save(filename);
  return filename;
}
