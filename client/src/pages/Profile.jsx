import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, jsonBody } from '../api.js';

export default function Profile() {
  const [form, setForm] = useState({ education: '', skills: '', experience: '', targetRole: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/profile')
      .then(({ profile }) => {
        if (profile) {
          setForm({
            education: profile.education || '',
            skills: (profile.skills || []).join(', '),
            experience: profile.experience || '',
            targetRole: profile.targetRole || ''
          });
        }
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  const parsedSkills = form.skills.split(',').map(s => s.trim()).filter(Boolean);

  async function submit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const { profile } = await api('/profile', {
        method: 'PUT',
        body: jsonBody({ ...form, skills: parsedSkills })
      });
      setForm({
        education: profile.education || '',
        skills: (profile.skills || []).join(', '),
        experience: profile.experience || '',
        targetRole: profile.targetRole || ''
      });
      setMessage('Profile saved successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel">
      <div className="eyebrow">STEP 01</div>
      <h1>Your professional profile</h1>
      <p className="muted">
        Add accurate information. Generated content should never claim experience you do not have.
      </p>

      {loading ? (
        <p className="muted">Loading your saved profile…</p>
      ) : (
        <form onSubmit={submit} className="form-grid">
          <label>
            Education
            <textarea
              name="education"
              value={form.education}
              onChange={change}
              rows="3"
              maxLength={2000}
              placeholder="Degree, institution, year…"
            />
          </label>
          <label>
            Skills <small>({parsedSkills.length}/40, comma separated)</small>
            <textarea
              name="skills"
              value={form.skills}
              onChange={change}
              rows="3"
              placeholder="React, JavaScript, MongoDB…"
            />
          </label>
          <label className="wide">
            Experience <small>({form.experience.length}/5000 chars)</small>
            <textarea
              name="experience"
              value={form.experience}
              onChange={change}
              rows="5"
              maxLength={5000}
              placeholder="Projects, internships, responsibilities and achievements…"
            />
          </label>
          <label className="wide">
            Target role
            <input
              name="targetRole"
              value={form.targetRole}
              onChange={change}
              required
              maxLength={120}
              placeholder="e.g. Full Stack Developer"
            />
          </label>
          <div className="wide form-actions">
            <button disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
            {message && (
              <>
                <span className="success">{message}</span>
                <Link className="button outline small" to="/generate">Go to Generate →</Link>
              </>
            )}
            {error && <span className="error">{error}</span>}
          </div>
        </form>
      )}
    </section>
  );
}
