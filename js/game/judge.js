// 화면과 분리한 물리 계산·충돌 판정
import { SPEED, FULL_BRAKE, SYSTEMS } from './scenarios.js';

export const LANE = 3.5;       // 차로 폭(m)
export const CLEAR = 2.1;      // 이만큼 옆으로 벗어나면 장애물을 피함(m)
export const STEER_RATE = 3.2; // m/s

export function newState(trial) {
  return { t: 0, v: trial.speed || SPEED, x: 0, gap: (trial.speed || SPEED) * trial.ttc, manual: false, warned: false, reaction: null, firstAction: '없음', done: false, crashed: false, impact: 0 };
}

// input: {brake, left, right, take} — 위험 등장 이후 상태 s를 dt초 진행
export function step(s, trial, input, dt) {
  const sys = SYSTEMS[trial.sys];
  s.t += dt;
  const act = input.brake ? '브레이크' : input.take ? '제어권 전환' : (input.left || input.right) ? '조향' : null;
  if (act && s.reaction === null) { s.reaction = s.t; s.firstAction = act; }
  if (input.take) s.manual = true;                  // 제어권 전환 버튼으로만 수동 전환(브레이크는 감속만)

  if (sys.detect !== null && s.t >= sys.detect) s.warned = true;
  let decel = 0;
  if (s.warned && s.t >= sys.detect + sys.delay) decel = sys.autoDecel;
  if (input.brake) decel = Math.max(decel, FULL_BRAKE * sys.pedal);
  s.v = Math.max(0, s.v - decel * dt);

  if (s.manual && s.v > 1) {                        // 조향은 수동 전환 후에만
    s.x += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * STEER_RATE * dt;
    s.x = Math.max(-LANE - 0.6, Math.min(1.8, s.x));
  }

  const before = s.gap;
  s.gap -= s.v * dt;
  if (before > 0 && s.gap <= 0 && Math.abs(s.x) < CLEAR) {
    s.done = true; s.crashed = true; s.impact = Math.round(s.v * 3.6);
  } else if (s.v === 0 || s.gap < -8) s.done = true;
  return s;
}

// 운전자가 아무 조작도 하지 않았다면?
export function autoOnly(trial) {
  const s = newState(trial), none = {};
  while (!s.done) step(s, trial, none, 1 / 120);
  return s.crashed;
}
