import React, { useState } from 'react';
import {
  Zap,
  FileText,
  Target,
  Compass,
  Database,
  Sparkles,
  Copy,
  Check,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { CommandResult, CommandType, ResearchDocument } from '../types';
import { MathMarkdown } from './MathMarkdown';
import { safeCopyText } from '../utils/clipboard';

interface CommandsViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

export const CommandsView: React.FC<CommandsViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [selectedCommand, setSelectedCommand] = useState<CommandType>('summary');
  const [customFocus, setCustomFocus] = useState('');
  const [targetDocId, setTargetDocId] = useState<string>(
    selectedDocIds[0] || documents[0]?.id || ''
  );
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<CommandResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const commandDefs: Array<{
    id: CommandType;
    title: string;
    description: string;
    icon: React.ReactNode;
    badge: string;
  }> = [
    {
      id: 'summary',
      title: 'Summary',
      description:
        'Understand the paper: problem, method, findings, and importance.',
      icon: <FileText className="w-5 h-5 text-blue-600" />,
      badge: 'Understand Paper',
    },
    {
      id: 'objectives_impact',
      title: 'Goals & Real-World Uses',
      description:
        'Understand why the research was done and where the method could be useful.',
      icon: <Target className="w-5 h-5 text-emerald-600" />,
      badge: 'Why It Matters',
    },
    {
      id: 'key_insights',
      title: 'Key Takeaways',
      description:
        'Remember the most important ideas, results, advantages, and limitations.',
      icon: <Compass className="w-5 h-5 text-amber-600" />,
      badge: 'Remember Points',
    },
    {
      id: 'evidence_extraction',
      title: 'Claims & Proof',
      description:
        'See what the authors claim and what evidence the paper provides.',
      icon: <Database className="w-5 h-5 text-indigo-600" />,
      badge: 'Check Claims',
    },
  ];

  const handleRunCommand = async () => {
    setIsLoading(true);
    setError(null);

    const docsToUse = targetDocId ? [targetDocId] : (selectedDocIds.length > 0 ? selectedDocIds : documents.map((d) => d.id));

    try {
      const res = await fetch('/api/commands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: selectedCommand,
          document_ids: docsToUse,
          custom_focus: customFocus.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to run action.');
      }

      setResult(data.data);
    } catch (err: any) {
      console.error('Command failed:', err);
      setError(err.message || 'Action error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.content) return;
    const ok = await safeCopyText(result.content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header & Command Selector Card */}
      <div className="premium-panel p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-amber-500 via-indigo-500 to-blue-500 absolute top-0 left-0" />

        <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600 border border-amber-100/90 flex items-center justify-center shrink-0 shadow-2xs">
              <Zap className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Quick Guided Analysis
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Analyze ONE selected research paper through four structured, evidence-grounded actions with strict citation integrity.
              </p>
            </div>
          </div>
        </div>

        {/* 4 Command Buttons Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mt-5">
          {commandDefs.map((cmd) => {
            const isSelected = selectedCommand === cmd.id;
            return (
              <div
                key={cmd.id}
                id={`cmd-${cmd.id}`}
                onClick={() => setSelectedCommand(cmd.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all duration-150 relative ${
                  isSelected
                    ? 'border-indigo-500/80 bg-gradient-to-br from-indigo-50/60 via-white to-slate-50/70 shadow-xs ring-1 ring-indigo-500/20'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2.5">
                    <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-indigo-100/70' : 'bg-slate-100/70'}`}>
                      {cmd.icon}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{cmd.title}</h3>
                  </div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                    isSelected ? 'bg-indigo-100 text-indigo-700 border border-indigo-200/60' : 'bg-slate-100 text-slate-600 border border-slate-200/60'
                  }`}>
                    {cmd.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-0.5">{cmd.description}</p>
              </div>
            );
          })}
        </div>

        {/* Scope and Configuration Controls */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {/* Target Document */}
          <div className="sm:col-span-1">
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Select Paper to Analyze:
            </label>
            <select
              value={targetDocId}
              onChange={(e) => setTargetDocId(e.target.value)}
              className="w-full px-3 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900 cursor-pointer shadow-2xs font-medium"
            >
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title.slice(0, 38)}... ({doc.year})
                </option>
              ))}
            </select>
          </div>

          {/* Optional Focus Prompt */}
          <div className="sm:col-span-2">
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Optional Focus Area:
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                placeholder="e.g., practical trade-offs, compute efficiency, or real-world deployment"
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                className="flex-1 px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-900 placeholder:text-slate-400 shadow-2xs"
              />
              <button
                onClick={handleRunCommand}
                disabled={isLoading}
                className="px-5 py-2.5 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 hover:from-slate-900 hover:to-indigo-900 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition-all shadow-md shadow-slate-950/15 shrink-0 cursor-pointer disabled:opacity-50 hover:scale-[1.01] active:scale-[0.99]"
              >
                {isLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Run Action</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium shadow-2xs">
          {error}
        </div>
      )}

      {/* Output Panel */}
      {result && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden animate-in fade-in duration-200">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-indigo-50/20 to-slate-50 flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2 mb-1.5">
                <span className="text-[11px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white shadow-2xs">
                  {result.mode === 'ai_model' ? 'Academic Engine' : 'Direct Reading'}
                </span>
                <span className="text-xs text-slate-500 font-medium">Evidence-Based Analysis</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{result.title}</h3>
            </div>

            <button
              onClick={handleCopy}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Text</span>
                </>
              )}
            </button>
          </div>

          <div className="p-6 sm:p-7 text-sm">
            <MathMarkdown content={result.content} />
          </div>

          {/* Sources footer */}
          <div className="border-t border-slate-200/90 px-6 py-3.5 bg-slate-50/90 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Paper Analyzed:</span>
            {result.sources.map((s) => (
              <span
                key={s.id}
                className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 text-[11px] font-medium shadow-2xs"
              >
                {s.title.slice(0, 42)}... ({s.year})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
