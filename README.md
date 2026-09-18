# ScholarFlow

ScholarFlow is an evidence-grounded research assistant and literature synthesis engine designed for academic researchers, scientific teams, and students. Built around the core research lifecycle (**Upload → Understand → Question → Compare → Synthesize → Write**), it provides dense semantic indexing, side-by-side comparative matrices, thematic literature synthesis, and citation-backed academic drafting.

---

## Core Research Modules

ScholarFlow organizes research workflows into 5 dedicated, high-impact modules:

1. **Research Q&A (`/api/query`)**
   - Natural language queries evaluated across uploaded research papers.
   - Powered by dense semantic embeddings (`text-embedding-004`) and conceptual term matching.
   - Includes pinpoint evidence passages with exact section names, page citations (e.g. `[Paper 1, Methodology, p. 3]`), relevance scores, and interactive follow-up research questions.

2. **Paper Analysis (`/api/papers/analyze`)**
   - Deep single-paper structured breakdown across 6 rigorous academic dimensions:
     - **Summary**: High-level problem statement and scientific contribution.
     - **Objective**: Stated research goals, problem definition, and hypotheses.
     - **Methodology**: Experimental setup, model architecture, and training details.
     - **Key Findings**: Primary empirical and theoretical takeaways.
     - **Limitations & Boundaries**: Explicit failure cases, resource constraints, and unaddressed domains.
     - **Quantitative Evidence**: Extracted benchmark numbers, metrics, and experimental scores.

3. **Paper Comparison (`/api/papers/compare`)**
   - Side-by-side evaluation matrix directly contrasting **Objective**, **Method**, **Dataset & Scope**, **Results**, and **Limitations** across 2 or more selected papers.
   - Cross-paper synthesis cards identifying **Methodological Differences**, **Compute & Performance Trade-offs**, and **Complementary Strengths**.

4. **Multi-Paper Synthesis (`/api/papers/synthesize`)**
   - Thematic literature synthesis on any user-specified research topic or architectural direction.
   - Extracts:
     - **Executive Synthesis**: Unified summary of current state-of-the-art literature.
     - **Cross-Paper Consensus**: Principles and conclusions universally supported across papers.
     - **Methodological Divergences & Trade-offs**: Where authors disagree on design, training, or modeling.
     - **Open Research Gaps**: Unresolved scientific questions and promising future work.
     - **Pinpoint Source Citations**: Direct quoted excerpts tied to author, section, and page number.

5. **Academic Writer (`/api/drafts`)**
   - Context-aware manuscript drafting studio for standard academic sections:
     - *Abstract*, *Introduction*, *Related Work*, *Methodology*, *Results & Discussion*, and *Limitations & Future Work*.
   - Allows configurable tone (Formal Academic, Concise/Empirical, Critical Literature Review, Exploratory Discussion) and length (Brief, Standard, Comprehensive).
   - Generates properly cited markdown with formatted KaTeX formulas.

---

## Additional Features

- **Corpus Management & Document Parsing**: Drag-and-drop or manual upload for PDF, Word (`.docx`), Markdown (`.md`), and plain text (`.txt`) papers. Automatically parses title, authors, year, abstract, sections, word counts, and estimated reading time.
- **One-Click BibTeX Export**: Instant citation copy button in the research sidebar to export clean BibTeX references for all selected publications.
- **KaTeX Mathematical Typography**: Native rendering of LaTeX math expressions ($E = mc^2$, loss functions, and matrices) in both inline and display blocks.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons
- **Mathematical Typography & Markdown**: `react-markdown`, `remark-math`, `remark-gfm`, `rehype-katex`, `katex`
- **Backend**: Node.js, Express, TSX, Multer, PDF-Parse, Mammoth
- **AI & Embedding Engine**: `@google/genai` (Gemini API with fallback to built-in guided heuristic analysis when running offline)

---

## Getting Started

### Prerequisites

- Node.js 18+ or later
- npm or yarn

### Installation

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the root directory (refer to `.env.example`):

```env
# Optional: Set your Gemini API key for live AI synthesis & neural embeddings
# If omitted, ScholarFlow operates with guided analytical heuristic scaffolding.
GEMINI_API_KEY=your_gemini_api_key_here
```

### Development

Run the full-stack dev server (Express backend + Vite client on port `3000`):

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | System health check and model connectivity status |
| `GET` | `/api/documents` | List all indexed papers in the research corpus |
| `POST` | `/api/documents/upload` | Upload and extract content from PDF, DOCX, TXT, or MD documents |
| `DELETE` | `/api/documents/:id` | Remove a document from the active corpus |
| `POST` | `/api/documents/reset` | Reset corpus to default verified research papers |
| `POST` | `/api/query` | Ask natural-language questions with semantic retrieval & citations |
| `POST` | `/api/papers/analyze` | Single-paper 6-dimension structured analysis |
| `POST` | `/api/papers/compare` | Side-by-side comparative matrix across 2+ publications |
| `POST` | `/api/papers/synthesize` | Thematic literature synthesis (consensus, divergences, research gaps) |
| `POST` | `/api/drafts` | Draft academic paper sections grounded in active corpus |
| `POST` | `/api/citations/export` | Export formatted references (BibTeX, APA, MLA) |
| `GET` | `/api/literature/search` | External open-access paper lookup via OpenAlex |

---

## License

MIT

