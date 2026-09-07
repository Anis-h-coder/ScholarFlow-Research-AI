import React, { useState, useEffect } from 'react';
import {
  Quote,
  Copy,
  Check,
  Download,
  BookOpen,
  FileCode,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { CitationExportResult, ResearchDocument } from '../types';
import { safeCopyText } from '../utils/clipboard';

interface CitationsViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

export const CitationsView: React.FC<CitationsViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [format, setFormat] = useState<'APA' | 'MLA' | 'BibTeX'>('APA');
  const [citationData, setCitationData] = useState<CitationExportResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchCitations = async (fmt = format) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/citations/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_ids: selectedDocIds.length > 0 ? selectedDocIds : documents.map((d) => d.id),
          format: fmt,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setCitationData(data.data);
      }
    } catch (err) {
      console.error('Citations fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCitations(format);
  }, [format, selectedDocIds, documents.length]);

  const handleCopy = async () => {
    if (!citationData?.content) return;
    const ok = await safeCopyText(citationData.content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!citationData) return;
    const ext = format === 'BibTeX' ? 'bib' : 'txt';
    const mime = format === 'BibTeX' ? 'application/x-bibtex' : 'text/plain';
    const blob = new Blob([citationData.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ScholarFlow_Citations_${format}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header & Format Toggle */}
      <div className="premium-panel p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-slate-700 via-indigo-600 to-slate-900 absolute top-0 left-0" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-indigo-50 text-slate-800 border border-slate-200/90 flex items-center justify-center shrink-0 shadow-2xs">
              <Quote className="w-5 h-5 text-slate-800" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Citations & Bibliographic Export
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Export peer-reviewed citations for your active corpus in APA 7th edition, MLA 9th edition, or BibTeX format.
              </p>
            </div>
          </div>

          {/* Format Tabs */}
          <div className="flex items-center space-x-1 p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 shadow-2xs shrink-0">
            {(['APA', 'MLA', 'BibTeX'] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => setFormat(fmt)}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  format === fmt
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        {/* Action controls */}
        <div className="pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center space-x-3">
            <span className="flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Citations for <strong className="text-slate-800">{citationData?.item_count || 0}</strong> paper{citationData?.item_count === 1 ? '' : 's'}
              </span>
            </span>
            {citationData?.validation_passed && (
              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                <Check className="w-3 h-3 text-emerald-600" />
                <span>Verified Bibliographic Metadata</span>
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => fetchCitations(format)}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-all cursor-pointer"
              title="Refresh citations"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleCopy}
              disabled={isLoading || !citationData}
              className="px-3.5 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold hover:bg-slate-50 text-slate-700 flex items-center space-x-1.5 transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy All'}</span>
            </button>
            <button
              onClick={handleDownload}
              disabled={isLoading || !citationData}
              className="px-4 py-1.5 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-lg text-xs font-semibold hover:from-slate-800 hover:to-indigo-900 flex items-center space-x-1.5 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File</span>
            </button>
          </div>
        </div>
      </div>

      {/* Citations Preview Box */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden animate-in fade-in duration-200">
        <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-slate-100/40 to-slate-50 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            {format === 'BibTeX' ? <FileCode className="w-4 h-4 text-indigo-600" /> : <BookOpen className="w-4 h-4 text-indigo-600" />}
            <span>Citations ({format})</span>
          </span>
          <span className="text-[11px] text-slate-400 font-medium">
            Ready to paste or import
          </span>
        </div>

        <div className="p-5">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-slate-400">
              <span className="w-5 h-5 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin inline-block mb-2" />
              <p>Getting citations...</p>
            </div>
          ) : citationData && citationData.content ? (
            <pre className="text-xs text-slate-800 font-mono whitespace-pre-wrap leading-relaxed p-4 bg-slate-50 rounded-lg border border-slate-200 overflow-x-auto">
              {citationData.content}
            </pre>
          ) : (
            <p className="text-xs text-slate-400 text-center py-8">
              No papers selected. Choose papers from the left sidebar.
            </p>
          )}
        </div>

        {/* Citation Format Style Guide Helper */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <strong className="text-slate-700 block mb-0.5">APA 7th Edition:</strong>
            Official paper title, conference proceedings with editors/publishers or journal volumes/issues, and standard DOI URLs.
          </div>
          <div>
            <strong className="text-slate-700 block mb-0.5">MLA 9th Edition:</strong>
            Author. "Official Title." <em>Proceedings or Journal</em>, vol/issue/pp, Year, DOI/URL.
          </div>
          <div>
            <strong className="text-slate-700 block mb-0.5">BibTeX Standard:</strong>
            Specific @inproceedings, @article, and @misc entries ready for Overleaf, LaTeX, Zotero, and Mendeley.
          </div>
        </div>
      </div>
    </div>
  );
};
