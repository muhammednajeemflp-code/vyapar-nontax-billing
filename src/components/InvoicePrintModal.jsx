import React from 'react';
import { X, Printer } from 'lucide-react';
import { BUSINESS_INFO } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDisplayDate, getStatusBadgeStyle } from '../utils/formatters';

export default function InvoicePrintModal() {
  const { printState, closePrintModal, data } = useApp();
  if (!printState) return null;

  const { doc, title } = printState;
  const party = data.parties.find((p) => p.id === doc.partyId);
  const subtotal = (doc.items || []).reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]">
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between no-print">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              {title} · {doc.id}
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeStyle(
                doc.status
              )}`}
            >
              {doc.status}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={closePrintModal}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Close print preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Clean Non-Tax Printable Layout */}
        <div id="printable-area" className="p-6 overflow-y-auto space-y-5 text-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{BUSINESS_INFO.name}</h2>
              <p className="text-xs text-slate-500">{BUSINESS_INFO.tagline}</p>
              <p className="text-xs text-slate-600 mt-1">{BUSINESS_INFO.address}</p>
              <p className="text-xs text-slate-600">Phone: {BUSINESS_INFO.phone}</p>
            </div>
            <div className="sm:text-right">
              <span className="inline-block px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold uppercase tracking-wider">
                {title} · Non-Tax
              </span>
              <p className="text-sm font-bold text-slate-900 mt-2">#{doc.id}</p>
              <p className="text-xs text-slate-500">
                Date: {formatDisplayDate(doc.date)}
              </p>
              {doc.refNo && (
                <p className="text-xs text-slate-500">Ref Bill: {doc.refNo}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-lg p-3.5 border border-slate-100">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Party Details
              </p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {doc.partyName}
              </p>
              {party?.phone && party.phone !== '-' && (
                <p className="text-xs text-slate-600">Phone: {party.phone}</p>
              )}
              {party?.address && (
                <p className="text-xs text-slate-500">{party.address}</p>
              )}
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Payment Mode
              </p>
              <p className="text-sm font-medium text-slate-800 mt-0.5">
                {doc.paymentMode || 'Cash'}
              </p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Item Name</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Rate</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {(doc.items || []).map((item, idx) => (
                  <tr key={`${item.itemId}-${idx}`}>
                    <td className="py-2.5 px-3 text-xs text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {item.qty} {item.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-slate-700">
                      {formatCurrency(item.rate)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(item.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:justify-between gap-4 pt-1">
            <div className="text-xs text-slate-500 max-w-xs">
              {doc.notes ? (
                <>
                  <p className="font-semibold text-slate-700">Notes:</p>
                  <p className="mt-0.5">{doc.notes}</p>
                </>
              ) : (
                <p className="italic">Thank you for your business.</p>
              )}
            </div>

            <div className="w-full sm:w-64 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              {Number(doc.discount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatCurrency(doc.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Net Total</span>
                <span className="tabular-nums">{formatCurrency(doc.total)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600">
                <span>Paid / Adjusted</span>
                <span className="tabular-nums">{formatCurrency(doc.paid)}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-rose-600">
                <span>Balance Due</span>
                <span className="tabular-nums">{formatCurrency(doc.balance)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
