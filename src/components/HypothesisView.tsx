import React, { useState } from 'react';
import {
  FlaskConical,
  Sparkles,
  Copy,
  Check,
  AlertCircle,
  Variable,
  Layers,
  CheckCircle2,
  Scale,
  FileText,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
  ListOrdered,
  BookOpen,
  Sliders,
  Target,
  ArrowRight,
} from 'lucide-react';
import { HypothesesResult, ResearchDocument, HypothesisItem } from '../types';
import { MathMarkdown } from './MathMarkdown';
import { safeCopyText } from '../utils/clipboard';

interface HypothesisViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

const SAMPLE_HYPOTHESIS_QUESTIONS = [
  'Can smaller fine-tuned language models achieve comparable performance to larger models on specialized scientific tasks?',
  'Can latent diffusion models generate high-fidelity images with substantially lower GPU memory compared to pixel-space diffusion?',
  'Does Direct Preference Optimization (DPO) achieve higher training stability and win rates than PPO-based RLHF under label noise?',
  'Does multi-head attention improve long-context text comprehension without degrading inference latency?',
];

export const HypothesisView: React.FC<HypothesisViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [researchQuestion, setResearchQuestion] = useState(
    SAMPLE_HYPOTHESIS_QUESTIONS[0]
  );
  const [constraints, setConstraints] = useState('');
  const [context, setContext] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<HypothesesResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});

  const activePaperCount = selectedDocIds.length > 0 ? selectedDocIds.length : documents.length;

  const toggleExpanded = (id: string) => {
    setExpandedDetails((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleGenerate = async () => {
    if (!researchQuestion.trim()) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/hypotheses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          research_question: researchQuestion.trim(),
          document_ids: selectedDocIds.length > 0 ? selectedDocIds : undefined,
          constraints: constraints.trim() || undefined,
          context: context.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate testable hypotheses.');
      }

      setResult(data.data);
      // Default expand all generated cards
      if (data.data?.hypotheses) {
        const initialExpandState: Record<string, boolean> = {};
        data.data.hypotheses.forEach((h: HypothesisItem) => {
          initialExpandState[h.id] = true;
        });
        setExpandedDetails(initialExpandState);
      }
    } catch (err: any) {
      console.error('Hypothesis generation error:', err);
      setError(err.message || 'Generation error');
    } finally {
      setIsLoading(false);
    }
  };

  const copyHypothesisMarkdown = async (hyp: HypothesisItem) => {
    const text = [
      `# ${hyp.title}`,
      '',
      `## 1. RESEARCH GAP`,
      hyp.research_gap || 'Unaddressed limitation or unexplored question in the selected literature.',
      '',
      `## 2. HYPOTHESIS (H₁)`,
      hyp.h1_statement,
      '',
      `## 3. NULL HYPOTHESIS (H₀)`,
      hyp.h0_null_statement,
      '',
      `## 4. INPUTS (Things You Change)`,
      ...(hyp.inputs || hyp.independent_variables || ['Model size', 'Fine-tuning method']).map((inp) => `- ${inp}`),
      '',
      `## 5. OUTCOMES (Things You Measure)`,
      ...(hyp.outcomes || hyp.dependent_variables || ['Task accuracy', 'Evaluation metric']).map((out) => `- ${out}`),
      '',
      `## 6. WHY THIS MAKES SENSE`,
      `- **What the papers found:** ${hyp.why_makes_sense?.literature_findings || hyp.theoretical_rationale || 'Prior literature establishes foundational findings.'}`,
      `- **What can reasonably be inferred:** ${hyp.why_makes_sense?.logical_inference || 'Logical connection from observed mechanisms.'}`,
      `- **What new idea ScholarFlow proposes:** ${hyp.why_makes_sense?.scholarflow_proposal || 'Novel exploration of these methods.'}`,
      '',
      `## 7. HOW TO KNOW IF IT IS WRONG`,
      hyp.how_to_know_if_wrong || hyp.evidence_against_h1 || hyp.falsification_criteria || 'The hypothesis would not be supported if the proposed approach performs consistently worse than the baseline.',
      '',
      `## 8. HOW TO TEST IT`,
      ...(hyp.how_to_test_it?.map((step, idx) => `${step.startsWith(`${idx + 1}.`) ? step : `${idx + 1}. ${step}`}`) || ['1. Select models and evaluate under identical conditions.']),
      '',
      `## 9. MAIN SCORE`,
      hyp.main_score || hyp.evaluation_metric || 'Primary comparison score',
      '',
      ...(hyp.sources && hyp.sources.length > 0
        ? [
            `## SOURCES`,
            ...hyp.sources.map((s) => `- **${s.citation_label || s.title}:** ${s.supported_aspect || 'Literature foundation'}`),
          ]
        : []),
    ].join('\n');

    const ok = await safeCopyText(text);
    if (ok) {
      setCopiedId(hyp.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* 1. INPUT SECTION */}
      <div className="premium-panel p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500 absolute top-0 left-0" />

        <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-600 border border-emerald-100/90 flex items-center justify-center shrink-0 shadow-2xs">
              <FlaskConical className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                Formulate Testable Hypotheses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Transform research inquiries into rigorous, falsifiable hypotheses (H₁ vs H₀) with step-by-step experimental methodologies.
              </p>
            </div>
          </div>
        </div>

        {/* Inputs */}
        <div className="mt-5 space-y-4">
          {/* FIELD 1 — Research Question (Required) */}
          <div>
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
              <span>Core Research Question <span className="text-rose-500">*</span></span>
              <span className="text-[11px] font-semibold text-slate-400">Required</span>
            </label>
            <input
              type="text"
              id="hypothesis-inquiry-input"
              value={researchQuestion}
              onChange={(e) => setResearchQuestion(e.target.value)}
              placeholder="e.g., Can low-rank parameter-efficient fine-tuning retain reasoning fidelity comparable to full fine-tuning on specialized corpora?"
              className="w-full px-4 py-3 text-sm bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white text-slate-900 shadow-2xs transition-all placeholder:text-slate-400"
            />
          </div>

          {/* FIELD 2 — Research Constraints (Optional) */}
          <div>
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
              <span>Resource Constraints & Hardware Bounds (Optional)</span>
              <span className="text-[11px] font-normal text-slate-400">Optional</span>
            </label>
            <input
              type="text"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="e.g., Single consumer GPU (24GB VRAM), fixed compute budget under 100 GPU-hours."
              className="w-full px-4 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white text-slate-900 shadow-2xs transition-all placeholder:text-slate-400"
            />
          </div>

          {/* FIELD 3 — Research Context (Optional) */}
          <div>
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
              <span>Target Evaluation Metrics & Methodological Focus (Optional)</span>
              <span className="text-[11px] font-normal text-slate-400">Optional</span>
            </label>
            <input
              type="text"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="e.g., Focus on accuracy degradation, inference latency, memory bandwidth, and parameter retention."
              className="w-full px-4 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white text-slate-900 shadow-2xs transition-all placeholder:text-slate-400"
            />
          </div>

          {/* Suggested Sample Questions */}
          <div className="pt-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5">
              Curated Research Inquiries:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SAMPLE_HYPOTHESIS_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => setResearchQuestion(q)}
                  className="group text-left text-xs bg-slate-50 hover:bg-emerald-50/80 hover:text-emerald-900 hover:border-emerald-300 text-slate-700 px-3.5 py-2.5 rounded-xl border border-slate-200/80 transition-all cursor-pointer shadow-2xs flex items-start space-x-2"
                >
                  <span className="text-emerald-600 mt-0.5 shrink-0 font-bold">•</span>
                  <span className="line-clamp-2 leading-relaxed font-medium">{q}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Footer Action Bar */}
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
            <div className="flex items-center space-x-2 text-xs text-slate-600">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100/90 border border-slate-200/80 font-medium text-slate-700 shadow-2xs">
                <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                <span>Grounded on {activePaperCount} selected paper(s)</span>
              </span>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isLoading || !researchQuestion.trim()}
              className="px-6 py-3 bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 hover:from-slate-900 hover:to-emerald-900 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center space-x-2 transition-all shadow-md shadow-slate-950/15 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Synthesizing Hypotheses...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Formulate Hypotheses</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-xs font-medium shadow-2xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. GENERATED HYPOTHESES RESULT CARDS */}
      {result && (
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <span>Testable Hypotheses ({result.hypotheses.length})</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100/70 text-emerald-800 border border-emerald-200">
                  {result.mode === 'ai_model' ? 'Literature Synthesized' : 'Literature Grounded'}
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Practical research ideas grounded in the selected literature.
              </p>
            </div>

            <button
              onClick={() => {
                const allExpanded = Object.values(expandedDetails).every(Boolean);
                const nextState: Record<string, boolean> = {};
                result.hypotheses.forEach((h) => {
                  nextState[h.id] = !allExpanded;
                });
                setExpandedDetails(nextState);
              }}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 bg-white border border-slate-200 rounded-xl shadow-2xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {Object.values(expandedDetails).every(Boolean) ? 'Collapse All' : 'Expand All'}
            </button>
          </div>

          <div className="space-y-5">
            {result.hypotheses.map((hyp, index) => {
              const isExpanded = expandedDetails[hyp.id] ?? true;
              const inputList = hyp.inputs || hyp.independent_variables || ['Model size', 'Fine-tuning method'];
              const outcomeList = hyp.outcomes || hyp.dependent_variables || ['Accuracy', 'Inference speed'];
              const whyMakesSense = hyp.why_makes_sense || {
                literature_findings: hyp.theoretical_rationale || 'Literature indicates strong potential for this method.',
                logical_inference: 'Extending these mechanisms logically addresses the target question.',
                scholarflow_proposal: 'ScholarFlow proposes systematically evaluating this balance.',
              };
              const howToKnowIfWrong = hyp.how_to_know_if_wrong || hyp.evidence_against_h1 || hyp.falsification_criteria || 'The hypothesis would not be supported if the proposed approach performs consistently worse than the baseline.';
              const howToTestIt = hyp.how_to_test_it || ['1. Select models.', '2. Prepare test dataset.', '3. Apply method.', '4. Evaluate under same conditions.', '5. Compare performance.'];
              const mainScore = hyp.main_score || hyp.evaluation_metric || 'Primary performance metric comparison';

              return (
                <div
                  key={hyp.id || index}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden animate-in fade-in duration-200"
                >
                  {/* 1. HYPOTHESIS TITLE */}
                  <div className="p-4.5 bg-gradient-to-r from-slate-50 via-emerald-50/20 to-slate-50 border-b border-slate-100 flex items-start sm:items-center justify-between gap-3">
                    <div className="flex items-start sm:items-center space-x-3">
                      <span className="w-7 h-7 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-2xs mt-0.5 sm:mt-0">
                        {index + 1}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                        {hyp.title}
                      </h4>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => copyHypothesisMarkdown(hyp)}
                        className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-xl shadow-2xs hover:bg-slate-50 transition-all cursor-pointer"
                        title="Copy complete hypothesis details"
                      >
                        {copiedId === hyp.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Idea</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => toggleExpanded(hyp.id)}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title={isExpanded ? 'Collapse card' : 'Expand card'}
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 space-y-5 text-xs text-slate-700">
                    {/* 2. RESEARCH GAP */}
                    <div className="p-4 bg-amber-50/50 border border-amber-200/80 rounded-xl">
                      <div className="flex items-center space-x-1.5 text-amber-900 font-bold text-xs uppercase tracking-wider mb-1.5">
                        <Target className="w-3.5 h-3.5 text-amber-600" />
                        <span>Research Gap</span>
                      </div>
                      <div className="text-slate-800 text-xs leading-relaxed">
                        <MathMarkdown content={hyp.research_gap || 'Unaddressed limitation identified in literature.'} />
                      </div>
                    </div>

                    {/* 3. HYPOTHESIS (H1) & 4. NULL HYPOTHESIS (H0) */}
                    <div className="space-y-3">
                      {/* Hypothesis H1 */}
                      <div className="p-4 bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-emerald-50/30 border border-emerald-200/90 rounded-xl shadow-2xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-emerald-950 text-xs uppercase tracking-wider flex items-center space-x-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Hypothesis (H₁)</span>
                          </span>
                        </div>
                        <div className="text-emerald-950 text-xs sm:text-sm leading-relaxed font-medium">
                          <MathMarkdown content={hyp.h1_statement} />
                        </div>
                      </div>

                      {/* Null Hypothesis H0 */}
                      <div className="p-3.5 bg-slate-50/90 border border-slate-200 rounded-xl">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-700 text-xs uppercase tracking-wider flex items-center space-x-1.5">
                            <Scale className="w-3.5 h-3.5 text-slate-500" />
                            <span>Null Hypothesis (H₀)</span>
                          </span>
                        </div>
                        <div className="text-slate-800 text-xs leading-relaxed font-normal">
                          <MathMarkdown content={hyp.h0_null_statement} />
                        </div>
                      </div>
                    </div>

                    {/* 5. INPUTS & 6. OUTCOMES */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Inputs */}
                      <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-bold text-slate-800 uppercase text-[10px] tracking-wider flex items-center">
                            <Variable className="w-3 h-3 mr-1.5 text-indigo-600" />
                            Inputs
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">Things You Change</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {inputList.map((inp, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-medium shadow-2xs"
                            >
                              {inp}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Outcomes */}
                      <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-bold text-slate-800 uppercase text-[10px] tracking-wider flex items-center">
                            <Target className="w-3 h-3 mr-1.5 text-emerald-600" />
                            Outcomes
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">Things You Measure</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {outcomeList.map((out, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-medium shadow-2xs"
                            >
                              {out}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Expandable Sections */}
                    {isExpanded && (
                      <div className="space-y-5 pt-2 border-t border-slate-100 animate-in fade-in duration-150">
                        {/* 7. WHY THIS MAKES SENSE */}
                        <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2.5">
                          <span className="font-bold text-slate-800 uppercase text-[10px] tracking-wider block flex items-center">
                            <BookOpen className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                            Why This Makes Sense
                          </span>
                          
                          <div className="space-y-2 text-xs">
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200/80">
                              <span className="font-bold block text-[11px] mb-0.5 text-emerald-900">
                                • What the paper directly found:
                              </span>
                              <p className="text-slate-600 leading-relaxed">
                                {whyMakesSense.literature_findings || 'Prior papers established foundational mechanisms.'}
                              </p>
                            </div>

                            <div className="p-2.5 bg-white rounded-lg border border-slate-200/80">
                              <span className="font-bold block text-[11px] mb-0.5 text-indigo-900">
                                • What ScholarFlow reasonably infers:
                              </span>
                              <p className="text-slate-600 leading-relaxed">
                                {whyMakesSense.logical_inference || 'Logically connecting known mechanisms to the target question.'}
                              </p>
                            </div>

                            <div className="p-2.5 bg-white rounded-lg border border-slate-200/80">
                              <span className="font-bold block text-[11px] mb-0.5 text-amber-900">
                                • What new hypothesis ScholarFlow proposes:
                              </span>
                              <p className="text-slate-600 leading-relaxed">
                                {whyMakesSense.scholarflow_proposal || 'Proposes testing these combined mechanisms in practice.'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 8. HOW TO KNOW IF IT IS WRONG */}
                        <div className="p-4 bg-rose-50/50 border border-rose-200/80 rounded-xl space-y-1">
                          <span className="font-bold text-rose-900 uppercase text-[10px] tracking-wider block flex items-center">
                            <AlertCircle className="w-3.5 h-3.5 mr-1.5 text-rose-600" />
                            How to Know If It Is Wrong
                          </span>
                          <div className="text-rose-950 text-xs leading-relaxed font-normal">
                            <MathMarkdown content={howToKnowIfWrong} />
                          </div>
                        </div>

                        {/* 9. HOW TO TEST IT */}
                        <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 space-y-2">
                          <span className="font-bold text-slate-800 uppercase text-[10px] tracking-wider block flex items-center">
                            <ListOrdered className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                            How to Test It
                          </span>
                          <div className="space-y-1.5">
                            {howToTestIt.map((step, sIdx) => (
                              <div key={sIdx} className="flex items-start space-x-2 text-xs text-slate-700">
                                <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                  {sIdx + 1}
                                </span>
                                <span className="leading-relaxed">
                                  {step.replace(/^\d+\.\s*/, '')}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 10. MAIN SCORE */}
                        <div className="p-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-xl shadow-xs space-y-1.5">
                          <span className="font-bold text-emerald-400 uppercase text-[10px] tracking-wider block flex items-center">
                            <Target className="w-3.5 h-3.5 mr-1.5" />
                            Main Score
                          </span>
                          <p className="text-slate-100 text-xs leading-relaxed font-medium">
                            {mainScore}
                          </p>
                        </div>

                        {/* Source References */}
                        {hyp.sources && hyp.sources.length > 0 && (
                          <div className="pt-2 flex flex-wrap items-center gap-2">
                            <span className="text-[10px] uppercase font-bold text-slate-400">Sources:</span>
                            {hyp.sources.map((src, sIdx) => (
                              <span
                                key={sIdx}
                                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium"
                                title={src.supported_aspect || src.title}
                              >
                                <BookOpen className="w-3 h-3 text-emerald-600" />
                                <span>{src.citation_label || src.title}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
