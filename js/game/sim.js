// 게임 진행: 안내 → 연습 → 6회 본 주행 → 결과
import { SPEED, SYSTEMS, HAZARDS, LEVELS, makeTrials } from './scenarios.js';
import { newState, step, autoOnly } from './judge.js';
import { input, setActive, clearInput } from './controls.js';
import { initScene, placeObstacle, drawDash, render } from './road.js';
import { setTrials, getData } from '../storage.js';

const $ = id => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches;
const CHATS = ['수행평가 언제까지야?', '내일 준비물 뭐였지', 'ㅋㅋㅋㅋ 이거 봤어?', '발표 순서 정하자', '점심 뭐 나온대?', '나 자료 거의 다 만듦', '헐 진짜?', '사진 보냈어 확인해 줘'];
let chatTimer = 0;
function showPhone(level) {
  hidePhone();
  if (!level) return;
  const feed = $('feed');
  let n = 0;
  const add = () => { feed.insertAdjacentHTML('beforeend', `<li>${CHATS[n++ % CHATS.length]}</li>`); if (feed.children.length > 12) feed.firstChild.remove(); };
  for (let i = 0; i < 4; i++) add();
  chatTimer = setInterval(add, 900);
  $('phone').className = 'l' + level;
}
function hidePhone() { clearInterval(chatTimer); $('phone').className = ''; $('feed').innerHTML = ''; }

let raf = 0, trials = [], results = [], index = 0, audio;

function beep() {
  try {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880; o.type = 'square'; g.gain.value = 0.08;
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + 0.35);
  } catch (e) {}
}

function panel(html, buttons) {
  const p = $('panel');
  p.innerHTML = `<div>${html}<div class="row">${buttons.map((b, i) => `<button class="${i ? '' : 'primary'}" data-i="${i}">${b[0]}</button>`).join('')}</div></div>`;
  p.querySelectorAll('button[data-i]').forEach(el => el.onclick = e => { e.stopPropagation(); el.blur(); buttons[el.dataset.i][1](); });
  p.classList.add('on');
}

export function stopGame() {
  cancelAnimationFrame(raf);
  setActive(false);
  $('stage').classList.remove('running', 'locked');
  hidePhone();
  $('alert').style.display = 'none';
  $('flash').classList.remove('on');
}

export function initGame(go) {
  stopGame();
  $('stage').classList.toggle('touch', touch);
  try { initScene($('view')); }
  catch (e) { panel('<h2>3D 화면을 열 수 없습니다</h2><p>최신 Chrome, Safari, Edge에서 다시 열어 주세요.</p>', [['처음으로', () => go('home')]]); return; }
  $('quit').onclick = () => go('home');
  $('badge').textContent = 'PART 1';
  drawDash(72, false, false); placeObstacle(null); render(0, 0, 0, 0);

  const how = touch
    ? '<b>브레이크</b>: 길게 누르기 · <b>제어권 전환</b> 후 <b>◀ ▶</b>로 조향'
    : '<b>브레이크</b>: Space 또는 ↓ · <b>제어권 전환</b>: Enter 또는 T · <b>조향</b>: ← → (전환 후)';
  panel(`<h2>운전자 대응 체험</h2>
    <p>자율주행 중인 차의 운전석입니다. 예고 없이 위험 상황이 생깁니다.</p>
    <p>${how}<br><span class="muted">브레이크는 감속만 합니다. 좌우 조향은 반드시 제어권을 전환한 뒤에 됩니다. 휴대폰은 가로 화면을 권장합니다.</span></p>
    <p class="muted">연습 1회 + 본 주행 10회(시스템 비교 6회, 부주의 단계 4회). 일부 주행에는 시스템 오류가 숨어 있습니다. 효과음이 납니다.</p>`,
    [['연습 주행', () => { try { audio ??= new AudioContext(); audio.resume(); } catch (e) {} run({ sys: 'normal', ttc: 4, hazard: 'cargo', wait: 3 }, true, go); }]]);
}

function run(trial, practice, go) {
  cancelAnimationFrame(raf);
  $('panel').classList.remove('on');
  $('flash').classList.remove('on');
  $('stage').classList.add('running');
  $('badge').textContent = practice ? '연습: 장애물이 나오면 브레이크 또는 전환 후 조향' : `본 주행 ${index + 1} / ${trials.length}`;
  setActive(true);
  const s = newState(trial);
  const distract = trial.level !== undefined, idle = {};
  const unlockAt = distract ? SYSTEMS.distract.detect + LEVELS[trial.level].recover : 0;
  let locked = distract;
  if (distract) { $('badge').textContent = `${LEVELS[trial.level].name} (${index + 1} / ${trials.length})`; showPhone(trial.level); }
  $('stage').classList.toggle('locked', locked);
  $('alert').textContent = distract ? '⚠ 시스템 오류! 휴대폰 내려놓는 중…' : '⚠ 전방 주의 — 제어권을 확인하세요';
  let last = null, waited = 0, dist = 0, shown = false, warnedBefore = false;

  function frame(now) {
    const dt = last === null ? 0 : (now - last) / 1000; last = now;
    // 화면이 가려졌거나 크게 끊기면 그 주행은 다시
    if (document.hidden || dt > 1) return interrupted();
    let steer = 0;
    if (!shown) {
      waited += dt; dist += (trial.speed || SPEED) * dt;
      if (!distract && (input.brake || input.take || input.left || input.right)) return early();
      if (waited >= trial.wait) shown = true;
    } else {
      const x0 = s.x;
      for (let left = dt; left > 0 && !s.done; left -= 1 / 60) {
        if (locked && s.t >= unlockAt) { locked = false; hidePhone(); $('stage').classList.remove('locked'); $('alert').textContent = '⚠ 지금 직접 운전하세요!'; }
        step(s, trial, locked ? idle : input, Math.min(left, 1 / 60));
      }   // 느린 기기에서도 판정 동일
      steer = Math.sign(s.x - x0);
      dist += s.v * dt;
      placeObstacle(trial.hazard, s.gap, s.t / 0.5);
      if (s.warned && !warnedBefore) { warnedBefore = true; beep(); if (distract) clearInput(); }   // 알림 전 입력은 무효
    }
    $('alert').style.display = s.warned ? 'block' : 'none';
    drawDash(s.v * 3.6, s.manual, s.warned);
    render(dist, s.x, steer, 0);
    if (s.done) return finish();
    raf = requestAnimationFrame(frame);
  }

  function halt() { setActive(false); hidePhone(); $('stage').classList.remove('running', 'locked'); $('alert').style.display = 'none'; }
  function early() { halt(); panel('<h2>조기 조작</h2><p>위험이 나타나기 전에 조작했습니다. 같은 주행을 다시 합니다.</p>', [['다시', () => run({ ...trial, wait: 4 + Math.random() * 6 }, practice, go)]]); }
  function interrupted() { halt(); panel('<h2>주행이 중단됐습니다</h2><p>화면 전환이나 끊김이 감지됐습니다.</p>', [['다시', () => run(trial, practice, go)]]); }

  function finish() {
    halt();
    if (s.crashed) { $('flash').classList.add('on'); let k = 0; const shake = () => { render(dist, s.x, 0, 0.09 * (1 - k / 30)); if (++k < 30) raf = requestAnimationFrame(shake); }; shake(); }
    if (practice) {
      raf = 0;
      setTimeout(() => $('drive').classList.contains('on') && panel(`<h2>연습 종료: ${s.crashed ? '충돌' : '회피 성공'}</h2><p>본 주행에서는 장애물과 시점, 시스템 상태가 매번 달라집니다.</p>`,
        [['본 주행 시작', () => { trials = makeTrials(); results = []; index = 0; run(trials[0], false, go); }], ['다시 연습', () => run(trial, true, go)]]), 700);
      return;
    }
    const autoCrash = autoOnly(trial);
    if (distract && s.reaction !== null) s.reaction = Math.max(0, s.reaction - SYSTEMS.distract.detect);
    results.push({ condition: SYSTEMS[trial.sys].name, sys: trial.sys, hazard: HAZARDS[trial.hazard], ttc: trial.ttc, level: trial.level, device: touch ? '터치' : '키보드', reaction: s.reaction === null ? null : +s.reaction.toFixed(2), firstAction: s.firstAction, crashed: s.crashed, impact: s.impact, autoCrash });
    const current = results.length, owner = getData().id;
    setTimeout(() => {
      if (!$('drive').classList.contains('on') || current !== results.length || owner !== getData().id) return;
      const next = index + 1 < trials.length;
      if (!next) setTrials(results);
      panel(`<h2 class="${s.crashed ? 'bad' : 'good'}">${s.crashed ? `충돌 (${s.impact} km/h)` : '회피 성공'}</h2>
        <p><span class="tag">${SYSTEMS[trial.sys].name}</span><span class="tag">${HAZARDS[trial.hazard]}</span><span class="tag">가용시간 ${trial.ttc}초</span>${distract ? `<span class="tag">${LEVELS[trial.level].name}</span><span class="tag">${Math.round(trial.speed * 3.6)} km/h</span>` : ''}</p>
        <p>${SYSTEMS[trial.sys].why}</p>
        <p>${distract ? '알림 후 ' : ''}반응 시간: <b>${s.reaction === null ? '조작 없음' : s.reaction.toFixed(2) + '초 (' + s.firstAction + ')'}</b><br>운전자가 아무것도 안 했다면: <b>${autoCrash ? '충돌' : '회피'}</b></p>`,
        [next ? ['다음 주행', () => { const t = trials[++index]; t.level === 0 ? panel('<h2>2부: 부주의 단계</h2><p>자율주행을 믿고 점점 휴대폰을 보게 됩니다. 속도는 79→108 km/h로 빨라지고 대응 시간은 짧아집니다. <b>오류 알림이 뜨기 전에는 조작할 수 없고</b>, 알림 후 휴대폰을 내려놓아야 조작됩니다.</p>', [['시작', () => run(t, false, go)]]) : run(t, false, go); }] : ['결과 분석 보기', () => go('report')], ...(next ? [] : [['PART 2로 이동', () => go('cases')]])]);
    }, 700);
  }
  drawDash(72, false, false); placeObstacle(null); render(0, 0, 0, 0);   // 첫 화면 준비
  raf = requestAnimationFrame(frame);
}
