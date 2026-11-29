import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import GenerationResult from '../components/GenerationResult.jsx';
import { downloadTextFile, formatGenerationText } from '../utils/formatGeneration.js';

export default function History() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/generations')
      .then(d => setItems(d.generations || []))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(item => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (!q) return true;
      return (
        item.targetRole?.toLowerCase().includes(q) ||
        JSON.stringify(item.content).toLowerCase().includes(q)
      );
    });
  }, [items, filter, search]);

  async function copyItem(item) {
    await navigator.clipboard.writeText(formatGenerationText(item.type, item.targetRole, item.content));
    setCopiedId(item._id);
    setTimeout(() => setCopiedId(''), 2000);
  }

  function downloadItem(item) {
    const text = formatGenerationText(item.type, item.targetRole, item.content);
    const slug = item.targetRole.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    downloadTextFile(`careercoach-${item.type}-${slug || 'output'}.md`, text);
  }

  async function removeItem(id) {
    setDeletingId(id);
    setError('');
    try {
      await api(`/generations/${id}`, { method: 'DELETE' });
      setItems(prev => prev.filter(item => item._id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId('');
    }
  }

  return (
    <section className="panel">
      <div className="eyebrow">YOUR WORKSPACE</div>
      <h1>Generation history</h1>
      <p className="muted">Review, copy, export, or remove your saved resume and interview outputs.</p>

      <div className="history-controls">
        <div className="filter-pills" role="group" aria-label="Filter history by type">
          {['all', 'resume', 'interview'].map(tab => (
            <button
              key={tab}
              type="button"
              className={`small ${filter === tab ? '' : 'secondary'}`}
              onClick={() => setFilter(tab)}
            >
              {tab === 'all' ? `All (${items.length})` : tab === 'resume' ? 'Resume' : 'Interview'}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="search-input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by role or keyword…"
          aria-label="Search generation history"
        />
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading history…</p>}

      {!loading && !items.length && !error && (
        <div className="empty">
          <p>No generations yet. Visit Generate to create your first one.</p>
          <Link className="button small" to="/generate">Open Generate</Link>
        </div>
      )}

      {!loading && items.length > 0 && !visibleItems.length && (
        <p className="empty">No matching items for your current filter.</p>
      )}

      <div className="history-list">
        {visibleItems.map(item => (
          <article key={item._id}>
            <div className="history-head">
              <div className="history-title-group">
                <b>{item.type === 'resume' ? 'Resume content' : 'Interview questions'}</b>
                <span className={`badge ${item.mode === 'live' ? 'badge-live' : 'badge-demo'}`}>
                  {item.mode === 'live' ? `Live AI (${item.provider || 'ai'})` : 'Demo'}
                </span>
              </div>
              <span>{new Date(item.createdAt).toLocaleString()}</span>
            </div>
            <p className="muted">Target role: <strong>{item.targetRole}</strong></p>
            <GenerationResult data={item.content} />
            <div className="history-actions">
              <button type="button" className="small secondary" onClick={() => copyItem(item)}>
                {copiedId === item._id ? 'Copied!' : 'Copy'}
              </button>
              <button type="button" className="small secondary" onClick={() => downloadItem(item)}>
                Download .md
              </button>
              <button
                type="button"
                className="small danger"
                disabled={deletingId === item._id}
                onClick={() => removeItem(item._id)}
              >
                {deletingId === item._id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
