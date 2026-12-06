"""dgit: gitと同じ使い方で動き、成功したら作業中のリポジトリの場所を記録する。

例:
    dgit add .
    dgit commit -m "ログイン画面を作った"
"""

import subprocess
import sys
from pathlib import Path

STATE = Path.home() / ".dgit" / "last_repo"


def save_repo() -> None:
    result = subprocess.run(
        ["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True
    )
    root = result.stdout.strip()
    if result.returncode != 0 or not root:
        return  # リポジトリの外なら記録しない
    STATE.parent.mkdir(parents=True, exist_ok=True)
    tmp = STATE.with_suffix(".tmp")
    tmp.write_text(root, encoding="utf-8")
    tmp.replace(STATE)  # 書きかけのファイルを読まれないよう、一気に置き換える


def main() -> None:
    code = subprocess.run(["git", *sys.argv[1:]]).returncode
    if code == 0:
        save_repo()
        # ここにエフェクトの処理を足していく
    sys.exit(code)


if __name__ == "__main__":
    main()
