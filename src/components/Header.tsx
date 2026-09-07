import React from 'react';
import {
  BookOpen,
  Search,
  Zap,
  FileText,
  FlaskConical,
  PenTool,
  Quote,
  Terminal,
  Layers,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { ActiveTab, HealthState } from '../types';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  health: HealthState | null;
  selectedDocCount?: number;
  totalDocCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  health,
  selectedDocCount = 0,
  totalDocCount = 0,
}) => {
  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode; badge?: string }> = [
    { id: 'query', label: 'Ask Questions', icon: <Search className="w-3.5 h-3.5" /> },
    { id: 'commands', label: 'Quick Actions', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'reports', label: 'Summary Reports', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'hypotheses', label: 'Test Ideas', icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { id: 'drafts', label: 'Paper Writer', icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'citations', label: 'Citations', icon: <Quote className="w-3.5 h-3.5" /> },
    { id: 'api_docs', label: 'System Status', icon: <Terminal className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="bg-white/85 backdrop-blur-xl border-b border-slate-200/80 shrink-0 z-30 sticky top-0 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Branding & Status Row */}
        <div className="flex items-center justify-between h-15 border-b border-slate-100/90">
          <div className="flex items-center space-x-3.5">
            {/* Premium Insignia Icon */}
            <div className="relative group cursor-pointer">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-center shadow-md shadow-indigo-950/20 ring-1 ring-white/10 group-hover:scale-102 transition-transform">
                <BookOpen className="w-4.5 h-4.5 text-indigo-300" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
            </div>

            <div>
              <div className="flex items-center space-x-2.5">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                  Scholar<span className="bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">Flow</span>
                </h1>
                <span className="hidden sm:inline-flex items-center space-x-1.5 text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-indigo-50/80 text-indigo-700 border border-indigo-200/60 shadow-2xs">
                  <Sparkles className="w-2.5 h-2.5 text-indigo-600" />
                  <span>Research Studio</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium tracking-tight line-clamp-1">
                Evidence-grounded synthesis & academic paper analysis
              </p>
            </div>
          </div>

          {/* Right Status Badges */}
          <div className="flex items-center space-x-2.5">
            <div className="hidden md:flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-50/90 border border-slate-200/70 text-[11px] text-slate-600 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-800">
                {selectedDocCount > 0 ? `${selectedDocCount} Active Paper${selectedDocCount === 1 ? '' : 's'}` : `${totalDocCount} Papers`}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500 font-medium">Grounded Corpus</span>
            </div>

            <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50/90 border border-emerald-200/80 text-[11px] font-semibold text-emerald-700 shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verified Evidence</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex space-x-1 overflow-x-auto py-2 scrollbar-none" aria-label="Tabs">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`group flex items-center space-x-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-sm shadow-slate-900/15 ring-1 ring-slate-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/90'
                }`}
              >
                <span className={`transition-transform duration-150 ${isActive ? 'text-indigo-300 scale-105' : 'text-slate-400 group-hover:text-slate-700'}`}>
                  {tab.icon}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
