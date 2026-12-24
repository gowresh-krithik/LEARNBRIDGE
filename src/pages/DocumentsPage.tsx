import React, { useMemo, useRef, useState } from 'react';
import {
  FileText,
  Search,
  Trash2,
  Upload,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  MessageCircle,
  BookOpen,
} from 'lucide-react';
import { ProgressMeter, Surface } from '../components/ui/Primitives';
import { useLearnBridge } from '../context/LearnBridgeContext';
import type { DocumentPage, UploadedDocumentRecord } from '../types/learnbridge';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

async function extractPdfPagesLocally(
  file: File,
  onProgress: (pct: number) => void
): Promise<DocumentPage[]> {
  try {
    onProgress(15);
    const pdfjsLib = await import('pdfjs-dist');
    const arrayBuffer = await file.arrayBuffer();
    onProgress(35);
    const loadingTask = pdfjsLib.getDocument({
      data: arrayBuffer,
      useWorkerFetch: false,
      disableFontFace: true,
    });
    const pdf = await loadingTask.promise;
    const pages: DocumentPage[] = [];
    const maxPages = Math.min(pdf.numPages, 12);

    for (let i = 1; i <= maxPages; i += 1) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const strings = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      const content = strings.join(' ').replace(/\s+/g, ' ').trim();
      const formulaMatches = content.match(/[A-Z]\s*=\s*[^.,;]{1,22}/g) ?? [];
      pages.push({
        pageNumber: i,
        heading: `Page ${i}`,
        content: content || '(No selectable text extracted on this page — may be scanned.)',
        formulas: Array.from(new Set(formulaMatches)).slice(0, 6),
      });
      onProgress(35 + Math.round((i / maxPages) * 60));
    }
    return pages;
  } catch {
    return [
      {
        pageNumber: 1,
        heading: file.name,
        content:
          'Local PDF text extraction could not parse binary streams in this browser environment. Try uploading plain text notes, or enable external AI analysis with consent for scanned pages.',
        formulas: [],
      },
    ];
  }
}

export function DocumentsPage() {
  const {
    state,
    aiStatus,
    addDocument,
    selectDocument,
    removeDocument,
    openTutorDrawer,
    navigate,
  } = useLearnBridge();
  const fileRef = useRef<HTMLInputElement>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [pageIdx, setPageIdx] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [externalConsent, setExternalConsent] = useState(false);
  const [qaInput, setQaInput] = useState('');
  const [qaResult, setQaResult] = useState<{
    answer: string;
    citedPages: number[];
    source: string;
    isAiGenerated: boolean;
  } | null>(null);
  const [qaLoading, setQaLoading] = useState(false);

  const lang = state.preferences.language;
  const activeDoc =
    state.documents.find((d) => d.id === state.activeDocumentId) ?? state.documents[0] ?? null;

  const currentPage = activeDoc?.pages[Math.min(pageIdx, Math.max(0, activeDoc.pages.length - 1))];

  const searchHits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || !activeDoc) return [];
    return activeDoc.pages.filter(
      (p) =>
        p.content.toLowerCase().includes(q) ||
        p.heading.toLowerCase().includes(q) ||
        p.formulas.some((f) => f.toLowerCase().includes(q))
    );
  }, [searchTerm, activeDoc]);

  const handleFile = async (file: File) => {
    setUploadError('');
    if (file.size > MAX_FILE_BYTES) {
      setUploadError('This file is larger than 10 MB. Please choose a smaller PDF, note, or image.');
      return;
    }

    setUploading(true);
    setUploadProgress(10);
    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const pages = await extractPdfPagesLocally(file, setUploadProgress);
        const allText = pages.map((p) => p.content).join(' ');
        const topics = ['Voltage', 'Current', 'Resistance', 'Series', 'Parallel', 'Power', 'Energy'].filter((t) =>
          allText.toLowerCase().includes(t.toLowerCase())
        );
        const docRecord: UploadedDocumentRecord = {
          id: `doc-${Date.now()}`,
          title: file.name.replace(/\.pdf$/i, ''),
          fileName: file.name,
          fileType: 'pdf',
          pageCount: pages.length,
          pages,
          topics: topics.length ? topics : ['Uploaded PDF'],
          suggestedPrerequisites: [],
          source: 'uploaded_local',
          uploadedAt: new Date().toISOString(),
        };
        addDocument(docRecord);
        setPageIdx(0);
        setUploadProgress(100);
      } else if (file.type.startsWith('text/') || /\.(txt|md)$/i.test(file.name)) {
        setUploadProgress(40);
        const text = await file.text();
        const chunks = text.split(/\n{2,}/).filter(Boolean).slice(0, 10);
        const pages: DocumentPage[] = (chunks.length ? chunks : [text]).map((c, idx) => ({
          pageNumber: idx + 1,
          heading: `Section ${idx + 1}`,
          content: c.trim(),
          formulas: Array.from(new Set(c.match(/[A-Z]\s*=\s*[^.,;\n]{1,22}/g) ?? [])).slice(0, 6),
        }));
        addDocument({
          id: `doc-${Date.now()}`,
          title: file.name,
          fileName: file.name,
          fileType: 'text',
          pageCount: pages.length,
          pages,
          topics: ['Uploaded Notes'],
          suggestedPrerequisites: [],
          source: 'uploaded_local',
          uploadedAt: new Date().toISOString(),
        });
        setPageIdx(0);
        setUploadProgress(100);
      } else if (file.type.startsWith('image/')) {
        if (!externalConsent || !aiStatus.configured) {
          setUploadError(
            !aiStatus.configured
              ? 'External multimodal AI is not configured for image OCR. Please upload a text or selectable PDF file.'
              : 'Please grant explicit consent below before sending an uploaded image for external AI analysis.'
          );
          return;
        }
        setUploadProgress(50);
        await new Promise<void>((resolve) => {
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              const dataUrl = String(reader.result || '');
              const base64 = dataUrl.split(',')[1] ?? '';
              const res = await fetch('/api/ai/document-image', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  base64Data: base64,
                  mimeType: file.type,
                  language: state.preferences.language,
                  consentGranted: true,
                }),
              });
              if (!res.ok) {
                setUploadError('Image analysis request failed on the server.');
                return;
              }
              const json = await res.json();
              const data = json.data;
              addDocument({
                id: `doc-${Date.now()}`,
                title: file.name,
                fileName: file.name,
                fileType: 'image',
                pageCount: 1,
                pages: [
                  {
                    pageNumber: 1,
                    heading: file.name,
                    content: data.summary,
                    formulas: data.formulas ?? [],
                  },
                ],
                topics: data.topics ?? [],
                suggestedPrerequisites: data.suggestedPrerequisites ?? [],
                source: 'uploaded_ai',
                uploadedAt: new Date().toISOString(),
              });
              setPageIdx(0);
              setUploadProgress(100);
            } catch {
              setUploadError('Could not complete image analysis. Please check your connection and try again.');
            } finally {
              resolve();
            }
          };
          reader.onerror = () => {
            setUploadError('Could not read the selected image file.');
            resolve();
          };
          reader.readAsDataURL(file);
        });
      } else {
        setUploadError('Supported formats: PDF, TXT, MD, or PNG/JPG/WebP images (up to 10 MB).');
      }
    } finally {
      window.setTimeout(() => {
        setUploading(false);
        setUploadProgress(0);
      }, 250);
    }
  };

  const handleAskDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoc || !qaInput.trim()) return;
    setQaLoading(true);
    setQaResult(null);

    const qLower = qaInput.toLowerCase();
    if (!aiStatus.configured || !externalConsent) {
      const hits = activeDoc.pages.filter((p) =>
        qLower
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .some((word) => p.content.toLowerCase().includes(word))
      );
      setQaResult({
        source: 'Local exact text match',
        isAiGenerated: false,
        citedPages: hits.map((h) => h.pageNumber),
        answer:
          hits.length > 0
            ? hits.map((h) => `[Page ${h.pageNumber}] ${h.content.slice(0, 260)}`).join(' — ')
            : 'No exact excerpt matched your query in this document. LearnBridge does not invent missing document content.',
      });
      setQaLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/ai/document-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: qaInput,
          language: state.preferences.language,
          consentGranted: true,
          pages: activeDoc.pages.map((p) => ({
            pageNumber: p.pageNumber,
            heading: p.heading,
            content: p.content,
          })),
        }),
      });
      if (!res.ok) {
        setQaResult({
          source: 'Fallback notice',
          isAiGenerated: false,
          citedPages: [],
          answer:
            'External AI could not answer right now. Use the document search box above to inspect exact page text.',
        });
      } else {
        const payload = await res.json();
        setQaResult({
          source: `AI-generated summary (${payload.model})`,
          isAiGenerated: true,
          citedPages: payload.data.citedPages ?? [],
          answer: payload.data.answer,
        });
      }
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {lang === 'ta' ? 'கற்றல் பொருட்கள்' : 'Study Materials'}
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-2xl">
            Read the built-in DC Circuits reference guide or upload your own notes. Note: the original DC_Circuits.pdf attachment was not present in this workspace, so a curated 4-page reference guide is pre-loaded.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('topics')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500 whitespace-nowrap self-start sm:self-auto transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5 text-blue-500" aria-hidden="true" />
          Browse topics
        </button>
      </div>

      {/* Upload & Consent Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className="p-6 rounded-2xl border border-dashed border-[#CBD5E1] dark:border-[#2A3142] bg-white dark:bg-[#1A1F2B] flex flex-col gap-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
              Drop a PDF, TXT/MD note, or circuit photo
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Accepted formats: PDF, TXT, MD, PNG, JPG, WebP · Maximum size: 10 MB. Selectable text is extracted privately inside your browser.
            </p>
            <label className="inline-flex items-center gap-2 text-xs text-[#0F172A] dark:text-[#E2E8F0] pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={externalConsent}
                onChange={(e) => setExternalConsent(e.target.checked)}
                className="w-4 h-4 accent-blue-600 dark:accent-blue-500"
              />
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>
                Allow server AI to analyze excerpts or images when needed ({aiStatus.configured ? 'AI connected' : 'local mode active'})
              </span>
            </label>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,.md,image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {uploading ? `Processing (${uploadProgress}%)` : 'Choose file'}
            </button>
          </div>
        </div>

        {uploading && (
          <ProgressMeter value={uploadProgress} max={100} label="File processing progress" slim colorClass="bg-blue-500" />
        )}
      </div>

      {uploadError && (
        <p
          role="alert"
          className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/25 rounded-xl p-3"
        >
          {uploadError}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Document Library */}
        <aside className="lg:col-span-4 space-y-4 min-w-0">
          <Surface className="p-4 space-y-2 min-w-0">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-2">
              Your library
            </h2>
            {state.documents.map((d) => (
              <div
                key={d.id}
                className={`p-3 rounded-xl flex items-start justify-between gap-2 border min-w-0 transition-colors ${
                  activeDoc?.id === d.id
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-[#E2E8F0] dark:border-[#2A3142] hover:bg-[#F8FAFC] dark:hover:bg-[#1E2330]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    selectDocument(d.id);
                    setPageIdx(0);
                  }}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] break-words">
                    {d.title}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    {d.pageCount} pages · {d.source === 'uploaded_ai' ? 'AI-extracted' : d.source === 'built_in' ? 'Reference guide' : 'Extracted locally'}
                  </p>
                </button>
                {d.source !== 'built_in' && (
                  <button
                    type="button"
                    aria-label={`Remove ${d.title}`}
                    onClick={() => removeDocument(d.id)}
                    className="p-1 text-[#64748B] hover:text-red-500 shrink-0 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </Surface>

          {activeDoc && (
            <Surface className="p-4 space-y-3 text-xs min-w-0">
              <div>
                <h3 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  Topics found in this material
                </h3>
                <p className="text-[#64748B] dark:text-[#94A3B8] break-words">
                  {activeDoc.topics.join(' · ')}
                </p>
              </div>
              {activeDoc.suggestedPrerequisites.length > 0 && (
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#2A3142]">
                  <h3 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    AI-suggested links (separate from verified curriculum)
                  </h3>
                  <ul className="space-y-1.5 text-[#64748B] dark:text-[#94A3B8] break-words">
                    {activeDoc.suggestedPrerequisites.map((sp) => (
                      <li key={sp.from}>
                        {sp.from} → {sp.to}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  openTutorDrawer(
                    state.targetConceptId,
                    `Explain the key idea from "${activeDoc.title}" page ${currentPage?.pageNumber ?? 1} in simple words.`
                  )
                }
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 font-semibold hover:bg-purple-500/20 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Ask tutor about this page
              </button>
            </Surface>
          )}
        </aside>

        {/* Viewer + Search + Q&A */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {activeDoc && currentPage && (
            <Surface className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#2A3142]">
                <div className="flex items-start gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] break-words">
                      Page {currentPage.pageNumber}: {currentPage.heading}
                    </h2>
                    <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {activeDoc.source === 'uploaded_ai'
                        ? 'Source: AI-generated OCR summary'
                        : 'Source: Extracted text from document'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs shrink-0">
                  <button
                    type="button"
                    disabled={pageIdx === 0}
                    onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
                    aria-label="Previous page"
                    className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                    {pageIdx + 1} / {activeDoc.pages.length}
                  </span>
                  <button
                    type="button"
                    disabled={pageIdx >= activeDoc.pages.length - 1}
                    onClick={() => setPageIdx((i) => Math.min(activeDoc.pages.length - 1, i + 1))}
                    aria-label="Next page"
                    className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#2A3142] text-[#0F172A] dark:text-[#F1F5F9] hover:border-blue-500 disabled:opacity-40 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line break-words">
                {currentPage.content}
              </p>

              {currentPage.formulas.length > 0 && (
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#2A3142]">
                  <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    Formulas found on page {currentPage.pageNumber}
                  </p>
                  <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 break-words">
                    {currentPage.formulas.join('  ·  ')}
                  </p>
                </div>
              )}
            </Surface>
          )}

          {/* Search within document */}
          <Surface className="p-5 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search inside this document (e.g. 24 V, KCL, watt)..."
                aria-label="Search inside document"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#94A3B8] focus:outline-none focus:border-blue-500"
              />
            </div>
            {searchTerm && (
              <div className="text-xs space-y-1.5">
                {searchHits.length === 0 ? (
                  <p className="text-[#64748B] dark:text-[#94A3B8]">No pages match "{searchTerm}".</p>
                ) : (
                  searchHits.map((hit) => (
                    <button
                      key={hit.pageNumber}
                      type="button"
                      onClick={() => setPageIdx(hit.pageNumber - 1)}
                      className="block w-full text-left p-2 rounded-lg hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium transition-colors"
                    >
                      Page {hit.pageNumber} · {hit.heading}
                    </button>
                  ))
                )}
              </div>
            )}
          </Surface>

          {/* Grounded Q&A */}
          <Surface className="p-5">
            <form onSubmit={handleAskDoc} className="space-y-3">
              <label htmlFor="doc-qa" className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Ask a question grounded in this material
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="doc-qa"
                  type="text"
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  placeholder="e.g. What happens to voltage in a parallel circuit?"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#2A3142] bg-[#F8FAFC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#94A3B8] focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={qaLoading || !qaInput.trim()}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-50 shrink-0 transition-colors"
                >
                  {qaLoading ? 'Searching...' : 'Find answer'}
                </button>
              </div>
              {qaResult && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                    qaResult.isAiGenerated
                      ? 'bg-purple-500/10 border-purple-500/25'
                      : 'bg-blue-500/10 border-blue-500/25'
                  }`}
                >
                  <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {qaResult.source}
                    {qaResult.citedPages.length > 0 && ` · Cited pages: ${qaResult.citedPages.join(', ')}`}
                  </p>
                  <p className="text-[#334155] dark:text-[#CBD5E1] leading-relaxed">{qaResult.answer}</p>
                </div>
              )}
            </form>
          </Surface>
        </div>
      </div>
    </div>
  );
}
