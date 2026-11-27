import React, { useState, useEffect } from 'react';
import {
  Home,
  ReceiptText,
  ShoppingCart,
  Package,
  Users,
  BarChart3,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  X,
  Store,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BUSINESS_INFO } from '../data/mockData';

export const NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: Home,
  },
  {
    id: 'sales-group',
    label: 'Sales',
    icon: ReceiptText,
    children: [
      { id: 'sales-billing', label: 'New Sale Bill' },
      { id: 'sales-list', label: 'Sales Invoices' },
      { id: 'sales-return', label: 'Sales Return' },
      { id: 'payment-in', label: 'Payment In' },
    ],
  },
  {
    id: 'purchase-group',
    label: 'Purchase',
    icon: ShoppingCart,
    children: [
      { id: 'purchase-entry', label: 'Purchase Entry' },
      { id: 'purchase-return', label: 'Purchase Return' },
      { id: 'payment-out', label: 'Payment Out' },
    ],
  },
  {
    id: 'stock-inventory',
    label: 'Stock / Inventory',
    icon: Package,
  },
  {
    id: 'parties',
    label: 'Parties',
    subtitle: 'Customers & Suppliers',
    icon: Users,
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
  },
  {
    id: 'vyapar-import',
    label: 'Vyapar Import',
    subtitle: 'Import CSV data',
    icon: Upload,
  },
];

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { activePage, navigateTo, resetDemoData } = useApp();

  const [expandedGroups, setExpandedGroups] = useState({
    'sales-group': true,
    'purchase-group': false,
  });

  useEffect(() => {
    const parent = NAV_ITEMS.find((item) =>
      item.children?.some((child) => child.id === activePage)
    );
    if (parent) {
      setExpandedGroups((prev) => ({ ...prev, [parent.id]: true }));
    }
  }, [activePage]);

  const toggleGroup = (groupId) => {
    setExpandedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleNavClick = (pageId) => {
    navigateTo(pageId);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">VyaparLite</p>
            <p className="text-[11px] font-medium text-slate-500 truncate">
              {BUSINESS_INFO.name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const hasChildren = Boolean(item.children?.length);
          const isGroupActive =
            hasChildren && item.children.some((c) => c.id === activePage);
          const isDirectActive = !hasChildren && activePage === item.id;
          const isExpanded = Boolean(expandedGroups[item.id]);

          if (!hasChildren) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isDirectActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isDirectActive ? 'text-white' : 'text-slate-500'
                  }`}
                />
                <div className="flex flex-col items-start min-w-0">
                  <span className="truncate">{item.label}</span>
                  {item.subtitle && (
                    <span
                      className={`text-[10px] font-normal truncate ${
                        isDirectActive ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {item.subtitle}
                    </span>
                  )}
                </div>
              </button>
            );
          }

          return (
            <div key={item.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isGroupActive
                    ? 'text-blue-700 bg-blue-50/70'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isGroupActive ? 'text-blue-600' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                )}
              </button>

              {isExpanded && (
                <div className="pl-7 pr-1 py-0.5 space-y-0.5">
                  {item.children.map((child) => {
                    const isChildActive = activePage === child.id;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => handleNavClick(child.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors text-left ${
                          isChildActive
                            ? 'bg-blue-600 text-white font-medium shadow-sm'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                            isChildActive ? 'bg-white' : 'bg-slate-300'
                          }`}
                        />
                        <span className="truncate">{child.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Non-Tax Footer */}
      <div className="p-3 border-t border-slate-100 space-y-2 shrink-0">
        <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/70">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            100% Non-Tax Mode
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            Zero GSTIN, HSN or tax fields
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Sample Data
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:w-64 lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
