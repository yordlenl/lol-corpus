// 語音台詞的中文：content/voices-zh.json 是國服配音的逐字稿（簡中），繁中由它轉換。
import { toTraditional } from './chinese.ts';

export interface VoicesZhFile {
  schema: number;
  note: string;
  /** 英雄 → 英文原句（和 LoL Wiki 一字不差）→ 國服台詞 */
  champions: Record<string, Record<string, string>>;
}

/** 地名、種族：國服 → 台服官方譯名（都查過官方繁中資料） */
const PLACES: Record<string, string> = {
  德玛西亚: '蒂瑪西亞',
  诺克萨斯: '諾克薩斯',
  艾欧尼亚: '愛歐尼亞',
  恕瑞玛: '蘇瑞瑪',
  弗雷尔卓德: '弗雷爾卓德',
  皮尔特沃夫: '皮爾托福',
  皮城: '皮爾托福',
  祖安: '佐恩',
  比尔吉沃特: '比爾吉沃特',
  暗影岛: '闇影島',
  班德尔: '班德爾',
  约德尔: '約德爾',
  瓦洛兰: '瓦羅蘭',
  巨神峰: '巨石峰',
  瓦斯塔亚: '梵斯塔雅',
  亚扎卡纳: '阿薩卡納',
};

/**
 * 國服台詞 → 繁體：英雄名和地名換成台服官方譯名，其他只換字形、不改用語。
 * names 是英雄名的 [國服, 台服]；一個字的名字（慎、劫、霞…）會和一般用字撞在一起，不換。
 */
export function toTaiwan(text: string, names: Array<[string, string]>): string {
  const table = [...names.filter(([cn]) => cn.length >= 2), ...Object.entries(PLACES)].sort((a, b) => b[0].length - a[0].length);
  // 先把專有名詞換成代號，轉完字形再放回台服譯名，免得譯名又被轉一次
  const held: string[] = [];
  let out = text;
  for (const [cn, tw] of table) {
    if (!out.includes(cn)) continue;
    out = out.replaceAll(cn, String.fromCharCode(0xe000 + held.length));
    held.push(tw);
  }
  return toTraditional(out).replace(/[-]/g, (ch) => held[ch.charCodeAt(0) - 0xe000]);
}
