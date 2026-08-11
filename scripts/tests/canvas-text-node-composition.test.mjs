import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { shouldCommitTextNodeValue } from '../../src/lib/canvas/text-node-composition.ts'

test('composition values and duplicate finalized values are not committed', () => {
  assert.equal(shouldCommitTextNodeValue({ value: 'ni', lastCommittedValue: '' , isComposing: true }), false)
  assert.equal(shouldCommitTextNodeValue({ value: '你', lastCommittedValue: '你', isComposing: false }), false)
  assert.equal(shouldCommitTextNodeValue({ value: '你', lastCommittedValue: '' , isComposing: false }), true)
})

test('a changed blur draft remains committable after composition state is cleared', () => {
  assert.equal(shouldCommitTextNodeValue({ value: '你好', lastCommittedValue: '你', isComposing: false }), true)
})

test('text node isolates IME composition, removes its placeholder, and defers measurement', async () => {
  const renderer = await readFile(new URL('../../src/app/core/main/canvas/nodes/canvas-nodes.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(renderer, /placeholder="输入内容…"/)
  assert.match(renderer, /onCompositionStart/)
  assert.match(renderer, /onCompositionEnd/)
  assert.match(renderer, /isComposingRef\.current/)
  assert.match(renderer, /if \(isComposingRef\.current\) return/)
  assert.match(renderer, /event\.nativeEvent\.isComposing/)
})
