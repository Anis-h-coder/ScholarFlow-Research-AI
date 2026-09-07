import React from 'react';
import { ResearchDocument } from '../types';
import { BookOpen, Sparkles, Cpu, Clock, Layers, Flame, CheckCircle2, Filter } from 'lucide-react';

interface CorpusDashboardHeaderProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
  onSelectTag?: (tag: string) => void;
}

export const CorpusDashboardHeader: React.FC<CorpusDashboardHeaderProps> = ({
  documents,
  selectedDocIds,
  onSelectTag,
}) => {
  const totalWords = documents.reduce((acc, d) => acc + (d.word_count || 0), 0);
  const totalMinutes = documents.reduce((acc, d) => acc + (d.reading_time_min || 0), 0);
  const activeCount = selectedDocIds.length;
  
  // Extract unique tags
  const allTags = Array.from(
    new Set(documents.flatMap((d) => d.tags || []))
  ).slice(0, 6);

  return (
    <div className="mb-6 p-5 rounded-2xl bg-gradient-to-br from-slate-950 via-[#0d1322] to-[#151c36] text-white border border-slate-800/80 shadow-xl shadow-slate-950/15 relative overflow-hidden ring-1 ring-white/[0.06]">
      {/* Ambient background glows */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
      <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left Side: Corpus Identity */}
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2">
            <span className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/25 shadow-2xs">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>Verified Corpus</span>
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              Real-time Synthesis • Peer-reviewed
            </span>
          </div>

          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <span>Generative AI, Foundations & Alignment</span>
          </h2>
          
          <p className="text-xs text-slate-300/90 max-w-xl line-clamp-1">
            Indexed architectures: Transformers, Latent Diffusion, DPO Preference Optimization, LoRA, and RAG.
          </p>
        </div>

        {/* Right Side: Quick Stats Bento */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-white/[0.06] backdrop-blur-md border border-white/[0.08] flex items-center space-x-2.5 hover:bg-white/[0.09] transition-colors shadow-2xs">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>{documents.length} Papers</span>
                {activeCount > 0 && activeCount !== documents.length && (
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/20 px-1.5 py-0.2 rounded-full">
                    {activeCount} active
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-400 font-medium">Research Corpus</div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-white/[0.06] backdrop-blur-md border border-white/[0.08] flex items-center space-x-2.5 hover:bg-white/[0.09] transition-colors shadow-2xs">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">{totalWords.toLocaleString()} Words</div>
              <div className="text-[10px] text-slate-400 font-medium">~{totalMinutes} min reading depth</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tag Badges Bar */}
      {allTags.length > 0 && (
        <div className="relative z-10 mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1 flex items-center">
            <Flame className="w-3.5 h-3.5 text-amber-400 mr-1" />
            Topics:
          </span>
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => onSelectTag && onSelectTag(tag)}
              className="text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white border border-white/[0.08] hover:border-indigo-400/40 transition-all cursor-pointer"
            >
              #{tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
