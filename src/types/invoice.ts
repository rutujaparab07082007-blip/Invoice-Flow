export type WorkspacePage =
  | 'overview'
  | 'invoices'
  | 'invoice-editor'
  | 'clients'
  | 'services'
  | 'templates'
  | 'settings';

export type InvoiceStatus = 'draft' | 'pending' | 'sent' | 'paid' | 'overdue';

export type InvoiceTemplateId =
  | 'classic-navy'
  | 'modern-split'
  | 'minimal-clean'
  | 'executive-band';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';

export type InvoiceLanguage = 'en' | 'es' | 'fr' | 'de';

export type DiscountType = 'percent' | 'fixed';

export interface UserAccount {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  roleTitle: string;
  phone: string;
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  businessName: string;
  businessEmail: string;
  businessPhone: string;
  website: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  taxId: string;
  logoDataUrl: string;
  defaultCurrency: CurrencyCode;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  defaultTaxRate: number;
  defaultPaymentTermsDays: number;
  defaultPaymentMethod: string;
  defaultPaymentInstructions: string;
  bankDetails?: string;
  upiId?: string;
  paypalEmail?: string;
  defaultTemplateId: InvoiceTemplateId;
  defaultAccentColor: string;
}

export interface Client {
  id: string;
  userId: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  taxId: string;
  createdAt: string;
}

export interface ServiceItem {
  id: string;
  userId: string;
  name: string;
  description: string;
  unitRate: number;
  unitLabel: string;
  taxable: boolean;
  createdAt: string;
}

export interface InvoicePartySnapshot {
  name: string;
  contactName?: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  taxId: string;
}

export interface InvoiceLineItem {
  id: string;
  serviceId?: string;
  name: string;
  description: string;
  quantity: number;
  unitRate: number;
  unitLabel: string;
  taxable: boolean;
}

export interface Invoice {
  id: string;
  userId: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  clientId?: string;
  billFrom: InvoicePartySnapshot;
  billTo: InvoicePartySnapshot;
  items: InvoiceLineItem[];
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  currency: CurrencyCode;
  language: InvoiceLanguage;
  templateId: InvoiceTemplateId;
  accentColor: string;
  paymentMethod: string;
  paymentInstructions: string;
  notes: string;
  terms: string;
  logoUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardKPIs {
  totalInvoices: number;
  totalBilledAmount: number;
  totalCollectedAmount: number;
  amountOverdue: number;
  draftCount: number;
  sentCount: number;
  paidCount: number;
  overdueCount: number;
  collectionRate: number;
}
