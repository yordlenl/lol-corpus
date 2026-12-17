// 英雄的全部英文語音台詞：從 LoL Wiki 各英雄的 Audio 頁整理出「台詞文字 ↔ 音檔 ↔ 情境 ↔ 哪一款造型的語音」。
// 只存文字和音檔的檔名，音檔本身不下載，播放時直接連 LoL Wiki。
import type { VoiceAudio, VoiceLine, VoiceSet } from '../../src/shared/types.ts';

/** 不收的段落：考據（會重複引用台詞）、純音效、選用／禁用（原本的兩句已經有了） */
const SKIP_SECTIONS = new Set(['Champion Select', 'Trivia', 'References', 'Sound Effects', 'Accompanying SFX', 'Audio Sets', 'Contents']);

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, code: string) => {
    if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? all;
    const n = code[1].toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1));
    return String.fromCodePoint(n);
  });
}

const attr = (tag: string, name: string) => {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m ? decodeEntities(m[1]) : '';
};

const clean = (text: string) => decodeEntities(text).replace(/[\s​]+/g, ' ').replace(/ ([,.!?])(?=\s|$|")/g, '$1').trim();

/** 只留有說話的：文字裡要有引號包起來的句子，而且句子裡有英文字母；「播放某首歌」的說明（引號裡是歌名）不算 */
export function isSpoken(text: string): boolean {
  if (!/["“][^"”]*[A-Za-z]{2}/.test(text)) return false;
  const outside = text.replace(/["“][^"”]*["”]/g, '');
  return !/\b(plays|version of|mix of|instrumental)\b/i.test(outside);
}

interface OpenItem {
  /** 在頁面上的先後（對話的下一句是子項目，會比外層先結束，最後照這個排回來） */
  order: number;
  text: string;
  audio: VoiceAudio[];
}

const VOID = new Set(['img', 'br', 'source', 'input', 'hr', 'wbr', 'meta', 'link']);

/** 把一頁的 HTML 整理成一組一組的語音（每一組是一款造型的語音，沒有分的就是 Classic） */
export function parseAudioPage(html: string): VoiceSet[] {
  const sets = new Map<string, Array<{ order: number; line: VoiceLine }>>();
  let order = 0;
  // 頁面標籤由外到內；tabs 記每一層 tabbertab 的標題和它是第幾層 div
  const tabs: Array<{ title: string; depth: number }> = [];
  const items: OpenItem[] = [];
  let divs = 0;
  let section = '';
  let sub = '';
  let group = '';
  /** 正在收標題文字（h2／h3…／dt） */
  let heading: { tag: string; text: string } | null = null;
  /** 正在略過的元素（例如編輯連結、圖示），記還有幾層 */
  let skip: { tag: string; depth: number } | null = null;

  const finish = (item: OpenItem) => {
    const text = clean(item.text);
    if (!item.audio.length || SKIP_SECTIONS.has(section) || SKIP_SECTIONS.has(sub) || !isSpoken(text)) return;
    const name = tabs.length ? tabs.map((t) => t.title).join(' / ') : 'Classic';
    const lines = sets.get(name) ?? [];
    sets.set(name, lines);
    const line: VoiceLine = { section: [section, sub === section ? '' : sub].filter(Boolean).join(' / ') || 'Other', text, audio: item.audio };
    if (group) line.group = group;
    lines.push({ order: item.order, line });
  };

  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>|([^<]+)/g)) {
    const [whole, rawBlock, closing, name, attrs, text] = m;
    if (rawBlock || whole.startsWith('<!--')) continue;
    if (text !== undefined) {
      if (skip) continue;
      if (heading) heading.text += text;
      else if (items.length) items[items.length - 1].text += text;
      continue;
    }
    const tag = name.toLowerCase();
    if (skip) {
      if (tag === skip.tag) {
        skip.depth += closing ? -1 : 1;
        if (skip.depth === 0) skip = null;
      }
      continue;
    }
    const full = ` ${attrs}`;
    if (!closing) {
      if (VOID.has(tag)) {
        if (tag === 'source' && items.length && attr(full, 'type').startsWith('audio/mpeg')) {
          const last = items[items.length - 1].audio.at(-1);
          if (last) delete last.ogg;
        }
        continue;
      }
      if (tag === 'div') {
        divs++;
        if (/\btabbertab\b/.test(attr(full, 'class'))) {
          tabs.push({ title: clean(attr(full, 'data-title')), depth: divs });
          [section, sub, group] = ['', '', ''];
        }
      } else if (/^h[2-6]$/.test(tag) || tag === 'dt') heading = { tag, text: '' };
      else if (tag === 'li') items.push({ order: order++, text: '', audio: [] });
      else if (tag === 'audio') {
        // 先當成只有 ogg；看到 mp3 的 <source> 再拿掉
        items.at(-1)?.audio.push({ file: attr(full, 'data-mwtitle').replace(/ /g, '_'), ogg: true });
      } else if (tag === 'span') {
        const cls = attr(full, 'class');
        if (/\bskin-play-button\b/.test(cls)) {
          // 音檔後面的造型小圖示：說明這個音檔是哪一款造型的
          const last = items.at(-1)?.audio.at(-1);
          if (last) last.skin = attr(full, 'data-skin');
          skip = { tag, depth: 1 };
        } else if (/\bmw-editsection\b/.test(cls)) skip = { tag, depth: 1 };
      }
      continue;
    }
    if (tag === 'div') {
      if (tabs.at(-1)?.depth === divs) {
        tabs.pop();
        [section, sub, group] = ['', '', ''];
      }
      divs--;
    } else if (heading && tag === heading.tag) {
      const title = clean(heading.text);
      if (tag === 'h2') [section, sub, group] = [title, '', ''];
      else if (tag === 'dt') group = title;
      else [sub, group] = [title, ''];
      heading = null;
    } else if (tag === 'li') {
      const item = items.pop();
      if (item) finish(item);
    }
  }
  return [...sets].map(([name, lines]) => ({ name, lines: lines.sort((a, b) => a.order - b.order).map((l) => l.line) }));
}
