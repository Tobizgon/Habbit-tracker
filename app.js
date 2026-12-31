const $ = s => document.querySelector(s), view = $('#view'), dlg = $('#dlg'), file = $('#file');
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse = s => new Date(s + 'T12:00');
const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmt = (s, o) => parse(s).toLocaleDateString('pl-PL', o);
const num = n => n.toLocaleString('pl-PL', { maximumFractionDigits: 2 });
const DAYS = ['Pn','Wt','Śr','Cz','Pt','So','Nd'];
const dow = s => (parse(s).getDay() + 6) % 7;
let tab = 'habits', day = iso(new Date()), lastToday = day, range = 'week';

const isDone = (h, d) => (Store.data.done[d] || []).includes(h.id);
const planned = (h, d) => h.days.includes(dow(d));
const shown = d => Store.data.habits.filter(h => planned(h, d) && (d >= h.created || isDone(h, d)));
function streak(h) {
  const today = iso(new Date());
  let d = today, n = 0;
  for (let i = 0; i < 3660; i++, d = add(d, -1)) {
    if (!planned(h, d)) continue;
    if (isDone(h, d)) n++; else if (d !== today) break;
  }
  return n;
}
const nav = (label, unit) => {
  const now = iso(new Date());
  const last = unit === 'week' ? add(day, 7 - dow(day)) > now : day.slice(0,7) >= now.slice(0,7);
  return `<div class="row"><button class="soft" data-act="move" data-v="-1" data-u="${unit}" aria-label="Wstecz">‹</button><h2>${label}</h2><button class="soft" data-act="move" data-v="1" data-u="${unit}" aria-label="Dalej" ${last ? 'disabled' : ''}>›</button></div>`;
};
const monthDays = () => {
  const d = parse(day), count = new Date(d.getFullYear(), d.getMonth()+1, 0).getDate();
  return Array.from({ length: count }, (_, i) => day.slice(0,8) + String(i+1).padStart(2,'0'));
};

function habitsView() {
  const today = iso(new Date()), list = shown(day), count = list.filter(h => isDone(h, day)).length;
  const rows = list.map(h => `<div class="row"><button class="habit ${isDone(h,day)?'on':''}" data-act="toggle" data-v="${esc(h.id)}" aria-pressed="${isDone(h,day)}"><i></i><span><b>${esc(h.name)}</b><span class="m">Seria: ${streak(h)}</span></span></button><button class="m soft" data-act="edit" data-v="${esc(h.id)}" aria-label="Edytuj">•••</button></div>`).join('');
  const others = Store.data.habits.filter(h => !list.includes(h)).map(h => `<button class="soft gap m" data-act="edit" data-v="${esc(h.id)}">${esc(h.name)}</button>`).join(' ');
  const cells = range === 'week' ? DAYS.map((_, i) => add(day, i - dow(day))) : monthDays();
  const pad = range === 'month' ? '<span></span>'.repeat(dow(cells[0])) : '';
  const grid = cells.map(d => {
    const l = shown(d), r = l.length ? l.filter(h => isDone(h,d)).length / l.length : 0;
    return `<button class="day ${d===day?'sel':''}" data-act="day" data-v="${d}" ${d>today?'disabled':''}>${parse(d).getDate()}<span style="${r?`background:var(--a);opacity:${.3+.7*r}`:''}"></span></button>`;
  }).join('');
  return `<div class="cols"><section>
<p class="m">${day===today?'Dzisiaj, ':''}${fmt(day,{weekday:'long',day:'numeric',month:'long'})}</p>
<h1>${count} z ${list.length}</h1>
${rows || '<p class="m gap">Brak nawyków na ten dzień.</p>'}
<button class="primary" data-act="edit">Dodaj nawyk</button>
${others ? `<p class="m gap">Niezaplanowane na ten dzień</p>${others}` : ''}
</section><section>
${nav(range==='week' ? `${fmt(cells[0],{day:'numeric',month:'short'})} – ${fmt(cells[6],{day:'numeric',month:'short'})}` : fmt(day,{month:'long',year:'numeric'}), range)}
<div class="grid m gap">${DAYS.map(d=>`<span>${d}</span>`).join('')}${pad}${grid}</div>
<button class="soft gap" data-act="range">${range==='week'?'Pokaż miesiąc':'Pokaż tydzień'}</button>
</section></div>`;
}

function sleepView() {
  const today = iso(new Date()), days = monthDays();
  const vals = days.map(d => Store.getSleep(d)?.hours), has = vals.filter(v => v != null);
  const avg = has.length ? has.reduce((a,b) => a+b, 0) / has.length : 0;
  const top = Math.max(10, ...has), cur = Store.getSleep(day);
  return `<div class="cols"><section>
${nav(fmt(day,{month:'long',year:'numeric'}), 'month')}
<h1 class="gap">${has.length ? num(avg) + ' h' : '–'}</h1>
<p class="m">${has.length ? `Średnia z ${has.length} dni. Najkrócej ${num(Math.min(...has))} h, najdłużej ${num(Math.max(...has))} h.` : 'Brak wpisów w tym miesiącu.'}</p>
<div class="chart gap">${days.map((d,i) => `<button class="bar ${d===day?'sel':''}" data-act="day" data-v="${d}" aria-label="${d}: ${vals[i] ?? 'brak'}" ${d>today?'disabled':''}><span style="height:${(vals[i]||0)/top*100}%"></span></button>`).join('')}${has.length ? `<div class="avg" style="bottom:${avg/top*100}%"></div>` : ''}</div>
<div class="row m"><span style="flex:1">1</span><span>${days.length}</span></div>
</section><section>
<label class="m">Data<input type="date" id="date" value="${day}" max="${today}"></label>
<label class="m">Godziny snu<input type="text" inputmode="decimal" id="hours" value="${cur ? num(cur.hours) : ''}" placeholder="np. 7,5"></label>
<button class="primary" data-act="saveSleep">Zapisz sen</button>
${cur ? '<button class="soft gap" data-act="delSleep">Usuń wpis</button>' : ''}
</section></div>`;
}

function render() {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.v === tab));
  view.innerHTML = tab === 'habits' ? habitsView() : sleepView();
}
function open(html) { dlg.innerHTML = html; dlg.showModal(); }

function habitForm(id) {
  const h = Store.data.habits.find(h => h.id === id);
  open(`<input type="text" id="name" maxlength="80" placeholder="Nazwa nawyku" value="${h ? esc(h.name) : ''}">
<p class="m gap">Dni tygodnia</p><div class="row">${DAYS.map((d,i) => `<button class="chip ${!h || h.days.includes(i) ? 'on' : ''}" data-act="chip" data-v="${i}">${d}</button>`).join('')}</div>
<button class="primary" data-act="saveHabit" data-v="${h ? esc(h.id) : ''}">Zapisz</button>
<div class="row gap"><button data-act="close">Anuluj</button><span style="flex:1"></span>${h ? `<button data-act="delHabit" data-v="${esc(h.id)}">Usuń nawyk</button>` : ''}</div>`);
}

const actions = {
  tab: v => { tab = v; },
  day: v => { day = v; },
  range: () => { range = range === 'week' ? 'month' : 'week'; },
  move: (v, el) => {
    if (el.dataset.u === 'week') day = add(day, 7 * v);
    else { const d = parse(day); d.setDate(1); d.setMonth(d.getMonth() + +v); day = iso(d); }
    if (day > iso(new Date())) day = iso(new Date());
  },
  toggle: id => {
    const s = new Set(Store.data.done[day]);
    s.has(id) ? s.delete(id) : s.add(id);
    Store.data.done[day] = [...s]; Store.save();
  },
  edit: id => habitForm(id),
  chip: (_, el) => el.classList.toggle('on'),
  saveHabit: id => {
    const name = $('#name').value.trim(), days = [...dlg.querySelectorAll('.chip.on')].map(c => +c.dataset.v);
    if (!name || !days.length) return alert('Podaj nazwę i wybierz co najmniej jeden dzień.');
    const h = Store.data.habits.find(h => h.id === id);
    if (h) Object.assign(h, { name, days });
    else Store.data.habits.push({ id: Date.now().toString(36), name, days, created: iso(new Date()) });
    Store.save(); dlg.close();
  },
  delHabit: id => {
    if (!confirm('Usunąć ten nawyk i jego serię?')) return;
    Store.data.habits = Store.data.habits.filter(h => h.id !== id); Store.save(); dlg.close();
  },
  saveSleep: () => {
    const h = Number($('#hours').value.trim().replace(',', '.'));
    if (!(h > 0 && h <= 24)) return alert('Wpisz liczbę godzin od 0 do 24, np. 7,5.');
    Store.setSleep(day, h);
  },
  delSleep: () => {
    if (confirm('Usunąć wpis z tego dnia?')) { const e = Store.getSleep(day); Store.setSleep(day, null, e.source); }
  },
  settings: () => open(`<h2>Ustawienia</h2><button class="primary" data-act="export">Eksportuj dane</button>
<button class="primary" data-act="import">Importuj dane</button><p class="m gap">Import zastępuje wszystkie dane na tym urządzeniu.</p><button class="gap" data-act="close">Zamknij</button>`),
  export: async () => {
    const f = new File([Store.export()], `habbit-tracker-${iso(new Date())}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  },
  import: () => file.click(),
  close: () => dlg.close()
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  actions[el.dataset.act](el.dataset.v, el);
  if (!['chip','edit','settings','export','import'].includes(el.dataset.act)) render();
});
document.addEventListener('change', async e => {
  if (e.target.id === 'date' && e.target.value) {
    day = e.target.value > iso(new Date()) ? iso(new Date()) : e.target.value; render();
  }
  if (e.target === file && file.files[0]) {
    try {
      const text = await file.files[0].text();
      if (confirm('Zastąpić obecne dane danymi z pliku?')) { Store.import(text); dlg.close(); render(); alert('Dane zaimportowane.'); }
    } catch { alert('To nie jest poprawny plik kopii Habbit-tracker.'); }
    file.value = '';
  }
});
document.addEventListener('visibilitychange', () => {
  const now = iso(new Date());
  if (!document.hidden && now !== lastToday) { day = lastToday = now; render(); }
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
render();
