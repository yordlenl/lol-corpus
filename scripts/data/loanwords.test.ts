import { describe, expect, it } from 'vitest';
import { ruby } from '../../src/shared/text.ts';
import { HanjaConverter, type KoToken, parseHanjaDict } from './hanja.ts';
import { findLoanwords, mentions } from './loanwords.ts';
import { type Loanword, LOANWORDS } from './loanword-table.ts';

const w = (word: string, origin: string, strict = false): Loanword => ({ word, origin, strict });
const WORDS = [w('챔피언십', 'championship'), w('챔피언', 'champion'), w('스킬', 'skill'), w('트리', 'tree'), w('오라', 'aura', true), w('룬', 'rune', true)];
const find = (text: string, en = '', tokens: Array<[number, number]> = []) =>
  findLoanwords(text, en, tokens.map(([position, length]) => ({ position, length })), WORDS).map((s) => [text.slice(s.start, s.end), s.origin]);

describe('找外來語', () => {
  it('後面接助詞、複數、하다 都算；長的詞先比', () => {
    expect(find('챔피언십에서 챔피언들의 스킬을')).toEqual([['챔피언십', 'championship'], ['챔피언', 'champion'], ['스킬', 'skill']]);
  });

  it('夾在別的詞中間的不算（쓰러트리는 裡的 트리）', () => {
    expect(find('敵을 쓰러트리는')).toEqual([]);
    expect(find('트리를 봐')).toEqual([['트리', 'tree']]);
  });

  it('斷詞的邊界也可以當頭尾（複合詞裡的 스킬）', () => {
    expect(find('궁극스킬강화')).toEqual([]);
    expect(find('궁극스킬강화', '', [[0, 2], [2, 2], [4, 2]])).toEqual([['스킬', 'skill']]);
  });

  it('容易撞到一般詞的，英文裡真的有那個字才標', () => {
    expect(find('이리 오라', 'Come here.')).toEqual([]);
    expect(find('오라', 'Gain an aura.')).toEqual([['오라', 'aura']]);
    expect(find('룬', 'Prune the tree.')).toEqual([]);
    expect(mentions('Two runes', 'rune')).toBe(true);
  });
});

describe('和漢字標註放在一起', () => {
  const tokens = (text: string): KoToken[] =>
    [...text.matchAll(/스킬|피해|럭스/g)].map((m) => ({ str: m[0], tag: 'NNG', position: m.index, length: m[0].length }));
  const c = new HanjaConverter(tokens, parseHanjaDict('피해:被害:'), [['럭스', 'Lux'], ['소나', 'Sona']], {}, [], [w('스킬', 'skill')]);

  it('漢字詞標諺文，外來語標原文，英雄名標英文名', () => {
    expect(c.convert('럭스의 스킬 피해', "Lux's damage")).toBe(`${ruby('럭스', 'Lux')}의 ${ruby('스킬', 'skill')} ${ruby('被害', '피해')}`);
    expect(c.stats.loans.get('스킬→skill')).toBe(1);
  });

  it('兩個字以內的英雄名（소나 也是「陣雨」）要英文裡有才標', () => {
    expect(c.convert('소나가 온다', 'It rains.')).toBe('소나가 온다');
    expect(c.convert('소나가 온다', 'Sona is coming.')).toBe(`${ruby('소나', 'Sona')}가 온다`);
  });

  it('有格式的文字：標註放回各個片段', () => {
    expect(c.convertRich(['스킬 ', ['피해', 'magic']], '')).toEqual([`${ruby('스킬', 'skill')} `, [ruby('被害', '피해'), 'magic']]);
  });
});

describe('外來語對照表', () => {
  it('韓文是諺文、原文是拉丁字母，沒有重複；一個字的都要英文確認', () => {
    expect(LOANWORDS.length).toBeGreaterThan(900);
    expect(new Set(LOANWORDS.map((l) => l.word)).size).toBe(LOANWORDS.length);
    for (const l of LOANWORDS) {
      expect(l.word).toMatch(/^[가-힣 ]+$/);
      expect(l.origin, l.word).toMatch(/^[A-Za-zÀ-ž' -]+$/);
      if (l.word.length === 1) expect(l.strict, l.word).toBe(true);
    }
  });
});
