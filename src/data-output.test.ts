// 檢查 npm run data 產出的資料（存在倉庫裡的 public/data、public/img）。
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findSimplified } from '../scripts/data/chinese.ts';
import { CLIENT_UI } from '../scripts/data/client-ui.ts';
import { DDRAGON_VERSION } from '../scripts/data/config.ts';
import type {
  Champion,
  ChampionSummary,
  ChampionVoices,
  ChromaGroup,
  Collectible,
  CollectionLabels,
  Dictionary,
  Item,
  Meta,
  RuneData,
  SkinCard,
  SummonerSpell,
  Tri,
  Rich,
} from './shared/types.ts';
import { richToPlain, ruby, rubyParts } from './shared/text.ts';

const PUBLIC = new URL('../public/', import.meta.url);
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`data/${path}`, PUBLIC), 'utf8')) as T;

const meta = read<Meta>('meta.json');
const index = read<ChampionSummary[]>('champions.json');
const champions = index.map((c) => read<Champion>(`champions/${c.id}.json`));
const items = read<Item[]>('items.json');
const runes = read<RuneData>('runes.json');
const summoners = read<SummonerSpell[]>('summoners.json');
const dict = read<Dictionary>('dict.json');
const skinCards = read<SkinCard[]>('collection/skins.json');
const chromas = read<ChromaGroup[]>('collection/chromas.json');
const collectibles = {
  emotes: read<Collectible[]>('collection/emotes.json'),
  icons: read<Collectible[]>('collection/icons.json'),
  wards: read<Collectible[]>('collection/wards.json'),
  finishers: read<Collectible[]>('collection/finishers.json'),
};
const labels = read<CollectionLabels>('collection/labels.json');

/** Riot 台服官方資料裡本來就有的簡體字（不是我們轉換造成的），列在這裡；出現新的就要檢查 */
const OFFICIAL_KNOWN = new Set(['并']);
/**
 * 收藏頁資料裡的：雇（雇主）、祢 是繁體也通用的字，只是檢查表把它們當成簡體；
 * 强、嘘、赛、铜 是台服資料本身就寫成簡體（一個表情「鵝鵝强化」「嘘」和一個頭像「2016 赛季 - 5v5 铜牌」）。
 */
const COLLECTION_KNOWN = new Set(['雇', '祢', '强', '嘘', '赛', '铜']);

describe('遊戲資料', () => {
  it('版本與設定一致', () => {
    expect(meta.ddragon).toBe(DDRAGON_VERSION);
  });

  it('英雄 173 位，每位都有被動、四個技能、選用和禁用台詞', () => {
    expect(champions).toHaveLength(173);
    for (const c of champions) {
      expect(c.spells.map((s) => s.slot)).toEqual(['Q', 'W', 'E', 'R']);
      expect(c.quotes.some((q) => q.event === 'pick') && c.quotes.some((q) => q.event === 'ban')).toBe(true);
    }
    expect(champions.reduce((n, c) => n + c.quotes.length, 0)).toBe(346);
  });

  it('簡中的英雄名放在 name、稱號放在 title（已對調回來）', () => {
    const ahri = index.find((c) => c.id === 'Ahri')!;
    expect(ahri.name).toMatchObject({ en: 'Ahri', zh_TW: '阿璃', zh_CN: '阿狸' });
    expect(ahri.title.zh_CN).toBe('九尾妖狐');
  });

  it('裝備名稱不重複，也沒有其他模式的 6 位數 ID', () => {
    expect(new Set(items.map((i) => i.name.en)).size).toBe(items.length);
    expect(items.every((i) => i.id.length <= 4)).toBe(true);
    expect(items.filter((i) => i.name.en === "Archangel's Staff").map((i) => i.id)).toEqual(['3003']);
  });

  it('裝備分成起始、基礎、中間件、傳說四區（官方等級）', () => {
    const tierOf = (name: string) => items.find((i) => i.name.en === name)!.tier;
    expect(new Set(items.map((i) => i.tier))).toEqual(new Set(['starter', 'basic', 'epic', 'legendary']));
    expect(tierOf("Doran's Blade")).toBe('starter');
    expect(tierOf('Health Potion')).toBe('starter');
    expect(tierOf('Long Sword')).toBe('basic');
    expect(tierOf('Boots')).toBe('basic');
    expect(tierOf("Berserker's Greaves")).toBe('epic');
    expect(tierOf('Swiftmarch')).toBe('legendary');
    expect(tierOf("Rabadon's Deathcap")).toBe('legendary');
  });

  it('裝備的職業是官方欄位', () => {
    const rolesOf = (name: string) => items.find((i) => i.name.en === name)!.roles;
    expect(rolesOf('Infinity Edge')).toEqual(['Marksman']);
    expect(rolesOf('Sunfire Aegis')).toEqual(['Tank']);
    expect(rolesOf("Rabadon's Deathcap")).toEqual(['Mage']);
    expect(rolesOf('Moonstone Renewer')).toEqual(['Support']);
    expect(rolesOf("Doran's Blade")).toEqual(['Fighter', 'Marksman', 'Assassin']);
  });

  it('升級後的裝備（例如芬布爾之冬）有收進來、標明由哪一件升級，商店格子不列', () => {
    const byId = new Map(items.map((i) => [i.id, i]));
    const chain = (id: string) => byId.get(id)!.upgradesTo ?? [];
    expect(chain('3119')).toEqual(['3121']); // 凜冬將至 → 芬布爾之冬
    expect(chain('3004')).toEqual(['3042']); // 魔劍正宗 → 終極魔劍
    expect(chain('3003')).toEqual(['3040']); // 大天使之杖 → 熾天使的擁抱
    expect(chain('2526')).toEqual(['2530']); // 低語之環 → 歌謠之冠
    expect(chain('3865')).toEqual(['3866']); // 世界地圖 → 符文指針 → 跨界獎賞 → 五件輔助傳說裝備
    expect(chain('3866')).toEqual(['3867']);
    expect(chain('3867')).toHaveLength(5);
    const only = items.filter((i) => i.upgradeOnly).map((i) => i.id).sort();
    expect(only).toEqual(['2530', '3040', '3042', '3121', '3866', '3867']);
    for (const id of only) {
      const it = byId.get(id)!;
      const source = byId.get(it.upgradedFrom!)!;
      expect(source.upgradesTo).toContain(id);
      expect(it.tier).toBe(source.tier);
    }
    for (const id of chain('3867')) expect(byId.get(id)!.upgradedFrom).toBe('3867');
  });

  it('升級後裝備的描述是官方文字，即時計算的數字標成空缺（三種語言都有標）', () => {
    const gaps = (text: Rich) => (typeof text === 'string' ? [] : text.filter((r) => typeof r !== 'string' && r[1] === 'gap'));
    const fimbulwinter = items.find((i) => i.id === '3121')!;
    for (const text of Object.values(fimbulwinter.description)) expect(gaps(text)).toHaveLength(1);
    expect(richToPlain(fimbulwinter.description.zh_TW)).toContain('獲得□生命');
    // 符文指針的任務金額 Data Dragon 寫 0，遊戲文字檔有正確的數字
    expect(richToPlain(items.find((i) => i.id === '3866')!.description.en)).toContain('Earn 800 gold');
    // 終極魔劍沒有即時計算的數字
    expect(gaps(items.find((i) => i.id === '3042')!.description.en)).toHaveLength(0);
  });

  it('所有裝備描述都沒有留下沒處理的代號', () => {
    for (const it of items) for (const text of Object.values(it.description)) expect(richToPlain(text)).not.toMatch(/@\w+@|\{\{|%i:/);
  });

  it('世界地圖（描述原本是空的）補上了三語官方描述', () => {
    const atlas = items.find((i) => i.id === '3865')!;
    expect(atlas.name.zh_TW).toBe('世界地圖');
    expect(atlas.tier).toBe('starter');
    expect(atlas.roles).toContain('Support');
    for (const text of Object.values(atlas.description)) {
      expect(richToPlain(text)).toMatch(/400/);
      expect(richToPlain(text)).not.toMatch(/[@%]i:|\{\{/);
    }
    expect(richToPlain(atlas.description.zh_TW)).toContain('輔助任務');
  });

  it('符文有五系，每系一排基石加三排小符文；屬性碎片三排', () => {
    expect(runes.trees).toHaveLength(5);
    for (const t of runes.trees) expect(t.slots).toHaveLength(4);
    expect(runes.shards).toHaveLength(3);
  });

  it('召喚師技能 9 個', () => {
    expect(summoners).toHaveLength(9);
  });

  it('所有圖示檔都在', () => {
    const icons = [
      ...index.map((c) => c.icon),
      ...champions.flatMap((c) => [c.passive.icon, ...c.spells.map((s) => s.icon)]),
      ...items.map((i) => i.icon),
      ...runes.trees.flatMap((t) => [t.icon, ...t.slots.flat().map((r) => r.icon)]),
      ...runes.shards.flatMap((r) => r.shards.map((s) => s.icon)),
      ...summoners.map((s) => s.icon),
    ];
    const missing = icons.filter((icon) => !existsSync(new URL(icon, PUBLIC)));
    expect(missing).toEqual([]);
  });
});

describe('韓文（漢諺混寫，只顯示）', () => {
  const parts = (text: Rich | undefined) => rubyParts(richToPlain(text ?? ''));
  const koTexts = (): Rich[] => {
    const out: Rich[] = [];
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        const t = v as { en?: unknown; zh_TW?: unknown; ko?: Rich };
        if (t.en !== undefined && t.zh_TW !== undefined && t.ko !== undefined) out.push(t.ko);
        else Object.values(v).forEach(walk);
      }
    };
    walk([champions, index, items, runes, summoners, skinCards, chromas, collectibles]);
    return out;
  };

  it('英雄的名字、稱號、技能都有韓文；裝備、符文、召喚師技能也有', () => {
    for (const c of champions) {
      expect(c.name.ko, c.id).toBeTruthy();
      expect(c.title.ko, c.id).toBeTruthy();
      expect(c.passive.description.ko, c.id).toBeTruthy();
      for (const sp of c.spells) expect(sp.description.ko, `${c.id} ${sp.slot}`).toBeTruthy();
    }
    expect(items.filter((i) => i.name.ko).length).toBe(items.length);
    expect(runes.trees.every((t) => t.name.ko && t.slots.flat().every((r) => r.name.ko && r.long.ko))).toBe(true);
    expect(summoners.every((s) => s.name.ko && s.description.ko)).toBe(true);
    expect(meta.counts.koreanTexts).toBeGreaterThan(20000);
  });

  it('英雄名是官方韓文原文，沒有被轉成漢字，上面標英文名；稱號裡的漢字詞有轉', () => {
    const lux = champions.find((c) => c.id === 'Lux')!;
    expect(parts(lux.name.ko)).toEqual([['럭스', 'Lux']]);
    expect(parts(lux.title.ko)).toEqual([['光明', '광명'], '의 ', ['少女', '소녀']]);
    const leeSin = champions.find((c) => c.id === 'LeeSin')!;
    expect(parts(leeSin.name.ko)).toEqual([['리 신', 'Lee Sin']]);
  });

  it('台詞沒有官方韓文，不放', () => {
    expect(champions.every((c) => c.quotes.every((q) => !q.text.ko))).toBe(true);
  });

  it('每個標註不是「漢字配同樣字數的諺文」，就是「諺文外來語配原文」，沒有殘缺的標註符號', () => {
    let count = 0;
    let loans = 0;
    for (const text of koTexts()) {
      const plain = richToPlain(text);
      for (const part of rubyParts(plain)) {
        if (typeof part === 'string') {
          expect(part, plain).not.toMatch(/[\uFFF9-\uFFFB]/);
          continue;
        }
        if (/[가-힣]/.test(part[0])) {
          loans++;
          expect(part[0], plain).toMatch(/^[가-힣0-9 ]+$/);
          expect(part[1], plain).toMatch(/^[A-Za-z][A-Za-zÀ-ž '’.&-]*$/);
          continue;
        }
        count++;
        expect(part[0], plain).toMatch(/^\p{Script=Han}+$/u);
        expect(part[1], plain).toMatch(/^[가-힣]+$/);
        expect([...part[0]].length, plain).toBe(part[1].length);
      }
      // 有格式的文字：標註不會被切在兩個片段中間
      if (typeof text !== 'string') for (const run of text) expect(rubyParts(typeof run === 'string' ? run : run[0]).join('')).not.toMatch(/[\uFFF9-\uFFFB]/);
    }
    expect(count).toBeGreaterThan(50000);
    expect(loans).toBeGreaterThan(40000);
  });

  it('照遊戲裡的意思選字：再使用待機時間的「待機」、敵人的「敵」', () => {
    const all = koTexts().map((t) => richToPlain(t)).join('\n');
    expect(all).toContain(ruby('待機', '대기'));
    expect(all).not.toContain(ruby('大氣', '대기'));
    expect(all).toContain(ruby('敵', '적'));
    expect(all).not.toContain(ruby('童顔', '동안'));
  });
});

describe('韓文外來語', () => {
  const top = (text: Rich | undefined) => rubyParts(richToPlain(text ?? '')).filter((p) => typeof p !== 'string');

  it('스킬、에너지、레벨 上面標英文；同一句的漢字詞照樣標諺文', () => {
    const passive = champions.find((c) => c.id === 'Lux')!.passive.description.ko;
    expect(top(passive)).toEqual(expect.arrayContaining([['스킬', 'skill'], ['에너지', 'energy'], ['레벨', 'level'], ['攻擊', '공격']]));
  });

  it('固有詞不會被當成外來語：「～라면」（如果）不是 ramen、「쓰러트리다」（打倒）裡沒有 tree', () => {
    const text = JSON.stringify(champions);
    expect(text).not.toContain(ruby('라면', 'ramen'));
    for (const c of champions) for (const s of c.skins) for (const [ko] of top(s.description?.ko)) expect(['어둠', '겨울', '바다', '사랑', '나무']).not.toContain(ko);
  });
});

describe('語音台詞', () => {
  const voices = champions.map((c) => JSON.parse(readFileSync(new URL(`voices/${c.id}.json`, PUBLIC), 'utf8')) as ChampionVoices);
  const lines = voices.flatMap((v) => v.sets.flatMap((s) => s.lines));

  it('選用、禁用每一句都有國服原聲，連 CommunityDragon 上同一位英雄的同一種語音', () => {
    for (const c of champions) {
      for (const q of c.quotes) {
        expect(q.audio.zh_CN, q.id).toMatch(new RegExp(`/zh_cn/v1/champion-${q.event === 'pick' ? 'choose' : 'ban'}-vo/${c.key}\\.ogg$`));
      }
    }
    const quotes = champions.flatMap((c) => c.quotes);
    expect(quotes.filter((q) => q.translation.zh_CN === 'dub').length).toBeGreaterThan(290);
    expect(champions.find((c) => c.id === 'JarvanIV')!.quotes.find((q) => q.event === 'pick')!.text.zh_CN).toBe('犯我德邦者，虽远必诛！');
  });

  it('每位英雄都有一份英文語音（只有不會說話的雷珂煞是空的），來源是固定版本的 Wiki 頁', () => {
    expect(voices.filter((v) => !v.sets.length).map((v) => v.champion)).toEqual(['RekSai']);
    expect(voices.every((v) => /^https:\/\/wiki\.leagueoflegends\.com\/en-us\/.+\/Audio\?oldid=\d+$/.test(v.source))).toBe(true);
    expect(lines.length).toBeGreaterThan(42000);
  });

  it('國服台詞：簡中、繁中成對；人名地名用台服譯名，繁中那行沒有簡體字', () => {
    const translated = lines.filter((l) => l.zh_CN || l.zh_TW);
    expect(translated.length).toBeGreaterThan(3000);
    for (const l of translated) {
      expect(l.zh_CN && l.zh_TW, l.text).toBeTruthy();
      expect(findSimplified(l.zh_TW!), l.zh_TW).toEqual([]);
      expect(l.zh_TW, l.text).not.toMatch(/德瑪西亞|祖安|艾歐尼亞|恕瑞瑪/);
    }
    const yasuo = voices.find((v) => v.champion === 'Yasuo')!.sets.flatMap((s) => s.lines);
    expect(yasuo.find((l) => l.text === '"It\'s just death. Nothing serious."')).toMatchObject({ zh_CN: '死亡而已，没什么大不了的。', zh_TW: '死亡而已，沒什麼大不了的。' });
  });

  it('每句都有台詞和音檔，文字裡沒有殘留的網頁標籤或符號碼', () => {
    for (const l of lines) {
      expect(l.text && l.section && l.audio.length, l.text).toBeTruthy();
      expect(l.text).not.toMatch(/<[a-z/]|&[a-z]+;|&#/i);
      for (const a of l.audio) expect(a.file, l.text).toMatch(/^\S+\.(ogg|mp3|wav)$/i);
    }
  });
});

describe('收藏頁的資料（CommunityDragon 官方三語）', () => {
  it('每位英雄的造型從原版開始，原版就叫英雄名；大多數造型有故事介紹', () => {
    for (const c of champions) {
      expect(c.skins[0]).toMatchObject({ num: 0, name: c.name });
    }
    const ahri = champions.find((c) => c.id === 'Ahri')!;
    const kda = ahri.skins.find((s) => s.name.en === 'K/DA ALL OUT Ahri')!;
    expect(richToPlain(kda.description!.en)).toContain('K/DA');
    expect(richToPlain(kda.description!.zh_TW)).toMatch(/[\u4e00-\u9fff]/);
    expect(skinCards.length).toBe(champions.reduce((n, c) => n + c.skins.length, 0));
    expect(skinCards.filter((s) => s.story).length).toBeGreaterThan(1500);
  });

  it('炫彩、表情、頭像、偵察守衛、終結特效都有三語名稱和圖片網址', () => {
    expect(chromas.reduce((n, g) => n + g.chromas.length, 0)).toBeGreaterThan(6000);
    expect(collectibles.emotes.length).toBeGreaterThan(2000);
    expect(collectibles.icons.length).toBeGreaterThan(5000);
    expect(collectibles.wards.length).toBeGreaterThan(200);
    expect(collectibles.finishers).toHaveLength(6);
    for (const list of Object.values(collectibles)) {
      for (const it of list) {
        expect(it.name.en.trim()).not.toBe('');
        expect(it.name.zh_TW.trim()).not.toBe('');
        expect(it.image).toMatch(/^https:\/\/raw\.communitydragon\.org\/.+\.(png|jpg|jpeg)$/);
      }
    }
  });

  it('收藏頁的介面文字取自客戶端：十個欄目、五系符文標語、關鍵符文', () => {
    expect(Object.values(labels.tabs).map((t) => t.zh_TW)).toEqual(['英雄', '造型', '表情', '符文', '召喚師技能', '道具', '頭像', '偵察守衛', '炫彩造型', '終結特效']);
    expect(labels.runeTrees.Sorcery.slogan.zh_TW).toBe('釋放破壞');
    expect(labels.runeTrees.Sorcery.tagline.zh_TW).toBe('強化技能、資源掌控');
    expect(Object.keys(labels.runeTrees).sort()).toEqual(runes.trees.map((t) => t.key).sort());
    expect(labels.keystones.zh_TW).toBe('關鍵符文');
    expect(labels.spellModes.CLASSIC.zh_TW).toBe('經典模式');
  });

  it('召喚師技能有召喚師等級和可用模式', () => {
    for (const s of summoners) {
      expect(s.summonerLevel).toBeGreaterThan(0);
      expect(s.modes).toContain('CLASSIC');
    }
  });

  it('客戶端自己的介面圖片（按鈕框、面板外框、造型邊框、符文光環）都下載了', () => {
    expect(CLIENT_UI.filter(([name]) => !existsSync(new URL(`img/client/ui/${name}`, PUBLIC)))).toEqual([]);
  });

  it('每款造型都有官方的造型等級；原版是 base', () => {
    const allowed = new Set(['base', 'normal', 'rare', 'epic', 'legendary', 'mythic', 'ultimate', 'transcendent', 'exalted']);
    for (const c of champions) {
      expect(c.skins[0].rarity).toBe('base');
      for (const s of c.skins) expect(allowed.has(s.rarity)).toBe(true);
    }
    expect(champions.find((c) => c.id === 'Ahri')!.skins.find((s) => s.name.en === 'K/DA ALL OUT Ahri')!.rarity).toBe('epic');
  });

  it('客戶端介面圖都下載了', () => {
    expect(existsSync(new URL('home/home.jpg', PUBLIC))).toBe(true);
    for (const f of ['league-logo.svg', 'nav-collections.svg', 'collection-bg.png']) {
      expect(existsSync(new URL(`img/client/${f}`, PUBLIC))).toBe(true);
    }
  });
});

describe('繁中沒有簡體字', () => {
  it('台詞的繁中（OpenCC 轉換）', () => {
    const found = champions.flatMap((c) => c.quotes.flatMap((q) => findSimplified(q.text.zh_TW)));
    expect(found).toEqual([]);
  });

  it('詞典的繁體釋義', () => {
    const found = Object.values(dict.words).flatMap((w) => findSimplified(w.t ?? ''));
    expect([...new Set(found)]).toEqual([]);
  });

  it('台服官方文字只有已知的幾個字', () => {
    const texts: string[] = [];
    const add = (t: Tri<Rich>) => texts.push(richToPlain(t.zh_TW));
    for (const c of champions) {
      add(c.name);
      add(c.title);
      add(c.passive.name);
      add(c.passive.description);
      for (const s of c.spells) (add(s.name), add(s.description));
      for (const s of c.skins) add(s.name);
    }
    for (const i of items) (add(i.name), add(i.plaintext), add(i.description));
    for (const t of runes.trees) for (const r of t.slots.flat()) (add(r.name), add(r.long));
    for (const s of summoners) (add(s.name), add(s.description));
    const unexpected = [...new Set(texts.flatMap(findSimplified))].filter((ch) => !OFFICIAL_KNOWN.has(ch));
    expect(unexpected).toEqual([]);
  });

  it('收藏頁的台服官方文字（造型故事、炫彩、表情、頭像、守衛、終結特效）只有已知的幾個字', () => {
    const texts: string[] = [];
    const add = (t: Tri<Rich> | undefined) => t && texts.push(richToPlain(t.zh_TW));
    for (const c of champions) for (const s of c.skins) add(s.description);
    for (const g of chromas) for (const ch of g.chromas) add(ch.name);
    for (const list of Object.values(collectibles)) for (const it of list) (add(it.name), add(it.description));
    const unexpected = [...new Set(texts.flatMap(findSimplified))].filter((ch) => !COLLECTION_KNOWN.has(ch));
    expect(unexpected).toEqual([]);
  });
});
