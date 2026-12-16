import {
  CurrencyCode,
  DashboardKPIs,
  DiscountType,
  Invoice,
  InvoiceLanguage,
  InvoiceLineItem,
  InvoiceStatus,
} from '../types/invoice';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  USD: { symbol: '$', label: 'USD — US Dollar', locale: 'en-US' },
  EUR: { symbol: '€', label: 'EUR — Euro', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'GBP — British Pound', locale: 'en-GB' },
  INR: { symbol: '₹', label: 'INR — Indian Rupee', locale: 'en-IN' },
  CAD: { symbol: 'CA$', label: 'CAD — Canadian Dollar', locale: 'en-CA' },
  AUD: { symbol: 'A$', label: 'AUD — Australian Dollar', locale: 'en-AU' },
};

export const ACCENT_SWATCHES = [
  { name: 'Cobalt Blue', value: '#2563EB' },
  { name: 'Deep Navy', value: '#0F172A' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Indigo', value: '#4F46E5' },
  { name: 'Slate Charcoal', value: '#334155' },
  { name: 'Crimson', value: '#DC2626' },
];

export const INVOICE_LANGUAGE_LABELS: Record<
  InvoiceLanguage,
  {
    invoice: string;
    billFrom: string;
    billTo: string;
    issueDate: string;
    dueDate: string;
    description: string;
    qty: string;
    rate: string;
    amount: string;
    subtotal: string;
    discount: string;
    tax: string;
    total: string;
    paymentMethod: string;
    notes: string;
    terms: string;
  }
> = {
  en: {
    invoice: 'INVOICE',
    billFrom: 'Bill From',
    billTo: 'Bill To',
    issueDate: 'Issue Date',
    dueDate: 'Due Date',
    description: 'Service & Description',
    qty: 'Qty',
    rate: 'Rate',
    amount: 'Amount',
    subtotal: 'Subtotal',
    discount: 'Discount',
    tax: 'Tax',
    total: 'Total Due',
    paymentMethod: 'Payment Details',
    notes: 'Notes',
    terms: 'Terms & Conditions',
  },
  es: {
    invoice: 'FACTURA',
    billFrom: 'De',
    billTo: 'Facturar a',
    issueDate: 'Fecha de emisión',
    dueDate: 'Fecha de vencimiento',
    description: 'Servicio y descripción',
    qty: 'Cant.',
    rate: 'Tarifa',
    amount: 'Importe',
    subtotal: 'Subtotal',
    discount: 'Descuento',
    tax: 'Impuesto',
    total: 'Total a pagar',
    paymentMethod: 'Detalles de pago',
    notes: 'Notas',
    terms: 'Términos y condiciones',
  },
  fr: {
    invoice: 'FACTURE',
    billFrom: 'Émetteur',
    billTo: 'Facturer à',
    issueDate: "Date d'émission",
    dueDate: "Date d'échéance",
    description: 'Service et description',
    qty: 'Qté',
    rate: 'Tarif',
    amount: 'Montant',
    subtotal: 'Sous-total',
    discount: 'Remise',
    tax: 'Taxe',
    total: 'Total à payer',
    paymentMethod: 'Modalités de paiement',
    notes: 'Notes',
    terms: 'Conditions générales',
  },
  de: {
    invoice: 'RECHNUNG',
    billFrom: 'Rechnungssteller',
    billTo: 'Rechnungsempfänger',
    issueDate: 'Rechnungsdatum',
    dueDate: 'Fälligkeitsdatum',
    description: 'Leistung & Beschreibung',
    qty: 'Menge',
    rate: 'Satz',
    amount: 'Betrag',
    subtotal: 'Zwischensumme',
    discount: 'Rabatt',
    tax: 'Steuer',
    total: 'Gesamtbetrag',
    paymentMethod: 'Zahlungsdetails',
    notes: 'Hinweise',
    terms: 'Zahlungsbedingungen',
  },
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const meta = CURRENCY_META[currency] || CURRENCY_META.USD;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return `${meta.symbol}${(Number.isFinite(amount) ? amount : 0).toFixed(2)}`;
  }
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseDateISO: string, days: number): string {
  const base = baseDateISO ? new Date(`${baseDateISO}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return getTodayISO();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeInvoiceTotals(
  items: InvoiceLineItem[],
  discountType: DiscountType,
  discountValue: number,
  taxRate: number
): {
  subtotal: number;
  discountAmount: number;
  taxableBase: number;
  taxAmount: number;
  totalAmount: number;
} {
  const subtotal = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.unitRate) || 0);
    return sum + qty * rate;
  }, 0);

  const safeDiscountVal = Math.max(0, Number(discountValue) || 0);
  const discountAmount =
    discountType === 'percent'
      ? Math.min(subtotal, (subtotal * Math.min(100, safeDiscountVal)) / 100)
      : Math.min(subtotal, safeDiscountVal);

  const taxableSubtotal = items.reduce((sum, item) => {
    if (!item.taxable) return sum;
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.unitRate) || 0);
    return sum + qty * rate;
  }, 0);

  const discountRatio = subtotal > 0 ? (subtotal - discountAmount) / subtotal : 0;
  const taxableBase = Math.max(0, taxableSubtotal * discountRatio);
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const taxAmount = (taxableBase * safeTaxRate) / 100;
  const totalAmount = Math.max(0, subtotal - discountAmount + taxAmount);

  return {
    subtotal: roundMoney(subtotal),
    discountAmount: roundMoney(discountAmount),
    taxableBase: roundMoney(taxableBase),
    taxAmount: roundMoney(taxAmount),
    totalAmount: roundMoney(totalAmount),
  };
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getEffectiveInvoiceStatus(invoice: Invoice): InvoiceStatus {
  if (invoice.status === 'paid' || invoice.status === 'draft' || invoice.status === 'overdue') {
    return invoice.status;
  }
  const today = getTodayISO();
  if (invoice.dueDate && invoice.dueDate < today) {
    return 'overdue';
  }
  return 'pending';
}

export function getPaymentInstructionsForMethod(
  business: {
    bankDetails?: string;
    upiId?: string;
    paypalEmail?: string;
    defaultPaymentInstructions?: string;
  },
  method: string
): string {
  const m = method.toLowerCase();
  if (m.includes('bank') && business.bankDetails?.trim()) {
    return business.bankDetails.trim();
  }
  if (m.includes('upi') && business.upiId?.trim()) {
    return `UPI ID: ${business.upiId.trim()}`;
  }
  if (m.includes('paypal') && business.paypalEmail?.trim()) {
    return `PayPal: ${business.paypalEmail.trim()}`;
  }
  return business.defaultPaymentInstructions?.trim() || '';
}

export function computeDashboardKPIs(invoices: Invoice[]): DashboardKPIs {
  let totalBilledAmount = 0;
  let totalCollectedAmount = 0;
  let amountOverdue = 0;
  let draftCount = 0;
  let sentCount = 0;
  let paidCount = 0;
  let overdueCount = 0;

  for (const inv of invoices) {
    const effectiveStatus = getEffectiveInvoiceStatus(inv);
    if (effectiveStatus === 'draft') {
      draftCount += 1;
      continue;
    }

    totalBilledAmount += inv.totalAmount;

    if (effectiveStatus === 'paid') {
      paidCount += 1;
      totalCollectedAmount += inv.amountPaid > 0 ? inv.amountPaid : inv.totalAmount;
    } else if (effectiveStatus === 'overdue') {
      overdueCount += 1;
      totalCollectedAmount += inv.amountPaid;
      amountOverdue += Math.max(0, inv.totalAmount - inv.amountPaid);
    } else {
      sentCount += 1;
      totalCollectedAmount += inv.amountPaid;
    }
  }

  const collectionRate =
    totalBilledAmount > 0 ? Math.round((totalCollectedAmount / totalBilledAmount) * 100) : 0;

  return {
    totalInvoices: invoices.length,
    totalBilledAmount: roundMoney(totalBilledAmount),
    totalCollectedAmount: roundMoney(totalCollectedAmount),
    amountOverdue: roundMoney(amountOverdue),
    draftCount,
    sentCount,
    paidCount,
    overdueCount,
    collectionRate,
  };
}
