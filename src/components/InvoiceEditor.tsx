import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  Download,
  Edit3,
  Eye,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BusinessProfile,
  Client,
  CurrencyCode,
  DiscountType,
  Invoice,
  InvoiceLanguage,
  InvoiceLineItem,
  InvoiceStatus,
  InvoiceTemplateId,
  ServiceItem,
} from '../types/invoice';
import {
  ACCENT_SWATCHES,
  addDaysISO,
  computeInvoiceTotals,
  CURRENCY_META,
  formatCurrency,
  getEffectiveInvoiceStatus,
  getPaymentInstructionsForMethod,
  getTodayISO,
} from '../utils/formatters';
import { InvoiceDocument } from './InvoiceDocument';

interface InvoiceEditorProps {
  business: BusinessProfile;
  clients: Client[];
  services: ServiceItem[];
  initialInvoice?: Invoice | null;
  onSave: (
    invoice: Omit<Invoice, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<Invoice>;
  onSaveClientFromInvoice: (
    client: Omit<Client, 'id' | 'userId' | 'createdAt'>
  ) => Promise<Client>;
  onSaveServiceFromInvoice: (
    service: Omit<ServiceItem, 'id' | 'userId' | 'createdAt'>
  ) => Promise<ServiceItem>;
  onCancel: () => void;
  onDownloadPdf: (invoice: Invoice) => void;
}

function createBlankLineItem(): InvoiceLineItem {
  return {
    id: `li_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: '',
    description: '',
    quantity: 1,
    unitRate: 0,
    unitLabel: 'project',
    taxable: true,
  };
}

const TEMPLATE_OPTIONS: { id: InvoiceTemplateId; name: string; subtitle: string }[] = [
  { id: 'classic-navy', name: 'Classic Professional', subtitle: 'Crisp accent rule & clean table' },
  { id: 'modern-split', name: 'Modern Split Card', subtitle: 'Soft slate billing container' },
  { id: 'minimal-clean', name: 'Minimalist Slate', subtitle: 'Monochrome editorial header' },
  { id: 'executive-band', name: 'Executive Banner', subtitle: 'Full-width colored top band' },
];

export const InvoiceEditor: React.FC<InvoiceEditorProps> = ({
  business,
  clients,
  services,
  initialInvoice,
  onSave,
  onSaveClientFromInvoice,
  onSaveServiceFromInvoice,
  onCancel,
  onDownloadPdf,
}) => {
  const defaultNum = `${business.invoicePrefix}${String(business.nextInvoiceNumber).padStart(
    3,
    '0'
  )}`;
  const today = getTodayISO();

  const initialPaymentMethod =
    initialInvoice?.paymentMethod || business.defaultPaymentMethod || 'Bank Transfer';
  const initialInstructions =
    initialInvoice?.paymentInstructions ??
    getPaymentInstructionsForMethod(business, initialPaymentMethod);

  const [invoiceNumber, setInvoiceNumber] = useState(
    initialInvoice?.invoiceNumber || defaultNum
  );
  const [status, setStatus] = useState<InvoiceStatus>(
    initialInvoice ? getEffectiveInvoiceStatus(initialInvoice) : 'pending'
  );
  const [issueDate, setIssueDate] = useState(initialInvoice?.issueDate || today);
  const [dueDate, setDueDate] = useState(
    initialInvoice?.dueDate || addDaysISO(today, business.defaultPaymentTermsDays || 14)
  );
  const [logoUrl, setLogoUrl] = useState(
    initialInvoice ? initialInvoice.logoUrl : business.logoDataUrl || ''
  );

  const [editingBillFrom, setEditingBillFrom] = useState(false);
  const [billFrom, setBillFrom] = useState(
    initialInvoice?.billFrom || {
      name: business.businessName,
      email: business.businessEmail,
      phone: business.businessPhone,
      addressLine: business.addressLine,
      city: business.city,
      state: business.state,
      postalCode: business.postalCode,
      country: business.country,
      taxId: business.taxId,
    }
  );

  const userClients = useMemo(
    () => clients.filter((c) => c.userId === business.userId),
    [clients, business.userId]
  );
  const userServices = useMemo(
    () => services.filter((s) => s.userId === business.userId),
    [services, business.userId]
  );

  const [selectedClientId, setSelectedClientId] = useState(() => {
    if (!initialInvoice?.clientId) return '';
    return userClients.some((c) => c.id === initialInvoice.clientId)
      ? initialInvoice.clientId
      : '';
  });
  const [billTo, setBillTo] = useState(
    initialInvoice?.billTo || {
      name: '',
      contactName: '',
      email: '',
      phone: '',
      addressLine: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
      taxId: '',
    }
  );

  const [items, setItems] = useState<InvoiceLineItem[]>(
    initialInvoice?.items?.length ? initialInvoice.items : [createBlankLineItem()]
  );

  const [discountType, setDiscountType] = useState<DiscountType>(
    initialInvoice?.discountType || 'percent'
  );
  const [discountValue, setDiscountValue] = useState(initialInvoice?.discountValue || 0);
  const [taxRate, setTaxRate] = useState(
    initialInvoice?.taxRate ?? business.defaultTaxRate ?? 0
  );

  const [paymentMethod, setPaymentMethod] = useState(initialPaymentMethod);
  const [paymentInstructions, setPaymentInstructions] = useState(initialInstructions);
  const [notes, setNotes] = useState(initialInvoice?.notes || '');
  const [terms, setTerms] = useState(
    initialInvoice?.terms ||
      'Payment is due by the due date listed above. Thank you for your business.'
  );

  const [currency, setCurrency] = useState<CurrencyCode>(
    initialInvoice?.currency || business.defaultCurrency || 'USD'
  );
  const [language, setLanguage] = useState<InvoiceLanguage>(initialInvoice?.language || 'en');
  const [templateId, setTemplateId] = useState<InvoiceTemplateId>(
    initialInvoice?.templateId || business.defaultTemplateId || 'classic-navy'
  );
  const [accentColor, setAccentColor] = useState(
    initialInvoice?.accentColor || business.defaultAccentColor || '#2563EB'
  );

  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const totals = useMemo(
    () => computeInvoiceTotals(items, discountType, discountValue, taxRate),
    [items, discountType, discountValue, taxRate]
  );

  const handleSelectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    const match = userClients.find((c) => c.id === clientId);
    if (!match) return;
    setBillTo({
      name: match.companyName,
      contactName: match.contactName,
      email: match.email,
      phone: match.phone,
      addressLine: match.addressLine,
      city: match.city,
      state: match.state,
      postalCode: match.postalCode,
      country: match.country,
      taxId: match.taxId,
    });
    setValidationError(null);
  };

  const handleAddServiceFromCatalog = (serviceId: string) => {
    const srv = userServices.find((s) => s.id === serviceId);
    if (!srv) return;
    const newItem: InvoiceLineItem = {
      id: `li_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      serviceId: srv.id,
      name: srv.name,
      description: srv.description,
      quantity: 1,
      unitRate: srv.unitRate,
      unitLabel: srv.unitLabel,
      taxable: srv.taxable,
    };
    setItems((prev) => {
      if (prev.length === 1 && !prev[0].name.trim() && prev[0].unitRate === 0) {
        return [newItem];
      }
      return [...prev, newItem];
    });
    setValidationError(null);
  };

  const updateItem = (id: string, patch: Partial<InvoiceLineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handlePaymentMethodChange = (nextMethod: string) => {
    const previousSaved = getPaymentInstructionsForMethod(business, paymentMethod);
    setPaymentMethod(nextMethod);
    if (!paymentInstructions.trim() || paymentInstructions.trim() === previousSaved) {
      const nextSaved = getPaymentInstructionsForMethod(business, nextMethod);
      setPaymentInstructions(nextSaved);
    }
  };

  const buildPayload = (
    targetStatus: InvoiceStatus
  ): Omit<Invoice, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string } => ({
    id: initialInvoice?.id,
    invoiceNumber: invoiceNumber.trim() || defaultNum,
    status: targetStatus,
    issueDate,
    dueDate,
    clientId: selectedClientId || undefined,
    billFrom,
    billTo,
    items: items.filter((i) => i.name.trim() || i.description.trim() || i.unitRate > 0),
    subtotal: totals.subtotal,
    discountType,
    discountValue: Number(discountValue) || 0,
    taxRate: Number(taxRate) || 0,
    taxAmount: totals.taxAmount,
    totalAmount: totals.totalAmount,
    amountPaid: targetStatus === 'paid' ? totals.totalAmount : 0,
    currency,
    language,
    templateId,
    accentColor,
    paymentMethod,
    paymentInstructions,
    notes,
    terms,
    logoUrl,
  });

  const buildSnapshotForPreview = (): Invoice => ({
    ...buildPayload(status),
    id: initialInvoice?.id || 'preview',
    userId: 'preview',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const handleSaveStatus = async (targetStatus: InvoiceStatus) => {
    setValidationError(null);
    const validItems = items.filter(
      (i) => i.name.trim() || i.description.trim() || i.unitRate > 0
    );
    if (targetStatus !== 'draft') {
      if (!billTo.name.trim()) {
        setValidationError('Please select a client or enter a Client Name in Bill To.');
        return;
      }
      if (validItems.length === 0) {
        setValidationError('Please add at least one service or line item.');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave(buildPayload(targetStatus));
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to save invoice. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickSaveClient = async () => {
    if (!billTo.name.trim()) return;
    setValidationError(null);
    try {
      const saved = await onSaveClientFromInvoice({
        companyName: billTo.name.trim(),
        contactName: billTo.contactName || '',
        email: billTo.email,
        phone: billTo.phone,
        addressLine: billTo.addressLine,
        city: billTo.city,
        state: billTo.state,
        postalCode: billTo.postalCode,
        country: billTo.country,
        taxId: billTo.taxId,
      });
      setSelectedClientId(saved.id);
      setFeedback(`Saved "${saved.companyName}" to Clients`);
      setTimeout(() => setFeedback(null), 2500);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to save client to your account.'
      );
    }
  };

  const handleQuickSaveService = async (item: InvoiceLineItem) => {
    if (!item.name.trim()) return;
    setValidationError(null);
    try {
      const saved = await onSaveServiceFromInvoice({
        name: item.name.trim(),
        description: item.description,
        unitRate: Number(item.unitRate) || 0,
        unitLabel: item.unitLabel || 'project',
        taxable: item.taxable,
      });
      updateItem(item.id, { serviceId: saved.id });
      setFeedback(`Saved "${saved.name}" to Services Catalog`);
      setTimeout(() => setFeedback(null), 2500);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to save service to catalog.'
      );
    }
  };

  const inputClass =
    'w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600';

  return (
    <div className="space-y-6">
      {/* Studio Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            title="Back to Invoices"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {initialInvoice
                ? `Edit Invoice ${initialInvoice.invoiceNumber}`
                : 'Create New Invoice'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Add one or multiple services, customize styling, preview live, or export PDF.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveStatus('draft')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveStatus(status === 'draft' ? 'pending' : status)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{initialInvoice ? 'Save Invoice' : 'Issue Invoice'}</span>
          </button>
          <button
            type="button"
            onClick={() => onDownloadPdf(buildSnapshotForPreview())}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {validationError && (
        <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg text-xs font-medium">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Two-Column Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main Invoice Editor Form */}
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-8">
          {/* Top Metadata & Logo */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="md:col-span-7 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className={`${inputClass} py-2 font-mono font-semibold`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className={`${inputClass} py-2 font-mono`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Due Date
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[7, 14, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDueDate(addDaysISO(issueDate, d))}
                        className="px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded cursor-pointer"
                      >
                        Net {d}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={`${inputClass} py-2 font-mono`}
                />
              </div>
            </div>

            {/* Logo Dropzone */}
            <div className="md:col-span-5 flex flex-col justify-between border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 bg-slate-50/70 dark:bg-slate-950/50">
              {logoUrl ? (
                <div className="flex flex-col items-center justify-center gap-2">
                  <img
                    src={logoUrl}
                    alt="Invoice logo"
                    className="h-14 w-auto max-w-[160px] object-contain bg-white rounded p-1"
                  />
                  <div className="flex items-center gap-3 mt-1">
                    <label className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 cursor-pointer">
                      Change
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/svg+xml,image/webp"
                        onChange={handleLogoUpload}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-700 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center text-center py-3 cursor-pointer">
                  <Upload className="w-5 h-5 text-slate-400 mb-1.5" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Add Business Logo
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">PNG, JPG, or SVG</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Bill From & Bill To */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bill From */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-950/40">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Bill From
                </span>
                <button
                  type="button"
                  onClick={() => setEditingBillFrom((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editingBillFrom ? 'Done' : 'Edit'}</span>
                </button>
              </div>

              {editingBillFrom ? (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={billFrom.name}
                    onChange={(e) => setBillFrom({ ...billFrom, name: e.target.value })}
                    placeholder="Business Name"
                    className={inputClass}
                  />
                  <input
                    type="email"
                    value={billFrom.email}
                    onChange={(e) => setBillFrom({ ...billFrom, email: e.target.value })}
                    placeholder="Billing Email"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={billFrom.addressLine}
                    onChange={(e) => setBillFrom({ ...billFrom, addressLine: e.target.value })}
                    placeholder="Street Address"
                    className={inputClass}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={billFrom.city}
                      onChange={(e) => setBillFrom({ ...billFrom, city: e.target.value })}
                      placeholder="City"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={billFrom.country}
                      onChange={(e) => setBillFrom({ ...billFrom, country: e.target.value })}
                      placeholder="Country"
                      className={inputClass}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {billFrom.name || 'Your Business'}
                  </p>
                  {billFrom.addressLine && <p>{billFrom.addressLine}</p>}
                  {(billFrom.city || billFrom.country) && (
                    <p>
                      {[billFrom.city, billFrom.state, billFrom.postalCode, billFrom.country]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                  {billFrom.email && <p>{billFrom.email}</p>}
                  {billFrom.taxId && <p>Tax ID: {billFrom.taxId}</p>}
                </div>
              )}
            </div>

            {/* Bill To */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-950/40 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Bill To
                </span>
                {billTo.name.trim() && !selectedClientId && (
                  <button
                    type="button"
                    onClick={handleQuickSaveClient}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Save to Clients</span>
                  </button>
                )}
              </div>

              <select
                value={selectedClientId}
                onChange={(e) => handleSelectClient(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg"
              >
                <option value="">
                  {userClients.length > 0
                    ? 'Select a saved client or enter below...'
                    : 'No saved clients yet — enter client details below'}
                </option>
                {userClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} {c.email ? `(${c.email})` : ''}
                  </option>
                ))}
              </select>

              <div className="space-y-2">
                <input
                  type="text"
                  autoComplete="off"
                  value={billTo.name}
                  onChange={(e) => {
                    setSelectedClientId('');
                    setBillTo({ ...billTo, name: e.target.value });
                  }}
                  placeholder="Client / Company Name *"
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    autoComplete="off"
                    value={billTo.email}
                    onChange={(e) => setBillTo({ ...billTo, email: e.target.value })}
                    placeholder="Client Email"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    autoComplete="off"
                    value={billTo.contactName || ''}
                    onChange={(e) => setBillTo({ ...billTo, contactName: e.target.value })}
                    placeholder="Contact Person"
                    className={inputClass}
                  />
                </div>
                <input
                  type="text"
                  autoComplete="off"
                  value={billTo.addressLine}
                  onChange={(e) => setBillTo({ ...billTo, addressLine: e.target.value })}
                  placeholder="Billing Address"
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    autoComplete="off"
                    value={billTo.city}
                    onChange={(e) => setBillTo({ ...billTo, city: e.target.value })}
                    placeholder="City"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    autoComplete="off"
                    value={billTo.country}
                    onChange={(e) => setBillTo({ ...billTo, country: e.target.value })}
                    placeholder="Country"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Multi-Service Line Items Table */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Services &amp; Line Items
              </h3>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) handleAddServiceFromCatalog(e.target.value);
                }}
                disabled={userServices.length === 0}
                className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 disabled:opacity-60 cursor-pointer"
              >
                <option value="">
                  {userServices.length > 0
                    ? '+ Insert from Services Catalog...'
                    : 'No saved services yet (type below & Save to Catalog)'}
                </option>
                {userServices.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.name} — {formatCurrency(srv.unitRate, currency)} / {srv.unitLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="hidden md:grid grid-cols-12 gap-3 bg-slate-900 dark:bg-slate-950 text-white text-xs font-semibold px-4 py-3">
                <div className="col-span-5">Service / Description</div>
                <div className="col-span-2 text-right">Qty</div>
                <div className="col-span-2 text-right">Rate ({CURRENCY_META[currency].symbol})</div>
                <div className="col-span-2 text-right">Amount</div>
                <div className="col-span-1 text-right"></div>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((item) => {
                  const lineTotal =
                    (Number(item.quantity) || 0) * (Number(item.unitRate) || 0);
                  return (
                    <div
                      key={item.id}
                      className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-start bg-white dark:bg-slate-900"
                    >
                      <div className="md:col-span-5 space-y-2">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItem(item.id, { name: e.target.value })}
                          placeholder="Service title (e.g. Web Design)"
                          className={`${inputClass} font-medium`}
                        />
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateItem(item.id, { description: e.target.value })}
                          placeholder="Scope or deliverable details (optional)"
                          className={`${inputClass} text-xs text-slate-600 dark:text-slate-300`}
                        />
                        <div className="flex items-center justify-between pt-0.5">
                          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.taxable}
                              onChange={(e) => updateItem(item.id, { taxable: e.target.checked })}
                              className="rounded border-slate-300 text-blue-600"
                            />
                            <span>Taxable</span>
                          </label>
                          {item.name.trim() && !item.serviceId && (
                            <button
                              type="button"
                              onClick={() => handleQuickSaveService(item)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 cursor-pointer"
                            >
                              <BookmarkPlus className="w-3 h-3" />
                              Save to Catalog
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="md:col-span-2">
                        <label className="md:hidden text-[11px] text-slate-500 dark:text-slate-400">
                          Quantity
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(item.id, { quantity: Number(e.target.value) })
                          }
                          className={`${inputClass} font-mono tabular-nums text-right`}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="md:hidden text-[11px] text-slate-500 dark:text-slate-400">
                          Rate
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={item.unitRate}
                          onChange={(e) =>
                            updateItem(item.id, { unitRate: Number(e.target.value) })
                          }
                          className={`${inputClass} font-mono tabular-nums text-right`}
                        />
                      </div>

                      <div className="md:col-span-2 flex items-center justify-between md:justify-end pt-1.5">
                        <span className="md:hidden text-xs text-slate-500 dark:text-slate-400">
                          Line Total
                        </span>
                        <span className="font-mono font-semibold text-sm text-slate-900 dark:text-white tabular-nums">
                          {formatCurrency(lineTotal, currency)}
                        </span>
                      </div>

                      <div className="md:col-span-1 flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={items.length <= 1}
                          title="Remove service"
                          className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 rounded-md hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setItems((prev) => [...prev, createBlankLineItem()])}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100/70 dark:hover:bg-blue-950 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Another Service</span>
            </button>
          </div>

          {/* Payment Info & Totals */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="md:col-span-7 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Payment Method
                  </label>
                  {getPaymentInstructionsForMethod(business, paymentMethod) && (
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentInstructions(
                          getPaymentInstructionsForMethod(business, paymentMethod)
                        )
                      }
                      className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Load saved {paymentMethod} details
                    </button>
                  )}
                </div>
                <select
                  value={paymentMethod}
                  onChange={(e) => handlePaymentMethodChange(e.target.value)}
                  className={`${inputClass} py-2`}
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="PayPal">PayPal</option>
                  <option value="Stripe / Card">Stripe / Card</option>
                  <option value="Check / Cash">Check / Cash</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Payment Instructions
                </label>
                <textarea
                  rows={2}
                  value={paymentInstructions}
                  onChange={(e) => setPaymentInstructions(e.target.value)}
                  placeholder="Account number, routing / IBAN, UPI ID, or PayPal handle..."
                  className={`${inputClass} text-xs`}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Thank you for working with us."
                    className={`${inputClass} text-xs`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Terms &amp; Conditions
                  </label>
                  <textarea
                    rows={2}
                    value={terms}
                    onChange={(e) => setTerms(e.target.value)}
                    className={`${inputClass} text-xs`}
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Subtotal</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(totals.subtotal, currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400 text-xs">Discount</span>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                      className="px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-md"
                    >
                      <option value="percent">%</option>
                      <option value="fixed">{CURRENCY_META[currency].symbol}</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(Number(e.target.value))}
                      className="w-20 px-2.5 py-1 text-xs font-mono tabular-nums text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-md"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-slate-400 text-xs">Tax Rate (%)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-20 px-2.5 py-1 text-xs font-mono tabular-nums text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-md"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Computed Tax</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(totals.taxAmount, currency)}
                  </span>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">Grand Total</span>
                  <span className="text-lg font-extrabold font-mono text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(totals.totalAmount, currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Customization Sidebar */}
        <aside className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Invoice Customization
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Changes apply immediately to Preview and PDF export.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Invoice Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
              className={`${inputClass} py-2 text-xs`}
            >
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as InvoiceLanguage)}
                className={`${inputClass} py-2 text-xs`}
              >
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className={`${inputClass} py-2 text-xs`}
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {code} ({CURRENCY_META[code].symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Accent Color Swatches */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Accent Color
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {ACCENT_SWATCHES.map((sw) => {
                const selected = accentColor.toLowerCase() === sw.value.toLowerCase();
                return (
                  <button
                    key={sw.value}
                    type="button"
                    title={sw.name}
                    onClick={() => setAccentColor(sw.value)}
                    style={{ backgroundColor: sw.value }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-white transition-transform cursor-pointer ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-105'
                        : ''
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                title="Custom accent color"
                className="w-7 h-7 rounded-full border border-slate-200 dark:border-slate-700 cursor-pointer p-0 overflow-hidden"
              />
            </div>
          </div>

          {/* Template Picker */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Document Template
            </label>
            <div className="grid grid-cols-1 gap-2.5">
              {TEMPLATE_OPTIONS.map((tpl) => {
                const active = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-3 cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="w-11 h-14 rounded border border-slate-200 bg-white p-1.5 shrink-0 flex flex-col justify-between">
                      <div
                        className="h-2.5 rounded-xs w-full"
                        style={{
                          backgroundColor:
                            tpl.id === 'minimal-clean' ? '#E2E8F0' : accentColor,
                        }}
                      />
                      <div className="space-y-1">
                        <div className="h-1 bg-slate-200 rounded w-3/4" />
                        <div className="h-1 bg-slate-200 rounded w-full" />
                        <div className="h-1 bg-slate-200 rounded w-2/3" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {tpl.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {tpl.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Live Preview Modal (Always crisp paper-white InvoiceDocument) */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print">
          <div className="bg-slate-100 dark:bg-slate-900 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="bg-white dark:bg-slate-900 px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Live Invoice Preview · {invoiceNumber}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDownloadPdf(buildSnapshotForPreview())}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-8 overflow-y-auto flex-1">
              <InvoiceDocument invoice={buildSnapshotForPreview()} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
