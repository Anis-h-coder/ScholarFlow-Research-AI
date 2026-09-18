import React, { useState, useMemo } from 'react';
import {
  Search,
  Globe,
  Sparkles,
  ExternalLink,
  BookOpen,
  Copy,
  Check,
  HelpCircle,
  Clock,
  Layers,
  FileText,
  CheckCircle2,
  ArrowRight,
  Bookmark,
} from 'lucide-react';
import { QueryResult, ResearchDocument } from '../types';
import { MathMarkdown } from './MathMarkdown';
import { safeCopyText } from '../utils/clipboard';

interface QueryViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

export const QueryView: React.FC<QueryViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [queryInput, setQueryInput] = useState('');
  const [useOpenAlex, setUseOpenAlex] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeDocs = selectedDocIds.length > 0
    ? documents.filter((d) => selectedDocIds.includes(d.id))
    : documents;

  // Clean answer markdown to guarantee Follow-Up Questions appears only once (in the interactive buttons section)
  const cleanMarkdownAnswer = useMemo(() => {
    if (!result?.answer) return '';
    return result.answer
      .replace(/### Follow-Up Questions to Explore[\s\S]*?(?=(?:###|$))/gi, '')
      .trim();
  }, [result?.answer]);

  // Dynamically generate corpus-grounded research questions based on selected/active papers
  const suggestedQueries = useMemo(() => {
    const activeIds = new Set(activeDocs.map((d) => d.id));
    const queries: string[] = [];

    if (activeIds.has('doc-attention-2017')) {
      queries.push('How does self-attention differ from recurrent processing?');
    }
    if (activeIds.has('doc-lora-2021') && activeIds.has('doc-dpo-llm-2023')) {
      queries.push('How do LoRA and DPO differ?');
    } else if (activeIds.has('doc-lora-2021')) {
      queries.push('How does LoRA reduce the number of parameters that need to be trained?');
    }
    if (activeIds.has('doc-rag-2020') && activeIds.has('doc-cot-2022')) {
      queries.push('How do RAG and Chain-of-Thought help language models?');
    } else {
      if (activeIds.has('doc-rag-2020')) {
        queries.push('How does RAG incorporate retrieved information?');
      }
      if (activeIds.has('doc-cot-2022')) {
        queries.push('How does Chain-of-Thought prompting elicit multi-step reasoning?');
      }
    }
    if (activeIds.has('doc-dpo-llm-2023') && !queries.some((q) => q.includes('DPO'))) {
      queries.push('How does DPO use preference pairs?');
    }
    if (activeIds.has('doc-diffusion-2022')) {
      queries.push('Why do Latent Diffusion models perform synthesis in a latent space rather than pixel space?');
    }
    if (activeDocs.length >= 3) {
      queries.push('What common themes appear across these papers?');
    }

    // Add suggestions for custom uploaded papers if fewer than 4 queries
    if (queries.length < 4) {
      for (const doc of activeDocs) {
        if (!doc.id.startsWith('doc-')) {
          queries.push(`What experimental findings are reported in ${doc.title}?`);
          if (queries.length >= 4) break;
        }
      }
    }

    return queries.slice(0, 4);
  }, [activeDocs]);

  const handleRunQuery = async (queryText = queryInput) => {
    if (!queryText.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryText.trim(),
          document_ids: selectedDocIds,
          use_openalex: useOpenAlex,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not answer your question.');
      }

      setResult(data.data);
    } catch (err: any) {
      console.error('Query error:', err);
      setError(err.message || 'Failed to answer question');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.answer) return;
    const ok = await safeCopyText(result.answer);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Info & Query Box */}
      <div className="premium-panel p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-blue-500 to-indigo-500 absolute top-0 left-0" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-50 via-slate-50 to-blue-50 text-indigo-600 border border-indigo-100/90 flex items-center justify-center shrink-0 shadow-2xs">
              <Search className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Ask Questions About Your Papers
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                ScholarFlow selects only relevant papers, extracts verified findings, and maintains strict evidence traceability.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2.5 bg-slate-50/90 hover:bg-slate-100/90 px-3 py-2 rounded-xl border border-slate-200 transition-colors shrink-0">
            <Globe className={`w-3.5 h-3.5 ${useOpenAlex ? 'text-indigo-600' : 'text-slate-400'}`} />
            <label className="text-xs font-semibold text-slate-700 flex items-center space-x-2 cursor-pointer">
              <span>Search online papers</span>
              <input
                type="checkbox"
                checked={useOpenAlex}
                onChange={(e) => setUseOpenAlex(e.target.checked)}
                className="rounded text-indigo-600 focus:ring-indigo-600 cursor-pointer w-3.5 h-3.5"
              />
            </label>
          </div>
        </div>

        {/* Input Bar */}
        <div className="mt-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunQuery();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="relative flex-1">
              <input
                type="text"
                id="research-query-input"
                placeholder="Type your question (e.g., How does self-attention differ from recurrent processing?)..."
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                className="w-full px-4 py-3 text-sm bg-slate-50/80 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 focus:bg-white transition-all text-slate-900 placeholder:text-slate-400 shadow-2xs"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !queryInput.trim()}
              className="px-6 py-3 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 hover:from-slate-900 hover:to-indigo-900 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center justify-center space-x-2 transition-all shadow-md shadow-slate-950/15 shrink-0 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Reviewing Evidence...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Ask Question</span>
                </>
              )}
            </button>
          </form>

          {/* Active Corpus Notice */}
          <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 mt-3 px-1 gap-2">
            <span className="flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span>
                Corpus: <strong className="text-slate-800">{activeDocs.length}</strong> paper{activeDocs.length === 1 ? '' : 's'} active
                {useOpenAlex && ' (+ OpenAlex external search enabled)'}
              </span>
            </span>
            <span className="text-[11px] text-slate-400 font-medium">Relevance-first selective evidence extraction</span>
          </div>
        </div>

        {/* Suggested Corpus-Grounded Questions */}
        {suggestedQueries.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5">
              Suggested Questions for Selected Papers:
            </span>
            <div className="flex flex-wrap gap-2">
              {suggestedQueries.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQueryInput(q);
                    handleRunQuery(q);
                  }}
                  className="group text-left text-xs bg-slate-50 hover:bg-indigo-50/80 hover:text-indigo-700 hover:border-indigo-300/80 text-slate-700 px-3.5 py-1.5 rounded-lg border border-slate-200/80 transition-all cursor-pointer shadow-2xs flex items-center space-x-1.5"
                >
                  <span>{q}</span>
                  <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium shadow-2xs">
          {error}
        </div>
      )}

      {/* Synthesis Results Display */}
      {result && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden animate-in fade-in duration-200">
          {/* Result Header */}
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-slate-50 flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2 mb-1.5">
                <span className="text-[11px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white shadow-2xs">
                  {result.mode === 'ai_model' ? 'Academic Assistant' : 'Guided Synthesis'}
                </span>
                {result.verification_status === 'verified' ? (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Verified Response</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/80">
                    <BookOpen className="w-3 h-3 text-slate-500" />
                    <span>Paper-Grounded Response</span>
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Question: "{result.query}"
              </h3>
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
                  <span>Copy Answer</span>
                </>
              )}
            </button>
          </div>

          {/* Main Answer Body */}
          <div className="p-6 sm:p-7 text-sm">
            <MathMarkdown content={cleanMarkdownAnswer} />
          </div>

          {/* Semantic Grounded Evidence Passages with Pinpoint Citations */}
          {result.semantic_passages && result.semantic_passages.length > 0 && (
            <div className="border-t border-slate-100 p-5 bg-indigo-50/25">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Bookmark className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Pinpoint Evidence Passages ({result.semantic_passages.length})
                  </h4>
                </div>
                <span className="text-[10px] text-indigo-700 bg-indigo-100/80 font-mono px-2 py-0.5 rounded-full font-medium">
                  Dense Embedding + Semantic Retrieval
                </span>
              </div>
              <div className="space-y-2.5">
                {result.semantic_passages.map((p, idx) => (
                  <div key={idx} className="p-3 bg-white border border-slate-200/90 rounded-xl text-xs space-y-1.5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded text-[11px]">
                        {p.citation_label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Page {p.page} • {(p.score * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                    <p className="text-slate-700 text-xs leading-relaxed italic border-l-2 border-indigo-400 pl-2.5 my-1">
                      "{p.text}"
                    </p>
                    <div className="text-[11px] text-slate-500 font-medium flex items-center justify-between">
                      <span>{p.relevance_reason}</span>
                      <span className="text-[10px] text-slate-400 italic">{p.official_title || p.paper_title}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Follow-Up Questions Exploration */}
          {result.follow_up_questions && result.follow_up_questions.length > 0 && (
            <div className="border-t border-slate-100 p-5 bg-slate-50/70">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2.5">
                Follow-Up Questions to Explore:
              </span>
              <div className="flex flex-wrap gap-2">
                {result.follow_up_questions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setQueryInput(q);
                      handleRunQuery(q);
                    }}
                    className="group text-left text-xs bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 text-slate-700 px-3.5 py-2 rounded-xl border border-slate-200/80 transition-all cursor-pointer shadow-2xs flex items-center space-x-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="font-medium">{q}</span>
                    <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* External Literature Retrieved via OpenAlex (if applicable) */}
          {result.openalex_results && result.openalex_results.length > 0 && (
            <div className="border-t border-slate-200/90 p-5 bg-slate-50/60">
              <div className="flex items-center space-x-2 mb-3">
                <Globe className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Additional External Scholarly Literature ({result.openalex_results.length})
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {result.openalex_results.map((work) => (
                  <div
                    key={work.id}
                    className="p-3.5 bg-white border border-slate-200/80 rounded-xl text-xs space-y-2 hover:border-indigo-300 hover:shadow-xs transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h5 className="font-semibold text-slate-900 line-clamp-2 leading-snug">
                        {work.title}
                      </h5>
                      {work.landing_page_url && (
                        <a
                          href={work.landing_page_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 hover:text-indigo-800 shrink-0 p-1 hover:bg-indigo-50 rounded-md transition-colors"
                          title="View on OpenAlex / Publisher"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <p className="text-slate-500 text-[11px] truncate">
                      {work.authorships.map((a) => a.author.display_name).join(', ') || 'Scholars'}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1.5 border-t border-slate-100 font-mono">
                      <span>{work.publication_year || 'Year N/A'} • {work.primary_location?.source?.display_name || 'Academic Venue'}</span>
                      <span className="font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">{work.cited_by_count} Citations</span>
                    </div>

                    {work.abstract && work.abstract !== 'No abstract provided in OpenAlex record.' && (
                      <p className="text-[11px] text-slate-600 line-clamp-2 italic bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                        "{work.abstract}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sources Grounded Footer */}
          <div className="border-t border-slate-200/90 px-6 py-4 bg-slate-50/90 space-y-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-800">Selected Papers Used:</span>
              {result.sources_used.length > 0 ? (
                result.sources_used.map((source, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px] font-medium shadow-2xs"
                    title={source.official_title ? `${source.citation_name || source.title} – ${source.official_title}` : source.title}
                  >
                    <span className="font-semibold text-indigo-900">{source.citation_name || source.title}</span>
                    {source.official_title && (
                      <span className="text-slate-500 italic max-w-xs truncate hidden sm:inline">– {source.official_title}</span>
                    )}
                    {source.role === 'supporting' && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] uppercase font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        Supporting
                      </span>
                    )}
                    {source.role === 'directly_relevant' && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] uppercase font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Direct
                      </span>
                    )}
                  </span>
                ))
              ) : (
                <span className="text-slate-400 italic">None (no matching topics found in selected corpus)</span>
              )}

              {result.relevance_summary && result.relevance_summary.ignored_count > 0 && (
                <span className="text-[11px] text-slate-400 italic ml-1">
                  ({result.relevance_summary.ignored_count} unrelated paper{result.relevance_summary.ignored_count === 1 ? '' : 's'} omitted from answer to maintain focus)
                </span>
              )}
            </div>

            {result.external_sources_used && result.external_sources_used.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200/60">
                <span className="font-semibold text-slate-800">Additional External Sources:</span>
                {result.external_sources_used.map((ext, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px] font-medium shadow-2xs"
                  >
                    <Globe className="w-3 h-3 text-indigo-500" />
                    <span className="font-semibold text-slate-900">{ext.title}</span>
                    {ext.year && <span className="text-slate-500">({ext.year})</span>}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
