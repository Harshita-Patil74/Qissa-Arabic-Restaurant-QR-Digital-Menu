import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  getAnalyticsOverview,
  getAnalyticsMenuViewsOverTime,
  getAnalyticsPopularDishes,
  getAnalyticsPopularCategories,
  getAnalyticsQrScansByTable,
  getAnalyticsSearchTrends,
  getAnalyticsAiUsage,
  getAnalyticsEngagement,
  getAnalyticsReportPopularDishes,
  getAnalyticsReportCategoryPerformance,
  getAnalyticsReportTableQrScans,
  getAnalyticsReportSearchKeywords,
  getAnalyticsReportAiInteractions,
  getAnalyticsReportCustomerEngagement,
} from '../services/adminApi';
import {
  BarChart3,
  Calendar,
  Clock,
  Download,
  FileText,
  Search,
  Bot,
  Utensils,
  Folder,
  QrCode,
  Star,
  Share2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';

const PALETTE = {
  primary: '#F47732',
  primaryDark: '#D14E1E',
  espresso: '#49352F',
  espressoLight: '#62483F',
  ivory: '#F8F5F1',
  charcoal: '#252321',
  beige: '#E9E3DC',
  secondaryText: '#77716C',
  accent: '#C9953C',
};

const CHART_COLORS = [PALETTE.primary, PALETTE.espresso, PALETTE.accent, '#8C8275', '#252321'];

// ── Date Range Helpers ──
const getDateRangeLabels = (range) => {
  const now = new Date();
  switch (range) {
    case 'today':
      return 'Today';
    case '7d':
      return 'Last 7 Days';
    case '30d':
      return 'Last 30 Days';
    case '90d':
      return 'Last 90 Days';
    case 'custom':
      return 'Custom Range';
    default:
      return 'Last 30 Days';
  }
};

const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const formatDateShort = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const formatNumber = (num) => {
  if (num == null) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

// ── SVG Chart Components ──
const LineChart = ({ data, width, height, label = 'Value', color = PALETTE.primary, showPoints = true }) => {
  if (!data || data.length === 0) return null;

  const values = data.map((d) => d.value || d.views || d.searches || d.interactions || 0);
  const labels = data.map((d) => d.label || d._id || '');
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);

  const chartWidth = width - 60;
  const chartHeight = height - 60;
  const stepX = chartWidth / Math.max(data.length - 1, 1);

  const points = values.map((v, i) => {
    const x = 40 + i * stepX;
    const y = 40 + ((v - minVal) / Math.max(maxVal - minVal, 1)) * chartHeight;
    return { x, y };
  });

  const pathD = points
    .map((p, i) => (i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`))
    .join('');

  return (
    <svg width={width} height={height} className="block">
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].forEach(() => {})}
      <line x1={40} y1={40} x2={40 + chartWidth} y2={40} stroke={PALETTE.beige} strokeWidth={1} />
      <line x1={40} y1={40 + chartHeight / 2} x2={40 + chartWidth} y2={40 + chartHeight / 2} stroke={PALETTE.beige} strokeWidth={1} />
      <line x1={40} y1={40 + chartHeight} x2={40 + chartWidth} y2={40 + chartHeight} stroke={PALETTE.beige} strokeWidth={1} />

      {/* Line path */}
      <path d={pathD} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />

      {/* Points */}
      {showPoints && points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={4} fill={color} stroke={PALETTE.ivory} strokeWidth={2} />
      ))}

      {/* X axis labels */}
      {labels.map((label, i) => {
        const x = 40 + i * stepX;
        return (
          <text key={i} x={x} y={40 + chartHeight + 20} textAnchor="middle" fontSize={10} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif">
            {formatDateShort(label)}
          </text>
        );
      })}

      {/* Y axis labels */}
      {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
        const val = minVal + (maxVal - minVal) * pct;
        const y = 40 + chartHeight - pct * chartHeight;
        return (
          <text key={i} x={30} y={y + 4} textAnchor="end" fontSize={10} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif">
            {Math.round(val).toLocaleString()}
          </text>
        );
      })}
    </svg>
  );
};

const BarChart = ({ data, width, height, color = PALETTE.primary, horizontal = false, label = 'Value' }) => {
  if (!data || data.length === 0) return null;

  const values = data.map((d) => d.value || d.views || d.scans || 0);
  const labels = data.map((d) => d.label || d.name || d._id || '');
  const maxVal = Math.max(...values, 1);

  const chartWidth = horizontal ? width - 140 : width - 60;
  const chartHeight = horizontal ? height - 80 : height - 60;
  const barCount = data.length;
  const barWidth = horizontal ? chartHeight / barCount * 0.6 : chartWidth / barCount * 0.6;
  const step = horizontal ? chartHeight / barCount : chartWidth / barCount;

  return (
    <svg width={width} height={height} className="block">
      {horizontal
        ? values.map((v, i) => {
            const barHeight = barWidth;
            const barWidthPx = (v / maxVal) * chartWidth;
            const y = 40 + i * step + (chartHeight / barCount - barHeight) / 2;
            return (
              <g key={i}>
                <rect x={40} y={y} width={barWidthPx} height={barHeight} fill={color} rx={2} />
                <text x={40 + barWidthPx + 5} y={y + barHeight / 2 + 5} fontSize={11} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif">
                  {v.toLocaleString()}
                </text>
                <text x={30} y={y + barHeight / 2 + 5} textAnchor="end" fontSize={11} fill={PALETTE.charcoal} fontFamily="system-ui, sans-serif" title={labels[i]}>
                  {labels[i].length > 20 ? labels[i].substring(0, 17) + '...' : labels[i]}
                </text>
              </g>
            );
          })
        : values.map((v, i) => {
            const barHeight = (v / maxVal) * chartHeight;
            const x = 40 + i * step + (step - barWidth) / 2;
            const y = 40 + chartHeight - barHeight;
            return (
              <g key={i}>
                <rect x={x} y={y} width={barWidth} height={barHeight} fill={color} rx={2} />
                {v > 0 && (
                  <text x={x + barWidth / 2} y={y - 6} textAnchor="middle" fontSize={10} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif">
                    {v.toLocaleString()}
                  </text>
                )}
                <text x={x + barWidth / 2} y={40 + chartHeight + 20} textAnchor="middle" fontSize={10} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif">
                  {formatDateShort(labels[i])}
                </text>
              </g>
            );
          })}
    </svg>
  );
};

const DoughnutChart = ({ data, width, height, color = PALETTE.primary }) => {
  if (!data || data.length === 0) return null;

  const values = data.map((d) => d.value || d.views || 0);
  const labels = data.map((d) => d.label || d.name || d._id || '');
  const total = values.reduce((sum, v) => sum + v, 0);

  if (total === 0) return null;

  const cx = width / 2;
  const cy = height / 2;
  const outerRadius = Math.min(width, height) / 2 - 20;
  const innerRadius = outerRadius * 0.6;

  let startAngle = 0;
  const slices = values.map((v, i) => {
    const sliceAngle = (v / total) * 2 * Math.PI;
    const endAngle = startAngle + sliceAngle;
    const x1 = cx + outerRadius * Math.cos(startAngle);
    const y1 = cy + outerRadius * Math.sin(startAngle);
    const x2 = cx + outerRadius * Math.cos(endAngle);
    const y2 = cy + outerRadius * Math.sin(endAngle);
    const largeArc = sliceAngle > Math.PI ? 1 : 0;
    const pathD = `M${cx},${cy} L${x1},${y1} A${outerRadius},${outerRadius} 0 ${largeArc} 1 ${x2},${y2} Z`;
    const midAngle = startAngle + sliceAngle / 2;
    const labelX = cx + (outerRadius + 25) * Math.cos(midAngle);
    const labelY = cy + (outerRadius + 25) * Math.sin(midAngle);
    const result = {
      pathD,
      color: CHART_COLORS[i % CHART_COLORS.length],
      label: labels[i],
      value: v,
      percent: ((v / total) * 100).toFixed(1),
      labelX,
      labelY,
    };
    startAngle = endAngle;
    return result;
  });

  return (
    <div className="flex items-center justify-center" style={{ width, height }}>
      <svg width={width} height={height}>
        {slices.map((slice, i) => (
          <path key={i} d={slice.pathD} fill={slice.color} />
        ))}
        <text x={cx} y={cy} textAnchor="middle" fontSize={16} fontWeight="bold" fill={PALETTE.charcoal} fontFamily="system-ui, sans-serif">
          {total.toLocaleString()}
        </text>
        <text x={cx} y={cy + 22} textAnchor="middle" fontSize={11} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif">
          Total
        </text>
      </svg>
      <div className="ml-4 flex flex-col gap-2">
        {slices.map((slice, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: slice.color }} />
            <span className="text-xs font-medium" style={{ color: PALETTE.charcoal }}>{slice.label}</span>
            <span className="text-xs" style={{ color: PALETTE.secondaryText }}>{slice.percent}% ({slice.value})</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const AreaChart = ({ data, width, height, color = PALETTE.primary, label = 'Value' }) => {
  if (!data || data.length === 0) return null;

  const values = data.map((d) => d.value || d.views || d.interactions || 0);
  const labels = data.map((d) => d.label || d._id || '');
  const maxVal = Math.max(...values, 1);

  const chartWidth = width - 60;
  const chartHeight = height - 60;
  const stepX = chartWidth / Math.max(data.length - 1, 1);

  const points = values.map((v, i) => {
    const x = 40 + i * stepX;
    const y = 40 + chartHeight - (v / maxVal) * chartHeight;
    return { x, y };
  });

  const pathD = points
    .map((p, i) => (i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`))
    .join('');

  const areaPath = `M${points[0].x},${40 + chartHeight} ${pathD} L${points[points.length - 1].x},${40 + chartHeight} Z`;

  return (
    <svg width={width} height={height} className="block">
      <path d={areaPath} fill={color} fillOpacity={0.15} />
      <path d={pathD} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} fill={color} />
      ))}
      {labels.map((label, i) => {
        const x = 40 + i * stepX;
        return (
          <text key={i} x={x} y={40 + chartHeight + 20} textAnchor="middle" fontSize={10} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif">
            {formatDateShort(label)}
          </text>
        );
      })}
    </svg>
  );
};

const ComparisonChart = ({ data, width, height }) => {
  if (!data) return null;

  const { views, detailOpens, ratings, searches, aiInteractions } = data;
  const items = [
    { label: 'Views', value: views, color: PALETTE.primary },
    { label: 'Detail Opens', value: detailOpens, color: PALETTE.espresso },
    { label: 'Ratings', value: ratings, color: PALETTE.accent },
    { label: 'Searches', value: searches, color: '#8C8275' },
    { label: 'AI Interactions', value: aiInteractions, color: PALETTE.charcoal },
  ];
  const maxVal = Math.max(...items.map((i) => i.value), 1);

  const chartWidth = width - 100;
  const chartHeight = height - 60;
  const barWidth = chartWidth / items.length * 0.6;
  const step = chartWidth / items.length;

  return (
    <svg width={width} height={height} className="block">
      {items.map((item, i) => {
        const barHeight = (item.value / maxVal) * chartHeight;
        const x = 60 + i * step + (step - barWidth) / 2;
        const y = 40 + chartHeight - barHeight;
        return (
          <g key={i}>
            <rect x={x} y={y} width={barWidth} height={barHeight} fill={item.color} rx={3} />
            <text x={x + barWidth / 2} y={y - 8} textAnchor="middle" fontSize={11} fontWeight="bold" fill={item.color} fontFamily="system-ui, sans-serif">
              {item.value.toLocaleString()}
            </text>
            <text x={x + barWidth / 2} y={40 + chartHeight + 18} textAnchor="middle" fontSize={11} fill={PALETTE.secondaryText} fontFamily="system-ui, sans-serif" title={item.label}>
              {item.label.length > 10 ? item.label.substring(0, 8) + '...' : item.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

// ── KPI Card ──
const KpiCard = ({ label, value, sub, icon: Icon, color = 'bg-orange-50 text-[#F47732] border-orange-200' }) => (
  <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm flex items-center justify-between">
    <div>
      <span className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">{label}</span>
      <span className="font-serif text-3xl font-bold text-[#252321]">{value}</span>
      <p className="text-[10px] text-[#77716C] mt-1">{sub}</p>
    </div>
    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${color}`}>
      <Icon className="w-5 h-5" />
    </div>
  </div>
);

// ── Export Helpers ──
const exportToCsv = (filename, headers, rows) => {
  const csvContent = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => {
      const val = row[h];
      return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
    }).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const printReport = () => {
  window.print();
};

export const AnalyticsPage = () => {
  const [range, setRange] = useState('30d');
  const [customDate, setCustomDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Overview data
  const [overview, setOverview] = useState(null);
  // Chart data
  const [menuViewsOverTime, setMenuViewsOverTime] = useState([]);
  const [popularDishes, setPopularDishes] = useState([]);
  const [popularCategories, setPopularCategories] = useState([]);
  const [qrScansByTable, setQrScansByTable] = useState([]);
  const [searchTrends, setSearchTrends] = useState([]);
  const [aiUsage, setAiUsage] = useState([]);
  const [engagement, setEngagement] = useState(null);
  // Detailed reports
  const [reportPopularDishes, setReportPopularDishes] = useState([]);
  const [reportCategories, setReportCategories] = useState([]);
  const [reportTableScans, setReportTableScans] = useState([]);
  const [reportSearchKeywords, setReportSearchKeywords] = useState(null);
  const [reportAiInteractions, setReportAiInteractions] = useState(null);
  const [reportCustomerEngagement, setReportCustomerEngagement] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rangeToUse = range === 'custom' && customDate ? customDate : range;

      const [
        ov,
        mv,
        pd,
        pc,
        qt,
        st,
        au,
        en,
        rpd,
        rcp,
        rtq,
        rsk,
        rai,
        rce,
      ] = await Promise.allSettled([
        getAnalyticsOverview(rangeToUse),
        getAnalyticsMenuViewsOverTime(rangeToUse),
        getAnalyticsPopularDishes(rangeToUse),
        getAnalyticsPopularCategories(rangeToUse),
        getAnalyticsQrScansByTable(rangeToUse),
        getAnalyticsSearchTrends(rangeToUse),
        getAnalyticsAiUsage(rangeToUse),
        getAnalyticsEngagement(rangeToUse),
        getAnalyticsReportPopularDishes(rangeToUse),
        getAnalyticsReportCategoryPerformance(rangeToUse),
        getAnalyticsReportTableQrScans(rangeToUse),
        getAnalyticsReportSearchKeywords(rangeToUse),
        getAnalyticsReportAiInteractions(rangeToUse),
        getAnalyticsReportCustomerEngagement(rangeToUse),
      ]);

      if (ov.status === 'fulfilled') setOverview(ov.value);
      if (mv.status === 'fulfilled') setMenuViewsOverTime(mv.value);
      if (pd.status === 'fulfilled') setPopularDishes(pd.value);
      if (pc.status === 'fulfilled') setPopularCategories(pc.value);
      if (qt.status === 'fulfilled') setQrScansByTable(qt.value);
      if (st.status === 'fulfilled') setSearchTrends(st.value);
      if (au.status === 'fulfilled') setAiUsage(au.value);
      if (en.status === 'fulfilled') setEngagement(en.value);
      if (rpd.status === 'fulfilled') setReportPopularDishes(rpd.value);
      if (rcp.status === 'fulfilled') setReportCategories(rcp.value);
      if (rtq.status === 'fulfilled') setReportTableScans(rtq.value);
      if (rsk.status === 'fulfilled') setReportSearchKeywords(rsk.value);
      if (rai.status === 'fulfilled') setReportAiInteractions(rai.value);
      if (rce.status === 'fulfilled') setReportCustomerEngagement(rce.value);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [range, customDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-20 text-center">
        <div className="inline-block w-8 h-8 border-4 border-[#F47732] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-[#77716C]">Loading analytics data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto py-20 text-center">
        <div className="bg-white rounded-3xl p-8 border border-[#E9E3DC] shadow-sm inline-block">
          <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-[#252321] mb-2">Unable to load analytics</h3>
          <p className="text-xs text-[#77716C] mb-4">{error}</p>
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 bg-[#F47732] text-white text-xs font-bold rounded-xl hover:bg-[#D14E1E] transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const rangeOptions = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 90 Days' },
    { value: 'custom', label: 'Custom Range' },
  ];

  const showCustom = range === 'custom';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F5F1] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#252321]">
              Analytics & Reports
            </h1>
            <p className="text-xs text-[#77716C] mt-1">
              Performance insights for your digital menu and guest engagement
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1">
              {rangeOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setRange(opt.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                    range === opt.value
                      ? 'bg-[#F47732] text-white border-[#F47732]'
                      : 'bg-white text-[#252321] border-[#E9E3DC] hover:border-[#F47732]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              {showCustom && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-3 h-3 text-[#77716C]" />
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="px-2 py-1.5 rounded-xl border border-[#E9E3DC] bg-white text-xs text-[#252321] focus:outline-none focus:border-[#F47732]"
                  />
                  <button
                    onClick={() => {
                      if (customDate) setRange('custom');
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#F47732] text-white text-xs font-bold hover:bg-[#D14E1E] transition-colors"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => exportToCsv('qissa-analytics-overview.csv', ['Metric', 'Value'], [
                  { Metric: 'Total Menu Views', Value: overview?.totalMenuViews || 0 },
                  { Metric: 'Total Dish Views', Value: overview?.totalDishViews || 0 },
                  { Metric: 'Total QR Scans', Value: overview?.totalQrScans || 0 },
                  { Metric: 'Search Activity', Value: overview?.searchActivity || 0 },
                  { Metric: 'AI Interactions', Value: overview?.aiInteractions || 0 },
                  { Metric: 'Customer Feedback', Value: overview?.customerFeedback || 0 },
                  { Metric: 'Table Visits', Value: overview?.totalTableVisits || 0 },
                ])}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-xs font-semibold hover:bg-[#F8F5F1] transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                onClick={printReport}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-xs font-semibold hover:bg-[#F8F5F1] transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" /> Print
              </button>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {overview && [
            {
              label: 'Total Menu Views',
              value: formatNumber(overview.totalMenuViews),
              sub: 'Page views this period',
              icon: Utensils,
            },
            {
              label: 'Total Dish Views',
              value: formatNumber(overview.totalDishViews),
              sub: 'Individual dish views',
              icon: Search,
            },
            {
              label: 'Popular Dishes',
              value: popularDishes.length > 0 ? popularDishes[0].views.toLocaleString() : '0',
              sub: 'Top dish views',
              icon: Star,
            },
            {
              label: 'Popular Categories',
              value: popularCategories.length > 0 ? popularCategories[0].views.toLocaleString() : '0',
              sub: 'Top category views',
              icon: Folder,
            },
            {
              label: 'Total QR Scans',
              value: formatNumber(overview.totalQrScans),
              sub: 'Table QR code scans',
              icon: QrCode,
            },
            {
              label: 'Search Activity',
              value: formatNumber(overview.searchActivity),
              sub: 'Guest searches',
              icon: Search,
            },
              {
              label: 'AI Interactions',
              value: formatNumber(overview.aiInteractions),
              sub: 'Assistant recommendations',
              icon: Bot,
            },
            {
              label: 'Customer Feedback',
              value: formatNumber(overview.customerFeedback),
              sub: 'Dish ratings',
              icon: Star,
            },
          ].map((card, idx) => (
            <KpiCard key={idx} {...card} />
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Menu Views Over Time */}
          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">Menu Views Over Time</h3>
            <div className="h-64">
              <LineChart
                data={menuViewsOverTime}
                width={340}
                height={260}
                label="Views"
                color={PALETTE.primary}
              />
            </div>
          </div>

          {/* Most Viewed Dishes */}
          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">Most Viewed Dishes</h3>
            <div className="h-64">
              <BarChart
                data={popularDishes.slice(0, 5)}
                width={340}
                height={260}
                color={PALETTE.espresso}
                horizontal={false}
              />
            </div>
          </div>

          {/* Popular Categories */}
          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">Popular Categories</h3>
            <div className="h-64 flex items-center justify-center">
              <DoughnutChart data={popularCategories.slice(0, 5)} width={200} height={200} />
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* QR Scans by Table */}
          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">QR Scans by Table</h3>
            <div className="h-64">
              <BarChart
                data={qrScansByTable.slice(0, 6)}
                width={340}
                height={260}
                color={PALETTE.accent}
                horizontal={false}
              />
            </div>
          </div>

          {/* Search Activity Trends */}
          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">Search Activity</h3>
            <div className="h-64">
              <LineChart
                data={searchTrends}
                width={340}
                height={260}
                label="Searches"
                color={PALETTE.accent}
              />
            </div>
          </div>

          {/* AI Assistant Usage */}
          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">AI Assistant Usage</h3>
            <div className="h-64">
              <AreaChart
                data={aiUsage}
                width={340}
                height={260}
                color="#8C8275"
                label="Interactions"
              />
            </div>
          </div>
        </div>

        {/* Customer Engagement */}
        <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm mb-8">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">Customer Engagement</h3>
          <div className="h-64">
            <ComparisonChart data={engagement} width={680} height={260} />
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {engagement && [
              { label: 'Total Visits', value: formatNumber(engagement.totalVisits) },
              { label: 'Total Views', value: formatNumber(engagement.totalViews) },
              { label: 'Detail Opens', value: formatNumber(engagement.totalDetailOpens) },
              { label: 'Engagement Rate', value: engagement.engagementRate + '%' },
            ].map((item, idx) => (
              <div key={idx} className="text-center">
                <div className="text-2xl font-bold text-[#252321] font-serif">{item.value}</div>
                <div className="text-[10px] text-[#77716C] uppercase tracking-wider">{item.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Detailed Reports */}
        <div className="space-y-6">
          <h2 className="font-serif text-xl font-bold text-[#252321] mb-6">Detailed Reports</h2>

          {/* Popular Dishes Report */}
          <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="text-sm font-bold text-[#252321]">Popular Dishes</h3>
              <button
                onClick={() => exportToCsv('qissa-popular-dishes.csv', ['Dish Name', 'Category', 'Views', 'Price'], reportPopularDishes.map((d) => ({
                  'Dish Name': d.name,
                  'Category': d.category,
                  'Views': d.views,
                  'Price': d.price,
                })))}
                className="text-xs text-[#F47732] font-semibold hover:text-[#D14E1E] flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E3DC]">
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider">Dish</th>
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider">Category</th>
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider text-right">Views</th>
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider text-right">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {reportPopularDishes.length > 0 ? (
                    reportPopularDishes.map((dish, idx) => (
                      <tr key={dish.id || idx} className="border-b border-[#E9E3DC] hover:bg-[#F8F5F1] transition-colors">
                        <td className="py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#F8F5F0] overflow-hidden">
                              {dish.image ? (
                                <img src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] text-[#77716C]">No Img</div>
                              )}
                            </div>
                            <div>
                              <div className="text-[#252321] font-medium">{dish.name}</div>
                              {dish.arabicName && <div className="text-[10px] text-[#77716C]">{dish.arabicName}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-[#77716C]">{dish.category}</td>
                        <td className="py-3 text-right text-[#252321] font-medium">{dish.views.toLocaleString()}</td>
                        <td className="py-3 text-right text-[#252321] font-medium">₹{dish.price}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="py-8 text-center text-[#77716C]">No dish data available</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Category Performance Report */}
          <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="text-sm font-bold text-[#252321]">Category Performance</h3>
              <button
                onClick={() => exportToCsv('qissa-category-performance.csv', ['Category', 'Views', 'Dishes'], reportCategories.map((c) => ({
                  Category: c.name,
                  Views: c.views,
                  Dishes: c.dishCount,
                })))}
                className="text-xs text-[#F47732] font-semibold hover:text-[#D14E1E] flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E3DC]">
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider">Category</th>
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider text-right">Views</th>
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider text-right">Dishes</th>
                  </tr>
                </thead>
                <tbody>
                  {reportCategories.length > 0 ? (
                    reportCategories.map((cat, idx) => (
                      <tr key={cat.id || idx} className="border-b border-[#E9E3DC] hover:bg-[#F8F5F1] transition-colors">
                        <td className="py-3 text-[#252321] font-medium">{cat.name}</td>
                        <td className="py-3 text-right text-[#252321] font-medium">{cat.views.toLocaleString()}</td>
                        <td className="py-3 text-right text-[#252321] font-medium">{cat.dishCount}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" className="py-8 text-center text-[#77716C]">No category data available</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Table QR Scans Report */}
          <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="text-sm font-bold text-[#252321]">Table QR Scans</h3>
              <button
                onClick={() => exportToCsv('qissa-table-qr-scans.csv', ['Table', 'Scans'], reportTableScans.map((t) => ({
                  Table: t.label,
                  Scans: t.scans,
                })))}
                className="text-xs text-[#F47732] font-semibold hover:text-[#D14E1E] flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E3DC]">
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider">Table</th>
                    <th className="pb-3 text-[#77716C] font-semibold uppercase tracking-wider text-right">Scans</th>
                  </tr>
                </thead>
                <tbody>
                  {reportTableScans.length > 0 ? (
                    reportTableScans.map((table, idx) => (
                      <tr key={table.id || idx} className="border-b border-[#E9E3DC] hover:bg-[#F8F5F1] transition-colors">
                        <td className="py-3 text-[#252321] font-medium">{table.label}</td>
                        <td className="py-3 text-right text-[#252321] font-medium">{table.scans.toLocaleString()}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="2" className="py-8 text-center text-[#77716C]">No QR scan data available</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Interactions Report */}
          <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-sm font-bold text-[#252321] mb-4">AI Assistant Interactions</h3>
            {reportAiInteractions ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#F8F5F0] rounded-2xl p-4">
                  <div className="text-[10px] text-[#77716C] uppercase tracking-wider mb-1">Total AI Interactions</div>
                  <div className="text-2xl font-bold text-[#252321] font-serif">{formatNumber(reportAiInteractions.totalAiInteractions || 0)}</div>
                </div>
                <div className="bg-[#F8F5F0] rounded-2xl p-4">
                  <div className="text-[10px] text-[#77716C] uppercase tracking-wider mb-1">Days Tracked</div>
                  <div className="text-2xl font-bold text-[#252321] font-serif">{reportAiInteractions.dailyTrend?.length || 0}</div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-[#77716C]">No AI interaction data available</div>
            )}
          </div>

          {/* Customer Engagement Report */}
          <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-sm font-bold text-[#252321] mb-4">Customer Engagement</h3>
            {reportCustomerEngagement ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#F8F5F0] rounded-2xl p-4">
                  <div className="text-[10px] text-[#77716C] uppercase tracking-wider mb-1">Total Visits</div>
                  <div className="text-2xl font-bold text-[#252321] font-serif">{formatNumber(reportCustomerEngagement.totalVisits)}</div>
                </div>
                <div className="bg-[#F8F5F0] rounded-2xl p-4">
                  <div className="text-[10px] text-[#77716C] uppercase tracking-wider mb-1">Engagement Rate</div>
                  <div className="text-2xl font-bold text-[#252321] font-serif">{reportCustomerEngagement.engagementRate}%</div>
                </div>
                <div className="bg-[#F8F5F0] rounded-2xl p-4">
                  <div className="text-[10px] text-[#77716C] uppercase tracking-wider mb-1">Total Ratings</div>
                  <div className="text-2xl font-bold text-[#252321] font-serif">{formatNumber(reportCustomerEngagement.totalRatings)}</div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-[#77716C]">No engagement data available</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
