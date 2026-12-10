import React, { useState, useRef, useEffect } from 'react';
import {
  SlidersHorizontal,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Package,
  AlertTriangle,
  Plus,
  ReceiptText,
  ShoppingCart,
  IndianRupee,
  PackagePlus,
  Check,
  RotateCcw,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatCurrency,
  formatDisplayDate,
  isSameDay,
  isSameMonth,
  toISODate,
  getStatusBadgeStyle,
} from '../utils/formatters';

const WIDGET_OPTIONS = [
  { key: 'quickActions', label: 'Quick Action Buttons', description: '+ New Sale Bill, + New Purchase & shortcuts' },
  { key: 'todaysSales', label: "Today's Sales / This Month", description: 'Daily and monthly billing summary' },
  { key: 'totalReceivables', label: 'Total Receivables (തരാനുള്ള തുക)', description: 'Money customers owe you' },
  { key: 'totalPayables', label: 'Total Payables', description: 'Amount to pay suppliers' },
  { key: 'totalStockValue', label: 'Total Stock Value', description: 'Inventory valuation at cost price' },
  { key: 'lowStockCount', label: 'Low Stock Count', description: 'Number of items below alert level' },
  { key: 'lowStockAlerts', label: 'Low Stock Alerts List', description: 'Items needing immediate restock' },
  { key: 'recentTransactions', label: 'Recent Transactions', description: 'Latest sales, purchases & payments' },
];

export default function Dashboard() {
  const {
    data,
    widgets,
    toggleWidget,
    resetWidgets,
    navigateTo,
    openPrintModal,
  } = useApp();

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [salesMode, setSalesMode] = useState('both');
  const popoverRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setCustomizeOpen(false);
      }
    };
    if (customizeOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [customizeOpen]);

  const today = toISODate();
  const todayInvoices = data.salesInvoices.filter((inv) => isSameDay(inv.date, today));
  const monthInvoices = data.salesInvoices.filter((inv) => isSameMonth(inv.date, today));
  const todaySalesTotal = todayInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const monthSalesTotal = monthInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const recentSalesDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - index));
    const isoDate = toISODate(day);
    return {
      date: isoDate,
      label: day.toLocaleDateString('en-IN', { weekday: 'short' }),
      total: data.salesInvoices
        .filter((invoice) => invoice.date === isoDate)
        .reduce((sum, invoice) => sum + invoice.total, 0),
    };
  });
  const recentSalesTotal = recentSalesDays.reduce((sum, day) => sum + day.total, 0);
  const maxDailySales = Math.max(1, ...recentSalesDays.map((day) => day.total));

  const customersWithDues = data.parties.filter((p) => p.type === 'Customer' && p.balance > 0);
  const totalReceivables = customersWithDues.reduce((sum, p) => sum + p.balance, 0);

  const suppliersWithDues = data.parties.filter((p) => p.type === 'Supplier' && p.balance > 0);
  const totalPayables = suppliersWithDues.reduce((sum, p) => sum + p.balance, 0);

  const totalStockValue = data.items.reduce(
    (sum, item) => sum + Math.max(0, item.stock) * item.purchasePrice,
    0
  );
  const lowStockItems = data.items
    .filter((item) => item.stock <= item.minStock)
    .sort((a, b) => a.stock - b.stock);

  const recentFeed = [
    ...data.salesInvoices.map((inv) => ({ ...inv, kind: 'Sale Bill', docType: 'sale' })),
    ...data.purchaseEntries.map((pur) => ({ ...pur, kind: 'Purchase', docType: 'purchase' })),
    ...data.paymentsIn.map((p) => ({
      ...p,
      kind: 'Payment In',
      total: p.amount,
      status: 'Settled',
      docType: 'payment-in',
    })),
  ]
    .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0))
    .slice(0, 6);

  const visibleCount = Object.values(widgets).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Top Bar with Customize Dashboard Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-slate-600">
          Track daily sales, customer receivables, supplier payables, and stock levels in real time.
        </p>

        <div className="relative self-start sm:self-auto" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setCustomizeOpen((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors shadow-sm ${
              customizeOpen
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Customize Dashboard
            <span className="px-1.5 py-0.5 text-[11px] rounded-full bg-slate-100 text-slate-600 font-semibold">
              {visibleCount}/{WIDGET_OPTIONS.length}
            </span>
          </button>

          {customizeOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-lg z-30 p-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Dashboard Widgets</h3>
                  <p className="text-xs text-slate-500">Show or hide summary cards</p>
                </div>
                <button
                  type="button"
                  onClick={resetWidgets}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <RotateCcw className="h-3 w-3" />
                  Default
                </button>
              </div>

              <div className="py-2 space-y-1 max-h-80 overflow-y-auto">
                {WIDGET_OPTIONS.map((w) => {
                  const enabled = Boolean(widgets[w.key]);
                  return (
                    <button
                      key={w.key}
                      type="button"
                      onClick={() => toggleWidget(w.key)}
                      className="w-full flex items-start justify-between gap-3 p-2.5 rounded-lg hover:bg-slate-50 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                          {enabled ? (
                            <Eye className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{w.label}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 pl-5">{w.description}</p>
                      </div>
                      <span
                        className={`mt-0.5 h-5 w-9 rounded-full transition-colors p-0.5 shrink-0 flex items-center ${
                          enabled ? 'bg-blue-600 justify-end' : 'bg-slate-200 justify-start'
                        }`}
                      >
                        <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {visibleCount === 0 && (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <SlidersHorizontal className="h-8 w-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-900">All dashboard widgets are hidden</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Restore defaults or toggle widgets using &ldquo;Customize Dashboard&rdquo;.
          </p>
          <button
            type="button"
            onClick={resetWidgets}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Show Default Widgets
          </button>
        </div>
      )}

      {/* Quick Actions */}
      {widgets.quickActions && (
        <section className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>
              <p className="text-xs text-slate-500">
                Create non-tax sale bills, purchases, or log payments in one click
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigateTo('sales-billing')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" />
                New Sale Bill
              </button>
              <button
                type="button"
                onClick={() => navigateTo('purchase-entry')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" />
                New Purchase
              </button>
              <button
                type="button"
                onClick={() => navigateTo('payment-in')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <IndianRupee className="h-4 w-4" />
                Payment In
              </button>
              <button
                type="button"
                onClick={() => navigateTo('stock-inventory')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                <PackagePlus className="h-4 w-4 text-slate-500" />
                Manage Stock
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Summary Cards Grid */}
      {(widgets.todaysSales ||
        widgets.totalReceivables ||
        widgets.totalPayables ||
        widgets.totalStockValue ||
        widgets.lowStockCount) && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {widgets.todaysSales && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                      Total Sales
                    </p>
                    <p className="text-xs text-slate-400">Today &amp; This Month</p>
                  </div>
                </div>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium">
                  {['both', 'today', 'month'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSalesMode(m)}
                      className={`px-2 py-0.5 rounded-md capitalize ${
                        salesMode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                {salesMode === 'both' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                      <p className="text-[11px] font-medium text-slate-500">Today</p>
                      <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatCurrency(todaySalesTotal)}
                      </p>
                      <p className="text-[11px] text-slate-500">{todayInvoices.length} bills</p>
                    </div>
                    <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-100">
                      <p className="text-[11px] font-medium text-blue-700">This Month</p>
                      <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                        {formatCurrency(monthSalesTotal)}
                      </p>
                      <p className="text-[11px] text-blue-700/80">{monthInvoices.length} bills</p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums">
                      {formatCurrency(salesMode === 'today' ? todaySalesTotal : monthSalesTotal)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {salesMode === 'today' ? todayInvoices.length : monthInvoices.length} non-tax bills
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">Net billing</span>
                <button
                  type="button"
                  onClick={() => navigateTo('sales-list')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Sales Invoices <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {widgets.totalReceivables && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <ArrowDownLeft className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                      Total Receivables
                    </p>
                    <p className="text-xs font-medium text-emerald-700">
                      തരാനുള്ള തുക (To Receive)
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {customersWithDues.length} parties
                </span>
              </div>

              <div className="mt-5">
                <p className="text-3xl font-bold text-slate-900 tabular-nums">
                  {formatCurrency(totalReceivables)}
                </p>
                <p className="text-xs text-slate-500 mt-1.5">Pending from customers</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => navigateTo('payment-in')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  + Collect Payment
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('parties')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Parties <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {widgets.totalPayables && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                    <ArrowUpRight className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                      Total Payables
                    </p>
                    <p className="text-xs text-slate-400">Amount to pay suppliers</p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  {suppliersWithDues.length} suppliers
                </span>
              </div>

              <div className="mt-5">
                <p className="text-3xl font-bold text-slate-900 tabular-nums">
                  {formatCurrency(totalPayables)}
                </p>
                <p className="text-xs text-slate-500 mt-1.5">Pending supplier bills</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => navigateTo('payment-out')}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  + Pay Supplier
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('purchase-entry')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Purchases <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {widgets.totalStockValue && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                    Total Stock Value
                  </p>
                  <p className="text-xs text-slate-400">At purchase cost ({data.items.length} SKUs)</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-4">
                {formatCurrency(totalStockValue)}
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => navigateTo('stock-inventory')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Inventory <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {widgets.lowStockCount && (
            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                    Low Stock Count
                  </p>
                  <p className="text-xs text-slate-400">Items at or below alert limit</p>
                </div>
              </div>
              <p className="text-2xl font-bold text-amber-600 tabular-nums mt-4">
                {lowStockItems.length} {lowStockItems.length === 1 ? 'Item' : 'Items'}
              </p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => navigateTo('stock-inventory')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Review Stock <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {widgets.todaysSales && (
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5">
          <div className="xl:col-span-8 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Sales Trend</h2>
                <p className="text-xs text-slate-500 mt-1">Daily sales for the last seven days</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-slate-900 tabular-nums">
                  {formatCurrency(recentSalesTotal)}
                </p>
                <p className="text-[11px] text-slate-500">Last 7 days</p>
              </div>
            </div>

            <div
              role="img"
              aria-label="Daily sales totals for the last seven days"
              className="mt-5 grid grid-cols-7 gap-2 sm:gap-4 items-end h-40"
            >
              {recentSalesDays.map((day) => (
                <div key={day.date} className="h-full min-w-0 flex flex-col items-center justify-end gap-2">
                  <span className="text-[10px] text-slate-500 tabular-nums truncate max-w-full">
                    {day.total > 0 ? formatCurrency(day.total) : ''}
                  </span>
                  <div className="w-full max-w-10 h-24 flex items-end">
                    <div
                      className="w-full rounded-t-md bg-blue-500 transition-all"
                      style={{
                        height: `${day.total > 0 ? Math.max(8, (day.total / maxDailySales) * 100) : 3}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500">{day.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-4 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-slate-900">Quick Links</h2>
            <p className="text-xs text-slate-500 mt-1">Open common business sections</p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {[
                { label: 'Sales bills', page: 'sales-list', icon: ReceiptText },
                { label: 'Reports', page: 'reports', icon: TrendingUp },
                { label: 'Parties', page: 'parties', icon: ArrowDownLeft },
                { label: 'Inventory', page: 'stock-inventory', icon: Package },
              ].map(({ label, page, icon: Icon }) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => navigateTo(page)}
                  className="min-h-20 flex flex-col items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 text-left hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
                >
                  <Icon className="h-4 w-4 text-blue-600" />
                  <span className="text-xs font-semibold text-slate-700">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Lower Grid: Low Stock Alerts + Recent Transactions */}
      {(widgets.lowStockAlerts || widgets.recentTransactions) && (
        <div
          className={`grid grid-cols-1 gap-5 ${
            widgets.lowStockAlerts && widgets.recentTransactions ? 'lg:grid-cols-12' : ''
          }`}
        >
          {widgets.lowStockAlerts && (
            <section
              className={`bg-white rounded-xl border border-slate-200/80 shadow-sm flex flex-col ${
                widgets.recentTransactions ? 'lg:col-span-5' : ''
              }`}
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Low Stock Alerts</h2>
                    <p className="text-xs text-slate-500">
                      {lowStockItems.length} {lowStockItems.length === 1 ? 'item needs' : 'items need'} restock
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('stock-inventory')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  View All
                </button>
              </div>

              <div className="divide-y divide-slate-100 flex-1">
                {lowStockItems.length === 0 ? (
                  <div className="p-8 text-center">
                    <Check className="h-7 w-7 text-emerald-500 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-800">All items well stocked</p>
                  </div>
                ) : (
                  lowStockItems.map((item) => (
                    <div
                      key={item.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {item.category} · Min: {item.minStock} {item.unit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold tabular-nums border ${
                            item.stock <= 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {item.stock} {item.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateTo('purchase-entry')}
                          className="px-2 py-1 rounded text-xs font-medium text-blue-600 hover:bg-blue-50"
                        >
                          Restock
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {widgets.recentTransactions && (
            <section
              className={`bg-white rounded-xl border border-slate-200/80 shadow-sm flex flex-col ${
                widgets.lowStockAlerts ? 'lg:col-span-7' : ''
              }`}
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Recent Transactions</h2>
                  <p className="text-xs text-slate-500">Latest bills, purchases, and receipts</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('sales-list')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  All Sales
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Ref #</th>
                      <th className="py-2.5 px-4">Party</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                      <th className="py-2.5 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {recentFeed.map((tx) => (
                      <tr
                        key={`${tx.docType}-${tx.id}`}
                        onClick={() => {
                          if (tx.docType === 'sale' || tx.docType === 'purchase') {
                            openPrintModal(tx, tx.kind);
                          }
                        }}
                        className={`hover:bg-slate-50 transition-colors ${
                          tx.docType !== 'payment-in' ? 'cursor-pointer' : ''
                        }`}
                      >
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDisplayDate(tx.date)}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-slate-800 whitespace-nowrap">
                          {tx.id}
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-800 font-medium max-w-[160px] truncate">
                          {tx.partyName}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                            {tx.docType === 'sale' && <ReceiptText className="h-3.5 w-3.5 text-blue-500" />}
                            {tx.docType === 'purchase' && <ShoppingCart className="h-3.5 w-3.5 text-slate-500" />}
                            {tx.docType === 'payment-in' && <IndianRupee className="h-3.5 w-3.5 text-emerald-500" />}
                            {tx.kind}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(tx.total)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeStyle(
                              tx.status
                            )}`}
                          >
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
