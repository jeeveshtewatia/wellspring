'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { AuditLog, PaginatedResponse } from '@/types';
import { 
  History, 
  Search, 
  Calendar, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  Activity,
  FileText,
  Clock,
  Terminal
} from 'lucide-react';

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', page.toString());
    params.set('limit', '20');
    if (actionFilter) params.set('action', actionFilter);
    if (startDate) params.set('startDate', new Date(startDate).toISOString());
    if (endDate) params.set('endDate', new Date(endDate).toISOString());

    try {
      const res = await api<PaginatedResponse<AuditLog>>(`/api/audit?${params.toString()}`);
      setLogs(res.data);
      setTotalPages(res.pagination.totalPages);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void fetchLogs(); }, [page, actionFilter, startDate, endDate]);

  const getActionStyles = (action: string) => {
    switch (action) {
      case 'CREATE': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'UPDATE': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'DELETE': return 'bg-red-50 text-red-600 border-red-100';
      case 'IMPORT': return 'bg-purple-50 text-purple-600 border-purple-100';
      case 'REORDER': return 'bg-amber-50 text-amber-600 border-amber-100';
      default: return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-bold text-slate-900 mb-2 font-heading tracking-tight">Audit Log</h1>
        <p className="text-slate-600 font-medium">Track and monitor all activities in your studio</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-slate-500 mr-2">
          <Filter size={18} />
          <span className="text-sm font-bold uppercase tracking-widest">Filters</span>
        </div>
        
        <div className="relative">
          <select
            value={actionFilter}
            onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
            className="appearance-none bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium outline-none focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700"
          >
            <option value="">All Actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="IMPORT">Import</option>
            <option value="REORDER">Reorder</option>
          </select>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
            <Activity size={14} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
              className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700"
            />
          </div>
          <span className="text-slate-400 font-bold">to</span>
          <div className="relative">
            <input
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
              className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-20 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-slate-600 font-medium">Fetching logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-20 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Terminal size={32} className="text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No logs found</h3>
            <p className="text-slate-500">Try adjusting your filters or check back later.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="text-left p-6 font-bold text-slate-500 uppercase tracking-widest text-[10px]">Timestamp</th>
                    <th className="text-left p-6 font-bold text-slate-500 uppercase tracking-widest text-[10px]">Event</th>
                    <th className="text-left p-6 font-bold text-slate-500 uppercase tracking-widest text-[10px]">Resource</th>
                    <th className="text-left p-6 font-bold text-slate-500 uppercase tracking-widest text-[10px]">Reference</th>
                    <th className="text-left p-6 font-bold text-slate-500 uppercase tracking-widest text-[10px]">Req ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/30 transition-colors group">
                      <td className="p-6">
                        <div className="flex items-center gap-2">
                          <Clock size={14} className="text-slate-400" />
                          <span className="text-slate-600 font-medium">{new Date(log.createdAt).toLocaleString(undefined, { 
                            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                          })}</span>
                        </div>
                      </td>
                      <td className="p-6">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold border uppercase tracking-wider ${getActionStyles(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="p-6 font-semibold text-slate-700">
                        <div className="flex items-center gap-2">
                          <FileText size={14} className="text-slate-400" />
                          {log.resourceType}
                        </div>
                      </td>
                      <td className="p-6">
                        <code className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-[11px] font-mono border border-slate-200/50 group-hover:bg-emerald-50 group-hover:text-emerald-700 group-hover:border-emerald-100 transition-colors font-bold">
                          {log.resourceId.slice(0, 8)}
                        </code>
                      </td>
                      <td className="p-6">
                        <code className="text-slate-500 text-[11px] font-mono font-bold">
                          {log.requestId?.slice(0, 8) || 'system'}
                        </code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                Showing Page <span className="text-slate-900">{page}</span> of <span className="text-slate-900">{totalPages}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 border border-slate-200 rounded-xl disabled:opacity-30 hover:bg-white hover:border-emerald-500/30 transition-all text-slate-600"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="p-2 border border-slate-200 rounded-xl disabled:opacity-30 hover:bg-white hover:border-emerald-500/30 transition-all text-slate-600"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
