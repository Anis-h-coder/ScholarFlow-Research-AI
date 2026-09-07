# ScholarFlow Research AI

ScholarFlow is an evidence-grounded research workspace and synthesis engine designed for academic researchers, scientific teams, and students. It combines local paper corpus indexing, multi-document comparative synthesis, automated literature retrieval, and scientific writing assistance.

---

## Key Features

- **Document Analysis & Corpus Ingestion**: Upload research papers in PDF, Word (`.docx`), Markdown (`.md`), or plain text (`.txt`). Includes automatic extraction of abstracts, sections, authors, publication years, word counts, and estimated reading times.
- **Natural Language Research Querying**: Ask nuanced technical questions across your uploaded papers. Answers provide grounded citations and can optionally pull relevant open-access works from OpenAlex.
- **Quick Paper Actions**: Run targeted one-click analyses on any paper or selected corpus:
  - Structured executive summary
  - Objectives, problem statements, and real-world impact
  - Key insights, methodology details, and trade-offs
  - Evidence and quantitative benchmark extraction
- **Comprehensive Research Reports**: Generate multi-document synthesis briefs comparing paradigms, algorithmic trade-offs, and empirical findings across your literature.
- **Scientific Hypothesis Formulation**: Formulate falsifiable hypotheses with explicit null hypotheses ($H_0$), independent/dependent variables, theoretical justification, falsification criteria, and testing protocols.
- **Academic Paper Writer**: Draft structured manuscript sections (Abstract, Introduction, Related Work, Methodology, Results & Discussion, and Limitations) grounded in your active corpus.
- **Bibliographic Citations**: Export source references in APA 7th edition, MLA 9th edition, or BibTeX format.
- **Interactive System & API Console**: Built-in interactive API tester with cURL snippet generators, OpenAPI specifications, and live health monitoring.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons
- **Mathematical Typography & Markdown**: `react-markdown`, `remark-math`, `remark-gfm`, `rehype-katex`, `katex`
- **Backend**: Node.js, Express, TSX, Multer
- **AI Engine**: `@google/genai` (Google Gen AI SDK with automatic guided research fallback)

---

## Getting Started

### Prerequisites

- Node.js 18+ or later
- npm or yarn

### Installation

1. Clone or extract the repository.
2. Install dependencies:

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the root directory (or copy from `.env.example`):

```env
# Optional: Set your Gemini API key for live AI synthesis
# If omitted, ScholarFlow operates in Guided Research Scaffolding mode.
GEMINI_API_KEY=your_gemini_api_key_here
```

### Development

Run the full-stack development server (Express backend + Vite client on port `3000`):

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Deployment

To compile both client and backend bundles for production:

```bash
npm run build
npm start
```

---

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | System health check and model connection status |
| `GET` | `/api/documents` | List all indexed papers in the research corpus |
| `POST` | `/api/documents/upload` | Upload and parse PDF, DOCX, TXT, or MD documents |
| `DELETE` | `/api/documents/:id` | Remove a document from the corpus registry |
| `POST` | `/api/documents/reset` | Reset corpus to default verified AI research sample papers |
| `POST` | `/api/commands` | Execute quick action (`summary`, `objectives_impact`, `key_insights`, `evidence_extraction`) |
| `POST` | `/api/query` | Ask natural-language questions across active papers |
| `POST` | `/api/reports` | Generate a comprehensive multi-paper synthesis report |
| `POST` | `/api/hypotheses` | Formulate falsifiable scientific hypotheses |
| `POST` | `/api/drafts` | Draft academic paper sections |
| `POST` | `/api/citations/export` | Export formatted references (APA, MLA, BibTeX) |
| `GET` | `/api/literature/search` | Search external open-access literature (OpenAlex) |
| `GET` | `/api/docs/spec` | OpenAPI 3.0 specification for the workspace API |

---

## License

MIT
