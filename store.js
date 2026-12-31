// Warstwa danych. Interfejs nie dotyka localStorage bezpośrednio.
const Store = (() => {
  const KEY = 'habbit-tracker';
  const empty = () => ({ version: 1, habits: [], done: {}, sleep: [] });
  const valid = d => d && d.version === 1 && Array.isArray(d.habits) && Array.isArray(d.sleep) && d.done &&
    d.habits.every(h => h.id && typeof h.name === 'string' && Array.isArray(h.days)) &&
    d.sleep.every(e => /^\d{4}-\d\d-\d\d$/.test(e.date) && Number.isFinite(e.hours));
  let data = empty(), broken = false;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); if (valid(d)) data = d; else broken = true; }
  } catch { broken = true; }
  const save = () => {
    if (broken) return alert('Nie można odczytać zapisanych danych, więc ich nie nadpisuję. Zaimportuj kopię zapasową.');
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { alert('Nie udało się zapisać danych.'); }
  };
  // Wpis snu: {date, hours, source, updatedAt}. Jeden na dzień i źródło.
  // Przyszły import: Store.setSleep(data, godziny, 'apple-health')
  const setSleep = (date, hours, source = 'manual') => {
    data.sleep = data.sleep.filter(e => !(e.date === date && e.source === source));
    if (hours != null) data.sleep.push({ date, hours, source, updatedAt: new Date().toISOString() });
    save();
  };
  // Wpis ręczny ma pierwszeństwo przed automatycznym.
  const getSleep = date => {
    const all = data.sleep.filter(e => e.date === date);
    return all.find(e => e.source === 'manual') || all[0];
  };
  return {
    get data() { return data; }, save, setSleep, getSleep,
    export: () => JSON.stringify(data, null, 2),
    import(text) {
      const d = JSON.parse(text);
      if (!valid(d)) throw new Error('format');
      data = d; broken = false; save();
    }
  };
})();
