import React, { useState, useMemo } from 'react';
import { Plus, Search, IndianRupee, X, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDisplayDate, toISODate } from '../utils/formatters';

/**
 * Shared payment recording & history component for PaymentIn and PaymentOut pages.
 */
export default function PaymentVoucherView({ direction }) {
  const { data, recordPayment, quickSearch } = useApp();
  const isIn = direction === 'in';
  const partyType = isIn ? 'Customer' : 'Supplier';
  const payments = isIn ? data.paymentsIn : data.paymentsOut;
  const title = isIn ? 'Payment In' : 'Payment Out';
  const subtitle = isIn
    ? 'Record payments received from customers (തരാനുള്ള തുക settlement)'
    : 'Record payments made to suppliers against purchase dues';

  const eligibleParties = useMemo(
    () => data.parties.filter((p) => p.type === partyType),
    [data.parties, partyType]
  );

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [partyId, setPartyId] = useState('');
  const [date, setDate] = useState(toISODate());
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const openModal = () => {
    const defaultParty =
      eligibleParties.find((p) => p.balance > 0) || eligibleParties[0];
    setPartyId(defaultParty?.id || '');
    setDate(toISODate());
    setAmount(defaultParty?.balance > 0 ? String(defaultParty.balance) : '');
    setPaymentMode('UPI');
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const q = (search || quickSearch).trim().toLowerCase();
  const filtered = useMemo(
    () =>
      payments.filter(
        (p) =>
          !q ||
          p.id.toLowerCase().includes(q) ||
          p.partyName.toLowerCase().includes(q) ||
          (p.notes || '').toLowerCase().includes(q)
      ),
    [payments, q]
  );

  const totalAmount = filtered.reduce((sum, p) => sum + p.amount, 0);
  const selectedParty = eligibleParties.find((p) => p.id === partyId);

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!partyId) {
      setError(`Please select a ${partyType.toLowerCase()}.`);
      return;
    }
    if (!num || num <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }

    recordPayment(direction, {
      date,
      partyId,
      partyName: selectedParty?.name || 'Unknown',
      amount: num,
      paymentMode,
      notes: notes.trim(),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Total {isIn ? 'Received' : 'Paid Out'}
          </p>
          <p
            className={`text-2xl font-bold tabular-nums ${
              isIn ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {formatCurrency(totalAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white transition-colors shadow-sm shrink-0 ${
            isIn ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-900 hover:bg-slate-800'
          }`}
        >
          <Plus className="h-4 w-4" />
          Record {title}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <div className="relative max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search receipt # or ${partyType.toLowerCase()}...`}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Voucher #</th>
                <th className="py-3 px-4">{partyType}</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <IndianRupee className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">
                      No payment entries recorded yet
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDisplayDate(p.date)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {p.id}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {p.partyName}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {p.paymentMode}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {p.notes || '-'}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-bold tabular-nums whitespace-nowrap ${
                        isIn ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {formatCurrency(p.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Record {title}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {partyType} *
                </label>
                <select
                  value={partyId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setPartyId(nextId);
                    const found = eligibleParties.find((p) => p.id === nextId);
                    if (found && found.balance > 0) setAmount(String(found.balance));
                  }}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                >
                  {eligibleParties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Due: {formatCurrency(p.balance)})
                    </option>
                  ))}
                </select>
                {selectedParty && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Current {isIn ? 'Receivable (തരാനുള്ള തുക)' : 'Payable'}:{' '}
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(selectedParty.balance)}
                    </span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reference number or remarks..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
