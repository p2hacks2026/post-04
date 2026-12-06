// 物理ボタンが押されたら、最後に dgit を使ったリポジトリで git push する（push_button.py の Node.js 版）
//
// 使い方:
//   npm install
//   npm run list                              # 使えるポートを表示
//   npm start -- /dev/cu.usbmodem1101         # Mac
//   npm start -- COM3                         # Windows
//   npm run simulate                          # ボタンが無くても Enter キーで試せる
//   npm start -- PORT --repo ~/work/myapp     # push 先を固定する
//
// Arduino → PC : "ON"（ボタンが押された）
// PC → Arduino : "BUSY"（push 中） / "OK"（成功） / "ERR"（失敗）

import { spawn } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import readline from 'node:readline'

const BAUD = 115200
const COOLDOWN_MS = 3000 // 実行後、連続入力を無視する時間
const COMMAND = ['push', '-u', 'origin', 'HEAD'] // 今のブランチを push（新しいブランチでも OK）
const STATE = join(process.env.DGIT_HOME || join(homedir(), '.dgit'), 'last_repo')

function parseArgs(argv) {
  const opts = { port: null, repo: null, simulate: false, list: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--simulate') opts.simulate = true
    else if (a === '--list') opts.list = true
    else if (a === '--repo') opts.repo = argv[++i]
    else if (!a.startsWith('-')) opts.port = a
  }
  return opts
}

function expandHome(p) {
  return p.startsWith('~') ? join(homedir(), p.slice(1)) : p
}

function isDir(p) {
  try {
    return statSync(p).isDirectory()
  } catch {
    return false
  }
}

// push するリポジトリ: --repo 指定 > ~/.dgit/last_repo
function targetRepo(fixed) {
  if (fixed) {
    const p = resolve(expandHome(fixed))
    return isDir(p) ? p : null
  }
  if (!existsSync(STATE)) return null
  const repo = readFileSync(STATE, 'utf8').trim()
  return repo && isDir(repo) ? repo : null
}

function runGit(args, cwd) {
  return new Promise((done) => {
    const child = spawn('git', args, { cwd, stdio: 'inherit' })
    child.on('error', (e) => {
      console.error(`git を実行できません: ${e.message}`)
      done(1)
    })
    child.on('close', (code) => done(code ?? 1))
  })
}

async function push(fixedRepo) {
  const repo = targetRepo(fixedRepo)
  if (!repo) {
    console.log('push するリポジトリが分かりません。先に dgit を使うか、--repo で指定してください')
    return false
  }
  console.log(`\n🔴 ボタンが押されました → ${repo} で git ${COMMAND.join(' ')}`)
  const code = await runGit(COMMAND, repo)
  console.log(code === 0 ? '成功！' : `失敗…（終了コード ${code}）`)
  return code === 0
}

// ボタン入力 → push を、実行中・クールダウン中の連打を無視しながら回す
function makeHandler(fixedRepo, send) {
  let busy = false
  let lastRun = 0
  return async () => {
    if (busy || Date.now() - lastRun < COOLDOWN_MS) {
      console.log('連続入力のため無視しました')
      return
    }
    busy = true
    send('BUSY')
    const ok = await push(fixedRepo)
    send(ok ? 'OK' : 'ERR')
    lastRun = Date.now() // 実行が終わってからクールダウン開始
    busy = false
  }
}

async function listPorts() {
  const { SerialPort } = await import('serialport')
  const ports = await SerialPort.list()
  if (ports.length === 0) console.log('ポートが見つかりません（Arduino が繋がっているか確認してください）')
  for (const p of ports) console.log(`${p.path}\t${p.manufacturer ?? ''}`)
}

async function serveSerial(path, fixedRepo) {
  const { SerialPort, ReadlineParser } = await import('serialport')
  const port = new SerialPort({ path, baudRate: BAUD, autoOpen: false })
  const parser = port.pipe(new ReadlineParser({ delimiter: '\n' }))
  const send = (msg) => port.isOpen && port.write(`${msg}\n`)
  const onPress = makeHandler(fixedRepo, send)

  port.open((err) => {
    if (err) {
      console.error(`ポート ${path} を開けません: ${err.message}`)
      process.exit(1)
    }
    console.log(`${path} で待機中（Ctrl+C で終了）。push 先: ${targetRepo(fixedRepo) ?? '未設定'}`)
  })
  parser.on('data', (line) => {
    if (line.trim() === 'ON') onPress()
  })
  port.on('close', () => {
    console.error('ポートが閉じました（USB が抜けた？）')
    process.exit(1)
  })
  port.on('error', (e) => console.error(`シリアルエラー: ${e.message}`))
}

function serveSimulate(fixedRepo) {
  console.log(`シミュレーションモード: Enter でボタンを押したことにします（Ctrl+C で終了）。push 先: ${targetRepo(fixedRepo) ?? '未設定'}`)
  const onPress = makeHandler(fixedRepo, (msg) => console.log(`→ Arduino へ: ${msg}`))
  const rl = readline.createInterface({ input: process.stdin })
  rl.on('line', onPress)
}

const opts = parseArgs(process.argv.slice(2))
process.on('SIGINT', () => {
  console.log('\n終了しました')
  process.exit(0)
})
if (opts.list) await listPorts()
else if (opts.simulate) serveSimulate(opts.repo)
else if (opts.port) await serveSerial(opts.port, opts.repo)
else console.log('使い方: npm start -- <ポート> [--repo <パス>] / npm run simulate / npm run list')
