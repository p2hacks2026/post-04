#!/usr/bin/env node
import { spawn } from 'node:child_process'; //外部コマンドを立ち上げるための機能

const gitArgs = process.argv.slice(2);
/*
slice(2) で3番目以降だけを切り出し
例：dgit commit -m "fix"
[0]: node の実行パス
[1]: dgit（dist/index.js）のファイルパス
[2] 以降: ['commit', '-m', 'fix'] ← ここだけが gitArgs に入る
*/
const gitProcess = spawn('git', gitArgs, { stdio: 'inherit' }); // git コマンドを立ち上げる。stdio: 'inherit' で標準入出力を継承することで、git の出力がそのままターミナルに表示されるようになる

gitProcess.on('close', (exitCode) => {
  // git コマンドが終了したときの処理
  process.exitCode = exitCode !== null && exitCode >= 0 ? exitCode : 1;
});

gitProcess.on('error', (error) => {
  //エラーが発生したときの処理
  console.error(`dgit: Git を起動できません: ${error.message}`);
  process.exitCode = 1;
});
