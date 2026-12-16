import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Save, Trash2, Upload } from 'lucide-react';
import { BusinessProfile, CurrencyCode, UserAccount } from '../types/invoice';
import { CURRENCY_META } from '../utils/formatters';

interface SettingsViewProps {
  user: UserAccount;
  business: BusinessProfile;
  onSaveProfile: (
    userPatch: Partial<Pick<UserAccount, 'fullName' | 'roleTitle' | 'phone'>>,
    businessData: Omit<BusinessProfile, 'id' | 'userId'>
  ) => Promise<void>;
}

function mapBusinessToForm(business: BusinessProfile): Omit<BusinessProfile, 'id' | 'userId'> {
  return {
    businessName: business.businessName || '',
    businessEmail: business.businessEmail || '',
    businessPhone: business.businessPhone || '',
    website: business.website || '',
    addressLine: business.addressLine || '',
    city: business.city || '',
    state: business.state || '',
    postalCode: business.postalCode || '',
    country: business.country || '',
    taxId: business.taxId || '',
    logoDataUrl: business.logoDataUrl || '',
    defaultCurrency: business.defaultCurrency || 'USD',
    invoicePrefix: business.invoicePrefix || 'INV-',
    nextInvoiceNumber: business.nextInvoiceNumber || 1,
    defaultTaxRate: business.defaultTaxRate ?? 0,
    defaultPaymentTermsDays: business.defaultPaymentTermsDays ?? 14,
    defaultPaymentMethod: business.defaultPaymentMethod || 'Bank Transfer',
    defaultPaymentInstructions: business.defaultPaymentInstructions || '',
    bankDetails: business.bankDetails || '',
    upiId: business.upiId || '',
    paypalEmail: business.paypalEmail || '',
    defaultTemplateId: business.defaultTemplateId || 'classic-navy',
    defaultAccentColor: business.defaultAccentColor || '#2563EB',
  };
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  business,
  onSaveProfile,
}) => {
  const [fullName, setFullName] = useState(user.fullName);
  const [roleTitle, setRoleTitle] = useState(user.roleTitle);
  const [phone, setPhone] = useState(user.phone);
  const [biz, setBiz] = useState<Omit<BusinessProfile, 'id' | 'userId'>>(() =>
    mapBusinessToForm(business)
  );

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFullName(user.fullName);
    setRoleTitle(user.roleTitle);
    setPhone(user.phone);
  }, [user]);

  useEffect(() => {
    setBiz(mapBusinessToForm(business));
  }, [business]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 2) {
      setError('Logo image must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBiz((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !biz.businessName.trim() || !biz.businessEmail.trim()) {
      setError('Full name, business name, and billing email are required.');
      return;
    }

    setSaving(true);
    setSavedToast(false);
    try {
      await onSaveProfile(
        {
          fullName: fullName.trim(),
          roleTitle: roleTitle.trim(),
          phone: phone.trim(),
        },
        {
          ...biz,
          businessName: biz.businessName.trim(),
          businessEmail: biz.businessEmail.trim(),
          invoicePrefix: biz.invoicePrefix.trim() || 'INV-',
          nextInvoiceNumber: Math.max(1, Number(biz.nextInvoiceNumber) || 1),
          defaultTaxRate: Math.max(0, Number(biz.defaultTaxRate) || 0),
          defaultPaymentTermsDays: Math.max(0, Number(biz.defaultPaymentTermsDays) || 0),
        }
      );
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600';

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Workspace Settings
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Update your personal account details, business billing info, payment methods, and
            invoice defaults.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          {savedToast ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          <span>{savedToast ? 'Settings Saved' : saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {savedToast && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg text-xs font-medium">
          <Check className="w-4 h-4 shrink-0" />
          <span>Your business details, payment methods, and defaults have been saved.</span>
        </div>
      )}

      {/* Personal Profile */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">Personal Profile</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Role / Title
            </label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Business Details */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Business &amp; Billing Address
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Business Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={biz.businessName}
              onChange={(e) => setBiz({ ...biz, businessName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Billing Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              required
              value={biz.businessEmail}
              onChange={(e) => setBiz({ ...biz, businessEmail: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Business Phone
            </label>
            <input
              type="tel"
              value={biz.businessPhone}
              onChange={(e) => setBiz({ ...biz, businessPhone: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Tax / VAT / GST ID
            </label>
            <input
              type="text"
              value={biz.taxId}
              onChange={(e) => setBiz({ ...biz, taxId: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Street Address
            </label>
            <input
              type="text"
              value={biz.addressLine}
              onChange={(e) => setBiz({ ...biz, addressLine: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Website
            </label>
            <input
              type="text"
              value={biz.website}
              onChange={(e) => setBiz({ ...biz, website: e.target.value })}
              placeholder="https://yourbusiness.com"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              City
            </label>
            <input
              type="text"
              value={biz.city}
              onChange={(e) => setBiz({ ...biz, city: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              State
            </label>
            <input
              type="text"
              value={biz.state}
              onChange={(e) => setBiz({ ...biz, state: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Postal Code
            </label>
            <input
              type="text"
              value={biz.postalCode}
              onChange={(e) => setBiz({ ...biz, postalCode: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Country
            </label>
            <input
              type="text"
              value={biz.country}
              onChange={(e) => setBiz({ ...biz, country: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Payment Methods & Saved Accounts */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Payment Methods (Bank, UPI &amp; PayPal)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Save your payout accounts once—selecting a method inside the invoice builder loads these
            instructions automatically.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Default Payment Method
            </label>
            <select
              value={biz.defaultPaymentMethod}
              onChange={(e) => setBiz({ ...biz, defaultPaymentMethod: e.target.value })}
              className={inputClass}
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
              PayPal Email
            </label>
            <input
              type="email"
              value={biz.paypalEmail || ''}
              onChange={(e) => setBiz({ ...biz, paypalEmail: e.target.value })}
              placeholder="payments@yourbusiness.com"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Bank Transfer Details (Bank, Account / IBAN, Routing / IFSC)
            </label>
            <textarea
              rows={2}
              value={biz.bankDetails || ''}
              onChange={(e) => setBiz({ ...biz, bankDetails: e.target.value })}
              placeholder="Bank Name, Account # 123456789, Routing / IFSC..."
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              UPI ID
            </label>
            <input
              type="text"
              value={biz.upiId || ''}
              onChange={(e) => setBiz({ ...biz, upiId: e.target.value })}
              placeholder="yourname@okaxis"
              className={inputClass}
            />
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1 mt-3">
              Custom Fallback Payment Note
            </label>
            <input
              type="text"
              value={biz.defaultPaymentInstructions}
              onChange={(e) => setBiz({ ...biz, defaultPaymentInstructions: e.target.value })}
              placeholder="Additional payment notes or payment link"
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Invoice Defaults & Logo */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Currency, Tax &amp; Business Logo
        </h3>

        <div className="grid sm:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Currency
            </label>
            <select
              value={biz.defaultCurrency}
              onChange={(e) =>
                setBiz({ ...biz, defaultCurrency: e.target.value as CurrencyCode })
              }
              className={inputClass}
            >
              {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {code} ({CURRENCY_META[code].symbol})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Invoice Prefix
            </label>
            <input
              type="text"
              value={biz.invoicePrefix}
              onChange={(e) => setBiz({ ...biz, invoicePrefix: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Next Number
            </label>
            <input
              type="number"
              min={1}
              value={biz.nextInvoiceNumber}
              onChange={(e) =>
                setBiz({ ...biz, nextInvoiceNumber: Number(e.target.value) || 1 })
              }
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Default Tax (%)
            </label>
            <input
              type="number"
              min={0}
              step="0.5"
              value={biz.defaultTaxRate}
              onChange={(e) => setBiz({ ...biz, defaultTaxRate: Number(e.target.value) || 0 })}
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Terms (Days)
            </label>
            <input
              type="number"
              min={0}
              value={biz.defaultPaymentTermsDays}
              onChange={(e) =>
                setBiz({ ...biz, defaultPaymentTermsDays: Number(e.target.value) || 0 })
              }
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            Business Logo
          </label>
          <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-4 flex items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-950/50">
            {biz.logoDataUrl ? (
              <div className="flex items-center gap-4">
                <img
                  src={biz.logoDataUrl}
                  alt="Business logo"
                  className="h-12 w-auto max-w-[140px] object-contain rounded border border-slate-200 bg-white p-1"
                />
                <button
                  type="button"
                  onClick={() => setBiz({ ...biz, logoDataUrl: '' })}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
                <Upload className="w-4 h-4 text-slate-400" />
                <span className="text-xs">No logo uploaded yet (PNG, JPG, SVG up to 2MB)</span>
              </div>
            )}

            <label className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer whitespace-nowrap">
              {biz.logoDataUrl ? 'Replace Logo' : 'Upload Logo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={handleLogoUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </section>
    </form>
  );
};
