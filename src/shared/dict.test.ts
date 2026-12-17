import { describe, expect, it, vi } from 'vitest';
import { isClickable, lookupIn, lookupWord, setWordlists } from './dict.ts';
import type { Dictionary } from './types.ts';

describe('哪些字能點', () => {
  setWordlists({ skip: ['the', 'of'], softSkip: ['ahri', 'hextech'] });

  it('功能詞哪裡都不能點', () => {
    expect(isClickable('the', 'body')).toBe(false);
    expect(isClickable('the', 'name')).toBe(false);
  });

  it('英雄名、遊戲自創詞只在名稱裡能點', () => {
    expect(isClickable('ahri', 'body')).toBe(false);
    expect(isClickable('ahri', 'name')).toBe(true);
  });

  it('一般單字都能點', () => {
    expect(isClickable('damage', 'body')).toBe(true);
  });
});

describe('查詞', () => {
  const dict: Dictionary = {
    meta: { count: 1, forms: 1, rare: 0 },
    forms: { attacks: 'attack' },
    words: { attack: { p: "ə'tæk", t: 'n. 攻擊' } },
  };

  it('變形查到原形', () => {
    expect(lookupIn(dict, 'attacks')).toEqual({ surface: 'attacks', lemma: 'attack', entry: { p: "ə'tæk", t: 'n. 攻擊' } });
  });

  it('沒收錄的字', () => {
    expect(lookupIn(dict, 'ahri')).toEqual({ surface: 'ahri', lemma: 'ahri', entry: null });
  });
});

describe('查詞：主詞典沒有就查語音台詞的補充詞典', () => {
  const dict = (words: Dictionary['words'], forms: Dictionary['forms'] = {}): Dictionary => ({ meta: { count: 0, forms: 0, rare: 0 }, forms, words });

  it('主詞典有的不會去讀補充詞典；沒有的才讀；離線讀不到就當作查不到', async () => {
    const asked: string[] = [];
    let online = false;
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(new URL(url).pathname.split('/').slice(-2).join('/'));
      if (url.includes('voices/') && !online) throw new Error('offline');
      return { ok: true, json: async () => (url.includes('voices/') ? dict({ chuckle: { t: 'v. 輕聲笑' } }, { chuckles: 'chuckle' }) : dict({ attack: { t: 'n. 攻擊' } })) };
    });
    expect((await lookupWord('attack')).entry?.t).toBe('n. 攻擊');
    expect(asked).toEqual(['data/dict.json']);
    expect((await lookupWord('chuckles')).entry).toBeNull();
    online = true;
    expect(await lookupWord('chuckles')).toMatchObject({ lemma: 'chuckle', entry: { t: 'v. 輕聲笑' } });
    vi.unstubAllGlobals();
  });
});
