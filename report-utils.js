const TAG_PATTERN = /^[\p{L}\p{N} _.-]+$/u;

export function normalizeTags(value) {
  if (!Array.isArray(value)) return [];
  const result = [];
  for (const raw of value) {
    if (typeof raw !== 'string') continue;
    const tag = raw.trim().replace(/\s+/g, ' ');
    if (!tag || tag.length > 24 || !TAG_PATTERN.test(tag)) continue;
    if (!result.some(existing => existing.toLocaleLowerCase('ru-RU') === tag.toLocaleLowerCase('ru-RU'))) result.push(tag);
    if (result.length === 10) break;
  }
  return result;
}

export function validateTagsInput(value) {
  const raw = String(value ?? '').split(',').map(x => x.trim()).filter(Boolean);
  if (raw.length > 10) return { ok: false, error: 'Можно добавить не более 10 тегов.' };
  for (const tag of raw) {
    if (tag.length > 24) return { ok: false, error: 'Длина одного тега — не более 24 символов.' };
    if (!TAG_PATTERN.test(tag)) return { ok: false, error: 'В тегах допустимы буквы, цифры, пробел, дефис, точка и подчёркивание.' };
  }
  const normalized = normalizeTags(raw);
  if (normalized.length !== raw.length) return { ok: false, error: 'Теги не должны повторяться.' };
  return { ok: true, tags: normalized };
}

export function filterAndSortReports(reports, filters = {}) {
  const q = String(filters.query ?? '').trim().toLocaleLowerCase('ru-RU');
  const tag = String(filters.tag ?? 'all');
  const market = String(filters.market ?? 'all');
  const favoriteOnly = Boolean(filters.favoriteOnly);
  const showArchived = Boolean(filters.showArchived);
  const sort = String(filters.sort ?? 'updated');
  const rows = (Array.isArray(reports) ? reports : []).filter(report => {
    const archived = report.archived === true;
    if (archived !== showArchived) return false;
    if (market !== 'all' && report.market !== market) return false;
    if (favoriteOnly && report.favorite !== true) return false;
    if (tag !== 'all' && !normalizeTags(report.tags).includes(tag)) return false;
    const haystack = `${report.name ?? ''} ${report.description ?? ''} ${normalizeTags(report.tags).join(' ')}`.toLocaleLowerCase('ru-RU');
    return !q || haystack.includes(q);
  });
  rows.sort((a, b) => {
    if (sort === 'name') return String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ru');
    if (sort === 'profit') return metricValue(b, 'profit') - metricValue(a, 'profit');
    return new Date(b.updatedAt ?? b.createdAt ?? 0) - new Date(a.updatedAt ?? a.createdAt ?? 0);
  });
  return rows;
}

function finite(value) { return typeof value === 'number' && Number.isFinite(value); }
function metricValue(report, key) {
  const values = comparisonValues(report);
  return finite(values[key]) ? values[key] : Number.NEGATIVE_INFINITY;
}

export function comparisonValues(report) {
  const input = report?.input ?? {};
  const result = report?.result ?? {};
  const type = report?.type ?? 'unknown';
  const units = finite(input.units) && input.units > 0 ? input.units : 1;
  let revenue = null;
  let expenses = null;
  let profit = null;
  let margin = null;
  let markup = null;
  let roi = null;
  let breakEvenPrice = null;

  // Normalize only values that have the same financial meaning. Unit economics
  // stores per-unit revenue/expenses but batch profit, so scale those totals by
  // the saved quantity; do not rerun the financial engine from inputs.
  if (type === 'profit') {
    revenue = result.revenue;
    expenses = result.totalExpenses;
    profit = result.profit;
    margin = result.margin;
    markup = result.markup;
    roi = result.roi;
    breakEvenPrice = result.breakEvenPrice;
  } else if (type === 'unit') {
    revenue = finite(result.revenuePerUnit) ? result.revenuePerUnit * units : result.revenue;
    expenses = finite(result.variableExpenses) ? result.variableExpenses * units : result.totalExpenses;
    profit = result.totalNetProfit ?? result.profit;
    margin = result.margin;
    markup = result.markup;
    roi = result.roi;
    breakEvenPrice = result.minimumPrice ?? result.breakEvenPrice;
  } else if (type === 'commission') {
    revenue = result.revenue;
    expenses = finite(result.totalCommission)
      ? result.totalCommission + (finite(result.additionalFees) ? result.additionalFees : 0)
      : null;
  } else if (type === 'logistics') {
    revenue = finite(input.revenue) ? input.revenue : null;
    expenses = result.total;
  } else if (type === 'margin') {
    revenue = finite(input.price) ? input.price : null;
    expenses = result.totalExpenses;
    profit = result.netProfit;
    margin = result.margin;
    markup = result.markup;
    breakEvenPrice = result.breakEvenPrice;
  } else if (type === 'ads') {
    revenue = result.revenue;
    expenses = result.spend;
    profit = result.profitAfterAds;
  } else {
    // Legacy backups may not carry a recognized calculator type. Keep their
    // explicitly saved, same-named result metrics usable without recomputing.
    revenue = result.revenue;
    expenses = result.totalExpenses ?? result.total ?? result.variableExpenses;
    profit = result.profit ?? result.netProfit ?? result.totalNetProfit;
    margin = result.margin;
    markup = result.markup;
    roi = result.roi;
    breakEvenPrice = result.breakEvenPrice;
  }

  const values = {
    price: input.price,
    revenue,
    expenses,
    profit,
    margin,
    markup,
    roi,
    breakEvenPrice
  };
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, finite(value) ? value : null]));
}

export function buildComparison(reports) {
  const selected = (Array.isArray(reports) ? reports : []).slice(0, 4);
  if (selected.length < 2 || selected.length > 4) throw new Error('Для сравнения выберите от 2 до 4 отчётов.');
  const types = [...new Set(selected.map(r => r.type ?? 'unknown'))];
  const markets = [...new Set(selected.map(r => r.market ?? 'unknown'))];
  const metrics = [
    ['price', 'Цена продажи', '₽', 'neutral'], ['revenue', 'Выручка', '₽', 'higher'], ['expenses', 'Расходы', '₽', 'lower'],
    ['profit', 'Прибыль', '₽', 'higher'], ['margin', 'Маржинальность', '%', 'higher'], ['markup', 'Наценка', '%', 'higher'],
    ['roi', 'ROI', '%', 'higher'], ['breakEvenPrice', 'Цена безубыточности', '₽', 'lower']
  ];
  const rows = metrics.map(([key, label, unit, direction]) => {
    const values = selected.map(report => comparisonValues(report)[key]);
    const present = values.filter(finite);
    const distinct = new Set(present).size > 1;
    const lowerIsBetter = direction === 'lower';
    const rankable = direction !== 'neutral' && present.length > 0 && distinct;
    return {
      key, label, unit, values, direction,
      best: rankable ? (lowerIsBetter ? Math.min(...present) : Math.max(...present)) : null,
      worst: rankable ? (lowerIsBetter ? Math.max(...present) : Math.min(...present)) : null
    };
  });
  return { reports: selected, rows, mixedTypes: types.length > 1, mixedMarkets: markets.length > 1 };
}

export function comparisonDelta(value, base) {
  if (!finite(value) || !finite(base)) return { absolute: null, percent: null };
  const absolute = value - base;
  const percent = base === 0 ? null : absolute / Math.abs(base) * 100;
  return { absolute, percent: finite(percent) ? percent : null };
}
