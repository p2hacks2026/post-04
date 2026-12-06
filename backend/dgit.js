#!/usr/bin/env node
// dgit: git と同じ使い方で動くラッパー。
// dgit commit が成功したら、そのプロジェクトの場所を ~/.dgit/last_repo に保存する。
// 物理ボタン（push_button.js）はこのファイルを読んで、そこで git push する。
//
// 使い方（backend フォルダで一度だけ npm link すると、どこでも dgit が使える）:
//   dgit add .
//   dgit commit -m "ログイン画面を作った"
//   dgit status   ← commit 以外は普通の git と同じ（保存はしない）

import { spawnSync } from 'node:child_process'
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const DIR = process.env.DGIT_HOME || join(homedir(), '.dgit')
const STATE = join(DIR, 'last_repo')

// git を実行して出力を返す（失敗したら null）
function gitOutput(args) {
  const r = spawnSync('git', args, { encoding: 'utf8' })
  return r.status === 0 ? r.stdout.trim() : null
}

// 書きかけのファイルを読まれないよう、一時ファイルに書いてから一気に置き換える
function saveRepo(root) {
  mkdirSync(DIR, { recursive: true })
  const tmp = `${STATE}.${process.pid}.tmp`
  writeFileSync(tmp, root, 'utf8')
  renameSync(tmp, STATE)
}

const args = process.argv.slice(2)
const isCommit = args[0] === 'commit'
const before = isCommit ? gitOutput(['rev-parse', '--verify', '-q', 'HEAD']) : null

const result = spawnSync('git', args, { stdio: 'inherit' })
if (result.error) {
  console.error(`git を実行できません: ${result.error.message}`)
  process.exit(1)
}
const code = result.status ?? 1

if (code === 0 && isCommit) {
  const after = gitOutput(['rev-parse', '--verify', '-q', 'HEAD'])
  const root = gitOutput(['rev-parse', '--show-toplevel'])
  if (root && after && after !== before) {
    // 本当にコミットが増えたときだけ保存（--dry-run などは除く）
    saveRepo(root)
    console.log(`🎉 commit 完了！ ボタンを押すとここを push します → ${root}`)
  }
}
process.exit(code)
