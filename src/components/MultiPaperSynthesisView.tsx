import React, { useState } from 'react';
import {
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Split,
  Compass,
  FileText,
  Loader2,
  Bookmark,
  ExternalLink,
} from 'lucide-react';
import { ResearchDocument, MultiPaperSynthesisResult } from '../types';
import { safeCopyText } from '../utils/clipboard';
import { MathMarkdown } from './MathMarkdown';

interface MultiPaperSynthesisViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

export const MultiPaperSynthesisView: React.FC<MultiPaperSynthesisViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [topic, setTopic] = useState<string>('State of Artificial Intelligence: Efficiency, Grounding, and Adaptation');
  const [synthesisDocIds, setSynthesisDocIds] = useState<string[]>(() => {
    if (selectedDocIds.length > 0) return selectedDocIds;
    return documents.slice(0, 4).map((d) => d.id);
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<MultiPaperSynthesisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [viewRawReport, setViewRawReport] = useState<boolean>(false);

  const toggleDoc = (id: string) => {
    setSynthesisDocIds((prev) =>
      prev.includes(id) ? prev.filter((dId) => dId !== id) : [...prev, id]
    );
  };

  const handleSynthesize = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/papers/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_ids: synthesisDocIds,
          topic: topic.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to synthesize papers.');
      }

      setResult(data.data);
    } catch (err: any) {
      console.error('Synthesis error:', err);
      setError(err.message || 'Failed to synthesize papers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const ok = await safeCopyText(result.markdown_report);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Configuration Box */}
      <div className="premium-panel p-6 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-blue-500 to-indigo-500 absolute top-0 left-0" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
                <Layers className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Multi-Paper Literature Synthesis
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Cross-paper consensus, methodological divergences, and open research gaps with source-level pinpoint citations.
            </p>
          </div>

          {result && (
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setViewRawReport(!viewRawReport)}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                {viewRawReport ? 'Section View' : 'Full Markdown'}
              </button>
              <button
                onClick={handleCopy}
                className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Topic Input */}
        <div className="mt-4 space-y-1.5">
          <label htmlFor="synthesis-topic" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Synthesis Topic / Research Theme
          </label>
          <input
            id="synthesis-topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Architectural trade-offs in efficient deep learning"
            className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition-all shadow-2xs"
          />
        </div>

        {/* Paper Toggle Chips */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Included Papers ({synthesisDocIds.length} of {documents.length}):
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {documents.map((doc) => {
              const isSelected = synthesisDocIds.includes(doc.id);
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => toggleDoc(doc.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer flex items-center space-x-1.5 ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{doc.title.split(':')[0]}</span>
                  <span className="text-[10px] opacity-75">({doc.year})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Run Button */}
        <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            Synthesizes claims across papers using semantic retrieval and strict source grounding.
          </div>

          <button
            id="btn-run-synthesis"
            onClick={handleSynthesize}
            disabled={isLoading || synthesisDocIds.length === 0}
            className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold tracking-wide transition-all shadow-sm flex items-center space-x-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Synthesizing Literature...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                <span>Generate Synthesis</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Synthesis Failed:</span> {error}
          </div>
        </div>
      )}

      {/* Synthesis Output */}
      {result && (
        <div className="space-y-5">
          {viewRawReport ? (
            <div className="premium-panel p-6 rounded-2xl border border-slate-200/90 shadow-sm bg-white">
              <MathMarkdown content={result.markdown_report} />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Executive Synthesis */}
              <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2">
                <div className="flex items-center space-x-2 text-indigo-700">
                  <FileText className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Executive Synthesis
                  </h4>
                </div>
                <div className="text-sm text-slate-700 leading-relaxed pt-1">
                  <MathMarkdown content={result.executive_summary} />
                </div>
              </div>

              {/* Cross-Paper Consensus */}
              <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center space-x-2 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Cross-Paper Consensus & Shared Principles
                  </h4>
                </div>
                <div className="space-y-2 pt-1">
                  {result.consensus_findings.map((item, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Methodological Divergences & Trade-offs */}
              <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center space-x-2 text-amber-700">
                  <Split className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Methodological Divergences & Trade-offs
                  </h4>
                </div>
                <div className="space-y-2 pt-1">
                  {result.divergences_and_tradeoffs.map((item, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Open Research Gaps */}
              <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center space-x-2 text-blue-700">
                  <Compass className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Open Research Gaps & Unresolved Questions
                  </h4>
                </div>
                <div className="space-y-2 pt-1">
                  {result.limitations_and_gaps.map((item, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pinpoint Source-Level Citations */}
              {result.source_citations && result.source_citations.length > 0 && (
                <div className="p-6 bg-indigo-50/40 border border-indigo-100 rounded-2xl shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-indigo-900">
                      <Bookmark className="w-4 h-4 text-indigo-600" />
                      <h4 className="text-xs font-bold uppercase tracking-wider">
                        Source-Level Pinpoint Citations ({result.source_citations.length})
                      </h4>
                    </div>
                    <span className="text-[10px] text-indigo-700 bg-indigo-100/90 font-mono px-2 py-0.5 rounded-full font-semibold">
                      Author-Grounded Evidence
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {result.source_citations.map((cite, idx) => (
                      <div key={idx} className="p-3 bg-white border border-slate-200/80 rounded-xl space-y-1 text-xs shadow-2xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded text-[10px]">
                            {cite.citation_label}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Page {cite.page}
                          </span>
                        </div>
                        <p className="text-slate-600 text-[11px] line-clamp-2 italic pt-1">
                          "{cite.snippet}"
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Initial state placeholder */}
      {!result && !isLoading && (
        <div className="p-8 text-center bg-white/70 border border-dashed border-slate-300 rounded-2xl space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-bold text-slate-800">Ready to Synthesize</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Select a research topic and the papers to include to synthesize cross-paper consensus, divergences, and open research gaps.
          </p>
        </div>
      )}
    </div>
  );
};
