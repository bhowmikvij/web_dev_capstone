import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
export default function Home() {
 const { user } = useAuth();
 return <section className="hero"><div className="eyebrow">YOUR CAREER, CLEARER</div><h1>Build a stronger story.<br/><span>Prepare for what’s next.</span></h1><p>Shape your profile, create resume content, and practise role-specific interview questions in one place.</p><div className="actions">{user ? <Link className="button" to="/generate">Open CareerCoach</Link> : <><Link className="button" to="/register">Get started</Link><Link className="button outline" to="/login">Sign in</Link></>}</div><div className="feature-grid"><article><b>01 / Profile</b><h3>Bring your experience together</h3><p>Save education, skills, experience and target role.</p></article><article><b>02 / Resume</b><h3>Turn details into a story</h3><p>Generate a tailored summary and achievement prompts.</p></article><article><b>03 / Interview</b><h3>Practise with purpose</h3><p>Prepare with role-focused mock interview questions.</p></article></div></section>;
}
