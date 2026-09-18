import { getGeminiAI } from './gemini.js';
import { ResearchDocument } from './documentStore.js';

export interface PassageChunk {
  id: string;
  doc_id: string;
  paper_index: number;
  paper_title: string;
  official_title: string;
  authors: string;
  year: number;
  section_title: string;
  page: number;
  text: string;
  citation_label: string; // e.g., "[Paper 1, Methodology, p. 3]"
  embedding?: number[] | null;
}

export interface SemanticSearchResult {
  chunk: PassageChunk;
  score: number;
  match_type: 'dense_embedding' | 'semantic_conceptual' | 'lexical_grounded';
  relevance_reason?: string;
}

// In-memory chunk cache
let indexedChunks: PassageChunk[] = [];
let isIndexing = false;

// Concept / domain taxonomy for semantic expansion (academic NLP & ML)
const CONCEPT_TAXONOMY: Record<string, string[]> = {
  'rag': ['retrieval augmented generation', 'dense retriever', 'retrieved context', 'grounding', 'external knowledge', 'hallucination reduction', 'dpr', 'vector index'],
  'accuracy': ['precision', 'recall', 'f1 score', 'perplexity', 'benchmark retention', 'bleu', 'rouge', 'exact match', 'error rate'],
  'attention': ['self-attention', 'transformer', 'multi-head attention', 'query key value', 'quadratic complexity', 'long-range dependencies', 'parallelization'],
  'diffusion': ['latent diffusion', 'denoising', 'perceptual compression', 'latent space', 'unet', 'noise schedule', 'image synthesis'],
  'alignment': ['direct preference optimization', 'dpo', 'rlhf', 'reward model', 'policy gradient', 'human preferences', 'chosen rejected pairs'],
  'efficiency': ['lora', 'low-rank adaptation', 'parameter efficient', 'memory footprint', 'vram', 'quantization', 'training speed', 'latency'],
  'reasoning': ['chain of thought', 'scratchpad', 'step by step', 'intermediate rationale', 'multi-step problem solving', 'gsm8k'],
};

/**
 * Splits text into estimated academic pages and paragraph chunks
 */
export function chunkDocument(doc: ResearchDocument, paperIndex: number): PassageChunk[] {
  const chunks: PassageChunk[] = [];
  const wordsPerPage = 380;
  let runningWordCount = 0;

  const sections = doc.sections && doc.sections.length > 0
    ? doc.sections
    : [{ title: 'Main Body', content: doc.extracted_text || doc.abstract || '' }];

  const cleanShortTitle = doc.official_title
    ? (doc.official_title.split(':')[0] || doc.official_title).trim()
    : `Paper ${paperIndex}`;

  for (const section of sections) {
    const rawParagraphs = section.content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const paragraphs = rawParagraphs.length > 0 ? rawParagraphs : [section.content];

    for (const paragraph of paragraphs) {
      const words = paragraph.split(/\s+/).filter(Boolean);
      if (words.length < 15) continue; // Skip trivial fragments

      const pageNumber = Math.max(1, Math.floor(runningWordCount / wordsPerPage) + 1);
      runningWordCount += words.length;

      const chunkId = `${doc.id}-p${pageNumber}-${chunks.length + 1}`;
      const citationLabel = `[${cleanShortTitle}, ${section.title.replace(/^[0-9\.\s]+/, '')}, p. ${pageNumber}]`;

      chunks.push({
        id: chunkId,
        doc_id: doc.id,
        paper_index: paperIndex,
        paper_title: doc.title,
        official_title: doc.official_title || doc.title,
        authors: doc.authors,
        year: doc.year,
        section_title: section.title,
        page: pageNumber,
        text: paragraph,
        citation_label: citationLabel,
        embedding: null,
      });
    }
  }

  // Fallback: if no chunks were extracted from sections, chunk the extracted text directly
  if (chunks.length === 0) {
    const fallbackText = doc.extracted_text || doc.abstract || 'Document content unavailable.';
    const words = fallbackText.split(/\s+/);
    const chunkSize = 150;
    for (let i = 0; i < words.length; i += chunkSize) {
      const slice = words.slice(i, i + chunkSize).join(' ');
      const pageNumber = Math.max(1, Math.floor(i / wordsPerPage) + 1);
      chunks.push({
        id: `${doc.id}-chunk-${chunks.length + 1}`,
        doc_id: doc.id,
        paper_index: paperIndex,
        paper_title: doc.title,
        official_title: doc.official_title || doc.title,
        authors: doc.authors,
        year: doc.year,
        section_title: 'Overview',
        page: pageNumber,
        text: slice,
        citation_label: `[${cleanShortTitle}, Overview, p. ${pageNumber}]`,
        embedding: null,
      });
    }
  }

  return chunks;
}

/**
 * Rebuild index across all documents in the corpus
 */
export async function rebuildCorpusIndex(documents: ResearchDocument[]): Promise<PassageChunk[]> {
  if (isIndexing) return indexedChunks;
  isIndexing = true;
  try {
    const allChunks: PassageChunk[] = [];
    documents.forEach((doc, idx) => {
      const docChunks = chunkDocument(doc, idx + 1);
      allChunks.push(...docChunks);
    });

    indexedChunks = allChunks;
    return indexedChunks;
  } finally {
    isIndexing = false;
  }
}

/**
 * Computes cosine similarity between two vectors
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  const denominator = Math.sqrt(magA) * Math.sqrt(magB);
  return denominator === 0 ? 0 : dot / denominator;
}

/**
 * Generates an embedding vector for a string using Gemini API if available
 */
async function getGeminiEmbedding(text: string): Promise<number[] | null> {
  const ai = getGeminiAI();
  if (!ai) return null;

  try {
    // Truncate text to avoid token limits
    const safeText = text.slice(0, 1500);
    // Use gemini-embedding-2-preview or text-embedding-004
    const response: any = await ai.models.embedContent({
      model: 'text-embedding-004',
      contents: safeText,
    });

    if (response?.embedding?.values) {
      return response.embedding.values;
    }
    if (response?.embeddings?.[0]?.values) {
      return response.embeddings[0].values;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Conceptual semantic vector representation using domain vocabulary expansion & term frequencies
 */
function computeSemanticConceptVector(text: string): Map<string, number> {
  const words = text.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  const vector = new Map<string, number>();

  for (const word of words) {
    vector.set(word, (vector.get(word) || 0) + 1.0);
    // Check concept taxonomy for conceptual synonym expansion
    for (const [conceptKey, terms] of Object.entries(CONCEPT_TAXONOMY)) {
      if (word === conceptKey || terms.some((t) => t.includes(word))) {
        vector.set(`__concept_${conceptKey}`, (vector.get(`__concept_${conceptKey}`) || 0) + 2.0);
        for (const term of terms) {
          const subwords = term.split(/\s+/);
          for (const sw of subwords) {
            if (sw.length > 3) {
              vector.set(sw, (vector.get(sw) || 0) + 0.5);
            }
          }
        }
      }
    }
  }

  // Normalize
  let sumSq = 0;
  for (const val of vector.values()) {
    sumSq += val * val;
  }
  const norm = Math.sqrt(sumSq) || 1;
  for (const [k, v] of vector.entries()) {
    vector.set(k, v / norm);
  }

  return vector;
}

function computeMapCosine(mapA: Map<string, number>, mapB: Map<string, number>): number {
  let dot = 0;
  const smaller = mapA.size < mapB.size ? mapA : mapB;
  const larger = mapA.size < mapB.size ? mapB : mapA;

  for (const [key, valA] of smaller.entries()) {
    const valB = larger.get(key);
    if (valB !== undefined) {
      dot += valA * valB;
    }
  }
  return Math.max(0, Math.min(1, dot));
}

/**
 * Semantic Passage Retrieval
 * Finds conceptually relevant passages even when exact keywords differ
 */
export async function searchSemanticPassages(
  query: string,
  targetDocuments: ResearchDocument[],
  topK = 6
): Promise<SemanticSearchResult[]> {
  const allowedDocIds = new Set(targetDocuments.map((d) => d.id));
  
  // Ensure chunks are built
  let pool = indexedChunks.filter((c) => allowedDocIds.has(c.doc_id));
  if (pool.length === 0) {
    const docMap = new Map(targetDocuments.map((d, i) => [d.id, i + 1]));
    pool = targetDocuments.flatMap((doc) => chunkDocument(doc, docMap.get(doc.id) || 1));
  }

  if (pool.length === 0) return [];

  // Try neural embedding retrieval if Gemini is connected
  const queryEmbedding = await getGeminiEmbedding(query);
  const queryConceptVector = computeSemanticConceptVector(query);
  const queryWords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);

  const results: SemanticSearchResult[] = [];

  for (const chunk of pool) {
    let score = 0;
    let matchType: SemanticSearchResult['match_type'] = 'lexical_grounded';

    // 1. Conceptual Vector Similarity
    const chunkConceptVector = computeSemanticConceptVector(chunk.text + ' ' + chunk.section_title);
    const conceptScore = computeMapCosine(queryConceptVector, chunkConceptVector);

    // 2. Dense Neural Similarity (if embedding available)
    let denseScore = 0;
    if (queryEmbedding && chunk.embedding) {
      denseScore = cosineSimilarity(queryEmbedding, chunk.embedding);
      matchType = 'dense_embedding';
    }

    // 3. Keyword / title exact match
    let lexicalScore = 0;
    const lowerText = chunk.text.toLowerCase();
    const lowerTitle = chunk.section_title.toLowerCase();
    for (const w of queryWords) {
      if (lowerTitle.includes(w)) lexicalScore += 0.3;
      if (lowerText.includes(w)) lexicalScore += 0.15;
    }
    lexicalScore = Math.min(1.0, lexicalScore);

    // Combined ranking score
    if (denseScore > 0) {
      score = denseScore * 0.6 + conceptScore * 0.3 + lexicalScore * 0.1;
      matchType = 'dense_embedding';
    } else {
      score = conceptScore * 0.7 + lexicalScore * 0.3;
      matchType = conceptScore > 0.25 ? 'semantic_conceptual' : 'lexical_grounded';
    }

    // Boost if title matches
    for (const w of queryWords) {
      if (chunk.paper_title.toLowerCase().includes(w) || chunk.official_title.toLowerCase().includes(w)) {
        score = Math.min(1.0, score + 0.15);
      }
    }

    if (score > 0.08) {
      results.push({
        chunk,
        score: Math.round(score * 100) / 100,
        match_type: matchType,
        relevance_reason: matchType === 'dense_embedding'
          ? 'Dense neural embedding alignment'
          : matchType === 'semantic_conceptual'
          ? 'Conceptual semantic resonance with question domain'
          : 'Grounded keyword and section alignment',
      });
    }
  }

  // Sort descending by relevance score
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, topK);
}

/**
 * Formats retrieved evidence chunks with pinpoint source citations for LLM prompt context
 */
export function formatEvidenceWithPinpointCitations(results: SemanticSearchResult[]): string {
  if (results.length === 0) return 'No directly matching excerpts found in the active corpus.';

  return results
    .map((res, i) => {
      const c = res.chunk;
      return `[EVIDENCE ${i + 1}] Source Citation: ${c.citation_label}\n` +
        `Paper: "${c.official_title}" by ${c.authors} (${c.year})\n` +
        `Section: ${c.section_title} | Page/Paragraph: ${c.page}\n` +
        `Relevance Match: ${res.match_type} (Score: ${res.score})\n` +
        `Content:\n"""${c.text}"""\n`;
    })
    .join('\n');
}
