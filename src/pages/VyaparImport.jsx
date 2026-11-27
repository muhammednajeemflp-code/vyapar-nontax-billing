import React, { useState, useRef } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, Package, Users, ShoppingBag, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

/**
 * VyaparImport — Import Items, Parties, Sales data from
 * Vyapar-exported CSV files (or our own template CSVs).
 */
export default function VyaparImport() {
  const { data, dispatch } = useApp();
  const [activeTab, setActiveTab] = useState('items');
  const [preview, setPreview]     = useState(null);  // { headers, rows }
  const [fileName, setFileName]   = useState('');
  const [status, setStatus]       = useState(null);  // { type: 'success'|'error', msg }
  const [importing, setImporting] = useState(false);
  const fileRef = useRef();

  const TABS = [
    { id: 'items',   label: 'Items / Products',  icon: Package,    color: 'blue' },
    { id: 'parties', label: 'Parties',            icon: Users,      color: 'purple' },
    { id: 'sales',   label: 'Sales Invoices',     icon: ShoppingBag, color: 'emerald' },
  ];

  /* ── CSV parser ───────────────────────────────────────── */
  function parseCSV(text) {
    const lines = text.trim().split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;
    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map((line) => {
      const vals = line.match(/(".*?"|[^,]+|(?<=,)(?=,)|(?<=,)$|^(?=,))/g) || line.split(',');
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = (vals[i] || '').replace(/^"|"$/g, '').trim();
      });
      return obj;
    });
    return { headers, rows };
  }

  /* ── File select ──────────────────────────────────────── */
  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setStatus(null);
    setPreview(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseCSV(ev.target.result);
      if (!parsed) { setStatus({ type: 'error', msg: 'Could not parse CSV. Make sure it has headers and at least one row.' }); return; }
      setPreview(parsed);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  /* ── Import logic per tab ─────────────────────────────── */
  const handleImport = () => {
    if (!preview) return;
    setImporting(true);
    setStatus(null);

    try {
      let count = 0;

      if (activeTab === 'items') {
        // Expected columns (Vyapar export): Item Name, Category, Sale Price, Purchase Price, Unit, Stock
        const items = preview.rows.map((r, idx) => {
          const name = r['Item Name'] || r['Name'] || r['Product Name'] || '';
          if (!name) return null;
          return {
            id:            `IMP-${Date.now()}-${idx}`,
            name:          name,
            category:      r['Category'] || r['Group'] || 'General',
            salePrice:     parseFloat(r['Sale Price'] || r['Selling Price'] || r['MRP'] || 0) || 0,
            purchasePrice: parseFloat(r['Purchase Price'] || r['Cost Price'] || 0) || 0,
            unit:          r['Unit'] || r['UOM'] || 'Pcs',
            stock:         parseFloat(r['Stock'] || r['Opening Stock'] || r['Quantity'] || 0) || 0,
            lowStockLimit: parseFloat(r['Low Stock Limit'] || r['Reorder Level'] || 5) || 5,
          };
        }).filter(Boolean);
        dispatch({ type: 'IMPORT_ITEMS', payload: items });
        count = items.length;

      } else if (activeTab === 'parties') {
        // Expected: Party Name, Type, Phone, Email, Balance
        const parties = preview.rows.map((r, idx) => {
          const name = r['Party Name'] || r['Name'] || r['Customer Name'] || r['Supplier Name'] || '';
          if (!name) return null;
          const rawType = (r['Type'] || r['Party Type'] || 'Customer').toLowerCase();
          const type = rawType.includes('supplier') ? 'Supplier' : 'Customer';
          return {
            id:      `IMP-P-${Date.now()}-${idx}`,
            name,
            type,
            phone:   r['Phone'] || r['Mobile'] || r['Contact'] || '',
            email:   r['Email'] || '',
            balance: parseFloat(r['Balance'] || r['Outstanding'] || r['Amount'] || 0) || 0,
          };
        }).filter(Boolean);
        dispatch({ type: 'IMPORT_PARTIES', payload: parties });
        count = parties.length;

      } else if (activeTab === 'sales') {
        // Expected: Invoice No, Date, Party Name, Item Name, Qty, Rate, Amount, Total, Paid, Balance, Payment Mode
        const sales = preview.rows.map((r, idx) => {
          const partyName = r['Party Name'] || r['Customer'] || r['Customer Name'] || '';
          const total = parseFloat(r['Total'] || r['Net Amount'] || r['Invoice Amount'] || 0) || 0;
          if (!partyName || !total) return null;
          const party = data.parties.find((p) => p.name.toLowerCase() === partyName.toLowerCase());
          return {
            id:          r['Invoice No'] || r['Bill No'] || `IMP-S-${Date.now()}-${idx}`,
            date:        r['Date'] || r['Invoice Date'] || new Date().toISOString().slice(0, 10),
            partyId:     party?.id || '',
            partyName,
            items: [{
              name:   r['Item Name'] || r['Product'] || 'Imported Item',
              qty:    parseFloat(r['Qty'] || r['Quantity'] || 1),
              rate:   parseFloat(r['Rate'] || r['Price'] || 0),
              unit:   r['Unit'] || 'Pcs',
              amount: parseFloat(r['Amount'] || r['Item Amount'] || total),
            }],
            discount:    parseFloat(r['Discount'] || 0) || 0,
            total,
            paid:        parseFloat(r['Paid'] || r['Amount Received'] || total) || total,
            balance:     parseFloat(r['Balance'] || r['Due'] || 0) || 0,
            paymentMode: r['Payment Mode'] || r['Mode'] || 'Cash',
            status:      (parseFloat(r['Balance'] || 0) || 0) > 0 ? 'Partial' : 'Paid',
            notes:       r['Notes'] || r['Remarks'] || '',
            kind:        'sale',
          };
        }).filter(Boolean);
        dispatch({ type: 'IMPORT_SALES', payload: sales });
        count = sales.length;
      }

      setStatus({ type: 'success', msg: `✅ Successfully imported ${count} ${activeTab}!` });
      setPreview(null);
      setFileName('');
    } catch (err) {
      setStatus({ type: 'error', msg: `Import failed: ${err.message}` });
    } finally {
      setImporting(false);
    }
  };

  /* ── Download sample CSV ──────────────────────────────── */
  const downloadSample = () => {
    const samples = {
      items: `Item Name,Category,Sale Price,Purchase Price,Unit,Stock,Low Stock Limit
Rice Basmati,Groceries,80,60,Kg,100,20
Sunflower Oil,Groceries,150,120,L,50,10
Sugar,Groceries,45,38,Kg,80,15`,
      parties: `Party Name,Type,Phone,Email,Balance
Rajan Stores,Customer,9876543210,rajan@email.com,5000
Priya Traders,Supplier,8765432109,priya@trade.com,12000
Kerala Wholesale,Supplier,7654321098,,25000`,
      sales: `Invoice No,Date,Party Name,Item Name,Qty,Rate,Amount,Total,Paid,Balance,Payment Mode
INV-001,2026-11-01,Rajan Stores,Rice Basmati,10,80,800,800,800,0,Cash
INV-002,2026-11-05,Priya Traders,Sugar,20,45,900,900,500,400,Credit`,
    };
    const blob = new Blob([samples[activeTab]], { type: 'text/csv' });
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = `sample-${activeTab}.csv`;
    a.click();
  };

  const activeColor = TABS.find((t) => t.id === activeTab)?.color || 'blue';

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Vyapar Data Import</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Import Items, Parties, or Sales data from Vyapar-exported CSV files
          </p>
        </div>
      </div>

      {/* How to export from Vyapar */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
        <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800 space-y-1">
          <p className="font-semibold">Vyapar-ൽ നിന്ന് CSV export ചെയ്യുന്ന വിധം:</p>
          <ol className="list-decimal list-inside space-y-0.5 text-blue-700">
            <li>Vyapar app → <strong>Reports</strong> section open ചെയ്യൂ</li>
            <li>Items List / Party List / Sales Report select ചെയ്യൂ</li>
            <li>Top right-ൽ <strong>Export → Excel/CSV</strong> click ചെയ്യൂ</li>
            <li>Downloaded CSV file ഇവിടെ upload ചെയ്യൂ</li>
          </ol>
          <p className="text-blue-600 text-xs pt-1">
            Columns match ആകത്തതാണെങ്കിൽ sample CSV download ചെയ്ത് format നോക്കൂ.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => { setActiveTab(id); setPreview(null); setStatus(null); setFileName(''); }}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === id
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {/* Upload area */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        {/* Drop zone */}
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-10 text-center cursor-pointer transition-colors group"
        >
          <Upload className="h-10 w-10 text-slate-300 group-hover:text-blue-400 mx-auto mb-3 transition-colors" />
          <p className="text-sm font-semibold text-slate-700">
            {fileName ? `📄 ${fileName}` : 'Click to upload CSV file'}
          </p>
          <p className="text-xs text-slate-400 mt-1">CSV format only · Max 5MB</p>
          <input ref={fileRef} type="file" accept=".csv" onChange={onFileChange} className="hidden" />
        </div>

        {/* Sample download */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Format-nt sure അല്ലേ? Sample CSV download ചെയ്ത് format നോക്കൂ.
          </p>
          <button
            onClick={downloadSample}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 border border-blue-200 rounded-lg px-3 py-1.5 hover:bg-blue-50"
          >
            <FileText className="h-3.5 w-3.5" /> Download Sample CSV
          </button>
        </div>

        {/* Status */}
        {status && (
          <div className={`flex items-start gap-2 p-3 rounded-lg text-sm font-medium ${
            status.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-700'
          }`}>
            {status.type === 'success'
              ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
            {status.msg}
          </div>
        )}

        {/* Preview table */}
        {preview && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700">
                Preview — {preview.rows.length} rows detected
              </p>
              <button
                onClick={handleImport}
                disabled={importing}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 shadow-sm"
              >
                <Upload className="h-4 w-4" />
                {importing ? 'Importing...' : `Import ${preview.rows.length} ${activeTab}`}
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-72">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    {preview.headers.map((h) => (
                      <th key={h} className="px-3 py-2 font-semibold text-slate-600 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.rows.slice(0, 10).map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      {preview.headers.map((h) => (
                        <td key={h} className="px-3 py-2 text-slate-700 whitespace-nowrap max-w-[200px] truncate">{row[h]}</td>
                      ))}
                    </tr>
                  ))}
                  {preview.rows.length > 10 && (
                    <tr>
                      <td colSpan={preview.headers.length} className="px-3 py-2 text-center text-slate-400 italic">
                        ... and {preview.rows.length - 10} more rows
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Current data counts */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Items in Database', value: data.items.length, icon: Package,    color: 'blue' },
          { label: 'Parties',           value: data.parties.length, icon: Users,    color: 'purple' },
          { label: 'Sales Invoices',    value: data.sales.length,   icon: ShoppingBag, color: 'emerald' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-4 text-center shadow-sm">
            <Icon className={`h-5 w-5 mx-auto mb-1 text-${color}-500`} />
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
