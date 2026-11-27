import React, { useState, useMemo, useEffect } from 'react';
import { Download, Printer, Calendar, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatCurrency,
  formatDisplayDate,
  exportToCSV,
  daysAgoISO,
  toISODate,
} from '../utils/formatters';

const TABS = [
  { id: 'sales', label: 'Sales Report' },
  { id: 'purchases', label: 'Purchase Report' },
  { id: 'stock', label: 'Stock Summary' },
  { id: 'low-stock', label: 'Low Stock' },
  { id: 'ledger', label: 'Party Ledger' },
];

export default function Reports() {
  const { data, selectedLedgerPartyId, setSelectedLedgerPartyId } = useApp();
  const [activeTab, setActiveTab] = useState(selectedLedgerPartyId ? 'ledger' : 'sales');
  const [fromDate, setFromDate] = useState(daysAgoISO(30));
  const [toDate, setToDate] = useState(toISODate());

  useEffect(() => {
    if (selectedLedgerPartyId) {
      setActiveTab('ledger');
    } else if (data.parties.length > 0) {
      setSelectedLedgerPartyId(data.parties[0].id);
    }
  }, [selectedLedgerPartyId, data.parties, setSelectedLedgerPartyId]);

  const inRange = (iso) => (!fromDate || iso >= fromDate) && (!toDate || iso <= toDate);

  const salesRows = useMemo(
    () => data.salesInvoices.filter((d) => inRange(d.date)),
    [data.salesInvoices, fromDate, toDate]
  );

  const purchaseRows = useMemo(
    () => data.purchaseEntries.filter((d) => inRange(d.date)),
    [data.purchaseEntries, fromDate, toDate]
  );

  const lowStockRows = useMemo(
    () => data.items.filter((it) => it.stock <= it.minStock),
    [data.items]
  );

  const activeParty = data.parties.find((p) => p.id === selectedLedgerPartyId);

  const ledgerRows = useMemo(() => {
    if (!activeParty) return [];
    const entries = [];
    const isCustomer = activeParty.type === 'Customer';

    if (isCustomer) {
      data.salesInvoices
        .filter((d) => d.partyId === activeParty.id)
        .forEach((d) =>
          entries.push({
            date: d.date,
            ref: d.id,
            particulars: `Sale Bill (${d.items.length} items)`,
            debit: d.total,
            credit: d.paid,
          })
        );
      data.salesReturns
        .filter((d) => d.partyId === activeParty.id)
        .forEach((d) =>
          entries.push({
            date: d.date,
            ref: d.id,
            particulars: 'Sales Return',
            debit: 0,
            credit: d.total,
          })
        );
      data.paymentsIn
        .filter((p) => p.partyId === activeParty.id)
        .forEach((p) =>
          entries.push({
            date: p.date,
            ref: p.id,
            particulars: `Payment In (${p.paymentMode})`,
            debit: 0,
            credit: p.amount,
          })
        );
    } else {
      data.purchaseEntries
        .filter((d) => d.partyId === activeParty.id)
        .forEach((d) =>
          entries.push({
            date: d.date,
            ref: d.id,
            particulars: `Purchase Bill (${d.items.length} items)`,
            debit: d.paid,
            credit: d.total,
          })
        );
      data.purchaseReturns
        .filter((d) => d.partyId === activeParty.id)
        .forEach((d) =>
          entries.push({
            date: d.date,
            ref: d.id,
            particulars: 'Purchase Return',
            debit: d.total,
            credit: 0,
          })
        );
      data.paymentsOut
        .filter((p) => p.partyId === activeParty.id)
        .forEach((p) =>
          entries.push({
            date: p.date,
            ref: p.id,
            particulars: `Payment Out (${p.paymentMode})`,
            debit: p.amount,
            credit: 0,
          })
        );
    }

    entries.sort((a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : 0));

    let running = activeParty.openingBalance || 0;
    return entries.map((e) => {
      running = isCustomer ? running + e.debit - e.credit : running + e.credit - e.debit;
      return { ...e, runningBalance: Math.max(0, running) };
    });
  }, [activeParty, data]);

  const handleExportCSV = () => {
    if (activeTab === 'sales') {
      exportToCSV(
        'sales-report-nontax.csv',
        ['Date', 'Bill No', 'Customer', 'Mode', 'Total', 'Received', 'Balance', 'Status'],
        salesRows.map((r) => [r.date, r.id, r.partyName, r.paymentMode, r.total, r.paid, r.balance, r.status])
      );
    } else if (activeTab === 'purchases') {
      exportToCSV(
        'purchase-report-nontax.csv',
        ['Date', 'Bill No', 'Supplier', 'Mode', 'Total', 'Paid', 'Balance', 'Status'],
        purchaseRows.map((r) => [r.date, r.id, r.partyName, r.paymentMode, r.total, r.paid, r.balance, r.status])
      );
    } else if (activeTab === 'stock' || activeTab === 'low-stock') {
      const rows = activeTab === 'low-stock' ? lowStockRows : data.items;
      exportToCSV(
        `${activeTab}-report.csv`,
        ['Item', 'Category', 'Unit', 'Stock', 'Min Limit', 'Purchase Price', 'Sale Price', 'Stock Value'],
        rows.map((r) => [
          r.name,
          r.category,
          r.unit,
          r.stock,
          r.minStock,
          r.purchasePrice,
          r.salePrice,
          Math.max(0, r.stock) * r.purchasePrice,
        ])
      );
    } else if (activeTab === 'ledger' && activeParty) {
      exportToCSV(
        `ledger-${activeParty.name.toLowerCase().replace(/\s+/g, '-')}.csv`,
        ['Date', 'Ref #', 'Particulars', 'Debit', 'Credit', 'Balance'],
        ledgerRows.map((r) => [r.date, r.ref, r.particulars, r.debit, r.credit, r.runningBalance])
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Report Tabs + Export/Print Controls */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg self-start">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                activeTab === t.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Filters */}
      {(activeTab === 'sales' || activeTab === 'purchases') && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap items-center gap-4 no-print">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Calendar className="h-4 w-4 text-slate-400" />
            <span>From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>To</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            />
          </div>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center gap-3 no-print">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Select Party:
          </label>
          <select
            value={selectedLedgerPartyId || ''}
            onChange={(e) => setSelectedLedgerPartyId(e.target.value)}
            className="w-full sm:max-w-xs px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
          >
            {data.parties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.type})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Printable Report Content */}
      <div id="printable-area" className="space-y-4">
        {(activeTab === 'sales' || activeTab === 'purchases') && (() => {
          const isSales = activeTab === 'sales';
          const rows = isSales ? salesRows : purchaseRows;
          const totalAmt = rows.reduce((s, r) => s + r.total, 0);
          const totalPaid = rows.reduce((s, r) => s + r.paid, 0);
          const totalBal = rows.reduce((s, r) => s + r.balance, 0);

          return (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Total {isSales ? 'Sales' : 'Purchases'} ({rows.length} bills)
                  </p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                    {formatCurrency(totalAmt)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                  <p className="text-xs font-medium text-slate-500">
                    {isSales ? 'Received' : 'Paid'}
                  </p>
                  <p className="text-xl font-bold text-emerald-600 tabular-nums mt-1">
                    {formatCurrency(totalPaid)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                  <p className="text-xs font-medium text-slate-500">Balance Due</p>
                  <p className="text-xl font-bold text-rose-600 tabular-nums mt-1">
                    {formatCurrency(totalBal)}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Bill No</th>
                        <th className="py-3 px-4">{isSales ? 'Customer' : 'Supplier'}</th>
                        <th className="py-3 px-4">Mode</th>
                        <th className="py-3 px-4 text-right">Net Total</th>
                        <th className="py-3 px-4 text-right">Paid</th>
                        <th className="py-3 px-4 text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                            No transactions in the selected date range.
                          </td>
                        </tr>
                      ) : (
                        rows.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                              {formatDisplayDate(r.date)}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                              {r.id}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-900">{r.partyName}</td>
                            <td className="py-3 px-4 text-xs text-slate-600">{r.paymentMode}</td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900">
                              {formatCurrency(r.total)}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-emerald-700">
                              {formatCurrency(r.paid)}
                            </td>
                            <td className="py-3 px-4 text-right tabular-nums text-rose-600">
                              {formatCurrency(r.balance)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          );
        })()}

        {(activeTab === 'stock' || activeTab === 'low-stock') && (() => {
          const rows = activeTab === 'low-stock' ? lowStockRows : data.items;
          const costTotal = rows.reduce((s, i) => s + Math.max(0, i.stock) * i.purchasePrice, 0);
          const saleTotal = rows.reduce((s, i) => s + Math.max(0, i.stock) * i.salePrice, 0);

          return (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                  <p className="text-xs font-medium text-slate-500">Items Listed</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">{rows.length}</p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                  <p className="text-xs font-medium text-slate-500">Cost Stock Value</p>
                  <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                    {formatCurrency(costTotal)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                  <p className="text-xs font-medium text-slate-500">Potential Margin</p>
                  <p className="text-xl font-bold text-emerald-600 tabular-nums mt-1">
                    {formatCurrency(saleTotal - costTotal)}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Item Name</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4 text-right">Stock Qty</th>
                        <th className="py-3 px-4 text-right">Alert Limit</th>
                        <th className="py-3 px-4 text-right">Purchase Rate</th>
                        <th className="py-3 px-4 text-right">Sale Rate</th>
                        <th className="py-3 px-4 text-right">Stock Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {rows.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-medium text-slate-900">{item.name}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{item.category}</td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {item.stock} {item.unit}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-500">
                            {item.minStock} {item.unit}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                            {formatCurrency(item.purchasePrice)}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-900">
                            {formatCurrency(item.salePrice)}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900">
                            {formatCurrency(Math.max(0, item.stock) * item.purchasePrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          );
        })()}

        {activeTab === 'ledger' && activeParty && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <p className="text-xs font-medium text-slate-500">Party</p>
                <p className="text-base font-bold text-slate-900 mt-1">{activeParty.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeParty.type} · {activeParty.phone}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <p className="text-xs font-medium text-slate-500">Opening Balance</p>
                <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                  {formatCurrency(activeParty.openingBalance || 0)}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4">
                <p className="text-xs font-medium text-slate-500">
                  Closing Balance ({activeParty.type === 'Customer' ? 'Receivable' : 'Payable'})
                </p>
                <p
                  className={`text-xl font-bold tabular-nums mt-1 ${
                    activeParty.type === 'Customer' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {formatCurrency(activeParty.balance)}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Ref #</th>
                      <th className="py-3 px-4">Particulars</th>
                      <th className="py-3 px-4 text-right">Debit</th>
                      <th className="py-3 px-4 text-right">Credit</th>
                      <th className="py-3 px-4 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    <tr className="bg-slate-50/40 text-xs text-slate-600">
                      <td className="py-2.5 px-4">-</td>
                      <td className="py-2.5 px-4">OPEN</td>
                      <td className="py-2.5 px-4 font-medium">Opening Balance</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">-</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">-</td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                        {formatCurrency(activeParty.openingBalance || 0)}
                      </td>
                    </tr>
                    {ledgerRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                          <BookOpen className="h-6 w-6 text-slate-300 mx-auto mb-1.5" />
                          No transactions recorded for this party yet.
                        </td>
                      </tr>
                    ) : (
                      ledgerRows.map((row, idx) => (
                        <tr key={`${row.ref}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                            {formatDisplayDate(row.date)}
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold text-slate-800 whitespace-nowrap">
                            {row.ref}
                          </td>
                          <td className="py-3 px-4 text-slate-800">{row.particulars}</td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {row.debit > 0 ? formatCurrency(row.debit) : '-'}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                            {row.credit > 0 ? formatCurrency(row.credit) : '-'}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900">
                            {formatCurrency(row.runningBalance)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
