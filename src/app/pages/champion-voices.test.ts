// @vitest-environment happy-dom
// 英雄頁的全部英文語音：分造型、分情境、搜尋、一次播一句、離線提示。
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Champion, ChampionVoices } from '../../shared/types.ts';

const line = (section: string, text: string, ...files: string[]) => ({ section, text, audio: files.map((file, i) => ({ file, ...(i ? { skin: 'Coven' } : {}) })) });
const VOICES: ChampionVoices = {
  champion: 'Ahri',
  source: 'https://wiki.leagueoflegends.com/en-us/Ahri/Audio?oldid=1',
  sets: [
    {
      name: 'Classic',
      lines: [
        line('Movement / Moving', '"The world is mine to discover."', 'move0.ogg', 'coven0.ogg'),
        { ...line('First Encounter', '"Yasuo! I knew fate would bring us together again."', 'yasuo.ogg'), group: 'First Encounter with Yasuo', zh_CN: '亚索！我就知道命运会让我们重逢。', zh_TW: '犽宿！我就知道命運會讓我們重逢。' },
        ...Array.from({ length: 70 }, (_, i) => line('Attack / Attacking', `"Attack number ${i}."`, `attack${i}.ogg`)),
      ],
    },
    { name: 'Star Guardian', lines: [line('Movement / Moving', '"Shine bright."', 'star.ogg')] },
  ],
};
const loadVoices = vi.fn(async (_id: string): Promise<ChampionVoices> => VOICES);

vi.mock('../../shared/data.ts', async (original) => ({
  ...(await original<object>()),
  loadVoices: (id: string) => loadVoices(id),
  loadChampionIndex: async () => JSON.parse(readFileSync('public/data/champions.json', 'utf8')),
}));

/** 假的播放器：記下播了什麼、停了什麼 */
class FakeAudio extends EventTarget {
  static all: FakeAudio[] = [];
  paused = false;
  url: string;
  constructor(url: string) {
    super();
    this.url = url;
    FakeAudio.all.push(this);
  }
  async play() {}
  pause() {
    this.paused = true;
  }
}

const { ChampionVoiceList, matchesLine } = await import('./champion-voices.ts');
const ahri = JSON.parse(readFileSync('public/data/champions/Ahri.json', 'utf8')) as Champion;

async function mount() {
  const el = new ChampionVoiceList();
  el.champion = ahri;
  document.body.append(el);
  await vi.waitFor(() => {
    expect(el.textContent?.trim()).toBeTruthy();
    expect(el.textContent).not.toContain('載入全部');
  });
  await el.updateComplete;
  return el;
}
const buttons = (el: Element, selector: string) => [...el.querySelectorAll<HTMLButtonElement>(selector)];

beforeEach(() => {
  FakeAudio.all = [];
  vi.stubGlobal('Audio', FakeAudio);
});
afterEach(() => document.body.replaceChildren());

describe('全部英文語音', () => {
  it('先顯示第一個情境；切換情境、造型就換一批', async () => {
    const el = await mount();
    expect(buttons(el, '.voice-sections button').map((b) => b.textContent)).toEqual(['移動', '初次遇到', '攻擊']);
    expect(el.querySelectorAll('.voice-line')).toHaveLength(1);
    buttons(el, '.voice-sections button')[1].click();
    await el.updateComplete;
    expect(el.querySelector('.voice-heading')?.textContent).toBe('初次遇到　初次遇到 犽宿');

    const select = el.querySelector<HTMLSelectElement>('.voice-set')!;
    expect(select.options).toHaveLength(2);
    select.value = '1';
    select.dispatchEvent(new Event('change'));
    await el.updateComplete;
    expect(el.querySelector('lol-trilingual')?.text?.en).toBe('"Shine bright."');
  });

  it('句子多的時候一次畫 60 句，按「顯示更多」再往下', async () => {
    const el = await mount();
    buttons(el, '.voice-sections button')[2].click();
    await el.updateComplete;
    expect(el.querySelectorAll('.voice-line')).toHaveLength(60);
    el.querySelector<HTMLButtonElement>('.voice-more')!.click();
    await el.updateComplete;
    expect(el.querySelectorAll('.voice-line')).toHaveLength(70);
    expect(el.querySelector('.voice-more')).toBeNull();
  });

  it('搜尋會找全部情境，不分大小寫和引號樣式', async () => {
    const el = await mount();
    const input = el.querySelector<HTMLInputElement>('.voice-search')!;
    input.value = 'FATE together';
    input.dispatchEvent(new InputEvent('input'));
    await el.updateComplete;
    expect(el.querySelectorAll('.voice-line')).toHaveLength(1);
    expect(matchesLine(line('x', "\"I'm here.\"", 'a.ogg'), 'i’m')).toBe(true);
  });

  it('有國服台詞的顯示中文，沒有的只有英文；用中文也找得到', async () => {
    const el = await mount();
    expect(el.querySelector('.voice-count')?.textContent).toBe('72 句，1 句有中文');
    expect(el.querySelector('lol-trilingual')?.text).toMatchObject({ zh_TW: '', zh_CN: '' });
    const input = el.querySelector<HTMLInputElement>('.voice-search')!;
    input.value = '命運';
    input.dispatchEvent(new InputEvent('input'));
    await el.updateComplete;
    expect(el.querySelectorAll('.voice-line')).toHaveLength(1);
    expect(el.querySelector('lol-trilingual')?.text?.zh_TW).toBe('犽宿！我就知道命運會讓我們重逢。');
  });

  it('連 LoL Wiki 播放，同時只播一句；再按一次停止；播不出來有提示', async () => {
    const el = await mount();
    const [main, coven] = buttons(el, '.voice-play');
    expect(coven.textContent).toContain('女巫集會');
    main.click();
    expect(FakeAudio.all[0].url).toBe('https://wiki.leagueoflegends.com/en-us/images/transcoded/move0.ogg/move0.ogg.mp3');
    coven.click();
    expect(FakeAudio.all[0].paused).toBe(true);
    FakeAudio.all[1].dispatchEvent(new Event('playing'));
    await el.updateComplete;
    expect(buttons(el, '.voice-play.on')).toHaveLength(1);
    coven.click();
    await el.updateComplete;
    expect(FakeAudio.all[1].paused).toBe(true);
    expect(buttons(el, '.voice-play.on')).toHaveLength(0);

    main.click();
    FakeAudio.all[2].dispatchEvent(new Event('error'));
    await el.updateComplete;
    expect(el.querySelector('.voice-error')?.textContent).toContain('需要網路連線');
  });

  it('離開頁面就停止播放', async () => {
    const el = await mount();
    buttons(el, '.voice-play')[0].click();
    el.remove();
    expect(FakeAudio.all[0].paused).toBe(true);
  });

  it('離線讀不到：說明要連網，上面的兩句不受影響', async () => {
    loadVoices.mockRejectedValueOnce(new Error('offline'));
    const el = await mount();
    expect(el.textContent).toContain('要連網才能看');
  });

  it('不會說話的英雄（雷珂煞）有說明', async () => {
    loadVoices.mockResolvedValueOnce({ ...VOICES, sets: [] });
    const el = await mount();
    expect(el.textContent).toContain('沒有說話的語音台詞');
  });
});
