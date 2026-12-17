// 英雄頁「台詞」分頁下半：這位英雄的全部英文語音台詞（文字和音檔都來自 LoL Wiki，用到才連網讀，不存在裝置上）。
// 上面選造型語音和情境，也可以搜尋；每句可以播原聲、點單字查詞。
import { html, nothing } from 'lit';
import { loadChampionIndex, loadVoices } from '../../shared/data.ts';
import { type PlayState, playAudio, stopAudio } from '../../shared/player.ts';
import type { Champion, ChampionSummary, ChampionVoices, SourceRef, VoiceAudio, VoiceLine } from '../../shared/types.ts';
import { groupLabel, sectionLabel, skinLabel, voiceUrl } from '../../shared/voices.ts';
import { LightElement } from '../light.ts';

/** 一次最多畫幾句，按「顯示更多」再往下 */
const PAGE = 60;

/** 大情境（斜線前面那段），例如「Movement / First Move」→「Movement」 */
const topOf = (line: VoiceLine) => line.section.split(' / ')[0];

/** 搜尋：每個字都要出現在台詞裡（英文不分大小寫、直彎引號都可以；中文也能找） */
export function matchesLine(line: VoiceLine, query: string): boolean {
  const plain = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'");
  const text = plain([line.text, line.zh_TW, line.zh_CN].filter(Boolean).join(' '));
  return plain(query).split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

export class ChampionVoiceList extends LightElement {
  static properties = {
    champion: { attribute: false },
    voices: { state: true },
    champions: { state: true },
    error: { state: true },
    set: { state: true },
    section: { state: true },
    query: { state: true },
    limit: { state: true },
    playing: { state: true },
    playState: { state: true },
  };

  declare champion: Champion | undefined;
  declare voices: ChampionVoices | undefined;
  declare champions: ChampionSummary[];
  declare error: boolean;
  declare set: number;
  declare section: string;
  declare query: string;
  declare limit: number;
  /** 正在播的音檔檔名 */
  declare playing: string;
  declare playState: PlayState;

  constructor() {
    super();
    this.champions = [];
    this.error = false;
    this.set = 0;
    this.section = '';
    this.query = '';
    this.limit = PAGE;
    this.playing = '';
    this.playState = 'idle';
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    stopAudio(this);
  }

  protected willUpdate(changed: Map<string, unknown>) {
    if (changed.has('champion') && this.champion) void this.load(this.champion.id);
  }

  private async load(id: string) {
    stopAudio(this);
    this.voices = undefined;
    this.error = false;
    this.pickSet(0);
    this.query = '';
    try {
      const [voices, champions] = await Promise.all([loadVoices(id), loadChampionIndex()]);
      if (this.champion?.id !== id) return;
      this.champions = champions;
      this.voices = voices;
    } catch {
      if (this.champion?.id === id) this.error = true;
    }
  }

  private pickSet(index: number) {
    this.set = index;
    this.section = '';
    this.limit = PAGE;
  }

  private toggle(audio: VoiceAudio) {
    const busy = this.playing === audio.file && (this.playState === 'playing' || this.playState === 'loading');
    if (busy) return stopAudio(this);
    stopAudio();
    this.playing = audio.file;
    playAudio(voiceUrl(audio), this, (state) => (this.playState = state));
  }

  private playButton(audio: VoiceAudio, label: string) {
    const state = this.playing === audio.file ? this.playState : 'idle';
    const busy = state === 'playing' || state === 'loading';
    return html`<button type="button" class="voice-play ${busy ? 'on' : ''} ${label ? 'voice-skin' : ''}" aria-label=${busy ? '停止' : `播放${label}`} @click=${() => this.toggle(audio)}>
      <span class="voice-icon" aria-hidden="true">${state === 'playing' ? '■' : state === 'loading' ? '…' : '▶'}</span>${label}
    </button>`;
  }

  private line(line: VoiceLine, source: SourceRef) {
    const [main, ...rest] = line.audio;
    const failed = this.playState === 'error' && line.audio.some((a) => a.file === this.playing);
    return html`<li class="voice-line">
      ${this.playButton(main, '')}
      <div class="voice-text">
        <lol-trilingual .text=${{ en: line.text, zh_TW: line.zh_TW ?? '', zh_CN: line.zh_CN ?? '' }} .source=${source} compact></lol-trilingual>
        ${rest.length
          ? html`<div class="voice-others">${rest.map((a, i) => this.playButton(a, a.skin ? skinLabel(a.skin, this.champion) : `版本 ${i + 2}`))}</div>`
          : nothing}
        ${failed ? html`<div class="voice-error">這句暫時無法播放（需要網路連線）</div>` : nothing}
      </div>
    </li>`;
  }

  render() {
    const c = this.champion;
    if (!c) return nothing;
    if (this.error) return html`<p class="notice">全部語音台詞要連網才能看，現在讀不到。</p>`;
    const voices = this.voices;
    if (!voices) return html`<p class="notice">載入全部語音台詞…</p>`;
    if (!voices.sets.length) return html`<p class="notice">這位英雄沒有說話的語音台詞。</p>`;

    const set = voices.sets[Math.min(this.set, voices.sets.length - 1)];
    const sections = [...new Set(set.lines.map(topOf))];
    const section = sections.includes(this.section) ? this.section : sections[0];
    const translated = set.lines.filter((l) => l.zh_CN).length;
    const query = this.query.trim();
    // 有搜尋就找這一組的全部情境
    const found = set.lines.filter((l) => (query ? matchesLine(l, query) : topOf(l) === section));
    const shown = found.slice(0, this.limit);
    const source: SourceRef = { type: 'quote', id: `${c.id}/voices`, label: c.name };

    let heading = '';
    const rows = shown.map((l) => {
      const title = [sectionLabel(l.section, c), l.group ? groupLabel(l.group, this.champions) : ''].filter(Boolean).join('　');
      const head = title === heading ? nothing : html`<li class="voice-heading">${title}</li>`;
      heading = title;
      return html`${head}${this.line(l, source)}`;
    });

    return html`<section class="voice-list">
      <header class="voice-head">
        <h2>全部英文語音</h2>
        <span class="voice-count">${set.lines.length} 句${translated ? `，${translated} 句有中文` : ''}</span>
        ${voices.sets.length > 1
          ? html`<select class="client-select voice-set" aria-label="造型語音" @change=${(e: Event) => this.pickSet(Number((e.target as HTMLSelectElement).value))}>
              ${voices.sets.map((s, i) => html`<option value=${i} ?selected=${i === this.set}>${skinLabel(s.name, c)}（${s.lines.length}）</option>`)}
            </select>`
          : nothing}
        <input
          class="client-search voice-search"
          type="search"
          placeholder="搜尋台詞（中文或英文）"
          .value=${this.query}
          @input=${(e: InputEvent) => {
            this.query = (e.target as HTMLInputElement).value;
            this.limit = PAGE;
          }}
        />
      </header>
      ${query
        ? nothing
        : html`<div class="voice-sections" role="group" aria-label="情境">
            ${sections.map(
              (s) => html`<button type="button" class=${s === section ? 'on' : ''} aria-pressed=${s === section} @click=${() => ((this.section = s), (this.limit = PAGE))}>${sectionLabel(s, c)}</button>`,
            )}
          </div>`}
      ${found.length ? html`<ul class="voice-lines">${rows}</ul>` : html`<p class="notice">找不到符合的台詞。</p>`}
      ${found.length > shown.length
        ? html`<button type="button" class="voice-more" @click=${() => (this.limit += PAGE)}>顯示更多（還有 ${found.length - shown.length} 句）</button>`
        : nothing}
      <p class="voice-credit">
        台詞轉錄與原聲來自 <a href=${voices.source} target="_blank" rel="noopener">League of Legends Wiki</a>（CC BY-SA 3.0），語音權利屬於 Riot Games。播放時連網，不會存在裝置上。
        中文是國服配音的台詞，由玩家整理的逐字稿配對，對不上的留空；繁中由簡中轉換，人名、地名用台服譯名。
      </p>
    </section>`;
  }
}

customElements.define('champion-voice-list', ChampionVoiceList);

declare global {
  interface HTMLElementTagNameMap {
    'champion-voice-list': ChampionVoiceList;
  }
}
