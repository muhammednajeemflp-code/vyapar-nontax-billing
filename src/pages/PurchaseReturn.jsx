import React from 'react';
import { useApp } from '../context/AppContext';
import TransactionForm from '../components/TransactionForm';
import TransactionTable from '../components/TransactionTable';

export default function PurchaseReturn() {
  const { data } = useApp();

  return (
    <div className="space-y-6">
      <TransactionForm
        kind="purchase-return"
        title="New Purchase Return"
        subtitle="Return defective or excess stock to suppliers — deducts stock & adjusts payable"
        partyType="Supplier"
        priceField="purchasePrice"
        paidLabel="Refund / Credit Adjusted"
        submitLabel="Save Purchase Return"
        allowRefNo
      />

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-800">Purchase Return History</h3>
        <TransactionTable
          records={data.purchaseReturns}
          partyLabel="Supplier"
          docTitle="Purchase Return"
          emptyLabel="No purchase returns recorded yet."
        />
      </div>
    </div>
  );
}
