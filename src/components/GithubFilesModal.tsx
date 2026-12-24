import { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import indexHtmlRaw from '../../github-pages/index.html?raw';
import styleCssRaw from '../../github-pages/style.css?raw';
import scriptJsRaw from '../../github-pages/script.js?raw';

interface GithubFileEntry {
  name: 'index.html' | 'style.css' | 'script.js';
  mime: string;
  content: string;
  note: string;
}

const GITHUB_FILES: GithubFileEntry[] = [
  {
    name: 'index.html',
    mime: 'text/html;charset=utf-8',
    content: indexHtmlRaw,
    note: 'Cấu trúc HTML toàn màn hình & hộp cảnh báo 60 giây',
  },
  {
    name: 'style.css',
    mime: 'text/css;charset=utf-8',
    content: styleCssRaw,
    note: 'Giao diện nền đen thuần túy & thanh giữ 60s mượt',
  },
  {
    name: 'script.js',
    mime: 'text/javascript;charset=utf-8',
    content: scriptJsRaw,
    note: 'Engine WebGL2 Volume Shader Mandelbulb & xoay 360°',
  },
];

interface GithubFilesModalProps {
  open: boolean;
  onClose: () => void;
}

export function GithubFilesModal({ open, onClose }: GithubFilesModalProps) {
  const [selectedName, setSelectedName] = useState<GithubFileEntry['name']>('index.html');
  const [copiedName, setCopiedName] = useState<string | null>(null);

  if (!open) return null;

  const activeFile = GITHUB_FILES.find((f) => f.name === selectedName) ?? GITHUB_FILES[0];

  const handleCopy = async (file: GithubFileEntry) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedName(file.name);
      window.setTimeout(() => setCopiedName(null), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleDownload = (file: GithubFileEntry) => {
    const blob = new Blob([file.content], { type: file.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = () => {
    GITHUB_FILES.forEach((file, idx) => {
      window.setTimeout(() => handleDownload(file), idx * 140);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gh-files-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/15 bg-zinc-950"
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <h2 id="gh-files-title" className="text-base font-semibold text-white">
              3 File cho GitHub Pages
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Thư mục github-pages/ · tải lên gốc repo GitHub để chạy trực tiếp
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadAll}
              className="flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-black whitespace-nowrap hover:bg-white"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Tải cả 3 file
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng 3 file GitHub"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 border-b border-white/10 bg-black/40 px-4 py-2 overflow-x-auto">
          {GITHUB_FILES.map((file) => {
            const isSelected = file.name === activeFile.name;
            return (
              <button
                key={file.name}
                type="button"
                onClick={() => setSelectedName(file.name)}
                aria-pressed={isSelected}
                className={`min-h-9 rounded-md px-3 py-1.5 font-mono text-xs whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-white text-black font-semibold'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {file.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-2.5 text-xs text-zinc-400">
          <span className="truncate">{activeFile.note}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopy(activeFile)}
              className="flex min-h-8 items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10"
            >
              {copiedName === activeFile.name ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copiedName === activeFile.name ? 'Đã sao chép' : 'Sao chép'}
            </button>
            <button
              type="button"
              onClick={() => handleDownload(activeFile)}
              className="flex min-h-8 items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Tải {activeFile.name}
            </button>
          </div>
        </div>

        <pre className="min-h-0 flex-1 overflow-auto bg-black p-4 font-mono text-xs leading-relaxed text-zinc-300 select-text">
          <code>{activeFile.content}</code>
        </pre>
      </div>
    </div>
  );
}
