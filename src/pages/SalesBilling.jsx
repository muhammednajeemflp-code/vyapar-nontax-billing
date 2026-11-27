import React from 'react';
import { ArrowRight } from 'lucide-react';
import TransactionForm from '../components/TransactionForm';
import { useApp } from '../context/AppContext';

export default function SalesBilling() {
  const { navigateTo } = useApp();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500">
          Creating a sale automatically deducts item stock and updates customer receivables.
        </p>
        <button
          type="button"
          onClick={() => navigateTo('sales-list')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          View Past Invoices <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <TransactionForm
        kind="sale"
        title="New Sale Invoice"
        subtitle="Select customer, add items, apply optional discount, and record payment"
        partyType="Customer"
        priceField="salePrice"
        paidLabel="Amount Received"
        submitLabel="Save Sale Bill"
      />
    </div>
  );
}
