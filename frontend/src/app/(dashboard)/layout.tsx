'use client';

import { useAuth } from '@/lib/auth';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useEffect } from 'react';
import { 
  LayoutDashboard, 
  ClipboardList, 
  History, 
  LogOut, 
  User,
  ChevronRight,
  Waves
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { creator, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !creator) {
      router.replace('/login');
    }
  }, [creator, loading, router]);

  if (loading || !creator) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-slate-500 font-medium">Restoring your workspace...</p>
        </div>
      </div>
    );
  }

  const navItems = [
    { name: 'Programs', href: '/programs', icon: ClipboardList },
    { name: 'Audit Log', href: '/audit', icon: History },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-72 bg-slate-950 text-white flex flex-col fixed h-screen z-50 border-r border-slate-800/50 shadow-2xl shadow-black/20">
        <div className="p-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-900/20">
            <Waves size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight leading-none font-heading">Wellspring</h1>
            <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mt-1">Creator Studio</p>
          </div>
        </div>

        <div className="px-7 py-2 text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">
          Management
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group ${
                  isActive 
                    ? 'bg-white/10 text-white shadow-lg shadow-black/10' 
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={20} className={isActive ? 'text-emerald-500' : 'text-slate-500 group-hover:text-slate-300 transition-colors'} />
                  <span className="font-bold text-sm tracking-tight">{item.name}</span>
                </div>
                {isActive && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />}
              </Link>
            );
          })}
        </nav>

        {/* Profile Card */}
        <div className="p-4 mt-auto">
          <div className="bg-white/5 border border-white/5 backdrop-blur-sm rounded-[24px] p-4 mb-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center font-bold text-white shadow-inner">
                {creator.name[0]}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold truncate text-white">{creator.name}</p>
                <p className="text-[11px] text-slate-400 truncate font-medium">{creator.email}</p>
              </div>
            </div>
            <button
              onClick={() => { logout(); router.push('/login'); }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-white/5 hover:bg-red-500/10 text-slate-300 hover:text-red-400 rounded-xl transition-all text-xs font-bold border border-white/5"
            >
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 ml-72">
        <div className="p-12 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          {children}
        </div>
      </main>
    </div>
  );
}
