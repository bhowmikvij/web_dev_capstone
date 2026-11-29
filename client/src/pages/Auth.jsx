import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
export default function Auth({ mode }) {
 const isRegister = mode === 'register'; const { login, register } = useAuth(); const nav = useNavigate();
 const [form,setForm]=useState({name:'',email:'',password:''}); const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
 const change=e=>setForm({...form,[e.target.name]:e.target.value});
 async function submit(e){e.preventDefault();setError('');setBusy(true);try{if(isRegister)await register(form.name,form.email,form.password);else await login(form.email,form.password);nav('/profile');}catch(err){setError(err.message);}finally{setBusy(false);}}
 return <section className="auth-card"><div className="eyebrow">{isRegister?'CREATE YOUR ACCOUNT':'WELCOME BACK'}</div><h1>{isRegister?'Start your next chapter':'Sign in'}</h1><p className="muted">{isRegister?'Create a profile and prepare for your next opportunity.':'Continue building your career story.'}</p><form onSubmit={submit}>{isRegister&&<label>Full name<input name="name" value={form.name} onChange={change} required minLength="2"/></label>}<label>Email<input type="email" name="email" value={form.email} onChange={change} required/></label><label>Password<input type="password" name="password" value={form.password} onChange={change} required minLength="8"/></label>{error&&<p className="error">{error}</p>}<button disabled={busy}>{busy?'Please wait…':isRegister?'Create account':'Sign in'}</button></form><p className="muted">{isRegister?'Already registered? ':'New here? '}<Link to={isRegister?'/login':'/register'}>{isRegister?'Sign in':'Create an account'}</Link></p></section>;
}
