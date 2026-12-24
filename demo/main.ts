import '../src/index';
import { SURAH_NAMES_AR, surahCount, getSurahInfo } from '../src/quran/quran';
import type { QuranTasmeeElement } from '../src/element/quran-tasmee';
import type { TasmeeResultDetail } from '../src/events';

const el = document.getElementById('tasmee') as QuranTasmeeElement;
// The demo serves the onnxruntime files next to the page, under the site base path.
el.setAttribute('asset-base', new URL('ort/', new URL(import.meta.env.BASE_URL, location.href)).href);
const surahSel = document.getElementById('surah') as HTMLSelectElement;
const fromInput = document.getElementById('from') as HTMLInputElement;
const toInput = document.getElementById('to') as HTMLInputElement;
const modeSel = document.getElementById('mode') as HTMLSelectElement;
const progressBox = document.getElementById('progress') as HTMLElement;
const progressText = document.getElementById('progress-text') as HTMLElement;
const progressBar = document.getElementById('progress-bar') as HTMLProgressElement;
const log = document.getElementById('log') as HTMLElement;

for (let n = 1; n <= surahCount(); n++) {
  const opt = document.createElement('option');
  opt.value = String(n);
  opt.textContent = `${n} - ${SURAH_NAMES_AR[n - 1]}`;
  surahSel.appendChild(opt);
}

function applyRange(): void {
  const surah = Number(surahSel.value);
  const max = getSurahInfo(surah).ayahCount;
  fromInput.max = String(max);
  toInput.max = String(max);
  let from = Math.min(Math.max(1, Number(fromInput.value) || 1), max);
  let to = Math.min(Math.max(from, Number(toInput.value) || from), max);
  fromInput.value = String(from);
  toInput.value = String(to);
  el.setAttribute('surah', String(surah));
  el.setAttribute('from-ayah', String(from));
  el.setAttribute('to-ayah', String(to));
  el.setAttribute('mode', modeSel.value);
}

surahSel.value = '1';
surahSel.addEventListener('change', applyRange);
fromInput.addEventListener('change', applyRange);
toInput.addEventListener('change', applyRange);
modeSel.addEventListener('change', applyRange);
applyRange();

function addLog(text: string): void {
  const li = document.createElement('li');
  li.textContent = text;
  log.prepend(li);
  while (log.children.length > 60) log.lastElementChild?.remove();
}

el.addEventListener('tasmee-progress', (e) => {
  const d = e.detail;
  progressBox.hidden = false;
  progressText.textContent = d.file ? `${d.status}: ${d.file}` : d.status;
  if (typeof d.percent === 'number') progressBar.value = d.percent;
  if (d.status === 'ready') progressBox.hidden = true;
});
el.addEventListener('tasmee-status', (e) => addLog(`الحالة: ${e.detail.state}`));
el.addEventListener('tasmee-word', (e) => {
  const d = e.detail;
  const label = d.status === 'correct' ? 'صحيحة' : d.status === 'wrong' ? 'خطأ' : 'ناقصة';
  addLog(`آية ${d.ayah}: ${d.word} - ${label}${d.heard ? ` (سمعنا: ${d.heard})` : ''}`);
});
el.addEventListener('tasmee-unsure', (e) => addLog(`آية ${e.detail.ayah}: ${e.detail.word} - ${e.detail.message}`));
el.addEventListener('tasmee-result', (e: CustomEvent<TasmeeResultDetail>) => {
  const d = e.detail;
  if (d.final) addLog(`النتيجة: ${d.percent}% (صحيحة ${d.counts.correct} من ${d.counts.total})`);
});
el.addEventListener('tasmee-error', (e) => addLog(`خطأ: ${e.detail.message}`));
