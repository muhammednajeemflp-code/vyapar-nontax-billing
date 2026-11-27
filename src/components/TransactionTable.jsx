import React, { useState, useMemo } from 'react';
import { Search, Eye, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDisplayDate, getStatusBadgeStyle } from '../utils/formatters';

/**
 * Shared searchable & filterable list table for Sales, Purchases, and Returns.
 */
export default function TransactionTable({
  records,
  partyLabel,
  docTitle,
  emptyLabel,
}) {
  const { openPrintModal, quickSearch } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const combinedQuery = (search || quickSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return records.filter((doc) => {
      const matchesQuery =
        !combinedQuery ||
        doc.id.toLowerCase().includes(combinedQuery) ||
        doc.partyName.toLowerCase().includes(combinedQuery);
      const matchesStatus = statusFilter === 'All' || doc.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [records, combinedQuery, statusFilter]);

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search bill # or ${partyLabel.toLowerCase()}...`}
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
          {['All', 'Paid', 'Partial', 'Unpaid', 'Settled'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Bill No</th>
              <th className="py-3 px-4">{partyLabel}</th>
              <th className="py-3 px-4">Items</th>
              <th className="py-3 px-4">Mode</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4 text-right">Balance</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-500">
                  <FileText className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-700">{emptyLabel}</p>
                </td>
              </tr>
            ) : (
              filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {formatDisplayDate(doc.date)}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                    {doc.id}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900">
                    {doc.partyName}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {doc.items?.length || 0} {doc.items?.length === 1 ? 'item' : 'items'}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {doc.paymentMode}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(doc.total)}
                  </td>
                  <td className="py-3 px-4 text-right font-medium tabular-nums whitespace-nowrap text-slate-700">
                    {formatCurrency(doc.balance)}
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeStyle(
                        doc.status
                      )}`}
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openPrintModal(doc, docTitle)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-blue-600 hover:bg-blue-50 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View / Print
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
