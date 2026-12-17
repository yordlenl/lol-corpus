import { describe, expect, it } from 'vitest';
import type { Quote } from '../../src/shared/types.ts';
import { convertVoice } from '../migrate-quotes.ts';
import { type DubFile, type QuotesFile, validateDub, validateQuotes, withDub } from './quotes.ts';

const WIKI = 'https://wiki.leagueoflegends.com/en-us';

function quote(champion: string, event: 'pick' | 'ban', patch: Partial<Quote> = {}): Quote {
  return {
    id: `${champion}/base/${event}-1`,
    champion,
    voiceSet: 'base',
    event,
    text: { en: '"Hello."', zh_TW: '你好。', zh_CN: '你好。', ko: '' },
    audio: { en: `${WIKI}/images/a.mp3`, zh_TW: '', zh_CN: '', ko: '' },
    translation: { en: 'original', zh_TW: 'learning', zh_CN: 'learning', ko: '' },
    source: `${WIKI}/Ahri/Audio?oldid=123`,
    ...patch,
  };
}

const file = (quotes: Quote[]): QuotesFile => ({
  schema: 1,
  attribution: '',
  license: 'CC-BY-SA-3.0',
  licenseUrl: '',
  derivedFrom: '',
  quotes,
});

describe('台詞檢查', () => {
  it('每位英雄都有選用和禁用就通過', () => {
    expect(() => validateQuotes(file([quote('Ahri', 'pick'), quote('Ahri', 'ban')]), ['Ahri'])).not.toThrow();
  });

  it('缺禁用台詞會報錯', () => {
    expect(() => validateQuotes(file([quote('Ahri', 'pick')]), ['Ahri'])).toThrow('缺少禁用台詞：Ahri');
  });

  it('網址不是 LoL Wiki 會報錯', () => {
    const bad = quote('Ahri', 'pick', { audio: { en: 'https://evil.example/a.mp3', zh_TW: '', zh_CN: '', ko: '' } });
    expect(() => validateQuotes(file([bad, quote('Ahri', 'ban')]), ['Ahri'])).toThrow('LoL Wiki');
  });

  it('英文裡有中文字會報錯', () => {
    const bad = quote('Ahri', 'pick', { text: { en: '你好', zh_TW: '你好', zh_CN: '你好', ko: '' } });
    expect(() => validateQuotes(file([bad, quote('Ahri', 'ban')]), ['Ahri'])).toThrow('英文裡有中文字');
  });

  it('id 重複會報錯', () => {
    expect(() => validateQuotes(file([quote('Ahri', 'pick'), quote('Ahri', 'pick'), quote('Ahri', 'ban')]), ['Ahri'])).toThrow('重複');
  });
});

describe('從 lol-english 轉換', () => {
  it('轉成新格式，繁中由簡中字形轉換，兩行都標學習譯文', () => {
    const q = convertVoice('Aatrox', {
      id: 'pick-1',
      event: 'pick',
      textEn: '"Now, hear the silence of annihilation!"',
      textZh: '现在，聆听湮灭的寂静！',
      translationKind: 'learning',
      audioEn: `${WIKI}/images/a.mp3`,
      sourceUrl: `${WIKI}/Aatrox/Audio?oldid=1`,
    });
    expect(q.id).toBe('Aatrox/base/pick-1');
    expect(q.text).toEqual({ en: '"Now, hear the silence of annihilation!"', zh_TW: '現在，聆聽湮滅的寂靜！', zh_CN: '现在，聆听湮灭的寂静！', ko: '' });
    expect(q.translation).toEqual({ en: 'original', zh_TW: 'learning', zh_CN: 'learning', ko: '' });
    expect(q.audio.ko).toBe('');
  });
});

describe('官方國服配音', () => {
  const dub = (lines: Record<string, string>): DubFile => ({ schema: 1, note: '', lines });

  it('選用、禁用各接到同一位英雄的同一種語音；有聽寫稿就換掉簡中那行並標明', () => {
    const pick = withDub(quote('Ahri', 'pick'), '103', dub({ 'Ahri/base/pick-1': '聪明的狐狸。' }));
    expect(pick.audio.zh_CN).toMatch(/^https:\/\/raw\.communitydragon\.org\/.+\/zh_cn\/v1\/champion-choose-vo\/103\.ogg$/);
    expect(pick.text).toMatchObject({ en: '"Hello."', zh_TW: '你好。', zh_CN: '聪明的狐狸。' });
    expect(pick.translation).toMatchObject({ zh_TW: 'learning', zh_CN: 'dub' });
  });

  it('沒有聽寫稿的：有原聲，文字照舊是學習譯文', () => {
    const ban = withDub(quote('Ahri', 'ban'), '103', dub({}));
    expect(ban.audio.zh_CN).toContain('champion-ban-vo/103.ogg');
    expect(ban.text.zh_CN).toBe('你好。');
    expect(ban.translation.zh_CN).toBe('learning');
  });

  it('聽寫稿對不到台詞、混了英文或繁體字會報錯', () => {
    const quotes = [quote('Ahri', 'pick')];
    expect(() => validateDub(dub({ 'Ahri/base/pick-1': '来吧，试试看。' }), quotes)).not.toThrow();
    expect(() => validateDub(dub({ 'Nobody/base/pick-1': '来吧' }), quotes)).toThrow('對不到台詞');
    expect(() => validateDub(dub({ 'Ahri/base/pick-1': '来吧 OK' }), quotes)).toThrow('內容不對');
    expect(() => validateDub(dub({ 'Ahri/base/pick-1': '來吧' }), quotes)).toThrow('繁體字');
  });
});
