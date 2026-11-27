import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Package,
  Pencil,
  AlertTriangle,
  X,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../utils/formatters';

const CATEGORIES = ['Groceries', 'Hardware', 'Electrical', 'Plumbing', 'Paints', 'General'];
const UNITS = ['Pcs', 'Bag', 'Bottle', 'Tin', 'Sack', 'Kg', 'Ltr', 'Box'];

export default function StockInventory() {
  const { data, saveItem, adjustStock, quickSearch } = useApp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: 'Groceries',
    unit: 'Pcs',
    salePrice: '',
    purchasePrice: '',
    stock: '0',
    minStock: '10',
  });
  const [error, setError] = useState('');

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      name: '',
      category: 'Groceries',
      unit: 'Pcs',
      salePrice: '',
      purchasePrice: '',
      stock: '0',
      minStock: '10',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      salePrice: String(item.salePrice),
      purchasePrice: String(item.purchasePrice),
      stock: String(item.stock),
      minStock: String(item.minStock),
    });
    setError('');
    setModalOpen(true);
  };

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(data.items.map((i) => i.category)))];
  }, [data.items]);

  const q = (search || quickSearch).trim().toLowerCase();
  const filteredItems = useMemo(() => {
    return data.items.filter((it) => {
      const matchQ =
        !q || it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q);
      const matchCat = categoryFilter === 'All' || it.category === categoryFilter;
      const matchLow = !onlyLowStock || it.stock <= it.minStock;
      return matchQ && matchCat && matchLow;
    });
  }, [data.items, q, categoryFilter, onlyLowStock]);

  const stats = useMemo(() => {
    return data.items.reduce(
      (acc, it) => {
        const qty = Math.max(0, it.stock);
        acc.totalItems += 1;
        acc.purchaseValue += qty * it.purchasePrice;
        acc.saleValue += qty * it.salePrice;
        if (it.stock <= it.minStock) acc.lowCount += 1;
        return acc;
      },
      { totalItems: 0, purchaseValue: 0, saleValue: 0, lowCount: 0 }
    );
  }, [data.items]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Item name is required.');
      return;
    }
    const salePrice = Number(form.salePrice);
    const purchasePrice = Number(form.purchasePrice);
    if (Number.isNaN(salePrice) || salePrice < 0 || Number.isNaN(purchasePrice) || purchasePrice < 0) {
      setError('Enter valid non-negative sale and purchase prices.');
      return;
    }

    saveItem(
      {
        id: editingId,
        name: form.name.trim(),
        category: form.category,
        unit: form.unit,
        salePrice,
        purchasePrice,
        stock: Number(form.stock) || 0,
        minStock: Math.max(0, Number(form.minStock) || 0),
      },
      Boolean(editingId)
    );
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 flex-1">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Items</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">{stats.totalItems}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Stock Value (Cost)</p>
            <p className="text-xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(stats.purchaseValue)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Est. Sale Value</p>
            <p className="text-xl font-bold text-emerald-600 tabular-nums">
              {formatCurrency(stats.saleValue)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Low Stock Alerts</p>
            <p className="text-xl font-bold text-amber-600 tabular-nums">{stats.lowCount}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Item
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item name or category..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Categories' : c}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyLowStock((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                onlyLowStock
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Low Stock Only
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Item Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Sale Price</th>
                <th className="py-3 px-4 text-right">Purchase Price</th>
                <th className="py-3 px-4 text-center">Stock Qty</th>
                <th className="py-3 px-4 text-right">Stock Value</th>
                <th className="py-3 px-4 text-center">Adjust</th>
                <th className="py-3 px-4 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <Package className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">No matching inventory items</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isLow = item.stock <= item.minStock;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-400">
                          Unit: {item.unit} · Alert Limit: {item.minStock}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-slate-900 tabular-nums">
                        {formatCurrency(item.salePrice)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 tabular-nums">
                        {formatCurrency(item.purchasePrice)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums border ${
                            item.stock <= 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : isLow
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {item.stock} {item.unit}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(Math.max(0, item.stock) * item.purchasePrice)}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => adjustStock(item.id, -1)}
                            className="h-6 w-6 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold"
                          >
                            -
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustStock(item.id, 1)}
                            className="h-6 w-6 rounded border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Item Modal (Strictly Non-Tax) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {editingId ? 'Edit Item' : 'Add New Item'}
                </h3>
                <p className="text-xs text-slate-500">Non-tax item master (no HSN or tax fields)</p>
              </div>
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Basmati Rice (10 kg Bag)"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Sale Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.salePrice}
                    onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Purchase Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.purchasePrice}
                    onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {editingId ? 'Current Stock' : 'Opening Stock'}
                  </label>
                  <input
                    type="number"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Low Stock Alert Limit
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>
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
                  {editingId ? 'Update Item' : 'Save Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
