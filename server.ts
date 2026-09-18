import express from 'express';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { isGeminiConnected } from './server/gemini.js';
import { documentStore, extractTextFromBuffer, ResearchDocument } from './server/documentStore.js';
import { searchOpenAlexLiterature } from './server/literature.js';
import {
  executePaperCommand,
  executeResearchQuery,
  generateResearchReport,
  generateHypotheses,
  draftPaperSection,
  exportCitations,
  executePaperAnalysis,
  executePaperComparison,
  executeMultiPaperSynthesis,
} from './server/researchEngine.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON & URL-encoded parsing for large text payloads
  app.use(express.json({ limit: '25mb' }));
  app.use(express.urlencoded({ extended: true, limit: '25mb' }));

  // CORS / Allowed Origins headers if needed
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // ==========================================
  // API ROUTES
  // ==========================================

  // 1. GET /health
  app.get('/health', (req, res) => {
    const hasKey = isGeminiConnected();
    const docCount = documentStore.getAll().length;
    res.json({
      status: 'healthy',
      app: 'ScholarFlow Research AI',
      version: '1.2.0',
      llm_connected: hasKey,
      model: hasKey ? 'AI Synthesis Engine' : 'guided-scaffolding',
      mode: hasKey ? 'AI Generation' : 'Guided Research Scaffolding',
      documents_count: docCount,
      timestamp: new Date().toISOString(),
    });
  });

  // 2. GET /api/documents
  app.get('/api/documents', (req, res) => {
    const docs = documentStore.getAll();
    res.json({
      success: true,
      total: docs.length,
      documents: docs,
    });
  });

  // 3. POST /api/documents/upload
  // Accepts either multipart/form-data (file upload) or JSON body { filename, text, title, ... }
  app.post('/api/documents/upload', upload.single('file'), (req, res) => {
    try {
      let filename = 'uploaded_document.txt';
      let buffer: Buffer;
      let mimetype = 'text/plain';

      if (req.file) {
        filename = req.file.originalname;
        buffer = req.file.buffer;
        mimetype = req.file.mimetype;
      } else if (req.body.content || req.body.extracted_text) {
        filename = req.body.filename || 'pasted_research.txt';
        const rawText = req.body.content || req.body.extracted_text || '';
        buffer = Buffer.from(rawText, 'utf-8');
        mimetype = req.body.mimetype || 'text/plain';
      } else {
        return res.status(400).json({
          error: 'No file or text content provided in upload request.',
        });
      }

      const ext = (filename.split('.').pop()?.toLowerCase() || 'txt') as 'pdf' | 'docx' | 'txt' | 'md';
      const validTypes = ['pdf', 'docx', 'txt', 'md'];
      const docType = validTypes.includes(ext) ? ext : 'txt';

      const extraction = extractTextFromBuffer(buffer, filename, mimetype);
      const title = req.body.title || extraction.title;
      const authors = req.body.authors || extraction.authors;
      const year = req.body.year ? parseInt(req.body.year, 10) : extraction.year;
      const words = extraction.extracted_text.trim().split(/\s+/).filter(Boolean).length;
      const readingTime = Math.max(1, Math.round(words / 220));

      const newDoc: ResearchDocument = {
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        filename,
        file_type: docType,
        size_bytes: buffer.length,
        word_count: words,
        reading_time_min: readingTime,
        uploaded_at: new Date().toISOString(),
        authors,
        year,
        doi: req.body.doi || undefined,
        abstract: extraction.extracted_text.slice(0, 350) + (extraction.extracted_text.length > 350 ? '...' : ''),
        extracted_text: extraction.extracted_text,
        sections: extraction.sections,
        tags: req.body.tags ? (Array.isArray(req.body.tags) ? req.body.tags : [req.body.tags]) : ['Uploaded Study', ext.toUpperCase()],
      };

      documentStore.add(newDoc);

      res.status(201).json({
        success: true,
        message: `Document "${title}" parsed and registered successfully.`,
        document: newDoc,
      });
    } catch (err: any) {
      console.error('Upload handling error:', err);
      res.status(500).json({
        error: 'Failed to extract text from uploaded document.',
        details: err.message,
      });
    }
  });

  // DELETE /api/documents/:id
  app.delete('/api/documents/:id', (req, res) => {
    const { id } = req.params;
    const deleted = documentStore.delete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Document not found.' });
    }
    res.json({ success: true, message: `Document ${id} removed.` });
  });

  // POST /api/documents/reset
  app.post('/api/documents/reset', (req, res) => {
    documentStore.resetToSamples();
    res.json({
      success: true,
      message: 'Document corpus reset to standard academic sample papers.',
      documents: documentStore.getAll(),
    });
  });

  // 4. POST /api/commands
  app.post('/api/commands', async (req, res) => {
    try {
      const { command, document_ids, custom_focus } = req.body;
      const validCommands = ['summary', 'objectives_impact', 'key_insights', 'evidence_extraction'];

      if (!command || !validCommands.includes(command)) {
        return res.status(400).json({
          error: `Invalid command. Must be one of: ${validCommands.join(', ')}`,
        });
      }

      const result = await executePaperCommand(
        command,
        document_ids || [],
        custom_focus
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Command execution error:', err);
      res.status(500).json({ error: err.message || 'Internal command failure.' });
    }
  });

  // 4b. POST /api/papers/analyze
  app.post('/api/papers/analyze', async (req, res) => {
    try {
      const { document_id, custom_focus } = req.body;
      if (!document_id) {
        return res.status(400).json({ error: 'document_id is required for paper analysis.' });
      }
      const result = await executePaperAnalysis(document_id, custom_focus);
      res.json({ success: true, data: result });
    } catch (err: any) {
      console.error('Paper analysis error:', err);
      res.status(500).json({ error: err.message || 'Failed to analyze paper.' });
    }
  });

  // 4c. POST /api/papers/compare
  app.post('/api/papers/compare', async (req, res) => {
    try {
      const { document_ids } = req.body;
      if (!document_ids || !Array.isArray(document_ids) || document_ids.length < 2) {
        return res.status(400).json({ error: 'At least two document_ids are required for side-by-side comparison.' });
      }
      const result = await executePaperComparison(document_ids);
      res.json({ success: true, data: result });
    } catch (err: any) {
      console.error('Paper comparison error:', err);
      res.status(500).json({ error: err.message || 'Failed to compare papers.' });
    }
  });

  // 4d. POST /api/papers/synthesize
  app.post('/api/papers/synthesize', async (req, res) => {
    try {
      const { document_ids, topic } = req.body;
      const result = await executeMultiPaperSynthesis(document_ids || [], topic);
      res.json({ success: true, data: result });
    } catch (err: any) {
      console.error('Paper synthesis error:', err);
      res.status(500).json({ error: err.message || 'Failed to synthesize papers.' });
    }
  });

  // 5. POST /api/query
  app.post('/api/query', async (req, res) => {
    try {
      const { query, document_ids, use_openalex } = req.body;
      if (!query || typeof query !== 'string' || query.trim().length === 0) {
        return res.status(400).json({ error: 'Query string is required.' });
      }

      const result = await executeResearchQuery(
        query.trim(),
        document_ids || [],
        use_openalex !== false
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Query execution error:', err);
      res.status(500).json({ error: err.message || 'Failed to process research query.' });
    }
  });

  // 6. POST /api/reports
  app.post('/api/reports', async (req, res) => {
    try {
      const { topic, document_ids, focus_area } = req.body;
      if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
        return res.status(400).json({ error: 'Topic string is required for research brief.' });
      }

      const result = await generateResearchReport(
        topic.trim(),
        document_ids || [],
        focus_area
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Report generation error:', err);
      res.status(500).json({ error: err.message || 'Failed to generate research brief.' });
    }
  });

  // 7. POST /api/hypotheses
  app.post('/api/hypotheses', async (req, res) => {
    try {
      const { research_question, document_ids, constraints, context, paradigm } = req.body;
      if (!research_question || typeof research_question !== 'string') {
        return res.status(400).json({ error: 'research_question string is required.' });
      }

      const result = await generateHypotheses(
        research_question.trim(),
        document_ids || [],
        constraints?.trim() || paradigm?.trim(),
        context?.trim()
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Hypotheses generation error:', err);
      res.status(500).json({ error: err.message || 'Failed to generate hypotheses.' });
    }
  });

  // 8. POST /api/drafts (ScholarFlow Research Studio)
  app.post('/api/drafts', async (req, res) => {
    try {
      const { section_type, config, topic_focus, document_ids, tone } = req.body;
      const validSections = [
        'abstract',
        'introduction',
        'related_work',
        'methodology',
        'results_discussion',
        'limitations',
      ];

      if (!section_type || !validSections.includes(section_type)) {
        return res.status(400).json({
          error: `Invalid section_type. Must be one of: ${validSections.join(', ')}`,
        });
      }

      const mergedConfig = config || {
        paper_title: topic_focus || 'Research Study',
        research_details: topic_focus || '',
        research_problem: topic_focus || '',
        research_objective: topic_focus || '',
        research_topic: topic_focus || '',
        methodology_details: topic_focus || '',
        results_findings: topic_focus || '',
        known_limitations: topic_focus || '',
        writing_style: tone || 'academic',
      };

      const result = await draftPaperSection(
        section_type,
        mergedConfig,
        document_ids || []
      );

      res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Draft generation error:', err);
      res.status(500).json({ error: err.message || 'Failed to draft paper section.' });
    }
  });

  // 9. POST /api/citations/export
  app.post('/api/citations/export', (req, res) => {
    try {
      const { document_ids, format, openalex_works } = req.body;
      const rawFormat = (format || 'APA').toString().trim().toLowerCase();
      let fmt: 'APA' | 'MLA' | 'BibTeX' = 'APA';
      if (rawFormat === 'bibtex' || rawFormat === 'bib') {
        fmt = 'BibTeX';
      } else if (rawFormat === 'mla') {
        fmt = 'MLA';
      } else if (rawFormat === 'apa') {
        fmt = 'APA';
      } else {
        return res.status(400).json({ error: 'Format must be APA, MLA, or BibTeX.' });
      }

      const result = exportCitations(document_ids, fmt, openalex_works);
      res.json({
        success: true,
        data: result,
      });
    } catch (err: any) {
      console.error('Citations export error:', err);
      res.status(500).json({ error: err.message || 'Failed to export citations.' });
    }
  });

  // 10. GET /api/literature/search (Direct OpenAlex Search)
  app.get('/api/literature/search', async (req, res) => {
    try {
      const query = (req.query.q as string) || 'machine learning';
      const limit = parseInt(req.query.limit as string, 10) || 5;
      const results = await searchOpenAlexLiterature(query, limit);
      res.json({
        success: true,
        query,
        count: results.length,
        results,
      });
    } catch (err: any) {
      res.status(500).json({ error: 'OpenAlex search query failed.' });
    }
  });

  // 11. GET /api/docs/spec (Interactive OpenAPI / Specification for in-app /docs viewer)
  app.get('/api/docs/spec', (req, res) => {
    res.json({
      openapi: '3.0.0',
      info: {
        title: 'ScholarFlow Research AI API',
        version: '1.2.0',
        description: 'Clean, self-hostable research workspace API for academic and scientific teams.',
      },
      endpoints: [
        { method: 'GET', path: '/health', description: 'Health check and LLM connection status' },
        { method: 'GET', path: '/api/documents', description: 'List uploaded research documents' },
        { method: 'POST', path: '/api/documents/upload', description: 'Upload and parse PDF, DOCX, TXT, or MD' },
        { method: 'DELETE', path: '/api/documents/:id', description: 'Remove a document from the registry' },
        { method: 'POST', path: '/api/commands', description: 'Run focused command: summary, objectives_impact, key_insights, evidence_extraction' },
        { method: 'POST', path: '/api/query', description: 'Run natural-language query with optional OpenAlex literature retrieval' },
        { method: 'POST', path: '/api/reports', description: 'Generate comprehensive research brief' },
        { method: 'POST', path: '/api/hypotheses', description: 'Generate falsifiable scientific hypotheses' },
        { method: 'POST', path: '/api/drafts', description: 'Draft paper sections (abstract, intro, related work, etc.)' },
        { method: 'POST', path: '/api/citations/export', description: 'Export sources in APA, MLA, or BibTeX' },
      ],
    });
  });

  // ==========================================
  // Vite Middleware / Static Serving
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScholarFlow Research AI server running on port ${PORT}`);
  });
}

startServer();
