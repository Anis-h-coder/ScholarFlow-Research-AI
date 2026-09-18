export interface DocumentSection {
  title: string;
  content: string;
}

export interface ResearchDocument {
  id: string;
  title: string;
  official_title?: string;
  filename: string;
  file_type: 'pdf' | 'docx' | 'txt' | 'md';
  size_bytes: number;
  word_count: number;
  reading_time_min: number;
  uploaded_at: string;
  authors: string;
  year: number;
  doi?: string;
  url?: string;
  venue?: string;
  publication_type?: 'conference' | 'journal' | 'preprint' | 'misc';
  booktitle?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  publisher?: string;
  eprint?: string;
  archive_prefix?: string;
  primary_class?: string;
  abstract: string;
  extracted_text: string;
  sections: DocumentSection[];
  tags: string[];
}

export type CommandType = 'summary' | 'objectives_impact' | 'key_insights' | 'evidence_extraction';

export interface CommandResult {
  command: CommandType;
  document_ids: string[];
  mode: 'ai_model' | 'guided_extractive';
  model_used: string;
  title: string;
  content: string;
  structured_data?: Record<string, any>;
  sources: Array<{ id: string; title: string; authors: string; year: number }>;
}

export interface OpenAlexWork {
  id: string;
  title: string;
  publication_year: number | null;
  doi: string | null;
  landing_page_url: string | null;
  authorships: Array<{
    author: {
      id: string;
      display_name: string;
    };
    institutions?: Array<{
      display_name: string;
    }>;
  }>;
  primary_location?: {
    source?: {
      display_name: string;
      issn_l?: string;
    };
  };
  cited_by_count: number;
  abstract: string;
}

export interface SemanticPassage {
  citation_label: string;
  paper_title: string;
  official_title: string;
  section_title: string;
  page: number;
  text: string;
  score: number;
  match_type: string;
  relevance_reason?: string;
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
  semantic_passages?: SemanticPassage[];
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
  inputs: string[]; // "Things You Change"
  outcomes: string[]; // "Things You Measure"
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

export type DraftSectionType =
  | 'abstract'
  | 'introduction'
  | 'related_work'
  | 'methodology'
  | 'results_discussion'
  | 'limitations';

export interface AbstractSectionConfig {
  paper_title: string;
  research_area: string;
  research_details: string;
  length: '100' | '150' | '200' | '250' | 'custom';
  custom_length?: number;
  highlight_keywords?: boolean;
  custom_keywords?: string;
  abstract_type?: 'unstructured' | 'structured';
  writing_style: 'academic' | 'technical' | 'concise' | 'professional';
}

export interface IntroductionSectionConfig {
  paper_title: string;
  research_problem: string;
  research_context: string;
  research_objective: string;
  research_gap: string;
  research_significance: string;
  length: '300' | '500' | '750' | '1000' | 'custom';
  custom_length?: number;
  writing_style: 'academic' | 'technical' | 'professional';
  enable_literature_support: boolean;
}

export interface RelatedWorkSectionConfig {
  paper_title: string;
  research_topic: string;
  research_focus: string;
  comparison_focus: string[]; // e.g. ['methods', 'models_algorithms', 'datasets', 'results', 'advantages_limitations', 'research_gaps']
  organization_style: 'thematic' | 'chronological' | 'method_based' | 'comparative';
  length: '500' | '750' | '1000' | '1500' | 'custom';
  custom_length?: number;
  citation_style: 'IEEE' | 'APA' | 'MLA' | 'Chicago' | 'Vancouver';
  writing_style: 'academic' | 'technical' | 'critical';
}

export interface MethodologySectionConfig {
  paper_title: string;
  research_objective: string;
  research_approach: 'experimental' | 'quantitative' | 'qualitative' | 'mixed_methods' | 'computational' | 'survey' | 'other';
  custom_approach?: string;
  methodology_details: string;
  dataset_source: string;
  data_collection_method: string;
  data_preprocessing: string;
  tools_technologies: string;
  models_algorithms: string;
  experimental_setup: string;
  evaluation_metrics: string;
  length: '500' | '750' | '1000' | '1500' | 'custom';
  custom_length?: number;
  writing_style: 'academic' | 'technical' | 'professional';
}

export interface ResultsDiscussionSectionConfig {
  paper_title: string;
  research_objective: string;
  results_findings: string;
  performance_metrics: string;
  comparison_results: string;
  key_observations: string;
  tables_figures_data: string;
  discussion_focus: string[]; // ['interpretation', 'comparison_existing', 'strengths', 'unexpected_findings', 'practical_implications']
  enable_literature_comparison: boolean;
  length: '500' | '750' | '1000' | '1500' | 'custom';
  custom_length?: number;
  citation_style: 'IEEE' | 'APA' | 'MLA' | 'Chicago' | 'Vancouver';
  writing_style: 'academic' | 'technical' | 'professional' | 'critical';
}

export interface LimitationsSectionConfig {
  paper_title: string;
  research_objective: string;
  research_methodology: string;
  dataset_sample_info: string;
  known_limitations: string;
  constraints: string[]; // ['dataset_limitations', 'sample_size', 'computational_resources', 'time_constraints', 'generalizability', 'method_limitations', 'data_quality', 'model_limitations']
  future_improvements: string;
  length: '200' | '300' | '500' | 'custom';
  custom_length?: number;
  writing_style: 'academic' | 'professional' | 'concise';
}

export interface SectionDraftRequest {
  section_type: DraftSectionType;
  config: Record<string, any>;
  document_ids?: string[];
}

export interface DraftResult {
  section_type: DraftSectionType;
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

export interface HealthState {
  status: string;
  app: string;
  version: string;
  llm_connected: boolean;
  model: string;
  mode: string;
  documents_count: number;
  timestamp: string;
}

export type ActiveTab =
  | 'qa'
  | 'analysis'
  | 'compare'
  | 'synthesis'
  | 'writer';
