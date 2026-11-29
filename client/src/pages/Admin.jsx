import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Admin() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/usage')
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="panel">
      <div className="eyebrow">ADMIN / ANALYTICS</div>
      <h1>Usage report</h1>
      <p className="muted">Aggregated generation activity across users.</p>
      {loading && <p className="muted">Loading analytics…</p>}
      {error && <p className="error">{error}</p>}
      {data && (
        <>
          <div className="stats">
            <div><small>Total generations</small><strong>{data.summary.totalGenerations}</strong></div>
            <div><small>Resume generations</small><strong>{data.summary.resumeCount}</strong></div>
            <div><small>Interview generations</small><strong>{data.summary.interviewCount}</strong></div>
            <div><small>Registered users</small><strong>{data.summary.totalUsers ?? '—'}</strong></div>
            <div><small>Completed profiles</small><strong>{data.summary.totalProfiles ?? '—'}</strong></div>
            <div><small>Live AI / Demo</small><strong>{data.summary.liveCount ?? 0} / {data.summary.demoCount ?? 0}</strong></div>
          </div>

          <h2>Most active users</h2>
          {data.byUser.length === 0 ? (
            <p className="empty">No user generation activity recorded yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Total</th>
                    <th>Resume</th>
                    <th>Interview</th>
                    <th>Latest</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byUser.map((u, i) => (
                    <tr key={i}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.total}</td>
                      <td>{u.resumeCount ?? '—'}</td>
                      <td>{u.interviewCount ?? '—'}</td>
                      <td>{new Date(u.latest).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
