import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { createAccessToken, createRefreshToken, hashToken } from '../utils/tokens.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sameSite = process.env.COOKIE_SAMESITE || 'lax';
const cookieOptions = {
  httpOnly: true,
  sameSite,
  secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth'
};

const publicUser = user => ({ id: user._id, name: user.name, email: user.email, role: user.role });

async function issueTokens(user, res) {
  const refreshToken = createRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  res.cookie('refreshToken', refreshToken, cookieOptions);
  return { accessToken: createAccessToken(user), user: publicUser(user) };
}

export async function register(req, res, next) {
  try {
    const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.toLowerCase().trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawName || !rawEmail || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (rawName.length < 2 || rawName.length > 60) {
      return res.status(400).json({ message: 'Name must be between 2 and 60 characters' });
    }
    if (!EMAIL_RE.test(rawEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    if (await User.findOne({ email: rawEmail })) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    const role = adminEmail && rawEmail === adminEmail ? 'admin' : 'user';
    const user = await User.create({
      name: rawName,
      email: rawEmail,
      password: await bcrypt.hash(password, 12),
      role
    });
    res.status(201).json(await issueTokens(user, res));
  } catch (e) { next(e); }
}

export async function login(req, res, next) {
  try {
    const normalizedEmail = typeof req.body.email === 'string' ? req.body.email.toLowerCase().trim() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: normalizedEmail }).select('+password +refreshTokenHash');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json(await issueTokens(user, res));
  } catch (e) { next(e); }
}

export async function refresh(req, res, next) {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ message: 'Refresh token missing' });
    const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(payload.id).select('+refreshTokenHash');
    if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) {
      return res.status(401).json({ message: 'Refresh token is invalid or has been revoked' });
    }
    res.json(await issueTokens(user, res));
  } catch {
    next(Object.assign(new Error('Refresh token expired or invalid'), { status: 401 }));
  }
}

export async function logout(req, res, next) {
  try {
    const token = req.cookies.refreshToken;
    if (token) {
      try {
        const payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        const user = await User.findById(payload.id).select('+refreshTokenHash');
        if (user) { user.refreshTokenHash = null; await user.save(); }
      } catch {}
    }
    res.clearCookie('refreshToken', { ...cookieOptions, maxAge: undefined });
    res.json({ message: 'Logged out' });
  } catch (e) { next(e); }
}

export async function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
