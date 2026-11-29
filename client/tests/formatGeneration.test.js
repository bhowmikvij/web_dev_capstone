import test from 'node:test';
import assert from 'node:assert/strict';
import { formatGenerationText } from '../src/utils/formatGeneration.js';
import { buildApiUrl } from '../src/api.js';

test('formatGenerationText formats resume output as markdown', () => {
  const text = formatGenerationText('resume', 'Full Stack Developer', {
    summary: 'Experienced MERN developer.',
    bullets: ['Built REST APIs', 'Designed MongoDB schemas']
  });

  assert.match(text, /# Resume Content — Full Stack Developer/);
  assert.match(text, /## Professional Summary/);
  assert.match(text, /Experienced MERN developer\./);
  assert.match(text, /- Built REST APIs/);
  assert.match(text, /- Designed MongoDB schemas/);
});

test('formatGenerationText formats interview output as numbered list', () => {
  const text = formatGenerationText('interview', 'Backend Engineer', [
    { question: 'How do indexes work?', whatToCover: 'B-trees and query plans.' }
  ]);

  assert.match(text, /# Interview Practice Questions — Backend Engineer/);
  assert.match(text, /1\. How do indexes work\?/);
  assert.match(text, /What to cover: B-trees and query plans\./);
});

test('buildApiUrl routes production calls through /api/index and preserves query params', () => {
  assert.equal(
    buildApiUrl('/auth/login', { prod: true, explicitBase: '' }),
    '/api/index?__path=auth%2Flogin'
  );
  assert.equal(
    buildApiUrl('/generations?type=resume', { prod: true, explicitBase: '' }),
    '/api/index?type=resume&__path=generations'
  );
  assert.equal(
    buildApiUrl('/auth/login', { prod: false, explicitBase: '' }),
    'http://localhost:5000/api/auth/login'
  );
});
