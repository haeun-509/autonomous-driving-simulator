const KEY = 'av-sim-v1';
const empty = () => ({ id: Math.random().toString(36).slice(2, 8), trials: [], judgments: {} });
let data = empty();
try { data = JSON.parse(localStorage.getItem(KEY)) || data; } catch (e) { /* 저장 불가 환경: 메모리만 사용 */ }

function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

export const getData = () => data;
export function setTrials(trials) { data.trials = trials; save(); }
export function setJudgment(id, value) { data.judgments[id] = value; save(); }
export function reset() { data = empty(); save(); }
