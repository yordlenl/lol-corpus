// npm run voices：從 LoL Wiki 整理每位英雄的全部英文語音台詞，寫到 public/voices/。
// 只讀一般頁面（不打 API），一頁一頁慢慢抓；抓過的放在 .cache/wiki-audio/，要更新就刪掉再跑一次。
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ChampionSummary, ChampionVoices, Dictionary } from '../../src/shared/types.ts';
import { findTraditional, toTraditional } from './chinese.ts';
import { CACHE_DIR, CONTENT_DIR, DATA_DIR, ROOT } from './config.ts';
import { buildDictionary } from './dictionary.ts';
import type { QuotesFile } from './quotes.ts';
import { parseAudioPage } from './voices.ts';
import { toTaiwan, type VoicesZhFile } from './voices-zh.ts';

const OUT = join(ROOT, 'public', 'voices');
const PAGES = join(CACHE_DIR, 'wiki-audio');
const USER_AGENT = 'lol-english-study/1.0 (personal study site build script)';
const PAUSE_MS = 1500;

async function page(id: string, url: string): Promise<string> {
  const path = join(PAGES, `${id}.html`);
  if (existsSync(path)) return readFile(path, 'utf8');
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`抓不到 ${url}（${res.status}）`);
  const html = await res.text();
  await writeFile(path, html);
  await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  return html;
}

async function main() {
  const champions = JSON.parse(await readFile(join(DATA_DIR, 'champions.json'), 'utf8')) as ChampionSummary[];
  const { quotes } = JSON.parse(await readFile(join(CONTENT_DIR, 'quotes.json'), 'utf8')) as QuotesFile;
  await mkdir(PAGES, { recursive: true });
  const built: ChampionVoices[] = [];
  for (const { id } of champions) {
    const url = quotes.find((q) => q.champion === id)!.source.split('?')[0];
    const html = await page(id, url);
    const revision = /"wgRevisionId":(\d+)/.exec(html)?.[1];
    if (!revision) throw new Error(`${id} 的頁面沒有版本號，可能抓到錯誤頁`);
    built.push({ champion: id, source: `${url}?oldid=${revision}`, sets: parseAudioPage(html) });
  }

  // 中文：國服配音逐字稿，一句對一句；同一句英文在不同造型各出現一次的都放上
  const zh = JSON.parse(await readFile(join(CONTENT_DIR, 'voices-zh.json'), 'utf8')) as VoicesZhFile;
  const names = champions.map((c): [string, string] => [c.name.zh_CN, c.name.zh_TW]);
  let translated = 0;
  for (const [id, pairs] of Object.entries(zh.champions)) {
    const lines = built.find((v) => v.champion === id)?.sets.flatMap((s) => s.lines) ?? [];
    for (const [en, cn] of Object.entries(pairs)) {
      const hits = lines.filter((l) => l.text === en);
      if (!hits.length) throw new Error(`voices-zh.json 的英文對不到台詞（Wiki 改過字？）：${id} ${en}`);
      const odd = findTraditional(cn);
      if (odd.length) throw new Error(`voices-zh.json 有繁體字（${id}）：${odd.join('')}　${cn}`);
      for (const l of hits) Object.assign(l, { zh_CN: cn, zh_TW: toTaiwan(cn, names) });
      translated++;
    }
  }

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  for (const v of built) await writeFile(join(OUT, `${v.champion}.json`), JSON.stringify(v));

  // 補充詞典：台詞裡有、主詞典（離線用的那份）沒有的字。另外放，查不到時才連網讀，不增加離線包
  const main = JSON.parse(await readFile(join(DATA_DIR, 'dict.json'), 'utf8')) as Dictionary;
  const { dict } = await buildDictionary({
    texts: built.flatMap((v) => v.sets.flatMap((s) => s.lines.map((l) => l.text))),
    properNouns: [],
    csvPath: join(CACHE_DIR, 'ecdict.csv'),
    lemmaText: await readFile(join(CACHE_DIR, 'lemma.en.txt'), 'utf8'),
    toTraditional,
  });
  const known = (key: string) => Boolean(main.words[main.forms[key] ?? key] ?? main.words[key]);
  const extra: Dictionary = { meta: { count: 0, forms: 0, rare: 0 }, forms: {}, words: {} };
  for (const [word, entry] of Object.entries(dict.words)) if (!known(word)) extra.words[word] = entry;
  for (const [form, lemma] of Object.entries(dict.forms)) {
    if (known(form)) continue;
    extra.forms[form] = lemma;
    extra.words[lemma] ??= dict.words[lemma];
  }
  extra.meta = {
    count: Object.keys(extra.words).length,
    forms: Object.keys(extra.forms).length,
    rare: Object.values(extra.words).filter((w) => w.r === 1).length,
  };
  await writeFile(join(OUT, 'dict.json'), JSON.stringify(extra));

  const lines = built.flatMap((v) => v.sets.flatMap((s) => s.lines));
  console.log(`${built.length} 位英雄、${lines.length} 句、${lines.reduce((n, l) => n + l.audio.length, 0)} 個音檔；${translated} 句有中文；補充詞典 ${extra.meta.count} 個字`);
  console.log('沒有台詞的英雄：', built.filter((v) => !v.sets.length).map((v) => v.champion).join('、') || '無');
}

main().catch((error) => {
  console.error('整理語音台詞失敗：', error);
  process.exit(1);
});
