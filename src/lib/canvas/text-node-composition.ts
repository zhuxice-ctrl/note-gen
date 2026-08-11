/**
 * 文本节点 IME 组合状态提交判定。
 *
 * 组合（输入法候选）期间不提交候选文本；候选确认或非组合输入后，
 * 仅当值与上次提交值不同才提交，避免重复写入与多余的高度测量。
 */
export function shouldCommitTextNodeValue(input: {
  value: string
  lastCommittedValue: string
  isComposing: boolean
}): boolean {
  return !input.isComposing && input.value !== input.lastCommittedValue
}
