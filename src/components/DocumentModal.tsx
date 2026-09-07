import React, { useState } from 'react';
import { X, FileText, Calendar, User, Hash, Clock, BookOpen, Copy, Check, ArrowLeft } from 'lucide-react';
import { ResearchDocument } from '../types';
import { MathMarkdown } from './MathMarkdown';
import { safeCopyText } from '../utils/clipboard';

interface DocumentModalProps {
  document: ResearchDocument | null;
  onClose: () => void;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({ document, onClose }) => {
  const [activeTab, setActiveTab] = useState<'abstract' | 'sections' | 'fulltext'>('abstract');
  const [copied, setCopied] = useState(false);

  if (!document) return null;

  const handleCopy = async () => {
    if (!document?.extracted_text) return;
    const ok = await safeCopyText(document.extracted_text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-200 flex items-start justify-between bg-slate-50/50">
          <div className="flex-1 pr-4">
            <button
              onClick={onClose}
              id="back-to-papers-btn"
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 mb-3 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 text-xs font-semibold transition-colors cursor-pointer shadow-2xs group"
            >
              <ArrowLeft className="w-4 h-4 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Papers</span>
            </button>
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                {document.file_type.toUpperCase()}
              </span>
              <span>{document.year}</span>
              {document.doi && <span>• DOI: {document.doi}</span>}
            </div>
            <h2 className="text-lg font-bold text-slate-900 leading-snug">
              {document.title}
            </h2>
            <p className="text-xs text-slate-600 mt-1 flex items-center">
              <User className="w-3.5 h-3.5 mr-1 text-slate-400" />
              {document.authors}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              id="back-btn-top-bar"
              className="flex items-center space-x-1 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer transition-colors shadow-2xs"
              title="Back to Papers"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
              <span>Back</span>
            </button>
            <button
              onClick={handleCopy}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-xs flex items-center space-x-1 cursor-pointer"
              title="Copy extracted text"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Metrics Bar */}
        <div className="grid grid-cols-4 border-b border-slate-100 bg-white text-xs text-slate-600 px-5 py-2.5">
          <div className="flex items-center space-x-1.5">
            <Hash className="w-3.5 h-3.5 text-slate-400" />
            <span>Words: <strong className="text-slate-800">{document.word_count.toLocaleString()}</strong></span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Reading: <strong className="text-slate-800">{document.reading_time_min} min</strong></span>
          </div>
          <div className="flex items-center space-x-1.5">
            <BookOpen className="w-3.5 h-3.5 text-slate-400" />
            <span>Sections: <strong className="text-slate-800">{document.sections.length}</strong></span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>File: <strong className="text-slate-800">{Math.round(document.size_bytes / 1024)} KB</strong></span>
          </div>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-slate-200 px-5 bg-slate-50/50">
          <button
            onClick={() => setActiveTab('abstract')}
            className={`py-2 px-3 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'abstract'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Summary & Info
          </button>
          <button
            onClick={() => setActiveTab('sections')}
            className={`py-2 px-3 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'sections'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Sections ({document.sections.length})
          </button>
          <button
            onClick={() => setActiveTab('fulltext')}
            className={`py-2 px-3 text-xs font-semibold border-b-2 transition-colors ${
              activeTab === 'fulltext'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Full Text
          </button>
        </div>

        {/* Modal Content Body */}
        <div className="p-6 overflow-y-auto flex-1 text-sm text-slate-700">
          {activeTab === 'abstract' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Paper Summary
                </h3>
                <div className="leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200 text-slate-800 text-xs">
                  <MathMarkdown content={document.abstract} className="markdown-body italic" />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Topics
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {document.tags.map((tag, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  File Info
                </h3>
                <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-md border border-slate-200">
                  <div>File: {document.filename}</div>
                  <div>Added: {new Date(document.uploaded_at).toLocaleString()}</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sections' && (
            <div className="space-y-4">
              {document.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="border border-slate-200 rounded-lg p-4 bg-slate-50/50"
                >
                  <h4 className="text-sm font-bold text-slate-900 mb-2 flex items-center">
                    <FileText className="w-4 h-4 mr-1.5 text-slate-500" />
                    {sec.title}
                  </h4>
                  <div className="text-xs text-slate-700 leading-relaxed">
                    <MathMarkdown content={sec.content} className="markdown-body" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'fulltext' && (
            <div className="bg-slate-900 text-slate-100 p-4 rounded-lg font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[500px]">
              {document.extracted_text}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            onClick={onClose}
            id="back-to-papers-footer-btn"
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer shadow-2xs group"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Papers</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white rounded-md text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close Document
          </button>
        </div>
      </div>
    </div>
  );
};
