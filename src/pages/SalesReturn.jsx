import React from 'react';
import { useApp } from '../context/AppContext';
import TransactionForm from '../components/TransactionForm';
import TransactionTable from '../components/TransactionTable';

export default function SalesReturn() {
  const { data } = useApp();

  return (
    <div className="space-y-6">
      <TransactionForm
        kind="sales-return"
        title="New Sales Return"
        subtitle="Process returned customer items — automatically restores stock & adjusts balance"
        partyType="Customer"
        priceField="salePrice"
        paidLabel="Refund / Credit Adjusted"
        submitLabel="Save Sales Return"
        allowRefNo
      />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-800">Sales Return History</h3>
        <TransactionTable
          records={data.salesReturns}
          partyLabel="Customer"
          docTitle="Sales Return"
          emptyLabel="No sales return entries recorded yet."
        />
      </div>
    </div>
  );
}
