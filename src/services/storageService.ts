import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabaseClient';
import {
  BusinessProfile,
  Client,
  CurrencyCode,
  DiscountType,
  Invoice,
  InvoiceLanguage,
  InvoiceLineItem,
  InvoicePartySnapshot,
  InvoiceStatus,
  InvoiceTemplateId,
  ServiceItem,
  UserAccount,
} from '../types/invoice';

export class PendingEmailConfirmationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PendingEmailConfirmationError';
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(val: string | undefined): val is string {
  return Boolean(val && UUID_REGEX.test(val));
}

// ---------- Row Mappers ----------

interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role_title: string;
  phone: string;
  onboarding_completed: boolean;
  created_at: string;
}

interface BusinessRow {
  id: string;
  user_id: string;
  business_name: string;
  business_email: string;
  business_phone: string;
  website: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  tax_id: string;
  logo_data_url: string;
  default_currency: string;
  invoice_prefix: string;
  next_invoice_number: number;
  default_tax_rate: number | string;
  default_payment_terms_days: number;
  default_payment_method: string;
  default_payment_instructions: string;
  bank_details: string;
  upi_id: string;
  paypal_email: string;
  default_template_id: string;
  default_accent_color: string;
}

interface ClientRow {
  id: string;
  user_id: string;
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  tax_id: string;
  created_at: string;
}

interface ServiceRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  unit_rate: number | string;
  unit_label: string;
  taxable: boolean;
  created_at: string;
}

interface InvoiceRow {
  id: string;
  user_id: string;
  client_id: string | null;
  invoice_number: string;
  status: string;
  issue_date: string;
  due_date: string;
  bill_from: InvoicePartySnapshot;
  bill_to: InvoicePartySnapshot;
  items: InvoiceLineItem[];
  subtotal: number | string;
  discount_type: string;
  discount_value: number | string;
  tax_rate: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  amount_paid: number | string;
  currency: string;
  language: string;
  template_id: string;
  accent_color: string;
  payment_method: string;
  payment_instructions: string;
  notes: string;
  terms: string;
  logo_url: string;
  created_at: string;
  updated_at: string;
}

function mapProfile(row: ProfileRow): UserAccount {
  return {
    id: row.id,
    email: row.email,
    passwordHash: '',
    fullName: row.full_name || '',
    roleTitle: row.role_title || '',
    phone: row.phone || '',
    onboardingCompleted: Boolean(row.onboarding_completed),
    createdAt: row.created_at,
  };
}

function mapBusiness(row: BusinessRow): BusinessProfile {
  return {
    id: row.id,
    userId: row.user_id,
    businessName: row.business_name || '',
    businessEmail: row.business_email || '',
    businessPhone: row.business_phone || '',
    website: row.website || '',
    addressLine: row.address_line || '',
    city: row.city || '',
    state: row.state || '',
    postalCode: row.postal_code || '',
    country: row.country || '',
    taxId: row.tax_id || '',
    logoDataUrl: row.logo_data_url || '',
    defaultCurrency: (row.default_currency || 'USD') as CurrencyCode,
    invoicePrefix: row.invoice_prefix || 'INV-2026-',
    nextInvoiceNumber: Number(row.next_invoice_number) || 1,
    defaultTaxRate: Number(row.default_tax_rate) || 0,
    defaultPaymentTermsDays: Number(row.default_payment_terms_days) || 14,
    defaultPaymentMethod: row.default_payment_method || 'Bank Transfer',
    defaultPaymentInstructions: row.default_payment_instructions || '',
    bankDetails: row.bank_details || '',
    upiId: row.upi_id || '',
    paypalEmail: row.paypal_email || '',
    defaultTemplateId: (row.default_template_id || 'classic-navy') as InvoiceTemplateId,
    defaultAccentColor: row.default_accent_color || '#2563EB',
  };
}

function mapClient(row: ClientRow): Client {
  return {
    id: row.id,
    userId: row.user_id,
    companyName: row.company_name,
    contactName: row.contact_name || '',
    email: row.email || '',
    phone: row.phone || '',
    addressLine: row.address_line || '',
    city: row.city || '',
    state: row.state || '',
    postalCode: row.postal_code || '',
    country: row.country || '',
    taxId: row.tax_id || '',
    createdAt: row.created_at,
  };
}

function mapService(row: ServiceRow): ServiceItem {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description || '',
    unitRate: Number(row.unit_rate) || 0,
    unitLabel: row.unit_label || 'project',
    taxable: Boolean(row.taxable),
    createdAt: row.created_at,
  };
}

function mapInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    userId: row.user_id,
    clientId: row.client_id || undefined,
    invoiceNumber: row.invoice_number,
    status: (row.status || 'draft') as InvoiceStatus,
    issueDate: row.issue_date,
    dueDate: row.due_date,
    billFrom: row.bill_from,
    billTo: row.bill_to,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    discountType: (row.discount_type || 'percent') as DiscountType,
    discountValue: Number(row.discount_value) || 0,
    taxRate: Number(row.tax_rate) || 0,
    taxAmount: Number(row.tax_amount) || 0,
    totalAmount: Number(row.total_amount) || 0,
    amountPaid: Number(row.amount_paid) || 0,
    currency: (row.currency || 'USD') as CurrencyCode,
    language: (row.language || 'en') as InvoiceLanguage,
    templateId: (row.template_id || 'classic-navy') as InvoiceTemplateId,
    accentColor: row.accent_color || '#2563EB',
    paymentMethod: row.payment_method || 'Bank Transfer',
    paymentInstructions: row.payment_instructions || '',
    notes: row.notes || '',
    terms: row.terms || '',
    logoUrl: row.logo_url || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ---------- Helpers ----------

export function clearLegacyLocalStorage(): void {
  try {
    const legacyKeys = [
      'ledgely_v1_users',
      'ledgely_v1_session',
      'ledgely_v1_businesses',
      'ledgely_v1_clients',
      'ledgely_v1_services',
      'ledgely_v1_invoices',
    ];
    for (const key of legacyKeys) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

async function requireVerifiedUserId(expectedUserId?: string): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  let activeUser = session?.user ?? null;

  if (!activeUser) {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw new Error('Your session has expired. Please sign in again.');
    }
    activeUser = data.user;
  }

  if (expectedUserId && activeUser.id !== expectedUserId) {
    throw new Error('Account session mismatch. Please sign out and sign in again.');
  }

  return activeUser.id;
}

async function ensureProfileRow(authUser: User, fallbackName?: string): Promise<UserAccount> {
  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (selectError) {
    throw new Error(selectError.message);
  }

  if (existing) {
    return mapProfile(existing as ProfileRow);
  }

  const metaFullName =
    typeof authUser.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : '';

  const { data: inserted, error: upsertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: authUser.id,
        email: authUser.email || '',
        full_name: fallbackName || metaFullName || '',
        onboarding_completed: false,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (upsertError || !inserted) {
    throw new Error(upsertError?.message || 'Unable to initialize user profile.');
  }

  return mapProfile(inserted as ProfileRow);
}

async function uploadLogoIfDataUrl(userId: string, logoValue: string): Promise<string> {
  if (!logoValue || !logoValue.startsWith('data:image/')) {
    return logoValue;
  }

  try {
    const response = await fetch(logoValue);
    const blob = await response.blob();
    const mime = blob.type || 'image/png';
    const ext = mime.includes('svg')
      ? 'svg'
      : mime.includes('jpeg') || mime.includes('jpg')
        ? 'jpg'
        : mime.includes('webp')
          ? 'webp'
          : 'png';

    const path = `${userId}/logo-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('business-logos')
      .upload(path, blob, { contentType: mime, upsert: true });

    if (uploadError) {
      return logoValue; // Fallback to data URL if storage bucket is unavailable
    }

    const { data: publicData } = supabase.storage
      .from('business-logos')
      .getPublicUrl(path);

    return publicData?.publicUrl || logoValue;
  } catch {
    return logoValue;
  }
}

// ---------- Exported Services ----------

export const authService = {
  async getCurrentSessionUser(): Promise<UserAccount | null> {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.user) {
      return null;
    }

    // Validate/refresh token against Supabase Auth so RLS auth.uid() stays active across reloads
    const {
      data: { user: verifiedUser },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !verifiedUser) {
      await supabase.auth.signOut({ scope: 'local' });
      return null;
    }

    return ensureProfileRow(verifiedUser);
  },

  async signUp(params: {
    fullName: string;
    email: string;
    password: string;
  }): Promise<UserAccount> {
    const normalizedEmail = params.email.trim().toLowerCase();
    const trimmedName = params.fullName.trim();
    if (!normalizedEmail || !params.password || !trimmedName) {
      throw new Error('Please fill in your name, email, and password.');
    }
    if (params.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: params.password,
      options: {
        data: { full_name: trimmedName },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    if (!data.user) {
      throw new Error('Could not create account. Please try again.');
    }

    // Supabase returns no session when email confirmation is enabled
    if (!data.session) {
      throw new PendingEmailConfirmationError(
        'Account created! Please check your inbox and confirm your email address before signing in.'
      );
    }

    return ensureProfileRow(data.user, trimmedName);
  },

  async signIn(params: { email: string; password: string }): Promise<UserAccount> {
    const normalizedEmail = params.email.trim().toLowerCase();
    if (!normalizedEmail || !params.password) {
      throw new Error('Please enter both your email and password.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: params.password,
    });

    if (error) {
      if (error.message.toLowerCase().includes('invalid login credentials')) {
        throw new Error(
          'Invalid email or password, or no account exists yet for this email.'
        );
      }
      if (error.message.toLowerCase().includes('email not confirmed')) {
        throw new Error('Please confirm your email address from your inbox before signing in.');
      }
      throw new Error(error.message);
    }

    if (!data.user) {
      throw new Error('Sign-in failed. Please try again.');
    }

    return ensureProfileRow(data.user);
  },

  async updateUser(
    userId: string,
    patch: Partial<Pick<UserAccount, 'fullName' | 'roleTitle' | 'phone' | 'onboardingCompleted'>>
  ): Promise<UserAccount> {
    const payload: Record<string, unknown> = {};
    if (patch.fullName !== undefined) payload.full_name = patch.fullName;
    if (patch.roleTitle !== undefined) payload.role_title = patch.roleTitle;
    if (patch.phone !== undefined) payload.phone = patch.phone;
    if (patch.onboardingCompleted !== undefined) {
      payload.onboarding_completed = patch.onboardingCompleted;
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update profile.');
    }

    return mapProfile(data as ProfileRow);
  },

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) {
      await supabase.auth.signOut({ scope: 'local' });
    }
  },
};

export const businessService = {
  async getByUserId(userId: string): Promise<BusinessProfile | null> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const { data, error } = await supabase
      .from('business_profiles')
      .select('*')
      .eq('user_id', verifiedUserId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data || (data as BusinessRow).user_id !== verifiedUserId) {
      return null;
    }
    return mapBusiness(data as BusinessRow);
  },

  async upsert(
    userId: string,
    data: Omit<BusinessProfile, 'id' | 'userId'>
  ): Promise<BusinessProfile> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const resolvedLogo = await uploadLogoIfDataUrl(verifiedUserId, data.logoDataUrl);

    const row = {
      user_id: verifiedUserId,
      business_name: data.businessName,
      business_email: data.businessEmail,
      business_phone: data.businessPhone,
      website: data.website,
      address_line: data.addressLine,
      city: data.city,
      state: data.state,
      postal_code: data.postalCode,
      country: data.country,
      tax_id: data.taxId,
      logo_data_url: resolvedLogo,
      default_currency: data.defaultCurrency,
      invoice_prefix: data.invoicePrefix,
      next_invoice_number: data.nextInvoiceNumber,
      default_tax_rate: data.defaultTaxRate,
      default_payment_terms_days: data.defaultPaymentTermsDays,
      default_payment_method: data.defaultPaymentMethod,
      default_payment_instructions: data.defaultPaymentInstructions,
      bank_details: data.bankDetails || '',
      upi_id: data.upiId || '',
      paypal_email: data.paypalEmail || '',
      default_template_id: data.defaultTemplateId,
      default_accent_color: data.defaultAccentColor,
      updated_at: new Date().toISOString(),
    };

    const { data: saved, error } = await supabase
      .from('business_profiles')
      .upsert(row, { onConflict: 'user_id' })
      .select('*')
      .single();

    if (error || !saved) {
      throw new Error(error?.message || 'Could not save business profile.');
    }

    return mapBusiness(saved as BusinessRow);
  },

  async incrementInvoiceNumber(userId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const current = await this.getByUserId(verifiedUserId);
    if (!current) return;
    const { error } = await supabase
      .from('business_profiles')
      .update({
        next_invoice_number: (current.nextInvoiceNumber || 1) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', verifiedUserId);

    if (error) {
      throw new Error(error.message);
    }
  },
};

export const clientService = {
  async list(userId: string): Promise<Client[]> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('user_id', verifiedUserId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return ((data as ClientRow[]) || [])
      .filter((row) => row.user_id === verifiedUserId)
      .map(mapClient);
  },

  async save(
    userId: string,
    client: Omit<Client, 'id' | 'userId' | 'createdAt'> & { id?: string }
  ): Promise<Client> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const payload = {
      user_id: verifiedUserId,
      company_name: client.companyName,
      contact_name: client.contactName,
      email: client.email,
      phone: client.phone,
      address_line: client.addressLine,
      city: client.city,
      state: client.state,
      postal_code: client.postalCode,
      country: client.country,
      tax_id: client.taxId,
    };

    if (client.id) {
      const { data, error } = await supabase
        .from('clients')
        .update(payload)
        .eq('id', client.id)
        .eq('user_id', verifiedUserId)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Unable to update client.');
      }
      return mapClient(data as ClientRow);
    }

    const { data, error } = await supabase
      .from('clients')
      .insert(payload)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to add client.');
    }
    return mapClient(data as ClientRow);
  },

  async remove(userId: string, clientId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', clientId)
      .eq('user_id', verifiedUserId);

    if (error) {
      throw new Error(error.message);
    }
  },
};

export const serviceCatalogService = {
  async list(userId: string): Promise<ServiceItem[]> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('user_id', verifiedUserId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return ((data as ServiceRow[]) || [])
      .filter((row) => row.user_id === verifiedUserId)
      .map(mapService);
  },

  async save(
    userId: string,
    item: Omit<ServiceItem, 'id' | 'userId' | 'createdAt'> & { id?: string }
  ): Promise<ServiceItem> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const payload = {
      user_id: verifiedUserId,
      name: item.name,
      description: item.description,
      unit_rate: item.unitRate,
      unit_label: item.unitLabel,
      taxable: item.taxable,
    };

    if (item.id) {
      const { data, error } = await supabase
        .from('services')
        .update(payload)
        .eq('id', item.id)
        .eq('user_id', verifiedUserId)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Unable to update service.');
      }
      return mapService(data as ServiceRow);
    }

    const { data, error } = await supabase
      .from('services')
      .insert(payload)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to add service.');
    }
    return mapService(data as ServiceRow);
  },

  async remove(userId: string, serviceId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const { error } = await supabase
      .from('services')
      .delete()
      .eq('id', serviceId)
      .eq('user_id', verifiedUserId);

    if (error) {
      throw new Error(error.message);
    }
  },
};

export const invoiceService = {
  async list(userId: string): Promise<Invoice[]> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('user_id', verifiedUserId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return ((data as InvoiceRow[]) || [])
      .filter((row) => row.user_id === verifiedUserId)
      .map(mapInvoice);
  },

  async save(
    userId: string,
    invoice: Omit<Invoice, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    }
  ): Promise<{ invoice: Invoice; isNew: boolean }> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const resolvedLogo = await uploadLogoIfDataUrl(verifiedUserId, invoice.logoUrl);
    const now = new Date().toISOString();

    let safeClientId: string | null = null;
    if (isUuid(invoice.clientId)) {
      const { data: matchingClient } = await supabase
        .from('clients')
        .select('id')
        .eq('id', invoice.clientId)
        .eq('user_id', verifiedUserId)
        .maybeSingle();
      if (matchingClient?.id) {
        safeClientId = matchingClient.id;
      }
    }

    const payload = {
      user_id: verifiedUserId,
      client_id: safeClientId,
      invoice_number: invoice.invoiceNumber,
      status: invoice.status,
      issue_date: invoice.issueDate,
      due_date: invoice.dueDate,
      bill_from: invoice.billFrom,
      bill_to: invoice.billTo,
      items: invoice.items,
      subtotal: invoice.subtotal,
      discount_type: invoice.discountType,
      discount_value: invoice.discountValue,
      tax_rate: invoice.taxRate,
      tax_amount: invoice.taxAmount,
      total_amount: invoice.totalAmount,
      amount_paid: invoice.amountPaid,
      currency: invoice.currency,
      language: invoice.language,
      template_id: invoice.templateId,
      accent_color: invoice.accentColor,
      payment_method: invoice.paymentMethod,
      payment_instructions: invoice.paymentInstructions,
      notes: invoice.notes,
      terms: invoice.terms,
      logo_url: resolvedLogo,
      updated_at: now,
    };

    if (invoice.id) {
      const { data, error } = await supabase
        .from('invoices')
        .update(payload)
        .eq('id', invoice.id)
        .eq('user_id', verifiedUserId)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Unable to update invoice.');
      }
      return { invoice: mapInvoice(data as InvoiceRow), isNew: false };
    }

    const { data, error } = await supabase
      .from('invoices')
      .insert({ ...payload, created_at: now })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to create invoice.');
    }
    return { invoice: mapInvoice(data as InvoiceRow), isNew: true };
  },

  async remove(userId: string, invoiceId: string): Promise<void> {
    const verifiedUserId = await requireVerifiedUserId(userId);
    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', invoiceId)
      .eq('user_id', verifiedUserId);

    if (error) {
      throw new Error(error.message);
    }
  },
};
