'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { Session } from '@/types';
import { 
  ArrowLeft, 
  Sparkles, 
  FileText, 
  AlignLeft, 
  Clock, 
  User, 
  Tag, 
  Loader2,
  Trash2,
  Save,
  AlertCircle,
  Headphones,
  PlayCircle,
  UploadCloud,
  FileMusic,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';

export default function EditSessionPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.sessionId as string;
  const programId = params.id as string;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'AUDIO' | 'VIDEO'>('AUDIO');
  const [duration, setDuration] = useState('');
  const [instructorName, setInstructorName] = useState('');
  const [tags, setTags] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [mediaKey, setMediaKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    api<Session>(`/api/sessions/${sessionId}`)
      .then((s) => {
        setTitle(s.title);
        setDescription(s.description || '');
        setType(s.type);
        setDuration(s.duration?.toString() || '');
        setInstructorName(s.instructorName || '');
        setTags(s.tags.join(', '));
        setVideoUrl(s.videoUrl || '');
        setMediaKey(s.mediaKey || '');
        setLoading(false);
      })
      .catch((err) => { 
        setError(err instanceof Error ? err.message : 'Failed to fetch session'); 
        setLoading(false); 
      });
  }, [sessionId]);

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');

    try {
      // 1. Get presigned URL
      const { uploadUrl, key } = await api<{ uploadUrl: string; key: string }>('/api/presigned-url', {
        method: 'POST',
        body: JSON.stringify({
          programId,
          sessionId,
          filename: file.name,
          contentType: file.type,
        }),
      });

      // 2. Upload to S3
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (!uploadRes.ok) throw new Error('Failed to upload file to storage');

      setMediaKey(key);
      alert('Media uploaded successfully!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api(`/api/sessions/${sessionId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title,
          description: description || undefined,
          type,
          duration: duration ? parseInt(duration, 10) : undefined,
          instructorName: instructorName || undefined,
          tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
          videoUrl: videoUrl || undefined,
          mediaKey: mediaKey || undefined,
        }),
      });
      router.push(`/programs/${programId}/sessions`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this session? This action cannot be undone.')) return;
    try {
      await api(`/api/sessions/${sessionId}`, { method: 'DELETE' });
      router.push(`/programs/${programId}/sessions`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 size={40} className="text-emerald-500 animate-spin mb-4" />
        <p className="text-slate-500 font-medium tracking-tight">Loading session details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => router.back()}
            className="w-12 h-12 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-900 hover:border-slate-300 transition-all shadow-sm"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 mb-1 font-heading tracking-tight">Edit Session</h1>
            <p className="text-slate-600 font-medium">Refine your wellness content</p>
          </div>
        </div>
        
        <button
          onClick={handleDelete}
          className="flex items-center gap-2 px-6 py-3 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-2xl font-bold transition-all border border-transparent hover:border-red-100"
        >
          <Trash2 size={18} />
          Delete Session
        </button>
      </div>

      <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
        <div className="p-10">
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-2xl mb-8 text-sm font-medium border border-red-100 flex items-center gap-3">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                Content Type
              </label>
              <div className="flex p-1 bg-slate-100 rounded-2xl w-fit">
                <button
                  type="button"
                  onClick={() => setType('AUDIO')}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    type === 'AUDIO' 
                      ? 'bg-white text-emerald-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Headphones size={18} />
                  Audio
                </button>
                <button
                  type="button"
                  onClick={() => setType('VIDEO')}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    type === 'VIDEO' 
                      ? 'bg-white text-emerald-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <PlayCircle size={18} />
                  Video
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                <UploadCloud size={14} />
                Media Content ({type})
              </label>
              
              <div className="relative group">
                <input 
                  type="file" 
                  accept={type === 'AUDIO' ? 'audio/*' : 'video/*'} 
                  onChange={handleMediaUpload}
                  disabled={uploading}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                />
                <div className={`border-2 border-dashed rounded-[24px] p-8 text-center transition-all ${
                  uploading 
                    ? 'border-emerald-200 bg-emerald-50' 
                    : mediaKey 
                      ? 'border-emerald-500/30 bg-emerald-50/30' 
                      : 'border-slate-200 hover:border-emerald-500/50 hover:bg-emerald-50/50'
                }`}>
                  {uploading ? (
                    <div className="flex flex-col items-center">
                      <Loader2 size={32} className="text-emerald-500 animate-spin mb-3" />
                      <p className="text-sm font-bold text-emerald-600">Uploading media...</p>
                    </div>
                  ) : mediaKey ? (
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 bg-emerald-500 text-white rounded-full flex items-center justify-center mb-3 shadow-lg shadow-emerald-500/20">
                        <CheckCircle2 size={24} />
                      </div>
                      <p className="text-sm font-bold text-slate-900">Media uploaded</p>
                      <p className="text-xs text-slate-500 mt-1 truncate max-w-[300px]">{mediaKey.split('/').pop()}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      {type === 'AUDIO' ? <FileMusic size={32} className="text-slate-400 mb-3" /> : <PlayCircle size={32} className="text-slate-400 mb-3" />}
                      <p className="text-sm font-bold text-slate-600">Click to upload {type.toLowerCase()} file</p>
                      <p className="text-xs text-slate-500 mt-1">MP3, WAV, MP4 or WebM up to 100MB</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                <ExternalLink size={14} />
                Public Media URL
              </label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 outline-none focus:bg-white focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-sm font-semibold text-slate-900"
              />
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                <FileText size={14} />
                Session Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Session Title"
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 outline-none focus:bg-white focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-lg font-semibold text-slate-900"
                required
              />
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                <AlignLeft size={14} />
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description"
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 outline-none focus:bg-white focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-base min-h-[120px] text-slate-600 leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                  <Clock size={14} />
                  Duration (seconds)
                </label>
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g. 600"
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 outline-none focus:bg-white focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-sm font-semibold text-slate-900"
                />
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                  <User size={14} />
                  Instructor Name
                </label>
                <input
                  type="text"
                  value={instructorName}
                  onChange={(e) => setInstructorName(e.target.value)}
                  placeholder="Instructor Name"
                  className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 outline-none focus:bg-white focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-sm font-semibold text-slate-900"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                <Tag size={14} />
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="yoga, meditation"
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 outline-none focus:bg-white focus:border-emerald-500/30 focus:ring-4 focus:ring-emerald-500/5 transition-all text-sm font-semibold text-slate-900"
              />
            </div>

            <div className="pt-4 flex items-center gap-4">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-2 py-4 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold shadow-lg shadow-emerald-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:hover:scale-100"
              >
                {saving ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <>
                    <Save size={20} />
                    Save Changes
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="px-8 py-4 bg-slate-50 text-slate-600 rounded-2xl font-bold hover:bg-slate-100 transition-all border border-slate-100"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
