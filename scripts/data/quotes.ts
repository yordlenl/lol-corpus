// 台詞：讀 content/quotes.json 並檢查。檢查規則改寫自 lol-english 的 scripts/lib/voices.mjs。
import type { Quote } from '../../src/shared/types.ts';
import { CDRAGON } from './config.ts';
import { findTraditional } from './chinese.ts';

export interface QuotesFile {
  schema: number;
  attribution: string;
  license: string;
  licenseUrl: string;
  derivedFrom: string;
  quotes: Quote[];
}

const WIKI_HOST = 'wiki.leagueoflegends.com';
const TRANSLATION_KINDS = new Set(['original', 'official', 'learning', 'dub', '']);

function isWikiUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === WIKI_HOST && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** 國服配音實際念的中文（content/quotes-dub.json）：台詞 id → 聽寫稿 */
export interface DubFile {
  schema: number;
  note: string;
  lines: Record<string, string>;
}

/**
 * 接上官方國服配音：客戶端選角畫面的選用／禁用語音，和英文是同一位英雄的同一個事件，一一對應。
 * 音檔連 CommunityDragon 播，不下載。有聽寫稿的，簡中那行改成配音真正念的內容；沒把握的沒有聽寫稿，照舊用學習譯文。
 */
export function withDub(quote: Quote, championKey: string, dub: DubFile): Quote {
  const kind = { pick: 'choose', ban: 'ban' }[quote.event];
  if (!kind) return quote;
  const line = dub.lines[quote.id];
  return {
    ...quote,
    text: line ? { ...quote.text, zh_CN: line } : quote.text,
    translation: line ? { ...quote.translation, zh_CN: 'dub' } : quote.translation,
    audio: { ...quote.audio, zh_CN: `${CDRAGON}/zh_cn/v1/champion-${kind}-vo/${championKey}.ogg` },
  };
}

/** 聽寫稿的每一條都要對得到台詞，是簡體中文，沒有英文或角括號 */
export function validateDub(dub: DubFile, quotes: Quote[]): void {
  const ids = new Set(quotes.map((q) => q.id));
  for (const [id, line] of Object.entries(dub.lines)) {
    if (!ids.has(id)) throw new Error(`國服聽寫稿對不到台詞：${id}`);
    if (!/\p{Script=Han}/u.test(line) || /[<>A-Za-z]/.test(line)) throw new Error(`國服聽寫稿內容不對（${id}）：${line}`);
    const traditional = findTraditional(line);
    if (traditional.length) throw new Error(`國服聽寫稿有繁體字（${id}）：${traditional.join('')}`);
  }
}

/** 有問題就丟出錯誤，訊息寫明是哪一條 */
export function validateQuotes(file: QuotesFile, championIds: string[]): void {
  if (file.schema !== 1 || !Array.isArray(file.quotes)) throw new Error('quotes.json 格式不正確');
  const ids = new Set<string>();
  for (const q of file.quotes) {
    const fail = (why: string) => {
      throw new Error(`台詞有問題（${q.id}）：${why}`);
    };
    if (!q.id || ids.has(q.id)) fail('id 空白或重複');
    ids.add(q.id);
    if (q.id !== `${q.champion}/${q.voiceSet}/${q.id.split('/').pop()}`) fail('id 和英雄、語音組不一致');
    for (const lang of ['en', 'zh_TW', 'zh_CN'] as const) {
      const text = q.text[lang];
      if (typeof text !== 'string' || !text.trim()) fail(`${lang} 文字空白`);
      if (/[<>]/.test(text)) fail(`${lang} 文字有角括號`);
    }
    if (/\p{Script=Han}/u.test(q.text.en)) fail('英文裡有中文字');
    if (q.audio.en && !isWikiUrl(q.audio.en)) fail('英文原聲網址不是 LoL Wiki 的 https 網址');
    if (!isWikiUrl(q.source) || !/oldid=\d+/.test(q.source)) fail('來源要是 LoL Wiki 的固定版本網址');
    for (const kind of Object.values(q.translation)) if (!TRANSLATION_KINDS.has(kind)) fail(`譯文性質不認得：${kind}`);
  }
  for (const id of championIds) {
    const own = file.quotes.filter((q) => q.champion === id);
    if (!own.some((q) => q.event === 'pick')) throw new Error(`缺少選用台詞：${id}`);
    if (!own.some((q) => q.event === 'ban')) throw new Error(`缺少禁用台詞：${id}`);
  }
}
