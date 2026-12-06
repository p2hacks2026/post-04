"""物理ボタンが押されたら、最後に dgit を使ったリポジトリで git push する。

使い方:
    python read_button.py COM3                    # Windows
    python read_button.py /dev/cu.usbmodem1101    # Mac
"""

import subprocess
import sys
import time
from pathlib import Path

import serial

PORT = sys.argv[1] if len(sys.argv) > 1 else "COM3"
COMMAND = ["git", "push", "-u", "origin", "HEAD"]  # 今のブランチをpush（新しいブランチでもOK）
COOLDOWN = 3.0             # 実行後、連続入力を無視する秒数
STATE = Path.home() / ".dgit" / "last_repo"


def last_repo() -> str | None:
    try:
        repo = STATE.read_text(encoding="utf-8").strip()
    except FileNotFoundError:
        return None
    return repo if repo and Path(repo).is_dir() else None


def push() -> None:
    repo = last_repo()
    if repo is None:
        print("pushするリポジトリが分かりません。先に dgit を使ってください")
        return
    print(f"実行場所: {repo}")
    result = subprocess.run(COMMAND, cwd=repo)
    print("成功！" if result.returncode == 0 else "失敗…")


def main() -> None:
    last_run = 0.0
    with serial.Serial(PORT, 115200, timeout=1) as ser:
        print(f"{PORT} で待機中（Ctrl+Cで終了）")
        while True:
            if ser.readline().decode(errors="ignore").strip() != "ON":
                continue
            if time.monotonic() - last_run < COOLDOWN:
                print("連続入力のため無視しました")
                continue
            push()
            ser.reset_input_buffer()     # 実行中に押された分を捨てる
            last_run = time.monotonic()  # 実行が終わってからクールダウン開始


if __name__ == "__main__":
    try:
        main()
    except serial.SerialException as e:
        sys.exit(f"ポート {PORT} を開けません: {e}")
    except KeyboardInterrupt:
        print("\n終了しました")