export const SPEED = 20;          // m/s = 72 km/h
export const FULL_BRAKE = 8;      // m/s²

// detect: 위험 등장 후 시스템이 경고하는 시점(s), null = 감지 못함
// autoDecel: 시스템 자동 제동(m/s²), delay: 경고 후 제동까지(s), pedal: 수동 브레이크 효율
export const SYSTEMS = {
  normal:  { name: '정상 시스템', detect: 0.2, delay: 0.3, autoDecel: 7,   pedal: 1,   why: '위험을 바로 감지해 경고하고 자동 제동했습니다.' },
  sensor:  { name: '센서 오류',   detect: 2.0, delay: 0.3, autoDecel: 7,   pedal: 1,   why: '센서가 위험을 약 2초 늦게 감지해 경고와 제동이 늦었습니다.' },
  ai:      { name: 'AI 판단 오류', detect: null, delay: 0,  autoDecel: 0,   pedal: 1,   why: 'AI가 물체를 위험으로 분류하지 못해 경고도 제동도 없었습니다.' },
  distract:{ name: '주행 중 돌발 오류', detect: 1.0, delay: 0, autoDecel: 0, pedal: 1, why: '위험이 나타나고 1초 뒤에야 오류 알림이 떴고, 시스템은 제동하지 않았습니다.' },
  control: { name: '차량 제어 오류', detect: 0.2, delay: 0.3, autoDecel: 1.8, pedal: 0.7, why: '경고는 했지만 제동 명령이 약하게 전달됐습니다. 브레이크 페달도 70%만 작동했습니다.' }
};

// 부주의 단계. recover: 알림 후 휴대폰을 내려놓고 조작하기까지 걸리는 시간(s, 가정값)
export const LEVELS = [
  { name: '0단계: 전방 주시', speed: 22, ttc: 3.4, recover: 0 },
  { name: '1단계: 휴대폰 흘깃', speed: 25, ttc: 3.3, recover: 0.3 },
  { name: '2단계: 휴대폰 집중', speed: 28, ttc: 3.3, recover: 0.6 },
  { name: '3단계: 화면에 몰입', speed: 30, ttc: 3.2, recover: 0.9 }
];

export const HAZARDS = { truck: '끼어들어 멈춘 트럭', person: '갑자기 나온 보행자', cargo: '떨어진 적재물' };

const PLAN = [
  ['normal', 2.5], ['sensor', 2.5], ['ai', 2.5], ['control', 2.5], // 시스템 비교 (가용시간 동일)
  ['ai', 1.8], ['ai', 5.0]                                          // 가용시간 비교 (오류 동일)
];

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function makeTrials() {
  const hz = shuffle(['truck', 'person', 'cargo', 'truck', 'person', 'cargo']);
  const base = shuffle([...PLAN]).map(([sys, ttc], i) => ({ sys, ttc, hazard: hz[i], wait: 4 + Math.random() * 6 }));
  // 부주의 단계는 순서대로, 갈수록 빠르고 가용시간이 짧아짐
  const hz2 = shuffle(['truck', 'person', 'cargo', 'truck']);
  return base.concat(LEVELS.map((l, level) => ({ sys: 'distract', ttc: l.ttc, speed: l.speed, level, hazard: hz2[level], wait: 5 + Math.random() * 5 })));
}
