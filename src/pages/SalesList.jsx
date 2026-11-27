import React from 'react';
import { Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import TransactionTable from '../components/TransactionTable';
import { formatCurrency } from '../utils/formatters';

export default function SalesList() {
  const { data, navigateTo } = useApp();

  const totalSales = data.salesInvoices.reduce((s, d) => s + d.total, 0);
  const totalReceived = data.salesInvoices.reduce((s, d) => s + d.paid, 0);
  const totalDue = data.salesInvoices.reduce((s, d) => s + d.balance, 0);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Billed</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(totalSales)}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" />
          <div>
            <p className="text-xs font-medium text-slate-500">Collected</p>
            <p className="text-xl font-bold text-emerald-600 tabular-nums">
              {formatCurrency(totalReceived)}
            </p>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" />
          <div>
            <p className="text-xs font-medium text-slate-500">Balance Due</p>
            <p className="text-xl font-bold text-rose-600 tabular-nums">
              {formatCurrency(totalDue)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('sales-billing')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          New Sale Bill
        </button>
      </div>

      <TransactionTable
        records={data.salesInvoices}
        partyLabel="Customer"
        docTitle="Sale Bill"
        emptyLabel="No sales invoices found."
      />
    </div>
  );
}
