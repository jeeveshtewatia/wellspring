'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { Session, Program } from '@/types';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  GripVertical, 
  Edit2, 
  Plus, 
  FileSpreadsheet, 
  ArrowLeft,
  User,
  Clock,
  Tag,
  PlayCircle
} from 'lucide-react';

function SortableSession({ session }: { session: Session }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: session.id });
  const style = { 
    transform: CSS.Transform.toString(transform), 
    transition,
    zIndex: isDragging ? 50 : 'auto',
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={`bg-white p-5 rounded-[24px] border transition-all duration-200 flex items-center gap-4 ${
        isDragging 
          ? 'shadow-2xl shadow-emerald-500/10 border-emerald-500/50 scale-[1.02] cursor-grabbing' 
          : 'border-slate-100 hover:border-emerald-500/30 hover:shadow-lg hover:shadow-slate-200/50'
      }`}
    >
      <button 
        {...attributes} 
        {...listeners} 
        className="p-2 text-slate-400 hover:text-slate-600 transition-colors cursor-grab active:cursor-grabbing"
      >
        <GripVertical size={20} />
      </button>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-[10px] font-bold bg-slate-50 text-slate-600 px-2.5 py-1 rounded-lg uppercase tracking-wider border border-slate-200">
            Order {session.order}
          </span>
          <h3 className="font-bold text-slate-900 truncate group-hover:text-emerald-600 transition-colors">{session.title}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-medium mt-2">
          {session.instructorName && (
            <div className="flex items-center gap-1.5">
              <User size={14} className="text-slate-400" />
              {session.instructorName}
            </div>
          )}
          {session.duration && (
            <div className="flex items-center gap-1.5">
              <Clock size={14} className="text-slate-400" />
              {Math.floor(session.duration / 60)}m
            </div>
          )}
          {session.tags.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Tag size={14} className="text-slate-400" />
              <div className="flex gap-1">
                {session.tags.slice(0, 2).map(tag => (
                  <span key={tag} className="text-[10px] bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200 text-slate-600 font-bold">{tag}</span>
                ))}
                {session.tags.length > 2 && <span className="text-[10px] text-slate-500 font-bold">+{session.tags.length - 2} more</span>}
              </div>
            </div>
          )}
        </div>
      </div>

      <Link
        href={`/programs/${session.programId}/sessions/${session.id}`}
        className="p-3 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
      >
        <Edit2 size={18} />
      </Link>
    </div>
  );
}

export default function SessionsPage() {
  const params = useParams();
  const programId = params.id as string;
  const [sessions, setSessions] = useState<Session[]>([]);
  const [program, setProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    Promise.all([
      api<Program>(`/api/programs/${programId}`),
      api<Session[]>(`/api/programs/${programId}/sessions`),
    ]).then(([p, s]) => {
      setProgram(p);
      setSessions(s);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [programId]);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sessions.findIndex((s) => s.id === active.id);
    const newIndex = sessions.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(sessions, oldIndex, newIndex);
    setSessions(reordered);

    try {
      await api(`/api/programs/${programId}/sessions/reorder`, {
        method: 'PATCH',
        body: JSON.stringify({ sessionIds: reordered.map((s) => s.id) }),
      });
    } catch {
      setSessions(sessions);
    }
  };

  if (loading) return (
    <div className="space-y-10">
      <div className="h-12 w-64 bg-slate-200 animate-pulse rounded-2xl" />
      <div className="space-y-4">
        {[1, 2, 3, 4].map(i => <div key={i} className="h-20 bg-slate-200 animate-pulse rounded-3xl" />)}
      </div>
    </div>
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Link 
            href="/programs" 
            className="w-12 h-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-900 hover:border-slate-300 transition-all shadow-sm"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-1 font-heading tracking-tight">{program?.title}</h1>
            <p className="text-slate-600 font-medium flex items-center gap-2">
              <PlayCircle size={16} className="text-emerald-500" />
              Manage sessions and content order
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <Link
            href={`/programs/${programId}/sessions/new`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-slate-900 text-white rounded-2xl font-bold shadow-lg shadow-slate-900/10 hover:scale-[1.02] active:scale-95 transition-all"
          >
            <Plus size={18} />
            Add Session
          </Link>
          <Link
            href={`/programs/${programId}/sessions/import`}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-2xl font-bold hover:bg-emerald-100 transition-all"
          >
            <FileSpreadsheet size={18} />
            CSV Import
          </Link>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-[32px] p-20 text-center">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <PlayCircle size={32} className="text-slate-300" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">No sessions yet</h2>
          <p className="text-slate-600 mb-8 max-w-sm mx-auto">Add your first session to this program or import them from a CSV file.</p>
          <div className="flex justify-center gap-4">
            <Link href={`/programs/${programId}/sessions/new`} className="text-emerald-600 font-bold hover:underline">Add manually &rarr;</Link>
            <Link href={`/programs/${programId}/sessions/import`} className="text-slate-900 font-bold hover:underline">Import CSV &rarr;</Link>
          </div>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={sessions.map((s) => s.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-4 max-w-4xl">
              {sessions.map((session) => (
                <SortableSession key={session.id} session={session} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
