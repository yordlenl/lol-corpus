import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Champion, ChampionSummary } from './types.ts';
import { groupLabel, sectionLabel, skinLabel, voiceUrl } from './voices.ts';

const read = <T>(file: string) => JSON.parse(readFileSync(`public/data/${file}`, 'utf8')) as T;
const ahri = read<Champion>('champions/Ahri.json');
const champions = read<ChampionSummary[]>('champions.json');

describe('語音台詞的網址和名稱', () => {
  it('有 mp3 用 mp3，沒有才用 ogg；檔名裡的特殊字元要編碼', () => {
    expect(voiceUrl({ file: 'Ahri_Original_Move_0.ogg' })).toBe('https://wiki.leagueoflegends.com/en-us/images/transcoded/Ahri_Original_Move_0.ogg/Ahri_Original_Move_0.ogg.mp3');
    expect(voiceUrl({ file: 'Nunu_&_Willump_1.ogg', ogg: true })).toBe('https://wiki.leagueoflegends.com/en-us/images/Nunu_%26_Willump_1.ogg');
  });

  it('情境：固定的用中文，技能、英雄用官方繁中名，沒對照的留英文', () => {
    expect(sectionLabel('Movement / First Move')).toBe('移動／第一次移動');
    expect(sectionLabel('Ability Casting / Using Charm', ahri)).toBe(`技能／${ahri.spells[2].name.zh_TW}`);
    expect(sectionLabel('Something New')).toBe('Something New');
    expect(groupLabel('First Encounter with Yasuo', champions)).toBe('初次遇到 犽宿');
    expect(groupLabel('Killing a Champion', champions)).toBe('擊殺英雄');
    expect(groupLabel('First Encounter with a Yordle', champions)).toBe('First Encounter with a Yordle');
  });

  it('造型：對到官方造型名用繁中名', () => {
    const star = ahri.skins.find((s) => s.name.en === 'Star Guardian Ahri')!;
    expect(skinLabel('Star Guardian', ahri)).toBe(star.name.zh_TW);
    expect(skinLabel('Classic', ahri)).toBe('經典');
    expect(skinLabel('Announcer / Invasion', ahri)).toBe('播報員／Invasion');
  });
});
