import { describe, expect, it } from 'vitest';
import { parseNumstat } from '../src/gitStats';

describe('parseNumstat', () => {
  it('複数言語のコードだけを合計し、文書やロックファイルを除外する', () => {
    const output = [
      '3\t1\tapp.py',
      '4\t0\tsrc/Main.java',
      '8\t0\tREADME.md',
      '10\t0\tpackage-lock.json',
    ].join('\n');

    expect(parseNumstat(output)).toEqual({ linesAdded: 7, linesDeleted: 1, filesChanged: 2 });
  });

  it('拡張子のないコード用ファイルと大文字の拡張子を扱う', () => {
    expect(parseNumstat('2\t0\tDockerfile\n3\t1\tbuild/Makefile\n1\t0\tApp.PY\n')).toEqual({
      linesAdded: 6,
      linesDeleted: 1,
      filesChanged: 3,
    });
  });

  it('バイナリや形式が違う行で数値を壊さない', () => {
    expect(parseNumstat('-\t-\timage.png\ninvalid\n1\t0\tsrc/app.ts\n')).toEqual({
      linesAdded: 1,
      linesDeleted: 0,
      filesChanged: 1,
    });
  });

  it('CRLF と rename 後のファイル名を扱い、不正な行数を除外する', () => {
    expect(
      parseNumstat(
        '2\t1\tsrc/old.js => src/new.py\r\n3\t0\tsrc/old.py => src/new.md\r\ninvalid\t0\tsrc/broken.ts\r\n',
      ),
    ).toEqual({ linesAdded: 2, linesDeleted: 1, filesChanged: 1 });
  });

  it('空の入力や末尾の空行では変更を数えない', () => {
    expect(parseNumstat('\n')).toEqual({ linesAdded: 0, linesDeleted: 0, filesChanged: 0 });
  });
});
