import React, { useState } from 'react';
import {
  Terminal,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Play,
  Copy,
  Check,
  Code2,
  Server,
} from 'lucide-react';
import { HealthState } from '../types';
import { safeCopyText } from '../utils/clipboard';

interface ApiDocsViewProps {
  health: HealthState | null;
  onRefreshHealth: () => void;
}

interface EndpointDef {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  summary: string;
  description: string;
  defaultPayload?: any;
}

const API_ENDPOINTS: EndpointDef[] = [
  {
    method: 'GET',
    path: '/health',
    summary: 'System Health & Status',
    description: 'Returns server health, active AI model, and total papers loaded.',
  },
  {
    method: 'GET',
    path: '/api/documents',
    summary: 'List All Papers',
    description: 'Returns all saved papers with titles, word counts, and extracted sections.',
  },
  {
    method: 'POST',
    path: '/api/documents/upload',
    summary: 'Upload Paper',
    description: 'Uploads and extracts text from a PDF, Word doc, text file, or markdown file.',
    defaultPayload: {
      title: 'Sample Paper Title',
      extracted_text: 'Sample paper contents and findings...',
    },
  },
  {
    method: 'POST',
    path: '/api/commands',
    summary: 'Run Quick Action on Paper',
    description: 'Runs actions like summary, key insights, or findings on selected papers.',
    defaultPayload: {
      command: 'summary',
      document_ids: [],
      custom_focus: 'Main results and tests',
    },
  },
  {
    method: 'POST',
    path: '/api/query',
    summary: 'Ask a Question Across Papers',
    description: 'Answers research questions using your papers, with optional web search.',
    defaultPayload: {
      query: 'How does self-attention help language models understand context better than older recurrent models?',
      document_ids: [],
      use_openalex: true,
    },
  },
  {
    method: 'POST',
    path: '/api/reports',
    summary: 'Generate Research Report',
    description: 'Creates a full report with key takeaways, comparisons, and next steps.',
    defaultPayload: {
      topic: 'Comparing Modern Generative AI: Large Language Models vs Image Diffusion Models',
      focus_area: 'Training efficiency, GPU memory requirements, and real-world performance',
    },
  },
  {
    method: 'POST',
    path: '/api/hypotheses',
    summary: 'Create Testable Predictions',
    description: 'Turns research questions into clear predictions and how to test them.',
    defaultPayload: {
      research_question: 'Does Direct Preference Optimization (DPO) improve human feedback alignment without training instabilities?',
    },
  },
  {
    method: 'POST',
    path: '/api/drafts',
    summary: 'Write Paper Section',
    description: 'Drafts sections like the introduction, methods, results, or limitations.',
    defaultPayload: {
      section_type: 'methodology',
      topic_focus: 'Comparing training speed and memory efficiency between DPO and traditional RLHF',
      tone: 'rigorous_academic',
    },
  },
  {
    method: 'POST',
    path: '/api/citations/export',
    summary: 'Export Citations',
    description: 'Formats references in APA, MLA, or BibTeX style.',
    defaultPayload: {
      format: 'BibTeX',
      document_ids: [],
    },
  },
];

export const ApiDocsView: React.FC<ApiDocsViewProps> = ({
  health,
  onRefreshHealth,
}) => {
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointDef>(API_ENDPOINTS[0]);
  const [payloadInput, setPayloadInput] = useState<string>(
    API_ENDPOINTS[0].defaultPayload ? JSON.stringify(API_ENDPOINTS[0].defaultPayload, null, 2) : ''
  );
  const [testResponse, setTestResponse] = useState<any>(null);
  const [testStatus, setTestStatus] = useState<number | null>(null);
  const [isRunningTest, setIsRunningTest] = useState(false);
  const [copied, setCopied] = useState(false);

  const selectEndpoint = (ep: EndpointDef) => {
    setSelectedEndpoint(ep);
    setPayloadInput(ep.defaultPayload ? JSON.stringify(ep.defaultPayload, null, 2) : '');
    setTestResponse(null);
    setTestStatus(null);
  };

  const handleExecute = async () => {
    setIsRunningTest(true);
    setTestResponse(null);
    setTestStatus(null);

    try {
      const options: RequestInit = {
        method: selectedEndpoint.method,
        headers: { 'Content-Type': 'application/json' },
      };

      if (selectedEndpoint.method === 'POST' && payloadInput.trim()) {
        options.body = payloadInput;
      }

      const res = await fetch(selectedEndpoint.path, options);
      setTestStatus(res.status);
      const data = await res.json();
      setTestResponse(data);
    } catch (err: any) {
      setTestStatus(500);
      setTestResponse({ error: err.message || 'Request failed' });
    } finally {
      setIsRunningTest(false);
    }
  };

  const copyCurl = async () => {
    let cmd = `curl -X ${selectedEndpoint.method} http://localhost:3000${selectedEndpoint.path}`;
    if (selectedEndpoint.method === 'POST' && payloadInput) {
      cmd += ` \\\n  -H "Content-Type: application/json" \\\n  -d '${payloadInput.replace(/\n\s*/g, ' ')}'`;
    }
    const ok = await safeCopyText(cmd);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* System Status Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                <Activity className="w-5 h-5" />
              </span>
              <span>System Status & API</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Check system status, active AI model, and test API endpoints directly.
            </p>
          </div>

          <button
            onClick={onRefreshHealth}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all self-start sm:self-auto cursor-pointer shadow-2xs"
          >
            <Server className="w-3.5 h-3.5" />
            <span>Check Status</span>
          </button>
        </div>

        {/* Health Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs shadow-2xs">
            <span className="text-slate-400 block text-[11px] font-bold uppercase tracking-wider mb-1">System Status</span>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <strong className="text-slate-900 capitalize font-mono text-xs">{health?.status || 'Online'}</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs shadow-2xs">
            <span className="text-slate-400 block text-[11px] font-bold uppercase tracking-wider mb-1">AI Engine</span>
            <div className="flex items-center space-x-1.5">
              <Code2 className="w-4 h-4 text-indigo-600" />
              <strong className="text-slate-900 truncate font-mono text-xs">AI Synthesis Engine</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs shadow-2xs">
            <span className="text-slate-400 block text-[11px] font-bold uppercase tracking-wider mb-1">Corpus Size</span>
            <strong className="text-slate-900 font-mono text-xs">{health?.documents_count ?? 3} Active Papers</strong>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80 text-xs shadow-2xs">
            <span className="text-slate-400 block text-[11px] font-bold uppercase tracking-wider mb-1">API Protocol</span>
            <span className="text-emerald-700 font-bold font-mono text-xs">REST / JSON</span>
          </div>
        </div>
      </div>

      {/* Interactive API Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Endpoint List Sidebar */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3.5 space-y-1.5 max-h-[600px] overflow-y-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1 block">
            Endpoints ({API_ENDPOINTS.length})
          </span>
          {API_ENDPOINTS.map((ep) => {
            const isSelected = selectedEndpoint.path === ep.path && selectedEndpoint.method === ep.method;
            return (
              <button
                key={`${ep.method}-${ep.path}`}
                onClick={() => selectEndpoint(ep)}
                className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-start space-x-2.5 cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-r from-slate-900 to-indigo-950 text-white font-semibold shadow-xs'
                    : 'text-slate-700 hover:bg-slate-50 border border-transparent hover:border-slate-200/60'
                }`}
              >
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold font-mono shrink-0 ${
                    ep.method === 'GET'
                      ? 'bg-blue-100 text-blue-800'
                      : ep.method === 'POST'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {ep.method}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="truncate font-mono">{ep.path}</div>
                  <div className={`text-[10px] truncate ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                    {ep.summary}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Test Panel */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
            <div>
              <div className="flex items-center space-x-2">
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-bold font-mono ${
                    selectedEndpoint.method === 'GET'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {selectedEndpoint.method}
                </span>
                <span className="font-mono text-sm font-bold text-slate-900">
                  {selectedEndpoint.path}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {selectedEndpoint.description}
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={copyCurl}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center space-x-1 transition-colors shadow-2xs cursor-pointer"
                title="Copy cURL command"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>cURL</span>
              </button>
              <button
                onClick={handleExecute}
                disabled={isRunningTest}
                className="px-4 py-1.5 bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-slate-800 hover:to-indigo-900 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-2xs transition-all cursor-pointer"
              >
                {isRunningTest ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                )}
                <span>Send Request</span>
              </button>
            </div>
          </div>

          {/* Request Body (if POST) */}
          {selectedEndpoint.method === 'POST' && (
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                JSON Request Body:
              </label>
              <textarea
                rows={5}
                value={payloadInput}
                onChange={(e) => setPayloadInput(e.target.value)}
                className="w-full p-3 font-mono text-xs bg-slate-900 text-emerald-400 rounded-xl border border-slate-800 focus:outline-hidden shadow-inner"
              />
            </div>
          )}

          {/* Live Response Box */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-slate-700">
                Server Response:
              </span>
              {testStatus !== null && (
                <span
                  className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full ${
                    testStatus >= 200 && testStatus < 300
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  HTTP {testStatus}
                </span>
              )}
            </div>

            <pre className="p-4 bg-slate-900 text-slate-100 rounded-xl font-mono text-xs overflow-x-auto max-h-[350px] leading-relaxed shadow-inner border border-slate-800/80">
              {isRunningTest
                ? 'Sending HTTP request to server...'
                : testResponse
                ? JSON.stringify(testResponse, null, 2)
                : '// Click "Send Request" to execute endpoint live on the backend server.'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
