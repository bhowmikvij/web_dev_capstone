import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
export default function Layout() {
  const { user, logout } = useAuth(); const navigate = useNavigate();
  async function signOut() { await logout(); navigate('/login'); }
  return <><header><Link className="brand" to="/">CareerCoach</Link><nav>
    {user && <><NavLink to="/profile">Profile</NavLink><NavLink to="/generate">Generate</NavLink><NavLink to="/history">History</NavLink>{user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}<span className="user">{user.name}</span><button className="small secondary" onClick={signOut}>Logout</button></>}
    {!user && <><NavLink to="/login">Login</NavLink><NavLink to="/register">Register</NavLink></>}
  </nav></header><main><Outlet /></main><footer>CareerCoach · MERN Stack Capstone Project 31</footer></>;
}
