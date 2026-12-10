import React, { useState, useMemo, useRef } from 'react';
import { Plus, Trash2, Search, CheckCircle2, Printer, CreditCard, Banknote } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, toISODate } from '../utils/formatters';

/**
 * Shared non-tax line-item billing/return builder used across
 * SalesBilling, SalesReturn, PurchaseEntry, and PurchaseReturn.
 * Layout modelled after Vyapar's sale bill UI.
 */
export default function TransactionForm({
  kind,            // 'sale' | 'sales-return' | 'purchase' | 'purchase-return'
  title,
  subtitle,
  partyType,       // 'Customer' | 'Supplier'
  priceField,      // 'salePrice' | 'purchasePrice'
  paidLabel,
  submitLabel,
  allowRefNo = false,
  onSuccess,
}) {
  const { data, createTransactionDoc, openPrintModal } = useApp();
  const isReturn = kind.includes('return');
  const isSale   = kind === 'sale';

  const eligibleParties = useMemo(
    () => data.parties.filter((p) => p.type === partyType),
    [data.parties, partyType]
  );

  /* ── header state ─────────────────────────────────────── */
  const [partyId,      setPartyId]      = useState(eligibleParties[0]?.id || '');
  const [billingName,  setBillingName]  = useState('');
  const [phone,        setPhone]        = useState('');
  const [date,         setDate]         = useState(toISODate());
  const [refNo,        setRefNo]        = useState('');
  const [paymentMode,  setPaymentMode]  = useState(isReturn ? 'Credit Adjust' : 'Cash');
  const [isCreditMode, setIsCreditMode] = useState(false); // Credit / Cash toggle
  const [itemSearch,   setItemSearch]   = useState('');
  const [activeItemRow, setActiveItemRow] = useState(null);
  const itemInputRefs = useRef([]);
  const [discount,     setDiscount]     = useState(0);
  const [discountPct,  setDiscountPct]  = useState(0);
  const [paidAmount,   setPaidAmount]   = useState('');
  const [notes,        setNotes]        = useState('');
  const [error,        setError]        = useState('');

  /* ── line items ───────────────────────────────────────── */
  const [lineItems, setLineItems] = useState(() => [emptyRow(), emptyRow()]);

  function emptyRow() {
    return {
      itemId: '',
      name: '',
      location: 'Main',
      unit: 'Pcs',
      qty: '',
      rate: '',
      discPct: 0,
      amount: 0,
    };
  }

  /* ── item search ──────────────────────────────────────── */
  const matchingCatalogItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return [];
    return data.items
      .filter((it) => it.name.toLowerCase().includes(q) || it.category?.toLowerCase().includes(q))
      .slice(0, 8);
  }, [data.items, itemSearch]);

  /* ── totals ───────────────────────────────────────────── */
  const subtotal   = lineItems.reduce((s, li) => s + Number(li.amount || 0), 0);
  const discAmt    = Math.max(0, discountPct > 0 ? (subtotal * discountPct) / 100 : Number(discount) || 0);
  const netTotal   = Math.max(0, subtotal - discAmt);
  const numericPaid =
    paidAmount === '' ? netTotal : Math.min(netTotal, Math.max(0, Number(paidAmount) || 0));
  const balanceDue  = Math.max(0, netTotal - numericPaid);

  /* ── handlers ─────────────────────────────────────────── */
  const applyItemToRow = (row, item) => {
    const qty = Number(row.qty) > 0 ? Number(row.qty) : 1;
    const rate = Number(item[priceField]) || 0;
    const discPct = Math.min(100, Math.max(0, Number(row.discPct) || 0));
    const gross = qty * rate;
    const amount = gross - (gross * discPct) / 100;
    return {
      ...row,
      itemId: item.id,
      name: item.name,
      location: row.location || 'Main',
      unit: item.unit || 'Pcs',
      qty,
      rate,
      discPct,
      amount,
    };
  };

  const selectItemForRow = (index, item, advance = false) => {
    setLineItems((prev) => {
      const next = prev.map((row, rowIndex) =>
        rowIndex === index ? applyItemToRow(row, item) : row
      );
      const nextRow = next[index + 1];
      if (advance && (!nextRow || nextRow.itemId || nextRow.name.trim())) {
        next.splice(index + 1, 0, emptyRow());
      }
      return next;
    });
    setItemSearch('');
    setActiveItemRow(null);
    if (advance) {
      setTimeout(() => itemInputRefs.current[index + 1]?.focus(), 0);
    }
  };

  const addBlankRow = () =>
    setLineItems((prev) => [...prev, emptyRow()]);

  const handleItemKeyDown = (e, index) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    const query = itemSearch.trim().toLowerCase();
    if (!query) return;

    const item =
      matchingCatalogItems.find((candidate) => candidate.name.toLowerCase() === query) ||
      matchingCatalogItems[0];
    if (item) selectItemForRow(index, item, true);
  };

  const updateRow = (index, field, value) => {
    setLineItems((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (field === 'itemId') {
          const found = data.items.find((it) => it.id === value);
          if (!found) return { ...row, itemId: value };
          const rate = found[priceField];
          const qty  = Number(row.qty) || 1;
          const disc = Number(row.discPct || 0);
          const base = qty * rate;
          return { ...row, itemId: found.id, name: found.name, unit: found.unit, rate, qty, amount: base - (base * disc) / 100 };
        }
        const next = { ...row, [field]: value };
        const qty  = Math.max(0, Number(next.qty)  || 0);
        const rate = Math.max(0, Number(next.rate) || 0);
        const disc = Math.min(100, Math.max(0, Number(next.discPct) || 0));
        const base = qty * rate;
        next.amount = base - (base * disc) / 100;
        return next;
      })
    );
  };

  const removeRow = (index) =>
    setLineItems((prev) => prev.filter((_, idx) => idx !== index));

  const handleSubmit = (e, shouldPrint = false) => {
    e.preventDefault();
    setError('');
    if (!partyId) { setError(`Please select a ${partyType.toLowerCase()}.`); return; }
    const validLines = lineItems.filter((li) => li.itemId && Number(li.qty) > 0);
    if (validLines.length === 0) { setError('Add at least one item with quantity > 0.'); return; }

    const party  = eligibleParties.find((p) => p.id === partyId);
    const status = balanceDue === 0
      ? (isReturn ? 'Settled' : 'Paid')
      : numericPaid === 0 ? 'Unpaid' : 'Partial';

    const created = createTransactionDoc(kind, {
      date,
      partyId,
      partyName:   party?.name || billingName || 'Unknown',
      billingName: billingName.trim() || undefined,
      phone:       phone.trim() || undefined,
      refNo:       refNo.trim() || undefined,
      items: validLines.map((li) => ({
        itemId: li.itemId, name: li.name, unit: li.unit,
        location: li.location,
        qty:    Number(li.qty),
        rate:   Number(li.rate),
        discPct: Number(li.discPct || 0),
        amount: Number(li.amount),
      })),
      discount: discAmt,
      total:    netTotal,
      paid:     numericPaid,
      balance:  balanceDue,
      paymentMode: isCreditMode ? 'Credit' : paymentMode,
      status,
      notes: notes.trim(),
    });

    // Reset
    setDiscount(0); setDiscountPct(0); setPaidAmount(''); setNotes(''); setRefNo('');
    setBillingName(''); setPhone('');
    setItemSearch('');
    setActiveItemRow(null);
    setLineItems([emptyRow(), emptyRow()]);

    if (shouldPrint && created) openPrintModal(created, title);
    if (onSuccess) onSuccess(created);
  };

  /* ── render ───────────────────────────────────────────── */
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">

      {/* ── Top bar: Credit / Cash toggle + title ── */}
      <div className="flex items-center justify-between gap-3 px-5 py-3 bg-slate-50 border-b border-slate-200">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        {isSale && (
          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-full px-1 py-1 shadow-sm">
            <button
              type="button"
              onClick={() => setIsCreditMode(true)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                isCreditMode ? 'bg-orange-500 text-white shadow' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" /> Credit
            </button>
            <button
              type="button"
              onClick={() => setIsCreditMode(false)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                !isCreditMode ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Banknote className="h-3.5 w-3.5" /> Cash
            </button>
          </div>
        )}
        <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
          No GST · Non-Tax
        </span>
      </div>

      <form onSubmit={(e) => handleSubmit(e, false)} className="p-5 space-y-5">
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* ── Customer / Billing header row ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Party dropdown */}
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">Search by {partyType} *</label>
            <select
              value={partyId}
              onChange={(e) => setPartyId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            >
              <option value="">-- Select {partyType} --</option>
              {eligibleParties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Billing Name */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Billing Name (Optional)</label>
            <input
              type="text"
              value={billingName}
              onChange={(e) => setBillingName(e.target.value)}
              placeholder="Billing Name"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Phone No.</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone No."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Invoice Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* ── Second row: Payment mode + Reference ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 max-w-2xl gap-3">
          {!isCreditMode && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
                {isReturn && <option value="Credit Adjust">Credit Adjust</option>}
              </select>
            </div>
          )}

          {allowRefNo && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Original Bill Ref</label>
              <input
                type="text"
                value={refNo}
                onChange={(e) => setRefNo(e.target.value)}
                placeholder="e.g. INV-1003"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          )}
        </div>

        {/* ── Line items ── */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Items</span>
            <button
              type="button"
              onClick={addBlankRow}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <Plus className="h-3.5 w-3.5" /> ADD ROW
            </button>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-2 w-10 text-center">#</th>
                  <th className="py-2.5 px-3 min-w-[240px]">ITEM</th>
                  <th className="py-2.5 px-3 w-28">LOCATION</th>
                  <th className="py-2.5 px-3 w-20 text-right">QTY</th>
                  <th className="py-2.5 px-3 w-24">UNIT</th>
                  <th className="py-2.5 px-3 w-32 text-right">PRICE/UNIT</th>
                  <th className="py-2.5 px-3 w-20 text-center">DISC %</th>
                  <th className="py-2.5 px-3 w-32 text-right">AMOUNT</th>
                  <th className="py-2.5 px-2 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {lineItems.map((row, idx) => (
                  <tr key={idx} className={`${idx === 0 ? 'bg-blue-50/50' : 'bg-white'} hover:bg-blue-50/30 transition-colors`}>
                    {/* # */}
                    <td className="px-2 py-2 text-xs text-slate-400 text-center">{idx === 0 ? '⚡' : idx}</td>

                    {/* ITEM */}
                    <td className="p-1.5 relative">
                      <div className="relative">
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={(element) => { itemInputRefs.current[idx] = element; }}
                          type="text"
                          value={activeItemRow === idx ? itemSearch : row.name}
                          onFocus={() => {
                            setActiveItemRow(idx);
                            setItemSearch(row.name || '');
                          }}
                          onChange={(e) => {
                            const value = e.target.value;
                            setActiveItemRow(idx);
                            setItemSearch(value);
                            setLineItems((prev) => prev.map((line, lineIndex) => (
                              lineIndex === idx
                                ? { ...line, itemId: '', name: value, rate: '', amount: 0 }
                                : line
                            )));
                          }}
                          onKeyDown={(e) => handleItemKeyDown(e, idx)}
                          placeholder="Type or select an item..."
                          aria-label={`Item ${idx + 1}`}
                          aria-autocomplete="list"
                          className="w-full pl-8 pr-2 py-1.5 text-xs bg-transparent focus:bg-white border border-transparent focus:border-blue-400 rounded focus:outline-none text-slate-800 font-medium"
                        />
                        {activeItemRow === idx && itemSearch.trim() && (
                          <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-40 max-h-56 overflow-y-auto divide-y divide-slate-100">
                            {matchingCatalogItems.length === 0 ? (
                              <div className="px-3 py-2.5 text-xs text-slate-400">No matching items.</div>
                            ) : matchingCatalogItems.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => selectItemForRow(idx, item)}
                                className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="font-medium text-slate-800 truncate">{item.name}</span>
                                <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                                  ₹{item[priceField]} · Stock: {item.stock} {item.unit}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* LOCATION */}
                    <td className="p-1.5">
                      <input
                        type="text"
                        value={row.location}
                        onChange={(e) => updateRow(idx, 'location', e.target.value)}
                        placeholder="Main"
                        className="w-full px-2 py-1.5 text-xs bg-transparent focus:bg-white border border-transparent focus:border-blue-400 rounded focus:outline-none"
                      />
                    </td>

                    {/* QTY */}
                    <td className="p-1.5">
                      <input
                        type="number"
                        min="0"
                        value={row.qty}
                        onChange={(e) => updateRow(idx, 'qty', e.target.value)}
                        placeholder="0"
                        className="w-full px-2 py-1.5 text-xs bg-transparent focus:bg-white border border-transparent focus:border-blue-400 rounded focus:outline-none tabular-nums text-right"
                      />
                    </td>

                    {/* UNIT */}
                    <td className="p-1.5">
                      <select
                        value={row.unit}
                        onChange={(e) => updateRow(idx, 'unit', e.target.value)}
                        className="w-full px-1.5 py-1.5 text-xs bg-transparent focus:bg-white border border-transparent focus:border-blue-400 rounded focus:outline-none"
                      >
                        {['Pcs', 'Kg', 'L', 'Box', 'Bag', 'Nos', 'Mtr', 'Set'].map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </td>

                    {/* PRICE/UNIT */}
                    <td className="p-1.5">
                      <input
                        type="number"
                        min="0"
                        value={row.rate}
                        onChange={(e) => updateRow(idx, 'rate', e.target.value)}
                        placeholder="0.00"
                        className="w-full px-2 py-1.5 text-xs bg-transparent focus:bg-white border border-transparent focus:border-blue-400 rounded focus:outline-none tabular-nums text-right"
                      />
                    </td>

                    {/* DISC % */}
                    <td className="p-1.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={row.discPct}
                        onChange={(e) => updateRow(idx, 'discPct', e.target.value)}
                        placeholder="0"
                        className="w-full px-2 py-1.5 text-xs bg-transparent focus:bg-white border border-transparent focus:border-blue-400 rounded focus:outline-none tabular-nums text-center"
                      />
                    </td>

                    {/* AMOUNT */}
                    <td className="p-2 text-right font-semibold text-xs text-slate-900 tabular-nums pr-3">
                      {row.amount > 0 ? formatCurrency(row.amount) : '—'}
                    </td>

                    {/* Delete */}
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="p-1 text-slate-300 hover:text-rose-500 rounded transition-colors"
                        aria-label="Remove row"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50">
                  <td colSpan={5} className="px-3 py-2 text-xs font-semibold uppercase text-slate-500">
                    Total
                  </td>
                  <td className="px-3 py-2"></td>
                  <td className="px-3 py-2"></td>
                  <td className="px-3 py-2 text-right font-bold text-slate-900 tabular-nums">
                    {formatCurrency(subtotal)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* ── Bottom: Notes + Summary ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Add Terms &amp; Conditions</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Terms or delivery notes..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Summary card */}
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2.5">
            <Row label="Subtotal" value={formatCurrency(subtotal)} />

            {/* Discount — % or ₹ */}
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-slate-600">Discount</span>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPct}
                    onChange={(e) => { setDiscountPct(e.target.value); setDiscount(0); }}
                    placeholder="0"
                    className="w-20 px-2.5 py-1 text-right text-sm bg-white border border-slate-300 rounded-md tabular-nums pr-7"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
                </div>
                <span className="text-slate-400 text-xs">or</span>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => { setDiscount(e.target.value); setDiscountPct(0); }}
                    placeholder="0"
                    className="w-24 px-2.5 py-1 text-right text-sm bg-white border border-slate-300 rounded-md tabular-nums pr-7"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">₹</span>
                </div>
              </div>
            </div>
            {discAmt > 0 && <Row label="Discount Amount" value={`- ${formatCurrency(discAmt)}`} cls="text-orange-600" />}

            <div className="border-t border-slate-200 pt-2">
              <Row label="Net Total" value={formatCurrency(netTotal)} bold />
            </div>

            {!isCreditMode && (
              <>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-700 font-medium">{paidLabel}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPaidAmount(String(netTotal))}
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      Full
                    </button>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={netTotal}
                        placeholder={String(netTotal)}
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        className="w-28 px-2.5 py-1.5 text-right text-sm bg-white border border-slate-300 rounded-md tabular-nums pr-7"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400">₹</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs font-semibold pt-1 border-t border-slate-100">
                  <span className="text-slate-500">Balance Due</span>
                  <span className={`tabular-nums text-sm ${balanceDue > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {formatCurrency(balanceDue)}
                  </span>
                </div>
              </>
            )}

            {isCreditMode && (
              <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-lg p-2 text-xs text-orange-700 font-medium">
                <CreditCard className="h-3.5 w-3.5 shrink-0" />
                Full amount ₹{netTotal.toLocaleString('en-IN')} will be added to customer credit balance
              </div>
            )}
          </div>
        </div>

        {/* ── Action Buttons ── */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          {!isReturn && (
            <button
              type="button"
              onClick={(e) => handleSubmit(e, true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" /> Save &amp; Print
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

function Row({ label, value, bold = false, cls = '' }) {
  return (
    <div className={`flex items-center justify-between text-sm ${bold ? 'font-bold text-slate-900 text-base' : ''}`}>
      <span className={`text-slate-600 ${bold ? 'text-slate-900' : ''}`}>{label}</span>
      <span className={`tabular-nums font-medium ${cls}`}>{value}</span>
    </div>
  );
}
