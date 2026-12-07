const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 });

export const formatSalary = (n) => (Number.isFinite(Number(n)) ? money.format(Number(n)) : '—');

// Dates are stored as UTC midnight; format in UTC so the day never shifts
export const formatDate = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
};

// For <input type="date">
export const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export const fullName = (e) => `${e?.first_name ?? ''} ${e?.last_name ?? ''}`.trim();
