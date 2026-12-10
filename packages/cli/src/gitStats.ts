import type { GitOperationStats } from '@dgit/shared';
import { execFileSync } from 'node:child_process';

const COMMIT_WINDOW_HOURS = 24;

const CODE_FILE_EXTENSIONS = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.py',
  '.pyi',
  '.java',
  '.kt',
  '.kts',
  '.scala',
  '.groovy',
  '.go',
  '.rs',
  '.c',
  '.h',
  '.cc',
  '.cpp',
  '.cxx',
  '.hpp',
  '.cs',
  '.fs',
  '.rb',
  '.php',
  '.swift',
  '.dart',
  '.sh',
  '.bash',
  '.zsh',
  '.ps1',
  '.sql',
  '.r',
  '.jl',
  '.lua',
  '.ex',
  '.exs',
  '.erl',
  '.hrl',
  '.hs',
  '.clj',
  '.cljs',
  '.vue',
  '.svelte',
  '.astro',
  '.html',
  '.htm',
  '.css',
  '.scss',
  '.sass',
  '.less',
  '.ino',
  '.asm',
  '.proto',
  '.graphql',
  '.tf',
] as const;

const CODE_FILE_NAMES = [
  'dockerfile',
  'makefile',
  'cmakelists.txt',
  'jenkinsfile',
  'gemfile',
  'rakefile',
] as const;

function isNumstatValue(value: string): boolean {
  return /^\d+$|^-$/.test(value);
}

export function parseNumstat(output: string): GitOperationStats {
  // 集計結果の初期値を用意
  const stats: GitOperationStats = {
    linesAdded: 0,
    linesDeleted: 0,
    filesChanged: 0,
  };

  // 出力を改行ごとに分割して1ファイルずつ処理
  for (const line of output.split('\n')) {
    // 末尾などの空行はスキップ
    if (!line) continue;

    // タブ区切り（追加行数 \t 削除行数 \t ファイルパス）を分解
    const [addedText, deletedText, filePath] = line.replace(/\r$/, '').split('\t');
    // 想定外のフォーマット行は除外
    if (filePath === undefined) continue;

    if (!isNumstatValue(addedText) || !isNumstatValue(deletedText)) continue;

    //カウントするファイルの判別
    const normalizedPath = filePath.toLowerCase();
    const fileName = normalizedPath.split('/').at(-1) ?? '';
    const hasCodeExtension = CODE_FILE_EXTENSIONS.some((extension) => fileName.endsWith(extension));
    const hasCodeFileName = CODE_FILE_NAMES.some((name) => fileName === name);
    const isCodeFile = hasCodeExtension || hasCodeFileName;
    if (!isCodeFile) continue;

    // 変更されたファイル数をカウント
    stats.filesChanged += 1;

    // 文字列を数値に変換して加算（画像などのバイナリファイルは "-" で NaN になるため除外）
    const added = Number(addedText);
    const deleted = Number(deletedText);
    if (Number.isFinite(added)) stats.linesAdded += added;
    if (Number.isFinite(deleted)) stats.linesDeleted += deleted;
  }

  return stats;
}

export function readLatestCommitStats(): GitOperationStats {
  //git show の取得に失敗しても，空の集計値を返す
  try {
    const output = execFileSync('git', ['show', '--format=', '--numstat', 'HEAD'], {
      encoding: 'utf8',
    });
    return parseNumstat(output);
  } catch {
    return parseNumstat('');
  }
}

// 指定した直近時間（COMMIT_WINDOW_HOURS）内に，現在の Git ユーザーが行ったコミット数を返す
export function countRecentCommits(): number {
  try {
    //現在のリポジトリからコミッターのメアド取得
    const authorEmail = execFileSync('git', ['config', 'user.email'], {
      encoding: 'utf8',
    }).trim();

    if (!authorEmail) return 0; //メアドが未設定なら何もできないので0を返す

    // 全ブランチ（--all）から直近 COMMIT_WINDOW_HOURS 時間分のコミット作成者メール（%ae）を1行ずつ取得する
    const output = execFileSync(
      'git',
      ['log', '--all', `--since=${COMMIT_WINDOW_HOURS} hours ago`, '--format=%ae'],
      { encoding: 'utf8' },
    );
    // 改行で分割し、自分のメールアドレスと完全一致する行だけを数えて返す
    return output.split('\n').filter((email) => email === authorEmail).length;
  } catch {
    return 0;
  }
}

//最新のコミットメッセージを適用する
export function readLatestCommitMessage(): string | undefined {
  try {
    const message = execFileSync('git', ['log', '-1', '--format=%B', 'HEAD'], {
      encoding: 'utf8',
    }).trim();

    return message || undefined;
  } catch {
    return undefined;
  }
}

//ブランチ名を取得する
export function readCurrentBranchName(): string | undefined {
  try {
    const branchName = execFileSync('git', ['branch', '--show-current'], {
      encoding: 'utf8',
    }).trim();

    return branchName || undefined;
  } catch {
    return undefined;
  }
}

//コミットが実際に作成されたか判定
export function readHeadHash(): string | undefined {
  try {
    const hash = execFileSync('git', ['rev-parse', '--verify', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    return hash || undefined;
  } catch {
    return undefined;
  }
}

// サブフォルダで dgit を使っても push 先を特定できるよう、リポジトリのルートを取得する。
export function readRepositoryPath(): string | undefined {
  try {
    const repositoryPath = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    return repositoryPath || undefined;
  } catch {
    // 統計情報の取得失敗で、実行済みの Git コマンドの結果を変えない。
    return undefined;
  }
}
