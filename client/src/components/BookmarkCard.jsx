import { useState } from 'react';
import { Check, Copy, ExternalLink, Globe, Pencil, Trash2 } from 'lucide-react';
import { formatDate } from '../utils/format.js';

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function BookmarkCard({ bookmark, onDelete }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(bookmark.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard unavailable */ }
  }

  return (
    <article className="bookmark-card">
      <div className="bookmark-icon"><Globe size={20} /></div>
      <div className="bookmark-body">
        <a href={bookmark.url} target="_blank" rel="noopener noreferrer" className="bookmark-title">
          {bookmark.title || hostnameOf(bookmark.url)}
          <ExternalLink size={14} />
        </a>
        <span className="bookmark-host">{hostnameOf(bookmark.url)}</span>
        {bookmark.description && <p className="bookmark-desc">{bookmark.description}</p>}
        <div className="bookmark-meta">
          {bookmark.collectionName && <span className="mini-tag">{bookmark.collectionName}</span>}
          {bookmark.tags?.slice(0, 4).map((tag) => <span key={tag} className="mini-tag">#{tag}</span>)}
          <small>{formatDate(bookmark.createdAt)}</small>
        </div>
      </div>
      <div className="note-card-actions bookmark-actions">
        <button type="button" className="icon-button small" title={copied ? 'Copied!' : 'Copy link'} aria-label="Copy link" onClick={copyLink}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
        <a className="icon-button small" href={`/bookmarks/${bookmark.id}/edit`} title="Edit" aria-label="Edit bookmark"><Pencil size={16} /></a>
        <button type="button" className="icon-button small danger" title="Delete" aria-label="Delete bookmark" onClick={() => onDelete(bookmark)}><Trash2 size={16} /></button>
      </div>
    </article>
  );
}
