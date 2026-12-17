// <lol-quote>：一句台詞：情境、播放英文和國服的原聲、三行文字（標示學習譯文）、來源連結。
import { css, html, LitElement, nothing } from 'lit';
import { collection } from '../collection.ts';
import { sentenceCardId } from '../db.ts';
import type { Lang, PracticeState, Quote, SourceRef } from '../types.ts';
import { playAudio, type PlayState, stopAudio } from '../player.ts';
import { define } from './define.ts';
import { themeStyles } from './styles.ts';
import './trilingual.ts';

const EVENT_LABELS: Record<string, string> = { pick: '選用台詞', ban: '禁用台詞' };

/** 有原聲的語言（依序排按鈕） */
const VOICES = [
  ['en', '英文原聲'],
  ['zh_CN', '國服原聲'],
] as const;
type VoiceLang = (typeof VOICES)[number][0];

export class LolQuote extends LitElement {
  static properties = {
    quote: { attribute: false },
    mode: {},
    practice: { attribute: false },
    state: { state: true },
    voice: { state: true },
  };

  static styles = [
    themeStyles,
    css`
      :host {
        display: block;
      }
      .head {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 12px;
        align-items: center;
        margin-bottom: 6px;
        font-size: 0.85em;
        color: var(--lol-muted, inherit);
      }
      .event {
        font-weight: 600;
        color: var(--lol-accent, inherit);
      }
      button:not(.collect) {
        min-height: 36px;
        padding: 0 14px;
        font: inherit;
        color: var(--lol-button-text, inherit);
        background: var(--lol-button-bg, transparent);
        border: 1px solid var(--lol-accent, currentColor);
        border-radius: var(--lol-button-radius, 0);
        cursor: pointer;
      }
      a {
        color: var(--lol-muted, inherit);
      }
      .error {
        margin-top: 6px;
        font-size: 0.85em;
        color: var(--lol-danger, #d6455d);
      }
      .badge {
        margin-left: 0;
      }
      .collect {
        margin-left: auto;
      }
    `,
  ];

  declare quote: Quote | undefined;
  declare mode: 'read' | 'practice';
  declare practice: PracticeState | undefined;
  declare state: PlayState;
  /** 正在播哪一種語言 */
  declare voice: VoiceLang;

  constructor() {
    super();
    this.mode = 'read';
    this.state = 'idle';
    this.voice = 'en';
  }

  private onCollection = () => this.requestUpdate();

  connectedCallback() {
    super.connectedCallback();
    collection.addEventListener('change', this.onCollection);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    collection.removeEventListener('change', this.onCollection);
    stopAudio(this);
  }

  /** 台詞只有一句，整句收；有原聲就一起存（第四階段聽寫用） */
  private async collect() {
    const q = this.quote!;
    await collection.addSentence({
      unit: { text: { en: q.text.en, zh_TW: q.text.zh_TW, zh_CN: q.text.zh_CN }, alignment: 'sentence' },
      source: { type: 'quote', id: q.id },
      ...(q.audio.en ? { audio: q.audio.en } : {}),
    });
  }

  private toggle(lang: VoiceLang) {
    const busy = this.state === 'playing' || this.state === 'loading';
    if (busy && this.voice === lang) return stopAudio(this);
    stopAudio();
    this.voice = lang;
    playAudio(this.quote!.audio[lang], this, (state) => (this.state = state));
  }

  private playButton(lang: VoiceLang, label: string) {
    const state = this.voice === lang ? this.state : 'idle';
    const text = state === 'playing' ? '■ 停止' : state === 'loading' ? '載入中…' : `▶ ${label}`;
    return html`<button type="button" data-voice=${lang} @click=${() => this.toggle(lang)}>${text}</button>`;
  }

  render() {
    const q = this.quote;
    if (!q) return nothing;
    const source: SourceRef = { type: 'quote', id: q.id };
    const badges: Partial<Record<Lang, string>> = {};
    for (const lang of ['zh_TW', 'zh_CN'] as const) {
      if (q.translation[lang] === 'learning') badges[lang] = '學習譯文';
      if (q.translation[lang] === 'dub') badges[lang] = '國服配音聽寫';
    }
    // 挖空時不能播原聲、不顯示來源（會洩漏答案）
    const practicing = this.mode === 'practice' && !this.practice?.revealed;
    // 非語言聲音、虛構語言沒有英文可以練，不能收
    const canCollect = this.mode === 'read' && !q.nonverbal && !q.fictionalLanguage;
    const collected = collection.has(sentenceCardId(source, q.text.en));
    return html`
      <div class="head">
        <span class="event">${EVENT_LABELS[q.event] ?? q.event}</span>
        ${q.nonverbal ? html`<span class="badge">非語言聲音</span>` : nothing}
        ${q.fictionalLanguage ? html`<span class="badge">虛構語言</span>` : nothing}
        ${practicing ? nothing : VOICES.map(([lang, label]) => (q.audio[lang] ? this.playButton(lang, label) : nothing))}
        ${practicing ? nothing : html`<a href=${q.source} target="_blank" rel="noopener">來源</a>`}
        ${canCollect
          ? html`<button class="collect" type="button" ?disabled=${collected} @click=${this.collect}>
              ${collected ? '已收藏句子' : '＋ 收藏句子'}
            </button>`
          : nothing}
      </div>
      <lol-trilingual
        .text=${{ en: q.text.en, zh_TW: q.text.zh_TW, zh_CN: q.text.zh_CN }}
        .badges=${badges}
        .source=${source}
        .mode=${this.mode}
        .practice=${this.practice}
        .wordsClickable=${!q.nonverbal && !q.fictionalLanguage}
      ></lol-trilingual>
      ${this.state === 'error' ? html`<div class="error">原聲暫時無法播放（需要網路連線）</div>` : nothing}
    `;
  }
}

define('lol-quote', LolQuote);

declare global {
  interface HTMLElementTagNameMap {
    'lol-quote': LolQuote;
  }
}
