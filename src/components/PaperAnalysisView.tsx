import React, { useState, useEffect } from 'react';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Target,
  Cpu,
  Layers,
  ShieldAlert,
  BarChart3,
  Loader2,
  RefreshCw,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { ResearchDocument, PaperAnalysisResult } from '../types';
import { safeCopyText } from '../utils/clipboard';
import { MathMarkdown } from './MathMarkdown';

interface PaperAnalysisViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

export const PaperAnalysisView: React.FC<PaperAnalysisViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [selectedDocId, setSelectedDocId] = useState<string>(
    selectedDocIds[0] || documents[0]?.id || ''
  );
  const [customFocus, setCustomFocus] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PaperAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [viewRawMarkdown, setViewRawMarkdown] = useState<boolean>(false);

  // Sync selected doc if current one disappears
  useEffect(() => {
    if (!documents.some((d) => d.id === selectedDocId)) {
      setSelectedDocId(selectedDocIds[0] || documents[0]?.id || '');
    }
  }, [documents, selectedDocIds, selectedDocId]);

  const activeDoc = documents.find((d) => d.id === selectedDocId);

  const handleAnalyze = async (docIdToUse = selectedDocId) => {
    if (!docIdToUse) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/papers/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: docIdToUse,
          custom_focus: customFocus.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to analyze paper.');
      }

      setResult(data.data);
    } catch (err: any) {
      console.error('Analysis error:', err);
      setError(err.message || 'Failed to analyze paper');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const ok = await safeCopyText(result.markdown);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Configuration & Trigger Card */}
      <div className="premium-panel p-6 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-blue-500 to-indigo-500 absolute top-0 left-0" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
                <FileText className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Single-Paper Structured Analysis
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Deep, author-grounded breakdown across 6 core academic dimensions: Summary, Objective, Methodology, Key Findings, Limitations, and Quantitative Evidence.
            </p>
          </div>

          {result && (
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setViewRawMarkdown(!viewRawMarkdown)}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                {viewRawMarkdown ? 'Formatted View' : 'Raw Markdown'}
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

        {/* Paper Selector & Focus Input */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-6 space-y-1.5">
            <label htmlFor="paper-select" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Select Target Paper
            </label>
            <select
              id="paper-select"
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition-all shadow-2xs"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.official_title || d.title} ({d.year})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="custom-focus" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Custom Focus (Optional)
            </label>
            <input
              id="custom-focus"
              type="text"
              value={customFocus}
              onChange={(e) => setCustomFocus(e.target.value)}
              placeholder="e.g. parameter efficiency, latency, evaluation setup"
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition-all shadow-2xs"
            />
          </div>

          <div className="md:col-span-2">
            <button
              id="btn-run-analysis"
              onClick={() => handleAnalyze()}
              disabled={isLoading || !selectedDocId}
              className="w-full h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold tracking-wide transition-all shadow-sm flex items-center justify-center space-x-2 cursor-pointer disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                  <span>Analyze</span>
                </>
              )}
            </button>
          </div>
        </div>

        {activeDoc && (
          <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">{activeDoc.authors} ({activeDoc.year})</span>
            <span className="text-slate-300">•</span>
            <span>{activeDoc.word_count.toLocaleString()} words</span>
            <span className="text-slate-300">•</span>
            <span>{activeDoc.sections.length} extracted sections</span>
            <div className="ml-auto flex items-center gap-1.5">
              {activeDoc.tags.map((tag, idx) => (
                <span key={idx} className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Analysis Failed:</span> {error}
          </div>
        </div>
      )}

      {/* Results Display */}
      {result && (
        <div className="space-y-5">
          {viewRawMarkdown ? (
            <div className="premium-panel p-6 rounded-2xl border border-slate-200/90 shadow-sm bg-white">
              <MathMarkdown content={result.markdown} />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Paper Header Card */}
              <div className="p-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                    {result.model_used}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {result.authors} ({result.year})
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 mt-2">
                  {result.official_title}
                </h3>
              </div>

              {/* 1. Summary Card */}
              <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2">
                <div className="flex items-center space-x-2 text-indigo-700">
                  <BookOpen className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">1. Summary</h4>
                </div>
                <div className="text-sm text-slate-700 leading-relaxed pt-1">
                  <MathMarkdown content={result.summary} />
                </div>
              </div>

              {/* 2. Objective & 3. Methodology in 2-Column Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center space-x-2 text-blue-700">
                    <Target className="w-4 h-4" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">2. Objective</h4>
                  </div>
                  <div className="text-sm text-slate-700 leading-relaxed pt-1">
                    <MathMarkdown content={result.objective} />
                  </div>
                </div>

                <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center space-x-2 text-violet-700">
                    <Cpu className="w-4 h-4" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">3. Methodology</h4>
                  </div>
                  <div className="text-sm text-slate-700 leading-relaxed pt-1">
                    <MathMarkdown content={result.methodology} />
                  </div>
                </div>
              </div>

              {/* 4. Key Findings */}
              <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center space-x-2 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">4. Key Findings</h4>
                </div>
                <div className="space-y-2 pt-1">
                  {result.key_findings.map((finding, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{finding}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5. Limitations */}
              <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-3">
                <div className="flex items-center space-x-2 text-amber-700">
                  <ShieldAlert className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">5. Limitations & Boundaries</h4>
                </div>
                <div className="space-y-2 pt-1">
                  {result.limitations.map((limit, idx) => (
                    <div key={idx} className="flex items-start space-x-2.5 text-xs text-slate-700">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{limit}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Quantitative Evidence */}
              {result.quantitative_evidence && result.quantitative_evidence.length > 0 && (
                <div className="p-6 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-3">
                  <div className="flex items-center space-x-2 text-slate-800">
                    <BarChart3 className="w-4 h-4 text-indigo-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">6. Quantitative Evidence & Metrics</h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {result.quantitative_evidence.map((ev, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1">
                        <div className="text-[11px] font-bold text-slate-800">{ev.metric}</div>
                        <div className="text-xs font-semibold text-indigo-700">{ev.value}</div>
                        <div className="text-[10px] text-slate-500">{ev.context}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Initial state placeholder if no result */}
      {!result && !isLoading && (
        <div className="p-8 text-center bg-white/70 border border-dashed border-slate-300 rounded-2xl space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-bold text-slate-800">Ready to Analyze</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Choose any paper from your research library above to extract an evidence-grounded academic analysis.
          </p>
        </div>
      )}
    </div>
  );
};
