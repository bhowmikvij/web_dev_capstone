import test from 'node:test';
import assert from 'node:assert/strict';
import { formatGenerationText } from '../src/utils/formatGeneration.js';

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
