export const input = { brake: false, left: false, right: false, take: false };
const keys = { Space: 'brake', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'take', KeyT: 'take' };
let active = false;

export function clearInput() { for (const k in input) input[k] = false; }
export function setActive(v) { active = v; clearInput(); }

function onKey(e, down) {
  const k = keys[e.code];
  if (!k || !active) return;
  e.preventDefault();
  if (down || k !== 'take') input[k] = down;   // 전환은 짧게 눌러도 놓치지 않게 유지
}
addEventListener('keydown', e => onKey(e, true));
addEventListener('keyup', e => onKey(e, false));
addEventListener('blur', clearInput);

for (const [id, k] of [['bLeft', 'left'], ['bRight', 'right'], ['bTake', 'take'], ['bBrake', 'brake']]) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); if (active) input[k] = true; });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { if (k !== 'take') input[k] = false; });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
