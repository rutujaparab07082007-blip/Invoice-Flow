import React from 'react';
import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { WorkspacePage } from '../types/invoice';

interface TopBarProps {
  activePage: WorkspacePage;
  businessName: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onCreateInvoice: () => void;
}

const PAGE_TITLES: Record<WorkspacePage, string> = {
  overview: 'Overview',
  invoices: 'Invoices',
  'invoice-editor': 'Invoice Studio',
  clients: 'Clients',
  services: 'Services Catalog',
  templates: 'Templates & Branding',
  settings: 'Workspace Settings',
};

export const TopBar: React.FC<TopBarProps> = ({
  activePage,
  businessName,
  isDark,
  onToggleTheme,
  onOpenMobileMenu,
  onCreateInvoice,
}) => {
  return (
    <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-0 z-30 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
            {businessName}
          </span>
          <span
            className="text-slate-300 dark:text-slate-700 hidden sm:inline"
            aria-hidden="true"
          >
            /
          </span>
          <h1 className="font-semibold text-slate-900 dark:text-white truncate whitespace-nowrap">
            {PAGE_TITLES[activePage]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>

        {activePage !== 'invoice-editor' && (
          <button
            type="button"
            onClick={onCreateInvoice}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Invoice</span>
          </button>
        )}
      </div>
    </header>
  );
};
