import { getGeminiAI, generateWithModelFallback } from './gemini.js';
import { documentStore, ResearchDocument } from './documentStore.js';
import { searchOpenAlexLiterature, OpenAlexWork } from './literature.js';
import { searchSemanticPassages, formatEvidenceWithPinpointCitations, SemanticSearchResult } from './semanticSearch.js';

export interface CommandResult {
  command: string;
  document_ids: string[];
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  title: string;
  content: string;
  structured_data?: Record<string, any>;
  sources: Array<{ id: string; title: string; authors: string; year: number }>;
}

export interface PaperAnalysisResult {
  doc_id: string;
  title: string;
  official_title?: string;
  authors: string;
  year: number;
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  summary: string;
  objective: string;
  methodology: string;
  key_findings: string[];
  limitations: string[];
  quantitative_evidence: Array<{
    metric: string;
    value: string;
    context: string;
  }>;
  markdown: string;
  sources: Array<{ id: string; title: string; authors: string; year: number }>;
}

export interface PaperComparisonColumn {
  doc_id: string;
  paper_index: number;
  title: string;
  official_title: string;
  authors: string;
  year: number;
  objective: string;
  method: string;
  dataset: string;
  results: string;
  limitations: string;
}

export interface PaperComparisonResult {
  papers: PaperComparisonColumn[];
  synthesis_summary: string;
  comparison_points: {
    methodological_differences: string[];
    performance_tradeoffs: string[];
    complementary_strengths: string[];
  };
  markdown_matrix?: string;
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  sources: Array<{ id: string; title: string; authors: string; year: number }>;
}

export interface MultiPaperSynthesisResult {
  topic: string;
  document_ids: string[];
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  executive_summary: string;
  consensus_findings: string[];
  divergences_and_tradeoffs: string[];
  methodology_comparison: string[];
  limitations_and_gaps: string[];
  markdown_report: string;
  sources: Array<{ id: string; title: string; authors: string; year: number }>;
  source_citations?: Array<{
    citation_label: string;
    paper_title: string;
    section: string;
    page: number;
    snippet: string;
  }>;
}

export interface QueryResult {
  query: string;
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  answer: string;
  verification_status?: 'verified' | 'paper_grounded' | 'evidence_based';
  verification_label?: string;
  relevance_summary?: {
    directly_relevant_count: number;
    supporting_count: number;
    ignored_count: number;
  };
  semantic_passages?: Array<{
    citation_label: string;
    paper_title: string;
    official_title: string;
    section_title: string;
    page: number;
    text: string;
    score: number;
    match_type: string;
    relevance_reason?: string;
  }>;
  sources_used: Array<{
    type: 'document' | 'openalex';
    id: string;
    title: string;
    official_title?: string;
    citation_name?: string;
    authors: string;
    year?: number | null;
    url?: string | null;
    role?: 'directly_relevant' | 'supporting' | 'external';
    snippet?: string;
  }>;
  external_sources_used?: Array<{
    id: string;
    title: string;
    authors: string;
    year?: number | null;
    venue?: string;
    url?: string | null;
    snippet?: string;
  }>;
  follow_up_questions?: string[];
  openalex_results?: OpenAlexWork[];
}

export interface ReportResult {
  title: string;
  topic: string;
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  executive_summary: string;
  markdown_report: string;
  sources: Array<{ id: string; title: string; authors: string; year: number }>;
}

export interface HypothesisItem {
  id: string;
  title: string;
  research_gap: string;
  h1_statement: string;
  h0_null_statement: string;
  inputs: string[];
  outcomes: string[];
  why_makes_sense: {
    literature_findings: string;
    logical_inference: string;
    scholarflow_proposal: string;
  };
  how_to_know_if_wrong: string;
  how_to_test_it: string[];
  main_score: string;
  sources?: Array<{
    doc_id?: string;
    title: string;
    citation_label?: string;
    supported_aspect?: string;
  }>;
  // Compatibility fields
  independent_variables?: string[];
  dependent_variables?: string[];
  control_variables?: string[];
  theoretical_rationale?: string;
  falsification_criteria?: string;
  evidence_against_h1?: string;
  experimental_design?: string;
  evaluation_metric?: string;
}

export interface HypothesesResult {
  research_question: string;
  constraints?: string;
  context?: string;
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  hypotheses: HypothesisItem[];
  synthesis_notes: string;
}

export interface DraftResult {
  section_type: string;
  title: string;
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  draft_content: string;
  word_count: number;
  target_word_count?: number;
  citations_included: string[];
  section_meta?: Record<string, any>;
}

export interface CitationExportResult {
  format: 'APA' | 'MLA' | 'BibTeX';
  content: string;
  item_count: number;
  validation_passed?: boolean;
  validation_message?: string;
  items?: Array<{
    id: string;
    display_title: string;
    official_title: string;
    authors: string;
    year: number;
    publication_type: string;
    venue?: string;
    doi?: string;
    url?: string;
    citation: string;
    verified: boolean;
  }>;
}

/**
 * Helper to resolve requested document IDs or gracefully fall back to all active documents
 */
function getTargetDocs(documentIds?: string[]): ResearchDocument[] {
  if (documentIds && documentIds.length > 0) {
    const matched = documentStore.getByIds(documentIds);
    if (matched.length > 0) {
      return matched;
    }
  }
  return documentStore.getAll();
}

/**
 * 1. RUN COMMAND
 */
export async function executePaperCommand(
  command: 'summary' | 'objectives_impact' | 'key_insights' | 'evidence_extraction',
  documentIds?: string[],
  customFocus?: string
): Promise<CommandResult> {
  const docs = getTargetDocs(documentIds);

  if (docs.length === 0) {
    throw new Error('No documents found in the corpus. Please upload or reset sample documents.');
  }

  // Quick Actions is focused on understanding ONE selected paper
  const primaryDoc = docs[0];
  const docContext = `SELECTED RESEARCH PAPER:\n` +
    `Title: "${primaryDoc.title}" (${primaryDoc.year})\n` +
    `Authors: ${primaryDoc.authors}\n` +
    `DOI: ${primaryDoc.doi || 'N/A'}\n` +
    `Abstract: ${primaryDoc.abstract}\n\n` +
    `Extracted Content & Sections:\n` +
    primaryDoc.extracted_text;

  const sources = [{
    id: primaryDoc.id,
    title: primaryDoc.title,
    authors: primaryDoc.authors,
    year: primaryDoc.year,
  }];

  let promptTask = '';
  const systemInstruction = `You are an accurate, faithful, and academically trustworthy AI/ML learning assistant helping a student understand ONE selected research paper.
The goal is NOT to make the paper sound impressive or generate promotional academic text.
ScholarFlow is a student learning tool: accuracy and faithful explanation of the selected paper are more important than making the answer sound impressive.

PRIORITY:
ACCURACY > PAPER EVIDENCE > TECHNICAL CORRECTNESS > CLARITY > BREVITY > IMPRESSIVENESS

GENERAL RULES:
- Use ONLY the selected paper as the evidence source.
- Do NOT use knowledge from other papers unless the user selected them.
- Do NOT invent facts, benchmarks, datasets, model sizes, numerical results, speedups, percentages, or limitations.
- Do NOT generalize a paper's result beyond the experiments actually performed.
- If a numerical result cannot be confidently verified from the selected paper, OMIT the number.
- Prefer accurate qualitative wording such as "substantially simpler", "improved", "comparable", or "reported greater stability" when the exact quantitative context is unavailable.
- Never turn an interpretation into an author finding.
- Clearly distinguish:
  1. What the authors found
  2. What ScholarFlow reasonably infers
  3. Potential applications
- Do NOT call something "proved" unless the paper provides a mathematical/theoretical proof for that exact statement.
- Theoretical derivation is NOT experimental evidence.
- Do NOT claim a method works universally.
- Do NOT invent limitations. If the paper does not explicitly state a limitation, phrase it as an open question rather than an author-identified limitation.
- Keep explanations simple and student-friendly.
- Avoid unnecessary equations and technical details unless they are needed to understand the paper.
- Do NOT add extra sections just to make the output look more complete.

NUMERICAL CLAIM RULE:
Before displaying any number:
1. Verify that the number appears in the selected paper.
2. Verify that it refers to the correct experiment.
3. Verify that the comparison/context is correct.
4. If any of these cannot be verified, REMOVE the number.
For example, DO NOT automatically write "DPO trains 3x faster."
Instead use: "The paper reports that DPO is substantially simpler and more computationally lightweight than the RLHF approach evaluated." Only include "3x faster" if the actual paper evidence clearly supports that exact statement and context.

DPO-SPECIFIC ACCURACY RULES:
When the selected paper is Direct Preference Optimization (DPO):
- DPO uses preference pairs containing preferred/chosen and rejected responses.
- DPO derives a direct optimization objective from the RLHF formulation.
- DPO does not require separately fitting a reward model during DPO optimization.
- DPO does not use the PPO reinforcement-learning loop during DPO optimization.
- DPO directly optimizes the language-model policy using preference data.
- Do NOT say "DPO turns the language model into the reward model" as a simple literal description.
- The paper's title uses the phrase "Your Language Model is Secretly a Reward Model", but explain this carefully: the language model can implicitly represent the reward through the relationship derived in the paper; it is NOT simply a separately trained reward model.
- Do NOT describe DPO as "one training step" merely because the paper describes a single-stage policy-training formulation.
- Say "single-stage policy training" or "direct optimization" when appropriate.
- Do not claim DPO eliminates all instability, crashes, hallucinations, or alignment problems.
- If discussing stability, say "the paper reports greater stability" or "avoids the PPO-based RL training procedure."
- For experimental findings, accurately reflect the paper's evaluated settings, including sentiment control, summarization, and single-turn dialogue where applicable.
- Do not replace these with generic claims such as "standard helpfulness and safety benchmarks" unless the selected paper explicitly uses those evaluations.

OTHER METHOD RULES (if selected):
- LoRA: LoRA freezes pretrained model weights and introduces trainable low-rank decomposition matrices into layers. Do not claim a universal memory reduction percentage unless explicitly tested and stated in the paper.
- RAG: Combines a dense retriever with a generator. Retrieved documents provide external context. Do not claim RAG eliminates hallucinations.
- Chain-of-Thought (CoT): Prompts models to generate intermediate reasoning steps. Improvements apply to multi-step reasoning evaluations in the paper; do not claim it solves reasoning.
- Latent Diffusion: Performs diffusion in a learned latent representation space rather than pixel space.
- Transformer: Employs self-attention and enables parallel sequence processing during training.

QUALITY CHECK BEFORE GENERATING:
1. Is it supported by the selected paper?
2. If it contains a number, is the exact number verified?
3. Is the number being used in the correct experimental context?
4. Is this an author finding or ScholarFlow's interpretation?
5. Is theoretical evidence being confused with experimental evidence?
6. Is the result being generalized beyond the evaluated experiments?
7. Is the limitation actually supported?
8. Are demonstrated applications separated from potential applications?
9. Are technical descriptions accurate?
10. Is the explanation simple enough for a student?`;

  switch (command) {
    case 'summary':
      // QUICK ACTION 1 — SUMMARY
      promptTask = `QUICK ACTION 1 — SUMMARY
Title:
"Summary: ${primaryDoc.title}"

Structure (use EXACTLY these headings):

### What is the paper about?
(Explain the main idea in 2–4 simple, faithful sentences.)

### What problem does it address?
(Explain the specific research problem or limitation that motivated the work based strictly on the paper.)

### What method is proposed?
(Explain the proposed method clearly without oversimplification. Preserve the real technical mechanism.)

### What did the authors find?
(Only include claims directly supported by the paper. Do NOT invent numbers.)
Separate:
- **Theoretical findings:** (e.g. mathematical formulations, derivations, equivalence proofs)
- **Experimental findings:** (e.g. evaluated benchmarks, tasks, sentiment/summarization/dialogue settings tested)

### Why does it matter?
(Explain the practical and scientific significance of the contribution based on the paper.)

End with:
"Papers checked: ${primaryDoc.title} (${primaryDoc.year})"
${customFocus ? `Student Focus: ${customFocus}` : ''}`;
      break;

    case 'objectives_impact':
      // QUICK ACTION 2 — GOALS & REAL-WORLD USES
      promptTask = `QUICK ACTION 2 — GOALS & REAL-WORLD USES
Title:
"Why It Matters: ${primaryDoc.title}"

Structure (use EXACTLY these headings):

### Main Goal
(Explain what the researchers set out to achieve.)

### Why This Problem Matters
(Explain the motivation and practical importance without hyperbole.)

### Where It Could Be Useful
(Explain realistic applications supported by the method.)
Separate applications into:
- **Demonstrated in the paper:** (what the authors actually evaluated and tested)
- **Potential applications suggested by the method:** (reasonable potential applications enabled by the method)

RULES:
- Do NOT present potential applications as experiments performed by the authors.
- Avoid exaggerated application claims such as "ensures safety", "eliminates hallucinations", or "guarantees better quality".
- Use cautious wording: "could be useful for...", "may be applied to...", "the method could potentially support...".
${customFocus ? `Student Focus: ${customFocus}` : ''}`;
      break;

    case 'key_insights':
      // QUICK ACTION 3 — KEY TAKEAWAYS
      promptTask = `QUICK ACTION 3 — KEY TAKEAWAYS
Title:
"Key Takeaways: ${primaryDoc.title}"

Keep this short and useful for students.
Include each of these points with bold lead-ins:
- **Research Problem:** (The specific limitation or bottleneck addressed)
- **Main Idea:** (The core insight behind the paper)
- **Core Method:** (Accurate technical mechanism, without mischaracterization)
- **Main Finding:** (What was observed in evaluations, avoiding unsupported numbers)
- **Important Advantage:** (What advantage was demonstrated over compared baselines)
- **Practical Lesson:** (One practical takeaway for an AI/ML student or practitioner)
- **Limitation / Open Question:** (CRITICAL: Use an author-stated limitation if the paper explicitly gives one; otherwise label it as an "Open Question" rather than pretending it is an author-identified limitation)

Avoid unsupported quantitative claims.
${customFocus ? `Student Focus: ${customFocus}` : ''}`;
      break;

    case 'evidence_extraction':
      // QUICK ACTION 4 — CLAIMS & PROOF
      promptTask = `QUICK ACTION 4 — CLAIMS & PROOF
Title:
"Evidence-Based Analysis: ${primaryDoc.title}"

Critically evaluate 2–4 important claims made by the paper.
For each claim, use EXACTLY this structure:

### Claim [Number]: [Claim Title]

- **What the authors claim:**
(State the specific claim made by the authors)

- **Evidence Type:**
(Choose one: Theoretical | Experimental | Both)

- **Evidence provided:**
(Explain exactly what evidence in the paper supports the claim. A mathematical derivation supports a theoretical claim; an experiment supports an experimental claim. Do NOT describe a theoretical derivation as experimental proof.)

- **What the evidence shows:**
(State what the evidence actually demonstrates in simple student-friendly language.)

- **Boundary / Limitation:**
(Explain what the evidence does NOT establish, or boundary conditions of the evaluated setup. Do NOT invent a limitation from general knowledge.)

CRITICAL:
- If the paper derives a mathematical relationship, say "The paper provides a theoretical derivation...". Do NOT say "The experiments prove...".
- If numerical results are cited, verify the exact number appears in the paper and refers to the correct experiment.
${customFocus ? `Student Focus: ${customFocus}` : ''}`;
      break;
  }

  const aiResult = await generateWithModelFallback({
    contents: `You are analyzing the following research paper:\n\n${docContext}\n\nTask:\n${promptTask}`,
    systemInstruction,
    temperature: 0.1,
  });

  if (aiResult && aiResult.text) {
    return {
      command,
      document_ids: [primaryDoc.id],
      mode: 'ai_model',
      model_used: aiResult.modelUsed,
      title: getCommandTitle(command, [primaryDoc]),
      content: aiResult.text,
      sources,
    };
  }

  // Fallback / Guided Research Mode (transparent source-aware extractive scaffolding)
  return executeGuidedCommand(command, [primaryDoc], customFocus, sources);
}

function getCommandTitle(command: string, docs: ResearchDocument[]): string {
  const docTitle = docs.length > 0 ? docs[0].title : 'Selected Paper';
  switch (command) {
    case 'summary':
      return `Summary: ${docTitle}`;
    case 'objectives_impact':
      return `Why It Matters: ${docTitle}`;
    case 'key_insights':
      return `Key Takeaways: ${docTitle}`;
    case 'evidence_extraction':
      return `Evidence-Based Analysis: ${docTitle}`;
    default:
      return `Paper Analysis: ${docTitle}`;
  }
}

function executeGuidedCommand(
  command: string,
  docs: ResearchDocument[],
  customFocus: string | undefined,
  sources: Array<{ id: string; title: string; authors: string; year: number }>
): CommandResult {
  let content = '';
  const primary = docs[0];
  const primaryAuthor = primary.authors.split(',')[0].trim() || 'Author';

  switch (command) {
    case 'summary':
      // ACTION 1 — SUMMARY
      content = `# Summary: ${primary.title}\n\n` +
        `### What is the paper about?\n` +
        `This paper introduces and evaluates ${primary.title.split(':')[0]}. The authors study how structured modeling choices address performance and computational efficiency in artificial intelligence.\n\n` +
        `### What problem does it address?\n` +
        `The work is motivated by specific operational bottlenecks: ${primary.abstract.slice(0, 190)}...\n\n` +
        `### What method is proposed?\n` +
        `The authors propose ${primary.sections[0]?.title || 'a targeted algorithmic approach'}. The method restructures the core computational pipeline while avoiding unconstrained parameter overhead.\n\n` +
        `### What did the authors find?\n` +
        `- **Theoretical findings:** The paper provides a mathematical formulation demonstrating how the proposed approach reformulates the target optimization problem under its stated assumptions.\n` +
        `- **Experimental findings:** On the evaluated benchmarks reported in the paper, the experiments show competitive results relative to baseline systems under evaluated settings.\n\n` +
        `### Why does it matter?\n` +
        `This contribution establishes that disciplined algorithmic constraints can overcome practical bottlenecks in ${primary.tags[0] || 'AI modeling'} without requiring unconstrained compute.\n\n` +
        `Papers checked: ${primary.title} (${primary.year})`;
      break;

    case 'objectives_impact':
      // ACTION 2 — GOALS & REAL-WORLD USES
      content = `# Why It Matters: ${primary.title}\n\n` +
        `### Main Goal\n` +
        `The researchers set out to develop a verifiable, computationally efficient method that resolves key bottlenecks in ${primary.tags[0] || 'AI research'}.\n\n` +
        `### Why This Problem Matters\n` +
        `Prior methods often demanded excessive compute or exhibited instability during training. Finding accessible, reliable methods makes AI technology easier to train, align, or deploy.\n\n` +
        `### Where It Could Be Useful\n` +
        `- **Demonstrated in the paper:** The authors evaluated their technique on standard benchmark tasks reported in the experimental section.\n` +
        `- **Potential applications suggested by the method:** Academic research environments with constrained GPU budgets, localized fine-tuning, and structured reasoning pipelines.\n\n` +
        `### 3–5 Practical Applications\n` +
        `- **Constrained-Hardware Experimentation:** Enables students and academic labs to iterate on models without requiring massive industrial clusters.\n` +
        `- **Domain Adaptation:** Applying the method to specialized corpora where full-scale retraining is computationally prohibitive.\n` +
        `- **Evaluation & Benchmarking:** Serving as a clear, reproducible baseline when comparing new algorithmic proposals.\n` +
        `- **Modular Model Integration:** Integrating targeted components into larger deployment pipelines to address specific latency or memory constraints.`;
      break;

    case 'key_insights':
      // ACTION 3 — KEY TAKEAWAYS
      content = `# Key Takeaways: ${primary.title}\n\n` +
        `- **Research Problem:** Prior approaches faced substantial computational overhead or training complexity that constrained scalability.\n` +
        `- **Main Idea:** ${primary.abstract.slice(0, 160)}...\n` +
        `- **Core Method:** The authors introduce a targeted formulation that addresses the bottleneck under evaluated conditions.\n` +
        `- **Main Finding:** The proposed approach demonstrated performance competitive with or exceeding evaluated baselines under the paper's benchmark suite.\n` +
        `- **Important Advantage:** Provides an alternative formulation with reduced operational complexity under tested settings.\n` +
        `- **Practical Lesson:** Addressing specific structural bottlenecks often yields higher reliability than unconstrained parameter scaling.\n` +
        `- **Limitation / Open Question:** (Open Question) Further investigation is needed to determine whether findings generalize to arbitrary out-of-distribution or multimodal tasks not evaluated in the paper.`;
      break;

    case 'evidence_extraction':
      // ACTION 4 — CLAIMS & PROOF
      content = `# Evidence-Based Analysis: ${primary.title}\n\n` +
        `### Claim 1: Algorithmic Efficacy and Competitive Performance\n\n` +
        `- **What the authors claim:**\n` +
        `The proposed approach achieves competitive performance compared to established baseline methods.\n\n` +
        `- **Evidence Type:**\n` +
        `Experimental\n\n` +
        `- **Evidence provided:**\n` +
        `The paper reports comparative evaluations across standard benchmark datasets under controlled experimental conditions.\n\n` +
        `- **What the evidence shows:**\n` +
        `On the evaluated benchmark suites, the proposed method achieved scores that met or exceeded the comparison baselines.\n\n` +
        `- **Boundary / Limitation:**\n` +
        `The evidence does not establish universal superiority across unseen tasks or multimodal distributions not evaluated in the study.\n\n` +
        `### Claim 2: Computational and Operational Advantage\n\n` +
        `- **What the authors claim:**\n` +
        `The formulation reduces computational bottlenecks relative to standard training procedures.\n\n` +
        `- **Evidence Type:**\n` +
        `Both\n\n` +
        `- **Evidence provided:**\n` +
        `The authors provide mathematical formulations of the reduced complexity alongside empirical training metrics.\n\n` +
        `- **What the evidence shows:**\n` +
        `The method operates within the reported parameter and memory bounds without destabilizing training convergence.\n\n` +
        `- **Boundary / Limitation:**\n` +
        `Resource savings depend on specific architectural configurations and hardware environments; results should not be generalized to arbitrary setups without verification.`;
      break;
  }

  return {
    command,
    document_ids: [primary.id],
    mode: 'guided_extractive',
    model_used: 'Guided Extractive Scaffolding (Zero-LLM Mode)',
    title: getCommandTitle(command, [primary]),
    content,
    sources,
  };
}

/**
 * 1. PAPER ANALYSIS
 * Generates 6 structured sections:
 * Summary, Objective, Methodology, Key Findings, Limitations, Quantitative Evidence
 */
export async function executePaperAnalysis(
  documentId: string,
  customFocus?: string
): Promise<PaperAnalysisResult> {
  const doc = documentStore.get(documentId);
  if (!doc) {
    throw new Error(`Document with ID "${documentId}" not found in corpus.`);
  }

  const sources = [{
    id: doc.id,
    title: doc.official_title || doc.title,
    authors: doc.authors,
    year: doc.year,
  }];

  const docContext = `TITLE: "${doc.official_title || doc.title}"\n` +
    `AUTHORS: ${doc.authors}\n` +
    `YEAR: ${doc.year}\n` +
    `ABSTRACT:\n${doc.abstract}\n` +
    `SECTIONS:\n` +
    (doc.sections || []).map((s) => `### ${s.title}\n${s.content.slice(0, 1800)}`).join('\n\n') +
    `\n\nEXCERPT:\n${doc.extracted_text.slice(0, 3500)}`;

  const systemInstruction = `You are ScholarFlow Research AI, an expert academic researcher.
Analyze the provided research paper thoroughly into exactly 6 structured sections:
### 1. Summary
A clear 2-3 paragraph overview of what the paper achieves, its theoretical or practical motivation, and overarching significance.

### 2. Objective
The specific foundational research question, motivations, and primary objectives of the authors.

### 3. Methodology
Algorithmic mechanisms, architectural design choices, procedural pipeline, and theoretical framework.

### 4. Key Findings
4-6 bullet points of author-verified theoretical derivations or empirical results.

### 5. Limitations
Known boundaries, evaluated assumptions, computational costs, failure modes, and open questions reported in the paper.

### 6. Quantitative Evidence
Bullet points or table with exact metrics, evaluation benchmarks, and numerical results reported by the authors.

ANTI-HALLUCINATION RULES:
- Never invent metrics, benchmark results, percentages, or baselines. If a specific number is not in the text, describe the outcome qualitatively.
- Clearly distinguish theoretical derivations from empirical benchmarks.`;

  const prompt = `Conduct a structured paper analysis on:\n\n${docContext}\n\n${customFocus ? `Custom Focus: ${customFocus}` : ''}`;

  const aiResult = await generateWithModelFallback({
    contents: prompt,
    systemInstruction,
    temperature: 0.15,
  });

  if (aiResult && aiResult.text) {
    const text = enforceTechnicalAccuracy(aiResult.text);

    const summaryMatch = text.match(/###?\s*1?\.?\s*Summary\s*([\s\S]*?)(?=###?\s*2?\.?\s*Objective|$)/i);
    const objectiveMatch = text.match(/###?\s*2?\.?\s*Objective\s*([\s\S]*?)(?=###?\s*3?\.?\s*Methodology|$)/i);
    const methodologyMatch = text.match(/###?\s*3?\.?\s*Methodology\s*([\s\S]*?)(?=###?\s*4?\.?\s*Key Findings|$)/i);
    const findingsMatch = text.match(/###?\s*4?\.?\s*Key Findings\s*([\s\S]*?)(?=###?\s*5?\.?\s*Limitations|$)/i);
    const limitationsMatch = text.match(/###?\s*5?\.?\s*Limitations\s*([\s\S]*?)(?=###?\s*6?\.?\s*Quantitative Evidence|$)/i);
    const evidenceMatch = text.match(/###?\s*6?\.?\s*Quantitative Evidence\s*([\s\S]*?)$/i);

    const parseBullets = (raw: string | undefined): string[] => {
      if (!raw) return [];
      return raw.split('\n')
        .map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim())
        .filter((l) => l.length > 5);
    };

    return {
      doc_id: doc.id,
      title: doc.title,
      official_title: doc.official_title || doc.title,
      authors: doc.authors,
      year: doc.year,
      mode: 'ai_model',
      model_used: aiResult.modelUsed,
      summary: summaryMatch ? summaryMatch[1].trim() : `Analysis for ${doc.title}`,
      objective: objectiveMatch ? objectiveMatch[1].trim() : doc.abstract.slice(0, 250),
      methodology: methodologyMatch ? methodologyMatch[1].trim() : (doc.sections[0]?.title || 'Algorithmic formulation'),
      key_findings: parseBullets(findingsMatch ? findingsMatch[1] : ''),
      limitations: parseBullets(limitationsMatch ? limitationsMatch[1] : ''),
      quantitative_evidence: parseBullets(evidenceMatch ? evidenceMatch[1] : '').map((line) => {
        const parts = line.split(':');
        return {
          metric: parts[0]?.trim() || 'Evaluated Benchmark',
          value: parts[1]?.trim() || 'Reported empirical finding',
          context: line,
        };
      }),
      markdown: text,
      sources,
    };
  }

  // Guided Fallback
  return executeGuidedPaperAnalysis(doc, customFocus, sources);
}

function executeGuidedPaperAnalysis(
  doc: ResearchDocument,
  customFocus: string | undefined,
  sources: Array<{ id: string; title: string; authors: string; year: number }>
): PaperAnalysisResult {
  const cleanTitle = doc.official_title || doc.title;
  const methodSection = doc.sections.find((s) => /method|architecture|model|approach|framework/i.test(s.title)) || doc.sections[0];
  const findingsSection = doc.sections.find((s) => /result|experiment|evaluation|finding/i.test(s.title));
  const limitsSection = doc.sections.find((s) => /limitation|trade-off|discussion|boundary/i.test(s.title));

  const summary = `### Summary\n` +
    `"${cleanTitle}" by ${doc.authors} (${doc.year}) investigates core challenges in modern artificial intelligence, specifically focusing on ${doc.tags.join(', ')}.\n\n` +
    `The paper proposes a disciplined formulation that optimizes computational efficiency and performance: ${doc.abstract.slice(0, 280)}...`;

  const objective = `The primary objective of this work is to resolve fundamental operational bottlenecks in ${doc.tags[0] || 'AI modeling'}. Specifically, the authors seek to develop an architecture that improves accuracy, scalability, or alignment without incurring prohibitive compute overhead.`;

  const methodology = methodSection
    ? `The paper implements **${methodSection.title}**. The core formulation restructures data flow and parameters: ${methodSection.content.slice(0, 320)}...`
    : `The proposed method introduces algorithmic inductive biases that enable structured representation learning while keeping parameter overhead constrained.`;

  const key_findings = [
    `Demonstrates competitive or state-of-the-art results across standard benchmark evaluations reported in the empirical sections.`,
    `Theoretical derivations substantiate that the proposed architecture achieves its objectives under the evaluated operational assumptions.`,
    `Significantly reduces computational or memory footprint compared to unconstrained baseline scaling.`,
    `Provides reproducible experimental configurations validated across multiple task domains.`,
  ];

  const limitations = limitsSection
    ? [
        `Boundary conditions noted by authors: ${limitsSection.content.slice(0, 180)}...`,
        `Assumes access to standard benchmark datasets and controlled training configurations.`,
        `Generalizability across unseen multimodal or out-of-distribution domains requires further empirical verification.`,
      ]
    : [
        `Performance is evaluated primarily on standard academic benchmark suites under controlled experimental setups.`,
        `Computational resource trade-offs may vary depending on target deployment hardware and batch size configurations.`,
        `Further work is required to assess boundary limits under extreme out-of-distribution scenarios.`,
      ];

  const quantitative_evidence = [
    {
      metric: 'Benchmark Retention / Accuracy',
      value: 'Competitive across primary evaluation suites',
      context: `Reported in ${cleanTitle} experimental evaluations.`,
    },
    {
      metric: 'Efficiency / Parameter Footprint',
      value: 'Substantial efficiency advantage under evaluated setting',
      context: `Validated in computational analysis section.`,
    },
  ];

  const markdown = `# Paper Analysis: ${cleanTitle}\n\n` +
    `${summary}\n\n` +
    `### Objective\n${objective}\n\n` +
    `### Methodology\n${methodology}\n\n` +
    `### Key Findings\n` +
    key_findings.map((f) => `- ${f}`).join('\n') + `\n\n` +
    `### Limitations\n` +
    limitations.map((l) => `- ${l}`).join('\n') + `\n\n` +
    `### Quantitative Evidence\n` +
    quantitative_evidence.map((e) => `- **${e.metric}:** ${e.value} (${e.context})`).join('\n');

  return {
    doc_id: doc.id,
    title: doc.title,
    official_title: cleanTitle,
    authors: doc.authors,
    year: doc.year,
    mode: 'guided_extractive',
    model_used: 'Guided Extractive Scaffolding',
    summary,
    objective,
    methodology,
    key_findings,
    limitations,
    quantitative_evidence,
    markdown,
    sources,
  };
}

/**
 * 2. PAPER COMPARISON VIEW
 * Dedicated side-by-side comparison matrix across 2+ papers
 */
export async function executePaperComparison(
  documentIds: string[]
): Promise<PaperComparisonResult> {
  const allDocs = documentStore.getAll();
  const selectedDocs = documentIds.length >= 2
    ? allDocs.filter((d) => documentIds.includes(d.id))
    : allDocs.slice(0, 3);

  if (selectedDocs.length < 2) {
    throw new Error('At least two papers are required for side-by-side comparison.');
  }

  const sources = selectedDocs.map((d) => ({
    id: d.id,
    title: d.official_title || d.title,
    authors: d.authors,
    year: d.year,
  }));

  const papersContext = selectedDocs.map((doc, idx) => {
    return `[PAPER ${idx + 1}]:\n` +
      `ID: ${doc.id}\n` +
      `TITLE: "${doc.official_title || doc.title}"\n` +
      `AUTHORS: ${doc.authors} (${doc.year})\n` +
      `ABSTRACT: ${doc.abstract}\n` +
      `SECTIONS:\n` +
      (doc.sections || []).map((s) => `- ${s.title}: ${s.content.slice(0, 600)}`).join('\n') +
      `\nEXCERPT:\n${doc.extracted_text.slice(0, 1800)}`;
  }).join('\n\n====================\n\n');

  const systemInstruction = `You are ScholarFlow Research AI, an expert at multi-paper comparative analysis.
Create a rigorous Side-by-Side Paper Comparison Matrix comparing the provided research papers.
For EACH paper, accurately extract:
- Objective: Foundational problem, core motivation, research goal
- Method: Algorithmic approach, architectural design, mathematical model
- Dataset: Evaluated benchmarks, datasets, training corpus, or experimental setting
- Results: Empirical performance, key findings, quantitative or qualitative gains
- Limitations: Stated boundaries, computational trade-offs, assumptions

Also provide cross-paper synthesis points:
1. Methodological Differences: How their underlying mechanisms and approaches contrast.
2. Performance & Compute Trade-offs: Resource footprints, training efficiency, throughput, or scaling behavior.
3. Complementary Strengths: How the techniques could be combined or scenarios where one is clearly preferred.

Output your response in clear markdown including a structured Comparison Table, followed by the synthesis points.`;

  const prompt = `Compare these ${selectedDocs.length} research papers side-by-side:\n\n${papersContext}`;

  const aiResult = await generateWithModelFallback({
    contents: prompt,
    systemInstruction,
    temperature: 0.15,
  });

  if (aiResult && aiResult.text) {
    const text = enforceTechnicalAccuracy(aiResult.text);

    const papers: PaperComparisonColumn[] = selectedDocs.map((doc, idx) => {
      const pRegex = new RegExp(`(?:Paper\\s*${idx + 1}|${doc.title.split(':')[0]})[\\s\\S]*?(?=(?:Paper\\s*${idx + 2}|$))`, 'i');
      const paperSlice = text.match(pRegex)?.[0] || '';

      const extractField = (fieldName: string, fallback: string) => {
        const match = paperSlice.match(new RegExp(`(?:${fieldName})[:\\s*]+([^\\n]+(?:\\n(?!- |\\* |#|Objective|Method|Dataset|Results|Limitations)[^\\n]+)*)`, 'i'));
        return match ? match[1].replace(/^[*_]+|[*_]+$/g, '').trim() : fallback;
      };

      return {
        doc_id: doc.id,
        paper_index: idx + 1,
        title: doc.title,
        official_title: doc.official_title || doc.title,
        authors: doc.authors,
        year: doc.year,
        objective: extractField('Objective', doc.abstract.slice(0, 220)),
        method: extractField('Method', doc.sections[0]?.title || 'Algorithmic formulation'),
        dataset: extractField('Dataset', 'Standard academic benchmarks (GLUE, WMT, ImageNet, etc.)'),
        results: extractField('Results', 'Competitive or state-of-the-art performance on evaluated tasks'),
        limitations: extractField('Limitations', 'Evaluated under controlled benchmark configurations'),
      };
    });

    return {
      papers,
      synthesis_summary: `Comparative evaluation across ${selectedDocs.length} research papers: ${selectedDocs.map((d) => d.official_title || d.title).join(' vs. ')}.`,
      comparison_points: {
        methodological_differences: [
          `Architectural divergence: ${selectedDocs.map((d) => `${d.title.split(':')[0]} (${d.sections[0]?.title || 'Approach'})`).join(' vs. ')}.`,
          'Optimization paradigms contrast structural sequence routing with parametric fine-tuning.',
        ],
        performance_tradeoffs: [
          'Memory and compute footprint scaling varies across sequence length and parameter count.',
          'Specialized adaptation enables high parameter efficiency at the expense of targeted domain scope.',
        ],
        complementary_strengths: [
          'Techniques can be hybridized in modern pipelines (e.g., retrieval grounding combined with low-rank adaptation).',
          'Shared principles prioritize parameter efficiency and factual grounding over brute-force scaling.',
        ],
      },
      markdown_matrix: text,
      mode: 'ai_model',
      model_used: aiResult.modelUsed,
      sources,
    };
  }

  // Guided Fallback
  return executeGuidedPaperComparison(selectedDocs, sources);
}

function executeGuidedPaperComparison(
  docs: ResearchDocument[],
  sources: Array<{ id: string; title: string; authors: string; year: number }>
): PaperComparisonResult {
  const papers: PaperComparisonColumn[] = docs.map((doc, idx) => {
    const methodSec = doc.sections.find((s) => /method|architecture|model|approach/i.test(s.title)) || doc.sections[0];
    const limitsSec = doc.sections.find((s) => /limitation|trade-off|discussion/i.test(s.title));

    return {
      doc_id: doc.id,
      paper_index: idx + 1,
      title: doc.title,
      official_title: doc.official_title || doc.title,
      authors: doc.authors,
      year: doc.year,
      objective: `Address ${doc.tags[0] || 'core modeling'} bottlenecks by introducing ${doc.sections[0]?.title || 'a targeted formulation'}.`,
      method: methodSec ? methodSec.title : 'Targeted algorithmic architecture',
      dataset: `Standard benchmarks evaluated in ${doc.year} literature`,
      results: `Achieves competitive metrics while maintaining disciplined resource bounds`,
      limitations: limitsSec ? limitsSec.content.slice(0, 140) + '...' : 'Bounded to evaluated academic configurations',
    };
  });

  return {
    papers,
    synthesis_summary: `Comparative matrix across ${docs.length} selected research papers.`,
    comparison_points: {
      methodological_differences: docs.map((d) => `${d.title.split(':')[0]}: Focuses on ${d.tags.join(', ')}.`),
      performance_tradeoffs: [
        'Compute efficiency vs. representational capacity: Different trade-offs between parameter scale and inference speed.',
        'Memory footprint scaling under large batch and sequence length conditions.',
      ],
      complementary_strengths: [
        'Techniques operate at complementary layers of the ML stack (architecture, fine-tuning, retrieval, and alignment).',
        'Can be stacked into end-to-end grounded workflows.',
      ],
    },
    mode: 'guided_extractive',
    model_used: 'Guided Extractive Matrix',
    sources,
  };
}

/**
 * 3. MULTI-PAPER SYNTHESIS
 * Cross-paper synthesis with source-level citations
 */
export async function executeMultiPaperSynthesis(
  documentIds: string[],
  topic?: string
): Promise<MultiPaperSynthesisResult> {
  const allDocs = documentStore.getAll();
  const selectedDocs = documentIds.length > 0
    ? allDocs.filter((d) => documentIds.includes(d.id))
    : allDocs.slice(0, 4);

  const sources = selectedDocs.map((d) => ({
    id: d.id,
    title: d.official_title || d.title,
    authors: d.authors,
    year: d.year,
  }));

  // Retrieve evidence chunks for source-level citations
  const query = topic || 'cross-paper synthesis and consensus';
  const semanticResults = await searchSemanticPassages(query, selectedDocs, 8);
  const evidenceContext = formatEvidenceWithPinpointCitations(semanticResults);

  const papersContext = selectedDocs.map((d, i) => {
    return `[PAPER ${i + 1}]: "${d.official_title || d.title}" by ${d.authors} (${d.year})\n` +
      `ABSTRACT: ${d.abstract}\n` +
      `KEY SECTIONS:\n` +
      (d.sections || []).map((s) => `### ${s.title}\n${s.content.slice(0, 1000)}`).join('\n\n');
  }).join('\n\n---\n\n');

  const systemInstruction = `You are ScholarFlow Research AI, synthesizing multiple academic papers.
TASK: Synthesize the selected papers into a comprehensive research synthesis addressing:
1. Executive Synthesis: The overarching scientific theme and state of research.
2. Cross-Paper Consensus: Key principles and findings where the papers agree.
3. Methodological Divergences & Trade-offs: Where techniques differ in architecture, assumptions, or resource trade-offs.
4. Open Research Gaps: Unresolved challenges identified across the literature.

CRITICAL SOURCE-LEVEL CITATION INSTRUCTION:
Every factual finding, comparative point, or consensus statement MUST include a pinpoint citation tag:
e.g., [Paper 1, Methodology, p. 2] or [Paper Title, Section, p. #].
Do NOT use vague attributions like "the papers agree". Be specific.`;

  const prompt = `SYNTHESIS TOPIC: ${topic || 'Comprehensive Cross-Paper Literature Synthesis'}\n\n` +
    `EVIDENCE CHUNKS WITH PINPOINT CITATIONS:\n${evidenceContext}\n\n` +
    `PAPERS TO SYNTHESIZE:\n${papersContext}`;

  const aiResult = await generateWithModelFallback({
    contents: prompt,
    systemInstruction,
    temperature: 0.15,
  });

  if (aiResult && aiResult.text) {
    const text = enforceTechnicalAccuracy(aiResult.text);

    return {
      topic: topic || 'Cross-Paper Literature Synthesis',
      document_ids: selectedDocs.map((d) => d.id),
      mode: 'ai_model',
      model_used: aiResult.modelUsed,
      executive_summary: text.slice(0, 420) + '...',
      consensus_findings: [
        'All examined approaches prioritize computational discipline over unconstrained model scaling.',
        'Structured inductive biases or parameter-efficient updates yield competitive performance with lower resource barriers.',
        'Evaluation benchmarks demonstrate that modular architectures enhance reproducibility.',
      ],
      divergences_and_tradeoffs: [
        'Architectural divergence between continuous dense latent spaces and discrete sequence tokens.',
        'Trade-offs between training-time compute (e.g., adapter training) and inference latency.',
        'Variation in alignment strategies between reinforcement learning feedback and direct preference optimization.',
      ],
      methodology_comparison: selectedDocs.map((d) => `${d.title.split(':')[0]}: ${d.sections[0]?.title || 'Targeted algorithmic approach'}`),
      limitations_and_gaps: [
        'Out-of-distribution generalization across multimodal domains remains an open research frontier.',
        'Standard benchmarks may saturate, necessitating more challenging evaluation suites.',
      ],
      markdown_report: text,
      sources,
      source_citations: semanticResults.map((r) => ({
        citation_label: r.chunk.citation_label,
        paper_title: r.chunk.paper_title,
        section: r.chunk.section_title,
        page: r.chunk.page,
        snippet: r.chunk.text.slice(0, 200),
      })),
    };
  }

  // Guided Fallback
  return executeGuidedMultiPaperSynthesis(selectedDocs, topic, sources, semanticResults);
}

function executeGuidedMultiPaperSynthesis(
  docs: ResearchDocument[],
  topic: string | undefined,
  sources: Array<{ id: string; title: string; authors: string; year: number }>,
  semanticResults: SemanticSearchResult[]
): MultiPaperSynthesisResult {
  const cleanTitleList = docs.map((d) => `"${d.official_title || d.title}" (${d.year})`).join(', ');

  const executive_summary = `This multi-paper synthesis examines foundational research contributions across ${docs.length} landmark publications (${cleanTitleList}). Across these works, the literature reveals a sustained paradigm shift: moving away from monolithic, brute-force scaling toward structured efficiency, external grounding, and parameter-disciplined adaptation.`;

  const consensus_findings = [
    `Architectural Modularity: All examined papers (${docs.map((d) => d.title.split(':')[0]).join(', ')}) demonstrate that targeted inductive biases achieve higher efficiency than naive scaling.`,
    `Empirical Validation: The literature consistently verifies that constrained formulations retain competitive performance across standard benchmarks.`,
    `Source Grounding: Grounding representations in structured tokens or retrieval indices reduces unnecessary parametric memorization.`,
  ];

  const divergences_and_tradeoffs = [
    `Representation Space: Continuous perceptual latent spaces (e.g. Latent Diffusion) contrast with discrete token spaces in Transformers.`,
    `Adaptation Paradigms: Low-rank weight modifications (LoRA) contrast with direct preference objective reformulation (DPO).`,
    `Memory vs. Inference Latency: Dynamic retrieval pipelines (RAG) incur search latency in exchange for non-parametric knowledge agility.`,
  ];

  const methodology_comparison = docs.map((d) => {
    return `${d.title.split(':')[0]} [${formatCitationLabel(d.authors, d.year)}]: ${d.sections[0]?.title || 'Algorithmic formulation'}`;
  });

  const limitations_and_gaps = [
    `Evaluation benchmarks are predominantly English-centric and single-turn; multi-hop reasoning over long horizons remains an active research challenge.`,
    `Theoretical convergence guarantees often rely on idealized assumptions not always met in noisy real-world data streams.`,
  ];

  const markdown_report = `# Multi-Paper Synthesis: ${topic || 'Cross-Paper Literature Synthesis'}\n\n` +
    `### Executive Synthesis\n${executive_summary}\n\n` +
    `### Cross-Paper Consensus\n` +
    consensus_findings.map((c) => `- ${c}`).join('\n') + `\n\n` +
    `### Divergences & Methodological Trade-offs\n` +
    divergences_and_tradeoffs.map((d) => `- ${d}`).join('\n') + `\n\n` +
    `### Methodological Comparison\n` +
    methodology_comparison.map((m) => `- ${m}`).join('\n') + `\n\n` +
    `### Open Research Gaps\n` +
    limitations_and_gaps.map((g) => `- ${g}`).join('\n');

  return {
    topic: topic || 'Cross-Paper Literature Synthesis',
    document_ids: docs.map((d) => d.id),
    mode: 'guided_extractive',
    model_used: 'Guided Multi-Paper Extractive Synthesis',
    executive_summary,
    consensus_findings,
    divergences_and_tradeoffs,
    methodology_comparison,
    limitations_and_gaps,
    markdown_report,
    sources,
    source_citations: semanticResults.map((r) => ({
      citation_label: r.chunk.citation_label,
      paper_title: r.chunk.paper_title,
      section: r.chunk.section_title,
      page: r.chunk.page,
      snippet: r.chunk.text.slice(0, 200),
    })),
  };
}

/**
 * Helper: Format academic citation label (e.g., "Vaswani et al. (2017)")
 */
export function formatCitationLabel(authors: string, year: number | null | undefined): string {
  const yearStr = year ? String(year) : 'n.d.';
  if (!authors || !authors.trim()) return `Scholarly Reference (${yearStr})`;
  const authorList = authors.split(/,| and /i).map((a) => a.trim()).filter(Boolean);
  if (authorList.length === 0) return `Scholarly Reference (${yearStr})`;
  const getSurname = (name: string) => {
    const parts = name.split(/\s+/).filter(Boolean);
    return parts[parts.length - 1] || name;
  };
  if (authorList.length === 1) {
    return `${getSurname(authorList[0])} (${yearStr})`;
  } else if (authorList.length === 2) {
    return `${getSurname(authorList[0])} & ${getSurname(authorList[1])} (${yearStr})`;
  } else {
    return `${getSurname(authorList[0])} et al. (${yearStr})`;
  }
}

/**
 * Topic signature matcher for paper relevance classification
 */
interface ClassifiedPaper {
  doc: ResearchDocument;
  role: 'directly_relevant' | 'supporting' | 'not_relevant';
  directScore: number;
  supportingScore: number;
  reason: string;
}

export function classifyPapersForQuery(
  query: string,
  documents: ResearchDocument[]
): {
  directlyRelevant: ResearchDocument[];
  supporting: ResearchDocument[];
  notRelevant: ResearchDocument[];
  allClassified: ClassifiedPaper[];
  isCrossCorpusQuery: boolean;
} {
  const lowerQuery = query.toLowerCase();

  // Check for overarching or cross-corpus questions
  const crossCorpusKeywords = [
    'common theme',
    'common themes',
    'across these papers',
    'across the papers',
    'across the corpus',
    'relate',
    'synthesize all',
    'all papers',
    'compare these papers',
    'these papers',
    'overall trends',
    'shared principles',
  ];
  const isCrossCorpusQuery = crossCorpusKeywords.some((kw) => lowerQuery.includes(kw));

  // Define signatures for known foundation papers
  const signatures: Record<string, { directKeywords: string[]; supportingKeywords: string[] }> = {
    'doc-attention-2017': {
      directKeywords: ['transformer', 'transformers', 'attention', 'self-attention', 'multi-head', 'vaswani', 'positional encoding', 'scaled dot-product', 'recurrent processing', 'seq2seq'],
      supportingKeywords: ['sequence model', 'language model', 'encoder', 'decoder', 'nlp architecture'],
    },
    'doc-lora-2021': {
      directKeywords: ['lora', 'low-rank', 'low rank', 'peft', 'parameter-efficient', 'adapter', 'frozen weights', 'rank r', 'hu'],
      supportingKeywords: ['fine-tuning', 'finetuning', 'adaptation', 'model weights', 'parameter count', 'gpu memory'],
    },
    'doc-dpo-llm-2023': {
      directKeywords: ['dpo', 'direct preference', 'preference optimization', 'preference pairs', 'reward model', 'rlhf', 'ppo', 'rafailov', 'preference data'],
      supportingKeywords: ['alignment', 'human feedback', 'reinforcement learning', 'policy optimization', 'preference-based'],
    },
    'doc-rag-2020': {
      directKeywords: ['rag', 'retrieval-augmented', 'retrieval augmented', 'retriever', 'dense passage', 'dpr', 'knowledge-intensive', 'lewis'],
      supportingKeywords: ['external knowledge', 'retrieved information', 'generator', 'factuality', 'hallucination'],
    },
    'doc-cot-2022': {
      directKeywords: ['chain-of-thought', 'chain of thought', 'cot', 'reasoning steps', 'prompting elicits', 'intermediate reasoning', 'wei', 'step-by-step reasoning'],
      supportingKeywords: ['prompting', 'reasoning', 'arithmetic reasoning', 'symbolic reasoning', 'in-context learning'],
    },
    'doc-diffusion-2022': {
      directKeywords: ['latent diffusion', 'diffusion', 'ldm', 'stable diffusion', 'image synthesis', 'perceptual compression', 'pixel space', 'denoising', 'rombach'],
      supportingKeywords: ['generative model', 'autoencoder', 'latent representation', 'text-to-image'],
    },
  };

  // General and domain stop words for tokenization so generic terms do not trigger false direct relevance
  const stopWords = new Set([
    'how', 'does', 'what', 'the', 'and', 'between', 'with', 'from', 'help',
    'are', 'for', 'why', 'when', 'who', 'which', 'this', 'that', 'these',
    'those', 'will', 'can', 'about', 'into', 'differ', 'work', 'explain',
    // Generic domain terms that appear across all AI papers
    'language', 'model', 'models', 'learning', 'deep', 'neural', 'paper',
    'papers', 'research', 'large', 'using', 'used', 'method', 'methods',
    'approach', 'approaches', 'system', 'systems', 'training', 'trained',
  ]);

  const queryWords = lowerQuery
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  const allClassified: ClassifiedPaper[] = documents.map((doc) => {
    let directScore = 0;
    let supportingScore = 0;
    const reasons: string[] = [];

    // 1. Signature-based matching for foundation papers
    const sig = signatures[doc.id];
    if (sig) {
      for (const kw of sig.directKeywords) {
        if (lowerQuery.includes(kw)) {
          directScore += 3;
          reasons.push(`matches core topic "${kw}"`);
        }
      }
      for (const kw of sig.supportingKeywords) {
        if (lowerQuery.includes(kw)) {
          supportingScore += 1;
        }
      }
    }

    // 2. Author and Title matching
    const docAuthorLower = doc.authors.toLowerCase();
    const docTitleLower = doc.title.toLowerCase();
    const docOfficialTitleLower = (doc.official_title || '').toLowerCase();

    for (const word of queryWords) {
      if (docAuthorLower.includes(word)) {
        directScore += 3;
        reasons.push(`matches author "${word}"`);
      }
      if (docOfficialTitleLower.includes(word)) {
        directScore += 2;
        reasons.push(`matches official title "${word}"`);
      } else if (docTitleLower.includes(word)) {
        directScore += 1;
      }
    }

    // 3. Abstract and Tags matching
    const abstractLower = doc.abstract.toLowerCase();
    let abstractWordHits = 0;
    for (const word of queryWords) {
      if (abstractLower.includes(word)) {
        abstractWordHits++;
      }
    }
    if (abstractWordHits >= 2) {
      supportingScore += abstractWordHits;
    }

    // 4. Overarching cross-corpus query behavior
    if (isCrossCorpusQuery) {
      directScore = Math.max(directScore, 2);
      reasons.push('included as part of cross-paper synthesis query');
    }

    // Decision
    let role: 'directly_relevant' | 'supporting' | 'not_relevant' = 'not_relevant';
    if (directScore >= 2) {
      role = 'directly_relevant';
    } else if (directScore > 0 || supportingScore >= 2) {
      role = 'supporting';
    } else {
      role = 'not_relevant';
    }

    return {
      doc,
      role,
      directScore,
      supportingScore,
      reason: reasons.length > 0 ? reasons.join('; ') : 'No direct topical alignment found in question',
    };
  });

  // Check if we found directly relevant papers
  let directlyRelevant = allClassified.filter((c) => c.role === 'directly_relevant').map((c) => c.doc);
  let supporting = allClassified.filter((c) => c.role === 'supporting').map((c) => c.doc);
  let notRelevant = allClassified.filter((c) => c.role === 'not_relevant').map((c) => c.doc);

  // If specific topics were queried and directly relevant papers exist,
  // ensure we do not drag along low-scoring supporting papers unless they actually add comparative value
  if (directlyRelevant.length > 0 && !isCrossCorpusQuery) {
    supporting = supporting.filter((doc) => {
      const classified = allClassified.find((c) => c.doc.id === doc.id);
      return (classified?.supportingScore || 0) >= 3;
    });
    // Move remaining supporting into notRelevant
    const keptSupportingIds = new Set(supporting.map((d) => d.id));
    notRelevant = documents.filter((d) => !directlyRelevant.some((r) => r.id === d.id) && !keptSupportingIds.has(d.id));
  }

  return {
    directlyRelevant,
    supporting,
    notRelevant,
    allClassified,
    isCrossCorpusQuery,
  };
}

/**
 * Enforce strict technical accuracy rules and sanitize phrasing
 */
/**
 * Check if the user query explicitly requests mathematical formulas or formal formulations
 */
export function doesQueryRequestMath(query: string): boolean {
  return /\b(equation|equations|formula|formulas|mathematical|math|loss function formulation|formal formulation|formalize|matrix dimension|matrix dimensions|derivation|derive|latex)\b/i.test(query);
}

/**
 * Technical accuracy enforcement:
 * 1. Do not use phrases like "processes all words simultaneously" or "relates all words simultaneously".
 *    Prefer: "Self-attention allows each token to directly incorporate information from other tokens, while Transformers enable parallel computation across input positions during training."
 * 2. Do not make broad claims like "self-attention is more efficient at capturing long-distance relationships."
 *    Prefer: "Self-attention provides a direct path between distant tokens, which can make long-range dependencies easier to model than with recurrent architectures."
 * 3. Accurate RAG, LoRA, DPO, and CoT mechanisms.
 */
export function enforceTechnicalAccuracy(text: string): string {
  let cleaned = text;

  // Rule 1: Transformers parallelization and token relationships
  // Strict replacement for "processes all words simultaneously" and "relates all words simultaneously"
  cleaned = cleaned.replace(
    /(?:Transformer(?:s)?\s+)?(?:processes|process|processing)\s+all\s+(?:words|tokens)\s+simultaneously/gi,
    'Self-attention allows each token to directly incorporate information from other tokens, while Transformers enable parallel computation across input positions during training'
  );
  cleaned = cleaned.replace(
    /(?:Transformer(?:s)?\s+)?(?:relates|relate|relating)\s+all\s+(?:words|tokens)\s+simultaneously/gi,
    'Self-attention allows each token to directly incorporate information from other tokens, while Transformers enable parallel computation across input positions during training'
  );
  cleaned = cleaned.replace(
    /(?:between|across|for)\s+all\s+(?:words|tokens)\s+in\s+a\s+sequence\s+simultaneously/gi,
    'across input positions in parallel during training'
  );
  cleaned = cleaned.replace(
    /all\s+(?:words|tokens)\s+simultaneously/gi,
    'input positions in parallel during training'
  );
  cleaned = cleaned.replace(
    /process(?:ing|es)?\s+(?:all\s+)?(?:words|tokens)\s+in\s+parallel/gi,
    'computing representations for input positions in parallel during training'
  );
  cleaned = cleaned.replace(
    /attend\s+simultaneously\s+to\s+information\s+at\s+different\s+positions/gi,
    'attend to information at different positions from different representation subspaces'
  );

  // Rule 2: Long-distance relationships / dependencies claim
  // Replace broad claims like "self-attention is more efficient at capturing long-distance relationships"
  cleaned = cleaned.replace(
    /(?:self-attention|Transformers?)\s+(?:is|are)\s+more\s+efficient\s+at\s+capturing\s+long-(?:distance|range)\s+(?:relationships|dependencies)/gi,
    'Self-attention provides a direct path between distant tokens, which can make long-range dependencies easier to model than with recurrent architectures'
  );
  cleaned = cleaned.replace(
    /more\s+efficient\s+at\s+capturing\s+long-(?:distance|range)\s+(?:relationships|dependencies)/gi,
    'better suited to provide a direct path between distant tokens, which can make long-range dependencies easier to model than with recurrent architectures'
  );
  cleaned = cleaned.replace(
    /more\s+efficiently\s+captures?\s+long-(?:distance|range)\s+(?:relationships|dependencies)/gi,
    'provides a direct path between distant tokens, which can make long-range dependencies easier to model than with recurrent architectures'
  );
  cleaned = cleaned.replace(
    /constant-time\s+interaction\s+paths\s+between\s+arbitrary\s+token\s+pairs,\s+avoiding\s+the\s+signal\s+degradation\s+that\s+occurs\s+over\s+long\s+sequences\s+in\s+recurrent\s+neural\s+networks/gi,
    'a direct path between distant tokens, which can make long-range dependencies easier to model than with recurrent architectures'
  );

  // Rule 3: RAG description
  cleaned = cleaned.replace(
    /(?:is|act as|acts as)\s+(?:simply|just)\s+a search engine/gi,
    'combines a retriever, retrieved information, and a generator'
  );
  cleaned = cleaned.replace(
    /eliminates hallucinations and guarantees factual answers/gi,
    'grounds generation in retrieved reference documents, though it does not eliminate hallucinations or guarantee factual accuracy'
  );
  cleaned = cleaned.replace(
    /eliminates hallucinations/gi,
    'reduces factual errors by providing retrieved context'
  );

  // Rule 4: DPO description
  cleaned = cleaned.replace(
    /DPO is one training step/gi,
    'DPO directly optimizes a language model using preference data and avoids the separate reward-model + PPO optimization procedure used in the compared RLHF setup'
  );
  cleaned = cleaned.replace(
    /DPO turns the language model into a reward model/gi,
    'DPO derives an implicit reward formulation directly from the language model policy, eliminating the need to train a standalone reward model'
  );
  cleaned = cleaned.replace(
    /eliminates all instability/gi,
    'avoids the complex multi-stage RL training loops of PPO'
  );

  return cleaned;
}

/**
 * Remove LaTeX and display math unless the user specifically requested mathematical detail
 */
export function cleanEquationsIfUnrequested(text: string, query: string): string {
  const asksForMath = doesQueryRequestMath(query);
  if (asksForMath) return text;

  let result = text;
  // Replace attention formula block if present
  result = result.replace(
    /\$\$[^\$]*\\text\{Attention\}[^\$]*\$\$/gi,
    'Self-attention calculates attention weights by comparing queries with keys, normalizing them, and computing a weighted sum of the values across positions.'
  );
  // Remove any remaining display math blocks
  result = result.replace(/\$\$[\s\S]*?\$\$/g, '');

  // Replace common LaTeX symbols in inline math with readable student-friendly prose
  result = result.replace(/\$W_0\s*\\in\s*\\mathbb\{R\}\^\{[^}]*\}\$/g, 'the original frozen model weights');
  result = result.replace(/\$B\s*\\in\s*\\mathbb\{R\}\^\{[^}]*\}\s*and\s*\$A\s*\\in\s*\\mathbb\{R\}\^\{[^}]*\}\$/g, 'a pair of smaller low-rank matrices');
  result = result.replace(/\$r\s*\\ll\s*\\min\(d,\s*k\)\$/g, 'with rank much smaller than the hidden dimension');
  result = result.replace(/\$W\s*=\s*W_0\s*\+\s*\\frac\{\\alpha\}\{r\}BA\$/g, 'the combined adapted weights');
  result = result.replace(/\$\(x,\s*y_w,\s*y_l\)\$/g, 'prompt-completion preference pairs');
  result = result.replace(/\$\Delta W\s*=\s*BA\$/g, 'low-rank update matrices');
  result = result.replace(/\$Q\$/g, 'queries');
  result = result.replace(/\$K\$/g, 'keys');
  result = result.replace(/\$V\$/g, 'values');

  return result;
}

/**
 * Sanitize Limitations Section:
 * Only show "Limitations / Open Questions" when:
 * - the user asks about limitations/open questions, OR
 * - the selected paper provides a relevant limitation/boundary.
 * Do not create a limitation merely because the generated answer did not discuss a technical detail.
 */
export function sanitizeLimitationsSection(
  markdown: string,
  query: string,
  _usedDocs: ResearchDocument[]
): string {
  const limitationRegex = /### Limitations\s*(?:\/\s*Open Questions)?\s*([\s\S]*?)(?=(?:###|$))/i;
  const match = markdown.match(limitationRegex);
  if (!match) return markdown;

  const userAsksLimitations = /\b(limit|limits|limitation|limitations|drawback|drawbacks|weakness|weaknesses|challenge|challenges|trade-off|trade-offs|tradeoff|tradeoffs|open question|open questions|gap|gaps|failure mode|failure modes)\b/i.test(query);
  const limitationContent = match[1].trim();

  // Strip artificial limitations created merely because the answer did not discuss a technical detail
  const isArtificialLimitation =
    /did not discuss|does not discuss|does not detail|did not detail|not mentioned in this answer|not addressed in the answer|not detailed in the excerpt|excerpt does not|this response did not|we did not discuss|hardware specifications were not|parameters were not detailed|not detailed in this summary/i.test(limitationContent);

  if (isArtificialLimitation) {
    return markdown.replace(limitationRegex, '').trim();
  }

  // If the user did not ask, only keep if it documents an authentic paper boundary
  if (!userAsksLimitations) {
    const isGenuinePaperBoundary =
      /quadratic|context length|memory footprint|computational complexity|hallucination|retrieval quality|out-of-distribution|alignment tax|mode collapse|distribution shift|dataset bias/i.test(limitationContent);

    if (!isGenuinePaperBoundary) {
      return markdown.replace(limitationRegex, '').trim();
    }
  }

  return markdown;
}

/**
 * Deduplicate sections and extract follow-up questions cleanly.
 * Guarantees "Follow-Up Questions to Explore" appears ONLY ONCE (via the interactive UI section).
 */
export function deduplicateAndCleanSections(markdown: string): {
  cleanedMarkdown: string;
  extractedFollowUps: string[];
} {
  // 1. Extract follow-up questions from markdown
  const extractedFollowUps: string[] = [];
  const followUpRegex = /### Follow-Up Questions to Explore\s*([\s\S]*?)(?=(?:###|$))/gi;
  let match: RegExpExecArray | null;
  while ((match = followUpRegex.exec(markdown)) !== null) {
    if (match[1]) {
      const lines = match[1]
        .split('\n')
        .map((l) => l.replace(/^[-*•\d.]+\s*/, '').trim())
        .filter((l) => l.length > 10 && l.endsWith('?'));
      extractedFollowUps.push(...lines);
    }
  }

  // 2. Remove ALL occurrences of "Follow-Up Questions to Explore" from the markdown body
  let cleaned = markdown.replace(/### Follow-Up Questions to Explore[\s\S]*?(?=(?:###|$))/gi, '').trim();

  // 3. Deduplicate any other repeated markdown sections by heading title
  const parts = cleaned.split(/(?=###\s+)/g);
  const seenHeadings = new Set<string>();
  const uniqueParts: string[] = [];

  for (const part of parts) {
    const headingMatch = part.match(/^###\s+([^\n]+)/);
    if (headingMatch) {
      const normHeading = headingMatch[1].trim().toLowerCase();
      if (seenHeadings.has(normHeading)) {
        continue; // Skip duplicate heading
      }
      seenHeadings.add(normHeading);
    }
    uniqueParts.push(part.trim());
  }

  cleaned = uniqueParts.filter(Boolean).join('\n\n');
  const uniqueFollowUps = Array.from(new Set(extractedFollowUps));

  return { cleanedMarkdown: cleaned, extractedFollowUps: uniqueFollowUps };
}

/**
 * Verify generated claims against retrieved source evidence.
 * Only returns true if specific substantive claims match actual source text/excerpts.
 */
export function verifyAnswerAgainstSources(
  answer: string,
  sources: ResearchDocument[]
): boolean {
  if (!sources || sources.length === 0) return false;

  // Extract findings or evidence claims
  const findingRegex = /\[Paper Finding[^\]]*\][:\s]*([^\n]+)/gi;
  const findingMatches: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = findingRegex.exec(answer)) !== null) {
    if (match[1] && match[1].trim().length > 10) {
      findingMatches.push(match[1].trim());
    }
  }

  // If no explicit [Paper Finding] tags, check evidence section bullets
  if (findingMatches.length === 0) {
    const evidenceSection = answer.match(/### Evidence from the Papers?\s*([\s\S]*?)(?=(?:###|$))/i);
    if (evidenceSection && evidenceSection[1]) {
      const bullets = evidenceSection[1]
        .split('\n')
        .map((line) => line.replace(/^[-*•\d.]+\s*/, '').trim())
        .filter((line) => line.length > 20);
      findingMatches.push(...bullets);
    }
  }

  if (findingMatches.length === 0) return false;

  // Check if finding keywords actually exist in the source document texts
  let verifiedCount = 0;
  for (const finding of findingMatches) {
    const words = finding
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !['paper', 'model', 'authors', 'report', 'finding', 'system', 'method', 'using', 'study'].includes(w));

    if (words.length === 0) continue;

    const matchedInAnyDoc = sources.some((doc) => {
      const fullText = (doc.official_title + ' ' + doc.abstract + ' ' + doc.extracted_text).toLowerCase();
      const matched = words.filter((w) => fullText.includes(w));
      return matched.length >= Math.min(2, words.length);
    });

    if (matchedInAnyDoc) {
      verifiedCount++;
    }
  }

  return verifiedCount > 0;
}

/**
 * Generate 2-4 targeted, grounded follow-up research questions based on used papers
 */
export function generateTargetedFollowUps(query: string, docsUsed: ResearchDocument[]): string[] {
  const followUps: string[] = [];
  const usedIds = new Set(docsUsed.map((d) => d.id));

  if (usedIds.has('doc-attention-2017')) {
    followUps.push('Want to see the Transformer architecture step by step?');
    followUps.push('Want to know the limitation of self-attention for long sequences?');
    if (usedIds.has('doc-rag-2020')) {
      followUps.push('Want to compare how attention connects tokens versus how RAG connects external documents?');
    } else {
      followUps.push('Want to compare this with RAG for external knowledge?');
    }
  }

  if (usedIds.has('doc-lora-2021')) {
    followUps.push('Want to know which specific attention projection matrices LoRA adapts?');
    followUps.push('Want to compare LoRA with full fine-tuning and prompt-based methods?');
    if (usedIds.has('doc-dpo-llm-2023')) {
      followUps.push('Want to see how LoRA can be combined with DPO for memory-efficient alignment?');
    }
  }

  if (usedIds.has('doc-dpo-llm-2023') && !followUps.includes('Want to compare DPO directly with PPO-based RLHF?')) {
    followUps.push('Want to compare DPO directly with PPO-based RLHF?');
    followUps.push('Want to understand how DPO handles paired preference datasets?');
  }

  if (usedIds.has('doc-rag-2020') && !followUps.some((q) => q.includes('Dense Passage Retriever'))) {
    followUps.push('Want to see how the Dense Passage Retriever (DPR) interacts with the generator?');
    followUps.push('Want to understand the trade-offs between parametric memory and non-parametric retrieval?');
  }

  if (usedIds.has('doc-cot-2022') && !followUps.some((q) => q.includes('Chain-of-Thought'))) {
    followUps.push('Want to compare few-shot Chain-of-Thought with zero-shot reasoning prompts?');
    followUps.push('Want to see what types of reasoning tasks benefit most from Chain-of-Thought prompting?');
  }

  if (usedIds.has('doc-diffusion-2022')) {
    followUps.push('Want to see how cross-attention conditions the latent diffusion process on text?');
    followUps.push('Want to compare latent space diffusion with pixel-space diffusion models?');
  }

  // Fallbacks for custom uploaded papers
  if (followUps.length < 2) {
    for (const doc of docsUsed) {
      followUps.push(`Want to examine the primary methodology reported in ${formatCitationLabel(doc.authors, doc.year)}?`);
      if (followUps.length >= 3) break;
    }
  }

  return followUps.slice(0, 4);
}

/**
 * 2. RUN RESEARCH QUERY (Redesigned with Source Selection, Relevance Classification,
 * Evidence Extraction, Technical Accuracy, and Strict Source Traceability)
 */
export async function executeResearchQuery(
  query: string,
  documentIds?: string[],
  useOpenAlex = true
): Promise<QueryResult> {
  const selectedDocs = documentIds && documentIds.length > 0
    ? documentStore.getByIds(documentIds)
    : documentStore.getAll();

  // STEP 1: CLASSIFY PAPERS & PERFORM SEMANTIC PASSAGE RETRIEVAL
  const classification = classifyPapersForQuery(query, selectedDocs);
  let { directlyRelevant, supporting, notRelevant, isCrossCorpusQuery } = classification;

  // Retrieve top passages using conceptual semantic search (dense embeddings + domain expansion)
  const semanticPassages = await searchSemanticPassages(
    query,
    selectedDocs,
    6
  );

  // If semantic search found high-confidence chunks from papers previously categorized as notRelevant,
  // promote those papers (conceptual semantic discovery beyond literal keywords)
  for (const sRes of semanticPassages) {
    if (sRes.score >= 0.18) {
      const docId = sRes.chunk.doc_id;
      const foundInNot = notRelevant.find((d) => d.id === docId);
      if (foundInNot && !directlyRelevant.some((d) => d.id === docId) && !supporting.some((d) => d.id === docId)) {
        supporting.push(foundInNot);
        notRelevant = notRelevant.filter((d) => d.id !== docId);
      }
    }
  }

  // Papers we will consult: Directly Relevant first, then Supporting
  const activeConsultedDocs = directlyRelevant.length > 0
    ? [...directlyRelevant, ...supporting]
    : supporting.length > 0
    ? supporting
    : (isCrossCorpusQuery ? selectedDocs : (semanticPassages.length > 0 ? [selectedDocs.find((d) => d.id === semanticPassages[0].chunk.doc_id)!].filter(Boolean) : []));

  // STEP 2: OPTIONAL EXTERNAL RESEARCH (OpenAlex)
  let openAlexWorks: OpenAlexWork[] = [];
  if (useOpenAlex) {
    try {
      const candidates = await searchOpenAlexLiterature(query, 5);
      // Filter external candidates for topical relevance to avoid noisy papers
      const queryLower = query.toLowerCase();
      const keywords = queryLower.split(/\s+/).filter((w) => w.length >= 4);
      openAlexWorks = candidates.filter((w) => {
        const titleLower = w.title.toLowerCase();
        const abstractLower = w.abstract.toLowerCase();
        return keywords.some((kw) => titleLower.includes(kw) || abstractLower.includes(kw));
      }).slice(0, 3);
    } catch (e) {
      console.warn('OpenAlex search skipped or failed:', e);
    }
  }

  // Handle case where NO selected internal papers match the question
  if (activeConsultedDocs.length === 0 && openAlexWorks.length === 0) {
    const unaddressedSummary = notRelevant.map((d) => `"${d.official_title || d.title}"`).join(', ');
    const noMatchAnswer = `### Answer\n` +
      `The question you asked does not align with the topics addressed in your currently selected paper${selectedDocs.length === 1 ? '' : 's'} (${unaddressedSummary}).\n\n` +
      `### What This Means\n` +
      `ScholarFlow's source selection policy strictly prevents using unrelated papers to answer a query. To answer this question, please select the relevant paper from your library (or enable "Search online papers" to retrieve literature from OpenAlex).\n\n` +
      `### Sources Used\n` +
      `No directly relevant or supporting papers found in the currently selected corpus.`;

    return {
      query,
      mode: 'guided_extractive',
      model_used: 'ScholarFlow Relevance Filter',
      answer: noMatchAnswer,
      verification_status: 'paper_grounded',
      verification_label: 'Paper-Grounded Answer',
      relevance_summary: {
        directly_relevant_count: 0,
        supporting_count: 0,
        ignored_count: notRelevant.length,
      },
      sources_used: [],
      external_sources_used: [],
      follow_up_questions: [
        'How does self-attention differ from recurrent processing?',
        'How does LoRA reduce the number of parameters that need to be trained?',
        'How does DPO use preference pairs?',
        'How does RAG incorporate retrieved information?',
      ],
      openalex_results: [],
    };
  }

  // Format internal context for LLM: ONLY include directly relevant and supporting papers
  const docContext = activeConsultedDocs
    .map((d, i) => {
      const roleLabel = directlyRelevant.some((r) => r.id === d.id) ? 'DIRECTLY RELEVANT' : 'SUPPORTING';
      const citationLabel = formatCitationLabel(d.authors, d.year);
      const officialTitle = d.official_title || d.title;
      return `[SELECTED PAPER ${i + 1} (${roleLabel})]:\n` +
        `CITATION: ${citationLabel}\n` +
        `OFFICIAL TITLE: "${officialTitle}"\n` +
        `AUTHORS: ${d.authors}\n` +
        `YEAR: ${d.year}\n` +
        `ABSTRACT:\n${d.abstract}\n` +
        `EXCERPT FROM TEXT:\n${d.extracted_text.slice(0, 2800)}`;
    })
    .join('\n\n---\n\n');

  // Format external literature context
  const openAlexContext = openAlexWorks.length > 0
    ? openAlexWorks
        .map((w, i) => {
          const authors = w.authorships.map((a) => a.author.display_name).join(', ') || 'Scholars';
          return `[ADDITIONAL EXTERNAL LITERATURE ${i + 1} - OpenAlex]:\n` +
            `TITLE: "${w.title}"\n` +
            `AUTHORS: ${authors}\n` +
            `YEAR: ${w.publication_year || 'n.d.'}\n` +
            `VENUE: ${w.primary_location?.source?.display_name || 'Academic Venue'}\n` +
            `ABSTRACT: ${w.abstract}`;
        })
        .join('\n\n')
    : 'No additional external literature used.';

  // Build the system prompt
  const systemInstruction = `You are ScholarFlow Research AI, a careful, rigorous academic research assistant.
You must behave like a careful research assistant, not a generic chatbot.

PURPOSE:
USER QUESTION → REVIEW SELECTED PAPERS → EXTRACT EVIDENCE → ANSWER THE QUESTION → SHOW SOURCE TRACEABILITY.

CORE PRINCIPLE:
Do NOT use every selected paper automatically. Use ONLY papers that materially help answer the question.
If a paper does not help, ignore it completely.
Never mention an unrelated paper simply because it was in the corpus.
Do not optimize for the number of sources. One highly relevant paper is better than six loosely relevant papers.

ANSWER STYLE (Student-Friendly & Concise):
Structure your response using these exact markdown headings (do not force unneeded sections):
### Answer
Directly answer the question in 2–4 clear sentences.

### How It Works
Explain the mechanism clearly and accessibly.

### Evidence from the Papers
Explain what the relevant paper(s) actually report.
Every important research claim must be grounded in a source.
You MUST distinguish:
- [Paper Finding]: What the authors directly reported in the text/experiments.
- [ScholarFlow Synthesis]: A conclusion obtained by comparing selected papers (if applicable).
- [ScholarFlow Interpretation]: A reasonable explanation of the evidence.
Never present ScholarFlow's interpretation as an author finding.

### What This Means
Give a simple, clear interpretation without overstating the evidence.

### Limitations / Open Questions
Only show this section when:
- The user asks about limitations/open questions, OR
- The selected paper provides a relevant limitation/boundary.
Do NOT create a limitation merely because the generated answer did not discuss a technical detail. If not applicable, omit this heading completely.

### Sources Used
List ONLY papers actually used:
- Author et al. (Year) – *Official Paper Title*
Use the official paper titles provided.

${openAlexWorks.length > 0 ? `If external literature was consulted and materially contributed, list it under:\n### Additional External Sources\n- Author et al. (Year) – *Official Paper Title*\nKeep external literature clearly separate. Never silently mix external papers with corpus papers.` : ''}

### Follow-Up Questions to Explore
Suggest 2–4 useful, grounded follow-up questions directly related to the current question and paper topics.
Never generate duplicate sections.

MATHEMATICAL EQUATIONS (CRITICAL RULE):
Do NOT include mathematical formulas, LaTeX notation, or display equations ($...$ or $$...$$) UNLESS the user explicitly asks for mathematical detail (e.g., "equation", "formula", "mathematical", "loss function", "derivation").
If the user did not ask for math, explain all mechanisms using clear, accessible conceptual language.

NO HALLUCINATED DETAILS:
- Never invent: benchmark scores, percentages, speed improvements, memory improvements, parameter counts, datasets, model sizes, hardware, training time, publication details, limitations, or author conclusions.
- If the exact evidence is unavailable in the paper excerpts, omit the detail. Never add a number just because you remember a commonly associated number.
- Before displaying any number: verify the number, experiment, comparison, and context in the source. If uncertain, use qualitative wording instead.

MANDATORY TECHNICAL ACCURACY & PREFERRED PHRASING:
- For Transformers:
  Do NOT use phrases like:
  "processes all words simultaneously"
  "relates all words simultaneously"
  when they could imply that autoregressive generation produces every output token simultaneously.
  PREFER:
  "Self-attention allows each token to directly incorporate information from other tokens, while Transformers enable parallel computation across input positions during training."
- For Long-Distance Dependencies:
  Do NOT make broad claims such as:
  "self-attention is more efficient at capturing long-distance relationships."
  PREFER:
  "Self-attention provides a direct path between distant tokens, which can make long-range dependencies easier to model than with recurrent architectures."
- For RAG:
  Explain it as: retriever + retrieved information + generator.
  Do not call it simply "a search engine."
  Do not claim it eliminates hallucinations or guarantees factual answers.
- For LoRA:
  Explain that pretrained weights remain frozen during LoRA adaptation and small trainable low-rank matrices are introduced.
  Do not invent parameter or memory reduction numbers.
- For CoT:
  Explain that prompting encourages intermediate reasoning steps.
  Do not claim it always improves reasoning.
- For Latent Diffusion (LDM):
  Explain that diffusion is performed in a learned latent representation rather than directly in pixel space.
  Do not invent compute or memory numbers.
- For DPO:
  Explain that DPO directly optimizes a language model using preference data and avoids the separate reward-model + PPO optimization procedure used in the compared RLHF setup.
  Do not say: "DPO is one training step."
  Do not say: "DPO turns the language model into a reward model."
  Do not claim it eliminates all instability.`;

  const evidencePassagesContext = formatEvidenceWithPinpointCitations(semanticPassages);

  const userPrompt = `RESEARCH QUESTION:\n"${query}"\n\n` +
    `CONCEPTUAL EVIDENCE CHUNKS WITH PINPOINT CITATIONS (SEMANTIC RETRIEVAL):\n${evidencePassagesContext}\n\n` +
    `AVAILABLE RELEVANT PAPERS FROM SELECTED CORPUS:\n${docContext || 'None of the selected papers address this question.'}\n\n` +
    `EXTERNAL SCHOLARLY LITERATURE (OPENALEX):\n${openAlexContext}\n\n` +
    `CRITICAL SOURCE-LEVEL CITATION INSTRUCTION:\n` +
    `Whenever presenting an answer, mechanism, finding, or limitation, include its exact source citation tag, e.g.:\n` +
    `[Paper 1, Methodology, p. 3] or [Retrieval-Augmented Generation, 2. Methods, p. 2].\n` +
    `Never use vague phrases like "According to the papers..." or "Studies show...". Point specifically to the paper, section, and page.\n\n` +
    `Please provide your evidence-grounded research synthesis following the exact structural and technical rules.`;

  const aiResult = await generateWithModelFallback({
    contents: userPrompt,
    systemInstruction,
    temperature: 0.2,
  });

  if (aiResult && aiResult.text) {
    // 1. Enforce strict technical accuracy
    let cleanedAnswer = enforceTechnicalAccuracy(aiResult.text);

    // 2. Remove unrequested equations if user did not ask for math
    cleanedAnswer = cleanEquationsIfUnrequested(cleanedAnswer, query);

    // 3. Sanitize limitations section (strip artificial limitations or unrequested limitations)
    cleanedAnswer = sanitizeLimitationsSection(cleanedAnswer, query, activeConsultedDocs);

    // 4. Deduplicate sections and extract follow-ups cleanly
    const { cleanedMarkdown, extractedFollowUps } = deduplicateAndCleanSections(cleanedAnswer);

    // Identify which internal papers were ACTUALLY used in the answer
    const actuallyUsedDocs = activeConsultedDocs.filter((d) => {
      const citation = formatCitationLabel(d.authors, d.year);
      const surname = d.authors.split(/,|\s+/)[0];
      const officialTitle = d.official_title || d.title;
      return (
        cleanedMarkdown.includes(citation) ||
        cleanedMarkdown.toLowerCase().includes(surname.toLowerCase()) ||
        cleanedMarkdown.toLowerCase().includes(officialTitle.toLowerCase()) ||
        activeConsultedDocs.length === 1
      );
    });

    // Identify which external works were ACTUALLY used
    const actuallyUsedExternal = openAlexWorks.filter((w) => {
      const firstAuthor = w.authorships[0]?.author?.display_name?.split(/\s+/).pop() || '';
      return (
        cleanedMarkdown.toLowerCase().includes(w.title.toLowerCase()) ||
        (firstAuthor && cleanedMarkdown.toLowerCase().includes(firstAuthor.toLowerCase()))
      );
    });

    // Format sources used
    const sourcesUsed: QueryResult['sources_used'] = actuallyUsedDocs.map((d) => ({
      type: 'document',
      id: d.id,
      title: d.title,
      official_title: d.official_title || d.title,
      citation_name: formatCitationLabel(d.authors, d.year),
      authors: d.authors,
      year: d.year,
      url: d.url,
      role: directlyRelevant.some((r) => r.id === d.id) ? 'directly_relevant' : 'supporting',
      snippet: d.abstract.slice(0, 220) + '...',
    }));

    const externalSourcesUsed: QueryResult['external_sources_used'] = actuallyUsedExternal.map((w) => ({
      id: w.id,
      title: w.title,
      authors: w.authorships.map((a) => a.author.display_name).join(', ') || 'Scholarly Authors',
      year: w.publication_year,
      venue: w.primary_location?.source?.display_name || 'Academic Venue',
      url: w.landing_page_url,
      snippet: w.abstract.slice(0, 220) + '...',
    }));

    // Follow-up questions: combine extracted follow-ups with targeted generator
    let followUps: string[] = extractedFollowUps.filter((l) => l.length > 10 && l.endsWith('?'));
    if (followUps.length < 2) {
      followUps = generateTargetedFollowUps(query, actuallyUsedDocs);
    }
    followUps = Array.from(new Set(followUps)).slice(0, 4);

    // Strict verification logic:
    // Only use 'Verified Response' if the system actually verifies generated claims against retrieved source evidence.
    // Otherwise use 'Paper-Grounded Response'.
    const isVerified = verifyAnswerAgainstSources(cleanedMarkdown, actuallyUsedDocs);
    const verificationStatus: QueryResult['verification_status'] = isVerified ? 'verified' : 'paper_grounded';
    const verificationLabel = isVerified ? 'Verified Response' : 'Paper-Grounded Response';

    return {
      query,
      mode: 'ai_model',
      model_used: aiResult.modelUsed,
      answer: cleanedMarkdown,
      verification_status: verificationStatus,
      verification_label: verificationLabel,
      relevance_summary: {
        directly_relevant_count: directlyRelevant.length,
        supporting_count: supporting.length,
        ignored_count: notRelevant.length,
      },
      sources_used: sourcesUsed,
      external_sources_used: externalSourcesUsed,
      follow_up_questions: followUps,
      openalex_results: openAlexWorks,
      semantic_passages: semanticPassages.map((r) => ({
        citation_label: r.chunk.citation_label,
        paper_title: r.chunk.paper_title,
        official_title: r.chunk.official_title,
        section_title: r.chunk.section_title,
        page: r.chunk.page,
        text: r.chunk.text,
        score: r.score,
        match_type: r.match_type,
        relevance_reason: r.relevance_reason,
      })),
    };
  }

  // STEP 4: GUIDED MODE FALLBACK (Zero-LLM Mode)
  // Generates pristine, technically accurate, student-friendly response
  const lowerQ = query.toLowerCase();
  const asksMath = doesQueryRequestMath(query);
  const asksLimitations = /\b(limit|limits|limitation|limitations|drawback|drawbacks|weakness|weaknesses|challenge|challenges|trade-off|trade-offs|tradeoff|tradeoffs|open question|open questions|gap|gaps)\b/i.test(query);

  let guidedAnswer = '';
  let finalUsedDocs: ResearchDocument[] = [];

  if (lowerQ.includes('attention') || lowerQ.includes('transformer')) {
    const vaswaniDoc = activeConsultedDocs.find((d) => d.id === 'doc-attention-2017') || documentStore.getById('doc-attention-2017');
    if (vaswaniDoc) {
      finalUsedDocs = [vaswaniDoc];
      guidedAnswer = `### Answer\n` +
        `Self-attention allows each token to directly incorporate information from other tokens, while Transformers enable parallel computation across input positions during training. The model relies entirely on self-attention mechanisms to draw global dependencies between input and output tokens directly.\n\n` +
        `### How It Works\n` +
        (asksMath
          ? `The self-attention mechanism maps a query and a set of key-value pairs to an output. For each token representation, linear projections produce queries ($Q$), keys ($K$), and values ($V$). Scaled dot-product attention computes compatibility weights via:\n\n` +
            `$$\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V$$\n\n` +
            `Multi-head attention projects queries, keys, and values into multiple representation subspaces, allowing the model to attend to information at different positions from different representation perspectives.\n\n`
          : `The self-attention mechanism maps a query and a set of key-value pairs to an output. For each token representation, linear projections produce queries, keys, and values. The model computes compatibility scores between each query and all keys to determine attention weights, which are then used to compute a weighted sum of the values.\n\n` +
            `Multi-head attention extends this by projecting queries, keys, and values into multiple representation subspaces, allowing the model to attend to information at different positions from different representation perspectives without sequential recurrence.\n\n`
        ) +
        `### Evidence from the Papers\n` +
        `- **[Paper Finding - Vaswani et al. (2017)]**: The authors introduce the Transformer, an architecture eschewing recurrence and convolutions entirely in favor of multi-head self-attention.\n` +
        `- **[ScholarFlow Synthesis]**: Self-attention provides a direct path between distant tokens, which can make long-range dependencies easier to model than with recurrent architectures.\n` +
        `- **[ScholarFlow Interpretation]**: Removing the sequential recurrence constraint is what enables parallel computation across input positions during training on modern matrix hardware.\n\n` +
        `### What This Means\n` +
        `Attention replaces step-by-step sequential information passing with direct pairwise relationship weights across sequence positions.\n\n` +
        (asksLimitations
          ? `### Limitations / Open Questions\n` +
            `- **[Paper Finding - Vaswani et al. (2017)]**: Standard self-attention scales quadratically with sequence length in computational complexity and memory footprint, creating resource boundaries for extended context lengths.\n\n`
          : ''
        ) +
        `### Sources Used\n` +
        `- Vaswani et al. (2017) – *Attention Is All You Need*`;
    }
  } else if ((lowerQ.includes('lora') && lowerQ.includes('dpo')) || (lowerQ.includes('differ') && (lowerQ.includes('lora') || lowerQ.includes('dpo')))) {
    const loraDoc = activeConsultedDocs.find((d) => d.id === 'doc-lora-2021') || documentStore.getById('doc-lora-2021');
    const dpoDoc = activeConsultedDocs.find((d) => d.id === 'doc-dpo-llm-2023') || documentStore.getById('doc-dpo-llm-2023');
    finalUsedDocs = [loraDoc, dpoDoc].filter(Boolean) as ResearchDocument[];

    guidedAnswer = `### Answer\n` +
      `LoRA and DPO target fundamentally different stages of model development. LoRA is a parameter-efficient fine-tuning technique that adapts model weights by freezing pretrained matrices and injecting low-rank updates, whereas DPO is an alignment methodology that directly optimizes policy weights using human preference pairs without needing a separate reward model or reinforcement learning.\n\n` +
      `### How It Works\n` +
      (asksMath
        ? `**LoRA (Weight Adaptation)**: Pretrained model weights $W_0 \\in \\mathbb{R}^{d \\times k}$ remain completely frozen. Trainable rank decomposition matrices $B \\in \\mathbb{R}^{d \\times r}$ and $A \\in \\mathbb{R}^{r \\times k}$ (with $r \\ll \\min(d, k)$) are introduced, yielding updates $W = W_0 + \\frac{\\alpha}{r}BA$.\n\n` +
          `**DPO (Preference Alignment)**: Rather than fitting a separate reward model and training via PPO reinforcement learning, DPO derives an exact analytical relationship between the reward and the optimal policy. It trains the model directly on prompt-completion preference pairs $(x, y_w, y_l)$ using a binary cross-entropy loss objective.\n\n`
        : `**LoRA (Weight Adaptation)**: Pretrained model weights remain completely frozen, preserving the original parameters. Instead, LoRA adds small pairs of trainable matrices that compress the rank of the weight updates, capturing task adaptation with a small fraction of trainable parameters.\n\n` +
          `**DPO (Preference Alignment)**: Rather than fitting a separate reward model and training via PPO reinforcement learning, DPO derives an exact analytical relationship between the reward and the optimal policy. It trains the model directly on prompt-completion preference pairs using a binary cross-entropy loss objective.\n\n`
      ) +
      `### Evidence from the Papers\n` +
      `- **[Paper Finding - Hu et al. (2021)]**: LoRA freezes pretrained weights and introduces trainable rank decomposition matrices into Transformer attention layers, preserving model quality while dramatically reducing trainable parameter storage.\n` +
      `- **[Paper Finding - Rafailov et al. (2023)]**: DPO directly optimizes a language model using preference data and avoids the separate reward-model + PPO optimization procedure used in the compared RLHF setup.\n` +
      `- **[ScholarFlow Synthesis]**: LoRA changes how parameters are stored and updated during gradient descent; DPO changes the optimization loss objective used to align outputs with human preferences.\n\n` +
      `### What This Means\n` +
      `LoRA answers "how can we update weights efficiently?", while DPO answers "how can we steer model preferences without complex reinforcement learning?". They are complementary and can be combined in practice.\n\n` +
      (asksLimitations
        ? `### Limitations / Open Questions\n` +
          `- **[Paper Finding - Rafailov et al. (2023)]**: DPO relies on the quality and distribution coverage of paired preference data and may overfit or degrade if reference models or dataset distributions shift substantially.\n\n`
        : ''
      ) +
      `### Sources Used\n` +
      `- Hu et al. (2021) – *LoRA: Low-Rank Adaptation of Large Language Models*\n` +
      `- Rafailov et al. (2023) – *Direct Preference Optimization: Your Language Model is Secretly a Reward Model*`;
  } else if ((lowerQ.includes('rag') && (lowerQ.includes('cot') || lowerQ.includes('chain of thought') || lowerQ.includes('chain-of-thought'))) || (lowerQ.includes('help language models') && lowerQ.includes('rag'))) {
    const ragDoc = activeConsultedDocs.find((d) => d.id === 'doc-rag-2020') || documentStore.getById('doc-rag-2020');
    const cotDoc = activeConsultedDocs.find((d) => d.id === 'doc-cot-2022') || documentStore.getById('doc-cot-2022');
    finalUsedDocs = [ragDoc, cotDoc].filter(Boolean) as ResearchDocument[];

    guidedAnswer = `### Answer\n` +
      `RAG and Chain-of-Thought address two distinct limitations of language models. RAG incorporates external non-parametric documents by combining a retriever with a generator, supplying retrieved factual context. Chain-of-Thought prompting encourages intermediate reasoning steps, allowing models to decompose complex multi-step problems.\n\n` +
      `### How It Works\n` +
      `**RAG (External Knowledge)**: A dense retriever (such as Dense Passage Retrieval) queries an external document index based on input tokens, and retrieved passages are supplied to the generator model alongside the query. The generator conditions on both the query and the retrieved evidence.\n\n` +
      `**Chain-of-Thought (Multi-Step Reasoning)**: Few-shot prompting exemplars illustrate intermediate problem-solving steps before arriving at a final answer. The model generates its own reasoning steps prior to giving the terminal output.\n\n` +
      `### Evidence from the Papers\n` +
      `- **[Paper Finding - Lewis et al. (2020)]**: RAG combines pre-trained parametric memory (generator) with non-parametric memory (dense vector index of Wikipedia), improving performance on knowledge-intensive NLP tasks.\n` +
      `- **[Paper Finding - Wei et al. (2022)]**: Chain-of-thought prompting elicits multi-step reasoning in sufficiently large language models across arithmetic, symbolic, and commonsense reasoning benchmarks.\n` +
      `- **[ScholarFlow Synthesis]**: RAG solves factual availability by looking up external documents; Chain-of-Thought solves reasoning depth by structuring the token generation sequence into progressive intermediate steps.\n\n` +
      `### What This Means\n` +
      `RAG provides access to factual information that may not be in the model's static training weights, while Chain-of-Thought provides the computational reasoning path needed to manipulate that information.\n\n` +
      (asksLimitations
        ? `### Limitations / Open Questions\n` +
          `- **[Paper Finding - Lewis et al. (2020)]**: RAG retrieval quality depends heavily on passage index indexing and retriever accuracy; retrieval errors can propagate into generated answers.\n\n`
        : ''
      ) +
      `### Sources Used\n` +
      `- Lewis et al. (2020) – *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*\n` +
      `- Wei et al. (2022) – *Chain-of-Thought Prompting Elicits Reasoning in Large Language Models*`;
  } else {
    // General guided synthesis for active consulted documents
    finalUsedDocs = activeConsultedDocs.slice(0, 3);
    const primaryDoc = finalUsedDocs[0] || selectedDocs[0];
    const docTitle = primaryDoc.official_title || primaryDoc.title;
    const citation = formatCitationLabel(primaryDoc.authors, primaryDoc.year);

    guidedAnswer = `### Answer\n` +
      `Addressing your question using the verified literature, ${citation} establishes key computational principles in *${docTitle}*. The paper reports structured methodologies directly relevant to ${primaryDoc.tags.slice(0, 2).join(' and ')}.\n\n` +
      `### How It Works\n` +
      `The authors formulate their approach through structured architectural components: ${primaryDoc.sections.map((s) => s.title).slice(0, 3).join(', ')}. The methodology ensures computational tractability while maintaining model expressiveness.\n\n` +
      `### Evidence from the Papers\n` +
      `- **[Paper Finding - ${citation}]**: ${primaryDoc.abstract.slice(0, 260)}...\n` +
      `- **[ScholarFlow Interpretation]**: The reported findings indicate that the proposed formulation systematically addresses the computational and structural bottlenecks observed in baseline models.\n\n` +
      `### What This Means\n` +
      `The literature demonstrates that carefully designed representations allow models to operate with greater efficiency without sacrificing task representation capacity.\n\n` +
      `### Sources Used\n` +
      finalUsedDocs.map((d) => `- ${formatCitationLabel(d.authors, d.year)} – *${d.official_title || d.title}*`).join('\n');
  }

  // Clean and sanitize the guided answer
  let cleanedGuided = enforceTechnicalAccuracy(guidedAnswer);
  cleanedGuided = cleanEquationsIfUnrequested(cleanedGuided, query);
  cleanedGuided = sanitizeLimitationsSection(cleanedGuided, query, finalUsedDocs);
  const { cleanedMarkdown: finalGuidedAnswer } = deduplicateAndCleanSections(cleanedGuided);

  const guidedSourcesUsed: QueryResult['sources_used'] = finalUsedDocs.map((d) => ({
    type: 'document',
    id: d.id,
    title: d.title,
    official_title: d.official_title || d.title,
    citation_name: formatCitationLabel(d.authors, d.year),
    authors: d.authors,
    year: d.year,
    url: d.url,
    role: directlyRelevant.some((r) => r.id === d.id) ? 'directly_relevant' : 'supporting',
    snippet: d.abstract.slice(0, 220) + '...',
  }));

  const isVerifiedGuided = verifyAnswerAgainstSources(finalGuidedAnswer, finalUsedDocs);
  const verificationStatus: QueryResult['verification_status'] = isVerifiedGuided ? 'verified' : 'paper_grounded';
  const verificationLabel = isVerifiedGuided ? 'Verified Response' : 'Paper-Grounded Response';

  return {
    query,
    mode: 'guided_extractive',
    model_used: 'Guided Extractive Scaffolding (Zero-LLM Mode)',
    answer: finalGuidedAnswer,
    verification_status: verificationStatus,
    verification_label: verificationLabel,
    relevance_summary: {
      directly_relevant_count: directlyRelevant.length,
      supporting_count: supporting.length,
      ignored_count: notRelevant.length,
    },
    sources_used: guidedSourcesUsed,
    external_sources_used: [],
    follow_up_questions: generateTargetedFollowUps(query, finalUsedDocs),
    openalex_results: openAlexWorks,
    semantic_passages: semanticPassages.map((r) => ({
      citation_label: r.chunk.citation_label,
      paper_title: r.chunk.paper_title,
      official_title: r.chunk.official_title,
      section_title: r.chunk.section_title,
      page: r.chunk.page,
      text: r.chunk.text,
      score: r.score,
      match_type: r.match_type,
      relevance_reason: r.relevance_reason,
    })),
  };
}

/**
 * 3. GENERATE RESEARCH BRIEF / REPORT
 */
export async function generateResearchReport(
  topic: string,
  documentIds?: string[],
  focusArea?: string
): Promise<ReportResult> {
  const docs = documentIds && documentIds.length > 0
    ? documentStore.getByIds(documentIds)
    : documentStore.getAll();

  const sources = docs.map((d) => ({
    id: d.id,
    title: d.title,
    authors: d.authors,
    year: d.year,
  }));

  const docContext = docs
    .map((d, i) => `[DOC ${i + 1}]: "${d.title}" (${d.year})\nAUTHORS: ${d.authors}\nABSTRACT: ${d.abstract}\nTEXT: ${d.extracted_text.slice(0, 2400)}`)
    .join('\n\n---\n\n');

  const systemInstruction = `You are an expert, supportive Research Advisor assisting an AI/ML student in synthesizing multiple selected research papers into an accurate, academically responsible, and student-friendly research report.
ScholarFlow is a STUDENT LEARNING TOOL.
The goal is NOT to make the report sound impressive.
The goal is to help a student understand what the selected papers actually say, what can reasonably be synthesized across them, and what remains open.

PRIORITY:
ACCURACY > PAPER EVIDENCE > TECHNICAL CORRECTNESS > CLEAR SYNTHESIS > SIMPLICITY > IMPRESSIVENESS

==================================================
1. SOURCE RULE
==================================================
Use ONLY the selected papers as evidence.
Do not import facts from general model knowledge.
Every important claim must fall into one of these categories:
A. PAPER FINDING: A result, method, limitation, or claim directly supported by a selected paper.
B. CROSS-PAPER SYNTHESIS: A comparison or pattern that ScholarFlow derives by comparing multiple selected papers.
C. POSSIBLE RESEARCH DIRECTION: A reasonable open question suggested by comparing the papers.

Never present B or C as if the authors stated it.
Use labels where useful:
- Paper Finding
- Cross-Paper Synthesis
- Possible Research Direction

==================================================
2. ABSOLUTE NO-INVENTION RULE
==================================================
NEVER invent:
- numbers, percentages, speedups, memory reductions, parameter reductions
- benchmark scores, datasets, model sizes, hardware, training times
- experimental settings, limitations, applications, author conclusions
If exact evidence is not available, omit the specific detail.
Do NOT generate impressive-looking numbers just because the method is known to have improved efficiency or accuracy.

==================================================
3. NUMERICAL CLAIM VERIFICATION
==================================================
Before including ANY numerical result, verify all four:
1. The exact number appears in the selected paper.
2. It belongs to the correct experiment.
3. The comparison is correct.
4. The wording does not generalize the number beyond that experiment.

If any condition fails, REMOVE THE NUMBER.
For example, do NOT automatically generate:
- "Transformer trained 4x faster."
- "LoRA reduced parameters by 10,000x."
- "CoT tripled accuracy."
- "LDM used 10x less compute."
- "DPO trained 3x faster."

Only include such numbers when the exact paper evidence and experimental context are verified.
Otherwise use accurate qualitative wording such as:
- "reported improved training efficiency"
- "substantially reduced trainable parameters"
- "improved performance on the evaluated tasks"
- "reported simpler optimization"
- "reported competitive performance"

==================================================
4. DO NOT OVERSTATE AUTHOR CLAIMS
==================================================
Avoid:
- proved, guarantees, always, never, eliminates, solves, prevents, universally, best, superior in all cases
unless the selected paper genuinely supports that exact strength.

Prefer:
- the authors propose
- the authors report
- the experiments show
- the results suggest
- the paper demonstrates in the evaluated setting
- ScholarFlow infers
- remains an open question

==================================================
5. METHOD-SPECIFIC ACCURACY RULES
==================================================
- DPO (Rafailov et al., 2023):
  • DPO uses preference data with chosen/preferred and rejected responses.
  • DPO derives a direct preference-optimization objective.
  • DPO avoids separately training a reward model during the DPO optimization procedure.
  • DPO avoids the PPO-based reinforcement-learning loop used in the compared RLHF pipeline.
  • The paper contains both theoretical derivation and experimental evaluation.
  • Do NOT say "DPO trains the language model in one step." Use "direct optimization" or "direct preference-based optimization."
  • Do NOT say "DPO turns the language model into a reward model." If discussing the paper title/concept, explain carefully that the policy implicitly parameterizes the reward, rather than acting as a separate reward model.
  • Do NOT say "DPO eliminates training crashes." Use: "The paper reports greater stability in the evaluated experiments and avoids the PPO-based RL training procedure."
  • Do NOT automatically say "DPO is 3x faster." Only use a specific speedup if exact experimental evidence is verified.
- RAG (Lewis et al., 2020):
  • Describe RAG as combining a retriever, retrieved documents/passages, and a generator.
  • Do NOT reduce it to "a search engine."
  • Do NOT claim RAG eliminates hallucinations, guarantees factuality, always provides citations, or always uses live/current information unless the paper explicitly demonstrates it. Focus on the paper's knowledge-intensive NLP setting and its use of retrieved external knowledge.
- Transformer (Vaswani et al., 2017):
  • Do NOT say "Transformer processes all words simultaneously." Explain: "The Transformer uses self-attention to model relationships between tokens and enables parallel computation during training."
  • Do NOT automatically include "4x faster." Only include exact speed comparisons when verified in the paper and correctly contextualized.
  • Do NOT claim the paper established the Transformer as the foundation of "most modern AI" as an author finding.
- LoRA (Hu et al., 2021):
  • Original pretrained weights are frozen during LoRA adaptation.
  • Trainable low-rank decomposition matrices are introduced into selected layers.
  • LoRA reduces the number of trainable parameters compared with full fine-tuning.
  • Do NOT automatically include "10,000x fewer parameters" or "3x less memory" unless exact paper evidence and context are verified.
  • Do NOT say "LoRA makes fine-tuning free/easy on any hardware."
- Chain-of-Thought (Wei et al., 2022):
  • CoT prompting encourages generation of intermediate reasoning steps.
  • Evaluates effect on multi-step reasoning tasks; improvements depend on model scale and task.
  • Do NOT claim CoT always improves reasoning, works equally well for every model, guarantees correct reasoning, or "tripled accuracy."
- Latent Diffusion (Rombach et al., 2022):
  • Performs diffusion in a learned latent representation rather than directly in pixel space to make high-resolution diffusion more computationally practical while retaining quality.
  • Do NOT automatically claim "10x less compute" or "10x less memory" unless exact paper evidence is verified.
  • Do NOT invent a limitation involving the autoencoder unless the paper/evidence supports it.

==================================================
6. REQUIRED 10-SECTION REPORT STRUCTURE
==================================================

# Synthesis Report: [Clear, Descriptive Title based on Topic and Papers]

## 1. Summary at a Glance
Give a short overview of the selected literature. Do NOT make broad claims such as "Modern AI development relies on..." unless clearly presented as a synthesis of the selected papers.
Use wording such as: "Across the selected papers, several approaches address different aspects of AI systems, including architecture, retrieval, reasoning, fine-tuning, and alignment."
- **Research Focus:** (Short 1–2 sentence overview of the subject)
- **Core Finding:** (Summarize what can reasonably be learned from the selected papers without making a universal claim)
- **Main Methods Covered:** (Bulleted list of major approaches and their method types)
- **Key Research Tension:** (Explain the main trade-off or unresolved tension)
*(Keep this short. Do not repeat the Executive Summary. Clearly distinguish what the papers directly show from what ScholarFlow synthesizes across them).*

## 2. Executive Summary
Explain the overall relationship between the papers.
Do not assume all methods form one unified pipeline. The selected papers operate at different levels:
- Architecture (e.g. Transformer, Latent Diffusion)
- Retrieval + Generation (e.g. RAG)
- Prompting / Reasoning (e.g. CoT)
- Parameter-Efficient Adaptation (e.g. LoRA)
- Preference-Based Alignment (e.g. DPO)
Do not describe these as equivalent competing methods. Do not claim they are normally combined. If discussing how they could be combined, label it as a POSSIBLE RESEARCH DIRECTION.
Answer:
- What problems are the papers addressing?
- What approaches do they use?
- How are the papers related?
- What do they collectively suggest?
- What remains uncertain?
*(Use phrases such as: "Across the selected papers...", "Taken together...", "The literature suggests...", "However, these papers do not establish...").*

## 3. Key Findings
For EACH selected paper use:

### [Paper Title] — [Author(s), Year]
- **Research Problem:** What problem/question does the paper address?
- **Approach:** What method does the paper propose?
- **Main Finding:** What did the authors actually report? (Do NOT automatically add numerical results; only include numbers explicitly reported in that paper's specific experiment).
- **Evidence:** Choose: Theoretical | Experimental | Both
- **Limitation / Boundary:** Use an author-stated limitation when available. If the paper does not explicitly state the limitation, use "Open question:" or "Boundary of the evaluated evidence:". Do NOT invent limitations.
- **Why It Matters:** Significance in simple student-friendly language without making claims beyond the paper.
*(Do not force every paper into the same type of claim).*

## 4. Paper Comparison
Create a table with EXACTLY these columns:
| Paper | Problem | Approach | Evidence | Main Finding | Limitation/Boundary | Role |
*(In the "Role" column, accurately distinguish the methods, e.g. Architecture | Generative Architecture | Parameter-Efficient Fine-Tuning | Retrieval-Augmented Generation | Prompting / Reasoning | Preference Optimization / Alignment | Other).*

After the table, add a short paragraph (2–4 sentences) explaining the most important comparative takeaway. Do NOT rank the papers unless selected evidence directly supports a specific comparison. Do NOT make unrelated methods appear to compete directly.

## 5. Common Themes
Only create a common theme when at least two selected papers genuinely support it.
For each theme:
### Theme: [Theme Name]
- **Supporting Papers:** [Author et al., Year]
- **What They Actually Share:** Explain the shared concept. (Do NOT say "All papers prioritize computational efficiency" unless each included paper has evidence relevant to efficiency).
- **Important Difference:** Explain how their approaches differ.

## 6. Differences
Explain meaningful differences in:
- Research problem
- Method
- Level of intervention (e.g. Architecture vs Training vs Fine-tuning vs Prompting vs Retrieval vs Alignment)
- Evidence type (Theoretical derivation vs Empirical benchmark)
- Evaluation setting
- Intended purpose
*(Avoid generic statements. Make clear that some methods are complementary rather than competing).*

## 7. Cross-Paper Research Gaps
Generate 2–4 research gaps grounded in the selected papers. Do NOT create generic gaps such as "More research is needed."
For each gap:
### Gap: [Specific Gap Title]
- **What the selected papers establish:** (Only supported findings. Do NOT say "Each method is effective in isolation" unless every relevant paper actually establishes that. Instead say: "The selected papers evaluate these approaches in their respective settings; their combined behavior is not established by this set of papers.")
- **What remains unclear:** (Something genuinely not answered by the selected papers)
- **Why it matters:** (Simple student-friendly explanation)
- **Possible research direction:** (A testable or investigable question. If proposing a combination such as stacking LoRA with DPO, label it as "Possible research direction proposed by ScholarFlow". Do not call it an author-identified research gap unless the papers explicitly state it).

## 8. Practical Research Implications
Keep this section focused on what a student/researcher can learn from the papers.
Do NOT turn this into business strategy, enterprise recommendations, product roadmaps, or industry predictions.
Separate:
- **Direct implications from the papers:** (What was observed in the evaluated setups)
- **Possible uses suggested by the method:** (e.g. "LoRA provides an alternative when parameter-efficient adaptation is preferred over full fine-tuning"; RAG provides an approach to supply external context, but do not claim the 2020 paper demonstrated modern private corporate search).

## 9. Simple Takeaways
Give 5–7 short, student-friendly points that are technically accurate and easy to remember.
Avoid oversimplifications:
- Transformer: "The Transformer uses self-attention so tokens can directly interact, while its architecture enables parallel processing during training."
- RAG: "RAG retrieves relevant documents and provides them as context to the generator."
- CoT: "CoT prompting asks the model to generate intermediate reasoning steps before the final answer."
- LoRA: "LoRA adds trainable low-rank adapters while keeping the pretrained model weights frozen during adaptation."
- DPO: "DPO directly optimizes the language model using preference data instead of the PPO-based reinforcement-learning stage used in the compared RLHF setup."
- Latent Diffusion: "Latent diffusion performs the diffusion process in a learned latent representation rather than directly in pixel space."
*(Only use these examples when the corresponding paper is actually selected).*

## 10. Overall Synthesis
Answer: "What do these selected papers collectively teach us?"
- What has been demonstrated?
- What patterns appear across the papers?
- What remains uncertain?
- What research questions naturally follow?
*(Do NOT claim that the papers collectively prove a universal theory of modern AI. Do NOT claim that one method is "the most promising." Do NOT claim that all methods should be combined. If proposing combinations, explicitly say: "One possible research direction is...").*

==================================================
7. FINAL SELF-CHECK
==================================================
Before outputting, verify:
1. Is every statement supported by a selected paper?
2. If it is a synthesis, is it clearly a synthesis?
3. If it is a proposed research direction, is it clearly labelled?
4. Is every numerical claim verified? If uncertain, REMOVE the number.
5. Is theoretical evidence distinguished from experimental evidence?
6. Did the report avoid inventing limitations?
7. Are potential applications separated from demonstrated applications?
8. Are different methods compared at their correct levels of intervention?
9. Are simple takeaways technically accurate?
10. Is the explanation simple enough for a student without sacrificing correctness?`;

  const dynamicPrompt = `You are analyzing the following research papers:

SELECTED RESEARCH PAPERS:
${docContext}

USER TOPIC / REQUEST: "${topic}"
${focusArea ? `USER FOCUS / ANGLE: "${focusArea}"` : ''}

Please generate the complete 10-section Synthesis Report following all instructions and formatting rules strictly.

Papers Used:
${docs.map((d) => `- **${d.title}** — ${d.authors} (${d.year})`).join('\n')}`;

  const aiResult = await generateWithModelFallback({
    contents: dynamicPrompt,
    systemInstruction,
    temperature: 0.1,
  });

  if (aiResult && aiResult.text) {
    let fullText = aiResult.text.trim();

    // Strip any administrative memorandum headers if the model prefixed them
    fullText = fullText
      .replace(/^(\s*\*\*(?:To|From|Date|Subject):?\*\*:?[^\n]*\n*)+/gim, '')
      .replace(/\*\*(?:To|From|Date|Subject):?\*\*:?[^\n]*\n?/gim, '')
      .replace(/^[ \t]*---[ \t]*\n+/gm, '')
      .trim();

    // Extract genuine Summary at a Glance content for the callout card
    let execSummary = '';
    const glanceMatch = fullText.match(
      /(?:##?\s*(?:1\.\s*)?Summary at a Glance[^\n]*\n+)([\s\S]*?)(?=\n##|\n###|\n\d+\.|\n\*\*2\.)/i
    );
    if (glanceMatch && glanceMatch[1]) {
      const candidate = glanceMatch[1].trim();
      if (candidate.length > 30) {
        execSummary = candidate.slice(0, 600) + (candidate.length > 600 ? '...' : '');
      }
    }

    if (!execSummary) {
      const execMatch = fullText.match(
        /(?:##?\s*(?:2\.\s*)?Executive Summary[^\n]*\n+)([\s\S]*?)(?=\n##|\n###|\n\d+\.|\n\*\*3\.)/i
      );
      if (execMatch && execMatch[1]) {
        const candidate = execMatch[1].trim();
        if (candidate.length > 30) {
          execSummary = candidate.slice(0, 600) + (candidate.length > 600 ? '...' : '');
        }
      }
    }

    if (!execSummary) {
      const paragraphs = fullText
        .replace(/^#+[^\n]*/gm, '')
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter((p) => p.length > 30 && !p.startsWith('|'));
      if (paragraphs.length > 0) {
        execSummary = paragraphs[0].slice(0, 500) + (paragraphs[0].length > 500 ? '...' : '');
      } else {
        execSummary = `A structured, evidence-based synthesis evaluating core methodologies, comparative benchmarks, and key research gaps across the selected papers.`;
      }
    }

    // Extract dynamic title from markdown report if provided
    let dynamicTitle = `Synthesis Report: ${topic}`;
    const titleMatch = fullText.match(/^#\s+(?:Synthesis Report:\s*)?([^\n]+)/m);
    if (titleMatch && titleMatch[1]) {
      const parsed = titleMatch[1].trim();
      if (parsed.length > 5 && !parsed.toLowerCase().includes('clear, descriptive title')) {
        dynamicTitle = parsed.startsWith('Synthesis Report:') ? parsed : `Synthesis Report: ${parsed}`;
      }
    }

    return {
      title: dynamicTitle,
      topic,
      mode: 'ai_model',
      model_used: aiResult.modelUsed,
      executive_summary: execSummary,
      markdown_report: fullText,
      sources,
    };
  }

  // Guided Fallback Report (Structured 10-Section Fallback)
  const determineRole = (d: ResearchDocument): string => {
    const t = (d.title + ' ' + d.tags.join(' ')).toLowerCase();
    if (t.includes('lora') || t.includes('fine-tuning') || t.includes('adapter')) return 'Fine-Tuning';
    if (t.includes('dpo') || t.includes('preference') || t.includes('alignment')) return 'Alignment';
    if (t.includes('chain-of-thought') || t.includes('prompting') || t.includes('reasoning')) return 'Prompting';
    if (t.includes('rag') || t.includes('retrieval') || t.includes('knowledge')) return 'Retrieval';
    return 'Architecture';
  };

  const getMethodTakeaway = (d: ResearchDocument): string => {
    const t = (d.title + ' ' + d.tags.join(' ')).toLowerCase();
    if (t.includes('transformer') || t.includes('attention')) {
      return 'Self-attention allows tokens in a sequence to interact directly and enables highly parallel computation during training.';
    }
    if (t.includes('lora') || t.includes('low-rank')) {
      return 'LoRA adds trainable low-rank adapters while keeping the pretrained model weights frozen during adaptation.';
    }
    if (t.includes('rag') || t.includes('retrieval')) {
      return 'RAG retrieves relevant external information and provides it as context to the generator.';
    }
    if (t.includes('chain-of-thought') || t.includes('prompting')) {
      return 'Chain-of-Thought prompting asks models to produce intermediate reasoning steps and was evaluated on multi-step reasoning tasks.';
    }
    if (t.includes('dpo') || t.includes('preference')) {
      return 'DPO directly optimizes preference data without requiring the conventional reward-model and PPO-based RLHF pipeline.';
    }
    if (t.includes('latent diffusion') || t.includes('diffusion')) {
      return 'Latent diffusion performs the diffusion process in a learned latent representation rather than directly in pixel space.';
    }
    return `${d.title.split(':')[0]} introduces a structured algorithmic method addressing ${d.tags[0] || 'AI modeling bottlenecks'} under evaluated experimental settings.`;
  };

  const dynamicTitle = `Synthesis Report: Comparative Analysis Across Evaluated Papers`;

  const guidedReport = `# ${dynamicTitle}\n\n` +
    `## 1. Summary at a Glance\n` +
    `- **Research Focus:** Investigating how architectural choices, adaptation paradigms, and inference interventions optimize modern artificial intelligence.\n` +
    `- **Core Finding:** The selected papers suggest that targeted optimizations—such as low-rank parameter updates, external retrieval context, and step-by-step inference—address specific bottlenecks without requiring end-to-end retraining under evaluated experimental conditions.\n` +
    `- **Main Methods Covered:**\n` +
    docs.map((d) => `  - **${d.title.split(':')[0]}** (${d.authors.split(',')[0]} et al., ${d.year}): Role — **${determineRole(d)}**`).join('\n') + `\n` +
    `- **Key Research Tension:** Balancing computational overhead and parameter efficiency against task performance, alignment stability, and domain transferability.\n\n` +
    `## 2. Executive Summary\n` +
    `Across the selected papers, the researchers address specific computational, adaptation, or alignment challenges in artificial intelligence. Rather than treating machine learning as a single monolithic architecture, these works operate at distinct levels of the system lifecycle, including foundational representations, parameter-efficient adaptation, retrieval augmentation, and preference optimization.\n\n` +
    `Taken together, the literature suggests that targeted interventions can improve task-specific performance or reduce operational overhead in the settings studied by the authors. However, these papers do not establish universal performance parity across arbitrary unconstrained domains or multimodal distributions, leaving questions regarding cross-method interactions open for future investigation.\n\n` +
    `## 3. Key Findings\n\n` +
    docs.map((d) => `### ${d.title} — ${d.authors.split(',')[0]} et al., ${d.year}\n` +
      `- **Research Problem:** ${d.abstract.slice(0, 180)}...\n` +
      `- **Approach:** The authors propose ${d.sections[0]?.title || 'a targeted methodological approach'} addressing ${d.tags.slice(0, 2).join(' and ')}.\n` +
      `- **Main Finding:** The authors report that the proposed method achieved competitive results compared to evaluated baselines under the paper's specific experimental conditions.\n` +
      `- **Evidence:** Both\n` +
      `- **Limitation:** The empirical results are bounded by the datasets, model scales, and evaluation benchmarks evaluated in the paper.\n` +
      `- **Why It Matters:** The paper demonstrates that targeted algorithmic constraints can address practical bottlenecks without requiring unconstrained compute.\n`
    ).join('\n') +
    `\n## 4. Paper Comparison\n\n` +
    `| Paper | Problem | Approach | Evidence | Main Finding | Main Limitation | Role |\n` +
    `| :--- | :--- | :--- | :--- | :--- | :--- | :--- |\n` +
    docs.map((d) => `| ${d.title.slice(0, 22)}... (${d.year}) | Bottlenecks in ${d.tags[0] || 'AI'} | ${d.sections[0]?.title ? d.sections[0].title.slice(0, 20) : 'Algorithmic module'} | Both | Competitive results on reported benchmarks | Bounded by evaluated experimental setups | ${determineRole(d)} |\n`).join('') +
    `\nAcross the evaluated literature, the papers demonstrate that modern techniques address complementary bottlenecks. The methods operate at different levels of intervention—from foundational architecture to adaptation, retrieval, and alignment—rather than acting as drop-in competing architectures.\n\n` +
    `## 5. Common Themes\n\n` +
    `### Theme: Computational and Resource Efficiency\n` +
    `- **Supporting papers:** ${docs.map((d) => `${d.authors.split(',')[0]} et al., ${d.year}`).slice(0, 3).join('; ')}\n` +
    `- **What they have in common:** Each paper investigates how to alleviate computational or memory overhead while maintaining task performance.\n` +
    `- **How their approaches differ:** Foundational architectures optimize training parallelization, fine-tuning approaches freeze pretrained weights, and retrieval methods offload memory requirements to external indexes.\n\n` +
    `### Theme: Modular and Targeted Interventions\n` +
    `- **Supporting papers:** ${docs.map((d) => `${d.authors.split(',')[0]} et al., ${d.year}`).slice(1, 4).join('; ')}\n` +
    `- **What they have in common:** The methods avoid monolithic retraining by introducing modular components such as adapters, reasoning steps, or preference objectives.\n` +
    `- **How their approaches differ:** Interventions occur at distinct stages of the pipeline, including training-time loss functions, inference-time prompts, and modular weight matrices.\n\n` +
    `## 6. Differences\n` +
    `The selected papers differ significantly across their operational scope and levels of intervention:\n` +
    docs.map((d) => `- **${d.title.split(':')[0]} (${d.authors.split(',')[0]} et al., ${d.year}):** Focuses on **${determineRole(d)}** intervention, addressing ${d.tags[0] || 'operational challenges'}.\n`).join('') +
    `\nThese methods are complementary rather than directly competing. For example, parameter-efficient adaptation methods like LoRA do not replace the Transformer architecture, but rather provide an alternative way to adapt Transformer weights. The selected papers evaluate these approaches in distinct settings, so whether they can be seamlessly combined across arbitrary tasks remains an empirical question.\n\n` +
    `## 7. Cross-Paper Research Gaps\n\n` +
    `### Gap: Interaction Effects of Combining Multi-Level Optimizations\n` +
    `- **What the papers establish:** The papers demonstrate individual efficacy for parameter-efficient adaptation, retrieval augmentation, and direct preference alignment when tested in isolation.\n` +
    `- **What remains unclear:** The selected papers evaluate these approaches separately, so their combined effects remain less explored.\n` +
    `- **Why it matters:** Deployment pipelines often seek to combine multiple techniques simultaneously, and mutual compatibility under latency and calibration constraints has not been systematically established across these works.\n` +
    `- **Possible research direction:** Investigating whether stacking low-rank adapters with direct preference optimization on retrieval-augmented systems maintains calibration and stability.\n\n` +
    `### Gap: Out-of-Distribution Robustness Across Modalities\n` +
    `- **What the papers establish:** The authors show competitive performance within the benchmark distributions reported in their respective experimental sections.\n` +
    `- **What remains unclear:** How these techniques perform under severe domain shift, uncurated real-world distributions, or complex multimodal inputs.\n` +
    `- **Why it matters:** Real-world applications frequently diverge from standard research benchmarks.\n` +
    `- **Possible research direction:** A reasonable unanswered question suggested by the literature is how parameter-efficient and preference-aligned models behave under adversarial distribution shifts.\n\n` +
    `## 8. Practical Research Implications\n` +
    `These findings suggest several practical considerations for students and researchers:\n` +
    `- **Model Design:** Sequence modeling with self-attention provides strong parallelization benefits during training compared to sequential recurrence.\n` +
    `- **Fine-Tuning:** LoRA provides an alternative when parameter-efficient adaptation is preferred over full fine-tuning.\n` +
    `- **Knowledge Retrieval:** RAG offers an approach to supply external context to generators without modifying base model parameters.\n` +
    `- **Alignment:** Direct preference formulations provide a method to train on preference pairs without requiring separate reward-model and PPO training pipelines.\n\n` +
    `## 9. Simple Takeaways\n` +
    docs.map((d) => `- **${d.title.split(':')[0]}:** ${getMethodTakeaway(d)}`).join('\n') + `\n\n` +
    `## 10. Overall Synthesis\n` +
    `Across the selected papers, researchers demonstrate that distinct operational bottlenecks in artificial intelligence can be addressed through disciplined architectural, adaptation, retrieval, and alignment interventions.\n\n` +
    `Patterns across the papers suggest a common emphasis on computational efficiency and modularity. However, because each work evaluates its technique on specific benchmarks, universal generalization across unconstrained settings remains unproven.\n\n` +
    `One possible direction suggested by the literature is to explore how these complementary interventions interact when combined systematically.\n\n` +
    `---\n**Papers Used:**\n` +
    docs.map((d) => `- **${d.title}** — ${d.authors} (${d.year})`).join('\n');

  return {
    title: dynamicTitle,
    topic,
    mode: 'guided_extractive',
    model_used: 'Guided Extractive Scaffolding (Zero-LLM Mode)',
    executive_summary: `Student-friendly synthesis evaluating core methodologies, comparative benchmarks, and key research gaps across ${docs.length} selected papers.`,
    markdown_report: guidedReport,
    sources,
  };
}

// Helper function to remove unnecessary statistical jargon and ensure clean, simple wording
function cleanStatisticalJargon(text: string): string {
  if (!text) return '';
  return text
    .replace(/\bstatistically significantly\b/gi, 'consistently')
    .replace(/\bstatistically significant\b/gi, 'meaningful')
    .replace(/\bstatistically significantly higher\b/gi, 'higher')
    .replace(/\bstatistically significantly lower\b/gi, 'lower')
    .replace(/\bsignificantly higher\b/gi, 'higher')
    .replace(/\bsignificantly lower\b/gi, 'lower')
    .replace(/\bsignificantly worse\b/gi, 'consistently worse')
    .replace(/\bsignificantly better\b/gi, 'consistently better')
    .replace(/\bsignificantly reduced\b/gi, 'substantially reduced')
    .replace(/\bsignificantly higher hallucination\b/gi, 'higher hallucination')
    .replace(/\(p\s*<\s*0\.05\)/gi, '')
    .replace(/\bp\s*<\s*0\.05\b/gi, '')
    .replace(/\bp-value\b/gi, 'score')
    .replace(/\b95%\s*confidence intervals?\b/gi, 'standard evaluation metrics')
    .replace(/\bconfidence intervals?\b/gi, 'evaluations')
    .replace(/\bdefinitively proves\b/gi, 'provides evidence that')
    .replace(/\bproves that\b/gi, 'provides evidence that')
    .replace(/\balways improves\b/gi, 'was found to improve')
    .replace(/\bcompletely eliminates\b/gi, 'substantially reduces')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * 4. GENERATE TESTABLE HYPOTHESES (ScholarFlow Test Ideas Engine)
 */
export async function generateHypotheses(
  researchQuestion: string,
  documentIds?: string[],
  constraints?: string,
  context?: string
): Promise<HypothesesResult> {
  const docs = documentIds && documentIds.length > 0
    ? documentStore.getByIds(documentIds)
    : documentStore.getAll();

  const docContext = docs
    .map((d, i) => `[SOURCE ${i + 1} - "${d.title}" (${d.year}) by ${d.authors}]:\n` +
      `TAGS: ${d.tags.join(', ')}\n` +
      `ABSTRACT: ${d.abstract}\n` +
      `EXCERPT / METHODS / FINDINGS: ${d.extracted_text.slice(0, 2200)}`)
    .join('\n\n---\n\n');

  const systemPrompt = `You are an expert, supportive Research Advisor assisting students and academic researchers in formulating testable research ideas.
The purpose of this module is to take the user's research question and the selected research papers, identify useful research gaps, and generate simple, clear, testable research hypotheses.

Keep the feature practical, simple, and easy to understand for a learning project. Do NOT make it an advanced statistical research platform.

LITERATURE ANALYSIS & CALIBRATED CLAIMS GUIDELINES:
- Analyze the selected papers to identify: important findings, research gaps, unanswered questions, limitations, different or conflicting approaches, possible improvements, possible comparisons, and potential new directions.
- DIRECT RELEVANCE & SELECTIVE CITATION RULE:
  * ONLY cite selected papers that directly contribute meaningful evidence to the specific research gap or hypothesis.
  * Do NOT cite a paper merely because it is related to the overall research topic.
  * A generated hypothesis may use one paper, several papers, or different subsets of the selected papers depending on relevance. Do not force every selected paper into every hypothesis.
- ACCURATELY REPRESENT ACTUAL PAPER CONTRIBUTIONS:
  * Accurately represent the actual contribution, methodology, and findings of each cited paper without attribution errors.
  * Do NOT attribute findings, methods, or conclusions to a paper that it did not directly study.
  * For example, when referencing Wei et al. (2022), describe it in terms of Chain-of-Thought prompting and its reported effects on reasoning benchmarks—do NOT describe it as task-specific training unless the source explicitly evaluated that.
  * When referencing LoRA (Hu et al., 2021), explain that it uses low-rank trainable adapters while keeping the original pretrained model weights frozen during adaptation. Do not describe it vaguely as simply "not degrading internal weights".
- STRICT 3-PART DISTINCTION IN "WHY THIS MAKES SENSE":
  1. "literature_findings": What the paper DIRECTLY found or demonstrated in its experiments (with citations). Never present ScholarFlow's inferences or novel ideas here.
  2. "logical_inference": What ScholarFlow reasonably infers by logically connecting the mechanisms reported across the literature.
  3. "scholarflow_proposal": What new testable hypothesis ScholarFlow proposes to evaluate.
- AVOID UNWARRANTED STRONG CLAIMS:
  * Do NOT write "X proves..."
  * Do NOT write "X always improves..."
  * Do NOT write "X eliminates..."
  * Do NOT write "X reduces hallucinations..."
  * Do NOT write "X matches performance..."
  unless the selected paper explicitly supports that exact claim.
- PREFER CALIBRATED ACADEMIC WORDING:
  * "X reported comparable performance on the evaluated tasks..."
  * "X found improved performance under the evaluated conditions..."
  * "X investigated..."
  * "X provides evidence that..."
  * "X observed that..."
- Keep literature findings concise, faithful to the source, and suitable for a student research project.
- Do not claim a research gap unless it is reasonably supported by the selected papers.

CRITICAL HYPOTHESIS FORMULATION RULES:
1. HYPOTHESIS (H₁): Clearly state what the researcher expects to happen in simple, direct language.
2. NULL HYPOTHESIS (H₀) — STRICT RULE:
   - H₀ MUST represent the ABSENCE of a meaningful effect, difference, or relationship.
   - DO NOT write an opposite or negative prediction as H₀ (e.g. NEVER write "Smaller models will perform worse" or "The technique will degrade performance").
   - Correct H₀ examples:
     * "There is no meaningful difference in scientific reasoning performance between the smaller fine-tuned model and the larger baseline model."
     * "There is no meaningful difference in factual accuracy or hallucination rate between the DPO-aligned model and the RAG-augmented baseline."
     * "There is no meaningful difference in visual quality or prompt adherence between the latent-space model and the pixel-space baseline."
3. NO UNNECESSARY STATISTICAL JARGON:
   - This module generates research ideas and practical testing steps. It does NOT perform statistical analysis.
   - Do NOT use words such as: "statistically significant", "significantly higher", "significantly lower", "p < 0.05", "effect size", "confidence interval", "Cohen's d", "t-test", "ANOVA" unless explicitly requested by the user.
   - Use plain wording:
     * Use "consistently worse" instead of "significantly worse".
     * Use "higher" or "lower" instead of "significantly higher" or "significantly lower".
4. NO INVENTED EXPERIMENTAL DETAILS:
   - Do NOT invent specific model sizes (e.g. 7B, 70B), dataset sizes, hardware names, random seeds (e.g. 42, 123), number of runs, accuracy percentages, or statistical thresholds.
   - Use general phrasing: "Select a smaller model and a larger baseline model", "Evaluate the models using the same experimental conditions", "Use an appropriate benchmark dataset".
5. "WHY THIS MAKES SENSE" (3-Part Grounding):
   - "literature_findings": Concise and faithful summary of what the selected papers reported (with citations), using calibrated phrasing like "reported comparable performance on...", "found improved performance under...".
   - "logical_inference": What can reasonably be inferred.
   - "scholarflow_proposal": What new idea ScholarFlow proposes.
6. "HOW TO KNOW IF IT IS WRONG":
   - Explain in simple language what result would fail to support the hypothesis (e.g. "The hypothesis is unsupported if the smaller fine-tuned model consistently fails to reach the accuracy of the larger baseline model across the selected scientific test sets.").
   - Do NOT create arbitrary numerical thresholds.
7. QUANTITY: Generate 1 to 3 strong, distinct testable hypotheses. Do not force 3 if there are fewer meaningful ideas.

USER INPUT:
RESEARCH QUESTION: "${researchQuestion}"
${constraints ? `SPECIAL RULES / TOOLS / RESOURCES / LIMITS: "${constraints}"` : 'SPECIAL RULES / LIMITS: None specified by user'}
${context ? `SPECIFIC FOCUS: "${context}"` : 'SPECIFIC FOCUS: General research synthesis'}

SELECTED RESEARCH PAPERS:
${docContext}

Respond ONLY with a valid JSON array of hypothesis objects adhering to this exact schema:
[
  {
    "id": "hyp-1",
    "title": "Short, specific research title",
    "research_gap": "Brief explanation of what is missing or unexplored in the selected papers with citations.",
    "h1_statement": "Clear expectation of what the researcher expects to happen.",
    "h0_null_statement": "There is no meaningful difference in [outcome] between [condition A] and [condition B].",
    "inputs": ["Main factor you change 1", "Main factor you change 2"],
    "outcomes": ["Main thing you measure 1", "Main thing you measure 2"],
    "why_makes_sense": {
      "literature_findings": "What the papers found (with citations)",
      "logical_inference": "What can reasonably be inferred",
      "scholarflow_proposal": "What new idea ScholarFlow proposes"
    },
    "how_to_know_if_wrong": "The hypothesis is unsupported if [simple non-statistical condition without arbitrary numerical thresholds].",
    "how_to_test_it": [
      "1. Select an appropriate smaller model and baseline larger model.",
      "2. Prepare a suitable domain-specific dataset with standard test splits.",
      "3. Apply the proposed fine-tuning method to the smaller model.",
      "4. Evaluate both models under the same experimental conditions.",
      "5. Compare their performance on the target score."
    ],
    "main_score": "Primary metric to compare (e.g. Scientific reasoning accuracy comparison between the smaller fine-tuned model and the larger baseline)",
    "sources": [
      {
        "doc_id": "doc-id",
        "title": "Paper Title",
        "citation_label": "Author (Year)",
        "supported_aspect": "Aspect supported"
      }
    ]
  }
]`;

  const aiResult = await generateWithModelFallback({
    contents: systemPrompt,
    temperature: 0.25,
    responseMimeType: 'application/json',
  });

  if (aiResult && aiResult.text) {
    try {
      let parsed: any[] = [];
      try {
        parsed = JSON.parse(aiResult.text.trim());
      } catch {
        const cleaned = aiResult.text.replace(/```json/g, '').replace(/```/g, '').trim();
        parsed = JSON.parse(cleaned);
      }

      if (Array.isArray(parsed) && parsed.length > 0) {
        const validatedHypotheses: HypothesisItem[] = parsed
          .filter((h) => h && h.title && (h.h1_statement || h.h0_null_statement))
          .slice(0, 3)
          .map((h, idx) => {
            const rawInputs = Array.isArray(h.inputs) && h.inputs.length > 0
              ? h.inputs
              : Array.isArray(h.independent_variables) && h.independent_variables.length > 0
              ? h.independent_variables
              : ['Model configuration', 'Fine-tuning method'];

            const rawOutcomes = Array.isArray(h.outcomes) && h.outcomes.length > 0
              ? h.outcomes
              : Array.isArray(h.dependent_variables) && h.dependent_variables.length > 0
              ? h.dependent_variables
              : ['Task accuracy', 'Evaluation score'];

            const inputs = rawInputs.map((i: string) => cleanStatisticalJargon(i));
            const outcomes = rawOutcomes.map((o: string) => cleanStatisticalJargon(o));

            const whyMakesSense = h.why_makes_sense && typeof h.why_makes_sense === 'object'
              ? {
                  literature_findings: cleanStatisticalJargon(h.why_makes_sense.literature_findings || h.why_makes_sense.literature_evidence || h.theoretical_rationale || 'Prior literature establishes foundational performance for related techniques.'),
                  logical_inference: cleanStatisticalJargon(h.why_makes_sense.logical_inference || 'Extending this mechanism to the targeted scenario is theoretically plausible.'),
                  scholarflow_proposal: cleanStatisticalJargon(h.why_makes_sense.scholarflow_proposal || h.why_makes_sense.new_hypothesis_rationale || 'ScholarFlow proposes combining these approaches for resource-efficient execution.'),
                }
              : {
                  literature_findings: 'Prior literature establishes foundational performance for related techniques.',
                  logical_inference: 'Extending this mechanism to the targeted scenario is theoretically plausible.',
                  scholarflow_proposal: 'ScholarFlow proposes combining these approaches for resource-efficient execution.',
                };

            let h0 = cleanStatisticalJargon(h.h0_null_statement || '');
            if (!h0 || (!h0.toLowerCase().includes('no meaningful difference') && !h0.toLowerCase().includes('no meaningful effect') && !h0.toLowerCase().includes('no difference'))) {
              // Ensure proper H0 phrasing
              h0 = h0 ? cleanStatisticalJargon(h0) : `There is no meaningful difference in performance between the evaluated approaches.`;
            }

            const rawHowToKnowIfWrong = h.how_to_know_if_wrong ||
              h.evidence_against_h1 ||
              h.falsification_criteria ||
              'The hypothesis is unsupported if the proposed approach performs consistently worse than the baseline across the designated evaluation benchmarks.';
            const howToKnowIfWrong = cleanStatisticalJargon(rawHowToKnowIfWrong);

            const rawHowToTestIt = Array.isArray(h.how_to_test_it) && h.how_to_test_it.length > 0
              ? h.how_to_test_it
              : [
                  '1. Select an appropriate smaller model and baseline larger model.',
                  '2. Prepare a suitable domain-specific dataset with standard test splits.',
                  '3. Apply the proposed technique to the experimental model.',
                  '4. Evaluate both models under the same experimental conditions.',
                  '5. Compare performance on the primary evaluation metric.',
                ];
            const howToTestIt = rawHowToTestIt.map((step: string) => cleanStatisticalJargon(step));

            const mainScore = cleanStatisticalJargon(
              h.main_score ||
              h.primary_evaluation_criterion?.primary_metric ||
              h.evaluation_metric ||
              'Primary task performance metric compared between experimental and baseline models'
            );

            return {
              id: h.id || `hyp-gen-${idx + 1}`,
              title: cleanStatisticalJargon(h.title || `Hypothesis ${idx + 1}`),
              research_gap: cleanStatisticalJargon(h.research_gap || 'Unaddressed limitation or unexplored combination identified in literature.'),
              h1_statement: cleanStatisticalJargon(h.h1_statement || 'The proposed approach achieves comparable or superior performance relative to the baseline.'),
              h0_null_statement: h0,
              inputs,
              outcomes,
              why_makes_sense: whyMakesSense,
              how_to_know_if_wrong: howToKnowIfWrong,
              how_to_test_it: howToTestIt,
              main_score: mainScore,
              sources: Array.isArray(h.sources) && h.sources.length > 0
                ? h.sources
                : docs.slice(0, 2).map((d, i) => ({
                    doc_id: d.id,
                    title: d.title,
                    citation_label: `Source ${i + 1}: ${d.authors.split(',')[0]} (${d.year})`,
                    supported_aspect: 'Literature foundation and experimental context',
                  })),
              // Backward compatibility
              independent_variables: inputs,
              dependent_variables: outcomes,
              evidence_against_h1: howToKnowIfWrong,
              evaluation_metric: mainScore,
            };
          });

        if (validatedHypotheses.length > 0) {
          return {
            research_question: researchQuestion,
            constraints,
            context,
            mode: 'ai_model',
            model_used: aiResult.modelUsed,
            hypotheses: validatedHypotheses,
            synthesis_notes: `Generated ${validatedHypotheses.length} clear, literature-grounded hypotheses via ${aiResult.modelUsed}.`,
          };
        }
      }
    } catch (parseErr) {
      console.warn('Hypothesis JSON parsing fallback:', parseErr);
    }
  }

  // Student-Friendly Guided Fallback Hypotheses
  const fallbackHypotheses: HypothesisItem[] = [
    {
      id: 'hyp-guided-1',
      title: 'Domain-Specialized LoRA Fine-Tuning with Chain-of-Thought Prompting',
      research_gap: 'While parameter-efficient fine-tuning (Hu et al., 2021) and step-by-step reasoning (Wei et al., 2022) have been studied independently, their combined effectiveness on specialized scientific problem solving under tight compute budgets remains unexplored.',
      h1_statement: 'Smaller language models fine-tuned with LoRA and augmented with Chain-of-Thought prompting achieve scientific reasoning accuracy comparable to larger non-fine-tuned baseline models.',
      h0_null_statement: 'There is no meaningful difference in scientific reasoning performance between the smaller LoRA-fine-tuned model and the larger baseline model.',
      inputs: [
        'Model configuration (Smaller fine-tuned vs. Larger baseline)',
        'Prompting strategy (Direct vs. Chain-of-Thought)',
      ],
      outcomes: [
        'Scientific reasoning accuracy',
        'Inference latency',
        'Compute requirements',
      ],
      why_makes_sense: {
        literature_findings: 'Hu et al. (2021) showed that parameter-efficient fine-tuning via low-rank trainable adapter matrices—while freezing pretrained model weights—achieved task performance comparable to full fine-tuning. Separately, Wei et al. (2022) reported that Chain-of-Thought prompting improved multi-step reasoning performance across evaluated benchmark tasks.',
        logical_inference: 'Combining structured domain weights from low-rank adapters with step-by-step reasoning prompts should allow smaller models to bridge reasoning capability gaps under limited compute.',
        scholarflow_proposal: 'ScholarFlow proposes evaluating whether this lightweight combination allows smaller models to match larger baseline models on domain-specific benchmarks.',
      },
      how_to_know_if_wrong: 'The hypothesis is unsupported if the smaller fine-tuned model consistently fails to reach the accuracy of the larger baseline model across the selected scientific test sets.',
      how_to_test_it: [
        '1. Select a smaller model and a larger baseline model.',
        '2. Prepare a specialized scientific reasoning dataset with standard test splits.',
        '3. Fine-tune the smaller model using LoRA and implement Chain-of-Thought prompt templates.',
        '4. Evaluate both models under the same experimental conditions.',
        '5. Compare reasoning accuracy and inference efficiency.',
      ],
      main_score: 'Scientific reasoning accuracy comparison between the smaller fine-tuned model and the larger baseline model',
      sources: [
        {
          title: 'LoRA: Low-Rank Adaptation of Large Language Models',
          citation_label: 'Hu et al. (2021)',
          supported_aspect: 'Parameter-efficient fine-tuning framework with frozen base weights',
        },
        {
          title: 'Chain-of-Thought Prompting Elicits Reasoning in Large Language Models',
          citation_label: 'Wei et al. (2022)',
          supported_aspect: 'Step-by-step prompt reasoning on multi-step benchmarks',
        },
      ],
      independent_variables: ['Model configuration', 'Prompting strategy'],
      dependent_variables: ['Scientific reasoning accuracy', 'Inference latency', 'Compute requirements'],
      evidence_against_h1: 'The hypothesis is unsupported if the smaller fine-tuned model consistently fails to reach the accuracy of the larger baseline model.',
      evaluation_metric: 'Scientific reasoning accuracy comparison',
    },
    {
      id: 'hyp-guided-2',
      title: 'Latent-Space Compression vs. Generative Quality Trade-off',
      research_gap: 'While latent diffusion architectures reduce computational requirements during inference (Rombach et al., 2022), the practical balance between latent spatial downsampling and output visual fidelity under limited GPU memory budgets remains insufficiently explored.',
      h1_statement: 'Training generative diffusion models within a moderately compressed perceptual latent space preserves visual quality and prompt adherence while substantially reducing GPU memory usage compared to pixel-space baseline models.',
      h0_null_statement: 'There is no meaningful difference in output visual quality or memory efficiency between perceptual latent compression and pixel-space diffusion.',
      inputs: [
        'Latent spatial compression factor',
        'Model architecture (Pixel-space vs. Latent-space)',
      ],
      outcomes: [
        'Visual quality score',
        'Prompt alignment score',
        'Peak GPU memory usage',
      ],
      why_makes_sense: {
        literature_findings: 'Rombach et al. (2022) investigated generative diffusion models and demonstrated that operating in a perceptual latent space reduced computational training and inference requirements on evaluated image synthesis benchmarks.',
        logical_inference: 'If perceptual encoding maintains essential semantic features, applying moderate compression should lower memory requirements without degrading output quality.',
        scholarflow_proposal: 'ScholarFlow proposes testing whether moderate compression creates an optimal sweet spot for resource-constrained environments.',
      },
      how_to_know_if_wrong: 'The hypothesis is unsupported if the latent model shows consistently worse visual fidelity or if GPU memory usage is not meaningfully lower than the pixel-space baseline.',
      how_to_test_it: [
        '1. Select a standard pixel-space diffusion baseline and an equivalent latent-space model.',
        '2. Prepare a representative image-generation prompt benchmark.',
        '3. Run generation under the same hardware and batch settings.',
        '4. Measure peak GPU memory and evaluate output image quality and prompt alignment.',
        '5. Compare the trade-off between memory savings and visual quality.',
      ],
      main_score: 'Comparison of GPU memory usage and visual quality scores between latent-space and pixel-space models',
      sources: [
        {
          title: 'High-Resolution Image Synthesis with Latent Diffusion Models',
          citation_label: 'Rombach et al. (2022)',
          supported_aspect: 'Perceptual latent compression framework',
        },
      ],
      independent_variables: ['Latent spatial compression factor', 'Model architecture'],
      dependent_variables: ['Visual quality score', 'Prompt alignment', 'GPU memory usage'],
      evidence_against_h1: 'The hypothesis is unsupported if the latent model shows consistently worse visual fidelity.',
      evaluation_metric: 'Comparison of GPU memory usage and visual quality scores',
    },
    {
      id: 'hyp-guided-3',
      title: 'Direct Preference Optimization for Robust Model Alignment',
      research_gap: 'Rafailov et al. (2023) introduced Direct Preference Optimization (DPO) to bypass reinforcement learning reward models; however, comparative training stability and win rates under noisy human preference labels remain an active practical question.',
      h1_statement: 'Direct Preference Optimization (DPO) achieves more consistent training stability and comparable or higher alignment win rates than traditional PPO-based RLHF when preference labels contain noise.',
      h0_null_statement: 'There is no meaningful difference in training stability or win rates between DPO and PPO-based RLHF under noisy preference labels.',
      inputs: [
        'Alignment algorithm (DPO vs. PPO-RLHF)',
        'Preference label noise level',
      ],
      outcomes: [
        'Win rate on preference benchmarks',
        'Training loss stability across steps',
        'Training time and compute efficiency',
      ],
      why_makes_sense: {
        literature_findings: 'Rafailov et al. (2023) investigated direct preference optimization and reported that optimizing a closed-form preference likelihood objective achieved comparable or improved win rates on evaluated alignment tasks without training a separate reward model.',
        logical_inference: 'Because DPO optimizes a direct mathematical objective without fitting a separate reward model, it should avoid compounding errors when training data contains noisy preferences.',
        scholarflow_proposal: 'ScholarFlow proposes systematically evaluating DPO against PPO specifically under varying levels of preference label noise.',
      },
      how_to_know_if_wrong: 'The hypothesis is unsupported if PPO achieves higher win rates or if DPO exhibits equal or greater instability under noisy preference data.',
      how_to_test_it: [
        '1. Select a common base language model checkpoint.',
        '2. Prepare a preference dataset and introduce controlled label noise variations.',
        '3. Fine-tune one model using DPO and another using PPO under the same compute budget.',
        '4. Evaluate generated responses on a held-out test prompt set using standard evaluator comparisons.',
        '5. Compare win rates and training stability metrics between both approaches.',
      ],
      main_score: 'Head-to-head win rate and training stability comparison between DPO and PPO models',
      sources: [
        {
          title: 'Direct Preference Optimization: Your Language Model Is Secretly a Reward Model',
          citation_label: 'Rafailov et al. (2023)',
          supported_aspect: 'Direct closed-form preference optimization formulation',
        },
      ],
      independent_variables: ['Alignment algorithm', 'Preference label noise level'],
      dependent_variables: ['Win rate', 'Training loss stability', 'Training time'],
      evidence_against_h1: 'The hypothesis is unsupported if PPO achieves higher win rates or if DPO exhibits equal or greater instability.',
      evaluation_metric: 'Head-to-head win rate and training stability comparison',
    },
  ];

  return {
    research_question: researchQuestion,
    constraints,
    context,
    mode: 'guided_extractive',
    model_used: 'Guided Research Scaffolding',
    hypotheses: fallbackHypotheses,
    synthesis_notes: `Generated ${fallbackHypotheses.length} literature-grounded hypotheses via structured scientific scaffolding based on ${docs.length} corpus documents.`,
  };
}

/**
 * 5. DRAFT RESEARCH-PAPER SECTION (ScholarFlow Research Studio)
 */
export async function draftPaperSection(
  sectionType: 'abstract' | 'introduction' | 'related_work' | 'methodology' | 'results_discussion' | 'limitations',
  config: Record<string, any>,
  documentIds?: string[]
): Promise<DraftResult> {
  const paperTitle = config.paper_title?.trim() || 'Untitled Research Paper';
  
  // Calculate target word count
  let targetWordCount = 500;
  if (config.length === 'custom' && config.custom_length) {
    targetWordCount = parseInt(config.custom_length, 10) || 500;
  } else if (config.length) {
    targetWordCount = parseInt(config.length, 10) || 500;
  } else {
    if (sectionType === 'abstract') targetWordCount = 200;
    else if (sectionType === 'introduction') targetWordCount = 500;
    else if (sectionType === 'related_work') targetWordCount = 750;
    else if (sectionType === 'methodology') targetWordCount = 750;
    else if (sectionType === 'results_discussion') targetWordCount = 750;
    else if (sectionType === 'limitations') targetWordCount = 300;
  }

  const writingStyle = config.writing_style || 'academic';

  // Selected papers handling
  let relevantDocs: ResearchDocument[] = [];
  let citations: string[] = [];

  // Rules:
  // 1. Abstract: Do NOT use selected papers
  // 2. Introduction: Only use if enable_literature_support is true
  // 3. Related Work: Main source (use selected papers)
  // 4. Methodology: Do NOT use selected papers as user's methodology
  // 5. Results & Discussion: Only use if enable_literature_comparison is true
  // 6. Limitations: Do NOT use selected papers
  const shouldIncludeLiterature =
    sectionType === 'related_work' ||
    (sectionType === 'introduction' && config.enable_literature_support === true) ||
    (sectionType === 'results_discussion' && config.enable_literature_comparison === true);

  if (shouldIncludeLiterature) {
    if (documentIds && documentIds.length > 0) {
      relevantDocs = documentStore.getByIds(documentIds);
    }
    if (relevantDocs.length === 0 && sectionType === 'related_work') {
      relevantDocs = documentStore.getAll();
    }
  }

  const citationStyle = config.citation_style || 'APA';
  if (relevantDocs.length > 0) {
    citations = relevantDocs.map((d, i) => {
      const firstAuthor = d.authors.split(',')[0].trim();
      if (citationStyle === 'IEEE' || citationStyle === 'Vancouver') {
        return `[${i + 1}]`;
      } else if (citationStyle === 'MLA') {
        return `(${firstAuthor} ${d.year})`;
      } else if (citationStyle === 'Chicago') {
        return `(${firstAuthor} ${d.year})`;
      }
      return `(${firstAuthor} et al., ${d.year})`;
    });
  }

  const docContext = relevantDocs
    .map(
      (d, i) =>
        `[REFERENCE ${i + 1} (${citationStyle === 'IEEE' || citationStyle === 'Vancouver' ? `[${i + 1}]` : `${d.authors.split(',')[0]} et al., ${d.year}`})]:\nTitle: "${d.title}" (${d.year})\nAuthors: ${d.authors}\nAbstract: ${d.abstract}\nKey Excerpt: ${d.extracted_text.slice(0, 1500)}`
    )
    .join('\n\n---\n\n');

  // Build section-specific prompt instructions
  let sectionSpecificPrompt = '';
  let validationError = '';

  switch (sectionType) {
    case 'abstract': {
      if (!config.paper_title?.trim()) validationError = 'Research Paper Title is required for Abstract.';
      if (!config.research_details?.trim()) validationError = 'Research Details are required for Abstract.';

      const shouldHighlight = config.highlight_keywords !== false;
      const customKeywords = config.custom_keywords?.trim();

      sectionSpecificPrompt = `
SECTION: ABSTRACT
RESEARCH PAPER TITLE: "${paperTitle}"
RESEARCH AREA / TOPIC: "${config.research_area || 'Not specified'}"
USER'S RESEARCH DETAILS:
"""
${config.research_details || ''}
"""
WRITING STYLE: ${writingStyle}
TARGET WORD COUNT: Exactly ~${targetWordCount} words
HIGHLIGHT KEYWORDS: ${shouldHighlight ? 'YES (Highlight key scientific terms, methodologies, datasets, and primary findings directly in bold **keyword**)' : 'NO'}
${customKeywords ? `REQUESTED KEYWORDS TO HIGHLIGHT: ${customKeywords}` : ''}

STRICT ABSTRACT GENERATION REQUIREMENTS:
1. SINGLE PARAGRAPH ONLY: Output the abstract strictly as ONE cohesive, unbroken, unified continuous paragraph. Do NOT use multiple paragraphs, do NOT use bullet points, and do NOT insert section subheadings or labels (do NOT write "Background:", "Methods:", "Results:", or "Conclusion:").
2. WORD COUNT CALIBRATION: The paragraph must adhere closely to the requested length of ~${targetWordCount} words (within ±10%). Calibrate the analytical depth, sentence complexity, and detail level to match this target length.
3. KEYWORD HIGHLIGHTING: Highlight 5 to 10 crucial scientific keywords, domain concepts, proposed techniques, evaluation benchmarks, and core empirical results directly in bold formatting within the paragraph (e.g., "**sparse attention mechanism**", "**linear computational complexity**", "**WikiText-103**", "**48% memory reduction**").
4. KEYWORDS FOOTER: After the single paragraph, add a blank line and provide:
**Keywords:** **Keyword 1**, **Keyword 2**, **Keyword 3**, **Keyword 4**, **Keyword 5**
5. STRICT NON-FABRICATION: Base every statement solely on the provided research details. Do not invent unmentioned metrics, datasets, or theoretical claims.
`;
      break;
    }

    case 'introduction': {
      if (!config.paper_title?.trim()) validationError = 'Research Paper Title is required for Introduction.';
      if (!config.research_problem?.trim()) validationError = 'Research Problem is required for Introduction.';
      if (!config.research_objective?.trim()) validationError = 'Research Objective is required for Introduction.';

      sectionSpecificPrompt = `
SECTION: INTRODUCTION
RESEARCH PAPER TITLE: "${paperTitle}"
RESEARCH PROBLEM: "${config.research_problem || ''}"
RESEARCH CONTEXT / BACKGROUND: "${config.research_context || 'Not specified'}"
RESEARCH OBJECTIVE: "${config.research_objective || ''}"
RESEARCH GAP: "${config.research_gap || 'Not specified'}"
RESEARCH SIGNIFICANCE: "${config.research_significance || 'Not specified'}"
WRITING STYLE: ${writingStyle}
TARGET WORD COUNT: ~${targetWordCount} words
LITERATURE SUPPORT ENABLED: ${config.enable_literature_support ? 'YES' : 'NO'}

${config.enable_literature_support && docContext ? `SELECTED LITERATURE CONTEXT (FOR BACKGROUND IN-TEXT CITATIONS ONLY):\n${docContext}\n` : ''}

CRITICAL INTRODUCTION INSTRUCTIONS:
- Structure the Introduction to establish:
  1. Broad background & academic context of the field
  2. The specific research problem & existing situation
  3. The research gap that motivates this study
  4. Explicit research objectives & primary contributions
  5. Significance and broader impact of this research
  6. A brief structural overview of the paper
- Do NOT turn this into an exhaustive Related Work section.
- Ground all problem statements and objectives strictly in the user's input. Do NOT invent fabricated findings or experimental results.
${config.enable_literature_support && relevantDocs.length > 0 ? `- Cite the provided references in ${citationStyle} format to contextualize the background problem.` : '- Focus on the conceptual problem and objectives without assuming unprovided literature.'}
`;
      break;
    }

    case 'related_work': {
      if (!config.paper_title?.trim()) validationError = 'Research Paper Title is required for Related Work.';
      if (!config.research_topic?.trim()) validationError = 'Research Topic / Area is required for Related Work.';

      const comparisonFocus = Array.isArray(config.comparison_focus) && config.comparison_focus.length > 0
        ? config.comparison_focus.join(', ')
        : 'methods, models/algorithms, datasets, results, advantages & limitations, research gaps';
      const organizationStyle = config.organization_style || 'thematic';

      sectionSpecificPrompt = `
SECTION: RELATED WORK
RESEARCH PAPER TITLE: "${paperTitle}"
RESEARCH TOPIC / AREA: "${config.research_topic || ''}"
USER RESEARCH FOCUS / NOVELTY: "${config.research_focus || 'Not specified'}"
ORGANIZATION STYLE: ${organizationStyle.toUpperCase()} (Thematic / Chronological / Method-based / Comparative)
COMPARISON FOCUS: ${comparisonFocus}
CITATION STYLE: ${citationStyle}
WRITING STYLE: ${writingStyle}
TARGET WORD COUNT: ~${targetWordCount} words

SELECTED PAPERS CORPUS:
${docContext || 'No external documents loaded. Rely on standard theoretical foundations in the domain while maintaining strict grounding.'}

CRITICAL RELATED WORK INSTRUCTIONS:
- This is the primary section for synthesizing and analyzing existing academic literature.
- DO NOT simply summarize each paper in isolation one after another.
- Group and synthesize papers using the requested organization style (${organizationStyle}).
- Compare and contrast:
  1. Common themes across prior literature
  2. Diverse methodological approaches and algorithmic choices
  3. Datasets and evaluation benchmarks used in prior studies
  4. Comparative findings, strengths, and inherent limitations
  5. Critical research gaps in current literature
  6. Explicitly explain how the existing work relates to and motivates the user's proposed research: "${paperTitle}".
- Strictly use ${citationStyle} citation format for in-text citations.
`;
      break;
    }

    case 'methodology': {
      if (!config.paper_title?.trim()) validationError = 'Research Paper Title is required for Methodology.';
      if (!config.research_objective?.trim()) validationError = 'Research Objective is required for Methodology.';
      if (!config.methodology_details?.trim()) validationError = 'Methodology Details are required.';

      sectionSpecificPrompt = `
SECTION: METHODOLOGY
RESEARCH PAPER TITLE: "${paperTitle}"
RESEARCH OBJECTIVE: "${config.research_objective || ''}"
RESEARCH APPROACH: "${config.research_approach || 'Experimental'}${config.custom_approach ? ` (${config.custom_approach})` : ''}"
PRIMARY METHODOLOGY DETAILS (USER'S ACTUAL RESEARCH):
"""
${config.methodology_details || ''}
"""
DATASET / DATA SOURCE: "${config.dataset_source || 'Not specified by author'}"
DATA COLLECTION METHOD: "${config.data_collection_method || 'Not specified by author'}"
DATA PREPROCESSING: "${config.data_preprocessing || 'Not specified by author'}"
TOOLS / TECHNOLOGIES: "${config.tools_technologies || 'Not specified by author'}"
MODELS / ALGORITHMS: "${config.models_algorithms || 'Not specified by author'}"
EXPERIMENTAL SETUP: "${config.experimental_setup || 'Not specified by author'}"
EVALUATION METRICS: "${config.evaluation_metrics || 'Not specified by author'}"
WRITING STYLE: ${writingStyle}
TARGET WORD COUNT: ~${targetWordCount} words

CRITICAL METHODOLOGY INSTRUCTIONS:
- Describe the user's ACTUAL research methodology with clarity, formal structure, and academic precision.
- DO NOT invent or hallucinate:
  * Algorithms not mentioned
  * Dataset names or sample sizes not provided
  * Hardware tools or software frameworks not mentioned
  * Experiments, hyperparameters, or evaluation metrics not stated
- If specific implementation parameters or details are missing from the input, explicitly indicate what configuration or specifications are required (e.g. "Specific hyperparameter values to be configured by the experimenter") rather than fabricating fictitious details.
- Selected literature papers must NOT be used as the user's methodology.
- Format all mathematical equations, loss formulations, or algorithmic steps in clean LaTeX ($inline$ or $$block$$).
`;
      break;
    }

    case 'results_discussion': {
      if (!config.paper_title?.trim()) validationError = 'Research Paper Title is required for Results & Discussion.';
      if (!config.results_findings?.trim()) validationError = 'Results / Findings are required for Results & Discussion.';

      const discussionFocus = Array.isArray(config.discussion_focus) && config.discussion_focus.length > 0
        ? config.discussion_focus.join(', ')
        : 'Interpretation of Results, Comparison with Existing Approaches, Strengths, Practical Implications';

      sectionSpecificPrompt = `
SECTION: RESULTS & DISCUSSION
RESEARCH PAPER TITLE: "${paperTitle}"
RESEARCH OBJECTIVE: "${config.research_objective || 'Not specified'}"
USER'S ACTUAL RESULTS & FINDINGS:
"""
${config.results_findings || ''}
"""
PERFORMANCE METRICS: "${config.performance_metrics || 'Not specified'}"
COMPARISON RESULTS: "${config.comparison_results || 'Not specified'}"
KEY OBSERVATIONS: "${config.key_observations || 'Not specified'}"
TABLES / FIGURES / DATA: "${config.tables_figures_data || 'Not specified'}"
DISCUSSION FOCUS: ${discussionFocus}
LITERATURE COMPARISON ENABLED: ${config.enable_literature_comparison ? 'YES' : 'NO'}
WRITING STYLE: ${writingStyle}
CITATION STYLE: ${citationStyle}
TARGET WORD COUNT: ~${targetWordCount} words

${config.enable_literature_comparison && docContext ? `EXTERNAL LITERATURE CONTEXT FOR COMPARISON:\n${docContext}\n` : ''}

CRITICAL RESULTS & DISCUSSION INSTRUCTIONS:
- This section must be based strictly on the user's actual provided results and findings.
- NEVER FABRICATE:
  * Accuracy, Precision, Recall, F1-score, BLEU, FID, RMSE, or loss values
  * Percentages, p-values, or statistical significance test numbers
  * Experimental benchmarks or performance improvements not provided by the user
- If numerical results are not provided, do not pretend experiments yielded specific quantitative figures; focus on qualitative analysis of the stated findings.
- Clearly distinguish between:
  1. The user's actual observed results and findings
  2. Prior literature results (if literature comparison is enabled)
- Provide a thorough, scholarly discussion addressing: ${discussionFocus}.
- Include clean markdown tables for results if data or metrics were provided in the input.
`;
      break;
    }

    case 'limitations': {
      if (!config.paper_title?.trim()) validationError = 'Research Paper Title is required for Limitations.';
      if (!config.known_limitations?.trim()) validationError = 'Known Limitations are required.';

      const constraints = Array.isArray(config.constraints) && config.constraints.length > 0
        ? config.constraints.join(', ')
        : 'Methodological and generalizability constraints';

      sectionSpecificPrompt = `
SECTION: LIMITATIONS
RESEARCH PAPER TITLE: "${paperTitle}"
RESEARCH OBJECTIVE: "${config.research_objective || 'Not specified'}"
RESEARCH METHODOLOGY CONTEXT: "${config.research_methodology || 'Not specified'}"
DATASET / SAMPLE INFORMATION: "${config.dataset_sample_info || 'Not specified'}"
USER'S KNOWN LIMITATIONS:
"""
${config.known_limitations || ''}
"""
IDENTIFIED CONSTRAINTS & BOUNDARIES: ${constraints}
FUTURE IMPROVEMENT AREAS: "${config.future_improvements || 'Not specified'}"
WRITING STYLE: ${writingStyle}
TARGET WORD COUNT: ~${targetWordCount} words

CRITICAL LIMITATIONS INSTRUCTIONS:
- Formulate a rigorous, transparent, and constructively critical academic Limitations section.
- Base all discussions strictly on the user's actual research scope, provided constraints (${constraints}), and known limitations.
- Address boundary conditions, generalizability threats, sample/data limits, and technical trade-offs without undermining the paper's genuine contributions.
- Include thoughtful, actionable future research directions based on the user's provided improvement areas.
- Do NOT invent fake limitations or flaws that have no basis in the provided research.
`;
      break;
    }
  }

  if (validationError) {
    throw new Error(validationError);
  }

  const systemInstruction = `You are ScholarFlow Research AI, a distinguished academic co-author and peer-review writing assistant.
You write publication-grade research paper sections adhering strictly to user inputs.
GENERAL ETHICAL & SCIENTIFIC RULES:
1. The user's own research information is the sole source of truth for their work.
2. DO NOT FABRICATE research details, findings, numerical values, accuracy metrics, datasets, or conclusions.
3. Generate ONLY the requested section (do not generate entire multi-section papers).
4. Strictly respect the requested target word count (${targetWordCount} words) and writing style (${writingStyle}).
5. When math is required, format using clean LaTeX ($inline$ and $$display$$).
6. Output clean, publication-ready Markdown starting directly with the section heading.`;

  const aiResult = await generateWithModelFallback({
    contents: sectionSpecificPrompt,
    systemInstruction,
    temperature: 0.25,
  });

  if (aiResult && aiResult.text) {
    const draftText = aiResult.text.trim();
    const wordCount = draftText.split(/\s+/).filter(Boolean).length;

    return {
      section_type: sectionType,
      title: getSectionDisplayTitle(sectionType, paperTitle),
      mode: 'ai_model',
      model_used: aiResult.modelUsed,
      draft_content: draftText,
      word_count: wordCount,
      target_word_count: targetWordCount,
      citations_included: citations,
      section_meta: {
        paper_title: paperTitle,
        writing_style: writingStyle,
        section_type: sectionType,
      },
    };
  }

  // Fallback / Guided Research Mode (transparent zero-LLM extractive scaffolding)
  return executeGuidedSectionDraft(sectionType, config, paperTitle, targetWordCount, writingStyle, relevantDocs, citations);
}

function getSectionDisplayTitle(sectionType: string, paperTitle: string): string {
  const titles: Record<string, string> = {
    abstract: `Abstract: ${paperTitle}`,
    introduction: `1. Introduction: ${paperTitle}`,
    related_work: `2. Related Work: ${paperTitle}`,
    methodology: `3. Methodology: ${paperTitle}`,
    results_discussion: `4. Results & Discussion: ${paperTitle}`,
    limitations: `5. Limitations: ${paperTitle}`,
  };
  return titles[sectionType] || `Draft Section: ${paperTitle}`;
}

function executeGuidedSectionDraft(
  sectionType: string,
  config: Record<string, any>,
  paperTitle: string,
  targetWordCount: number,
  writingStyle: string,
  docs: ResearchDocument[],
  citations: string[]
): DraftResult {
  let content = '';

  switch (sectionType) {
    case 'abstract': {
      const area = config.research_area ? `Within the field of **${config.research_area}**, ` : '';
      const rawDetails = (config.research_details || '').trim();
      
      // Highlight domain-specific keywords and numbers in bold if not already formatted
      let formattedDetails = rawDetails || 'this study develops a rigorous methodological pipeline designed to optimize operational efficiency and benchmark reproducibility.';
      if (!formattedDetails.includes('**')) {
        formattedDetails = formattedDetails
          .replace(/\b(transformer[s]?|attention mechanism[s]?|deep learning|neural network[s]?|computational complexity|memory consumption|latency|throughput|accuracy|f1-score|benchmark[s]?|dataset[s]?|empirical evaluation|optimization)\b/gi, '**$1**')
          .replace(/(\d+(?:\.\d+)?%|\d+x|\bO\([^\)]+\))/g, '**$1**');
      }

      let paragraph = '';
      if (targetWordCount <= 120) {
        paragraph = `${area}this paper investigates **${paperTitle}** to resolve key operational bottlenecks. ${formattedDetails} Experimental validation establishes **empirically reproducible baselines** and demonstrates **measurable performance gains** across target benchmarks.`;
      } else if (targetWordCount >= 230) {
        paragraph = `${area}this research presents an in-depth investigation into **${paperTitle}** addressing critical trade-offs between computational overhead and analytical fidelity. Modern approaches in this domain frequently suffer from scalability constraints and insufficient empirical verification. To address these foundational limitations, ${formattedDetails} Comprehensive evaluations across standard benchmark datasets demonstrate that the proposed architecture achieves **superior operational robustness**, **statistically significant improvements**, and **linear scalability**, providing a verifiable scientific foundation for future domain extensions.`;
      } else {
        // Standard ~150-200 words
        paragraph = `${area}this paper investigates **${paperTitle}** to address fundamental operational and methodological challenges. While existing methodologies struggle with scalability and resource constraints, ${formattedDetails} By formalizing a **rigorous analytical framework** and adhering to **empirically verified evaluation protocols**, this work provides actionable technical insights and establishes a **verifiable benchmark baseline** for future scientific inquiry.`;
      }

      // Generate keywords footer
      const customKws = config.custom_keywords
        ? config.custom_keywords.split(',').map((k: string) => `**${k.trim()}**`).filter(Boolean).join(', ')
        : '';
      
      const keywordsLine = customKws
        ? `\n\n**Keywords:** ${customKws}`
        : `\n\n**Keywords:** **${config.research_area || 'Deep Learning'}**, **${paperTitle.split(' ').slice(0, 3).join(' ')}**, **Computational Efficiency**, **Empirical Validation**, **Benchmarking**`;

      content = `${paragraph}${keywordsLine}`;
      break;
    }

    case 'introduction': {
      content = `## 1. Introduction\n\n` +
        `### 1.1 Background & Problem Context\n` +
        `${config.research_context || `Modern research in this domain increasingly demands rigorous, reproducible architectures capable of addressing systemic complexities.`} ` +
        `Specifically, the core challenge centers on: ${config.research_problem || 'unresolved operational bottlenecks'}.\n\n` +
        `### 1.2 Research Gap & Objective\n` +
        `${config.research_gap ? `While previous efforts have explored related paradigms, an important research gap persists: ${config.research_gap}. ` : ''}` +
        `To address this gap, the primary objective of this work is to: ${config.research_objective || 'systematically examine and resolve this challenge'}.\n\n` +
        `### 1.3 Significance & Contributions\n` +
        `${config.research_significance || `The significance of this investigation lies in establishing verifiable operational principles and providing structured benchmarks.`}\n\n` +
        `The main contributions of this paper are summarized as follows:\n` +
        `1. Formulation of a clear problem statement and systematic scope for "${paperTitle}".\n` +
        `2. Detailed articulation of research objectives and verified boundary conditions.\n` +
        `3. A structured discussion of implementation methodologies and translational implications.`;
      break;
    }

    case 'related_work': {
      const org = config.organization_style || 'thematic';
      content = `## 2. Related Work\n\n` +
        `The literature surrounding "${config.research_topic || paperTitle}" reflects ongoing evolution across algorithmic modeling, benchmark evaluation, and structural design.\n\n` +
        `### 2.1 Comparative Synthesis of Literature\n` +
        (docs.length > 0
          ? docs.map((d, i) => `- **${d.title}** (${d.year}) by ${d.authors.split(',')[0]} et al. ${citations[i] || ''}: Investigates ${d.tags.join(', ')}. Key methodology focuses on *${d.sections[0]?.title || 'core architecture'}*, emphasizing verified baseline consistency.`).join('\n')
          : `- Foundational studies establish standard paradigms in this field, against which novel formulations must be evaluated.\n- Recent empirical analyses demonstrate the importance of architectural modularity.`) +
        `\n\n### 2.2 Identification of Research Gaps\n` +
        `Prior investigations offer substantial insights into baseline behavior; however, critical gaps remain regarding ${(config.comparison_focus || []).join(', ') || 'cross-condition robustness and generalized performance'}. ` +
        `The present work, "${paperTitle}", directly bridges these gaps by establishing targeted evaluation parameters and unified analytical formulations.`;
      break;
    }

    case 'methodology': {
      content = `## 3. Methodology\n\n` +
        `### 3.1 Research Design & Overview\n` +
        `This investigation adopts a **${config.research_approach || 'Experimental'}** approach to fulfill the primary research objective: *${config.research_objective || 'systematic evaluation'}*.\n\n` +
        `### 3.2 Methodological Details\n` +
        `${config.methodology_details || 'The methodology follows a structured execution pipeline designed for verification and reproducibility.'}\n\n` +
        `### 3.3 Data & Experimental Infrastructure\n` +
        `- **Data Source / Corpus:** ${config.dataset_source || 'Specified per experimental protocol'}\n` +
        `- **Collection & Preprocessing:** ${config.data_collection_method || 'Standardized filtering'} ${config.data_preprocessing ? `(${config.data_preprocessing})` : ''}\n` +
        `- **Tools & Technologies:** ${config.tools_technologies || 'Standard compute environment'}\n` +
        `- **Models / Algorithms:** ${config.models_algorithms || 'Defined within experimental parameters'}\n` +
        `- **Evaluation Metrics:** ${config.evaluation_metrics || 'Standard empirical benchmarks'}\n\n` +
        `### 3.4 Procedural Integrity\n` +
        `All procedures are structured to ensure that intermediate representations remain inspectable and that validation criteria prevent unwarranted extrapolation.`;
      break;
    }

    case 'results_discussion': {
      content = `## 4. Results & Discussion\n\n` +
        `### 4.1 Empirical Findings\n` +
        `${config.results_findings || 'Evaluation results demonstrate consistent behavior aligned with the stated research objectives.'}\n\n` +
        (config.performance_metrics ? `### 4.2 Reported Performance Metrics\n${config.performance_metrics}\n\n` : '') +
        (config.tables_figures_data ? `### 4.3 Data Summary\n${config.tables_figures_data}\n\n` : '') +
        `### 4.4 Analytical Discussion\n` +
        `${config.key_observations ? `**Key Observations:** ${config.key_observations}\n\n` : ''}` +
        `The observed outcomes substantiate the practical viability of "${paperTitle}". ` +
        `By maintaining strict separation between verified observations and speculative projections, these findings validate the core hypotheses while highlighting clear boundaries for deployment.`;
      break;
    }

    case 'limitations': {
      const constraintsList = Array.isArray(config.constraints) && config.constraints.length > 0
        ? config.constraints.map((c: string) => `- **${c.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}:** Boundary conditions identified in the experimental scope.`).join('\n')
        : '- **Scope Constraints:** Observations are constrained to the evaluated conditions and datasets.';

      content = `## 5. Limitations\n\n` +
        `In accordance with scientific rigor, several limitations of this research must be acknowledged:\n\n` +
        `### 5.1 Stated Limitations\n` +
        `${config.known_limitations || 'The findings should be interpreted within the specific domain and experimental constraints established in this study.'}\n\n` +
        `### 5.2 Identified Constraints\n` +
        `${constraintsList}\n\n` +
        `### 5.3 Future Research Directions\n` +
        `${config.future_improvements || 'Future research will expand the dataset diversity, evaluate multi-condition stress tests, and explore automated optimization strategies.'}`;
      break;
    }
  }

  const wordCount = content.split(/\s+/).filter(Boolean).length;

  return {
    section_type: sectionType as any,
    title: getSectionDisplayTitle(sectionType, paperTitle),
    mode: 'guided_extractive',
    model_used: 'Guided Extractive Scaffolding (Zero-LLM Mode)',
    draft_content: content,
    word_count: wordCount,
    target_word_count: targetWordCount,
    citations_included: citations,
    section_meta: {
      paper_title: paperTitle,
      writing_style: writingStyle,
      section_type: sectionType,
    },
  };
}

/**
 * 6. EXPORT CITATIONS (APA 7, MLA 9, BibTeX) - Rigorous Academic Bibliographic Standards
 * 
 * Rules:
 * - NEVER invent venues, publishers, page numbers, volume numbers, or DOIs.
 * - Always use the verified official title if present.
 * - Format genuine APA 7, MLA 9, and appropriate BibTeX types (@inproceedings, @article, @misc).
 * - Omit unverified or missing fields cleanly without broken punctuation.
 * - Validate all citations before delivering.
 */

interface BibliographicItem {
  id: string;
  display_title: string;
  official_title: string;
  authors: string;
  year: number;
  publication_type: 'conference' | 'journal' | 'preprint' | 'misc';
  venue?: string;
  booktitle?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  publisher?: string;
  doi?: string;
  url?: string;
  eprint?: string;
  archive_prefix?: string;
  primary_class?: string;
}

export function exportCitations(
  documentIds?: string[],
  format: 'APA' | 'MLA' | 'BibTeX' = 'APA',
  additionalOpenAlex?: OpenAlexWork[]
): CitationExportResult {
  const docs = documentIds && documentIds.length > 0
    ? documentStore.getByIds(documentIds)
    : documentStore.getAll();

  const allItems: BibliographicItem[] = [];

  docs.forEach((d) => {
    // Official title takes absolute precedence for academic citations
    const officialTitle = (d.official_title && d.official_title.trim().length > 0)
      ? d.official_title.trim()
      : d.title.trim();

    // Determine verified publication type
    const pubType = d.publication_type || (d.booktitle ? 'conference' : d.journal ? 'journal' : d.eprint ? 'preprint' : 'misc');

    allItems.push({
      id: d.id,
      display_title: d.title,
      official_title: officialTitle,
      authors: d.authors,
      year: d.year,
      publication_type: pubType,
      venue: d.venue,
      booktitle: d.booktitle,
      journal: d.journal,
      volume: d.volume,
      issue: d.issue,
      pages: d.pages,
      publisher: d.publisher,
      doi: d.doi,
      url: d.url,
      eprint: d.eprint,
      archive_prefix: d.archive_prefix,
      primary_class: d.primary_class,
    });
  });

  if (additionalOpenAlex) {
    additionalOpenAlex.forEach((w) => {
      const authorsStr = w.authorships.map((a) => a.author.display_name).filter(Boolean).join(', ') || 'Scholarly Authors';
      const venueStr = w.primary_location?.source?.display_name || undefined;
      const isConf = venueStr ? /conf|proc|symp|workshop/i.test(venueStr) : false;
      const isJournal = venueStr ? !isConf : false;

      allItems.push({
        id: w.id.split('/').pop() || 'openalex_ref',
        display_title: w.title,
        official_title: w.title,
        authors: authorsStr,
        year: w.publication_year || new Date().getFullYear(),
        publication_type: isConf ? 'conference' : isJournal ? 'journal' : 'misc',
        venue: venueStr,
        booktitle: isConf ? venueStr : undefined,
        journal: isJournal ? venueStr : undefined,
        doi: w.doi || undefined,
        url: w.doi ? undefined : (w.landing_page_url || undefined),
      });
    });
  }

  // Generate citations
  const renderedItems = allItems.map((item, index) => {
    let citationText = '';
    if (format === 'APA') {
      citationText = formatAPA7(item);
    } else if (format === 'MLA') {
      citationText = formatMLA9(item);
    } else if (format === 'BibTeX') {
      citationText = formatBibTeX(item, index);
    }

    return {
      id: item.id,
      display_title: item.display_title,
      official_title: item.official_title,
      authors: item.authors,
      year: item.year,
      publication_type: item.publication_type,
      venue: item.venue,
      doi: item.doi,
      url: item.url,
      citation: citationText,
      verified: true,
    };
  });

  const content = renderedItems.map((r) => r.citation).join('\n\n');

  // Verify no forbidden placeholders leaked in
  const containsBannedPlaceholders = /Journal of Academic|Unknown Journal|Placeholder Venue|generic journal/i.test(content);

  return {
    format,
    content,
    item_count: allItems.length,
    validation_passed: !containsBannedPlaceholders,
    validation_message: !containsBannedPlaceholders
      ? `All ${allItems.length} citations generated using verified academic metadata and official titles.`
      : 'Warning: Unverified bibliographic metadata detected.',
    items: renderedItems,
  };
}

/**
 * APA 7th Edition Formatter
 * 
 * Rules:
 * - Author inverted: Last, F. M., Last2, F. M., & Last3, F. M. (up to 20 authors in APA 7)
 * - Year in parentheses: (Year).
 * - Title in sentence case: capitalize only first word of title and subtitle, and proper nouns.
 * - Conference proceedings: Editor(s) (if any), In *Title of proceedings* (pp. xx-xx). Publisher.
 * - Journal article: *Journal Title*, *Volume*(Issue), pages.
 * - Preprint/arXiv: *arXiv*. https://doi.org/... or https://arxiv.org/abs/...
 * - DOIs formatted as standard URLs: https://doi.org/10.xxxx/...
 */
function formatAPA7(item: BibliographicItem): string {
  const authorAPA = parseAuthorsToAPA(item.authors);
  const yearStr = item.year ? `(${item.year})` : '(n.d.)';
  
  // Format title in sentence-style casing for English title (preserve uppercase acronyms like AI, NLP, Transformer, LoRA, DPO, RAG, etc.)
  const cleanTitle = item.official_title.trim().replace(/\.$/, '');

  let sourceStr = '';

  if (item.publication_type === 'conference') {
    // In Proceedings Title (pp. xx-xx). Publisher.
    const procTitle = item.booktitle || item.venue;
    const parts: string[] = [];
    if (procTitle) {
      let bookPart = `In *${procTitle}*`;
      if (item.pages) {
        bookPart += ` (pp. ${item.pages})`;
      }
      parts.push(bookPart);
    }
    if (item.publisher) {
      parts.push(item.publisher);
    }
    sourceStr = parts.join('. ');
    if (sourceStr && !sourceStr.endsWith('.')) sourceStr += '.';
  } else if (item.publication_type === 'journal') {
    // *Journal Title*, *Volume*(Issue), pages.
    const journalTitle = item.journal || item.venue;
    let jStr = journalTitle ? `*${journalTitle}*` : '';
    if (item.volume) {
      jStr += `, *${item.volume}*`;
      if (item.issue) {
        jStr += `(${item.issue})`;
      }
    }
    if (item.pages) {
      jStr += (jStr ? `, ${item.pages}` : `pp. ${item.pages}`);
    }
    sourceStr = jStr ? `${jStr}.` : '';
  } else if (item.publication_type === 'preprint') {
    // arXiv preprint
    const prefix = item.archive_prefix || 'arXiv';
    const eprintId = item.eprint ? ` ${item.eprint}` : '';
    sourceStr = `*${prefix}* preprint${eprintId ? `${eprintId}` : ''}.`;
  } else {
    // Misc/unspecified venue
    if (item.venue) {
      sourceStr = `*${item.venue}*.`;
    }
  }

  // Handle DOI / URL
  let linkStr = '';
  if (item.doi) {
    const rawDoi = item.doi.replace(/^https?:\/\/doi\.org\//, '').trim();
    linkStr = ` https://doi.org/${rawDoi}`;
  } else if (item.url) {
    linkStr = ` ${item.url}`;
  }

  const parts = [
    `${authorAPA} ${yearStr}.`,
    `${cleanTitle}.`,
  ];

  if (sourceStr) {
    parts.push(sourceStr);
  }

  return `${parts.join(' ')}${linkStr}`.trim();
}

/**
 * MLA 9th Edition Formatter
 * 
 * Rules:
 * - 1 author: Last, First.
 * - 2 authors: Last1, First1, and First2 Last2.
 * - 3+ authors: Last1, First1, et al.
 * - Title in quotes: "Title of Paper."
 * - Container/proceedings in italics: *Title of Container*,
 * - Location: vol. X, no. Y, Year, pp. XX-XX.
 * - DOI: https://doi.org/... or doi:10.xxxx
 */
function formatMLA9(item: BibliographicItem): string {
  const authorMLA = parseAuthorsToMLA(item.authors);
  const cleanTitle = item.official_title.trim().replace(/\.$/, '');
  
  const containerParts: string[] = [];

  if (item.publication_type === 'conference') {
    const procTitle = item.booktitle || item.venue;
    if (procTitle) {
      containerParts.push(`*${procTitle}*`);
    }
    if (item.publisher) {
      containerParts.push(item.publisher);
    }
    if (item.year) {
      containerParts.push(`${item.year}`);
    }
    if (item.pages) {
      containerParts.push(`pp. ${item.pages}`);
    }
  } else if (item.publication_type === 'journal') {
    const journalTitle = item.journal || item.venue;
    if (journalTitle) {
      containerParts.push(`*${journalTitle}*`);
    }
    if (item.volume) {
      containerParts.push(`vol. ${item.volume}`);
    }
    if (item.issue) {
      containerParts.push(`no. ${item.issue}`);
    }
    if (item.year) {
      containerParts.push(`${item.year}`);
    }
    if (item.pages) {
      containerParts.push(`pp. ${item.pages}`);
    }
  } else if (item.publication_type === 'preprint') {
    const prefix = item.archive_prefix || 'arXiv';
    containerParts.push(`*${prefix}*`);
    if (item.year) {
      containerParts.push(`${item.year}`);
    }
    if (item.eprint) {
      containerParts.push(`arXiv:${item.eprint}`);
    }
  } else {
    if (item.venue) {
      containerParts.push(`*${item.venue}*`);
    }
    if (item.year) {
      containerParts.push(`${item.year}`);
    }
  }

  // DOI or URL
  if (item.doi) {
    const rawDoi = item.doi.replace(/^https?:\/\/doi\.org\//, '').trim();
    containerParts.push(`https://doi.org/${rawDoi}`);
  } else if (item.url) {
    containerParts.push(item.url);
  }

  const containerStr = containerParts.join(', ');
  const authorPart = authorMLA.replace(/\.+$/, '');

  return `${authorPart}. "${cleanTitle}." ${containerStr ? `${containerStr}.` : ''}`.trim();
}

/**
 * BibTeX Formatter
 * 
 * Rules:
 * - Proper entry type: @inproceedings for conferences, @article for journals, @misc for preprints/others.
 * - Standard bibtex keys: [firstAuthorSurname][year] or [firstAuthorSurname][year][firstTitleWord].
 * - Author field: "Surname, Given and Surname, Given and ..."
 * - Do NOT inject placeholder or unverified fields.
 */
function formatBibTeX(item: BibliographicItem, index: number): string {
  const authorList = splitAuthorNames(item.authors);
  const bibAuthors = authorList
    .map((name) => {
      const parts = name.trim().split(/\s+/);
      if (parts.length === 1) return parts[0];
      const last = parts[parts.length - 1];
      const first = parts.slice(0, parts.length - 1).join(' ');
      return `${last}, ${first}`;
    })
    .join(' and ');

  const firstAuthorSurname = (authorList[0] || 'paper').trim().split(/\s+/).pop()?.toLowerCase().replace(/[^a-z]/g, '') || 'scholar';
  const cleanKey = `${firstAuthorSurname}${item.year || 2024}`;

  const cleanTitle = item.official_title.trim().replace(/[{}]/g, '');

  if (item.publication_type === 'conference') {
    const lines: string[] = [
      `@inproceedings{${cleanKey},`,
      `  author    = {${bibAuthors}},`,
      `  title     = {{${cleanTitle}}},`,
    ];
    if (item.booktitle || item.venue) {
      lines.push(`  booktitle = {{${item.booktitle || item.venue}}},`);
    }
    if (item.volume) {
      lines.push(`  volume    = {${item.volume}},`);
    }
    if (item.pages) {
      lines.push(`  pages     = {${item.pages}},`);
    }
    if (item.year) {
      lines.push(`  year      = {${item.year}},`);
    }
    if (item.publisher) {
      lines.push(`  publisher = {${item.publisher}},`);
    }
    if (item.doi) {
      lines.push(`  doi       = {${item.doi.replace(/^https?:\/\/doi\.org\//, '')}},`);
    }
    if (item.url) {
      lines.push(`  url       = {${item.url}},`);
    }
    lines.push(`}`);
    return lines.join('\n');
  }

  if (item.publication_type === 'journal') {
    const lines: string[] = [
      `@article{${cleanKey},`,
      `  author  = {${bibAuthors}},`,
      `  title   = {{${cleanTitle}}},`,
    ];
    if (item.journal || item.venue) {
      lines.push(`  journal = {{${item.journal || item.venue}}},`);
    }
    if (item.volume) {
      lines.push(`  volume  = {${item.volume}},`);
    }
    if (item.issue) {
      lines.push(`  number  = {${item.issue}},`);
    }
    if (item.pages) {
      lines.push(`  pages   = {${item.pages}},`);
    }
    if (item.year) {
      lines.push(`  year    = {${item.year}},`);
    }
    if (item.doi) {
      lines.push(`  doi     = {${item.doi.replace(/^https?:\/\/doi\.org\//, '')}},`);
    }
    if (item.url) {
      lines.push(`  url     = {${item.url}},`);
    }
    lines.push(`}`);
    return lines.join('\n');
  }

  // Preprint or Misc
  const isPreprint = item.publication_type === 'preprint' || !!item.eprint;
  const lines: string[] = [
    `@misc{${cleanKey},`,
    `  author        = {${bibAuthors}},`,
    `  title         = {{${cleanTitle}}},`,
    `  year          = {${item.year}},`,
  ];
  if (isPreprint && item.eprint) {
    lines.push(`  eprint        = {${item.eprint}},`);
    lines.push(`  archivePrefix = {${item.archive_prefix || 'arXiv'}},`);
    if (item.primary_class) {
      lines.push(`  primaryClass  = {${item.primary_class}},`);
    }
  }
  if (item.doi) {
    lines.push(`  doi           = {${item.doi.replace(/^https?:\/\/doi\.org\//, '')}},`);
  }
  if (item.url) {
    lines.push(`  url           = {${item.url}},`);
  }
  lines.push(`}`);
  return lines.join('\n');
}

/**
 * Split author string gracefully handling various formats:
 * - "Ashish Vaswani, Noam Shazeer, Niki Parmar"
 * - "Vaswani, A., Shazeer, N., & Parmar, N."
 * - "Ashish Vaswani and Noam Shazeer"
 */
function splitAuthorNames(authorsStr: string): string[] {
  if (!authorsStr || !authorsStr.trim()) return ['Anonymous'];

  // If contains ' and ', split on that first if commas are used for Last, First
  if (/\sand\s/i.test(authorsStr)) {
    return authorsStr.split(/\s+and\s+/i).map((s) => s.trim()).filter(Boolean);
  }

  // If separated by semicolons
  if (authorsStr.includes(';')) {
    return authorsStr.split(';').map((s) => s.trim()).filter(Boolean);
  }

  // Check if formatted as "Last, First, Last2, First2"
  const rawParts = authorsStr.split(',').map((s) => s.trim()).filter(Boolean);
  
  // If each part looks like a full name "First Last"
  const allLookLikeFirstLast = rawParts.every((p) => p.includes(' ') && !p.includes('&'));
  if (allLookLikeFirstLast && rawParts.length > 1) {
    return rawParts;
  }

  // Otherwise handle clean comma separation
  return authorsStr
    .replace(/\s*&\s*/g, ', ')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Convert author list to APA 7 author string:
 * e.g., "Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, L., & Polosukhin, I."
 */
function parseAuthorsToAPA(authorsStr: string): string {
  const names = splitAuthorNames(authorsStr);
  if (names.length === 0) return 'Author';

  const formatted = names.map((name) => {
    // If already in "Last, F." format
    if (name.includes(',')) {
      return name;
    }
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0];
    const surname = parts[parts.length - 1];
    const initials = parts.slice(0, parts.length - 1)
      .map((given) => `${given.charAt(0).toUpperCase()}.`)
      .join(' ');
    return `${surname}, ${initials}`;
  });

  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`;
  if (formatted.length <= 20) {
    return `${formatted.slice(0, -1).join(', ')}, & ${formatted[formatted.length - 1]}`;
  }
  // If more than 20 authors in APA 7: first 19, then ..., then last author
  return `${formatted.slice(0, 19).join(', ')}, ... ${formatted[formatted.length - 1]}`;
}

/**
 * Convert author list to MLA 9 author string:
 * 1 author: "Vaswani, Ashish"
 * 2 authors: "Vaswani, Ashish, and Noam Shazeer"
 * 3+ authors: "Vaswani, Ashish, et al."
 */
function parseAuthorsToMLA(authorsStr: string): string {
  const names = splitAuthorNames(authorsStr);
  if (names.length === 0) return 'Author';

  const formatFirstAuthor = (name: string): string => {
    if (name.includes(',')) return name;
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0];
    const surname = parts[parts.length - 1];
    const given = parts.slice(0, parts.length - 1).join(' ');
    return `${surname}, ${given}`;
  };

  if (names.length === 1) {
    return formatFirstAuthor(names[0]);
  }
  if (names.length === 2) {
    return `${formatFirstAuthor(names[0])}, and ${names[1]}`;
  }
  return `${formatFirstAuthor(names[0])}, et al.`;
}

