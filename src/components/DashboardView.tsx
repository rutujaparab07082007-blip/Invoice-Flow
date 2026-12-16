import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  DollarSign,
  Download,
  Eye,
  FileText,
  Plus,
  Receipt,
  Users,
} from 'lucide-react';
import {
  BusinessProfile,
  Client,
  Invoice,
  ServiceItem,
  WorkspacePage,
} from '../types/invoice';
import {
  computeDashboardKPIs,
  formatCurrency,
  formatDateShort,
  getEffectiveInvoiceStatus,
} from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  business: BusinessProfile;
  invoices: Invoice[];
  clients: Client[];
  services: ServiceItem[];
  onCreateInvoice: () => void;
  onEditInvoice: (invoice: Invoice) => void;
  onPreviewInvoice: (invoice: Invoice) => void;
  onDownloadPdf: (invoice: Invoice) => void;
  onMarkPaid: (invoice: Invoice) => void;
  onNavigate: (page: WorkspacePage) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  business,
  invoices,
  clients,
  services,
  onCreateInvoice,
  onEditInvoice,
  onPreviewInvoice,
  onDownloadPdf,
  onMarkPaid,
  onNavigate,
}) => {
  const kpis = useMemo(() => computeDashboardKPIs(invoices), [invoices]);
  const currency = business.defaultCurrency;

  // Build 6-month revenue vs collected chart data from actual invoices
  const monthlySeries = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; billed: number; collected: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      months.push({ key, label, billed: 0, collected: 0 });
    }

    for (const inv of invoices) {
      const status = getEffectiveInvoiceStatus(inv);
      if (status === 'draft') continue;
      const monthKey = (inv.issueDate || '').slice(0, 7);
      const slot = months.find((m) => m.key === monthKey);
      if (slot) {
        slot.billed += inv.totalAmount;
        if (status === 'paid') {
          slot.collected += inv.amountPaid > 0 ? inv.amountPaid : inv.totalAmount;
        } else {
          slot.collected += inv.amountPaid;
        }
      }
    }
    return months;
  }, [invoices]);

  const maxChartValue = useMemo(() => {
    const peak = Math.max(...monthlySeries.map((m) => Math.max(m.billed, m.collected)), 0);
    return peak > 0 ? peak : 100;
  }, [monthlySeries]);

  const recentInvoices = invoices.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {business.businessName} Dashboard
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track issued invoices, collected revenue, and overdue balances in real time.
          </p>
        </div>
      </div>

      {/* 4 Required KPI Cards */}
      <section
        aria-label="Financial Overview"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total Invoices
            </p>
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {kpis.totalInvoices}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {kpis.totalInvoices === 0
              ? 'No invoices created yet'
              : `${kpis.paidCount} paid · ${kpis.sentCount} pending · ${kpis.draftCount} drafts`}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total Billed Amount
            </p>
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {formatCurrency(kpis.totalBilledAmount, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Excludes unpublished drafts
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Total Amount Collected
            </p>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {formatCurrency(kpis.totalCollectedAmount, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {kpis.totalBilledAmount > 0
              ? `${kpis.collectionRate}% collection rate`
              : 'Waiting for first payment'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Amount Overdue
            </p>
            <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
            {formatCurrency(kpis.amountOverdue, currency)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {kpis.overdueCount === 0
              ? 'Zero overdue invoices'
              : `${kpis.overdueCount} invoice${kpis.overdueCount > 1 ? 's' : ''} past due date`}
          </p>
        </div>
      </section>

      {/* Main Content Split: Chart + Workspace Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Billing & Collection Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Billing &amp; Collections Overview
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Last 6 months · Billed vs. Collected ({currency})
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
                Billed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                Collected
              </span>
            </div>
          </div>

          {kpis.totalBilledAmount === 0 ? (
            <div className="h-52 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg flex flex-col items-center justify-center text-center px-4 bg-slate-50/50 dark:bg-slate-950/40">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No billing activity recorded yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                Monthly billed and collected bars will populate automatically as soon as you issue
                your first invoice.
              </p>
            </div>
          ) : (
            <div className="h-52 flex items-end justify-between gap-3 pt-4">
              {monthlySeries.map((m) => {
                const billedHeight = Math.max(4, Math.round((m.billed / maxChartValue) * 160));
                const collectedHeight = Math.max(
                  m.collected > 0 ? 4 : 0,
                  Math.round((m.collected / maxChartValue) * 160)
                );
                return (
                  <div key={m.key} className="flex-1 flex flex-col items-center gap-2">
                    <div className="w-full flex items-end justify-center gap-1.5 h-40">
                      <div
                        title={`Billed: ${formatCurrency(m.billed, currency)}`}
                        style={{ height: `${m.billed > 0 ? billedHeight : 2}px` }}
                        className={`w-4 sm:w-5 rounded-t ${
                          m.billed > 0 ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                      <div
                        title={`Collected: ${formatCurrency(m.collected, currency)}`}
                        style={{ height: `${m.collected > 0 ? collectedHeight : 2}px` }}
                        className={`w-4 sm:w-5 rounded-t ${
                          m.collected > 0 ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Workspace Readiness & Quick Links */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Workspace Setup
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Quickly manage your reusable billing records
            </p>

            <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
              <button
                type="button"
                onClick={() => onNavigate('clients')}
                className="w-full py-3 flex items-center justify-between text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/60 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">Clients</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {clients.length === 0
                        ? 'No clients saved yet'
                        : `${clients.length} saved client${clients.length > 1 ? 's' : ''}`}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="w-full py-3 flex items-center justify-between text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/60 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Services Catalog
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {services.length === 0
                        ? 'No services added yet'
                        : `${services.length} billable service${services.length > 1 ? 's' : ''}`}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onCreateInvoice}
            className="mt-6 w-full py-2.5 px-4 bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Invoice</span>
          </button>
        </div>
      </div>

      {/* Recent Invoices Table / Blank Empty State */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Invoices
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Your latest drafts, pending invoices, and completed payments
            </p>
          </div>
          {invoices.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('invoices')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 whitespace-nowrap cursor-pointer"
            >
              View All Invoices
            </button>
          )}
        </div>

        {recentInvoices.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto">
              <Receipt className="w-6 h-6" />
            </div>
            <h4 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              No invoices created yet
            </h4>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Your workspace starts completely clean. Create your first invoice manually, add your
              services, and preview or download it as a PDF.
            </p>
            <button
              type="button"
              onClick={onCreateInvoice}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Invoice</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-6">Invoice #</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {recentInvoices.map((inv) => {
                  const status = getEffectiveInvoiceStatus(inv);
                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-6 font-mono font-medium text-slate-900 dark:text-white whitespace-nowrap">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 dark:text-slate-200">
                        {inv.billTo.name || 'Unnamed Client'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateShort(inv.issueDate)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatDateShort(inv.dueDate)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {formatCurrency(inv.totalAmount, inv.currency)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={status} />
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onPreviewInvoice(inv)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Preview Invoice"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownloadPdf(inv)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            title="Download / Print PDF"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          {status !== 'paid' && status !== 'draft' && (
                            <button
                              type="button"
                              onClick={() => onMarkPaid(inv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-md cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mark Paid
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditInvoice(inv)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
