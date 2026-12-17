import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findTraditional } from './chinese.ts';
import { toTaiwan, type VoicesZhFile } from './voices-zh.ts';

const NAMES: Array<[string, string]> = [
  ['亚索', '犽宿'],
  ['锐雯', '雷玟'],
  ['慎', '慎'],
  ['霞', '剎雅'],
];

describe('國服台詞 → 繁體', () => {
  it('英雄名、地名換成台服官方譯名，其他只換字形', () => {
    expect(toTaiwan('每个人都面临着清算，锐雯。', NAMES)).toBe('每個人都面臨著清算，雷玟。');
    expect(toTaiwan('诺克萨斯和德玛西亚', NAMES)).toBe('諾克薩斯和蒂瑪西亞');
    expect(toTaiwan('瓦斯塔亚人', NAMES)).toBe('梵斯塔雅人');
  });

  it('一個字的名字不換，免得一般用字被換掉（晚霞、謹慎）', () => {
    expect(toTaiwan('晚霞，要谨慎。', NAMES)).toBe('晚霞，要謹慎。');
  });
});

describe('國服逐字稿（content/voices-zh.json）', () => {
  const file = JSON.parse(readFileSync('content/voices-zh.json', 'utf8')) as VoicesZhFile;
  const all = Object.entries(file.champions).flatMap(([id, pairs]) => Object.entries(pairs).map(([en, zh]) => ({ id, en, zh })));

  it('都是簡體中文，沒有夾雜英文、按鍵說明或編號', () => {
    expect(all.length).toBeGreaterThan(3000);
    for (const { id, en, zh } of all) {
      expect(zh, `${id} ${en}`).toMatch(/[一-鿿]/);
      expect(zh, `${id} ${en}`).not.toMatch(/[A-Za-z]{2,}|[<>[\]@#=]|^\d+[、.]/);
      expect(findTraditional(zh), `${id} ${zh}`).toEqual([]);
    }
  });
});
