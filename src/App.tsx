import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { CorpusDashboardHeader } from './components/CorpusDashboardHeader';
import { DocumentSidebar } from './components/DocumentSidebar';
import { DocumentModal } from './components/DocumentModal';
import { QueryView } from './components/QueryView';
import { CommandsView } from './components/CommandsView';
import { ReportView } from './components/ReportView';
import { HypothesisView } from './components/HypothesisView';
import { DraftView } from './components/DraftView';
import { CitationsView } from './components/CitationsView';
import { ApiDocsView } from './components/ApiDocsView';
import { ActiveTab, HealthState, ResearchDocument } from './types';
import { Menu, X, Layers, AlertCircle, ArrowLeft } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('query');
  const [documents, setDocuments] = useState<ResearchDocument[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [health, setHealth] = useState<HealthState | null>(null);
  const [inspectingDoc, setInspectingDoc] = useState<ResearchDocument | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);

  // Poll health and document list on startup
  const fetchHealth = async () => {
    try {
      const res = await fetch('/health');
      if (res.ok) {
        const data = await res.json();
        setHealth(data);
      }
    } catch (err) {
      console.error('Failed to fetch health status:', err);
    }
  };

  const fetchDocuments = async () => {
    setIsLoadingDocs(true);
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data = await res.json();
        const docs: ResearchDocument[] = data.documents || [];
        setDocuments(docs);
        // Default: select all initial documents
        setSelectedDocIds(docs.map((d) => d.id));
      }
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    fetchDocuments();
  }, []);

  const handleToggleSelect = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((dId) => dId !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedDocIds(documents.map((d) => d.id));
  };

  const handleDeselectAll = () => {
    setSelectedDocIds([]);
  };

  const handleDeleteDoc = async (id: string) => {
    try {
      const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d.id !== id));
        setSelectedDocIds((prev) => prev.filter((dId) => dId !== id));
        fetchHealth();
      }
    } catch (err) {
      console.error('Error deleting document:', err);
    }
  };

  const handleUploadSuccess = (newDoc: ResearchDocument) => {
    setDocuments((prev) => [newDoc, ...prev]);
    setSelectedDocIds((prev) => [newDoc.id, ...prev]);
    fetchHealth();
  };

  const handleResetSamples = async () => {
    try {
      const res = await fetch('/api/documents/reset', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents);
        setSelectedDocIds(data.documents.map((d: ResearchDocument) => d.id));
        fetchHealth();
      }
    } catch (err) {
      console.error('Error resetting samples:', err);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-100 text-slate-900 selection:bg-slate-900 selection:text-white overflow-hidden">
      {/* Top Main Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        health={health}
        selectedDocCount={selectedDocIds.length}
        totalDocCount={documents.length}
      />

      {/* Mobile Drawer Trigger Bar */}
      <div className="lg:hidden shrink-0 bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-between">
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="flex items-center space-x-2 text-xs font-semibold text-slate-700 p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 cursor-pointer"
        >
          {isSidebarOpen ? <ArrowLeft className="w-4 h-4 text-slate-600" /> : <Menu className="w-4 h-4" />}
          <span>{isSidebarOpen ? 'Back to Workspace' : 'Browse Papers'}</span>
        </button>
      </div>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden max-w-7xl w-full mx-auto h-full min-h-0">
        {/* Document Sidebar (collapsible on mobile, permanent on desktop) */}
        <div
          className={`${
            isSidebarOpen
              ? 'block fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:relative lg:inset-auto lg:bg-transparent'
              : 'hidden lg:block'
          } shrink-0 h-full min-h-0`}
        >
          {isSidebarOpen && (
            <div
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-30 cursor-pointer"
            />
          )}
          <div className="relative z-40 h-full min-h-0 flex flex-col">
            <DocumentSidebar
              documents={documents}
              selectedDocIds={selectedDocIds}
              onToggleSelect={handleToggleSelect}
              onSelectAll={handleSelectAll}
              onDeselectAll={handleDeselectAll}
              onViewDoc={(doc) => setInspectingDoc(doc)}
              onDeleteDoc={handleDeleteDoc}
              onUploadSuccess={handleUploadSuccess}
              onResetSamples={handleResetSamples}
              onCloseMobile={() => setIsSidebarOpen(false)}
            />
          </div>
        </div>

        {/* Primary Functional Content View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto h-full min-h-0">
          {activeTab !== 'api_docs' && (
            <CorpusDashboardHeader
              documents={documents}
              selectedDocIds={selectedDocIds}
            />
          )}

          {selectedDocIds.length === 0 && activeTab !== 'api_docs' && (
            <div className="mb-4 p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-xl text-xs text-amber-900 flex items-center justify-between shadow-2xs">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  No documents currently checked in the corpus sidebar. Analysis will automatically apply across all registered papers.
                </span>
              </div>
              <button
                onClick={handleSelectAll}
                className="underline font-semibold hover:text-amber-950 shrink-0 ml-2 cursor-pointer"
              >
                Select all {documents.length}
              </button>
            </div>
          )}

          {activeTab === 'query' && (
            <QueryView
              documents={documents}
              selectedDocIds={selectedDocIds}
            />
          )}

          {activeTab === 'commands' && (
            <CommandsView
              documents={documents}
              selectedDocIds={selectedDocIds}
            />
          )}

          {activeTab === 'reports' && (
            <ReportView
              documents={documents}
              selectedDocIds={selectedDocIds}
            />
          )}

          {activeTab === 'hypotheses' && (
            <HypothesisView
              documents={documents}
              selectedDocIds={selectedDocIds}
            />
          )}

          {activeTab === 'drafts' && (
            <DraftView
              documents={documents}
              selectedDocIds={selectedDocIds}
            />
          )}

          {activeTab === 'citations' && (
            <CitationsView
              documents={documents}
              selectedDocIds={selectedDocIds}
            />
          )}

          {activeTab === 'api_docs' && (
            <ApiDocsView
              health={health}
              onRefreshHealth={fetchHealth}
            />
          )}
        </main>
      </div>

      {/* Document Inspector Modal */}
      <DocumentModal
        document={inspectingDoc}
        onClose={() => setInspectingDoc(null)}
      />
    </div>
  );
}
