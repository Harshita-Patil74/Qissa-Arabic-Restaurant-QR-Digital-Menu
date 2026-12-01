import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import {
  getAiAssistantSettings,
  updateAiAssistantSettings,
  getAiAssistantQuickQuestions,
  createAiAssistantQuickQuestion,
  updateAiAssistantQuickQuestion,
  deleteAiAssistantQuickQuestion,
  reorderAiAssistantQuickQuestions,
  getAiAssistantAnalytics,
} from '../services/adminApi';
import {
  Bot,
  Settings,
  Sliders,
  List,
  BarChart3,
  MessageCircle,
  Save,
  Plus,
  Trash2,
  Edit,
  ChevronUp,
  ToggleRight,
  ToggleLeft,
  ArrowLeft,
  Share2,
  MinusCircle,
  Search,
  AlertCircle,
  X,
  RotateCcw,
  Send,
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

const TAB_ICONS = {
  configuration: Settings,
  recommendations: Sliders,
  questions: List,
  analytics: BarChart3,
  preview: MessageCircle,
};

const TAB_LABELS = {
  configuration: 'Configuration',
  recommendations: 'Recommendation Settings',
  questions: 'Quick Questions',
  analytics: 'Conversation Analytics',
  preview: 'Live Preview',
};

// ── Export Helpers ──
const exportToCsv = (filename, headers, rows) => {
  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h];
          return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
        })
        .join(',')),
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

// ── SVG Chart Components (shared with AnalyticsPage) ──
const LineChart = ({ data, width, height, label = 'Value', color = PALETTE.primary }) => {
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
  const pathD = points.map((p, i) => (i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`)).join('');
  return (
    <svg width={width} height={height} className="block">
      <line x1={40} y1={40} x2={40 + chartWidth} y2={40} stroke={PALETTE.beige} strokeWidth={1} />
      <line x1={40} y1={40 + chartHeight / 2} x2={40 + chartWidth} y2={40 + chartHeight / 2} stroke={PALETTE.beige} strokeWidth={1} />
      <line x1={40} y1={40 + chartHeight} x2={40 + chartWidth} y2={40 + chartHeight} stroke={PALETTE.beige} strokeWidth={1} />
      <path d={pathD} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={4} fill={color} stroke={PALETTE.ivory} strokeWidth={2} />
      ))}
      {labels.map((label, i) => {
        const x = 40 + i * stepX;
        return (
          <text
            key={i}
            x={x}
            y={40 + chartHeight + 20}
            textAnchor="middle"
            fontSize={10}
            fill={PALETTE.secondaryText}
            fontFamily="system-ui, sans-serif"
          >
            {label}
          </text>
        );
      })}
      {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => {
        const val = minVal + (maxVal - minVal) * pct;
        const y = 40 + chartHeight - pct * chartHeight;
        return (
          <text
            key={i}
            x={30}
            y={y + 4}
            textAnchor="end"
            fontSize={10}
            fill={PALETTE.secondaryText}
            fontFamily="system-ui, sans-serif"
          >
            {Math.round(val).toLocaleString()}
          </text>
        );
      })}
    </svg>
  );
};

const BarChart = ({ data, width, height, color = PALETTE.primary, horizontal = false }) => {
  if (!data || data.length === 0) return null;
  const values = data.map((d) => d.value || d.views || d.scans || d.count || 0);
  const labels = data.map((d) => d.label || d.name || d.dish || d.category || d._id || '');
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
                  {labels[i].length > 15 ? labels[i].substring(0, 12) + '...' : labels[i]}
                </text>
              </g>
            );
          })}
    </svg>
  );
};

const DoughnutChart = ({ data, width, height }) => {
  if (!data || data.length === 0) return null;
  const values = data.map((d) => d.value || d.views || d.count || 0);
  const labels = data.map((d) => d.label || d.name || d.category || d._id || '');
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
    startAngle = endAngle;
    return {
      pathD,
      color: ['#F47732', '#49352F', '#C9953C', '#8C8275', '#252321'][i % 5],
      label: labels[i],
      value: v,
      percent: ((v / total) * 100).toFixed(1),
      labelX,
      labelY,
    };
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

const formatNumber = (num) => {
  if (num == null) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

// ── Toggle Switch ──
const ToggleSwitch = ({ checked, onChange, label }) => (
  <div className="flex items-center gap-3">
    <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-[#252321]">
      {label}
    </label>
    <button
      onClick={onChange}
      className={`relative inline-block w-10 h-6 rounded-full transition-colors duration-200 focus:outline-none ${
        checked ? 'bg-[#F47732]' : 'bg-[#E9E3DC]'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
          checked ? 'translate-x-4' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

const DEFAULT_QUICK_QUESTIONS = [
  'What are your popular dishes?',
  'Suggest vegetarian dishes.',
  'What desserts are available?',
  'Show me spicy food.',
  'What are today\'s specials?',
  'Recommend something mild.',
];

export const AIAssistantManagementPage = () => {
  const [activeTab, setActiveTab] = useState('configuration');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Settings state
  const [settings, setSettings] = useState({
    isEnabled: true,
    welcomePopupEnabled: true,
    assistantName: 'Qissa Food Assistant',
    description: 'Your AI dining guide for authentic Arabic cuisine',
    systemInstructions:
      'You are a helpful food assistant for Qissa Arabic Restaurant. Recommend only real menu items. Never invent dish names, prices, or ingredients. Respect availability and dietary preferences.',
    welcomeMessage:
      'Marhaba! 👋 Welcome to Qissa. Looking for something specific? Ask me for spicy grills, hearty rice, mezze, or sweet desserts!',
    fallbackMessage:
      'I could not find exact dishes matching your search. Try picking from the categories below or browse our signature platters!',
    responseTone: 'friendly',
    recommendationStyle: 'image-first',
    maxRecommendations: 6,
    recommendationToggles: {
      vegetarian: true,
      nonVegetarian: true,
      spicy: true,
      mild: true,
      popularDishes: true,
      todaysSpecials: true,
      desserts: true,
      ingredientBased: true,
    },
  });

  // Quick questions state
  const [quickQuestions, setQuickQuestions] = useState([]);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [editText, setEditText] = useState('');
  const [draggingId, setDraggingId] = useState(null);

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [analyticsRange, setAnalyticsRange] = useState('30d');
  const [viewAllQuestions, setViewAllQuestions] = useState(false);
  const [viewAllRecommended, setViewAllRecommended] = useState(false);
  const analyticsSocketRef = useRef(null);

  // Preview state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMessages, setPreviewMessages] = useState([]);
  const [previewInput, setPreviewInput] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewSessionId] = useState(() => `preview_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

  const fetchSettings = useCallback(async () => {
    try {
      const data = await getAiAssistantSettings();
      setSettings(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const fetchQuestions = useCallback(async () => {
    try {
      const data = await getAiAssistantQuickQuestions();
      setQuickQuestions(data);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    try {
      const data = await getAiAssistantAnalytics(analyticsRange);
      setAnalytics(data);
    } catch (err) {
      setError(err.message);
    }
  }, [analyticsRange]);

  useEffect(() => {
    fetchSettings();
    fetchQuestions();
    fetchAnalytics();
  }, [fetchSettings, fetchQuestions, fetchAnalytics]);

  // Socket listener for real-time chat analytics updates
  useEffect(() => {
    analyticsSocketRef.current = io('http://localhost:5000', {
      transports: ['websocket', 'polling'],
    });

    analyticsSocketRef.current.on('chat:updated', () => {
      // Refetch analytics without resetting the range
      fetchAnalytics();
    });

    return () => {
      if (analyticsSocketRef.current) {
        analyticsSocketRef.current.disconnect();
        analyticsSocketRef.current = null;
      }
    };
  }, [fetchAnalytics]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateAiAssistantSettings(settings);
      // Sync quickChips from settings if needed
      setSaving(false);
    } catch (err) {
      setSaving(false);
      setError(err.message);
    }
  };

  const handleAddQuestion = async () => {
    const text = prompt('Enter the quick question:');
    if (!text || !text.trim()) return;
    try {
      const created = await createAiAssistantQuickQuestion({
        question: text.trim(),
        isEnabled: true,
        sortOrder: Date.now(),
      });
      setQuickQuestions((prev) => [...prev, created].sort((a, b) => a.sortOrder - b.sortOrder));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditQuestion = (q) => {
    setEditingQuestion(q._id);
    setEditText(q.question);
  };

  const handleSaveEdit = async (id) => {
    if (!editText.trim()) return;
    try {
      await updateAiAssistantQuickQuestion(id, { question: editText.trim() });
      setQuickQuestions((prev) =>
        prev.map((q) => (q._id === id ? { ...q, question: editText.trim() } : q))
      );
      setEditingQuestion(null);
      setEditText('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm('Delete this quick question?')) return;
    try {
      await deleteAiAssistantQuickQuestion(id);
      setQuickQuestions((prev) => prev.filter((q) => q._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleQuestion = async (q) => {
    try {
      await updateAiAssistantQuickQuestion(q._id, { isEnabled: !q.isEnabled });
      setQuickQuestions((prev) =>
        prev.map((item) => (item._id === q._id ? { ...item, isEnabled: !q.isEnabled } : item))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReorder = async (newOrder) => {
    try {
      await reorderAiAssistantQuickQuestions(newOrder);
      setQuickQuestions(newOrder);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDragStart = (id) => {
    setDraggingId(id);
  };

  const handleDragEnd = (id) => {
    setDraggingId(null);
  };

  // Preview chatbot
  const sendPreviewMessage = async (text, options = {}) => {
    if ((!text.trim() && !options.action) || previewLoading) return;
    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(),
    };
    setPreviewMessages((prev) => [...prev, userMsg]);
    setPreviewInput('');
    setPreviewLoading(true);
    try {
      // Use the same public API endpoint as the customer chatbot
      const res = await fetch('http://localhost:5000/api/public/assistant/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim(), sessionId: previewSessionId, ...options }),
      });
      const data = await res.json();
      const response = data.data;
      const botMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: response.reply,
        dishes: response.dishes || [],
        suggestions: response.suggestions || [],
      };
      setPreviewMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setPreviewMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: 'Preview mode: unable to connect to assistant. Please ensure the backend is running.',
          dishes: [],
        },
      ]);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePreviewSend = (e) => {
    e.preventDefault();
    sendPreviewMessage(previewInput);
  };

  const handlePreviewReset = async () => {
    try {
      await fetch('http://localhost:5000/api/public/assistant/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: previewSessionId }),
      });
      setPreviewMessages([]);
    } catch (err) {
      setError(err.message);
    }
  };

  const rangeOptions = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 90 Days' },
  ];

  const renderConfigurationTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
        <h3 className="text-sm font-bold text-[#252321] mb-4 flex items-center gap-2">
          <Settings className="w-4 h-4 text-[#F47732]" /> Assistant Configuration
        </h3>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Enable Assistant</label>
              <ToggleSwitch checked={settings.isEnabled} onChange={() => setSettings((s) => ({ ...s, isEnabled: !s.isEnabled }))} label="" />
            </div>
            <div>
              <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Welcome Popup</label>
              <ToggleSwitch checked={settings.welcomePopupEnabled} onChange={() => setSettings((s) => ({ ...s, welcomePopupEnabled: !s.welcomePopupEnabled }))} label="" />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Assistant Name</label>
            <input
              value={settings.assistantName}
              onChange={(e) => setSettings((s) => ({ ...s, assistantName: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
              placeholder="e.g. Qissa Food Assistant"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Welcome Message</label>
            <textarea
              value={settings.welcomeMessage}
              onChange={(e) => setSettings((s) => ({ ...s, welcomeMessage: e.target.value }))}
              rows={3}
              className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Description</label>
            <input
              value={settings.description}
              onChange={(e) => setSettings((s) => ({ ...s, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">System Instructions</label>
            <textarea
              value={settings.systemInstructions}
              onChange={(e) => setSettings((s) => ({ ...s, systemInstructions: e.target.value }))}
              rows={4}
              className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
              placeholder="You are a helpful food assistant..."
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Response Tone</label>
            <select
              value={settings.responseTone}
              onChange={(e) => setSettings((s) => ({ ...s, responseTone: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            >
              <option value="friendly">Friendly</option>
              <option value="professional">Professional</option>
              <option value="enthusiastic">Enthusiastic</option>
              <option value="formal">Formal</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Recommendation Style</label>
            <select
              value={settings.recommendationStyle}
              onChange={(e) => setSettings((s) => ({ ...s, recommendationStyle: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            >
              <option value="image-first">Image-First</option>
              <option value="text-first">Text-First</option>
              <option value="balanced">Balanced</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#77716C] uppercase tracking-wider block mb-2">Max Recommendations Per Response</label>
            <input
              type="number"
              value={settings.maxRecommendations}
              onChange={(e) => setSettings((s) => ({ ...s, maxRecommendations: Number(e.target.value) || 6 }))}
              className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 bg-[#F47732] hover:bg-[#D14E1E] disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </div>
  );

  const renderRecommendationsTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
        <h3 className="text-sm font-bold text-[#252321] mb-4 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#F47732]" /> Recommendation Settings
        </h3>
        <p className="text-xs text-[#77716C] mb-6">Control which recommendation categories the assistant can offer.</p>
        <div className="space-y-4">
          {[
            { key: 'vegetarian', label: 'Vegetarian Recommendations', desc: 'Allow veg-only dish suggestions' },
            { key: 'nonVegetarian', label: 'Non-Vegetarian Recommendations', desc: 'Allow meat-based dish suggestions' },
            { key: 'spicy', label: 'Spicy Food', desc: 'Recommend spicy dishes' },
            { key: 'mild', label: 'Mild Food', desc: 'Recommend mild/non-spicy dishes' },
            { key: 'popularDishes', label: 'Popular Dishes', desc: 'Include bestsellers and chef picks' },
            { key: 'todaysSpecials', label: "Today's Specials", desc: 'Include featured daily specials' },
            { key: 'desserts', label: 'Desserts', desc: 'Recommend sweet endings' },
            { key: 'ingredientBased', label: 'Ingredient-Based Recommendations', desc: 'Suggest by specific ingredients' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between p-4 rounded-xl border border-[#E9E3DC] hover:bg-[#F8F5F1] transition-colors">
              <div>
                <div className="text-[#252321] font-medium text-sm">{item.label}</div>
                <div className="text-[10px] text-[#77716C]">{item.desc}</div>
              </div>
              <ToggleSwitch
                checked={settings?.recommendationToggles?.[item.key] ?? true}
                onChange={() => setSettings((s) => ({
                  ...s,
                  recommendationToggles: { ...(s?.recommendationToggles || {}), [item.key]: !(s?.recommendationToggles?.[item.key]) },
                }))}
                label=""
              />
            </div>
          ))}
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 bg-[#F47732] hover:bg-[#D14E1E] disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors"
        >
          {saving ? 'Saving...' : 'Save Recommendation Settings'}
        </button>
      </div>
    </div>
  );

  const renderQuestionsTab = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-sm font-bold text-[#252321] flex items-center gap-2">
            <List className="w-4 h-4 text-[#F47732]" /> Quick Questions
          </h3>
          <p className="text-xs text-[#77716C]">Default suggested questions shown to customers.</p>
        </div>
        <button
          onClick={handleAddQuestion}
          className="flex items-center gap-2 px-4 py-2 bg-[#F47732] hover:bg-[#D14E1E] text-white text-xs font-bold rounded-xl transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Question
        </button>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-[#E9E3DC] shadow-sm">
        <div className="space-y-3">
          {quickQuestions.length === 0 ? (
            <div className="text-center py-12 text-[#77716C]">
              <p>No quick questions configured.</p>
              <button
                onClick={handleAddQuestion}
                className="mt-4 text-xs text-[#F47732] font-semibold underline hover:text-[#D14E1E]"
              >
                Add your first question
              </button>
            </div>
          ) : (
            quickQuestions.map((q, idx) => (
              <div
                key={q._id}
                className="flex items-center gap-3 p-3 rounded-xl border border-[#E9E3DC] bg-white cursor-grab active:cursor-grabbing transition-colors"
              >
                <button
                  onDragStart={() => handleDragStart(q._id)}
                  onDragEnd={() => handleDragEnd(q._id)}
                  className="p-1 text-[#77716C] hover:text-[#F47732] cursor-grab"
                >
                  {draggingId === q._id ? <MinusCircle className="w-4 h-4 text-[#F47732]" /> : <ChevronUp className="w-3.5 h-3.5 text-[#77716C]" />}
                </button>
                {editingQuestion === q._id ? (
                  <div className="flex-1">
                    <input
                      autoFocus
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onBlur={() => handleSaveEdit(q._id)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(q._id)}
                      className="w-full px-3 py-2 rounded-xl border border-[#F47732] bg-white text-[#252321] text-sm focus:outline-none"
                    />
                  </div>
                ) : (
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-medium ${q.isEnabled ? 'text-[#252321]' : 'text-[#77716C]'}`}>{q.question}</span>
                      {!q.isEnabled && <span className="text-[10px] bg-orange-50 text-[#D14E1E] px-2 py-0.5 rounded-full">Disabled</span>}
                    </div>
                    <div className="text-[10px] text-[#77716C] mt-0.5">Sort order: {q.sortOrder}</div>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <ToggleSwitch checked={q.isEnabled} onChange={() => handleToggleQuestion(q)} label="" />
                  {editingQuestion === q._id ? (
                    <button
                      onClick={() => { setEditingQuestion(null); setEditText(''); }}
                      className="p-1.5 text-[#77716C] hover:text-[#F47732] rounded-lg hover:bg-[#F8F5F1]"
                      title="Cancel"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleEditQuestion(q)}
                        className="p-1.5 text-[#77716C] hover:text-[#F47732] rounded-lg hover:bg-[#F8F5F1]"
                        title="Edit"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q._id)}
                        className="p-1.5 text-[#77716C] hover:text-[#D14E1E] rounded-lg hover:bg-[#F8F5F1]"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {quickQuestions.length > 0 && (
        <div className="bg-[#F8F5F0] rounded-3xl p-5 border border-[#E9E3DC]">
          <p className="text-[10px] text-[#77716C] mb-3">Reorder questions by dragging. Changes save automatically.</p>
          <div className="flex items-center gap-2 text-xs text-[#77716C]">
            <span>💡 Default examples:</span>
            {DEFAULT_QUICK_QUESTIONS.map((q, i) => (
              <span key={i} className="ml-2 truncate max-w-[200px]">{q}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderAnalyticsTab = () => (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h2 className="font-serif text-xl font-bold text-[#252321]">Conversation Analytics</h2>
        <div className="flex gap-2">
          {rangeOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setAnalyticsRange(opt.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                analyticsRange === opt.value
                  ? 'bg-[#F47732] text-white border-[#F47732]'
                  : 'bg-white text-[#252321] border-[#E9E3DC] hover:border-[#F47732]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {!analytics ? (
        <div className="text-center py-20 text-[#77716C]">Loading analytics...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <KpiCard
              label="Total Conversations"
              value={formatNumber(analytics.totalConversations)}
              sub="AI assistant sessions"
              icon={Bot}
              color="bg-orange-50 text-[#F47732] border-orange-200"
            />
            <KpiCard
              label="Total Questions"
              value={formatNumber(analytics.totalQuestions)}
              sub="User messages sent to the assistant"
              icon={Search}
              color="bg-blue-50 text-blue-600 border-blue-200"
            />
            <KpiCard
              label="AI Interactions"
              value={formatNumber(analytics.totalAiInteractions || 0)}
              sub="Assistant responses with recommendations"
              icon={Bot}
              color="bg-indigo-50 text-indigo-600 border-indigo-200"
            />
            <KpiCard
              label="No-Result Queries"
              value={formatNumber(analytics.noResultQueries)}
              sub="Searches with no matches"
              icon={AlertCircle}
              color="bg-rose-50 text-rose-600 border-rose-200"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C]">
                  Most Frequently Asked Questions
                </h3>
                {(analytics.topQuestions || []).length > 5 && (
                  <button
                    onClick={() => setViewAllQuestions(!viewAllQuestions)}
                    className="text-[10px] text-[#F47732] font-semibold underline hover:text-[#D14E1E]"
                  >
                    {viewAllQuestions ? 'Show less' : 'View all'}
                  </button>
                )}
              </div>
              <div className={`space-y-2 ${viewAllQuestions ? '' : 'max-h-[340px] overflow-y-auto'}`}>
                {(analytics.topQuestions || []).map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F5F0]">
                    <div className="flex flex-col">
                      <div className="text-[#252321] font-medium text-sm">{item.dish}</div>
                      <div className="text-[10px] text-[#77716C]">
                        {item.count === 1 ? '1 ask' : `${item.count} asks`}
                      </div>
                    </div>
                    <div className="text-[#F47732] font-bold">{item.count}</div>
                  </div>
                ))}
                {(analytics.topQuestions || []).length === 0 && (
                  <div className="text-center py-8 text-[#77716C]">No question data available</div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C]">
                  Most Recommended Dishes
                </h3>
                {(analytics.topRecommendedDishes || []).length > 5 && (
                  <button
                    onClick={() => setViewAllRecommended(!viewAllRecommended)}
                    className="text-[10px] text-[#F47732] font-semibold underline hover:text-[#D14E1E]"
                  >
                    {viewAllRecommended ? 'Show less' : 'View all'}
                  </button>
                )}
              </div>
              <div className={`space-y-2 ${viewAllRecommended ? '' : 'max-h-[340px] overflow-y-auto'}`}>
                {(analytics.topRecommendedDishes || []).map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-[#F8F5F0]">
                    <div className="flex flex-col">
                      <div className="text-[#252321] font-medium text-sm">{item.dish}</div>
                      <div className="text-[10px] text-[#77716C]">
                        {item.count === 1 ? '1 recommendation' : `${item.count} recommendations`}
                      </div>
                    </div>
                    <div className="text-[#F47732] font-bold">{item.count}</div>
                  </div>
                ))}
                {(analytics.topRecommendedDishes || []).length === 0 && (
                  <div className="text-center py-8 text-[#77716C]">No recommendation data available</div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm mb-8">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">
              Popular Food Categories
            </h3>
            {(analytics.topCategories || []).length > 0 ? (
              <div className="space-y-3">
                {(analytics.topCategories || []).map((cat, i) => {
                  const pct = analytics.topCategoriesTotal > 0
                    ? Math.round((cat.count / analytics.topCategoriesTotal) * 100)
                    : 0;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-16 text-right text-[10px] text-[#77716C] font-medium">
                        {cat.category}
                      </div>
                      <div className="flex-1 h-2 bg-[#E9E3DC] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#F47732]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="w-8 text-right text-[10px] font-bold text-[#252321]">
                        {cat.count}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8 text-[#77716C]">No category data yet</div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#77716C] mb-4">
              Customer Engagement
            </h3>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-[#252321] font-serif">
                  {formatNumber(analytics.totalQuestions)}
                </div>
                <div className="text-[10px] text-[#77716C] uppercase tracking-wider">
                  Total Questions
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-[#252321] font-serif">
                  {formatNumber(analytics.totalAiInteractions || 0)}
                </div>
                <div className="text-[10px] text-[#77716C] uppercase tracking-wider">
                  AI Interactions
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  const renderPreviewTab = () => (
    <div className="relative">
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6 flex items-center gap-3">
        <Bot className="w-4 h-4 text-orange-600" />
        <span className="text-xs font-bold text-orange-700">PREVIEW MODE</span>
        <span className="text-[10px] text-[#77716C]">Changes to settings affect this preview</span>
      </div>

      <div className="bg-[#F8F5F1] rounded-3xl p-1 border border-[#E9E3DC] shadow-sm h-[600px] flex flex-col">
        <div className="h-14 px-4 bg-white border-b border-[#E9E3DC] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPreviewOpen(false)}
              className="p-1.5 -ml-1 text-[#252321] hover:text-[#F47732] rounded-full hover:bg-black/5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#F47732] text-white flex items-center justify-center shadow-xs">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-base text-[#252321] leading-tight">
                  {settings.assistantName || 'Qissa Food Assistant'}
                </h3>
                <span className="text-[11px] text-[#8C8275] block -mt-0.5">Assistant Preview</span>
              </div>
            </div>
          </div>
          <button
            onClick={handlePreviewReset}
            className="p-1.5 text-[#77716C] hover:text-[#D14E1E] rounded-full hover:bg-[#F8F5F0] transition-colors"
            title="Reset Preview"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {previewMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-[#77716C]">
              <Bot className="w-12 h-12 text-orange-200 mb-3" />
              <p>Start a conversation to test the assistant</p>
              <button
                onClick={() => sendPreviewMessage("Hi")}
                className="mt-4 text-xs text-[#F47732] font-semibold underline"
              >
                Send "Hi"
              </button>
            </div>
          )}
          {previewMessages.map((msg) => (
            <div key={msg.id} className="space-y-3">
              {msg.sender === 'user' ? (
                <div className="flex justify-end">
                  <div className="max-w-[82%] bg-[#F47732] text-white rounded-2xl rounded-tr-xs px-4 py-2.5 text-xs font-medium shadow-2xs leading-relaxed">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-orange-100 text-[#F47732] flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="max-w-[85%] bg-white border border-[#E9E3DC] rounded-2xl rounded-tl-xs p-3.5 text-xs text-[#252321] shadow-2xs leading-relaxed">
                      {msg.text}
                    </div>
                  </div>
                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="pl-9 pt-1 flex flex-wrap gap-1.5">
                      {msg.suggestions.map((chip, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => sendPreviewMessage(chip)}
                          className="px-2.5 py-1 rounded-full bg-white hover:bg-orange-50 border border-[#E9E3DC] hover:border-[#F47732] text-[#6B655D] hover:text-[#F47732] text-[11px] font-medium transition-all shadow-2xs hover:shadow-xs cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {previewLoading && (
            <div className="flex items-center gap-2 pl-9 text-xs text-[#8C8275]">
              <div className="w-2 h-2 rounded-full bg-[#F47732] animate-ping" />
              <span>Finding recommendations...</span>
            </div>
          )}
        </div>

        <div className="p-3 bg-white border-t border-[#E9E3DC] shrink-0">
          <form onSubmit={handlePreviewSend} className="flex items-center gap-2">
            <div className="flex-1 relative">
              <input
                type="text"
                value={previewInput}
                onChange={(e) => setPreviewInput(e.target.value)}
                placeholder="Ask the assistant..."
                className="w-full bg-[#F8F5F1] border border-[#E9E3DC] rounded-full px-4 py-2 text-xs text-[#252321] placeholder-[#8C8275] focus:outline-none focus:border-[#F47732] focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={previewLoading || !previewInput.trim()}
              className="w-9 h-9 rounded-full bg-[#F47732] hover:bg-[#D14E1E] disabled:opacity-50 text-white flex items-center justify-center shadow-xs transition-all cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'configuration':
        return renderConfigurationTab();
      case 'recommendations':
        return renderRecommendationsTab();
      case 'questions':
        return renderQuestionsTab();
      case 'analytics':
        return renderAnalyticsTab();
      case 'preview':
        return renderPreviewTab();
      default:
        return renderConfigurationTab();
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F5F1] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#252321]">
              AI Assistant Management
            </h1>
            <p className="text-xs text-[#77716C] mt-1">
              Configure the Food Assistant behavior, quick questions, and review conversation analytics.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#F47732] hover:bg-[#D14E1E] disabled:opacity-60 text-white text-sm font-bold rounded-xl transition-colors"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-8 border-b border-[#E9E3DC]">
          {Object.entries(TAB_LABELS).map(([key, label]) => {
            const Icon = TAB_ICONS[key];
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`-mb-px border-b-2 px-6 py-3 text-xs font-semibold transition-all ${
                  isActive
                    ? 'border-[#F47732] text-[#F47732] bg-orange-50'
                  : 'border-transparent text-[#77716C] hover:text-[#252321] hover:bg-[#F8F5F1]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#F47732]' : 'text-[#77716C]'}`} />
                <span className="ml-1.5">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        {/* Tab Content */}
        {renderTabContent()}
      </div>
    </div>
  );
};
