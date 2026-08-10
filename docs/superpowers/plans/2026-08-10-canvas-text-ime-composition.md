# 画布文本节点中文输入修复 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 删除文本节点占位提示，并让中文输入法候选文本只在确认后保存和参与高度测量。

**Architecture:** `TextCanvasNode` 保持受控 `textarea`，在编辑期间以本地草稿显示内容。组合状态、取消状态和最后一次提交值放在 ref 中：组合时不更新 React Flow 节点，候选确认和非组合输入共用去重提交路径；`ResizeObserver` 的发布回调以组合 ref 为守护。一个小型纯函数封装“是否需要提交”的规则，使事件时序可以通过 Node 测试稳定验证。

**Tech Stack:** React 19、TypeScript、React Flow、Node.js 内置测试运行器。

---

## 文件结构

- 新建 `src/lib/canvas/text-node-composition.ts`：仅包含文本节点值的组合状态提交判定，避免 UI 事件时序逻辑无法单测。
- 修改 `src/app/core/main/canvas/nodes/canvas-nodes.tsx`：维护草稿与 IME ref，移除占位符，守护尺寸发布。
- 新建 `scripts/tests/canvas-text-node-composition.test.mjs`：验证纯函数和关键的组件源码约束。
- 修改 `scripts/tests/canvas-text-node-sizing.test.mjs`：确认测量发布读取组合状态守护。

### Task 1: 为提交去重规则建立测试与纯函数

**Files:**

- Create: `src/lib/canvas/text-node-composition.ts`
- Create: `scripts/tests/canvas-text-node-composition.test.mjs`

- [ ] **Step 1: 写入失败测试**

在 `scripts/tests/canvas-text-node-composition.test.mjs` 中写入：

```js
import assert from 'node:assert/strict'
import test from 'node:test'
import { shouldCommitTextNodeValue } from '../../src/lib/canvas/text-node-composition.ts'

test('composition values and duplicate finalized values are not committed', () => {
  assert.equal(shouldCommitTextNodeValue({ value: 'ni', lastCommittedValue: '', isComposing: true }), false)
  assert.equal(shouldCommitTextNodeValue({ value: '你', lastCommittedValue: '你', isComposing: false }), false)
  assert.equal(shouldCommitTextNodeValue({ value: '你', lastCommittedValue: '', isComposing: false }), true)
})

test('a changed blur draft remains committable after composition state is cleared', () => {
  assert.equal(shouldCommitTextNodeValue({ value: '你好', lastCommittedValue: '你', isComposing: false }), true)
})
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --experimental-strip-types --test scripts/tests/canvas-text-node-composition.test.mjs`  
Expected: FAIL，错误包含 `text-node-composition` 模块不存在。

- [ ] **Step 3: 实现最小纯函数**

在 `src/lib/canvas/text-node-composition.ts` 中写入：

```ts
export function shouldCommitTextNodeValue(input: {
  value: string
  lastCommittedValue: string
  isComposing: boolean
}): boolean {
  return !input.isComposing && input.value !== input.lastCommittedValue
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --experimental-strip-types --test scripts/tests/canvas-text-node-composition.test.mjs`  
Expected: PASS，2 个子测试全部通过。

- [ ] **Step 5: 提交测试与纯函数**

```powershell
git add -- src/lib/canvas/text-node-composition.ts scripts/tests/canvas-text-node-composition.test.mjs
git commit -m "test(canvas): cover text IME commit rules"
```

### Task 2: 让文本节点隔离候选草稿并守护尺寸测量

**Files:**

- Modify: `src/app/core/main/canvas/nodes/canvas-nodes.tsx:1,183-315`
- Modify: `scripts/tests/canvas-text-node-composition.test.mjs`
- Modify: `scripts/tests/canvas-text-node-sizing.test.mjs:46-58`

- [ ] **Step 1: 扩展组件契约测试**

将下列测试加入 `scripts/tests/canvas-text-node-composition.test.mjs`：

```js
import { readFile } from 'node:fs/promises'

test('text node isolates IME composition, removes its placeholder, and defers measurement', async () => {
  const renderer = await readFile(new URL('../../src/app/core/main/canvas/nodes/canvas-nodes.tsx', import.meta.url), 'utf8')
  assert.doesNotMatch(renderer, /placeholder="输入内容…"/)
  assert.match(renderer, /onCompositionStart/)
  assert.match(renderer, /onCompositionEnd/)
  assert.match(renderer, /isComposingRef\.current/) 
  assert.match(renderer, /if \(isComposingRef\.current\) return/)
  assert.match(renderer, /event\.nativeEvent\.isComposing/) 
})
```

将 `scripts/tests/canvas-text-node-sizing.test.mjs` 最后一项补充为：

```js
assert.match(renderer, /if \(isComposingRef\.current\) return/)
```

- [ ] **Step 2: 运行扩展测试确认失败**

Run: `node --experimental-strip-types --test scripts/tests/canvas-text-node-composition.test.mjs scripts/tests/canvas-text-node-sizing.test.mjs`  
Expected: FAIL，原因是文本节点仍含占位符，且尚无组合事件和测量守护。

- [ ] **Step 3: 以最小改动实现草稿生命周期**

在 `TextCanvasNode` 中导入 `useCallback` 与 `shouldCommitTextNodeValue`，并加入以下状态及提交函数：

```tsx
const [editing, setEditing] = useState(false)
const [draft, setDraft] = useState(data.label || '')
const isComposingRef = useRef(false)
const cancelEditingRef = useRef(false)
const lastCommittedValueRef = useRef(data.label || '')

const commitLabel = useCallback((value: string) => {
  if (!shouldCommitTextNodeValue({
    value,
    lastCommittedValue: lastCommittedValueRef.current,
    isComposing: isComposingRef.current,
  })) return
  lastCommittedValueRef.current = value
  updateNodeData(id, { label: value })
}, [id, updateNodeData])

useEffect(() => {
  if (editing) return
  const label = data.label || ''
  setDraft(label)
  lastCommittedValueRef.current = label
}, [data.label, editing])
```

将 `textarea` 的 `value` 改为 `editing ? draft : data.label || ''`，移除 `placeholder` 和 `placeholder:text-muted-foreground`。在 `onFocus` 中重置取消标志、组合标志和草稿；在 `onChange` 中总是更新草稿，随后调用 `commitLabel`。添加如下组合与失焦处理：

```tsx
onCompositionStart={() => { isComposingRef.current = true }}
onCompositionEnd={event => {
  isComposingRef.current = false
  setDraft(event.currentTarget.value)
  commitLabel(event.currentTarget.value)
}}
onBlur={event => {
  const cancelled = cancelEditingRef.current
  cancelEditingRef.current = false
  isComposingRef.current = false
  if (!cancelled) commitLabel(event.currentTarget.value)
  setEditing(false)
}}
```

在 Escape 的现有 `onKeyDown` 分支顶部加入：

```tsx
if (event.nativeEvent.isComposing) return
cancelEditingRef.current = true
isComposingRef.current = false
setDraft(data.label || '')
```

这样第一次 Escape 会交给输入法取消候选；第二次 Escape 才退出编辑。粘贴处理在计算 `result` 后同步 `setDraft(result.value)` 并调用 `commitLabel(result.value)`，替换直接的 `updateNodeData` 调用。

- [ ] **Step 4: 守护布局测量**

在 `useLayoutEffect` 内 `publish` 的第一行加入：

```tsx
if (isComposingRef.current) return
```

将 `editing` 与 `draft` 加入该 effect 的依赖数组，保证非组合草稿变化和退出编辑均重新建立正确的测量观察；组合期间回调则由上述守护跳过。

- [ ] **Step 5: 运行聚焦测试确认通过**

Run: `node --experimental-strip-types --test scripts/tests/canvas-text-node-composition.test.mjs scripts/tests/canvas-text-node-sizing.test.mjs`  
Expected: PASS，所有组合提交、占位移除和尺寸守护断言通过。

- [ ] **Step 6: 提交组件修复**

```powershell
git add -- src/app/core/main/canvas/nodes/canvas-nodes.tsx scripts/tests/canvas-text-node-composition.test.mjs scripts/tests/canvas-text-node-sizing.test.mjs
git commit -m "fix(canvas): isolate Chinese IME text composition"
```

### Task 3: 回归验证与 ADworkflo 收尾

**Files:**

- Modify: `.adworkflow/impact_report.json`
- Modify: `.adworkflow/worker_state.json`
- Modify: `.adworkflow/verification_result.json`
- Modify: `.adworkflow/review_findings.json`

- [ ] **Step 1: 运行完整画布回归测试**

Run: `node --experimental-strip-types --test scripts/tests/canvas-*.test.mjs`  
Expected: PASS，所有画布测试通过。

- [ ] **Step 2: 运行 TypeScript 检查**

Run: `node node_modules/typescript/bin/tsc --noEmit`  
Expected: PASS，退出码为 0。

- [ ] **Step 3: 运行差异与影响检查**

Run: `git diff --check HEAD~2..HEAD; git diff --check`  
Expected: PASS，无空白错误；生产影响仅限文本节点输入、尺寸测量和其测试契约。

- [ ] **Step 4: 记录独立审查与验证结果**

将任务 ID、修改文件、测试命令及其结果写入四个 ADworkflo 文件。`impact_report.json` 的状态为 `passed`，并明确未影响其他节点类型或手动调整规则；`review_findings.json` 应记录 IME 组合、blur、Escape 和 `ResizeObserver` 守护均已复核。

- [ ] **Step 5: 提交验证记录**

```powershell
git add -- .adworkflow/impact_report.json .adworkflow/worker_state.json .adworkflow/verification_result.json .adworkflow/review_findings.json
git commit -m "docs(canvas): record IME fix verification"
```
