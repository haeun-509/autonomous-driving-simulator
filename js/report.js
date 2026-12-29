import { getData, reset } from './storage.js';
import { CASES, PARTIES } from './cases/data.js';
import { topParty } from './cases/quiz.js';

const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const bar = (label, value, max, text) => `<div class="bar"><span>${label}</span><div><i style="width:${max ? value / max * 100 : 0}%"></i></div><span>${text}</span></div>`;

function driveSection(trials) {
  if (!trials.length) return '<p class="muted">아직 운전 기록이 없습니다. PART 1의 10회 주행을 끝내 주세요.</p>';
  const group = (title, keys, label, pick) => {
    const rows = keys.map(k => { const g = trials.filter(t => pick(t, k)); const r = g.filter(t => t.reaction !== null).map(t => t.reaction); return { k, n: g.length, ok: g.filter(t => !t.crashed).length, rt: avg(r), auto: g.filter(t => !t.autoCrash).length }; }).filter(r => r.n);
    return `<h3>${title}</h3>${rows.map(r => bar(label(r.k), r.ok, r.n, `${r.ok}/${r.n} 회피`)).join('')}
      <div class="scroll"><table><tr><th>조건</th><th>주행 수</th><th>평균 반응 시간</th><th>회피 성공</th><th>조작 없었다면 회피</th></tr>
      ${rows.map(r => `<tr><td>${label(r.k)}</td><td>${r.n}</td><td>${r.rt === null ? '-' : r.rt.toFixed(2) + '초'}</td><td>${r.ok}</td><td>${r.auto}</td></tr>`).join('')}</table></div>`;
  };
  return group('① 시스템 상태 비교 (가용시간 2.5초)', ['정상 시스템', '센서 오류', 'AI 판단 오류', '차량 제어 오류'], k => k, (t, k) => t.condition === k && t.ttc === 2.5)
    + group('② 가용시간 비교 (AI 판단 오류)', [1.8, 2.5, 5], k => k + '초', (t, k) => t.condition === 'AI 판단 오류' && t.ttc === k)
    + group('③ 부주의 단계 비교 (속도·가용시간도 함께 변함, 반응 시간은 오류 알림부터)', [0, 1, 2, 3], k => k + '단계', (t, k) => t.level === k);
}

function caseSection(judgments) {
  return CASES.map(c => {
    const g = judgments.filter(j => j.id === c.id);
    if (!g.length) return `<h3>${c.title}</h3><p class="muted">판단 기록 없음</p>`;
    const off = c.official, same = off.main ? `주된 책임 대상 일치: ${g.filter(j => topParty(j) === off.main).length}/${g.length}명` : '일치 여부를 나누지 않는 사례';
    return `<h3>${c.title}</h3>${Object.entries(PARTIES).map(([k, n]) => { const v = avg(g.map(j => j[k])); return bar(n, v, 100, v.toFixed(0) + '%' + (off.ratio ? ` (평결 ${off.ratio[k]})` : '')); }).join('')}
      <p class="muted">평균 응답 ${g.length}명 · 공식: ${off.label} · ${same}</p>`;
  }).join('');
}

const body = (trials, judgments) => `<h2>운전자 대응 체험</h2><div class="card">${driveSection(trials)}</div>
  <h2>사고 책임 판단</h2><div class="card">${caseSection(judgments)}</div>`;

export function renderReport(go) {
  const root = document.getElementById('reportRoot'), d = getData();
  const judgments = Object.entries(d.judgments).map(([id, j]) => ({ id, ...j }));
  root.innerHTML = `<p class="eyebrow">PART 3</p><h1>결과 분석</h1>
    <div id="mine">${body(d.trials, judgments)}</div>
    <div class="row"><button id="clear">기록 초기화</button></div>`;
  root.querySelector('#clear').onclick = () => { if (confirm('이 기기의 기록을 지울까요?')) { reset(); go('home'); } };
}
