import React, { useState } from 'react';
import {
  GitCompare,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Target,
  Cpu,
  Database,
  BarChart3,
  ShieldAlert,
  Loader2,
  Columns,
  Layers,
  Zap,
} from 'lucide-react';
import { ResearchDocument, PaperComparisonResult } from '../types';
import { safeCopyText } from '../utils/clipboard';
import { MathMarkdown } from './MathMarkdown';

interface PaperComparisonViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

export const PaperComparisonView: React.FC<PaperComparisonViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  // Use selectedDocIds or default to the first 2-3 documents
  const [comparingIds, setComparingIds] = useState<string[]>(() => {
    if (selectedDocIds.length >= 2) return selectedDocIds.slice(0, 3);
    return documents.slice(0, 3).map((d) => d.id);
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<PaperComparisonResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [viewRawMarkdown, setViewRawMarkdown] = useState<boolean>(false);

  const togglePaper = (id: string) => {
    setComparingIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((pId) => pId !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleCompare = async () => {
    if (comparingIds.length < 2) {
      setError('Please select at least 2 papers to compare.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/papers/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_ids: comparingIds,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to compare papers.');
      }

      setResult(data.data);
    } catch (err: any) {
      console.error('Comparison error:', err);
      setError(err.message || 'Failed to compare papers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const content = result.markdown_matrix || JSON.stringify(result, null, 2);
    const ok = await safeCopyText(content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Configuration Panel */}
      <div className="premium-panel p-6 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-blue-500 to-indigo-500 absolute top-0 left-0" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
                <GitCompare className="w-4 h-4" />
              </span>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Side-by-Side Paper Comparison Matrix
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Directly contrast Objective, Method, Dataset, Results, and Limitations across 2+ selected publications.
            </p>
          </div>

          {result && (
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setViewRawMarkdown(!viewRawMarkdown)}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer shadow-2xs"
              >
                {viewRawMarkdown ? 'Matrix Grid' : 'Full Report'}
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

        {/* Paper Selection Chips */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Select Papers to Compare ({comparingIds.length} selected, minimum 2):
            </span>
            <span className="text-[11px] text-slate-500">
              Click to toggle paper inclusion
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {documents.map((doc) => {
              const isSelected = comparingIds.includes(doc.id);
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => togglePaper(doc.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start space-x-2.5 ${
                    isSelected
                      ? 'bg-indigo-50/70 border-indigo-300 ring-1 ring-indigo-500/20 text-slate-900 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded border mt-0.5 flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate leading-tight">
                      {doc.official_title || doc.title}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">
                      {doc.authors} • {doc.year}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Trigger Button */}
        <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            {comparingIds.length < 2
              ? 'Select at least 2 papers above to generate a comparison matrix.'
              : `Ready to compare ${comparingIds.length} papers side-by-side.`}
          </div>

          <button
            id="btn-run-comparison"
            onClick={handleCompare}
            disabled={isLoading || comparingIds.length < 2}
            className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-bold tracking-wide transition-all shadow-sm flex items-center space-x-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating Matrix...</span>
              </>
            ) : (
              <>
                <GitCompare className="w-3.5 h-3.5 text-indigo-300" />
                <span>Compare Papers</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start space-x-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Comparison Failed:</span> {error}
          </div>
        </div>
      )}

      {/* Results Matrix & Synthesis */}
      {result && (
        <div className="space-y-6">
          {viewRawMarkdown ? (
            <div className="premium-panel p-6 rounded-2xl border border-slate-200/90 shadow-sm bg-white">
              <MathMarkdown content={result.markdown_matrix} />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Side-by-Side Comparison Grid */}
              <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="p-4 w-44 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Evaluation Dimension
                      </th>
                      {result.papers.map((paper, idx) => (
                        <th key={paper.doc_id} className="p-4 border-l border-slate-200 min-w-[240px]">
                          <div className="text-[10px] uppercase font-mono font-bold text-indigo-600 mb-0.5">
                            Paper {paper.paper_index}
                          </div>
                          <div className="text-xs font-bold text-slate-900 line-clamp-2">
                            {paper.official_title || paper.title}
                          </div>
                          <div className="text-[10px] text-slate-500 font-medium mt-0.5">
                            {paper.authors} ({paper.year})
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {/* Objective */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-800 bg-slate-50/30 flex items-center space-x-1.5">
                        <Target className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>Objective</span>
                      </td>
                      {result.papers.map((paper) => (
                        <td key={paper.doc_id} className="p-4 border-l border-slate-200 text-slate-700 leading-relaxed align-top">
                          {paper.objective}
                        </td>
                      ))}
                    </tr>

                    {/* Method */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-800 bg-slate-50/30 flex items-center space-x-1.5">
                        <Cpu className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                        <span>Method</span>
                      </td>
                      {result.papers.map((paper) => (
                        <td key={paper.doc_id} className="p-4 border-l border-slate-200 text-slate-700 leading-relaxed align-top">
                          {paper.method}
                        </td>
                      ))}
                    </tr>

                    {/* Dataset */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-800 bg-slate-50/30 flex items-center space-x-1.5">
                        <Database className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Dataset & Scope</span>
                      </td>
                      {result.papers.map((paper) => (
                        <td key={paper.doc_id} className="p-4 border-l border-slate-200 text-slate-700 leading-relaxed align-top">
                          {paper.dataset}
                        </td>
                      ))}
                    </tr>

                    {/* Results */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-800 bg-slate-50/30 flex items-center space-x-1.5">
                        <BarChart3 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span>Results</span>
                      </td>
                      {result.papers.map((paper) => (
                        <td key={paper.doc_id} className="p-4 border-l border-slate-200 text-slate-700 leading-relaxed align-top">
                          {paper.results}
                        </td>
                      ))}
                    </tr>

                    {/* Limitations */}
                    <tr className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-800 bg-slate-50/30 flex items-center space-x-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Limitations</span>
                      </td>
                      {result.papers.map((paper) => (
                        <td key={paper.doc_id} className="p-4 border-l border-slate-200 text-slate-700 leading-relaxed align-top">
                          {paper.limitations}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Cross-Paper Synthesis Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Methodological Differences */}
                <div className="p-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2.5">
                  <div className="flex items-center space-x-2 text-indigo-700">
                    <Columns className="w-4 h-4" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      Methodological Differences
                    </h4>
                  </div>
                  <div className="space-y-2 text-xs text-slate-700">
                    {result.comparison_points.methodological_differences.map((pt, idx) => (
                      <div key={idx} className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                        <span className="leading-relaxed">{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Performance & Compute Trade-offs */}
                <div className="p-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2.5">
                  <div className="flex items-center space-x-2 text-blue-700">
                    <Zap className="w-4 h-4" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      Compute & Performance Trade-offs
                    </h4>
                  </div>
                  <div className="space-y-2 text-xs text-slate-700">
                    {result.comparison_points.performance_tradeoffs.map((pt, idx) => (
                      <div key={idx} className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                        <span className="leading-relaxed">{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Complementary Strengths */}
                <div className="p-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs space-y-2.5">
                  <div className="flex items-center space-x-2 text-emerald-700">
                    <Layers className="w-4 h-4" />
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      Complementary Strengths
                    </h4>
                  </div>
                  <div className="space-y-2 text-xs text-slate-700">
                    {result.comparison_points.complementary_strengths.map((pt, idx) => (
                      <div key={idx} className="flex items-start space-x-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                        <span className="leading-relaxed">{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Placeholder */}
      {!result && !isLoading && (
        <div className="p-8 text-center bg-white/70 border border-dashed border-slate-300 rounded-2xl space-y-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
            <GitCompare className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-bold text-slate-800">Select Papers to Compare</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Choose two or more publications above to build a detailed comparative matrix and cross-paper synthesis.
          </p>
        </div>
      )}
    </div>
  );
};
