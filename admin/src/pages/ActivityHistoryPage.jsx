import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getActivityStats, getAdminActivity, exportActivityCSV, exportActivityPDF } from '../services/adminApi';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import {
  History,
  Clock,
  Tag,
  User,
  Table as TableIcon,
  Edit2,
  ChevronRight,
  X,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Menu as MenuIcon,
  Mail,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Download,
  Filter,
  Search,
  Calendar,
  FileText,
} from 'lucide-react';

const MODULE_LABELS = {
  menu: 'Menu',
  category: 'Category',
  table: 'Table',
  special: 'Specials',
  settings: 'Settings',
  ai_assistant: 'AI Assistant',
  ratings: 'Ratings',
  feedback: 'Feedback',
  activity: 'Activity',
};

const MODULE_COLORS = {
  menu: 'bg-orange-50 text-orange-600 border-orange-200',
  category: 'bg-purple-50 text-purple-600 border-purple-200',
  table: 'bg-indigo-50 text-indigo-600 border-indigo-200',
  special: 'bg-amber-50 text-amber-600 border-amber-200',
  settings: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  ai_assistant: 'bg-cyan-50 text-cyan-600 border-cyan-200',
  ratings: 'bg-rose-50 text-rose-600 border-rose-200',
  feedback: 'bg-blue-50 text-blue-600 border-blue-200',
  activity: 'bg-slate-50 text-slate-600 border-slate-200',
};

const STATUS_CONFIG = {
  success: { label: 'Success', color: 'bg-emerald-50 text-emerald-600 border-emerald-200', icon: CheckCircle2 },
  failed: { label: 'Failed', color: 'bg-rose-50 text-rose-600 border-rose-200', icon: AlertCircle },
  warning: { label: 'Warning', color: 'bg-amber-50 text-amber-600 border-amber-200', icon: Sparkles },
};

const PALETTE = {
  primary: '#F47732',
  espresso: '#49352F',
  ivory: '#F8F5F1',
  charcoal: '#252321',
  beige: '#E9E3DC',
  secondaryText: '#77716C',
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDateShort = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const truncate = (str, len = 80) => {
  if (!str) return '—';
  return str.length > len ? str.substring(0, len) + '...' : str;
};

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
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

export const ActivityHistoryPage = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [filters, setFilters] = useState({ module: '', startDate: '', endDate: '', search: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [filterError, setFilterError] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
const socketRef = useRef(null);

const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  const fetchStats = useCallback(async () => {
    try {
      const data = await getActivityStats();
      setStats(data);
    } catch (err) {
      console.error('Error fetching activity stats:', err);
    }
  }, []);

  const fetchActivities = useCallback(async (page = 1) => {
    setLoading(true);
    setFilterError(null);
    try {
      const params = {
        page,
        limit: 20,
        ...(filters.module && { module: filters.module }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
        ...(filters.search && { search: filters.search }),
      };
      const res = await getAdminActivity(params);
      setActivities(res.data || []);
      setPagination(res.pagination || { page: 1, limit: 20, total: 0, pages: 1 });
    } catch (err) {
      console.error('Error fetching activity:', err);
      setFilterError('Failed to load activities.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchStats();
    fetchActivities();
  }, [fetchStats, fetchActivities]);

  useEffect(() => {
    import('socket.io-client').then(({ io }) => {
      const socket = io('http://localhost:5000', {
        transports: ['websocket', 'polling'],
      });
      socketRef.current = socket;

      socket.on('activity:updated', () => {
        // Refetch stats and activities without resetting filters
        fetchStats();
        fetchActivities(pagination.page);
      });

      return () => {
        socket.disconnect();
        socketRef.current = null;
      };
    });
  }, [fetchStats, fetchActivities, pagination.page]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setFilterError(null);
  };

  const handleApplyFilter = async () => {
    // Validate dates: From must not be after To
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      setFilterError('From date must be before To date');
      return;
    }
    setFilterError(null);
    await fetchActivities(1);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApplyFilter();
    }
  };

  const handleClear = () => {
    setSearchQuery('');
    setFilters({ module: '', startDate: '', endDate: '', search: '' });
    setFilterError(null);
    fetchActivities(1);
  };

  const handleOpenDetail = (activity) => {
    setSelectedActivity(activity);
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setSelectedActivity(null);
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const params = {
        ...(filters.module && { module: filters.module }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
        ...(filters.search && { search: filters.search }),
      };
      const queryString = new URLSearchParams(params).toString();

      // Check if there are matching rows first
      const jsonRes = await fetch(`http://localhost:5000/api/admin/activity/export/json?${queryString}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('qissa_admin_token')}` },
      });

      if (!jsonRes.ok) {
        throw new Error(`Server error: ${jsonRes.status}`);
      }

      const jsonData = await jsonRes.json();
      const rows = jsonData.data || [];

      if (rows.length === 0) {
        alert('No activity records found for the selected filters. Nothing to export.');
        return;
      }

      const res = await fetch(`http://localhost:5000/api/admin/activity/export?${queryString}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('qissa_admin_token')}` },
      });

      if (!res.ok) {
        throw new Error(`Export failed: ${res.status}`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `activity-history-${todayStr}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export CSV failed:', err);
      alert(`Export CSV failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      const params = {
        ...(filters.module && { module: filters.module }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
        ...(filters.search && { search: filters.search }),
      };
      const queryString = new URLSearchParams(params).toString();

      const res = await fetch(`http://localhost:5000/api/admin/activity/export/json?${queryString}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('qissa_admin_token')}` },
      });

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }

      const jsonData = await res.json();
      const rows = jsonData.data || [];

      if (rows.length === 0) {
        alert('No activity records found for the selected filters. Nothing to export.');
        return;
      }

      const pdf = new jsPDF('l', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Qissa Admin – Activity History', 14, 14);

      pdf.setFontSize(10);
      pdf.setFont('helvetica', 'normal');
      const nowIST = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
      });
      pdf.text(`Generated: ${nowIST}`, 14, 22);

      let filterLines = [];
      if (filters.module) filterLines.push(`Module: ${MODULE_LABELS[filters.module] || filters.module}`);
      if (filters.startDate) filterLines.push(`From: ${filters.startDate}`);
      if (filters.endDate) filterLines.push(`To: ${filters.endDate}`);
      if (filters.search) filterLines.push(`Search: ${filters.search}`);
      if (filterLines.length > 0) {
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Filters:', 14, 30);
        pdf.setFont('helvetica', 'normal');
        filterLines.forEach((line, i) => {
          pdf.text(line, 14, 30 + (i + 1) * 5);
        });
      }

      const tableStartY = filterLines.length > 0 ? 30 + filterLines.length * 5 + 8 : 30;

      const tableColumns = ['Date & Time', 'Action', 'Description', 'Module', 'Performed By'];
      const tableRows = rows.map((a) => [
        new Date(a.createdAt).toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit',
        }),
        a.action || '',
        a.description || '',
        MODULE_LABELS[a.module] || a.module || '',
        a.performedByName || '',
      ]);

      pdf.autoTable({
        head: [tableColumns],
        body: tableRows,
        startY: tableStartY,
        headStyles: { fillColor: [244, 119, 50], textColor: [255, 255, 255], fontSize: 8 },
        bodyStyles: { fontSize: 7, cellPadding: 3 },
        columnStyles: {
          0: { cellWidth: 28 },
          1: { cellWidth: 30 },
          2: { cellWidth: 60 },
          3: { cellWidth: 22 },
          4: { cellWidth: 30 },
        },
        didDrawPage: (data) => {
          pdf.setFontSize(7);
          pdf.setFont('helvetica', 'normal');
          pdf.text(`Page ${data.pageNumber}`, pageWidth - 14, pageHeight - 8);
        },
      });

      pdf.save(`activity-history-${todayStr}.pdf`);
    } catch (err) {
      console.error('Export PDF failed:', err);
      alert(`Export PDF failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="max-w-7xl mx-auto py-20 text-center">
        <div className="inline-block w-8 h-8 border-4 border-[#F47732] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-[#77716C]">Loading activity history...</p>
      </div>
    );
  }

  const moduleCounts = {};
  (Array.isArray(stats?.byModule) ? stats.byModule : []).forEach((m) => { moduleCounts[m._id] = m.count; });

  const rangeOptions = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: '90d', label: 'Last 90 Days' },
  ];

  const today = new Date().toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F5F1] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#252321]">
              Activity History
            </h1>
            <p className="text-xs text-[#77716C] mt-1">
              Audit log of all administrative actions across the Qissa management portal.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              disabled={exporting}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-xs font-semibold hover:bg-[#F8F5F1] transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" /> {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
            <button
              onClick={handleExportPDF}
              disabled={exporting}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-xs font-semibold hover:bg-[#F8F5F1] transition-colors disabled:opacity-50"
            >
              <FileText className="w-3.5 h-3.5" /> {exporting ? 'Exporting...' : 'Export PDF'}
            </button>
            <button
              onClick={fetchStats}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-xs font-semibold hover:bg-[#F8F5F1] transition-colors"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Refresh
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <KpiCard
            label="Total Activities"
            value={formatNumber(stats?.totalActivities || 0)}
            sub="All logged actions"
            icon={History}
            color="bg-[#49352F] text-white border-[#62483F]"
          />
          <KpiCard
            label="Menu Actions"
            value={formatNumber(stats?.menuActions || 0)}
            sub="Menu, category & special changes"
            icon={Mail}
            color="bg-orange-50 text-orange-600 border-orange-200"
          />
          <KpiCard
            label="Settings Changes"
            value={formatNumber(stats?.settingsChanges || 0)}
            sub="Restaurant & AI config"
            icon={Sparkles}
            color="bg-emerald-50 text-emerald-600 border-emerald-200"
          />
          <KpiCard
            label="Table & QR"
            value={formatNumber(stats?.tableAndQr || 0)}
            sub="Table and QR ops"
            icon={TableIcon}
            color="bg-indigo-50 text-indigo-600 border-indigo-200"
          />
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm mb-6">
          {filterError && (
            <div className="mb-3 p-3 rounded-xl bg-[#F8F5F1] border border-[#E9E3DC] text-[10px] text-[#B3261E] flex items-center gap-2">
              <AlertCircle className="w-3 h-3" />
              {filterError}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); handleApplyFilter(); }} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#77716C] absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search action, description, or admin..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E9E3DC] bg-[#F8F5F1] text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
              />
            </div>
            <select
              value={filters.module}
              onChange={(e) => handleFilterChange('module', e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E9E3DC] bg-[#F8F5F1] text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            >
              <option value="">All Modules</option>
              {Object.entries(MODULE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E9E3DC] bg-[#F8F5F1] text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
              />
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E9E3DC] bg-[#F8F5F1] text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#F47732] hover:bg-[#D14E1E] text-white text-xs font-bold rounded-xl transition-colors"
            >
              <Filter className="w-3.5 h-3.5" /> Filter
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 rounded-xl border border-[#E9E3DC] text-[#252321] text-xs font-bold hover:bg-[#F8F5F1] transition-colors"
            >
              Clear
            </button>
          </form>
        </div>

        {/* Activity Table */}
        <div className="bg-white rounded-3xl border border-[#E9E3DC] shadow-sm overflow-hidden">
          <div className="p-5 border-b border-[#E9E3DC] flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-base text-[#252321]">
                Activity Log
              </h3>
              <p className="text-xs text-[#77716C] mt-0.5">
                Showing {activities.length} of {pagination.total} activities
              </p>
            </div>
            <span className="text-xs text-[#77716C] font-medium">
              Page {pagination.page} of {pagination.pages}
            </span>
          </div>

          {activities.length === 0 ? (
            <div className="p-12 text-center text-[#77716C]">
              <History className="w-12 h-12 text-[#E0D7C9] mb-3" />
              <p>No activity records found.</p>
              {filters.module || filters.startDate || filters.endDate || filters.search ? (
                <button
                  onClick={handleClear}
                  className="mt-4 text-xs text-[#F47732] font-semibold underline hover:text-[#D14E1E]"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="lg:block hidden overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8F5F1] border-b border-[#E9E3DC] text-[#77716C] uppercase text-[10px] font-bold">
                    <tr>
                      <th className="p-3">Date & Time</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Description</th>
                      <th className="p-3 w-16">Module</th>
                      <th className="p-3">Performed By</th>
                      <th className="p-3 w-16">Status</th>
                      <th className="p-3 w-24 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E3DC]">
                    {activities.map((activity) => {
                      const statusCfg = STATUS_CONFIG[activity.status];
                      const modColor = MODULE_COLORS[activity.module];
                      return (
                        <tr
                          key={activity._id}
                          className="hover:bg-[#FAF6F0]/50 transition-colors cursor-pointer group"
                          onClick={() => handleOpenDetail(activity)}
                        >
                          <td className="p-3">
                            <div className="text-[#252321] font-medium text-sm">{formatDateShort(activity.createdAt)}</div>
                            <div className="text-[10px] text-[#77716C]">{new Date(activity.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium text-[#252321] truncate">{activity.action}</div>
                          </td>
                          <td className="p-3">
                            <span className="text-[#77716C] line-clamp-2">{truncate(activity.description, 100)}</span>
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${modColor}`}
                            >
                              {MODULE_LABELS[activity.module] || activity.module}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="font-medium text-[#252321] truncate">{activity.performedByName}</div>
                            <div className="text-[10px] text-[#77716C]">{activity.performedByEmail}</div>
                          </td>
                          <td className="p-3">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusCfg.color}`}
                            >
                              {statusCfg.label}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenDetail(activity);
                              }}
                              className="p-1.5 text-[#F47732] hover:text-[#D14E1E] rounded-lg hover:bg-[#F8F5F0] transition-colors"
                              title="View Details"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile stacked cards */}
              <div className="hidden lg:flex lg:flex-col lg:gap-3 p-3">
                {activities.map((activity) => {
                  const statusCfg = STATUS_CONFIG[activity.status];
                  const modColor = MODULE_COLORS[activity.module];
                  return (
                    <div key={activity._id} className="border border-[#E9E3DC] rounded-2xl p-4 bg-[#F8F5F1]/30 cursor-pointer hover:bg-[#FAF6F0]/50 transition-colors" onClick={() => handleOpenDetail(activity)}>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="text-[#252321] font-medium text-sm">{formatDateShort(activity.createdAt)}</div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${modColor}`}>
                              {MODULE_LABELS[activity.module] || activity.module}
                            </span>
                          </div>
                          <div className="font-medium text-[#252321] truncate">{activity.action}</div>
                          <div className="text-[11px] text-[#77716C] mt-1 line-clamp-2">{truncate(activity.description, 100)}</div>
                          <div className="mt-2 flex items-center gap-3 text-[10px] text-[#77716C]">
                            <span className="flex items-center gap-1">
                              <span className="font-medium text-[#252321]">{activity.performedByName}</span>
                            </span>
                            <span className="font-mono text-[#77716C]">{activity.performedByEmail}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusCfg.color}`}
                          >
                            {statusCfg.label}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenDetail(activity);
                            }}
                            className="p-2 text-[#F47732] hover:text-[#D14E1E] rounded-lg hover:bg-[#F8F5F0] transition-colors"
                            title="View Details"
                            aria-label="View Details"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-3 text-[10px] text-[#77716C]">
                        <span className="flex items-center gap-1">
                          <span className="font-medium text-[#252321]">{statusCfg.label}</span>
                        </span>
                        <span className="font-mono text-[#77716C]">{activity._id.slice(-6)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="p-4 border-t border-[#E9E3DC] flex items-center justify-between text-xs">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchActivities(pagination.page - 1)}
                className="px-3 py-1.5 rounded-xl border border-[#E9E3DC] disabled:opacity-40 flex items-center gap-1 font-semibold"
              >
                <ChevronRight className="w-3 h-3 rotate-180" />
                <span>Previous</span>
              </button>
              <span className="text-[#77716C]">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                disabled={pagination.page >= pagination.pages}
                onClick={() => fetchActivities(pagination.page + 1)}
                className="px-3 py-1.5 rounded-xl border border-[#E9E3DC] disabled:opacity-40 flex items-center gap-1 font-semibold"
              >
                <span>Next</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Activity Detail Drawer */}
      {drawerOpen && selectedActivity && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 flex items-center justify-center" onClick={handleCloseDrawer}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-[#E9E3DC]" onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b border-[#E9E3DC] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <History className="w-6 h-6 text-[#F47732]" />
                  <div>
                    <h3 className="font-serif font-bold text-base text-[#252321]">Activity Details</h3>
                    <span className="text-[10px] text-[#77716C]">Log #{selectedActivity._id.slice(-6)}</span>
                  </div>
                </div>
                <button
                  onClick={handleCloseDrawer}
                  className="p-2 text-[#77716C] hover:text-[#252321] rounded-lg hover:bg-[#F8F5F0] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto max-h-[60vh]">
                {/* Action */}
                <div className="mb-4">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                    Action
                  </label>
                  <div className="flex items-start gap-3">
                    <div className={`text-xs font-bold px-2 py-0.5 rounded-full border ${STATUS_CONFIG[selectedActivity.status].color}`}>
                      {STATUS_CONFIG[selectedActivity.status].label}
                    </div>
                    <div className="text-[#252321] font-medium">{selectedActivity.action}</div>
                  </div>
                </div>

                {/* Meta Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">Module</label>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full border ${MODULE_COLORS[selectedActivity.module]}`}
                    >
                      {MODULE_LABELS[selectedActivity.module] || selectedActivity.module}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">Performed By</label>
                    <p className="text-[#252321] font-medium">{selectedActivity.performedByName}</p>
                    <p className="text-[10px] text-[#77716C]">{selectedActivity.performedByEmail}</p>
                  </div>
                  <div className="p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">Date & Time</label>
                    <p className="text-[#252321] font-medium">{formatDate(selectedActivity.createdAt)}</p>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-6">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                    Description
                  </label>
                  <div className="p-4 rounded-2xl border border-[#E9E3DC] bg-white text-[#252321] leading-relaxed whitespace-pre-wrap">
                    {selectedActivity.description}
                  </div>
                </div>

                {/* Previous Value */}
                {selectedActivity.previousValue && (
                  <div className="mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                      Previous Value
                    </label>
                    <div className="p-4 rounded-2xl border border-[#E9E3DC] bg-[#FAF6F0] font-mono text-[10px] text-[#77716C] whitespace-pre-wrap break-all">
                      {JSON.stringify(selectedActivity.previousValue, null, 2)}
                    </div>
                  </div>
                )}

                {/* Updated Value */}
                {selectedActivity.updatedValue && (
                  <div className="mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                      Updated Value
                    </label>
                    <div className="p-4 rounded-2xl border border-[#E9E3DC] bg-[#F0FDF4] font-mono text-[10px] text-emerald-700 whitespace-pre-wrap break-all">
                      {JSON.stringify(selectedActivity.updatedValue, null, 2)}
                    </div>
                  </div>
                )}

                {/* Related Record */}
                {selectedActivity.relatedRecordId && (
                  <div className="mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                      Related Record
                    </label>
                    <div className="flex items-center gap-3 p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                      <TableIcon className="w-4 h-4 text-[#77716C]" />
                      <div>
                        <div className="text-[#252321] font-medium">{selectedActivity.relatedRecordModel || 'Record'}</div>
                        <div className="text-[10px] text-[#77716C] font-mono">{selectedActivity.relatedRecordId}</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Metadata */}
                {selectedActivity.metadata && (
                  <div className="mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                      Metadata
                    </label>
                    <div className="p-4 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1] font-mono text-[10px] text-[#77716C] whitespace-pre-wrap break-all">
                      {JSON.stringify(selectedActivity.metadata, null, 2)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
