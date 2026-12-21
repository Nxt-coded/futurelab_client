import React, { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { DomTreeNode } from './htmlCraftEngine';

interface MiniBrowserPreviewProps {
  htmlCode: string;
  cssCode?: string;
  urlSlug: string;
  domTree: DomTreeNode[];
}

export const BUILTIN_PREVIEW_CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0f172a;
    background: #ffffff;
    line-height: 1.55;
  }
  header {
    padding: 14px 16px;
    border-radius: 12px;
    background: #f1f5f9;
    margin-bottom: 14px;
    border: 1px solid #e2e8f0;
  }
  footer {
    margin-top: 18px;
    padding-top: 10px;
    border-top: 1px solid #e2e8f0;
    font-size: 12px;
    color: #64748b;
  }
  nav {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    padding: 8px 0;
  }
  nav a, a {
    color: #4f46e5;
    font-weight: 600;
    text-decoration: none;
    padding: 4px 10px;
    border-radius: 8px;
    background: #eef2ff;
    font-size: 13px;
  }
  h1 { margin: 0 0 8px; font-size: 24px; color: #0f172a; }
  h2 { margin: 10px 0 6px; font-size: 18px; color: #1e293b; }
  p { margin: 6px 0 10px; color: #334155; font-size: 14px; }
  ul, ol { padding-left: 22px; margin: 8px 0 12px; }
  li { margin: 4px 0; font-size: 14px; color: #1e293b; }
  section, article {
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    margin: 10px 0;
  }
  img { max-width: 100%; border-radius: 12px; display: block; margin: 10px 0; }
  button {
    background: #4f46e5;
    color: #ffffff;
    border: none;
    padding: 9px 16px;
    border-radius: 10px;
    font-weight: 700;
    font-size: 13px;
    cursor: pointer;
    margin-top: 6px;
  }
  button:hover { background: #4338ca; }
  form {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 320px;
    padding: 14px;
    border-radius: 12px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    margin: 10px 0;
  }
  label { font-size: 12px; font-weight: 700; color: #334155; }
  input {
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid #cbd5e1;
    font-size: 13px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0;
    font-size: 13px;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 8px 10px;
    text-align: left;
  }
  th { background: #eef2ff; color: #312e81; font-weight: 700; }
  details {
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 10px 14px;
    margin: 8px 0;
    background: #f8fafc;
  }
  summary { font-weight: 700; cursor: pointer; color: #0f172a; font-size: 14px; }
  figure { margin: 0 0 12px; padding: 10px; border-radius: 12px; border: 1px solid #e2e8f0; background: #f8fafc; }
  figcaption { font-size: 12px; font-weight: 700; color: #475569; margin-top: 6px; }
  progress, meter { width: 100%; height: 18px; margin: 4px 0 10px; }
  select { padding: 8px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; background: #fff; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 10px 0; font-size: 13px; }
  dt { font-weight: 700; color: #475569; }
  dd { margin: 0; font-weight: 600; color: #0f172a; }
  svg { display: block; border-radius: 10px; border: 1px solid #e2e8f0; margin: 8px 0; }
`;

const SANITIZE_CONFIG = {
  ADD_TAGS: [
    'details', 'summary', 'header', 'main', 'footer', 'nav', 'section', 'article',
    'form', 'input', 'label', 'button', 'select', 'option', 'figure', 'figcaption',
    'progress', 'meter', 'dl', 'dt', 'dd', 'svg', 'rect', 'circle', 'polygon', 'line', 'text',
  ],
  ADD_ATTR: [
    'placeholder', 'type', 'href', 'src', 'alt', 'class', 'id', 'value', 'min', 'max',
    'low', 'high', 'name', 'colspan', 'rowspan', 'width', 'height', 'viewBox',
    'x', 'y', 'cx', 'cy', 'r', 'fill', 'stroke', 'stroke-width', 'rx', 'points',
  ],
};

function sanitizeCss(rawCss: string): string {
  // Strip any closing style tags or javascript: URLs from student CSS
  return (rawCss || '')
    .replace(/<\/style/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/@import/gi, '');
}

export function buildDownloadableHtml(
  rawHtml: string,
  title = 'My FutureLab Page',
  rawCss = ''
): string {
  const safeBody = DOMPurify.sanitize(rawHtml, SANITIZE_CONFIG);
  const safeCss = sanitizeCss(rawCss);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <style>${BUILTIN_PREVIEW_CSS}\n/* Student Custom CSS */\n${safeCss}</style>
</head>
<body>
${safeBody}
</body>
</html>`;
}

const DomNodeView: React.FC<{ node: DomTreeNode; depth?: number }> = ({ node, depth = 0 }) => (
  <div style={{ marginLeft: depth * 16 }} className="my-1">
    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs">
      <span className="text-indigo-400 font-bold">&lt;{node.tag}&gt;</span>
      {node.attrs.map((a, idx) => (
        <span key={idx} className="text-emerald-300 text-[11px]">
          {a}
        </span>
      ))}
      {node.textPreview && (
        <span className="text-amber-200 text-[11px]">"{node.textPreview}"</span>
      )}
    </div>
    {node.children.length > 0 && (
      <div className="border-l border-slate-800 ml-2 pl-1">
        {node.children.map((ch, idx) => (
          <DomNodeView key={`${ch.tag}-${idx}`} node={ch} depth={depth + 1} />
        ))}
      </div>
    )}
  </div>
);

const MiniBrowserPreview: React.FC<MiniBrowserPreviewProps> = ({
  htmlCode,
  cssCode = '',
  urlSlug,
  domTree,
}) => {
  const [viewMode, setViewMode] = useState<'preview' | 'dom'>('preview');

  const srcDoc = useMemo(() => {
    const safeHtml = DOMPurify.sanitize(htmlCode || '', SANITIZE_CONFIG);
    const safeCss = sanitizeCss(cssCode);
    return `<!DOCTYPE html><html><head><style>${BUILTIN_PREVIEW_CSS}\n${safeCss}</style></head><body>${safeHtml}</body></html>`;
  }, [htmlCode, cssCode]);

  return (
    <div className="flex flex-col rounded-2xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-xl flex-1 min-h-[280px]">
      {/* Mini-Browser Address Bar */}
      <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <div className="px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-400 truncate">
            https://futurelab.web/<span className="text-slate-200">{urlSlug}</span>
          </div>
        </div>

        <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition ${
              viewMode === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Preview
          </button>
          <button
            type="button"
            onClick={() => setViewMode('dom')}
            className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition ${
              viewMode === 'dom' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            DOM Tree
          </button>
        </div>
      </div>

      {/* Viewport */}
      {viewMode === 'preview' ? (
        <iframe
          title="Live HTML Preview"
          srcDoc={srcDoc}
          sandbox=""
          className="w-full flex-1 bg-white min-h-[240px]"
        />
      ) : (
        <div className="flex-1 p-4 overflow-auto bg-slate-950 min-h-[240px]">
          <div className="text-[11px] font-mono text-slate-500 mb-2">&lt;body&gt;</div>
          {domTree.length === 0 ? (
            <p className="text-xs text-slate-500 italic ml-4">
              Start typing HTML tags to see your live DOM tree!
            </p>
          ) : (
            domTree.map((n, idx) => <DomNodeView key={`${n.tag}-${idx}`} node={n} depth={1} />)
          )}
          <div className="text-[11px] font-mono text-slate-500 mt-2">&lt;/body&gt;</div>
        </div>
      )}
    </div>
  );
};

export default MiniBrowserPreview;
