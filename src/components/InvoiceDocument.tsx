import React from 'react';
import { Invoice } from '../types/invoice';
import {
  computeInvoiceTotals,
  formatCurrency,
  formatDateShort,
  INVOICE_LANGUAGE_LABELS,
} from '../utils/formatters';

interface InvoiceDocumentProps {
  invoice: Invoice;
}

export const InvoiceDocument: React.FC<InvoiceDocumentProps> = ({ invoice }) => {
  const labels = INVOICE_LANGUAGE_LABELS[invoice.language] || INVOICE_LANGUAGE_LABELS.en;
  const accent = invoice.accentColor || '#2563EB';
  const totals = computeInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxRate
  );

  const isExecutiveBand = invoice.templateId === 'executive-band';
  const isModernSplit = invoice.templateId === 'modern-split';
  const isMinimalClean = invoice.templateId === 'minimal-clean';

  const formatAddressLines = (p: Invoice['billFrom']) => {
    const cityLine = [p.city, p.state, p.postalCode].filter(Boolean).join(', ');
    return [p.addressLine, cityLine, p.country, p.email, p.phone, p.taxId ? `Tax ID: ${p.taxId}` : '']
      .filter(Boolean);
  };

  return (
    <div className="bg-white text-slate-900 w-full max-w-[800px] mx-auto border border-slate-200 rounded-xl overflow-hidden print:border-0 print:rounded-none">
      {/* Executive Band Header Variant */}
      {isExecutiveBand && (
        <div
          style={{ backgroundColor: accent }}
          className="px-8 py-7 text-white flex items-start justify-between gap-6"
        >
          <div className="flex items-center gap-4">
            {invoice.logoUrl && (
              <img
                src={invoice.logoUrl}
                alt={invoice.billFrom.name}
                className="h-12 w-auto max-w-[140px] object-contain bg-white rounded-md p-1.5"
              />
            )}
            <div>
              <h2 className="text-xl font-bold tracking-tight">{invoice.billFrom.name || 'Your Business'}</h2>
              {invoice.billFrom.email && (
                <p className="text-xs text-white/80 mt-0.5">{invoice.billFrom.email}</p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold tracking-tight">{labels.invoice}</p>
            <p className="font-mono text-sm text-white/90 mt-1">{invoice.invoiceNumber}</p>
          </div>
        </div>
      )}

      <div className="p-8 sm:p-10 space-y-8">
        {/* Standard / Classic / Modern / Minimal Header */}
        {!isExecutiveBand && (
          <div
            className={`flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 ${
              isMinimalClean ? 'border-b border-slate-200' : 'border-b-2'
            }`}
            style={!isMinimalClean ? { borderColor: accent } : undefined}
          >
            <div>
              {invoice.logoUrl ? (
                <img
                  src={invoice.logoUrl}
                  alt={invoice.billFrom.name}
                  className="h-12 w-auto max-w-[160px] object-contain mb-3"
                />
              ) : (
                <p className="text-xl font-bold text-slate-900">
                  {invoice.billFrom.name || 'Your Business'}
                </p>
              )}
              {invoice.logoUrl && (
                <p className="text-sm font-semibold text-slate-900">{invoice.billFrom.name}</p>
              )}
              {invoice.billFrom.taxId && (
                <p className="text-xs text-slate-500 mt-0.5">Tax ID: {invoice.billFrom.taxId}</p>
              )}
            </div>

            <div className="sm:text-right">
              <p
                className="text-2xl font-extrabold tracking-tight"
                style={{ color: isMinimalClean ? '#0F172A' : accent }}
              >
                {labels.invoice}
              </p>
              <p className="font-mono text-sm font-semibold text-slate-800 mt-1">
                #{invoice.invoiceNumber}
              </p>
              <div className="mt-3 space-y-1 text-xs text-slate-600 tabular-nums">
                <p>
                  <span className="text-slate-400">{labels.issueDate}: </span>
                  <span className="font-medium text-slate-800">
                    {formatDateShort(invoice.issueDate)}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">{labels.dueDate}: </span>
                  <span className="font-medium text-slate-800">
                    {formatDateShort(invoice.dueDate)}
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Executive Band Dates Row */}
        {isExecutiveBand && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-200 text-xs">
            <div>
              <p className="text-slate-400">{labels.issueDate}</p>
              <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {formatDateShort(invoice.issueDate)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">{labels.dueDate}</p>
              <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {formatDateShort(invoice.dueDate)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">{labels.paymentMethod}</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                {invoice.paymentMethod || 'Bank Transfer'}
              </p>
            </div>
          </div>
        )}

        {/* Bill From & Bill To */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${
            isModernSplit ? 'bg-slate-50 p-5 rounded-xl border border-slate-200' : ''
          }`}
        >
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {labels.billFrom}
            </p>
            <p className="mt-2 text-sm font-bold text-slate-900">
              {invoice.billFrom.name || 'Your Business'}
            </p>
            <div className="mt-1 space-y-0.5 text-xs text-slate-600 leading-relaxed">
              {formatAddressLines(invoice.billFrom).map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              {labels.billTo}
            </p>
            <p className="mt-2 text-sm font-bold text-slate-900">
              {invoice.billTo.name || 'Client Name'}
            </p>
            {invoice.billTo.contactName && (
              <p className="text-xs font-medium text-slate-700 mt-0.5">
                Attn: {invoice.billTo.contactName}
              </p>
            )}
            <div className="mt-1 space-y-0.5 text-xs text-slate-600 leading-relaxed">
              {formatAddressLines(invoice.billTo).map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                style={{
                  backgroundColor: isMinimalClean ? '#F8FAFC' : accent,
                  color: isMinimalClean ? '#334155' : '#FFFFFF',
                }}
                className="text-xs font-semibold"
              >
                <th className="py-3 px-4">{labels.description}</th>
                <th className="py-3 px-4 text-right w-20">{labels.qty}</th>
                <th className="py-3 px-4 text-right w-28">{labels.rate}</th>
                <th className="py-3 px-4 text-right w-32">{labels.amount}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {invoice.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 px-4 text-center text-xs text-slate-400">
                    No services added yet
                  </td>
                </tr>
              ) : (
                invoice.items.map((item) => {
                  const lineTotal = (Number(item.quantity) || 0) * (Number(item.unitRate) || 0);
                  return (
                    <tr key={item.id}>
                      <td className="py-3.5 px-4 align-top">
                        <p className="font-semibold text-slate-900">
                          {item.name || 'Untitled Service'}
                        </p>
                        {item.description && (
                          <p className="text-xs text-slate-500 mt-0.5 whitespace-pre-line">
                            {item.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 align-top">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 align-top">
                        {formatCurrency(item.unitRate, invoice.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 align-top">
                        {formatCurrency(lineTotal, invoice.currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Payment Details & Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-2">
          <div className="sm:col-span-7 space-y-4">
            {(invoice.paymentMethod || invoice.paymentInstructions) && (
              <div>
                <p className="text-xs font-semibold text-slate-500">{labels.paymentMethod}</p>
                {invoice.paymentMethod && (
                  <p className="text-sm font-semibold text-slate-900 mt-1">
                    {invoice.paymentMethod}
                  </p>
                )}
                {invoice.paymentInstructions && (
                  <p className="text-xs text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                    {invoice.paymentInstructions}
                  </p>
                )}
              </div>
            )}

            {invoice.notes && (
              <div>
                <p className="text-xs font-semibold text-slate-500">{labels.notes}</p>
                <p className="text-xs text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                  {invoice.notes}
                </p>
              </div>
            )}

            {invoice.terms && (
              <div>
                <p className="text-xs font-semibold text-slate-500">{labels.terms}</p>
                <p className="text-xs text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                  {invoice.terms}
                </p>
              </div>
            )}
          </div>

          <div className="sm:col-span-5">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>{labels.subtotal}</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(totals.subtotal, invoice.currency)}
                </span>
              </div>

              {totals.discountAmount > 0 && (
                <div className="flex items-center justify-between text-slate-600">
                  <span>
                    {labels.discount}
                    {invoice.discountType === 'percent' ? ` (${invoice.discountValue}%)` : ''}
                  </span>
                  <span className="font-mono tabular-nums text-emerald-700">
                    -{formatCurrency(totals.discountAmount, invoice.currency)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-600">
                <span>
                  {labels.tax} ({invoice.taxRate}%)
                </span>
                <span className="font-mono tabular-nums text-slate-900">
                  {formatCurrency(totals.taxAmount, invoice.currency)}
                </span>
              </div>

              <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-900">{labels.total}</span>
                <span
                  className="text-lg font-extrabold font-mono tabular-nums"
                  style={{ color: accent }}
                >
                  {formatCurrency(totals.totalAmount, invoice.currency)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
