import React from 'react';
import { Menu, Plus, Search, FileCheck2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NAV_ITEMS } from './Sidebar';

const getPageHeading = (pageId) => {
  for (const item of NAV_ITEMS) {
    if (item.id === pageId) {
      return { section: item.label, title: item.subtitle || 'Overview' };
    }
    if (item.children) {
      const found = item.children.find((c) => c.id === pageId);
      if (found) return { section: item.label, title: found.label };
    }
  }
  return { section: 'Workspace', title: 'Overview' };
};

export default function Navbar({ onOpenMobile }) {
  const { activePage, quickSearch, setQuickSearch, navigateTo } = useApp();
  const { section, title } = getPageHeading(activePage);

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>{section}</span>
            <span>/</span>
            <span className="text-slate-700 font-medium truncate">{title}</span>
          </div>
          <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
            {activePage === 'dashboard' ? 'Business Dashboard' : title}
          </h1>
        </div>
      </div>

      {/* Quick Search + Quick Sale */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative hidden md:block w-56 lg:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Quick search items, parties..."
            className="w-full pl-9 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
          {quickSearch && (
            <button
              type="button"
              onClick={() => setQuickSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          <FileCheck2 className="h-3.5 w-3.5" />
          Non-Tax
        </span>

        <button
          type="button"
          onClick={() => navigateTo('sales-billing')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          Quick Sale
        </button>
      </div>
    </header>
  );
}
