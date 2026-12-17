// 全部英文語音台詞：音檔網址、畫面上的中文名稱。名稱盡量用官方的英雄名、技能名、造型名。
import type { Champion, ChampionSummary, VoiceAudio } from './types.ts';

const WIKI_IMAGES = 'https://wiki.leagueoflegends.com/en-us/images/';

/** LoL Wiki 上的音檔網址（有 mp3 就用 mp3，iPad 都能播） */
export function voiceUrl(audio: VoiceAudio): string {
  const name = encodeURIComponent(audio.file);
  return WIKI_IMAGES + (audio.ogg ? name : `transcoded/${name}/${name}.mp3`);
}

const SECTIONS: Record<string, string> = {
  Movement: '移動',
  'First Move': '第一次移動',
  Moving: '移動中',
  'Long Move': '長距離移動',
  Attack: '攻擊',
  Attacking: '攻擊中',
  'Basic Attacking': '普通攻擊',
  'Ability Casting': '技能',
  'Kills and Objectives': '擊殺與目標',
  'First Encounter': '初次遇到',
  'Other Gameplay': '其他',
  Other: '其他',
  Pinging: '標記',
  Transforming: '變身',
  Death: '死亡',
  Recall: '回城',
  Taunt: '嘲諷',
  Joke: '笑話',
  Laugh: '大笑',
  Dance: '跳舞',
  Shopping: '購物',
  Unsorted: '未分類',
  Idle: '閒置',
  'Game Start': '遊戲開始',
  'Game Conclusion': '遊戲結束',
  'Multikill Announcements': '連殺播報',
  'Spree Announcements': '連續擊殺播報',
  'Kill Announcements': '擊殺播報',
  'Objective Announcements': '目標播報',
  'General Announcements': '一般播報',
  'Co-op vs. AI Responses': '電腦對戰回應',
};

const GROUPS: Record<string, string> = {
  'Killing a Champion': '擊殺英雄',
  Respawn: '重生',
  'Placing a Ward': '放置守衛',
  'Destroying a Ward': '摧毀守衛',
  'Destroying a Turret': '摧毀防禦塔',
  'Scoring a Pentakill': '五連殺',
  'Scoring a Quadra Kill': '四連殺',
  'Scoring a Triple Kill': '三連殺',
  'Scoring First Blood': '首殺',
  'Scoring an Assist': '助攻',
  'Taunt Response': '回應嘲諷',
  'Joke Response': '回應笑話',
  'Buying an Item': '購買裝備',
  'Opening the Shop': '打開商店',
  'Attacking Baron Nashor': '攻擊巴龍',
  'Attacking the Dragon': '攻擊飛龍',
  'Attacking Rift Herald': '攻擊預示者',
  'Leveling Up': '升級',
  'Ranking up an Ability': '提升技能等級',
  'Hitting a Champion': '命中英雄',
  'Hitting an Enemy': '命中敵人',
  'Attacking a Champion': '攻擊英雄',
  'Match Start': '對戰開始',
  'Player Team Victory': '我方勝利',
  'Player Team Defeat': '我方戰敗',
  "'On My Way'": '「正在路上」',
  "'Danger'": '「危險」',
  "'Assist Me'": '「請求協助」',
  "'Enemy Missing'": '「敵人消失」',
};

const TABS: Record<string, string> = { Classic: '經典', Announcer: '播報員', General: '一般', Original: '原版' };

/** 段落名稱，例如「Movement / First Move」→「移動／第一次移動」；「Using 技能」用官方技能名；沒有對照的留英文 */
export function sectionLabel(section: string, champion?: Pick<Champion, 'passive' | 'spells'>): string {
  return section
    .split(' / ')
    .map((part) => {
      if (SECTIONS[part]) return SECTIONS[part];
      const using = /^Using (.+)$/.exec(part)?.[1];
      const ability = using && champion ? [champion.passive, ...champion.spells].find((a) => a.name.en.toLowerCase() === using.toLowerCase()) : undefined;
      return ability ? ability.name.zh_TW : part;
    })
    .join('／');
}

/** 情境名稱，例如「First Encounter with Yasuo」→「初次遇到 犽宿」；英雄名用官方繁中名，沒有對照的留英文 */
export function groupLabel(group: string, champions: Array<Pick<ChampionSummary, 'name'>>): string {
  if (GROUPS[group]) return GROUPS[group];
  const m = /^(First Encounter with|Killing|Taunting|Attacking)(?: an?)?(?: Enemy)? (.+)$/.exec(group);
  const name = m && champions.find((c) => c.name.en === m[2])?.name.zh_TW;
  if (!m || !name) return group;
  const verb = { 'First Encounter with': '初次遇到', Killing: '擊殺', Taunting: '嘲諷', Attacking: '攻擊' }[m[1]];
  return `${verb} ${name}`;
}

/** 造型語音的名稱：對到官方造型名就用繁中名，對不到的留英文（Wiki 的寫法） */
export function skinLabel(name: string, champion?: Pick<Champion, 'name' | 'skins'>): string {
  return name
    .split(' / ')
    .map((part) => {
      if (TABS[part]) return TABS[part];
      const key = part.toLowerCase();
      const hit = champion?.skins.find((s) => s.name.en.toLowerCase() === key || s.name.en.toLowerCase() === `${key} ${champion.name.en.toLowerCase()}`);
      return hit ? hit.name.zh_TW : part;
    })
    .join('／');
}
