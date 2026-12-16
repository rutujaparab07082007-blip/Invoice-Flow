import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, Download, Printer, X } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { ClientsView } from './components/ClientsView';
import { DashboardView } from './components/DashboardView';
import { InvoiceDocument } from './components/InvoiceDocument';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicesView } from './components/InvoicesView';
import { OnboardingWizard } from './components/OnboardingWizard';
import { ServicesView } from './components/ServicesView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TemplatesView } from './components/TemplatesView';
import { TopBar } from './components/TopBar';
import { supabase } from './lib/supabaseClient';
import {
  authService,
  businessService,
  clearLegacyLocalStorage,
  clientService,
  invoiceService,
  serviceCatalogService,
} from './services/storageService';
import {
  BusinessProfile,
  Client,
  Invoice,
  InvoiceStatus,
  InvoiceTemplateId,
  ServiceItem,
  UserAccount,
  WorkspacePage,
} from './types/invoice';
import { downloadInvoicePdf } from './utils/pdfExport';

const THEME_STORAGE_KEY = 'ledgely_v1_theme';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [activePage, setActivePage] = useState<WorkspacePage>('overview');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [templateOverride, setTemplateOverride] = useState<InvoiceTemplateId | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [printJob, setPrintJob] = useState<{ invoice: Invoice; nonce: number } | null>(null);
  const [pdfToast, setPdfToast] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota issues
    }
  }, [isDark]);

  // Execute window.print() cleanly after React commits printJob DOM
  useEffect(() => {
    if (!printJob) return;
    const originalTitle = document.title;
    document.title = `Invoice-${printJob.invoice.invoiceNumber}`;

    const restoreTitle = () => {
      document.title = originalTitle;
    };
    window.addEventListener('afterprint', restoreTitle, { once: true });

    const timer = window.setTimeout(() => {
      window.print();
    }, 60);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', restoreTitle);
      document.title = originalTitle;
    };
  }, [printJob]);

  const resetWorkspaceState = useCallback(() => {
    setBusiness(null);
    setClients([]);
    setServices([]);
    setInvoices([]);
    setEditingInvoice(null);
    setTemplateOverride(null);
    setPreviewInvoice(null);
    setWorkspaceError(null);
  }, []);

  const loadWorkspaceData = useCallback(async (userId: string) => {
    setWorkspaceError(null);
    const [biz, cli, srv, inv] = await Promise.all([
      businessService.getByUserId(userId),
      clientService.list(userId),
      serviceCatalogService.list(userId),
      invoiceService.list(userId),
    ]);
    setBusiness(biz);
    setClients(cli.filter((c) => c.userId === userId));
    setServices(srv.filter((s) => s.userId === userId));
    setInvoices(inv.filter((i) => i.userId === userId));
  }, []);

  useEffect(() => {
    let active = true;
    clearLegacyLocalStorage();

    (async () => {
      try {
        const sessionUser = await authService.getCurrentSessionUser();
        if (!active) return;
        if (sessionUser) {
          setUser(sessionUser);
          if (sessionUser.onboardingCompleted) {
            try {
              await loadWorkspaceData(sessionUser.id);
            } catch (err) {
              if (active) {
                setWorkspaceError(
                  err instanceof Error
                    ? err.message
                    : 'Could not load your saved workspace from Supabase.'
                );
              }
            }
          }
        }
      } catch {
        // Ignore boot session error and fall back to AuthScreen
      } finally {
        if (active) setBooting(false);
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        resetWorkspaceState();
        setActivePage('overview');
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadWorkspaceData, resetWorkspaceState]);

  const handleAuthenticated = async (authedUser: UserAccount) => {
    resetWorkspaceState();
    setActivePage('overview');
    if (authedUser.onboardingCompleted) {
      setWorkspaceLoading(true);
      try {
        await loadWorkspaceData(authedUser.id);
        setUser(authedUser);
      } finally {
        setWorkspaceLoading(false);
      }
    } else {
      setUser(authedUser);
    }
  };

  const handleOnboardingCompleted = async (
    updatedUser: UserAccount,
    savedBusiness: BusinessProfile
  ) => {
    setUser(updatedUser);
    setBusiness(savedBusiness);
    await loadWorkspaceData(updatedUser.id);
    setActivePage('overview');
  };

  const handleSignOut = async () => {
    try {
      await authService.signOut();
    } finally {
      setUser(null);
      resetWorkspaceState();
      setActivePage('overview');
    }
  };

  const handleCreateInvoice = (tplOverride?: InvoiceTemplateId) => {
    setEditingInvoice(null);
    setTemplateOverride(tplOverride || null);
    setActivePage('invoice-editor');
  };

  const handleEditInvoice = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setTemplateOverride(null);
    setActivePage('invoice-editor');
  };

  const handleSaveInvoice = async (
    payload: Omit<Invoice, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<Invoice> => {
    if (!user) throw new Error('Not authenticated');
    const { invoice: saved, isNew } = await invoiceService.save(user.id, payload);
    if (isNew) {
      await businessService.incrementInvoiceNumber(user.id);
      const updatedBiz = await businessService.getByUserId(user.id);
      if (updatedBiz) setBusiness(updatedBiz);
    }
    const updatedList = await invoiceService.list(user.id);
    setInvoices(updatedList);
    setEditingInvoice(null);
    setTemplateOverride(null);
    setActivePage('invoices');
    return saved;
  };

  const handleUpdateInvoiceStatus = async (invoice: Invoice, status: InvoiceStatus) => {
    if (!user) return;
    await invoiceService.save(user.id, {
      ...invoice,
      status,
      amountPaid: status === 'paid' ? invoice.totalAmount : 0,
    });
    setInvoices(await invoiceService.list(user.id));
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    if (!user) return;
    await invoiceService.remove(user.id, invoiceId);
    setInvoices(await invoiceService.list(user.id));
  };

  const handleSaveClient = async (
    client: Omit<Client, 'id' | 'userId' | 'createdAt'> & { id?: string }
  ): Promise<Client> => {
    if (!user) throw new Error('Not authenticated');
    const saved = await clientService.save(user.id, client);
    setClients(await clientService.list(user.id));
    return saved;
  };

  const handleDeleteClient = async (clientId: string) => {
    if (!user) return;
    await clientService.remove(user.id, clientId);
    setClients(await clientService.list(user.id));
  };

  const handleSaveService = async (
    service: Omit<ServiceItem, 'id' | 'userId' | 'createdAt'> & { id?: string }
  ): Promise<ServiceItem> => {
    if (!user) throw new Error('Not authenticated');
    const saved = await serviceCatalogService.save(user.id, service);
    setServices(await serviceCatalogService.list(user.id));
    return saved;
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!user) return;
    await serviceCatalogService.remove(user.id, serviceId);
    setServices(await serviceCatalogService.list(user.id));
  };

  const handleUpdateBusinessDefaults = async (patch: Partial<BusinessProfile>) => {
    if (!user || !business) return;
    const updated = await businessService.upsert(user.id, {
      ...business,
      ...patch,
    });
    setBusiness(updated);
  };

  const handleSaveSettings = async (
    userPatch: Partial<Pick<UserAccount, 'fullName' | 'roleTitle' | 'phone'>>,
    businessData: Omit<BusinessProfile, 'id' | 'userId'>
  ) => {
    if (!user) return;
    const updatedUser = await authService.updateUser(user.id, userPatch);
    const updatedBiz = await businessService.upsert(user.id, businessData);
    setUser(updatedUser);
    setBusiness(updatedBiz);
  };

  const handleDownloadPdf = async (invoice: Invoice) => {
    try {
      const filename = await downloadInvoicePdf(invoice);
      setPdfToast(`Downloaded ${filename}`);
      window.setTimeout(() => setPdfToast(null), 3000);
    } catch {
      // Fallback to native browser print dialog if blob download is blocked
      setPrintJob({ invoice, nonce: Date.now() });
    }
  };

  const handlePrintInvoice = (invoice: Invoice) => {
    setPrintJob({ invoice, nonce: Date.now() });
  };

  const userClients = useMemo(
    () => (user ? clients.filter((c) => c.userId === user.id) : []),
    [clients, user]
  );
  const userServices = useMemo(
    () => (user ? services.filter((s) => s.userId === user.id) : []),
    [services, user]
  );
  const userInvoices = useMemo(
    () => (user ? invoices.filter((i) => i.userId === user.id) : []),
    [invoices, user]
  );

  if (booting || workspaceLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onAuthenticated={handleAuthenticated}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />
    );
  }

  if (workspaceError) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-start gap-3 text-red-600 dark:text-red-400">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Unable to load your Supabase workspace
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{workspaceError}</p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={async () => {
                setWorkspaceLoading(true);
                try {
                  await loadWorkspaceData(user.id);
                } catch (err) {
                  setWorkspaceError(
                    err instanceof Error ? err.message : 'Unable to load workspace.'
                  );
                } finally {
                  setWorkspaceLoading(false);
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!user.onboardingCompleted || !business) {
    return (
      <OnboardingWizard
        user={user}
        onCompleted={handleOnboardingCompleted}
        onSignOut={handleSignOut}
      />
    );
  }

  const effectiveBusinessForEditor: BusinessProfile = templateOverride
    ? { ...business, defaultTemplateId: templateOverride }
    : business;

  return (
    <>
      {/* Main Interactive SaaS Shell (hidden during @media print) */}
      <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 no-print">
        <Sidebar
          activePage={activePage}
          onNavigate={(page) => {
            setEditingInvoice(null);
            setTemplateOverride(null);
            setActivePage(page);
          }}
          user={user}
          business={business}
          onSignOut={handleSignOut}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar
            activePage={activePage}
            businessName={business.businessName}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onCreateInvoice={() => handleCreateInvoice()}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {activePage === 'overview' && (
              <DashboardView
                business={business}
                invoices={userInvoices}
                clients={userClients}
                services={userServices}
                onCreateInvoice={() => handleCreateInvoice()}
                onEditInvoice={handleEditInvoice}
                onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
                onDownloadPdf={handleDownloadPdf}
                onMarkPaid={(inv) => handleUpdateInvoiceStatus(inv, 'paid')}
                onNavigate={(p) => setActivePage(p)}
              />
            )}

            {activePage === 'invoices' && (
              <InvoicesView
                invoices={userInvoices}
                onCreateInvoice={() => handleCreateInvoice()}
                onEditInvoice={handleEditInvoice}
                onPreviewInvoice={(inv) => setPreviewInvoice(inv)}
                onDownloadPdf={handleDownloadPdf}
                onUpdateStatus={handleUpdateInvoiceStatus}
                onDeleteInvoice={handleDeleteInvoice}
              />
            )}

            {activePage === 'invoice-editor' && (
              <InvoiceEditor
                key={`${user.id}-${editingInvoice?.id || 'new'}-${templateOverride || 'default'}`}
                business={effectiveBusinessForEditor}
                clients={userClients}
                services={userServices}
                initialInvoice={editingInvoice}
                onSave={handleSaveInvoice}
                onSaveClientFromInvoice={async (c) => handleSaveClient(c)}
                onSaveServiceFromInvoice={async (s) => handleSaveService(s)}
                onCancel={() => {
                  setEditingInvoice(null);
                  setTemplateOverride(null);
                  setActivePage('invoices');
                }}
                onDownloadPdf={handleDownloadPdf}
              />
            )}

            {activePage === 'clients' && (
              <ClientsView
                clients={userClients}
                invoices={userInvoices}
                defaultCurrency={business.defaultCurrency}
                onSaveClient={async (c) => {
                  await handleSaveClient(c);
                }}
                onDeleteClient={handleDeleteClient}
              />
            )}

            {activePage === 'services' && (
              <ServicesView
                services={userServices}
                defaultCurrency={business.defaultCurrency}
                onSaveService={async (s) => {
                  await handleSaveService(s);
                }}
                onDeleteService={handleDeleteService}
              />
            )}

            {activePage === 'templates' && (
              <TemplatesView
                business={business}
                onUpdateDefaults={handleUpdateBusinessDefaults}
                onUseTemplate={(tplId) => handleCreateInvoice(tplId)}
              />
            )}

            {activePage === 'settings' && (
              <SettingsView
                user={user}
                business={business}
                onSaveProfile={handleSaveSettings}
              />
            )}
          </main>
        </div>
      </div>

      {/* Global PDF Download Toast */}
      {pdfToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 bg-slate-900 dark:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-lg no-print">
          <Check className="w-4 h-4 text-emerald-400 dark:text-white shrink-0" />
          <span>{pdfToast}</span>
        </div>
      )}

      {/* Global Invoice Preview Modal */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 no-print">
          <div className="bg-slate-100 dark:bg-slate-900 rounded-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="bg-white dark:bg-slate-900 px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Invoice {previewInvoice.invoiceNumber}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintInvoice(previewInvoice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(previewInvoice)}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-8 overflow-y-auto flex-1">
              <InvoiceDocument invoice={previewInvoice} />
            </div>
          </div>
        </div>
      )}

      {/* Print-Only Portal for Clean PDF Generation */}
      {printJob && (
        <div className="hidden print-only-container">
          <InvoiceDocument invoice={printJob.invoice} />
        </div>
      )}
    </>
  );
}
