/**
 * Formatting, date, and export helpers for VyaparLite (Non-Tax).
 */

export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
};

export const toISODate = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const daysAgoISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISODate(d);
};

export const formatDisplayDate = (isoDate) => {
  if (!isoDate) return '-';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const isSameDay = (isoA, isoB) => isoA === isoB;

export const isSameMonth = (isoDate, refDate = toISODate()) => {
  if (!isoDate || !refDate) return false;
  return isoDate.slice(0, 7) === refDate.slice(0, 7);
};

export const nextDocId = (list, prefix, startFrom = 1000) => {
  const maxNum = list.reduce((max, item) => {
    const num = parseInt(String(item.id).split('-')[1], 10);
    return Number.isFinite(num) && num > max ? num : max;
  }, startFrom);
  return `${prefix}-${maxNum + 1}`;
};

export const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Paid':
    case 'Settled':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Partial':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Unpaid':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

export const exportToCSV = (filename, headers, rows) => {
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
