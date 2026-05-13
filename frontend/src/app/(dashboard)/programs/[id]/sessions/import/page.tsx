'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { ImportResult } from '@/types';
import { 
  FileSpreadsheet, 
  ArrowLeft, 
  UploadCloud, 
  Terminal, 
  Info, 
  CheckCircle2, 
  XCircle,
  BarChart3,
  Loader2,
  AlertCircle,
  Download
} from 'lucide-react';

export default function ImportSessionsPage() {
  const params = useParams();
  const router = useRouter();
  const programId = params.id as string;

  const [csvContent, setCsvContent] = useState('');
  const [clientImportId, setClientImportId] = useState(`import-${Date.now()}`);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const downloadTemplate = () => {
    const headers = ['title', 'description', 'duration', 'instructorName', 'tags'];
    const sampleData = ['Morning Meditation', 'A calming start to your day', '600', 'Sarah Jenkins', 'meditation, morning'];
    const csvContent = [headers.join(','), sampleData.join(',')].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wellspring_sessions_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCsvContent(ev.target?.result as string);
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvContent.trim()) {
      setError('Please select a CSV file or paste CSV content');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api<ImportResult>(`/api/programs/${programId}/sessions/import`, {
        method: 'POST',
        body: JSON.stringify({ clientImportId, csvContent }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-6 mb-10">
        <button 
          onClick={() => router.back()}
          className="w-12 h-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-900 hover:border-slate-300 transition-all shadow-sm"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-1 font-heading tracking-tight">Import Sessions</h1>
          <p className="text-slate-600 font-medium">Bulk upload content via CSV</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/50 p-8">
            {error && (
              <div className="bg-red-50 text-red-600 p-4 rounded-2xl mb-8 text-sm font-medium border border-red-100 flex items-center gap-3">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <UploadCloud size={14} />
                    Upload CSV File
                  </label>
                  <button 
                    type="button"
                    onClick={downloadTemplate}
                    className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 transition-colors"
                  >
                    <Download size={12} />
                    Download Template
                  </button>
                </div>
                <div className="relative group">
                  <input 
                    type="file" 
                    accept=".csv" 
                    onChange={handleFileUpload} 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
                  />
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center group-hover:border-emerald-500/50 group-hover:bg-emerald-50/50 transition-all">
                    <FileSpreadsheet size={32} className="mx-auto mb-3 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                    <p className="text-sm font-bold text-slate-600">Click to upload or drag and drop</p>
                    <p className="text-xs text-slate-500 mt-1">Accepts .csv files up to 5MB</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                  <Terminal size={14} />
                  Raw CSV Content
                </label>
                <textarea
                  value={csvContent}
                  onChange={(e) => setCsvContent(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 outline-none focus:bg-white focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-sm font-mono min-h-[200px]"
                  placeholder="title,description,duration,instructorName,tags&#10;Session 1,First session,600,Alice,yoga"
                />
              </div>

              <div className="pt-4 flex items-center gap-4">
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="flex-1 inline-flex items-center justify-center gap-2 py-4 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold shadow-lg shadow-emerald-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:hover:scale-100"
                >
                  {loading ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <>
                      <FileSpreadsheet size={20} />
                      Start Import
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {result && (
            <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden animate-in fade-in slide-in-from-bottom-4">
              <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-3">
                  <BarChart3 className="text-emerald-500" />
                  Import Summary
                </h2>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  Import ID: {clientImportId.slice(0, 12)}
                </div>
              </div>
              
              <div className="grid grid-cols-3 divide-x divide-slate-50">
                <div className="p-8 text-center">
                  <div className="text-3xl font-black text-slate-900 mb-1">{result.totalRows}</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Rows</div>
                </div>
                <div className="p-8 text-center bg-emerald-50/20">
                  <div className="text-3xl font-black text-emerald-600 mb-1">{result.successRows}</div>
                  <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Successful</div>
                </div>
                <div className="p-8 text-center bg-red-50/20">
                  <div className="text-3xl font-black text-red-600 mb-1">{result.failedRows}</div>
                  <div className="text-[10px] font-bold text-red-500 uppercase tracking-widest">Failed</div>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="p-8 bg-slate-50/50">
                  <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <XCircle size={18} className="text-red-500" />
                    Row Errors
                  </h3>
                  <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                          <th className="text-left p-4 font-bold text-slate-500 uppercase tracking-widest text-[10px]">Row</th>
                          <th className="text-left p-4 font-bold text-slate-500 uppercase tracking-widest text-[10px]">Error Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {result.errors.map((err) => (
                          <tr key={err.row}>
                            <td className="p-4 font-bold text-slate-900">#{err.row}</td>
                            <td className="p-4 text-red-600 font-medium">{err.errors.join('; ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-slate-900 text-white rounded-[32px] p-8 shadow-xl shadow-slate-900/20">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <Info size={20} className="text-emerald-400" />
              Column Guide
            </h3>
            <div className="space-y-4">
              {[
                { name: 'title', req: true, desc: 'Session name' },
                { name: 'description', req: false, desc: 'Summary of content' },
                { name: 'duration', req: false, desc: 'Seconds (e.g. 600)' },
                { name: 'instructorName', req: false, desc: 'Name of guide' },
                { name: 'tags', req: false, desc: 'Comma separated' },
              ].map(col => (
                <div key={col.name} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <code className="text-emerald-400 font-bold">{col.name}</code>
                    {col.req && <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-white/50 font-bold uppercase tracking-widest">Required</span>}
                  </div>
                  <p className="text-xs text-white/40">{col.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-emerald-500 rounded-[32px] p-8 text-white">
            <h3 className="font-bold mb-2">Pro Tip</h3>
            <p className="text-sm text-emerald-50 leading-relaxed">
              Use a unique <span className="font-bold text-white underline">Import ID</span> to prevent duplicate uploads if you're resubmitting the same file.
            </p>
            <div className="mt-4">
              <input
                type="text"
                value={clientImportId}
                onChange={(e) => setClientImportId(e.target.value)}
                className="w-full bg-white/20 border border-white/20 rounded-xl px-4 py-2 text-xs font-mono outline-none focus:bg-white/30 transition-all placeholder:text-white/50"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
