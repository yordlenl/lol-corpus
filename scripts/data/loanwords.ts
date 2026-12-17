// 韓文外來語：找出 스킬、에너지 這類音譯詞的位置，上面標原文（skill、energy）。
import type { Loanword } from './loanword-table.ts';

export interface LoanSpan {
  start: number;
  end: number;
  origin: string;
}

const HANGUL = /[가-힣]/;
/** 詞後面接這些（助詞、複數、「하다」之類）之後就沒有別的字，才算詞的結尾 */
const ENDING =
  /^(?:들|님|씨)?(?:은|는|이|가|을|를|의|에|에서|에게|에게서|께|와|과|랑|이랑|로|으로|도|만|까지|부터|보다|처럼|마다|나|이나|라|이라|라는|이라는|이다|다|야|이야|아|여|이여|조차|마저|라도|이라도|로서|으로서|로써|으로써|로부터|으로부터|에는|에도|에만|에서는|에서도|와의|과의|로의|으로의|만이|만의|만을|까지의|하.*|한|할|해.*|했.*|됩.*|된|되.*|입.*|인|일|였.*|이었.*)?(?![가-힣])/;

/** 英文裡有沒有這個原文（不分大小寫；複數、所有格之類的字尾沒關係） */
export function mentions(en: string, origin: string): boolean {
  const escaped = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![A-Za-z])${escaped}(?:s|es|'s|’s)?(?![A-Za-z])`, 'i').test(en);
}

/**
 * 找出外來語的位置。words 要先照長度排好（長的在前）：「챔피언십」不會被「챔피언」先吃掉。
 * 詞的頭尾要落在斷詞的邊界上；Kiwi 不認得的新詞斷不準，所以前面沒有諺文、後面只接助詞的也算。
 */
export function findLoanwords(text: string, en: string, tokens: Array<{ position: number; length: number }>, words: Loanword[]): LoanSpan[] {
  if (!HANGUL.test(text)) return [];
  const starts = new Set(tokens.map((t) => t.position));
  const ends = new Set(tokens.map((t) => t.position + t.length));
  const taken = new Uint8Array(text.length);
  const spans: LoanSpan[] = [];
  for (const { word, origin, strict } of words) {
    for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + word.length)) {
      const end = at + word.length;
      if (taken.subarray(at, end).some(Boolean)) continue;
      const head = at === 0 || !HANGUL.test(text[at - 1]) || starts.has(at);
      const tail = end === text.length || !HANGUL.test(text[end]) || ends.has(end) || ENDING.test(text.slice(end));
      if (!head || !tail) continue;
      if (strict && !mentions(en, origin)) continue;
      taken.fill(1, at, end);
      spans.push({ start: at, end, origin });
    }
  }
  return spans.sort((a, b) => a.start - b.start);
}
