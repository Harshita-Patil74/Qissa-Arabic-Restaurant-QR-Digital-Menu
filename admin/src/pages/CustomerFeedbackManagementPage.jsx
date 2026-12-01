import React, { useState, useEffect, useCallback } from 'react';
import {
  getFeedbackStats,
  getAdminFeedback,
  getFeedbackById,
  updateFeedbackStatus,
  addFeedbackNote,
} from '../services/adminApi';
import {
  MessageSquare,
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
  Sparkles,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';

const CATEGORY_LABELS = {
  general: 'General Feedback',
  food_quality: 'Food Quality',
  menu_information: 'Menu Information',
  incorrect_price: 'Incorrect Price',
  missing_dish_information: 'Missing Dish Info',
  website_experience: 'Website Experience',
  ai_assistant: 'AI Assistant',
  suggestions: 'Suggestions',
  other: 'Other',
};

const CATEGORY_COLORS = {
  general: 'bg-blue-50 text-blue-600 border-blue-200',
  food_quality: 'bg-orange-50 text-orange-600 border-orange-200',
  menu_information: 'bg-purple-50 text-purple-600 border-purple-200',
  incorrect_price: 'bg-rose-50 text-rose-600 border-rose-200',
  missing_dish_information: 'bg-amber-50 text-amber-600 border-amber-200',
  website_experience: 'bg-indigo-50 text-indigo-600 border-indigo-200',
  ai_assistant: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  suggestions: 'bg-cyan-50 text-cyan-600 border-cyan-200',
  other: 'bg-slate-50 text-slate-600 border-slate-200',
};

const STATUS_CONFIG = {
  new: { label: 'New', color: 'bg-blue-50 text-blue-600 border-blue-200', icon: Clock },
  under_review: { label: 'Under Review', color: 'bg-amber-50 text-amber-600 border-amber-200', icon: Sparkles },
  resolved: { label: 'Resolved', color: 'bg-emerald-50 text-emerald-600 border-emerald-200', icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: 'bg-rose-50 text-rose-600 border-rose-200', icon: AlertCircle },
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

const truncate = (str, len = 60) => {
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

export const CustomerFeedbackManagementPage = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [filters, setFilters] = useState({ status: '', category: '', search: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const data = await getFeedbackStats();
      setStats(data);
    } catch (err) {
      console.error('Error fetching feedback stats:', err);
    }
  }, []);

  const fetchFeedbacks = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 20, ...(filters.status && { status: filters.status }), ...(filters.category && { category: filters.category }), ...(filters.search && { search: filters.search }) };
      const res = await getAdminFeedback(params);
      setFeedbacks(res.data || []);
      setPagination(res.pagination || { page: 1, limit: 20, total: 0, pages: 1 });
    } catch (err) {
      console.error('Error fetching feedback:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchStats();
    fetchFeedbacks();
  }, [fetchStats, fetchFeedbacks]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    fetchFeedbacks(1);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    handleFilterChange('search', searchQuery);
  };

  const handleStatusChange = async (id, status) => {
    if (!window.confirm(`Mark this feedback as ${status.replace('_', ' ')}?`)) return;
    setUpdatingStatus(true);
    try {
      await updateFeedbackStatus(id, status, statusNote);
      setStatusNote('');
      setSelectedFeedback(null);
      setDrawerOpen(false);
      fetchStats();
      fetchFeedbacks(pagination.page);
    } catch (err) {
      alert('Failed to update status: ' + err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async () => {
    if (!noteInput.trim()) return;
    if (!selectedFeedback) return;
    setAddingNote(true);
    try {
      await addFeedbackNote(selectedFeedback._id, noteInput.trim());
      setNoteInput('');
      const updated = await getFeedbackById(selectedFeedback._id);
      setSelectedFeedback(updated.data);
      fetchFeedbacks(pagination.page);
    } catch (err) {
      alert('Failed to add note: ' + err.message);
    } finally {
      setAddingNote(false);
    }
  };

  const handleOpenDetail = (feedback) => {
    setSelectedFeedback(feedback);
    setDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setDrawerOpen(false);
    setSelectedFeedback(null);
  };

  if (loading && !stats) {
    return (
      <div className="max-w-7xl mx-auto py-20 text-center">
        <div className="inline-block w-8 h-8 border-4 border-[#F47732] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-[#77716C]">Loading feedback data...</p>
      </div>
    );
  }

  const statusCounts = {
    new: stats?.newFeedback || 0,
    under_review: stats?.underReview || 0,
    resolved: stats?.resolved || 0,
    rejected: stats?.rejected || 0,
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F5F1] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#252321]">
              Customer Feedback
            </h1>
            <p className="text-xs text-[#77716C] mt-1">
              General feedback, suggestions, complaints, and reported issues from customers.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchStats}
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-xs font-semibold hover:bg-[#F8F5F1] transition-colors"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Refresh
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <KpiCard
            label="Total Feedback"
            value={stats?.totalFeedback || 0}
            sub="All submissions"
            icon={MessageSquare}
            color="bg-[#49352F] text-white border-[#62483F]"
          />
          <KpiCard
            label="New"
            value={statusCounts.new}
            sub="Awaiting review"
            icon={Clock}
            color="bg-blue-50 text-blue-600 border-blue-200"
          />
          <KpiCard
            label="Under Review"
            value={statusCounts.under_review}
            sub="Being assessed"
            icon={Sparkles}
            color="bg-amber-50 text-amber-600 border-amber-200"
          />
          <KpiCard
            label="Resolved"
            value={statusCounts.resolved}
            sub="Issue addressed"
            icon={CheckCircle2}
            color="bg-emerald-50 text-emerald-600 border-emerald-200"
          />
          <KpiCard
            label="Rejected"
            value={statusCounts.rejected}
            sub="Not actionable"
            icon={AlertCircle}
            color="bg-rose-50 text-rose-600 border-rose-200"
          />
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-3xl p-5 border border-[#E9E3DC] shadow-sm mb-6">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <MessageSquare className="w-4 h-4 text-[#77716C] absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subject, message, or customer..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E9E3DC] bg-[#F8F5F1] text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
              />
            </div>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E9E3DC] bg-[#F8F5F1] text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            >
              <option value="">All Statuses</option>
              <option value="new">New</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E9E3DC] bg-[#F8F5F1] text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
            >
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2 bg-[#F47732] hover:bg-[#D14E1E] text-white text-xs font-bold rounded-xl transition-colors"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                handleFilterChange('status', '');
                handleFilterChange('category', '');
              }}
              className="px-4 py-2 rounded-xl border border-[#E9E3DC] text-[#252321] text-xs font-bold hover:bg-[#F8F5F1] transition-colors"
            >
              Clear
            </button>
          </form>
        </div>

        {/* Feedback Table */}
        <div className="bg-white rounded-3xl border border-[#E9E3DC] shadow-sm overflow-hidden">
          <div className="p-5 border-b border-[#E9E3DC] flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-base text-[#252321]">
                Feedback Submissions
              </h3>
              <p className="text-xs text-[#77716C] mt-0.5">
                Showing {feedbacks.length} of {pagination.total} submissions
              </p>
            </div>
            <span className="text-xs text-[#77716C] font-medium">
              {pagination.page} of {pagination.pages}
            </span>
          </div>

          {feedbacks.length === 0 ? (
            <div className="p-12 text-center text-[#77716C]">
              <MessageSquare className="w-12 h-12 text-[#E0D7C9] mb-3" />
              <p>No feedback submissions found.</p>
              {filters.status || filters.category || filters.search ? (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    handleFilterChange('status', '');
                    handleFilterChange('category', '');
                  }}
                  className="mt-4 text-xs text-[#F47732] font-semibold underline hover:text-[#D14E1E]"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#F8F5F1] border-b border-[#E9E3DC] text-[#77716C] uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3 w-12">ID</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Subject</th>
                    <th className="p-3">Message Preview</th>
                    <th className="p-3 w-20">Related Dish</th>
                    <th className="p-3 w-20">Table</th>
                    <th className="p-3">Submitted</th>
                    <th className="p-3 w-20">Status</th>
                    <th className="p-3 w-24 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E3DC]">
                  {feedbacks.map((fb) => {
                    const statusCfg = STATUS_CONFIG[fb.status];
                    const catColor = CATEGORY_COLORS[fb.category];
                    return (
                      <tr
                        key={fb._id}
                        className="hover:bg-[#FAF6F0]/50 transition-colors cursor-pointer group"
                        onClick={() => handleOpenDetail(fb)}
                      >
                        <td className="p-3">
                          <span className="text-[#77716C] font-mono text-[10px]">{fb._id.slice(-6)}</span>
                        </td>
                        <td className="p-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${catColor}`}
                          >
                            {CATEGORY_LABELS[fb.category]}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="font-medium text-[#252321] truncate">{fb.subject}</div>
                          <div className="text-[10px] text-[#77716C] mt-0.5">{fb.customerName || 'Anonymous'}</div>
                        </td>
                        <td className="p-3">
                          <span className="text-[#77716C] line-clamp-2">{truncate(fb.message, 100)}</span>
                        </td>
                        <td className="p-3">
                          {fb.relatedDishId ? (
                            <span className="text-[10px] text-[#252321] font-medium truncate block max-w-[120px]">
                              {fb.relatedDishId.name || 'Dish'}
                            </span>
                          ) : (
                            <span className="text-[#77716C]">—</span>
                          )}
                        </td>
                        <td className="p-3">
                          {fb.tableNumber ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAF6F0] border border-[#E0D7C9] text-[11px] font-bold text-[#252321]">
                              Table {fb.tableNumber}
                            </span>
                          ) : (
                            <span className="text-[#77716C]">—</span>
                          )}
                        </td>
                        <td className="p-3 text-[#77716C]">
                          {formatDateShort(fb.createdAt)}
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
                              handleOpenDetail(fb);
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
          )}

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="p-4 border-t border-[#E9E3DC] flex items-center justify-between text-xs">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchFeedbacks(pagination.page - 1)}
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
                onClick={() => fetchFeedbacks(pagination.page + 1)}
                className="px-3 py-1.5 rounded-xl border border-[#E9E3DC] disabled:opacity-40 flex items-center gap-1 font-semibold"
              >
                <span>Next</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feedback Detail Drawer */}
      {drawerOpen && selectedFeedback && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 flex items-center justify-center" onClick={handleCloseDrawer}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col border border-[#E9E3DC]" onClick={(e) => e.stopPropagation()}>
              <div className="p-5 border-b border-[#E9E3DC] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-6 h-6 text-[#F47732]" />
                  <div>
                    <h3 className="font-serif font-bold text-base text-[#252321]">Feedback Details</h3>
                    <span className="text-[10px] text-[#77716C]">Submission #{selectedFeedback._id.slice(-6)}</span>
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
                {/* Subject */}
                <div className="mb-4">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                    Subject
                  </label>
                  <p className="text-[#252321] font-medium text-lg">{selectedFeedback.subject}</p>
                </div>

                {/* Meta Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">Category</label>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[selectedFeedback.category]}`}
                    >
                      {CATEGORY_LABELS[selectedFeedback.category]}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">Status</label>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full border ${STATUS_CONFIG[selectedFeedback.status].color}`}
                    >
                      {STATUS_CONFIG[selectedFeedback.status].label}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">Submitted</label>
                    <p className="text-[#252321] font-medium">{formatDate(selectedFeedback.createdAt)}</p>
                  </div>
                </div>

                {/* Message */}
                <div className="mb-6">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                    Message
                  </label>
                  <div className="p-4 rounded-2xl border border-[#E9E3DC] bg-white text-[#252321] leading-relaxed whitespace-pre-wrap">
                    {selectedFeedback.message}
                  </div>
                </div>

                {/* Related Dish */}
                {selectedFeedback.relatedDishId && (
                  <div className="mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                      Related Dish
                    </label>
                    <div className="flex items-center gap-3 p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                      <div className="w-12 h-12 rounded-xl bg-[#E0D7C9] flex items-center justify-center text-[10px] font-bold text-[#252321]">
                        {selectedFeedback.relatedDishId.name?.charAt(0) || 'D'}
                      </div>
                      <div>
                        <div className="text-[#252321] font-medium">{selectedFeedback.relatedDishId.name}</div>
                        <div className="text-[10px] text-[#77716C]">₹{selectedFeedback.relatedDishId.price}</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Table */}
                {selectedFeedback.tableNumber && (
                  <div className="mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                      Table Reference
                    </label>
                    <div className="flex items-center gap-3 p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                      <TableIcon className="w-4 h-4 text-[#77716C]" />
                      <div>
                        <div className="text-[#252321] font-medium">Table {selectedFeedback.tableNumber}</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Customer */}
                {selectedFeedback.customerName && (
                  <div className="mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                      Customer
                    </label>
                    <div className="flex items-center gap-3 p-3 rounded-2xl border border-[#E9E3DC] bg-[#F8F5F1]">
                      <User className="w-4 h-4 text-[#77716C]" />
                      <div>
                        <div className="text-[#252321] font-medium">{selectedFeedback.customerName}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Actions */}
              <div className="p-5 border-t border-[#E9E3DC] bg-[#F8F5F1]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#77716C]">
                    Status & Notes
                  </h3>
                  <div className="flex gap-2">
                    <select
                      value={selectedFeedback.status}
                      onChange={(e) => setStatusNote((prev) => prev)} // placeholder
                      disabled={updatingStatus}
                      className="px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
                    >
                      {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                        <option key={key} value={key}>
                          {cfg.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleStatusChange(selectedFeedback._id, selectedFeedback.status)}
                      disabled={updatingStatus}
                      className="px-4 py-2 bg-[#F47732] hover:bg-[#D14E1E] disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-colors"
                    >
                      {updatingStatus ? 'Updating...' : 'Update Status'}
                    </button>
                  </div>
                </div>

                {/* Add Note */}
                <div className="mt-4">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] block mb-1">
                    Add Internal Note
                  </label>
                  <textarea
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    rows={3}
                    placeholder="Add an internal note..."
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E3DC] bg-white text-[#252321] text-sm focus:outline-none focus:border-[#F47732]"
                  />
                  <button
                    onClick={handleAddNote}
                    disabled={addingNote || !noteInput.trim()}
                    className="mt-2 px-4 py-2 bg-[#F47732] hover:bg-[#D14E1E] disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-colors"
                  >
                    {addingNote ? 'Adding...' : 'Add Note'}
                  </button>
                </div>

                {/* Status History */}
                {selectedFeedback.statusHistory && selectedFeedback.statusHistory.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] mb-2">
                      Status History
                    </h4>
                    <div className="space-y-2">
                      {selectedFeedback.statusHistory.map((entry, i) => (
                        <div key={i} className="flex items-start gap-3 p-3 rounded-xl border border-[#E9E3DC] bg-white">
                          <div className="w-6 h-6 rounded-full bg-[#F47732]/10 text-[#F47732] flex items-center justify-center shrink-0">
                            <span className="text-[10px]">{i + 1}</span>
                          </div>
                          <div className="flex-1">
                            <div className="text-[#252321] font-medium text-sm">{entry.status}</div>
                            <div className="text-[10px] text-[#77716C] mt-0.5">
                              {entry.changedBy} • {formatDate(entry.changedAt)}
                            </div>
                            {entry.note && (
                              <div className="text-[10px] text-[#77716C] italic mt-1">
                                "{entry.note}"
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Admin Notes */}
                {selectedFeedback.adminNotes && selectedFeedback.adminNotes.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#77716C] mb-2">
                      Admin Notes
                    </h4>
                    <div className="space-y-2">
                      {selectedFeedback.adminNotes.map((note, i) => (
                        <div key={i} className="p-3 rounded-xl border border-[#E9E3DC] bg-[#F8F5F0]">
                          <div className="text-[10px] text-[#77716C] mb-1">
                            {note.addedBy} • {formatDate(note.addedAt)}
                          </div>
                          <div className="text-[#252321] text-sm">{note.note}</div>
                        </div>
                      ))}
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
