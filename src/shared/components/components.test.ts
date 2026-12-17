// @vitest-environment happy-dom
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { collection } from '../collection.ts';
import { LearningStore, sentenceCardId } from '../db.ts';
import { setWordlists } from '../dict.ts';
import { settings } from '../settings.ts';
import type { Quote, WordEventDetail } from '../types.ts';
import './quote.ts';
import './trilingual.ts';

beforeAll(async () => {
  setWordlists({ skip: ['the', 'of'], softSkip: ['ahri'] });
  await collection.load(new LearningStore(new IDBFactory()));
});
afterEach(async () => {
  document.body.replaceChildren();
  await settings.update({ rows: { en: true, zh_TW: true, zh_CN: true, ko: true } });
});

async function mount<K extends 'lol-trilingual' | 'lol-quote'>(tag: K, props: Partial<HTMLElementTagNameMap[K]>) {
  const el = Object.assign(document.createElement(tag), props);
  document.body.append(el);
  await el.updateComplete;
  return el;
}

const rowsOf = (el: Element) => [...el.shadowRoot!.querySelectorAll('.row')].map((r) => r.classList[1]);

describe('<lol-trilingual>', () => {
  const text = { en: 'Ahri throws the orb.', zh_TW: '阿璃擲出幻玉。', zh_CN: '阿狸掷出宝珠。' };

  it('三行都顯示，關掉一行就隱藏', async () => {
    const el = await mount('lol-trilingual', { text });
    expect(rowsOf(el)).toEqual(['en', 'zh_TW', 'zh_CN']);
    await settings.setRow('zh_CN', false);
    await el.updateComplete;
    expect(rowsOf(el)).toEqual(['en', 'zh_TW']);
  });

  it('正文裡功能詞和英雄名不能點，其餘可以', async () => {
    const el = await mount('lol-trilingual', { text });
    const words = [...el.shadowRoot!.querySelectorAll('.w')].map((w) => w.textContent);
    expect(words).toEqual(['throws', 'orb']);
  });

  it('官方文字沒寫的數字顯示成「依英雄屬性計算」的標註，不能點', async () => {
    const el = await mount('lol-trilingual', {
      text: { en: ['Gain ', ['□', 'gap'], [' Health', 'heal'], '.'], zh_TW: ['獲得', ['□', 'gap'], '生命。'], zh_CN: ['获得', ['□', 'gap'], '生命值。'] },
    });
    const gaps = el.shadowRoot!.querySelectorAll('.s-gap');
    expect(gaps).toHaveLength(3);
    expect(gaps[0].querySelector('.w')).toBeNull();
  });

  it('名稱裡英雄名可以點', async () => {
    const el = await mount('lol-trilingual', { text: { en: 'Ahri', zh_TW: '阿璃', zh_CN: '阿狸' }, context: 'name' });
    expect([...el.shadowRoot!.querySelectorAll('.w')].map((w) => w.textContent)).toEqual(['Ahri']);
  });

  it('收藏句子：只有一句時按了直接收，按鈕變成已收藏', async () => {
    const source = { type: 'spell' as const, id: 'Ahri/Q' };
    const el = await mount('lol-trilingual', { text, source, collectable: true });
    const button = el.shadowRoot!.querySelector<HTMLButtonElement>('.collect')!;
    expect(button.textContent).toContain('收藏句子');
    button.click();
    await new Promise((r) => setTimeout(r, 50));
    await el.updateComplete;
    expect(collection.has(sentenceCardId(source, 'Ahri throws the orb.'))).toBe(true);
    expect(el.shadowRoot!.querySelector('.collect')!.textContent).toContain('已收藏句子');
  });

  it('好幾句時，按了發出挑句子事件', async () => {
    const source = { type: 'passive' as const, id: 'Ahri' };
    const el = await mount('lol-trilingual', {
      text: { en: 'Ahri heals a bit. Ahri heals much more.', zh_TW: '阿璃回一點血。阿璃回更多血。', zh_CN: '阿狸回一点血。阿狸回更多血。' },
      source,
      collectable: true,
    });
    let units = 0;
    document.addEventListener('lol-pick-sentence', (e) => (units = (e as CustomEvent).detail.units.length), { once: true });
    el.shadowRoot!.querySelector<HTMLButtonElement>('.collect')!.click();
    expect(units).toBe(2);
  });

  it('名稱、沒有出處、數值行都沒有收藏句子按鈕', async () => {
    const name = await mount('lol-trilingual', { text: { en: 'Ahri', zh_TW: '阿璃', zh_CN: '阿狸' }, context: 'name', collectable: true, source: { type: 'champion', id: 'Ahri' } });
    const noSource = await mount('lol-trilingual', { text, collectable: true });
    const stats = await mount('lol-trilingual', { text: { en: '105 Ability Power', zh_TW: '105 魔法攻擊', zh_CN: '105 法术强度' }, collectable: true, source: { type: 'item', id: '3157' } });
    for (const el of [name, noSource, stats]) expect(el.shadowRoot!.querySelector('.collect')).toBeNull();
  });

  it('點單字發出 lol-word 事件，帶著整段英文', async () => {
    const el = await mount('lol-trilingual', { text });
    let detail: WordEventDetail | null = null;
    document.addEventListener('lol-word', (e) => (detail = (e as CustomEvent<WordEventDetail>).detail), { once: true });
    el.shadowRoot!.querySelector<HTMLElement>('.w')!.click();
    expect(detail).toMatchObject({ word: 'throws', key: 'throws', sentence: 'Ahri throws the orb.', context: 'body' });
  });
});

describe('韓文那一行（漢諺混寫）', () => {
  const R = (base: string, reading: string) => `\uFFF9${base}\uFFFA${reading}\uFFFB`;
  const withKo = { en: 'Deals magic damage.', zh_TW: '造成魔法傷害。', zh_CN: '造成魔法伤害。', ko: [`${R('魔法', '마법')} `, [`${R('被害', '피해')}`, 'magic'], '를 입힙니다.'] as const };

  async function mount(text: unknown) {
    const el = Object.assign(document.createElement('lol-trilingual'), { text });
    document.body.append(el);
    await el.updateComplete;
    return el;
  }

  it('有官方韓文就多一行：漢字上面標諺文，樣式照留', async () => {
    const el = await mount(withKo);
    expect(rowsOf(el)).toEqual(['en', 'zh_TW', 'zh_CN', 'ko']);
    const row = el.shadowRoot!.querySelector('.row.ko')!;
    expect(row.getAttribute('lang')).toBe('ko');
    const rubies = [...row.querySelectorAll('ruby')].map((r) => {
      const reading = r.querySelector('rt')!.textContent!;
      return [r.textContent!.replace(reading, ''), reading];
    });
    expect(rubies).toEqual([['魔法', '마법'], ['被害', '피해']]);
    expect(row.querySelector('.s-magic ruby')).not.toBeNull();
    // 畫面上沒有標註用的特殊符號
    expect(row.textContent).not.toMatch(/[\uFFF9-\uFFFB]/);
    // 韓文只顯示，不能點
    expect(row.querySelector('.w')).toBeNull();
  });

  it('沒有韓文的文字（句子卡沒有這一欄、台詞的韓文是空的）就沒有那一行', async () => {
    const el = await mount({ en: 'Hello.', zh_TW: '你好。', zh_CN: '你好。' });
    expect(rowsOf(el)).toEqual(['en', 'zh_TW', 'zh_CN']);
    const quote = await mount({ en: 'Hello.', zh_TW: '你好。', zh_CN: '你好。', ko: '' });
    expect(rowsOf(quote)).toEqual(['en', 'zh_TW', 'zh_CN']);
  });

  it('關掉韓文開關就不顯示；開關再打開就回來', async () => {
    const el = await mount(withKo);
    await settings.setRow('ko', false);
    await el.updateComplete;
    expect(rowsOf(el)).toEqual(['en', 'zh_TW', 'zh_CN']);
    await settings.setRow('ko', true);
    await el.updateComplete;
    expect(rowsOf(el)).toContain('ko');
  });

  it('開關：韓文可以隨意開關；英文、繁中、簡中至少留一行（韓文不算）', async () => {
    await import('./row-toggles.ts');
    await settings.update({ rows: { en: true, zh_TW: false, zh_CN: false, ko: true } });
    const toggles = document.createElement('lol-row-toggles');
    document.body.append(toggles);
    await toggles.updateComplete;
    const buttons = [...toggles.shadowRoot!.querySelectorAll('button')];
    expect(buttons.map((b) => [b.textContent, b.classList.contains('on'), b.disabled])).toEqual([
      ['英文', true, true],
      ['繁中', false, false],
      ['簡中', false, false],
      ['韓文', true, false],
    ]);
    buttons[3].click();
    await vi.waitFor(() => expect(settings.current.rows.ko).toBe(false));
  });
});

describe('只有英文的文字（語音台詞）', () => {
  it('沒有中文就不留空行；英文開關關掉時也照樣顯示', async () => {
    const el = await mount('lol-trilingual', { text: { en: 'Hello there.', zh_TW: '', zh_CN: '' } });
    expect(rowsOf(el)).toEqual(['en']);
    await settings.setRow('en', false);
    await el.updateComplete;
    expect(rowsOf(el)).toEqual(['en']);
  });
});

describe('練習模式', () => {
  const text = { en: 'Ahri throws the orb forward.', zh_TW: '阿璃丟出幻玉。', zh_CN: '阿狸丢出宝珠。' };
  const blanks = (extra = {}) => [{ index: 1, answer: 'throws', value: '', ...extra }];

  it('英文換成空格，中文照舊；點空格發出 lol-blank 事件', async () => {
    const el = await mount('lol-trilingual', { text, mode: 'practice', practice: { blanks: blanks(), revealed: false } });
    const root = el.shadowRoot!;
    expect(root.querySelector('.en')!.textContent).not.toContain('throws');
    expect(root.querySelector('.zh_TW')!.textContent).toContain('阿璃丟出幻玉');
    expect(root.querySelectorAll('.w')).toHaveLength(0);
    let index = -1;
    document.addEventListener('lol-blank', (e) => (index = (e as CustomEvent).detail.index), { once: true });
    root.querySelector<HTMLButtonElement>('.blank')!.click();
    expect(index).toBe(1);
  });

  it('填好的字顯示在空格裡；送出後標出對錯與正確答案', async () => {
    const filled = await mount('lol-trilingual', { text, mode: 'practice', practice: { blanks: blanks({ value: 'throw' }), revealed: false } });
    expect(filled.shadowRoot!.querySelector('.blank')!.textContent).toBe('throw');
    const wrong = await mount('lol-trilingual', { text, mode: 'practice', practice: { blanks: blanks({ value: 'throw', result: 'wrong' }), revealed: true } });
    const mark = wrong.shadowRoot!.querySelector('.blank.wrong')!;
    expect(mark.querySelector('s')!.textContent).toBe('throw');
    expect(mark.querySelector('.answer')!.textContent).toBe('throws');
    const right = await mount('lol-trilingual', { text, mode: 'practice', practice: { blanks: blanks({ value: 'throws', result: 'right' }), revealed: true } });
    expect(right.shadowRoot!.querySelector('.blank.right')!.textContent).toBe('throws');
  });

  it('練習中沒有收藏句子按鈕', async () => {
    const el = await mount('lol-trilingual', { text, mode: 'practice', collectable: true, source: { type: 'spell', id: 'Ahri/Q' }, practice: { blanks: blanks(), revealed: false } });
    expect(el.shadowRoot!.querySelector('.collect')).toBeNull();
  });
});

describe('<lol-quote>', () => {
  const quote: Quote = {
    id: 'Ahri/base/pick-1',
    champion: 'Ahri',
    voiceSet: 'base',
    event: 'pick',
    text: { en: '"A clever fox is never caught."', zh_TW: '聰明的狐狸從不會被抓住。', zh_CN: '聪明的狐狸从不会被抓住。', ko: '' },
    audio: { en: 'https://wiki.leagueoflegends.com/a.mp3', zh_TW: '', zh_CN: '', ko: '' },
    translation: { en: 'original', zh_TW: 'learning', zh_CN: 'learning', ko: '' },
    source: 'https://wiki.leagueoflegends.com/en-us/Ahri/Audio?oldid=1',
  };

  it('顯示情境、播放鍵、來源，兩行中文都標學習譯文', async () => {
    const el = await mount('lol-quote', { quote });
    const root = el.shadowRoot!;
    expect(root.querySelector('.event')!.textContent).toBe('選用台詞');
    expect(root.querySelector('button')!.textContent).toContain('英文原聲');
    // 沒有國服原聲就沒有那顆按鈕
    expect(root.querySelectorAll('button[data-voice]')).toHaveLength(1);
    expect(root.querySelector('a')!.getAttribute('href')).toBe(quote.source);
    const tri = root.querySelector('lol-trilingual')!;
    await tri.updateComplete;
    expect([...tri.shadowRoot!.querySelectorAll('.badge')].map((b) => b.textContent)).toEqual(['學習譯文', '學習譯文']);
  });

  it('有國服原聲就多一顆按鈕；簡中那行是配音聽寫時標明；換播另一種語言會停掉前一個', async () => {
    const played: Array<{ url: string; paused: boolean }> = [];
    vi.stubGlobal(
      'Audio',
      class extends EventTarget {
        entry: { url: string; paused: boolean };
        constructor(url: string) {
          super();
          played.push((this.entry = { url, paused: false }));
        }
        async play() {}
        pause() {
          this.entry.paused = true;
        }
      },
    );
    const zh = 'https://raw.communitydragon.org/x/103.ogg';
    const el = await mount('lol-quote', { quote: { ...quote, audio: { ...quote.audio, zh_CN: zh }, translation: { ...quote.translation, zh_CN: 'dub' } } });
    const buttons = [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>('button[data-voice]')];
    expect(buttons.map((b) => b.textContent)).toEqual(['▶ 英文原聲', '▶ 國服原聲']);
    const tri = el.shadowRoot!.querySelector('lol-trilingual')!;
    await tri.updateComplete;
    expect([...tri.shadowRoot!.querySelectorAll('.badge')].map((b) => b.textContent)).toEqual(['學習譯文', '國服配音聽寫']);
    buttons[0].click();
    buttons[1].click();
    expect(played).toEqual([{ url: quote.audio.en, paused: true }, { url: zh, paused: false }]);
    el.remove();
    expect(played[1].paused).toBe(true);
    vi.unstubAllGlobals();
  });

  it('虛構語言的台詞，英文單字不能點', async () => {
    const el = await mount('lol-quote', { quote: { ...quote, text: { ...quote.text, en: '"Gnar gada!"' }, fictionalLanguage: true } });
    const tri = el.shadowRoot!.querySelector('lol-trilingual')!;
    await tri.updateComplete;
    expect(tri.shadowRoot!.querySelectorAll('.w')).toHaveLength(0);
    expect(el.shadowRoot!.textContent).toContain('虛構語言');
  });
});

describe('<lol-client-nav>、<lol-client-tabs>（語料庫和學習 App 共用的客戶端外框）', () => {
  it('開始、書包、標誌的連結；目前所在的亮起', async () => {
    await import('./client-nav.ts');
    const nav = Object.assign(document.createElement('lol-client-nav'), { current: 'play' as const, playHref: '#/home' });
    document.body.append(nav);
    await nav.updateComplete;
    const root = nav.shadowRoot!;
    expect(root.querySelector('.play')?.getAttribute('href')).toBe('#/home');
    expect(root.querySelector('.play')?.classList.contains('on')).toBe(true);
    expect(root.querySelector('.icon')?.getAttribute('href')).toMatch(/#\/collection\/champions$/);
    expect(root.querySelector('.icon.on')).toBeNull();
    // 書包在最右邊（語言開關後面，中間隔一條金線）
    const order = [...root.querySelector('nav')!.children].map((el) => el.tagName.toLowerCase() === 'lol-row-toggles' ? 'toggles' : el.className.split(' ')[0]);
    expect(order).toEqual(['logo', 'play', 'toggles', 'rule', 'icons']);
    // 左上角的圓形標誌回首頁；語言開關用導覽列文字的樣子
    expect(root.querySelector('.logo')?.getAttribute('aria-label')).toBe('首頁');
    expect(root.querySelector('lol-row-toggles')?.getAttribute('variant')).toBe('nav');
  });

  it('導覽列上的語言開關：長相換成導覽列文字，開關的功能一樣', async () => {
    await import('./client-nav.ts');
    const toggles = Object.assign(document.createElement('lol-row-toggles'), { variant: 'nav' as const });
    document.body.append(toggles);
    await toggles.updateComplete;
    expect(toggles.getAttribute('variant')).toBe('nav');
    const buttons = [...toggles.shadowRoot!.querySelectorAll('button')];
    expect(buttons.map((b) => b.textContent)).toEqual(['英文', '繁中', '簡中', '韓文']);
    expect(buttons.every((b) => b.classList.contains('on'))).toBe(true);
    buttons[2].click();
    await vi.waitFor(() => expect(settings.current.rows.zh_CN).toBe(false));
    await toggles.updateComplete;
    expect(toggles.shadowRoot!.querySelectorAll('button.on')).toHaveLength(3);
    await settings.setRow('zh_CN', true);
  });

  it('分頁照給的順序，選中的有底線；關閉鈕連到指定的地方', async () => {
    await import('./client-nav.ts');
    const tabs = Object.assign(document.createElement('lol-client-tabs'), {
      tabs: [
        { label: '主頁', href: '#/home', on: false },
        { label: '練習', href: '#/practice', on: true },
      ],
      closeHref: '/lol-corpus/',
    });
    document.body.append(tabs);
    await tabs.updateComplete;
    const root = tabs.shadowRoot!;
    expect([...root.querySelectorAll('a.tab')].map((a) => a.textContent)).toEqual(['主頁', '練習']);
    expect(root.querySelector('a.tab.on')?.textContent).toBe('練習');
    expect(root.querySelector('a.close')?.getAttribute('href')).toBe('/lol-corpus/');
  });
});
