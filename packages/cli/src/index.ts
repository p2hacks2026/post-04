#!/usr/bin/env node
import { spawn } from 'node:child_process'; //外部コマンドを立ち上げるための機能
import type { GitCommandEvent } from '@dgit/shared'; // GitCommandEvent 型をインポートすることで、Git コマンドのイベントデータの型情報を利用できるようにする
import { sendEffectEvent } from './sendEffectEvent.js'; //通信処理をインポート
import {
  countRecentCommits,
  readCurrentBranchName,
  readLatestCommitMessage,
  readLatestCommitStats,
  readHeadHash,
  readRepositoryPath,
} from './gitStats.js';

const gitArgs = process.argv.slice(2);
/*
slice(2) で3番目以降だけを切り出し
例：dgit commit -m "fix"
[0]: node の実行パス
[1]: dgit（dist/index.js）のファイルパス
[2] 以降: ['commit', '-m', 'fix'] ← ここだけが gitArgs に入る
*/

const firstArg = gitArgs[0];
const isPullRequestCreate = firstArg === 'pr' && gitArgs[1] === 'create';
let subcommand: GitCommandEvent['subcommand'] = isPullRequestCreate ? 'pr' : 'other'; //subcommandにprでないならotherを入れる

switch (firstArg) {
  //リスト内のコマンドを使った場合はotherから変更
  case 'init':
  case 'add':
  case 'push':
  case 'commit':
  case 'pull':
  case 'merge':
  case 'checkout':
  case 'switch':
  case 'status':
    subcommand = firstArg;
    break;
}

const headBeforeCommit = subcommand === 'commit' ? readHeadHash() : undefined;

const commandName = isPullRequestCreate ? 'gh' : 'git';
const commandProcess = spawn(commandName, gitArgs, { stdio: 'inherit' }); // gitまたはghを立ち上げる。stdio: 'inherit' で標準入出力を継承することで、git の出力がそのままターミナルに表示されるようになる

commandProcess.on('close', (exitCode) => {
  // git コマンドが終了したときの処理

  // dry-run では終了コードが 0 でも HEAD は変わらないため、実行前後のハッシュを比べる。
  const headAfterCommit = subcommand === 'commit' && exitCode === 0 ? readHeadHash() : undefined;

  const hasCreatedCommit =
    subcommand === 'commit' &&
    exitCode === 0 &&
    headAfterCommit !== undefined &&
    headAfterCommit !== headBeforeCommit;

  // 実際にコミットを作成したときだけ変更行数などを取得する。
  const stats = hasCreatedCommit
    ? {
        ...readLatestCommitStats(),
        recentCommitCount: countRecentCommits(),
        commitMessage: readLatestCommitMessage(),
      }
    : { linesAdded: 0, linesDeleted: 0, filesChanged: 0 };

  // エフェクト側へ送信する Git コマンド実行イベントを組み立てる
  const commandEvent: GitCommandEvent = {
    subcommand,
    success: exitCode === 0,
    stats: { ...stats, branchName: readCurrentBranchName() },
    hasCreatedCommit: subcommand === 'commit' ? hasCreatedCommit : undefined,
    // ボタンから push する際に、元のリポジトリとコミットを特定するための情報。
    repositoryPath: hasCreatedCommit ? readRepositoryPath() : undefined,
    commitHash: hasCreatedCommit ? headAfterCommit : undefined,
  };

  sendEffectEvent(commandEvent); //gitが終了した後にイベントを送信
  process.exitCode = exitCode !== null && exitCode >= 0 ? exitCode : 1;
  //0が正常な終了
  // 本家 git の終了コードを引き継ぎ、シグナル中断（null）時は異常終了（1）扱いにする
});

commandProcess.on('error', (error) => {
  //エラーが発生したときの処理
  console.error(`dgit: ${commandName} を起動できません: ${error.message}`);
  process.exitCode = 1;
});
