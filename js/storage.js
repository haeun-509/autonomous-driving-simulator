const KEY = 'av-sim-v1';
const empty = () => ({ id: Math.random().toString(36).slice(2, 8), trials: [], judgments: {} });
let data = empty();
try { data = JSON.parse(localStorage.getItem(KEY)) || data; } catch (e) { /* 저장 불가 환경: 메모리만 사용 */ }

function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

export const getData = () => data;
export function setTrials(trials) { data.trials = trials; save(); }
export function setJudgment(id, value) { data.judgments[id] = value; save(); }
export function reset() { data = empty(); save(); }

const HEADER = ['참여자', '구분', '항목', '기기', '위험상황', '가용시간(s)', '반응시간(s)', '첫 조작', '결과', '충돌속도(km/h)', '조작 없을 때 결과', '제조사(%)', '운전자(%)', '외부(%)', '판단 이유'];

export function toCSV() {
  const rows = [HEADER];
  data.trials.forEach(t => rows.push([data.id, 'drive', t.condition, t.device, t.hazard, t.ttc, t.reaction ?? '', t.firstAction, t.crashed ? '충돌' : '회피', t.impact, t.autoCrash ? '충돌' : '회피', '', '', '', '']));
  Object.entries(data.judgments).forEach(([id, j]) => rows.push([data.id, 'case', id, '', '', '', '', '', '', '', '', j.maker, j.driver, j.outside, j.reason]));
  // 엑셀 수식 실행 방지 + 따옴표 처리
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
}

export function parseCSV(text) {
  const rows = []; let row = [], v = '', q = false;
  text = text.replace(/^\ufeff/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(v); v = ''; }
    else if (c === '\n') { row.push(v.replace(/\r$/, '')); rows.push(row); row = []; v = ''; }
    else v += c;
  }
  if (v || row.length) { row.push(v); rows.push(row); }
  const trials = [], judgments = [];
  rows.slice(1).forEach(r => {
    if (r[1] === 'drive') trials.push({ pid: r[0], condition: r[2], device: r[3], hazard: r[4], ttc: +r[5], reaction: r[6] === '' ? null : +r[6], crashed: r[8] === '충돌', autoCrash: r[10] === '충돌' });
    if (r[1] === 'case') judgments.push({ pid: r[0], id: r[2], maker: +r[11], driver: +r[12], outside: +r[13] });
  });
  return { trials, judgments };
}
