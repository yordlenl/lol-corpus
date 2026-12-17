// 播放遊戲原聲：同時只播一句。音檔直接連網播放，不下載、不存在裝置上。
export type PlayState = 'idle' | 'loading' | 'playing' | 'error';

interface Current {
  audio: HTMLAudioElement;
  owner: object;
  onState: (state: PlayState) => void;
}

let current: Current | null = null;

/** 停止播放；給 owner 時只停它自己的 */
export function stopAudio(owner?: object) {
  if (!current || (owner && current.owner !== owner)) return;
  const { audio, onState } = current;
  current = null;
  audio.pause();
  onState('idle');
}

export function playAudio(url: string, owner: object, onState: (state: PlayState) => void) {
  stopAudio();
  const audio = new Audio(url);
  const me: Current = { audio, owner, onState };
  current = me;
  // 已經換播別句時，舊的事件不理會
  const on = (state: PlayState) => {
    if (current !== me) return;
    if (state === 'idle' || state === 'error') current = null;
    onState(state);
  };
  onState('loading');
  audio.addEventListener('playing', () => on('playing'));
  audio.addEventListener('ended', () => on('idle'));
  audio.addEventListener('error', () => on('error'));
  audio.play().catch(() => on('error'));
}
