import React, { useState, useMemo } from 'react';
import {
  PenTool,
  Sparkles,
  Copy,
  Check,
  Download,
  BookOpen,
  Layers,
  FileText,
  AlertCircle,
  RefreshCw,
  Sliders,
  CheckSquare,
  Square,
  HelpCircle,
  Hash,
  Compass,
  Scale,
  Microscope,
  BarChart3,
  ShieldAlert,
} from 'lucide-react';
import {
  DraftResult,
  DraftSectionType,
  ResearchDocument,
  AbstractSectionConfig,
  IntroductionSectionConfig,
  RelatedWorkSectionConfig,
  MethodologySectionConfig,
  ResultsDiscussionSectionConfig,
  LimitationsSectionConfig,
} from '../types';
import { MathMarkdown } from './MathMarkdown';
import { safeCopyText } from '../utils/clipboard';

interface DraftViewProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
}

export const DraftView: React.FC<DraftViewProps> = ({
  documents,
  selectedDocIds,
}) => {
  const [sectionType, setSectionType] = useState<DraftSectionType>('abstract');
  const [isLoading, setIsLoading] = useState(false);
  const [draft, setDraft] = useState<DraftResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Shared state: Paper Title (persists across section transitions)
  const [paperTitle, setPaperTitle] = useState('Attention-Augmented Neural Architectures for Scientific Discovery');

  // 1. Abstract State
  const [abstractConfig, setAbstractConfig] = useState<Omit<AbstractSectionConfig, 'paper_title'>>({
    research_area: 'Deep Learning & Natural Language Processing',
    research_details: 'We propose a sparse attention mechanism that reduces computational complexity from quadratic to linear with respect to sequence length. The model was evaluated on the WikiText-103 and arXiv scientific corpora. It achieves state-of-the-art perplexity of 15.4 while reducing GPU memory consumption by 48%. The architecture enables training on sequences up to 32k tokens on single-GPU workstations without memory overflow.',
    length: '150',
    custom_length: 150,
    highlight_keywords: true,
    custom_keywords: 'sparse attention mechanism, linear computational complexity, WikiText-103, 48% memory reduction',
    abstract_type: 'unstructured',
    writing_style: 'academic',
  });

  // 2. Introduction State
  const [introConfig, setIntroConfig] = useState<Omit<IntroductionSectionConfig, 'paper_title'>>({
    research_problem: 'Standard transformer self-attention mechanisms scale quadratically with sequence length, creating severe computational bottlenecks when analyzing large-scale scientific literature.',
    research_context: 'Recent breakthroughs in foundation models have transformed scientific literature synthesis, yet long-context reasoning remains constrained by accelerator VRAM limits.',
    research_objective: 'To design, formalize, and validate a memory-efficient sparse attention kernel that maintains global semantic consistency without accuracy degradation on scientific benchmarks.',
    research_gap: 'Existing approximations such as windowed attention lose long-range document dependencies, whereas low-rank projections often degrade representation fidelity.',
    research_significance: 'Enables researchers with standard workstation hardware to perform full-text scientific paper synthesis and cross-document reasoning.',
    length: '500',
    custom_length: 500,
    writing_style: 'academic',
    enable_literature_support: true,
  });

  // 3. Related Work State
  const [relatedWorkConfig, setRelatedWorkConfig] = useState<Omit<RelatedWorkSectionConfig, 'paper_title'>>({
    research_topic: 'Memory-Efficient Attention & Foundation Model Literature Synthesis',
    research_focus: 'Sparse factorized attention vs. low-rank matrix decomposition in scientific corpora',
    comparison_focus: ['methods', 'models_algorithms', 'datasets', 'advantages_limitations', 'research_gaps'],
    organization_style: 'thematic',
    length: '750',
    custom_length: 750,
    citation_style: 'APA',
    writing_style: 'critical',
  });

  // 4. Methodology State
  const [methodConfig, setMethodConfig] = useState<Omit<MethodologySectionConfig, 'paper_title'>>({
    research_objective: 'Develop and mathematically formalize a linear-time sparse attention kernel tailored for hierarchical scientific document representations.',
    research_approach: 'computational',
    custom_approach: '',
    methodology_details: 'Our proposed SparseBlock kernel partitions queries and keys into dynamic topological clusters. We define the attention operator as A(Q,K,V) = Softmax((Q_k K_k^T) / sqrt(d)) V_k, with gradient caching across forward passes.',
    dataset_source: 'arXiv CS/AI preprint corpus and PubMed scientific benchmark dataset (2020-2024)',
    data_collection_method: 'Automated retrieval via OpenAlex and arXiv APIs with text normalization',
    data_preprocessing: 'Tokenization via BPE with special LaTeX delimiter and citation tag preservation',
    tools_technologies: 'PyTorch 2.4, Triton GPU Kernels, HuggingFace Transformers, NVIDIA A100 GPUs',
    models_algorithms: 'Block-sparse topological attention with learned routing centroids',
    experimental_setup: 'Single-node 8x NVIDIA A100 (80GB) cluster, batch size 32, FP16 mixed precision, AdamW optimizer with warmup',
    evaluation_metrics: 'Perplexity, Memory Allocation (GB), Latency per Token (ms), Long-Context Retrieval Accuracy (%)',
    length: '750',
    custom_length: 750,
    writing_style: 'academic',
  });

  // 5. Results & Discussion State
  const [resultsConfig, setResultsConfig] = useState<Omit<ResultsDiscussionSectionConfig, 'paper_title'>>({
    research_objective: 'Evaluate token processing throughput, memory scaling, and perplexity on long-context benchmarks.',
    results_findings: 'Our method achieved 15.4 perplexity on WikiText-103, outperforming the dense baseline (16.2) while reducing peak memory by 48.2%. Inference latency dropped from 42ms/token to 11ms/token on 8k sequences.',
    performance_metrics: 'Perplexity: 15.4 (vs 16.2 baseline); Peak VRAM: 14.2 GB (vs 27.5 GB); Token Throughput: 3,420 tokens/sec (vs 1,180 tokens/sec).',
    comparison_results: 'Outperformed FlashAttention-2 by 12% on long-context scientific QA benchmarks and exceeded standard dense Transformers in training convergence speed.',
    key_observations: 'Sparse routing stabilizes rapidly after 2,000 training steps, with attention heads specializing into distinct semantic vs syntactic cluster extractors.',
    tables_figures_data: '| Method | Perplexity | Peak VRAM | Speed (tokens/s) |\n|---|---|---|---|\n| Dense Attention | 16.2 | 27.5 GB | 1,180 |\n| FlashAttention-2 | 15.9 | 18.4 GB | 2,850 |\n| Proposed SparseBlock | 15.4 | 14.2 GB | 3,420 |',
    discussion_focus: ['interpretation', 'comparison_existing', 'strengths', 'practical_implications'],
    enable_literature_comparison: true,
    length: '750',
    custom_length: 750,
    citation_style: 'APA',
    writing_style: 'academic',
  });

  // 6. Limitations State
  const [limitationsConfig, setLimitationsConfig] = useState<Omit<LimitationsSectionConfig, 'paper_title'>>({
    research_objective: 'Examine computational boundaries, hardware-specific kernel constraints, and data distribution sensitivity.',
    research_methodology: 'Evaluated on academic scientific English texts using CUDA/Triton kernels on Ampere/Hopper architectures.',
    dataset_sample_info: 'arXiv and PubMed datasets restricted to English-language scientific manuscripts.',
    known_limitations: 'Sparse routing kernel performance degrades on unstructured input data where sequence length is under 512 tokens due to kernel dispatch overhead. Furthermore, custom Triton kernels currently require CUDA-compatible hardware.',
    constraints: ['computational_resources', 'dataset_limitations', 'generalizability', 'model_limitations'],
    future_improvements: 'Developing CPU and Apple Silicon kernel fallbacks, expanding evaluation to non-English scientific literature, and extending block sparsity to autoregressive audio generation.',
    length: '300',
    custom_length: 300,
    writing_style: 'academic',
  });

  const sectionTabs: Array<{
    id: DraftSectionType;
    label: string;
    icon: React.ReactNode;
    desc: string;
  }> = [
    {
      id: 'abstract',
      label: '1. Abstract',
      icon: <FileText className="w-4 h-4 text-emerald-600" />,
      desc: 'Concise summary of problem, methods, findings & conclusions',
    },
    {
      id: 'introduction',
      label: '2. Introduction',
      icon: <Compass className="w-4 h-4 text-indigo-600" />,
      desc: 'Problem background, gap, objective, significance & overview',
    },
    {
      id: 'related_work',
      label: '3. Related Work',
      icon: <Layers className="w-4 h-4 text-purple-600" />,
      desc: 'Synthesis and comparative analysis of selected papers',
    },
    {
      id: 'methodology',
      label: '4. Methodology',
      icon: <Microscope className="w-4 h-4 text-blue-600" />,
      desc: 'Detailed research approach, datasets, tools & setup',
    },
    {
      id: 'results_discussion',
      label: '5. Results & Discussion',
      icon: <BarChart3 className="w-4 h-4 text-amber-600" />,
      desc: 'Empirical findings, performance metrics & critical analysis',
    },
    {
      id: 'limitations',
      label: '6. Limitations',
      icon: <ShieldAlert className="w-4 h-4 text-rose-600" />,
      desc: 'Transparent boundaries, constraints & future improvements',
    },
  ];

  const handleGenerate = async () => {
    setIsLoading(true);
    setError(null);

    // Validation per section
    if (!paperTitle.trim()) {
      setError('Research Paper Title is required.');
      setIsLoading(false);
      return;
    }

    let payloadConfig: Record<string, any> = { paper_title: paperTitle.trim() };

    switch (sectionType) {
      case 'abstract':
        if (!abstractConfig.research_details.trim()) {
          setError('Research Details are required for Abstract generation.');
          setIsLoading(false);
          return;
        }
        payloadConfig = { ...payloadConfig, ...abstractConfig };
        break;

      case 'introduction':
        if (!introConfig.research_problem.trim()) {
          setError('Research Problem is required for Introduction.');
          setIsLoading(false);
          return;
        }
        if (!introConfig.research_objective.trim()) {
          setError('Research Objective is required for Introduction.');
          setIsLoading(false);
          return;
        }
        payloadConfig = { ...payloadConfig, ...introConfig };
        break;

      case 'related_work':
        if (!relatedWorkConfig.research_topic.trim()) {
          setError('Research Topic / Area is required for Related Work.');
          setIsLoading(false);
          return;
        }
        payloadConfig = { ...payloadConfig, ...relatedWorkConfig };
        break;

      case 'methodology':
        if (!methodConfig.research_objective.trim()) {
          setError('Research Objective is required for Methodology.');
          setIsLoading(false);
          return;
        }
        if (!methodConfig.methodology_details.trim()) {
          setError('Methodology Details are required.');
          setIsLoading(false);
          return;
        }
        payloadConfig = { ...payloadConfig, ...methodConfig };
        break;

      case 'results_discussion':
        if (!resultsConfig.results_findings.trim()) {
          setError('Results / Findings are required for Results & Discussion.');
          setIsLoading(false);
          return;
        }
        payloadConfig = { ...payloadConfig, ...resultsConfig };
        break;

      case 'limitations':
        if (!limitationsConfig.known_limitations.trim()) {
          setError('Known Limitations are required.');
          setIsLoading(false);
          return;
        }
        payloadConfig = { ...payloadConfig, ...limitationsConfig };
        break;
    }

    try {
      const res = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section_type: sectionType,
          config: payloadConfig,
          document_ids: selectedDocIds.length > 0 ? selectedDocIds : documents.map((d) => d.id),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate section draft.');
      }

      setDraft(data.data);
    } catch (err: any) {
      console.error('Draft generation error:', err);
      setError(err.message || 'Failed to generate section draft.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!draft?.draft_content) return;
    const ok = await safeCopyText(draft.draft_content);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!draft) return;
    const blob = new Blob([draft.draft_content], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${paperTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${draft.section_type}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const extractedAbstractKeywords = useMemo(() => {
    if (!draft || draft.section_type !== 'abstract') return [];
    const matches = draft.draft_content.match(/\*\*([^*]+)\*\*/g);
    if (!matches) return [];
    const cleaned = matches
      .map((m) => m.replace(/\*\*/g, '').trim())
      .filter((w) => w && !/^(keywords|abstract|background|methods|results|conclusion):?$/i.test(w) && w.length > 2);
    return Array.from(new Set(cleaned));
  }, [draft]);

  const toggleArrayItem = (list: string[], item: string): string[] => {
    return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Studio Header Card */}
      <div className="premium-panel p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm relative overflow-hidden">
        <div className="h-0.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 absolute top-0 left-0" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 text-indigo-600 border border-indigo-100/90 flex items-center justify-center shrink-0 shadow-2xs">
              <PenTool className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                ScholarFlow Paper Writer
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Section-specific academic research manuscript writing assistant. Generates publication-ready drafts strictly grounded in your provided research.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Non-Fabrication Policy Enforced</span>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="mt-5">
          <label className="text-xs font-bold text-slate-700 block mb-2.5">
            Select Research Paper Section to Draft:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {sectionTabs.map((tab) => {
              const isSelected = sectionType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  id={`sec-tab-${tab.id}`}
                  onClick={() => setSectionType(tab.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-indigo-600 bg-gradient-to-br from-indigo-50/80 via-white to-slate-50 shadow-xs ring-1 ring-indigo-500/20'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="p-1 rounded-md bg-slate-100/80">{tab.icon}</span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                    )}
                  </div>
                  <div>
                    <span className={`text-xs font-bold block ${isSelected ? 'text-indigo-900' : 'text-slate-900'}`}>
                      {tab.label}
                    </span>
                    <span className="text-[10px] text-slate-500 line-clamp-1 mt-0.5 font-medium">
                      {tab.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Common Field: Research Paper Title (Shared across all sections) */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <label className="text-xs font-bold text-slate-800 flex items-center justify-between mb-1.5">
            <span>Research Paper Title <span className="text-rose-500">*</span></span>
            <span className="text-[11px] font-normal text-slate-400">Preserved across all sections</span>
          </label>
          <input
            type="text"
            id="input-paper-title"
            value={paperTitle}
            onChange={(e) => setPaperTitle(e.target.value)}
            placeholder="e.g. Memory-Efficient Attention Mechanisms for Long-Context Scientific Synthesis"
            className="w-full px-3.5 py-2.5 text-xs bg-slate-50/80 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900 font-medium"
          />
        </div>

        {/* ========================================================================= */}
        {/* SECTION 1: ABSTRACT FORM */}
        {/* ========================================================================= */}
        {sectionType === 'abstract' && (
          <div className="mt-5 space-y-4 animate-in fade-in duration-150">
            <div className="p-3.5 bg-gradient-to-r from-indigo-50/90 via-slate-50 to-emerald-50/50 border border-indigo-100 rounded-xl text-xs text-slate-700 flex items-start space-x-3">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-slate-900 block mb-0.5">Single-Paragraph Academic Abstract with Highlighted Key Terms</strong>
                <span>
                  Generates strictly one continuous, unified academic paragraph according to your chosen word count length. Key scientific concepts, methodologies, datasets, and empirical findings are highlighted directly in bold text.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Research Area / Field:
                </label>
                <input
                  type="text"
                  value={abstractConfig.research_area}
                  onChange={(e) => setAbstractConfig({ ...abstractConfig, research_area: e.target.value })}
                  placeholder="e.g. Natural Language Processing, Machine Learning, Computer Vision"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                  <span>Specific Key Terms to Highlight:</span>
                  <span className="text-[10px] text-slate-400">Optional (comma-separated)</span>
                </label>
                <input
                  type="text"
                  value={abstractConfig.custom_keywords || ''}
                  onChange={(e) => setAbstractConfig({ ...abstractConfig, custom_keywords: e.target.value })}
                  placeholder="e.g. sparse attention, linear complexity, WikiText-103, 48% memory reduction"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                <span>Research Details (Problem, Objective, Method, Data, Findings, Conclusion) <span className="text-rose-500">*</span></span>
                <span className="text-[11px] font-normal text-slate-400">Grounded strictly in your inputs</span>
              </label>
              <textarea
                rows={4}
                value={abstractConfig.research_details}
                onChange={(e) => setAbstractConfig({ ...abstractConfig, research_details: e.target.value })}
                placeholder="Describe your research problem, objective, methodology, dataset, key findings, and contributions..."
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900 leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Target Length (Single Paragraph):
                </label>
                <select
                  value={abstractConfig.length}
                  onChange={(e) => setAbstractConfig({ ...abstractConfig, length: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900 font-medium"
                >
                  <option value="100">100 words (Short Summary)</option>
                  <option value="150">150 words (Standard Abstract)</option>
                  <option value="200">200 words (Conference Abstract)</option>
                  <option value="250">250 words (Journal Extended)</option>
                  <option value="custom">Custom word count...</option>
                </select>
                {abstractConfig.length === 'custom' && (
                  <input
                    type="number"
                    min={50}
                    max={500}
                    value={abstractConfig.custom_length || 150}
                    onChange={(e) => setAbstractConfig({ ...abstractConfig, custom_length: parseInt(e.target.value, 10) || 100 })}
                    className="mt-2 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                    placeholder="Target word count"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Highlighting Mode:
                </label>
                <button
                  type="button"
                  onClick={() => setAbstractConfig({ ...abstractConfig, highlight_keywords: !abstractConfig.highlight_keywords })}
                  className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    abstractConfig.highlight_keywords !== false
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>Highlight Key Terms</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    abstractConfig.highlight_keywords !== false ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {abstractConfig.highlight_keywords !== false ? 'ON (Bolded)' : 'OFF'}
                  </span>
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Writing Style:
                </label>
                <select
                  value={abstractConfig.writing_style}
                  onChange={(e) => setAbstractConfig({ ...abstractConfig, writing_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="academic">Academic (Rigorous & precise)</option>
                  <option value="technical">Technical (Engineering & metrics)</option>
                  <option value="concise">Concise (Direct & high-density)</option>
                  <option value="professional">Professional (Executive synthesis)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 2: INTRODUCTION FORM */}
        {/* ========================================================================= */}
        {sectionType === 'introduction' && (
          <div className="mt-5 space-y-4 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                  <span>Research Problem <span className="text-rose-500">*</span></span>
                </label>
                <textarea
                  rows={3}
                  value={introConfig.research_problem}
                  onChange={(e) => setIntroConfig({ ...introConfig, research_problem: e.target.value })}
                  placeholder="What fundamental problem does this paper address?"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                  <span>Research Objective <span className="text-rose-500">*</span></span>
                </label>
                <textarea
                  rows={3}
                  value={introConfig.research_objective}
                  onChange={(e) => setIntroConfig({ ...introConfig, research_objective: e.target.value })}
                  placeholder="What are the explicit goals, aims, and contributions of this study?"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Research Context / Background:
                </label>
                <input
                  type="text"
                  value={introConfig.research_context}
                  onChange={(e) => setIntroConfig({ ...introConfig, research_context: e.target.value })}
                  placeholder="Broad context of the scientific field..."
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Research Gap:
                </label>
                <input
                  type="text"
                  value={introConfig.research_gap}
                  onChange={(e) => setIntroConfig({ ...introConfig, research_gap: e.target.value })}
                  placeholder="What remains missing or unsolved in existing work?"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Research Significance:
                </label>
                <input
                  type="text"
                  value={introConfig.research_significance}
                  onChange={(e) => setIntroConfig({ ...introConfig, research_significance: e.target.value })}
                  placeholder="Why does this research matter to the field?"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <input
                  type="checkbox"
                  id="toggle-intro-lit"
                  checked={introConfig.enable_literature_support}
                  onChange={(e) => setIntroConfig({ ...introConfig, enable_literature_support: e.target.checked })}
                  className="w-4 h-4 text-indigo-600 rounded-md border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
                <label htmlFor="toggle-intro-lit" className="text-xs text-slate-700 font-medium cursor-pointer">
                  <strong>Enable Literature Support:</strong> Use reference papers for background context citations.
                </label>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">Does not replace Related Work</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Target Length:
                </label>
                <select
                  value={introConfig.length}
                  onChange={(e) => setIntroConfig({ ...introConfig, length: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="300">300 words (Brief)</option>
                  <option value="500">500 words (Standard)</option>
                  <option value="750">750 words (Comprehensive)</option>
                  <option value="1000">1000 words (Extended)</option>
                  <option value="custom">Custom word count</option>
                </select>
                {introConfig.length === 'custom' && (
                  <input
                    type="number"
                    min={100}
                    max={2000}
                    value={introConfig.custom_length || 500}
                    onChange={(e) => setIntroConfig({ ...introConfig, custom_length: parseInt(e.target.value, 10) || 300 })}
                    className="mt-2 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                    placeholder="Target words"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Writing Style:
                </label>
                <select
                  value={introConfig.writing_style}
                  onChange={(e) => setIntroConfig({ ...introConfig, writing_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="academic">Academic (Formal peer-reviewed)</option>
                  <option value="technical">Technical (Mechanistic & precise)</option>
                  <option value="professional">Professional (Executive & clear)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 3: RELATED WORK FORM */}
        {/* ========================================================================= */}
        {sectionType === 'related_work' && (
          <div className="mt-5 space-y-4 animate-in fade-in duration-150">
            <div className="p-3 bg-purple-50/80 border border-purple-200/80 rounded-xl text-[11px] text-purple-900 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-purple-700 shrink-0" />
                <span>
                  <strong>Related Work Engine:</strong> Synthesizes common themes, compares methodologies, and highlights gaps across reference papers in your corpus.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                  <span>Research Topic / Area <span className="text-rose-500">*</span></span>
                </label>
                <input
                  type="text"
                  value={relatedWorkConfig.research_topic}
                  onChange={(e) => setRelatedWorkConfig({ ...relatedWorkConfig, research_topic: e.target.value })}
                  placeholder="e.g. Transformer Attention Scaling & Generative Synthesis"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Research Focus & Your Proposed Angle:
                </label>
                <input
                  type="text"
                  value={relatedWorkConfig.research_focus}
                  onChange={(e) => setRelatedWorkConfig({ ...relatedWorkConfig, research_focus: e.target.value })}
                  placeholder="e.g. How your work connects to and improves upon prior literature"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>
            </div>

            {/* Comparison Focus Checkboxes */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Comparison Focus (Choose what to compare across literature):
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'methods', label: 'Methods' },
                  { id: 'models_algorithms', label: 'Models / Algorithms' },
                  { id: 'datasets', label: 'Datasets' },
                  { id: 'results', label: 'Results' },
                  { id: 'advantages_limitations', label: 'Advantages & Limitations' },
                  { id: 'research_gaps', label: 'Research Gaps' },
                ].map((item) => {
                  const isChecked = relatedWorkConfig.comparison_focus.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setRelatedWorkConfig({
                          ...relatedWorkConfig,
                          comparison_focus: toggleArrayItem(relatedWorkConfig.comparison_focus, item.id),
                        })
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer text-left ${
                        isChecked
                          ? 'border-purple-600 bg-purple-50/80 text-purple-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-purple-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Organization Style:
                </label>
                <select
                  value={relatedWorkConfig.organization_style}
                  onChange={(e) => setRelatedWorkConfig({ ...relatedWorkConfig, organization_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="thematic">Thematic (By core themes)</option>
                  <option value="chronological">Chronological (Timeline)</option>
                  <option value="method_based">Method-based (By approach)</option>
                  <option value="comparative">Comparative (Direct contrast)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Citation Style:
                </label>
                <select
                  value={relatedWorkConfig.citation_style}
                  onChange={(e) => setRelatedWorkConfig({ ...relatedWorkConfig, citation_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="IEEE">IEEE [1], [2]</option>
                  <option value="APA">APA (Author, 2024)</option>
                  <option value="MLA">MLA (Author 2024)</option>
                  <option value="Chicago">Chicago (Author 2024)</option>
                  <option value="Vancouver">Vancouver (1)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Target Length:
                </label>
                <select
                  value={relatedWorkConfig.length}
                  onChange={(e) => setRelatedWorkConfig({ ...relatedWorkConfig, length: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="500">500 words</option>
                  <option value="750">750 words (Standard)</option>
                  <option value="1000">1000 words (Comprehensive)</option>
                  <option value="1500">1500 words (Survey grade)</option>
                  <option value="custom">Custom word count</option>
                </select>
                {relatedWorkConfig.length === 'custom' && (
                  <input
                    type="number"
                    min={200}
                    max={2500}
                    value={relatedWorkConfig.custom_length || 750}
                    onChange={(e) => setRelatedWorkConfig({ ...relatedWorkConfig, custom_length: parseInt(e.target.value, 10) || 500 })}
                    className="mt-2 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                    placeholder="Target words"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Writing Style:
                </label>
                <select
                  value={relatedWorkConfig.writing_style}
                  onChange={(e) => setRelatedWorkConfig({ ...relatedWorkConfig, writing_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="academic">Academic (Formal)</option>
                  <option value="technical">Technical (Mechanistic)</option>
                  <option value="critical">Critical (Rigorous comparison)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 4: METHODOLOGY FORM */}
        {/* ========================================================================= */}
        {sectionType === 'methodology' && (
          <div className="mt-5 space-y-4 animate-in fade-in duration-150">
            <div className="p-3 bg-blue-50/90 border border-blue-200/80 rounded-xl text-[11px] text-blue-900 flex items-center space-x-2">
              <Microscope className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                <strong>Methodology Policy:</strong> Must describe your actual research methodology. Do NOT invent algorithms, dataset names/sizes, tools, or experiments. Selected papers are not used as your methodology.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                  <span>Research Objective <span className="text-rose-500">*</span></span>
                </label>
                <input
                  type="text"
                  value={methodConfig.research_objective}
                  onChange={(e) => setMethodConfig({ ...methodConfig, research_objective: e.target.value })}
                  placeholder="Primary objective to be achieved by the proposed methodology"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Research Approach:
                </label>
                <select
                  value={methodConfig.research_approach}
                  onChange={(e) => setMethodConfig({ ...methodConfig, research_approach: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="experimental">Experimental</option>
                  <option value="computational">Computational / Algorithmic</option>
                  <option value="quantitative">Quantitative</option>
                  <option value="qualitative">Qualitative</option>
                  <option value="mixed_methods">Mixed Methods</option>
                  <option value="survey">Survey / Empirical Study</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                <span>Methodology Details (Mathematical Formulations, Architecture, Execution Pipeline) <span className="text-rose-500">*</span></span>
                <span className="text-[11px] font-normal text-slate-400">LaTeX math ($...$ or $$...$$) supported</span>
              </label>
              <textarea
                rows={4}
                value={methodConfig.methodology_details}
                onChange={(e) => setMethodConfig({ ...methodConfig, methodology_details: e.target.value })}
                placeholder="Explain the architectural stages, mathematical equations, loss functions, or experimental workflow..."
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900 leading-relaxed"
              />
            </div>

            {/* Granular Methodology Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Dataset / Data Source:
                </label>
                <input
                  type="text"
                  value={methodConfig.dataset_source}
                  onChange={(e) => setMethodConfig({ ...methodConfig, dataset_source: e.target.value })}
                  placeholder="e.g. arXiv AI Corpus, ImageNet-1k, Kaggle Survey"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Data Collection Method:
                </label>
                <input
                  type="text"
                  value={methodConfig.data_collection_method}
                  onChange={(e) => setMethodConfig({ ...methodConfig, data_collection_method: e.target.value })}
                  placeholder="e.g. API crawling, laboratory measurements"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Data Preprocessing:
                </label>
                <input
                  type="text"
                  value={methodConfig.data_preprocessing}
                  onChange={(e) => setMethodConfig({ ...methodConfig, data_preprocessing: e.target.value })}
                  placeholder="e.g. Normalization, BPE tokenization, cleaning"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Tools / Technologies:
                </label>
                <input
                  type="text"
                  value={methodConfig.tools_technologies}
                  onChange={(e) => setMethodConfig({ ...methodConfig, tools_technologies: e.target.value })}
                  placeholder="e.g. PyTorch, Triton, Scikit-learn, CUDA"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Models / Algorithms:
                </label>
                <input
                  type="text"
                  value={methodConfig.models_algorithms}
                  onChange={(e) => setMethodConfig({ ...methodConfig, models_algorithms: e.target.value })}
                  placeholder="e.g. SparseBlock topological routing"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Evaluation Metrics:
                </label>
                <input
                  type="text"
                  value={methodConfig.evaluation_metrics}
                  onChange={(e) => setMethodConfig({ ...methodConfig, evaluation_metrics: e.target.value })}
                  placeholder="e.g. Perplexity, F1-score, Latency, Accuracy"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Target Length:
                </label>
                <select
                  value={methodConfig.length}
                  onChange={(e) => setMethodConfig({ ...methodConfig, length: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="500">500 words</option>
                  <option value="750">750 words (Standard)</option>
                  <option value="1000">1000 words (Comprehensive)</option>
                  <option value="1500">1500 words (Extended)</option>
                  <option value="custom">Custom word count</option>
                </select>
                {methodConfig.length === 'custom' && (
                  <input
                    type="number"
                    min={200}
                    max={2500}
                    value={methodConfig.custom_length || 750}
                    onChange={(e) => setMethodConfig({ ...methodConfig, custom_length: parseInt(e.target.value, 10) || 500 })}
                    className="mt-2 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                    placeholder="Target words"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Writing Style:
                </label>
                <select
                  value={methodConfig.writing_style}
                  onChange={(e) => setMethodConfig({ ...methodConfig, writing_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="academic">Academic (Rigorous & reproducible)</option>
                  <option value="technical">Technical (Step-by-step implementation)</option>
                  <option value="professional">Professional (Executive overview)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 5: RESULTS & DISCUSSION FORM */}
        {/* ========================================================================= */}
        {sectionType === 'results_discussion' && (
          <div className="mt-5 space-y-4 animate-in fade-in duration-150">
            <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-xl text-[11px] text-amber-900 flex items-center space-x-2">
              <BarChart3 className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Results Policy:</strong> Base strictly on your actual findings. NEVER fabricate accuracy, precision, recall, F1, RMSE, p-values, or experimental improvements.
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                <span>Results / Findings (User's Actual Empirical Data) <span className="text-rose-500">*</span></span>
                <span className="text-[11px] font-normal text-slate-400">Strictly non-fabricated</span>
              </label>
              <textarea
                rows={4}
                value={resultsConfig.results_findings}
                onChange={(e) => setResultsConfig({ ...resultsConfig, results_findings: e.target.value })}
                placeholder="State your actual test results, scores, throughput, and observed outcomes..."
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900 leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Performance Metrics:
                </label>
                <input
                  type="text"
                  value={resultsConfig.performance_metrics}
                  onChange={(e) => setResultsConfig({ ...resultsConfig, performance_metrics: e.target.value })}
                  placeholder="e.g. Perplexity 15.4, 48% VRAM reduction"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Comparison Results:
                </label>
                <input
                  type="text"
                  value={resultsConfig.comparison_results}
                  onChange={(e) => setResultsConfig({ ...resultsConfig, comparison_results: e.target.value })}
                  placeholder="e.g. Outperformed dense baseline by 12%"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Key Observations:
                </label>
                <input
                  type="text"
                  value={resultsConfig.key_observations}
                  onChange={(e) => setResultsConfig({ ...resultsConfig, key_observations: e.target.value })}
                  placeholder="e.g. Faster convergence within 2k steps"
                  className="w-full px-3 py-1.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Tables / Figures Data (Optional Markdown table or data rows):
              </label>
              <textarea
                rows={3}
                value={resultsConfig.tables_figures_data}
                onChange={(e) => setResultsConfig({ ...resultsConfig, tables_figures_data: e.target.value })}
                placeholder="| Method | Accuracy | Memory | Speed |"
                className="w-full px-3.5 py-2 font-mono text-[11px] bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
              />
            </div>

            {/* Discussion Focus Checkboxes */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Discussion Focus:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { id: 'interpretation', label: 'Interpretation of Results' },
                  { id: 'comparison_existing', label: 'Comparison with Existing Work' },
                  { id: 'strengths', label: 'Core Strengths' },
                  { id: 'unexpected_findings', label: 'Unexpected Findings' },
                  { id: 'practical_implications', label: 'Practical Implications' },
                ].map((item) => {
                  const isChecked = resultsConfig.discussion_focus.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setResultsConfig({
                          ...resultsConfig,
                          discussion_focus: toggleArrayItem(resultsConfig.discussion_focus, item.id),
                        })
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer text-left ${
                        isChecked
                          ? 'border-amber-600 bg-amber-50/80 text-amber-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <input
                  type="checkbox"
                  id="toggle-results-lit"
                  checked={resultsConfig.enable_literature_comparison}
                  onChange={(e) => setResultsConfig({ ...resultsConfig, enable_literature_comparison: e.target.checked })}
                  className="w-4 h-4 text-amber-600 rounded-md border-slate-300 focus:ring-amber-500 cursor-pointer"
                />
                <label htmlFor="toggle-results-lit" className="text-xs text-slate-700 font-medium cursor-pointer">
                  <strong>Enable Literature Comparison:</strong> Contrast your findings against benchmarks reported in selected papers.
                </label>
              </div>
              <span className="text-[10px] text-slate-400 font-medium">Clearly distinguished</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Target Length:
                </label>
                <select
                  value={resultsConfig.length}
                  onChange={(e) => setResultsConfig({ ...resultsConfig, length: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="500">500 words</option>
                  <option value="750">750 words (Standard)</option>
                  <option value="1000">1000 words (Comprehensive)</option>
                  <option value="1500">1500 words (Extended)</option>
                  <option value="custom">Custom word count</option>
                </select>
                {resultsConfig.length === 'custom' && (
                  <input
                    type="number"
                    min={200}
                    max={2500}
                    value={resultsConfig.custom_length || 750}
                    onChange={(e) => setResultsConfig({ ...resultsConfig, custom_length: parseInt(e.target.value, 10) || 500 })}
                    className="mt-2 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                    placeholder="Target words"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Citation Style:
                </label>
                <select
                  value={resultsConfig.citation_style}
                  onChange={(e) => setResultsConfig({ ...resultsConfig, citation_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="IEEE">IEEE [1]</option>
                  <option value="APA">APA (Author, 2024)</option>
                  <option value="MLA">MLA (Author 2024)</option>
                  <option value="Chicago">Chicago</option>
                  <option value="Vancouver">Vancouver</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Writing Style:
                </label>
                <select
                  value={resultsConfig.writing_style}
                  onChange={(e) => setResultsConfig({ ...resultsConfig, writing_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="academic">Academic (Analytical)</option>
                  <option value="technical">Technical (Empirical focus)</option>
                  <option value="professional">Professional (Clear & direct)</option>
                  <option value="critical">Critical (Rigorous critique)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* SECTION 6: LIMITATIONS FORM */}
        {/* ========================================================================= */}
        {sectionType === 'limitations' && (
          <div className="mt-5 space-y-4 animate-in fade-in duration-150">
            <div className="p-3 bg-rose-50/80 border border-rose-200/80 rounded-xl text-[11px] text-rose-900 flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0" />
              <span>
                <strong>Limitations Policy:</strong> Discuss actual research boundaries and constraints. Do NOT invent flaws or limitations that have no basis in the provided research.
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
                <span>Known Limitations (Specific boundary conditions of your study) <span className="text-rose-500">*</span></span>
              </label>
              <textarea
                rows={4}
                value={limitationsConfig.known_limitations}
                onChange={(e) => setLimitationsConfig({ ...limitationsConfig, known_limitations: e.target.value })}
                placeholder="Describe known limitations regarding sample size, hardware constraints, generalizability, or runtime conditions..."
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900 leading-relaxed"
              />
            </div>

            {/* Constraints Multi-Select */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Applicable Constraints:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'dataset_limitations', label: 'Dataset Limitations' },
                  { id: 'sample_size', label: 'Sample Size' },
                  { id: 'computational_resources', label: 'Computational Resources' },
                  { id: 'time_constraints', label: 'Time Constraints' },
                  { id: 'generalizability', label: 'Generalizability' },
                  { id: 'method_limitations', label: 'Method Limitations' },
                  { id: 'data_quality', label: 'Data Quality' },
                  { id: 'model_limitations', label: 'Model Limitations' },
                ].map((item) => {
                  const isChecked = limitationsConfig.constraints.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setLimitationsConfig({
                          ...limitationsConfig,
                          constraints: toggleArrayItem(limitationsConfig.constraints, item.id),
                        })
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer text-left ${
                        isChecked
                          ? 'border-rose-600 bg-rose-50/80 text-rose-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="truncate text-[11px]">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Dataset / Sample Context (Optional):
                </label>
                <input
                  type="text"
                  value={limitationsConfig.dataset_sample_info}
                  onChange={(e) => setLimitationsConfig({ ...limitationsConfig, dataset_sample_info: e.target.value })}
                  placeholder="e.g. Limited to English scientific publications"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Future Improvement Areas:
                </label>
                <input
                  type="text"
                  value={limitationsConfig.future_improvements}
                  onChange={(e) => setLimitationsConfig({ ...limitationsConfig, future_improvements: e.target.value })}
                  placeholder="e.g. Cross-lingual evaluation, Apple Silicon kernels"
                  className="w-full px-3.5 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Target Length:
                </label>
                <select
                  value={limitationsConfig.length}
                  onChange={(e) => setLimitationsConfig({ ...limitationsConfig, length: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="200">200 words (Concise)</option>
                  <option value="300">300 words (Standard)</option>
                  <option value="500">500 words (Detailed)</option>
                  <option value="custom">Custom word count</option>
                </select>
                {limitationsConfig.length === 'custom' && (
                  <input
                    type="number"
                    min={100}
                    max={1000}
                    value={limitationsConfig.custom_length || 300}
                    onChange={(e) => setLimitationsConfig({ ...limitationsConfig, custom_length: parseInt(e.target.value, 10) || 200 })}
                    className="mt-2 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900"
                    placeholder="Target words"
                  />
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Writing Style:
                </label>
                <select
                  value={limitationsConfig.writing_style}
                  onChange={(e) => setLimitationsConfig({ ...limitationsConfig, writing_style: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-50/70 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-600 text-slate-900"
                >
                  <option value="academic">Academic (Transparent & objective)</option>
                  <option value="professional">Professional (Balanced & practical)</option>
                  <option value="concise">Concise (Direct summary)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Generate Action Row */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Active Section:</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-mono text-slate-900 capitalize font-bold">
              {sectionType.replace('_', ' ')}
            </span>
            {sectionType === 'related_work' ? (
              <span className="text-purple-700 font-semibold">• Main Literature Source</span>
            ) : (sectionType === 'introduction' && introConfig.enable_literature_support) ||
              (sectionType === 'results_discussion' && resultsConfig.enable_literature_comparison) ? (
              <span className="text-indigo-700 font-semibold">• Literature Context Enabled</span>
            ) : (
              <span className="text-slate-400">• User Research Exclusively</span>
            )}
          </div>

          <button
            id="btn-generate-draft"
            onClick={handleGenerate}
            disabled={isLoading}
            className="px-6 py-2.5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 hover:from-slate-800 hover:to-indigo-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all shadow-md shadow-indigo-950/20 cursor-pointer"
          >
            {isLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Drafting {sectionTabs.find((s) => s.id === sectionType)?.label}...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Generate {sectionTabs.find((s) => s.id === sectionType)?.label}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium flex items-center space-x-2 shadow-2xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Generated Section Output Card */}
      {draft && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden animate-in fade-in duration-200">
          <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2 mb-1.5">
                <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white shadow-2xs">
                  ScholarFlow Generated Section
                </span>
                <span className="text-xs text-slate-600 font-mono font-bold">
                  {draft.word_count} words
                </span>
                {draft.target_word_count && (
                  <span className="text-[11px] text-slate-400 font-mono">
                    (Target: ~{draft.target_word_count}w)
                  </span>
                )}
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-semibold">
                  {draft.mode === 'ai_model' ? 'AI Synthesis' : 'Zero-Fabrication Scaffolding'}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">{draft.title}</h3>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                title="Regenerate with current parameters"
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Regenerate</span>
              </button>
              <button
                onClick={handleCopy}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors shadow-2xs cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-slate-900 to-indigo-950 text-white hover:from-slate-800 hover:to-indigo-900 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .MD</span>
              </button>
            </div>
          </div>

          {/* Abstract Key Terms Highlight Pill Bar */}
          {draft.section_type === 'abstract' && extractedAbstractKeywords.length > 0 && (
            <div className="border-b border-slate-100 bg-indigo-50/40 px-6 py-2.5 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-bold text-slate-700 flex items-center space-x-1.5 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Highlighted Key Terms:</span>
              </span>
              {extractedAbstractKeywords.map((kw, i) => (
                <span
                  key={i}
                  className="px-2.5 py-0.5 rounded-md bg-white text-indigo-950 border border-indigo-200/80 text-[11px] font-semibold shadow-2xs"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}

          <div className="p-6 text-sm">
            <MathMarkdown
              content={draft.draft_content}
              className={draft.section_type === 'abstract' ? 'abstract-markdown-body markdown-body' : 'markdown-body'}
            />
          </div>

          {draft.citations_included && draft.citations_included.length > 0 && (
            <div className="border-t border-slate-200/90 px-5 py-3.5 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 text-xs text-slate-600">
              <span className="font-bold text-slate-700 shrink-0">In-Text References / Citations:</span>
              <div className="flex flex-wrap gap-1.5">
                {draft.citations_included.map((cite, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-800 text-[11px] font-mono font-medium shadow-2xs"
                  >
                    {cite}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
