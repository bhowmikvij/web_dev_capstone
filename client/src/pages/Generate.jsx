import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, jsonBody } from '../api.js';
import GenerationResult from '../components/GenerationResult.jsx';
import { downloadTextFile, formatGenerationText } from '../utils/formatGeneration.js';

export default function Generate() {
  const [role, setRole] = useState('');
  const [profile, setProfile] = useState(undefined);
  const [health, setHealth] = useState(null);
  const [resumeGen, setResumeGen] = useState(null);
  const [interviewGen, setInterviewGen] = useState(null);
  const [copiedKind, setCopiedKind] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/profile')
      .then(data => setProfile(data.profile || null))
      .catch(() => setProfile(null));
    api('/health', {}, false)
      .then(setHealth)
      .catch(() => {});
  }, []);

  async function generate(kind) {
    setBusy(kind);
    setError('');
    try {
      const { generation } = await api(`/generations/${kind}`, {
        method: 'POST',
        body: jsonBody({ targetRole: role.trim() || undefined })
      });
      if (kind === 'resume') setResumeGen(generation);
      else setInterviewGen(generation);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  async function handleCopy(gen) {
    const text = formatGenerationText(gen.type, gen.targetRole, gen.content);
    await navigator.clipboard.writeText(text);
    setCopiedKind(gen.type);
    setTimeout(() => setCopiedKind(''), 2000);
  }

  function handleDownload(gen) {
    const text = formatGenerationText(gen.type, gen.targetRole, gen.content);
    const slug = gen.targetRole.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    downloadTextFile(`careercoach-${gen.type}-${slug || 'output'}.md`, text);
  }

  function renderActions(gen) {
    if (!gen) return null;
    return (
      <div className="result-toolbar">
        <span className={`badge ${gen.mode === 'live' ? 'badge-live' : 'badge-demo'}`}>
          {gen.mode === 'live' ? `Live AI (${gen.provider})` : 'Demo Mode'}
        </span>
        <div className="toolbar-buttons">
          <button type="button" className="small secondary" onClick={() => handleCopy(gen)}>
            {copiedKind === gen.type ? 'Copied!' : 'Copy'}
          </button>
          <button type="button" className="small secondary" onClick={() => handleDownload(gen)}>
            Download .md
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className="panel">
      <div className="eyebrow">STEP 02 / 03</div>
      <div className="page-header-row">
        <div>
          <h1>Prepare for your next opportunity</h1>
          <p className="muted">
            {profile
              ? `Using saved profile (${profile.skills?.length || 0} skills · default role: ${profile.targetRole}).`
              : 'Save your profile first. You can optionally override its target role below.'}
          </p>
        </div>
        {health && (
          <span className={`badge ${health.aiMode === 'live' ? 'badge-live' : 'badge-demo'}`}>
            {health.aiMode === 'live' ? `AI Ready (${health.aiProvider})` : 'Demo Mode (no API key set)'}
          </span>
        )}
      </div>

      {profile === null && (
        <div className="notice">
          <span>You have not saved a profile yet. Add your education, skills, and target role before generating.</span>
          <Link className="button small" to="/profile">Complete profile</Link>
        </div>
      )}

      <label>
        Target role override
        <input
          value={role}
          onChange={e => setRole(e.target.value)}
          placeholder={profile?.targetRole ? `Leave blank to use "${profile.targetRole}"` : 'Leave blank to use your saved profile role'}
        />
      </label>

      {error && <p className="error">{error}</p>}

      <div className="generate-grid">
        <article>
          <div className="eyebrow">RESUME STUDIO</div>
          <h2>Tell your story clearly</h2>
          <p>Create a concise summary and resume bullet points from your saved profile.</p>
          <button disabled={!!busy || profile === null} onClick={() => generate('resume')}>
            {busy === 'resume' ? 'Generating…' : 'Generate resume content'}
          </button>
          {renderActions(resumeGen)}
          <GenerationResult data={resumeGen?.content} />
        </article>

        <article>
          <div className="eyebrow">INTERVIEW PRACTICE</div>
          <h2>Get ready to answer</h2>
          <p>Generate practical questions and guidance for your chosen role.</p>
          <button disabled={!!busy || profile === null} onClick={() => generate('interview')}>
            {busy === 'interview' ? 'Generating…' : 'Generate interview questions'}
          </button>
          {renderActions(interviewGen)}
          <GenerationResult data={interviewGen?.content} />
        </article>
      </div>
    </section>
  );
}
