import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  Trash2,
  Eye,
  CheckSquare,
  Square,
  Search,
  RefreshCw,
  Plus,
  Layers,
  FileCheck,
  ArrowLeft,
  Quote,
  Check,
} from 'lucide-react';
import { ResearchDocument } from '../types';
import { safeCopyText } from '../utils/clipboard';

interface DocumentSidebarProps {
  documents: ResearchDocument[];
  selectedDocIds: string[];
  onToggleSelect: (id: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onViewDoc: (doc: ResearchDocument) => void;
  onDeleteDoc: (id: string) => void;
  onUploadSuccess: (doc: ResearchDocument) => void;
  onResetSamples: () => void;
  onCloseMobile?: () => void;
}

export const DocumentSidebar: React.FC<DocumentSidebarProps> = ({
  documents,
  selectedDocIds,
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onViewDoc,
  onDeleteDoc,
  onUploadSuccess,
  onResetSamples,
  onCloseMobile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDocs = documents.filter(
    (d) =>
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.authors.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to upload document.');
      }

      onUploadSuccess(data.document);
    } catch (err: any) {
      console.error('File upload failed:', err);
      setUploadError(err.message || 'Upload error');
    } finally {
      setIsUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const allSelected = documents.length > 0 && selectedDocIds.length === documents.length;

  const [citationCopied, setCitationCopied] = useState(false);
  const handleQuickCitationExport = async () => {
    const targetIds = selectedDocIds.length > 0 ? selectedDocIds : documents.map((d) => d.id);
    if (targetIds.length === 0) return;
    try {
      const res = await fetch('/api/citations/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_ids: targetIds,
          format: 'BibTeX',
        }),
      });
      const data = await res.json();
      if (data?.data?.formatted_output) {
        await safeCopyText(data.data.formatted_output);
        setCitationCopied(true);
        setTimeout(() => setCitationCopied(false), 2000);
      }
    } catch (err) {
      console.error('Failed to export citations:', err);
    }
  };

  return (
    <aside className="w-full lg:w-84 bg-white/90 backdrop-blur-md border-r border-slate-200/80 flex flex-col h-full min-h-0 shadow-xs">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-slate-100/90 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                id="sidebar-back-btn"
                className="lg:hidden flex items-center space-x-1 px-2 py-1 -ml-1 mr-1 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold cursor-pointer transition-colors"
                title="Back to view"
              >
                <ArrowLeft className="w-4 h-4 text-slate-500" />
                <span>Back</span>
              </button>
            )}
            <div className="w-6 h-6 rounded-md bg-slate-900 text-white flex items-center justify-center">
              <Layers className="w-3.5 h-3.5 text-indigo-300" />
            </div>
            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Research Corpus
            </h2>
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/60">
            {documents.length} paper{documents.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Drag & Drop Upload Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`group border border-dashed rounded-xl p-3 text-center cursor-pointer transition-all duration-200 ${
            isDragOver
              ? 'border-indigo-500 bg-indigo-50/50 shadow-inner'
              : 'border-slate-300/80 hover:border-indigo-400 bg-slate-50/60 hover:bg-indigo-50/20'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.docx,.txt,.md,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                handleFileUpload(e.target.files[0]);
              }
            }}
          />
          <div className="w-8 h-8 mx-auto mb-1.5 rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shadow-2xs group-hover:scale-105 group-hover:border-indigo-200 transition-transform">
            <UploadCloud className="w-4.5 h-4.5 text-slate-500 group-hover:text-indigo-600 transition-colors" />
          </div>
          <div className="text-xs font-medium text-slate-700">
            {isUploading ? (
              <span className="text-indigo-600 font-semibold animate-pulse">Analyzing paper structure...</span>
            ) : (
              <>
                <span className="text-slate-900 font-semibold text-xs group-hover:text-indigo-600 transition-colors">
                  Upload Research Paper
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                  PDF, Word (DOCX), or Markdown
                </p>
              </>
            )}
          </div>
        </div>

        {uploadError && (
          <div className="mt-2 text-[11px] text-rose-600 bg-rose-50 p-2 rounded-lg border border-rose-200">
            {uploadError}
          </div>
        )}

        {/* Search & Selection Controls */}
        <div className="mt-3 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, author, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50/80 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1.5 focus:ring-indigo-500 focus:bg-white transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <button
              onClick={allSelected ? onDeselectAll : onSelectAll}
              className="flex items-center space-x-1 hover:text-slate-900 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              {allSelected ? (
                <>
                  <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Deselect All</span>
                </>
              ) : (
                <>
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                  <span>Select All ({documents.length})</span>
                </>
              )}
            </button>
            <button
              onClick={onResetSamples}
              title="Reload the standard verified AI research sample papers"
              className="flex items-center space-x-1 text-slate-400 hover:text-slate-700 text-[11px] font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reset Samples</span>
            </button>
          </div>
        </div>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto min-h-0 p-3 space-y-2">
        {filteredDocs.length === 0 ? (
          <div className="text-center py-10 px-4 text-xs text-slate-400">
            <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
            <p className="font-medium text-slate-500">No matching papers found</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Try a different title or keyword</p>
          </div>
        ) : (
          filteredDocs.map((doc) => {
            const isSelected = selectedDocIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                id={`doc-card-${doc.id}`}
                className={`group p-3 rounded-xl border transition-all duration-150 text-xs relative ${
                  isSelected
                    ? 'border-indigo-500/70 bg-gradient-to-br from-indigo-50/60 via-white to-slate-50 shadow-xs ring-1 ring-indigo-500/20'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex items-start space-x-2.5">
                  <button
                    onClick={() => onToggleSelect(doc.id)}
                    className="mt-0.5 text-slate-400 hover:text-indigo-600 shrink-0 cursor-pointer transition-colors"
                    title={isSelected ? 'Remove from analysis' : 'Include in analysis'}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-indigo-600 fill-indigo-100" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-1.5 mb-1.5">
                      <span className={`uppercase text-[9px] font-bold px-1.5 py-0.5 rounded-md font-mono ${
                        doc.file_type === 'pdf' 
                          ? 'bg-rose-50 text-rose-700 border border-rose-200/60' 
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200/60'
                      }`}>
                        {doc.file_type}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono font-medium">
                        {doc.year}
                      </span>
                      {isSelected && (
                        <span className="ml-auto text-[9px] font-bold text-indigo-600 bg-indigo-100/70 px-1.5 py-0.2 rounded-full">
                          Active
                        </span>
                      )}
                    </div>

                    <h3
                      onClick={() => onViewDoc(doc)}
                      className="font-semibold text-slate-900 leading-snug cursor-pointer hover:text-indigo-600 transition-colors line-clamp-2 text-xs"
                      title={doc.title}
                    >
                      {doc.title}
                    </h3>

                    <p className="text-[11px] text-slate-500 truncate mt-1">
                      {doc.authors}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2.5 pt-2 border-t border-slate-100">
                      <span className="font-medium text-slate-500">{doc.word_count.toLocaleString()} words • ~{doc.reading_time_min}m</span>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => onViewDoc(doc)}
                          className="p-1 text-slate-400 hover:text-indigo-600 rounded-md hover:bg-indigo-50 cursor-pointer transition-colors"
                          title="Inspect full text & sections"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteDoc(doc.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 cursor-pointer transition-colors"
                          title="Delete document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-3 bg-slate-50/80 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center justify-between shrink-0">
        <span className="flex items-center space-x-1.5">
          <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span className="font-medium text-slate-600">Corpus Ready</span>
        </span>
        <button
          onClick={handleQuickCitationExport}
          className="text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/60 px-2 py-1 rounded-md transition-colors cursor-pointer flex items-center space-x-1"
          title="Copy BibTeX citations for active papers"
        >
          {citationCopied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600" />
              <span className="text-emerald-700">Copied BibTeX</span>
            </>
          ) : (
            <>
              <Quote className="w-3 h-3 text-indigo-600" />
              <span>BibTeX</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
