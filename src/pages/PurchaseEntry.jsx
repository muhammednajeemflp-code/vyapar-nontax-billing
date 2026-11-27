import React from 'react';
import { useApp } from '../context/AppContext';
import TransactionForm from '../components/TransactionForm';
import TransactionTable from '../components/TransactionTable';

export default function PurchaseEntry() {
  const { data } = useApp();

  return (
    <div className="space-y-6">
      <TransactionForm
        kind="purchase"
        title="New Purchase Entry"
        subtitle="Record supplier purchase bills — automatically increases stock & updates payables"
        partyType="Supplier"
        priceField="purchasePrice"
        paidLabel="Amount Paid"
        submitLabel="Save Purchase Bill"
      />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-800">Purchase Bills History</h3>
        <TransactionTable
          records={data.purchaseEntries}
          partyLabel="Supplier"
          docTitle="Purchase Bill"
          emptyLabel="No purchase bills recorded yet."
        />
      </div>
    </div>
  );
}
