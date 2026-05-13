'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { Program, PaginatedResponse } from '@/types';
import { 
  Plus, 
  PlayCircle, 
  Calendar, 
  Edit2, 
  Trash2, 
  ClipboardList,
  Layers,
  Clock
} from 'lucide-react';

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPrograms = async () => {
    try {
      const res = await api<PaginatedResponse<Program>>('/api/programs');
      setPrograms(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load programs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void fetchPrograms(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this program?')) return;
    try {
      await api(`/api/programs/${id}`, { method: 'DELETE' });
      setPrograms((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (loading) return (
    <div className="space-y-10">
      <div className="h-12 w-48 bg-slate-200 animate-pulse rounded-2xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[1, 2, 3].map(i => <div key={i} className="h-64 bg-slate-200 animate-pulse rounded-[32px]" />)}
      </div>
    </div>
  );

  if (error) return (
    <div className="p-8 bg-red-50 border border-red-100 rounded-3xl text-center">
      <p className="text-red-600 font-medium">{error}</p>
      <button onClick={() => void fetchPrograms()} className="mt-4 text-sm font-bold text-red-700 hover:underline">Try Again</button>
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 mb-2 font-heading tracking-tight">Your Programs</h1>
          <p className="text-slate-600 font-medium">Manage and organize your wellness content</p>
        </div>
        <Link
          href="/programs/new"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 hover:scale-[1.02] active:scale-95 transition-all"
        >
          <Plus size={20} />
          Create New Program
        </Link>
      </div>

      {programs.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-[32px] p-20 text-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <ClipboardList size={40} className="text-slate-400" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">No programs yet</h2>
          <p className="text-slate-600 mb-8 max-w-md mx-auto">Start by creating your first wellness program to begin sharing content with your audience.</p>
          <Link
            href="/programs/new"
            className="text-emerald-600 font-bold hover:underline"
          >
            Create your first program &rarr;
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {programs.map((program) => (
            <div
              key={program.id}
              className="group bg-white rounded-[28px] border border-slate-100 p-6 card-hover flex flex-col relative overflow-hidden shadow-sm shadow-slate-200/50"
            >
              {/* Status Badge */}
              <div className="absolute top-6 right-6">
                {program.isPublished ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-full border border-emerald-100 uppercase tracking-wider">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Published
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-50 text-slate-600 text-[10px] font-bold rounded-full border border-slate-200 uppercase tracking-wider">
                    Draft
                  </span>
                )}
              </div>

              <div className="mb-6">
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-500 mb-4 group-hover:scale-110 group-hover:bg-emerald-50 group-hover:text-emerald-500 transition-all duration-500 border border-slate-100">
                  <PlayCircle size={28} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors line-clamp-1">{program.title}</h3>
                <p className="text-slate-600 text-sm line-clamp-2 min-h-[40px] leading-relaxed">
                  {program.description || 'No description provided for this program.'}
                </p>
              </div>

              <div className="mt-auto space-y-4">
                <div className="flex items-center gap-6 text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  <div className="flex items-center gap-1.5">
                    <Layers size={14} className="text-slate-400" />
                    {program._count?.sessions ?? 0} Sessions
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={14} className="text-slate-400" />
                    {new Date(program.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-50 flex items-center gap-2">
                  <Link
                    href={`/programs/${program.id}/sessions`}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all hover:shadow-lg hover:shadow-slate-200"
                  >
                    Manage Sessions
                  </Link>
                  <Link
                    href={`/programs/${program.id}`}
                    title="Edit Program"
                    className="p-3 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                  >
                    <Edit2 size={18} />
                  </Link>
                  <button
                    onClick={() => void handleDelete(program.id)}
                    title="Delete Program"
                    className="p-3 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
