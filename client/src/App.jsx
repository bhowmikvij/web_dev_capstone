import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Auth from './pages/Auth.jsx';
import Profile from './pages/Profile.jsx';
import Generate from './pages/Generate.jsx';
import History from './pages/History.jsx';
import Admin from './pages/Admin.jsx';
export default function App(){return <Routes><Route element={<Layout/>}><Route index element={<Home/>}/><Route path="login" element={<Auth mode="login"/>}/><Route path="register" element={<Auth mode="register"/>}/><Route element={<ProtectedRoute/>}><Route path="profile" element={<Profile/>}/><Route path="generate" element={<Generate/>}/><Route path="history" element={<History/>}/></Route><Route element={<ProtectedRoute admin/>}><Route path="admin" element={<Admin/>}/></Route><Route path="*" element={<div className="panel"><h1>Page not found</h1></div>}/></Route></Routes>}
