// Web Audio 합성 효과음 (라이브러리 0)
// 첫 사용자 제스처 이후 AudioContext 생성 (브라우저 autoplay 정책 대응)

const MUTE_KEY = 'ddukddak-muted';
let ctx = null;

export function isMuted() {
  return localStorage.getItem(MUTE_KEY) === '1';
}

export function setMuted(muted) {
  localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
}

function getCtx() {
  if (isMuted()) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// 단일 톤 재생
function tone(freq, start, dur, { type = 'square', gain = 0.15 } = {}) {
  const ac = getCtx();
  if (!ac) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// 슬롯 돌아가는 틱 (짧고 가벼운 클릭)
export function playTick() {
  tone(880, 0, 0.05, { type: 'square', gain: 0.08 });
}

// 버튼 클릭 (말랑한 팝)
export function playClick() {
  tone(520, 0, 0.08, { type: 'triangle', gain: 0.12 });
  tone(780, 0.04, 0.08, { type: 'triangle', gain: 0.1 });
}

// 당첨 팡파레 (상승 아르페지오)
export function playWin() {
  const notes = [523, 659, 784, 1047]; // C E G C
  notes.forEach((f, i) => tone(f, i * 0.09, 0.22, { type: 'square', gain: 0.14 }));
}

// 전체 완료 (조금 더 화려한 팡파레)
export function playFinish() {
  const notes = [523, 659, 784, 1047, 1319];
  notes.forEach((f, i) => tone(f, i * 0.08, 0.3, { type: 'square', gain: 0.15 }));
  tone(784, 0.5, 0.5, { type: 'triangle', gain: 0.1 });
}
