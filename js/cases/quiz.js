import { CASES, PARTIES } from './data.js';
import { getData, setJudgment } from '../storage.js';

const list = a => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const topParty = j => { const m = Math.max(j.maker, j.driver, j.outside); const w = Object.keys(PARTIES).filter(k => m - j[k] <= 1); /* 반올림 차이는 동률 */ return w.length === 1 ? w[0] : null; };

export function renderCases(go, i = 0) {
  const root = document.getElementById('caseRoot');
  const c = CASES[i], saved = getData().judgments[c.id];
  root.innerHTML = `<p class="eyebrow">PART 2 · ${i + 1} / ${CASES.length}</p><h2>${c.title}</h2>
    <div class="card"><h3>사고 상황</h3>${list(c.situation)}</div>
    <div class="card"><h3>증거</h3>${list(c.evidence)}</div>
    <div class="card" id="judge"></div>`;
  saved ? reveal(saved) : ask();
  window.scrollTo(0, 0);

  function ask() {
    const box = root.querySelector('#judge');
    box.innerHTML = `<h3>나의 책임 판단</h3><p class="muted">세 막대로 상대적 크기를 정하면 합이 100%가 되도록 환산됩니다. 제출 후에는 바꿀 수 없습니다.</p>
      ${Object.entries(PARTIES).map(([k, n]) => `<label>${n}: <b id="p_${k}"></b><input type="range" id="r_${k}" min="0" max="100" step="5" value="50"></label>`).join('')}
      <p><textarea id="reason" rows="2" maxlength="300" placeholder="그렇게 판단한 이유 (이름 등 개인정보는 쓰지 마세요)"></textarea></p>
      <button class="primary" id="submit">판단 제출</button>`;
    const values = () => {
      const raw = Object.keys(PARTIES).map(k => +box.querySelector('#r_' + k).value), sum = raw.reduce((a, b) => a + b, 0);
      if (!sum) return null;
      const maker = Math.round(raw[0] / sum * 100), driver = Math.min(100 - maker, Math.round(raw[1] / sum * 100));
      return { maker, driver, outside: 100 - maker - driver };
    };
    const update = () => { const v = values(); for (const k in PARTIES) box.querySelector('#p_' + k).textContent = v ? v[k] + '%' : '-'; box.querySelector('#submit').disabled = !v; };
    box.oninput = update; update();
    box.querySelector('#submit').onclick = () => {
      const j = { ...values(), reason: box.querySelector('#reason').value.trim() };
      setJudgment(c.id, j); reveal(j);
    };
  }

  function reveal(j) {
    const mine = topParty(j), off = c.official;
    const compare = off.main === null ? '공식 조사가 둘 이상의 원인을 함께 지목해 일치/불일치로 나누지 않습니다.'
      : mine === off.main ? '<b class="good">가장 큰 책임 대상이 같습니다.</b>' : '<b class="bad">가장 큰 책임 대상이 다릅니다.</b>';
    root.querySelector('#judge').innerHTML = `<h3>조사 결과</h3><p>${c.investigation}</p><h3>법적 판단</h3><p>${c.legal}</p>
      <h3>내 판단과 비교</h3>
      <p>나: ${Object.entries(PARTIES).map(([k, n]) => `${n} ${j[k]}%`).join(' · ')}<br>공식: ${off.label}<br>${compare}</p>
      ${j.reason ? `<p class="muted">내 이유: ${esc(j.reason)}</p>` : ''}
      <p><b>생각해 보기:</b> 차이가 있다면 (1) 본 증거가 달랐는지, (2) '원인'과 '법적 책임'을 다르게 봤는지, (3) 운전자의 주의 의무와 설계 결함 중 무엇을 더 중시했는지 살펴보세요.</p>
      <p class="muted">출처: ${c.links.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p>
      <button class="primary" id="next">${i + 1 < CASES.length ? '다음 사례' : '종합 분석 보기'}</button>`;
    root.querySelector('#next').onclick = () => i + 1 < CASES.length ? renderCases(go, i + 1) : go('report');
  }
}
