# ScholarFlow – AI-Powered Research & Literature Synthesis Assistant

ScholarFlow is an AI-powered academic research assistant designed to simplify the research lifecycle — from understanding individual research papers to comparing publications, synthesizing literature, and drafting academic content.

Built with React, TypeScript, Node.js, and Google's Gemini API, ScholarFlow combines semantic search, evidence-grounded AI analysis, and scholarly literature retrieval to help students, researchers, and academic teams work with research documents more efficiently.

**Core Workflow:**

`Upload → Understand → Question → Compare → Synthesize → Write`

---

## Key Features

### 1. Research Corpus Management
- Upload research papers and academic documents.
- Supports PDF, DOCX, Markdown, and TXT formats.
- Automatically extracts document content and metadata.
- Organizes research papers into a searchable document corpus.
- View document information, sections, and reading statistics.
- Manage uploaded documents through the research library.

### 2. AI-Powered Research Q&A
Ask natural-language questions across uploaded research papers and receive evidence-grounded answers.

Features:
- Semantic search across research documents.
- Context-aware question answering.
- Relevant evidence passage retrieval.
- Section-level source references.
- Page-specific citations where available.
- Interactive follow-up research questions.

### 3. Intelligent Research Paper Analysis
Analyze individual academic papers across six dimensions:

- **Summary:** Research problem and scientific contribution.
- **Objective:** Research goals, hypotheses, and problem definition.
- **Methodology:** Experimental setup, model architecture, and techniques.
- **Key Findings:** Important empirical and theoretical results.
- **Limitations:** Research constraints and identified weaknesses.
- **Quantitative Evidence:** Extracted benchmarks, metrics, and experimental scores.

### 4. Multi-Paper Comparison
Compare two or more research papers through structured comparative analysis.

Features:
- Research objective comparison.
- Methodology and architecture comparison.
- Dataset and research scope analysis.
- Results and performance comparison.
- Limitations and research constraints.
- Methodological differences.
- Computational and performance trade-offs.
- Complementary research strengths.

### 5. Multi-Paper Literature Synthesis
Generate thematic literature reviews using multiple selected research papers.

Generates:
- Executive synthesis.
- Cross-paper consensus.
- Methodological divergences.
- Research trade-offs.
- Unresolved research gaps.
- Future research opportunities.
- Evidence-backed source citations.

### 6. AI Academic Writing Assistant
Generate research manuscript sections using the selected research corpus.

Supported sections:
- Abstract.
- Introduction.
- Related Work.
- Methodology.
- Results & Discussion.
- Limitations & Future Work.

Writing customization:
- Formal Academic.
- Concise / Empirical.
- Critical Literature Review.
- Exploratory Discussion.
- Brief, Standard, and Comprehensive output lengths.

### 7. Scholarly Literature Discovery
Integrated OpenAlex API for discovering relevant academic publications.

Features:
- Search external scholarly literature.
- Retrieve relevant research publications.
- Access available publication metadata.
- Retrieve publication abstracts where available.
- Support research discovery beyond uploaded documents.

### 8. Citation Management & Export
- Export references in BibTeX format.
- Generate APA and MLA citation formats.
- Copy formatted citations.
- Associate research evidence with source documents.
- Support citation-backed academic writing.

### 9. Mathematical Expression Rendering
- KaTeX-powered mathematical typography.
- Inline mathematical expressions.
- Display equations and matrices.
- Render mathematical notation in research content and academic drafts.

---

## Application Interface

The application provides dedicated interfaces for document management, paper analysis, research Q&A, comparison, synthesis, and academic drafting.

---

## System Architecture

```text
                 ScholarFlow Research AI
                           |
             +-------------+-------------+
             |                           |
             v                           v
       React Frontend              Express Backend
       React 19                    Node.js + TypeScript
       TypeScript                         |
       Tailwind CSS                       |
             |                            |
             +-------------+--------------+
                           |
                           v
                  Research Document Store
                           |
             +-------------+-------------+
             |             |             |
             v             v             v
        Document       Semantic       Literature
        Parsing         Search         Discovery
             |             |             |
             |             v             v
             |       Gemini Embeddings  OpenAlex API
             |             |
             +-------------+
                           |
                           v
                    Gemini AI Engine
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
      Paper Analysis   Comparison       Synthesis
          |                |                |
          +----------------+----------------+
                           |
                           v
                  Academic Writing
                           |
                           v
                  Citation Export
```

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Backend | Node.js, Express.js |
| Development Runtime | TSX |
| AI Integration | Google Gemini API |
| AI SDK | Google GenAI SDK |
| Embeddings | Gemini `text-embedding-004` |
| Semantic Search | Dense Embedding Similarity, Conceptual Matching, Lexical Retrieval |
| Literature Discovery | OpenAlex API |
| Document Processing | PDF-Parse, Mammoth, Multer |
| Mathematical Rendering | KaTeX |
| Markdown | React Markdown, Remark GFM |
| Icons | Lucide React |
| Build Tools | Vite, esbuild |
| Language | TypeScript |

---

## AI & Research Workflow

```text
             Upload Research Documents
                       |
                       v
              Document Text Extraction
                       |
                       v
                Document Processing
                       |
                       v
              Semantic Index Preparation
                       |
                       v
                 Research Query
                       |
                       v
                Evidence Retrieval
                       |
             +---------+---------+
             |                   |
             v                   v
       Gemini Embeddings    Conceptual / Lexical
             |               Retrieval
             +---------+---------+
                       |
                       v
               Evidence-Grounded AI
                       |
          +------------+-------------+
          |            |             |
          v            v             v
      Analysis     Comparison    Synthesis
          |            |             |
          +------------+-------------+
                       |
                       v
                Academic Writing
                       |
                       v
              Citation & Reference
                    Export
```

---

## Project Structure

```text
ScholarFlow-Research-AI/
│
├── server/
│   ├── documentStore.ts
│   ├── gemini.ts
│   ├── literature.ts
│   ├── researchEngine.ts
│   └── semanticSearch.ts
│
├── src/
│   ├── components/
│   │   ├── CorpusDashboardHeader.tsx
│   │   ├── DocumentModal.tsx
│   │   ├── DocumentSidebar.tsx
│   │   ├── DraftView.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── Header.tsx
│   │   ├── MathMarkdown.tsx
│   │   ├── MultiPaperSynthesisView.tsx
│   │   ├── PaperAnalysisView.tsx
│   │   ├── PaperComparisonView.tsx
│   │   └── QueryView.tsx
│   │
│   ├── utils/
│   │   └── clipboard.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   └── types.ts
│
├── server.ts
├── index.html
├── package.json
├── bun.lock
├── tsconfig.json
├── vite.config.ts
├── metadata.json
├── .env.example
└── README.md
```

---

## Installation & Setup

### Prerequisites
- Node.js 18 or later.
- npm or yarn.
- Google Gemini API key.

### 1. Clone the Repository

```bash
git clone https://github.com/Anis-h-coder/ScholarFlow-Research-AI.git
```

### 2. Navigate to the Project

```bash
cd ScholarFlow-Research-AI
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root and add:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

Get your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

`GEMINI_API_KEY` enables live Gemini AI generation and embedding-based semantic retrieval. Without a valid key, the application can use its guided heuristic analysis and retrieval fallbacks where implemented.

### 5. Start the Development Server

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

---

## Production Build

Build the frontend and backend:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

TypeScript validation:

```bash
npm run lint
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health and Gemini connectivity status |
| GET | `/api/documents` | List research documents |
| POST | `/api/documents/upload` | Upload and parse research papers |
| DELETE | `/api/documents/:id` | Remove a research document |
| POST | `/api/documents/reset` | Reset the document corpus |
| POST | `/api/commands` | Process research commands |
| POST | `/api/query` | Evidence-grounded research Q&A |
| POST | `/api/papers/analyze` | Analyze an individual research paper |
| POST | `/api/papers/compare` | Compare multiple research papers |
| POST | `/api/papers/synthesize` | Generate literature synthesis |
| POST | `/api/reports` | Generate research reports |
| POST | `/api/hypotheses` | Generate research hypotheses |
| POST | `/api/drafts` | Generate academic manuscript sections |
| POST | `/api/citations/export` | Export formatted references |
| GET | `/api/literature/search` | Search scholarly literature using OpenAlex |
| GET | `/api/docs/spec` | Retrieve API specification |

---

## AI Configuration & Reliability

- Gemini API integration is handled through the server-side GenAI SDK.
- Multiple Gemini model options are configured for fallback handling.
- Gemini embeddings support dense semantic retrieval.
- Conceptual and lexical retrieval provide alternative matching strategies.
- Guided heuristic analysis is available when live Gemini access is unavailable.

Keep API keys in environment variables and never expose them in frontend code or commit `.env` files to GitHub.

## Future Enhancements

- Advanced citation verification.
- Automated research gap detection.
- Research paper recommendation engine.
- Academic conference and journal filtering.
- Multi-agent research orchestration.
- Export complete literature reviews as PDF and DOCX.
- Collaborative research workspaces.
- Advanced research knowledge graphs.

## Author

**Anish Fathima**

B.Tech – Artificial Intelligence & Data Science

GitHub: [Anis-h-coder](https://github.com/Anis-h-coder)

## License

MIT License

---

**ScholarFlow – Transforming Research Papers into Structured Knowledge and Academic Insights.**
