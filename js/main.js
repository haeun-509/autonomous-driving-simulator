import { initGame, stopGame } from './game/sim.js';
import { renderCases } from './cases/quiz.js';
import { renderReport } from './report.js';

const screens = ['home', 'drive', 'cases', 'report'];

export function go(name) {
  if (!screens.includes(name)) name = 'home';
  stopGame();
  screens.forEach(s => document.getElementById(s).classList.toggle('on', s === name));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.go === name));
  if (name === 'drive') initGame(go);
  if (name === 'cases') renderCases(go);
  if (name === 'report') renderReport(go);
  window.scrollTo(0, 0);
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-go]');
  if (t) go(t.dataset.go);
});
go('home');
