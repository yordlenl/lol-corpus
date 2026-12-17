// 解析 LoL Wiki 的 Audio 頁：台詞文字和音檔要對得上。HTML 是照真實頁面縮短的。
import { describe, expect, it } from 'vitest';
import { decodeEntities, isSpoken, parseAudioPage } from './voices.ts';

const audio = (file: string, mp3 = true) =>
  `<span class="inline-audio"><span><audio preload="none" data-mwtitle="${file}" data-mwprovider="local"><source src="/x.ogg" type="audio/ogg; codecs=&quot;vorbis&quot;" />${mp3 ? '<source src="/x.mp3" type="audio/mpeg" />' : ''}</audio></span></span>`;
const skin = (name: string) =>
  `<span class="skin-play-button skinloading-icon" data-champion="Ahri" data-skin="${name}"><span><span title="Circle icon"><img alt="Circle icon for ${name}" src="/x.png" /></span></span></span>`;
const h = (level: number, title: string) =>
  `<h${level} id="x">${title}</h${level}><span class="mw-editsection"><span class="mw-editsection-bracket">[</span><a href="/x"><span>edit</span></a></span>`;

describe('解析語音台詞頁', () => {
  it('每句配自己的音檔；同一句不同造型各錄一次，就有好幾個音檔', () => {
    const html = `${h(2, 'Movement')}${h(3, 'First Move')}<ul>
      <li>${audio('Ahri_Original_MoveFirst_1.ogg')}${skin('Original')} ${audio('Ahri_Coven_MoveFirst_2.ogg')}${skin('Coven')} <i>"I know this place... Some part of me remembers."</i></li>
      <li>${audio('Ahri Popstar Move 0.ogg', false)} <i>"I'll be <b>the star</b> in your night sky."</i></li></ul>`;
    expect(parseAudioPage(html)).toEqual([
      {
        name: 'Classic',
        lines: [
          {
            section: 'Movement / First Move',
            text: '"I know this place... Some part of me remembers."',
            audio: [
              { file: 'Ahri_Original_MoveFirst_1.ogg', skin: 'Original' },
              { file: 'Ahri_Coven_MoveFirst_2.ogg', skin: 'Coven' },
            ],
          },
          { section: 'Movement / First Move', text: '"I\'ll be the star in your night sky."', audio: [{ file: 'Ahri_Popstar_Move_0.ogg', ogg: true }] },
        ],
      },
    ]);
  });

  it('情境（dt）記在 group；換到下一個標題就清掉', () => {
    const line = (f: string) => `<ul><li>${audio(f)} <i>"Hello there."</i></li></ul>`;
    const html = `${h(2, 'First Encounter')}<dl><dt>First Encounter with <a href="/x"><img src="/y.png" /></a> Yasuo</dt></dl>${line('a.ogg')}${h(2, 'Death')}${line('b.ogg')}`;
    const [set] = parseAudioPage(html);
    expect(set.lines.map((l) => [l.section, l.group])).toEqual([['First Encounter', 'First Encounter with Yasuo'], ['Death', undefined]]);
  });

  it('造型語音分頁各自一組，分頁裡再分的用斜線接起來', () => {
    const line = (f: string) => `<ul><li>${audio(f)} <i>"Hello there."</i></li></ul>`;
    const html = `<div class="tabber"><div class="tabbertab" data-title="Classic"><div>${h(2, 'Attack')}</div>${line('a.ogg')}</div>
      <div class="tabbertab" data-title="Odyssey"><div class="tabber"><div class="tabbertab" data-title="Kayn">${line('b.ogg')}</div></div></div></div>`;
    expect(parseAudioPage(html).map((s) => [s.name, s.lines[0].section, s.lines[0].audio[0].file])).toEqual([
      ['Classic', 'Attack', 'a.ogg'],
      ['Odyssey / Kayn', 'Other', 'b.ogg'],
    ]);
  });

  it('對話（巢狀清單）照說話的先後排', () => {
    const html = `${h(2, 'Movement')}<ul><li>${audio('1.ogg')} <i>"First line."</i><ul><li>${audio('2.ogg')} <b>Rakan:</b> <i>"Second line."</i></li></ul></li><li>${audio('3.ogg')} <i>"Third line."</i></li></ul>`;
    expect(parseAudioPage(html)[0].lines.map((l) => l.text)).toEqual(['"First line."', 'Rakan: "Second line."', '"Third line."']);
  });

  it('純音效、笑聲、選角兩句、考據都不收', () => {
    const li = (text: string) => `<ul><li>${audio('a.ogg')} <i>${text}</i></li></ul>`;
    const html = `${h(2, 'Champion Select')}${li('"Pick me."')}${h(2, 'Laugh')}${li('Ahri laughs.')}${li('<b>Sound Effect</b>')}${h(2, 'Trivia')}${li('"Quoted" references a film.')}`;
    expect(parseAudioPage(html)).toEqual([]);
  });

  it('有說話的判斷、HTML 符號', () => {
    expect(isSpoken('"Hi!"')).toBe(true);
    expect(isSpoken('Ahri laughs.')).toBe(false);
    expect(isSpoken('"…"')).toBe(false);
    expect(isSpoken('A stripped-down version of "GIANTS" plays.')).toBe(false);
    expect(isSpoken('"He plays well."')).toBe(true);
    expect(decodeEntities('Kai&#39;Sa &amp; Vi&#x2019;s')).toBe("Kai'Sa & Vi’s");
  });
});
