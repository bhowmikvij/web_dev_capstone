import test from 'node:test';
import assert from 'node:assert/strict';
import { demoGeneration, generateWithAI } from '../src/services/aiService.js';

test('demoGeneration tailors resume content to profile skills and targetRole', () => {
  const result = demoGeneration(
    'resume',
    {
      education: 'B.Tech Computer Science',
      skills: ['React', 'Node.js', 'MongoDB', 'Docker'],
      experience: 'Built a real-time analytics dashboard. Improved query latency by 40%.'
    },
    'Full Stack Engineer'
  );

  assert.equal(typeof result.summary, 'string');
  assert.match(result.summary, /Full Stack Engineer/);
  assert.match(result.summary, /React/);
  assert.ok(Array.isArray(result.bullets));
  assert.ok(result.bullets.length >= 3);
});

test('demoGeneration tailors interview questions to top skills', () => {
  const questions = demoGeneration(
    'interview',
    {
      education: 'BSc CS',
      skills: ['TypeScript', 'PostgreSQL'],
      experience: 'Developed REST APIs.'
    },
    'Backend Developer'
  );

  assert.equal(Array.isArray(questions), true);
  assert.equal(questions.length, 6);
  for (const item of questions) {
    assert.equal(typeof item.question, 'string');
    assert.equal(typeof item.whatToCover, 'string');
    assert.ok(item.question.length > 10);
    assert.ok(item.whatToCover.length > 10);
  }
  assert.ok(questions.some(q => q.question.includes('TypeScript')));
});

test('generateWithAI falls back to demo mode when API key is missing', async () => {
  const prevKey = process.env.ANTHROPIC_API_KEY;
  const prevProvider = process.env.AI_PROVIDER;
  process.env.ANTHROPIC_API_KEY = '';
  process.env.AI_PROVIDER = 'anthropic';

  try {
    const out = await generateWithAI({
      kind: 'resume',
      profile: { education: 'BCA', skills: ['Python'], experience: '' },
      targetRole: 'Python Developer'
    });
    assert.equal(out.isDemo, true);
    assert.equal(out.provider, 'demo');
    assert.equal(typeof out.content.summary, 'string');
  } finally {
    process.env.ANTHROPIC_API_KEY = prevKey;
    process.env.AI_PROVIDER = prevProvider;
  }
});

test('generateWithAI rejects unsupported AI_PROVIDER', async () => {
  const prevProvider = process.env.AI_PROVIDER;
  process.env.AI_PROVIDER = 'unknown_provider';
  try {
    await assert.rejects(
      () => generateWithAI({ kind: 'resume', profile: {}, targetRole: 'Engineer' }),
      /Unsupported AI_PROVIDER/
    );
  } finally {
    process.env.AI_PROVIDER = prevProvider;
  }
});
