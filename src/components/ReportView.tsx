import React, { useState } from 'react';
import {
  FileText,
  Sparkles,
  Copy,
  Check,
  Download,
  Compass,
  Bookmark,
  Layers,
} from 'lucide-react';
import { ReportResult, ResearchDocument } from '../types';
import { MathMarkdown } from './MathMarkdown';
import { safeCopyText } from '../utils/clipboard';

interface ReportViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

const REPORT_TOPIC_PRESETS = [
  {
    topic: 'Comparing Modern AI Paradigms: Architecture, Fine-Tuning, Alignment, and Prompting',
    focus: 'Model design, low-rank adaptation, direct preference optimization, and empirical trade-offs',
  },
  {
    topic: 'Parameter-Efficient Adaptation vs Base Pretraining: LoRA, Transformers, and Compute Trade-offs',
    focus: 'Trainable parameters, memory footprints, and task benchmark retention',
  },
  {
    topic: 'Grounding and Reasoning in Large Models: RAG and Chain-of-Thought',
    focus: 'External vector search vs scratchpad reasoning tokens and factual consistency',
  },
  {
    topic: 'AI Alignment and Optimization: Direct Preference Optimization vs Complex RL Pipelines',
    focus: 'Mathematical simplification, training stability, and evaluated task accuracy',
  },
];

export const ReportView: React.FC<ReportViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [topic, setTopic] = useState(REPORT_TOPIC_PRESETS[0].topic);
  const [focusArea, setFocusArea] = useState(REPORT_TOPIC_PRESETS[0].focus);
  const [isLoading, setIsLoading] = useState(false);
  const [report, setReport] = useState<ReportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerateReport = async () => {
    if (!topic.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          document_ids: selectedDocIds,
          focus_area: focusArea.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate report.');
      }

      setReport(data.data);
    } catch (err: any) {
      console.error('Report generation error:', err);
      setError(err.message || 'Report generation failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!report?.markdown_report) return;
    const ok = await safeCopyText(report.markdown_report);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!report) return;
    const blob = new Blob([report.markdown_report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Research_Report_${report.topic.slice(0, 30).replace(/\s+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Configuration Card */}
      <div className="premium-panel p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 absolute top-0 left-0" />

        <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 text-indigo-600 border border-indigo-100/90 flex items-center justify-center shrink-0 shadow-2xs">
              <FileText className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Synthesize Comprehensive Report
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Generates a multi-perspective synthesis: Summary at a Glance, Key Findings, Cross-Paper Comparison, Research Gaps, and Practical Implications.
              </p>
            </div>
          </div>
        </div>

        {/* Input fields */}
        <div className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Synthesis Topic or Core Hypothesis:
            </label>
            <input
              type="text"
              id="report-topic-input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Comparing AI paradigms: Transformer architectures, LoRA fine-tuning, and DPO alignment"
              className="w-full px-4 py-3 text-sm bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white text-slate-900 shadow-2xs transition-all placeholder:text-slate-400"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1.5">
              Specific Analytical Angle or Criteria (Optional):
            </label>
            <input
              type="text"
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value)}
              placeholder="e.g., Empirical performance benchmarks, memory constraints, and production trade-offs"
              className="w-full px-4 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white text-slate-900 shadow-2xs transition-all placeholder:text-slate-400"
            />
          </div>

          {/* Quick Presets */}
          <div className="pt-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5">
              Curated Synthesis Themes:
            </span>
            <div className="flex flex-wrap gap-2">
              {REPORT_TOPIC_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setTopic(preset.topic);
                    setFocusArea(preset.focus);
                  }}
                  className="group text-left text-xs bg-slate-50 hover:bg-indigo-50/80 hover:text-indigo-700 hover:border-indigo-300 text-slate-700 px-3.5 py-1.5 rounded-lg border border-slate-200/80 transition-all cursor-pointer shadow-2xs flex items-center space-x-1.5"
                >
                  <Bookmark className="w-3 h-3 text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0" />
                  <span>{preset.topic.slice(0, 52)}...</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100">
            <span className="text-xs text-slate-500 flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span>Multi-document cross-synthesis engine</span>
            </span>

            <button
              onClick={handleGenerateReport}
              disabled={isLoading || !topic.trim()}
              className="px-6 py-2.5 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 hover:from-slate-900 hover:to-indigo-900 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center space-x-2 transition-all shadow-md shadow-slate-950/15 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Synthesizing Across Papers...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Generate Report</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium shadow-2xs">
          {error}
        </div>
      )}

      {/* Generated Report Display */}
      {report && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden animate-in fade-in duration-200">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-indigo-50/20 to-slate-50 flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2 mb-1.5">
                <span className="text-[11px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white shadow-2xs">
                  Synthesis Report
                </span>
                <span className="text-xs text-slate-500 font-medium">Auto-generated</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{report.title}</h3>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopy}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
                title="Copy markdown to clipboard"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-slate-950 to-indigo-950 text-white hover:from-slate-900 hover:to-indigo-900 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                title="Download as Markdown file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            </div>
          </div>

          {/* Executive Summary Callout */}
          {report.executive_summary && (
            <div className="p-6 bg-gradient-to-br from-indigo-50/60 to-blue-50/30 border-b border-indigo-100/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900 mb-2.5 flex items-center space-x-1.5">
                <Bookmark className="w-4 h-4 text-indigo-700" />
                <span>Summary at a Glance</span>
              </h4>
              <div className="text-xs text-indigo-950 leading-relaxed font-medium">
                <MathMarkdown content={report.executive_summary} className="text-xs text-indigo-950 leading-relaxed" />
              </div>
            </div>
          )}

          <div className="p-6 sm:p-7 text-sm">
            <MathMarkdown content={report.markdown_report} />
          </div>

          <div className="border-t border-slate-200/90 px-6 py-3.5 bg-slate-50/90 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Papers Included in Synthesis:</span>
            {report.sources.map((s) => (
              <span
                key={s.id}
                className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 text-[11px] font-medium shadow-2xs"
              >
                {s.title.slice(0, 38)}... ({s.year})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
