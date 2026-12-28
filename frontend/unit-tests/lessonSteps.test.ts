/// <reference types="node" />

import assert from 'node:assert/strict';
import test from 'node:test';

import { splitLesson } from '../src/lib/lessonSteps.ts';

test('starts a step at each heading and drops the dividers between them', () => {
  assert.deepEqual(splitLesson('# Title\n\nHello.\n\n---\n\n## Learn\n\n- one\n\n### Deep\r\n\r\nMore.'), [
    '# Title\n\nHello.',
    '## Learn\n\n- one',
    '### Deep\n\nMore.',
  ]);
});

test('a heading with nothing under it joins the step after it', () => {
  assert.deepEqual(splitLesson('## Step-by-Step\n\n### Step 1\n\nGo.'), ['## Step-by-Step\n\n### Step 1\n\nGo.']);
});

test('a comment inside a code block is not a heading', () => {
  const code = '## Run it\n\n```bash\n# install\nnpm i\n---\n```';
  assert.deepEqual(splitLesson(code), [code]);
});

test('handles a lesson with no headings, and an empty one', () => {
  assert.deepEqual(splitLesson('Just words.'), ['Just words.']);
  assert.deepEqual(splitLesson('  \n'), []);
});
