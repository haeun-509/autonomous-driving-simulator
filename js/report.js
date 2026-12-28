import { getData, reset, toCSV, parseCSV } from './storage.js';
import { CASES, PARTIES } from './cases/data.js';
import { topParty } from './cases/quiz.js';

const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const bar = (label, value, max, text) => `<div class="bar"><span>${label}</span><div><i style="width:${max ? value / max * 100 : 0}%"></i></div><span>${text}</span></div>`;

function driveSection(trials) {
  if (!trials.length) return '<p class="muted">아직 운전 기록이 없습니다. PART 1의 6회 주행을 끝내 주세요.</p>';
  const group = (title, keys, label, pick) => {
    const rows = keys.map(k => { const g = trials.filter(t => pick(t, k)); const r = g.filter(t => t.reaction !== null).map(t => t.reaction); return { k, n: g.length, ok: g.filter(t => !t.crashed).length, rt: avg(r), auto: g.filter(t => !t.autoCrash).length }; }).filter(r => r.n);
    return `<h3>${title}</h3>${rows.map(r => bar(label(r.k), r.ok, r.n, `${r.ok}/${r.n} 회피`)).join('')}
      <div class="scroll"><table><tr><th>조건</th><th>주행 수</th><th>평균 반응 시간</th><th>회피 성공</th><th>조작 없었다면 회피</th></tr>
      ${rows.map(r => `<tr><td>${label(r.k)}</td><td>${r.n}</td><td>${r.rt === null ? '-' : r.rt.toFixed(2) + '초'}</td><td>${r.ok}</td><td>${r.auto}</td></tr>`).join('')}</table></div>`;
  };
  return group('① 시스템 상태 비교 (가용시간 3초)', ['정상 시스템', '센서 오류', 'AI 판단 오류', '차량 제어 오류'], k => k, (t, k) => t.condition === k && t.ttc === 3)
    + group('② 가용시간 비교 (AI 판단 오류)', [1.8, 3, 5], k => k + '초', (t, k) => t.condition === 'AI 판단 오류' && t.ttc === k);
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
  root.innerHTML = `<p class="eyebrow">PART 3</p><h1>결과 종합 분석</h1>
    <div id="mine">${body(d.trials, judgments)}</div>
    <h2>종합: 두 결과를 연결하기</h2>
    <div class="card"><ul>
      <li>오류 종류에 따라 결과가 어떻게 달랐나? (①)</li>
      <li>같은 오류라도 주어진 시간이 길면 운전자가 보완할 수 있었나? (②)</li>
      <li>대응할 시간이 부족했다면, 운전자에게 책임을 묻는 것은 타당한가?</li>
      <li>반대로 시간이 충분했는데 주시하지 않았다면 책임은 어떻게 달라지나?</li>
    </ul><textarea rows="5" placeholder="나의 결론 (저장되지 않습니다. 발표 자료에 옮겨 적으세요.)"></textarea></div>
    <div class="card"><h3>탐구의 한계</h3><ul>
      <li>키보드·터치 조작은 실제 페달·핸들과 달라 반응 시간을 실제 운전에 그대로 적용할 수 없음</li>
      <li>위험이 나올 것을 알고 긴장한 상태에서 측정함</li>
      <li>주행 수와 참여자 수가 적고, 반복하면서 익숙해질 수 있음</li>
      <li>오류 조건의 지연 시간·제동력은 이 시뮬레이션에서 정한 가정값</li>
      <li>실제 사례는 조사 목적(원인 규명)과 재판 목적(책임 배분)이 다름</li>
    </ul></div>
    <div class="row"><button class="primary" id="csv">내 결과 CSV 저장</button><button id="clear">다음 사람 (내 기록 지우기)</button></div>
    <div class="card"><h3>여러 명의 결과 합치기</h3><p class="muted">친구들에게 받은 CSV 파일을 한꺼번에 선택하세요. 파일은 업로드되지 않고 이 브라우저에서만 계산합니다.</p>
      <input type="file" id="files" accept=".csv" multiple><div id="merged"></div></div>`;
  root.querySelector('#csv').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCSV()], { type: 'text/csv;charset=utf-8' }));
    a.download = `av-result-${d.id}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  root.querySelector('#clear').onclick = () => { if (confirm('이 기기의 기록을 지울까요?')) { reset(); go('home'); } };
  root.querySelector('#files').onchange = async e => {
    // 같은 참여자 ID의 파일은 한 번만 반영
    const byId = new Map();
    for (const f of e.target.files) {
      const p = parseCSV(await f.text()), pid = (p.trials[0] || p.judgments[0])?.pid;
      if (pid) byId.set(pid, p);
    }
    const all = [...byId.values()];
    root.querySelector('#merged').innerHTML = all.length ? `<h3>합산 결과: ${all.length}명</h3>${body(all.flatMap(p => p.trials), all.flatMap(p => p.judgments))}` : '<p class="bad">읽을 수 있는 결과 파일이 없습니다.</p>';
  };
}
