import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { BusinessProfile, InvoiceTemplateId } from '../types/invoice';
import { ACCENT_SWATCHES } from '../utils/formatters';

interface TemplatesViewProps {
  business: BusinessProfile;
  onUpdateDefaults: (patch: Partial<BusinessProfile>) => Promise<void>;
  onUseTemplate: (templateId: InvoiceTemplateId) => void;
}

const TEMPLATES: {
  id: InvoiceTemplateId;
  name: string;
  description: string;
}[] = [
  {
    id: 'classic-navy',
    name: 'Classic Professional',
    description:
      'Strong colored divider rule, clean uppercase address blocks, and high-contrast line-item table.',
  },
  {
    id: 'modern-split',
    name: 'Modern Split Card',
    description:
      'Soft slate billing panel grouping Bill From and Bill To above structured service rows.',
  },
  {
    id: 'minimal-clean',
    name: 'Minimalist Slate',
    description:
      'Restrained editorial typography with subtle hairline dividers and monochrome table headers.',
  },
  {
    id: 'executive-band',
    name: 'Executive Banner',
    description:
      'Full-width brand-colored header band framing your business logo and invoice identifier.',
  },
];

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  business,
  onUpdateDefaults,
  onUseTemplate,
}) => {
  const accent = business.defaultAccentColor || '#2563EB';
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleUpdate = async (patch: Partial<BusinessProfile>, message: string) => {
    await onUpdateDefaults(patch);
    setSavedNotice(message);
    setTimeout(() => setSavedNotice(null), 2200);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Templates &amp; Branding
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Choose your default invoice layout and brand accent color.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300 mr-1">
            Default Accent:
          </span>
          {ACCENT_SWATCHES.map((sw) => {
            const active = accent.toLowerCase() === sw.value.toLowerCase();
            return (
              <button
                key={sw.value}
                type="button"
                title={sw.name}
                onClick={() =>
                  handleUpdate({ defaultAccentColor: sw.value }, `Accent set to ${sw.name}`)
                }
                style={{ backgroundColor: sw.value }}
                className={`w-6 h-6 rounded-full flex items-center justify-center text-white cursor-pointer ${
                  active ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : ''
                }`}
              >
                {active && <Check className="w-3 h-3" />}
              </button>
            );
          })}
          <input
            type="color"
            value={accent}
            onChange={(e) =>
              handleUpdate({ defaultAccentColor: e.target.value }, 'Custom accent saved')
            }
            title="Custom accent color"
            className="w-6 h-6 rounded-full border border-slate-200 dark:border-slate-700 cursor-pointer p-0 overflow-hidden"
          />
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg text-xs font-medium">
          <Check className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {TEMPLATES.map((tpl) => {
          const isDefault = business.defaultTemplateId === tpl.id;
          return (
            <div
              key={tpl.id}
              className={`bg-white dark:bg-slate-900 rounded-xl border p-6 flex flex-col justify-between transition-colors ${
                isDefault
                  ? 'border-blue-600'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                {/* Visual Paper Wireframe Preview (always paper-white) */}
                <div className="h-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 p-4 mb-5 flex flex-col justify-between overflow-hidden">
                  {tpl.id === 'executive-band' ? (
                    <div
                      style={{ backgroundColor: accent }}
                      className="rounded px-3 py-2.5 text-white flex items-center justify-between"
                    >
                      <span className="text-xs font-bold truncate">
                        {business.businessName || 'Your Business'}
                      </span>
                      <span className="text-[10px] font-mono">INVOICE</span>
                    </div>
                  ) : (
                    <div
                      className={`pb-2 flex items-center justify-between ${
                        tpl.id === 'minimal-clean'
                          ? 'border-b border-slate-300'
                          : 'border-b-2'
                      }`}
                      style={tpl.id !== 'minimal-clean' ? { borderColor: accent } : undefined}
                    >
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {business.businessName || 'Your Business'}
                      </span>
                      <span
                        className="text-[11px] font-extrabold"
                        style={{
                          color: tpl.id === 'minimal-clean' ? '#0F172A' : accent,
                        }}
                      >
                        INVOICE
                      </span>
                    </div>
                  )}

                  <div
                    className={`grid grid-cols-2 gap-3 ${
                      tpl.id === 'modern-split'
                        ? 'bg-white border border-slate-200 rounded p-2'
                        : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="h-1.5 w-12 bg-slate-300 rounded" />
                      <div className="h-1.5 w-20 bg-slate-200 rounded" />
                    </div>
                    <div className="space-y-1">
                      <div className="h-1.5 w-12 bg-slate-300 rounded" />
                      <div className="h-1.5 w-20 bg-slate-200 rounded" />
                    </div>
                  </div>

                  <div className="rounded border border-slate-200 bg-white overflow-hidden">
                    <div
                      className="h-3.5 w-full"
                      style={{
                        backgroundColor:
                          tpl.id === 'minimal-clean' ? '#E2E8F0' : accent,
                      }}
                    />
                    <div className="p-2 space-y-1.5">
                      <div className="h-1.5 w-full bg-slate-100 rounded" />
                      <div className="h-1.5 w-4/5 bg-slate-100 rounded" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {tpl.name}
                  </h3>
                  {isDefault && (
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
                {!isDefault && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdate({ defaultTemplateId: tpl.id }, `Default template set to ${tpl.name}`)
                    }
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                  >
                    Set as Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Invoice</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
