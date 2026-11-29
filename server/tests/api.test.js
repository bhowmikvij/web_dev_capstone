import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { PassThrough, Readable, Writable } from 'node:stream';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_at_least_32_characters_long';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_at_least_32_characters_long';
process.env.ADMIN_EMAIL = 'admin@example.com';
process.env.ANTHROPIC_API_KEY = '';
process.env.AI_PROVIDER = 'anthropic';
process.env.GENERATION_LIMIT_PER_HOUR = '3';

const { default: User } = await import('../src/models/User.js');
const { default: Profile } = await import('../src/models/Profile.js');
const { default: Generation } = await import('../src/models/Generation.js');
const { default: app } = await import('../src/app.js');

function installInMemoryMongooseFallback() {
  const store = { users: [], profiles: [], generations: [] };
  const makeId = () => crypto.randomBytes(12).toString('hex');
  const wrapDoc = (doc, collection) => ({
    ...doc,
    toObject() { return { ...this }; },
    async save() {
      const idx = collection.findIndex(d => d._id === this._id);
      if (idx >= 0) collection[idx] = { ...this };
      return this;
    }
  });
  const wrapQuery = result => ({
    select() { return this; },
    sort(spec) {
      if (Array.isArray(result) && spec?.createdAt === -1) {
        result = [...result].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }
      return this;
    },
    limit(n) {
      if (Array.isArray(result)) result = result.slice(0, n);
      return this;
    },
    then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); }
  });

  User.findOne = q => wrapQuery((() => {
    const hit = store.users.find(u => !q.email || u.email === q.email);
    return hit ? wrapDoc(hit, store.users) : null;
  })());
  User.findById = id => wrapQuery((() => {
    const hit = store.users.find(u => u._id === String(id));
    return hit ? wrapDoc(hit, store.users) : null;
  })());
  User.create = async data => {
    const doc = wrapDoc({ _id: makeId(), ...data, createdAt: new Date() }, store.users);
    store.users.push(doc);
    return doc;
  };
  User.countDocuments = async () => store.users.length;

  Profile.findOne = q => wrapQuery((() => {
    const hit = store.profiles.find(p => p.user === String(q.user));
    return hit ? wrapDoc(hit, store.profiles) : null;
  })());
  Profile.findOneAndUpdate = async (q, update) => {
    let hit = store.profiles.find(p => p.user === String(q.user));
    if (!hit) {
      hit = wrapDoc({ _id: makeId(), user: String(q.user), ...update, createdAt: new Date() }, store.profiles);
      store.profiles.push(hit);
    } else {
      Object.assign(hit, update, { updatedAt: new Date() });
    }
    return wrapDoc(hit, store.profiles);
  };
  Profile.countDocuments = async () => store.profiles.length;

  Generation.create = async data => {
    const doc = wrapDoc({
      _id: makeId(),
      ...data,
      user: String(data.user),
      createdAt: new Date()
    }, store.generations);
    store.generations.push(doc);
    return doc;
  };
  Generation.find = q => wrapQuery(
    store.generations
      .filter(g => g.user === String(q.user) && (!q.type || g.type === q.type))
      .map(g => wrapDoc(g, store.generations))
  );
  Generation.countDocuments = async q => store.generations.filter(g => {
    if (q.user && g.user !== String(q.user)) return false;
    if (q.createdAt?.$gte && new Date(g.createdAt) < q.createdAt.$gte) return false;
    return true;
  }).length;
  Generation.findOneAndDelete = async q => {
    const idx = store.generations.findIndex(g => g._id === String(q._id) && g.user === String(q.user));
    if (idx === -1) return null;
    const [removed] = store.generations.splice(idx, 1);
    return removed;
  };
  Generation.aggregate = async pipeline => {
    const isByUser = pipeline.some(stage => stage.$group?._id === '$user');
    if (!isByUser) {
      if (store.generations.length === 0) return [];
      return [{
        totalGenerations: store.generations.length,
        resumeCount: store.generations.filter(g => g.type === 'resume').length,
        interviewCount: store.generations.filter(g => g.type === 'interview').length,
        liveCount: store.generations.filter(g => g.mode === 'live').length,
        demoCount: store.generations.filter(g => g.mode !== 'live').length
      }];
    }
    const grouped = new Map();
    for (const g of store.generations) {
      const entry = grouped.get(g.user) || { total: 0, resumeCount: 0, interviewCount: 0, latest: g.createdAt };
      entry.total += 1;
      if (g.type === 'resume') entry.resumeCount += 1;
      if (g.type === 'interview') entry.interviewCount += 1;
      if (new Date(g.createdAt) > new Date(entry.latest)) entry.latest = g.createdAt;
      grouped.set(g.user, entry);
    }
    return [...grouped.entries()]
      .map(([userId, stats]) => {
        const u = store.users.find(x => x._id === userId);
        return u ? { name: u.name, email: u.email, ...stats } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.total - a.total);
  };
}

let usingRealMongo = false;

test.before(async () => {
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI);
    await mongoose.connection.db.dropDatabase();
    usingRealMongo = true;
  } else {
    installInMemoryMongooseFallback();
  }
});

test.after(async () => {
  if (usingRealMongo) {
    await mongoose.disconnect();
  }
});

function apiReq(route, { method = 'GET', body, token, cookie } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? Buffer.from(JSON.stringify(body)) : null;
    const headers = { host: 'localhost:5000' };
    if (payload) {
      headers['content-type'] = 'application/json';
      headers['content-length'] = String(payload.length);
    }
    if (token) headers.authorization = `Bearer ${token}`;
    if (cookie) headers.cookie = cookie;

    const req = new Readable({
      read() {
        if (payload) this.push(payload);
        this.push(null);
      }
    });
    req.url = `/api${route}`;
    req.originalUrl = `/api${route}`;
    req.method = method;
    req.headers = headers;
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';
    req.socket = socket;
    req.connection = socket;

    const resHeaders = {};
    const chunks = [];
    const res = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        callback();
      }
    });
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (name, value) => { resHeaders[name.toLowerCase()] = value; };
    res.getHeader = name => resHeaders[name.toLowerCase()];
    res.getHeaders = () => ({ ...resHeaders });
    res.removeHeader = name => { delete resHeaders[name.toLowerCase()]; };
    res.hasHeader = name => name.toLowerCase() in resHeaders;
    res.writeHead = (code, hdrs = {}) => {
      res.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) res.setHeader(k, v);
      return res;
    };

    const origEnd = res.end.bind(res);
    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      origEnd(undefined, encoding, cb);
      const rawBody = Buffer.concat(chunks).toString('utf8');
      let parsed = {};
      try { parsed = rawBody ? JSON.parse(rawBody) : {}; } catch {}
      const rawSetCookie = resHeaders['set-cookie'];
      const setCookie = Array.isArray(rawSetCookie) ? rawSetCookie.join('; ') : (rawSetCookie || '');
      resolve({ status: res.statusCode, data: parsed, setCookie, headers: resHeaders });
    };

    app.handle(req, res, err => (err ? reject(err) : undefined));
  });
}

function extractRefreshCookie(setCookieHeader) {
  const match = setCookieHeader.match(/refreshToken=[^;]+/);
  return match ? match[0] : '';
}

test('full end-to-end API flow: health, auth, profile, generation, history, rate limit, and admin RBAC', async () => {
  const health = await apiReq('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');
  assert.equal(health.data.aiMode, 'demo');
  assert.equal(health.headers['x-content-type-options'], 'nosniff');

  const badEmail = await apiReq('/auth/register', {
    method: 'POST',
    body: { name: 'User', email: 'not-an-email', password: 'Password123' }
  });
  assert.equal(badEmail.status, 400);

  const shortPass = await apiReq('/auth/register', {
    method: 'POST',
    body: { name: 'User', email: 'valid@example.com', password: 'short' }
  });
  assert.equal(shortPass.status, 400);

  const adminReg = await apiReq('/auth/register', {
    method: 'POST',
    body: { name: 'Admin User', email: 'admin@example.com', password: 'Password123' }
  });
  assert.equal(adminReg.status, 201);
  assert.equal(adminReg.data.user.role, 'admin');
  const adminToken = adminReg.data.accessToken;

  const dupReg = await apiReq('/auth/register', {
    method: 'POST',
    body: { name: 'Another', email: 'ADMIN@example.com', password: 'Password123' }
  });
  assert.equal(dupReg.status, 409);

  const userReg = await apiReq('/auth/register', {
    method: 'POST',
    body: { name: 'Regular Student', email: 'student@example.com', password: 'Password123' }
  });
  assert.equal(userReg.status, 201);
  assert.equal(userReg.data.user.role, 'user');

  const badLogin = await apiReq('/auth/login', {
    method: 'POST',
    body: { email: 'student@example.com', password: 'WrongPassword' }
  });
  assert.equal(badLogin.status, 401);

  const loginRes = await apiReq('/auth/login', {
    method: 'POST',
    body: { email: 'student@example.com', password: 'Password123' }
  });
  assert.equal(loginRes.status, 200);
  let studentToken = loginRes.data.accessToken;
  const firstRefreshCookie = extractRefreshCookie(loginRes.setCookie);
  assert.ok(firstRefreshCookie.startsWith('refreshToken='));

  const refreshRes = await apiReq('/auth/refresh', {
    method: 'POST',
    cookie: firstRefreshCookie
  });
  assert.equal(refreshRes.status, 200);
  studentToken = refreshRes.data.accessToken;
  const secondRefreshCookie = extractRefreshCookie(refreshRes.setCookie);
  assert.ok(secondRefreshCookie && secondRefreshCookie !== firstRefreshCookie);

  const replayOldCookie = await apiReq('/auth/refresh', {
    method: 'POST',
    cookie: firstRefreshCookie
  });
  assert.equal(replayOldCookie.status, 401);

  const genBeforeProfile = await apiReq('/generations/resume', {
    method: 'POST',
    token: studentToken,
    body: {}
  });
  assert.equal(genBeforeProfile.status, 400);

  const missingRole = await apiReq('/profile', {
    method: 'PUT',
    token: studentToken,
    body: { education: 'BSc CS', skills: ['React'] }
  });
  assert.equal(missingRole.status, 400);

  const savedProfile = await apiReq('/profile', {
    method: 'PUT',
    token: studentToken,
    body: {
      education: 'BSc Computer Science',
      skills: ['React', 'Node.js', 'react', 'MongoDB'],
      experience: 'Built full-stack coursework projects.',
      targetRole: 'Full Stack Developer'
    }
  });
  assert.equal(savedProfile.status, 200);
  assert.deepEqual(savedProfile.data.profile.skills, ['React', 'Node.js', 'MongoDB']);

  const fetchedProfile = await apiReq('/profile', { token: studentToken });
  assert.equal(fetchedProfile.status, 200);
  assert.equal(fetchedProfile.data.profile.targetRole, 'Full Stack Developer');

  const resumeGen = await apiReq('/generations/resume', {
    method: 'POST',
    token: studentToken,
    body: {}
  });
  assert.equal(resumeGen.status, 201);
  assert.equal(resumeGen.data.generation.type, 'resume');
  assert.equal(resumeGen.data.generation.mode, 'demo');
  assert.ok(resumeGen.data.generation.content.summary);

  const interviewGen = await apiReq('/generations/interview', {
    method: 'POST',
    token: studentToken,
    body: { targetRole: 'Backend Engineer' }
  });
  assert.equal(interviewGen.status, 201);
  assert.equal(interviewGen.data.generation.targetRole, 'Backend Engineer');
  assert.equal(interviewGen.data.generation.content.length, 6);

  const thirdGen = await apiReq('/generations/resume', {
    method: 'POST',
    token: studentToken,
    body: {}
  });
  assert.equal(thirdGen.status, 201);

  const fourthGen = await apiReq('/generations/resume', {
    method: 'POST',
    token: studentToken,
    body: {}
  });
  assert.equal(fourthGen.status, 429);

  const historyAll = await apiReq('/generations', { token: studentToken });
  assert.equal(historyAll.status, 200);
  assert.equal(historyAll.data.generations.length, 3);

  const historyResume = await apiReq('/generations?type=resume', { token: studentToken });
  assert.equal(historyResume.status, 200);
  assert.equal(historyResume.data.generations.length, 2);

  const targetId = thirdGen.data.generation._id;
  const unauthorizedDelete = await apiReq(`/generations/${targetId}`, {
    method: 'DELETE',
    token: adminToken
  });
  assert.equal(unauthorizedDelete.status, 404);

  const ownerDelete = await apiReq(`/generations/${targetId}`, {
    method: 'DELETE',
    token: studentToken
  });
  assert.equal(ownerDelete.status, 200);

  const studentAdminAccess = await apiReq('/admin/usage', { token: studentToken });
  assert.equal(studentAdminAccess.status, 403);

  const adminUsage = await apiReq('/admin/usage', { token: adminToken });
  assert.equal(adminUsage.status, 200);
  assert.equal(adminUsage.data.summary.totalGenerations, 2);
  assert.equal(adminUsage.data.summary.resumeCount, 1);
  assert.equal(adminUsage.data.summary.interviewCount, 1);
  assert.equal(adminUsage.data.summary.totalUsers, 2);
  assert.equal(adminUsage.data.summary.totalProfiles, 1);
  assert.equal(adminUsage.data.byUser.length, 1);
  assert.equal(adminUsage.data.byUser[0].email, 'student@example.com');

  const logoutRes = await apiReq('/auth/logout', {
    method: 'POST',
    cookie: secondRefreshCookie
  });
  assert.equal(logoutRes.status, 200);

  const afterLogoutRefresh = await apiReq('/auth/refresh', {
    method: 'POST',
    cookie: secondRefreshCookie
  });
  assert.equal(afterLogoutRefresh.status, 401);
});
