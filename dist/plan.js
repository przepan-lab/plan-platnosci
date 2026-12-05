'use strict';
const el = id => document.getElementById(id);
const key = 'plan-platnosci-v1';
const money = cents => (cents / 100).toLocaleString('pl-PL',{style:'currency',currency:'PLN'});
const summaryCurrency = new Intl.NumberFormat('pl-PL', {style: 'currency', currency: 'PLN', useGrouping: 'always'});
let items = [], archive = [], selected = null, lastStored;
function loadState() {
  const raw = localStorage.getItem(key);
  const state = JSON.parse(raw ?? '[]');
  items = Array.isArray(state) ? state : state.items;
  archive = Array.isArray(state) ? [] : state.archive;
  lastStored = raw;
}
try { loadState(); }
catch { el('note').textContent = 'Nie udało się odczytać zapisanej listy.'; }
function sameDateAt(index, otherIndex) {
  return Boolean(items[index] && items[index].date === items[otherIndex]?.date);
}
function render(){
  items.sort((a, b) => a.date.length - b.date.length || a.date.localeCompare(b.date));
  el('rows').replaceChildren();
  for(const item of items){
    const row = el('rows').insertRow();
    const control = document.createElement('label');
    control.className = 'paid-control';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    control.title = 'Zapisz w historii i przesuń termin o miesiąc';
    checkbox.setAttribute('aria-label', control.title + ': ' + item.desc);
    checkbox.onchange = () => {
      if (!checkbox.checked) return;
      archive.push({ ...item, id: crypto.randomUUID(), recorded: localDay() });
      item.date = nextMonth(item.date);
      if (item.billingMonth) {
        item.billingMonth = nextMonth(item.billingMonth + '-01').slice(0, -3);
      }
      item.cents = 0;
      delete item.paid;
      save();
    };
    control.append(checkbox);
    row.insertCell().append(control);
    const [year,month,day] = item.date.split('-');
    for(const value of [item.desc, day+'.'+month+'.'+year, money(item.cents)]) {
      const cell = row.insertCell();
      cell.className = 'payment-data';
      cell.textContent = value;
    }
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'payment-options';
    trigger.textContent = item.desc;
    trigger.setAttribute('aria-label', 'Opcje płatności: ' + item.desc);
    trigger.setAttribute('aria-haspopup', 'dialog');
    row.cells[1].replaceChildren(trigger);
    if (item.billingMonth) {
      const [billingYear, billingMonth] = item.billingMonth.split('-');
      const period = document.createElement('span');
      period.className = 'billing-period';
      period.title = 'Miesiąc rozliczeniowy ' + billingMonth + '/' + billingYear;
      period.textContent = 'za ' + billingMonth + '/' + billingYear;
      row.cells[1].append(period);
    }
    row.onclick = event => {
      if (!event.target.closest('.payment-data')) return;
      selected=item.id;
      el('itemTitle').textContent=item.desc;
      const index = row.sectionRowIndex;
      el('up').disabled = !sameDateAt(index, index - 1);
      el('down').disabled = !sameDateAt(index, index + 1);
      el('options').showModal();
    };
  }
  el('empty').hidden=items.length>0;
  updateTotals();
}
function nextMonth(date) {
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(0);
  last.setUTCFullYear(year, month + 1, 0);
  return [
    String(last.getUTCFullYear()).padStart(4, '0'),
    String(last.getUTCMonth() + 1).padStart(2, '0'),
    String(Math.min(day, last.getUTCDate())).padStart(2, '0')
  ].join('-');
}
function updateTotals(){
  const total = items.reduce((sum, item) => sum + item.cents, 0);
  el('total').textContent = summaryCurrency.format(total / 100);
}
function save(){
  try {
    if (localStorage.getItem(key) !== lastStored) {
      loadState();
      el('note').textContent = 'Plan zmienił się w innej karcie. Sprawdź aktualną listę i ponów operację.';
      render();
      return false;
    }
    const raw = JSON.stringify({items, archive});
    localStorage.setItem(key, raw);
    lastStored = raw;
  } catch {
    const state = JSON.parse(lastStored || '[]');
    items = Array.isArray(state) ? state : state.items;
    archive = Array.isArray(state) ? [] : state.archive;
    el('note').textContent = 'Nie udało się zapisać zmiany w przeglądarce.';
    render();
    return false;
  }
  render();
  return true;
}
function editor(item){
  selected=item?.id ?? null;
  el('heading').textContent=item?'Edytuj płatność':'Dodaj płatność';
  el('desc').value=item?.desc ?? '';
  const now=new Date(); now.setMinutes(now.getMinutes()-now.getTimezoneOffset());
  el('date').value=item?.date ?? now.toISOString().slice(0,10);
  el('billing-month').value=item?.billingMonth ?? '';
  el('amount').value=item?(item.cents/100).toFixed(2).replace('.',','):'';
  el('editor').showModal();
}
el('add').onclick=()=>editor(null);
el('cancel').onclick=()=>el('editor').close();
el('closeMenu').onclick=()=>el('options').close();
el('edit').onclick=()=>{el('options').close();editor(items.find(item=>item.id===selected));};
el('desc').oninput=()=>el('desc').setCustomValidity('');
el('form').onsubmit=event=>{
  event.preventDefault();
  const desc=el('desc').value.trim();
  if(!desc){el('desc').setCustomValidity('Wpisz opis płatności.');el('desc').reportValidity();return;}
  const [zl,gr='']=el('amount').value.replace(',','.').split('.');
  const item={id:selected??crypto.randomUUID(),desc,date:el('date').value,cents:Number(zl)*100+Number(gr.padEnd(2,'0'))};
  item.billingMonth = el('billing-month').value;
  if(selected) items=items.map(old=>old.id===selected?{...old,...item}:old);
  else items.push(item);
  el('editor').close();save();
};
function move(offset){
  const from=items.findIndex(item=>item.id===selected),to=from+offset;
  if(sameDateAt(from, to)){[items[from],items[to]]=[items[to],items[from]];save();}
  el('options').close();
}
el('up').onclick=()=>move(-1);
el('down').onclick=()=>move(1);
el('del').onclick=()=>{
  if(confirm('Usunąć płatność „'+el('itemTitle').textContent+'”?')){
    items=items.filter(item=>item.id!==selected);el('options').close();save();
  }
};
render();

// Keep ordinary swipes native until a stationary long press starts a reorder.
const rows = el('rows');
let hold = null;

function clearDropMark() {
  hold.target?.classList.remove('drop-before', 'drop-after');
  hold.target = null;
}

function endHold(commit = false) {
  if (!hold) return;
  clearTimeout(hold.timer);
  cancelAnimationFrame(hold.frame);
  const { row, target, after } = hold;
  const from = row.sectionRowIndex;
  const to = target ? target.sectionRowIndex + Number(after) : from;
  row.classList.remove('held');
  clearDropMark();
  hold = null;
  if (commit && target && to !== from && to !== from + 1) {
    const [item] = items.splice(from, 1);
    items.splice(to > from ? to - 1 : to, 0, item);
    save();
  }
}

function markDestination() {
  const { row, y } = hold;
  const bounds = rows.getBoundingClientRect();
  const hit = document.elementFromPoint(bounds.left + bounds.width / 2,
    Math.max(0, Math.min(innerHeight - 1, y)));
  let target = hit?.closest('#rows tr');
  if (y < bounds.top) target = rows.firstElementChild;
  if (y >= bounds.bottom) target = rows.lastElementChild;
  clearDropMark();
  if (!target || target === row || !sameDateAt(row.sectionRowIndex, target.sectionRowIndex)) return;
  const box = target.getBoundingClientRect();
  hold.after = y >= box.top + box.height / 2;
  hold.target = target;
  target.classList.add(hold.after ? 'drop-after' : 'drop-before');
}

function scrollWhileDragging() {
  if (!hold?.active) return;
  const edge = 56;
  const speed = hold.y < edge ? hold.y - edge : Math.max(0, hold.y - (innerHeight - edge));
  if (speed) {
    window.scrollBy(0, Math.sign(speed) * Math.min(12, Math.ceil(Math.abs(speed) / 5)));
    markDestination();
  }
  hold.frame = requestAnimationFrame(scrollWhileDragging);
}

rows.addEventListener('touchstart', event => {
  endHold();
  const row = event.target.closest('tr');
  if (!row || !event.target.closest('.payment-data') || event.touches.length !== 1) return;
  const index = row.sectionRowIndex;
  if (!sameDateAt(index, index - 1) && !sameDateAt(index, index + 1)) return;
  const { clientX, clientY } = event.touches[0];
  hold = { row, x: clientX, y: clientY };
  hold.timer = setTimeout(() => {
    hold.active = true;
    row.classList.add('held');
    hold.frame = requestAnimationFrame(scrollWhileDragging);
  }, 420);
}, { passive: true });

rows.addEventListener('touchmove', event => {
  if (!hold) return;
  if (event.touches.length !== 1 || !event.cancelable) return endHold();
  const { clientX, clientY } = event.touches[0];
  if (!hold.active) {
    if (Math.hypot(clientX - hold.x, clientY - hold.y) > 7) endHold();
    return;
  }
  event.preventDefault();
  hold.y = clientY;
  markDestination();
}, { passive: false });

rows.addEventListener('touchend', event => {
  if (hold?.active && event.cancelable) event.preventDefault();
  endHold(event.touches.length === 0);
}, { passive: false });
rows.addEventListener('touchcancel', () => endHold());
window.addEventListener('blur', () => endHold());
rows.addEventListener('contextmenu', event => {
  if (hold) event.preventDefault();
});

const backupFormat = 'plan-platnosci';
const backupStatus = el('backup-status');
const backupFile = el('backup-file');

function localDay() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0,10);
}
function download(blob, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

const displayDay = date => date.split('-').reverse().join('.');
function showHistory() {
  const list = el('history-list');
  list.replaceChildren();
  for (const entry of [...archive].reverse()) {
    const row = document.createElement('li');
    const desc = document.createElement('strong');
    const amount = document.createElement('span');
    const details = document.createElement('small');
    desc.textContent = entry.desc;
    amount.textContent = money(entry.cents);
    details.textContent = 'Zaznaczono ' + displayDay(entry.recorded) + ' · Termin ' + displayDay(entry.date)
      + (entry.billingMonth ? ' · za ' + entry.billingMonth.split('-').reverse().join('/') : '');
    row.append(desc, amount, details);
    list.append(row);
  }
  el('history-export').disabled = !archive.length;
  el('history-empty').hidden = !!archive.length;
}
el('history-open').onclick = () => { showHistory(); el('archive').showModal(); };
el('history-close').onclick = () => el('archive').close();
el('history-export').onclick = () => {
  const rows = [['Opis płatności','Data zaznaczenia','Termin płatności','Miesiąc rozliczeniowy','Kwota (PLN)']];
  for (const entry of archive) {
    const desc = /^[\s]*[=+@-]|^[\t\r\n]/.test(entry.desc) ? "'" + entry.desc : entry.desc;
    rows.push([desc, entry.recorded, entry.date, entry.billingMonth || '', (entry.cents / 100).toFixed(2).replace('.', ',')]);
  }
  const csv = rows.map(row => row.map(value => '"' + value.replaceAll('"', '""') + '"').join(';')).join('\r\n');
  download(new Blob(['\uFEFF',csv], {type:'text/csv;charset=utf-8'}), 'historia-platnosci-' + localDay() + '.csv');
};
el('backup-save').onclick = () => {
  const backup = {format: backupFormat, version: 2, items, archive};
  download(new Blob([JSON.stringify(backup,null,2)], {type:'application/json'}), 'plan-platnosci-' + localDay() + '.json');
  backupStatus.textContent = 'Przygotowano plik kopii. Liczba płatności: ' + items.length + '.';
};

function readBackup(text) {
  const backup = JSON.parse(text);
  if (backup?.format !== backupFormat || ![1,2].includes(backup.version) || !Array.isArray(backup.items)) {
    throw new Error('Nieobsługiwany format kopii');
  }
  const restoredItems = readEntries(backup.items);
  if (backup.version === 1) return {items: restoredItems, archive: null};
  if (!Array.isArray(backup.archive)) throw new Error('Niepoprawna historia');
  return {items: restoredItems, archive: readEntries(backup.archive, true)};
}

function readEntries(entries, historical = false) {
  const ids = new Set();
  return entries.map(item => {
    if (!item || typeof item.id !== 'string' || !item.id || ids.has(item.id) ||
        typeof item.desc !== 'string' || !item.desc.trim() ||
        typeof item.date !== 'string' || !/^\d{4,}-\d{2}-\d{2}$/.test(item.date) ||
        (item.billingMonth !== undefined && item.billingMonth !== '' &&
          (typeof item.billingMonth !== 'string' || !/^\d{4,}-(0[1-9]|1[0-2])$/.test(item.billingMonth))) ||
        !Number.isSafeInteger(item.cents) || item.cents < 0 ||
        (item.paid !== undefined && typeof item.paid !== 'boolean')) {
      throw new Error('Niepoprawna płatność');
    }
    const [year, month, day] = item.date.split('-').map(Number);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    if (year < 1 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      throw new Error('Niepoprawna data');
    }
    if (historical && (typeof item.recorded !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.recorded) ||
        new Date(item.recorded).toJSON()?.slice(0,10) !== item.recorded)) throw new Error('Niepoprawna data wpisu');
    ids.add(item.id);
    return { ...(historical ? {recorded:item.recorded} : {}), id: item.id, desc: item.desc, date: item.date, billingMonth: item.billingMonth ?? '', cents: item.cents };
  });
}

el('backup-load').onclick = () => backupFile.click();
backupFile.onchange = async () => {
  const file = backupFile.files[0];
  if (!file) return;
  backupFile.value = '';
  let restored;
  try {
    restored = readBackup(await file.text());
  } catch {
    backupStatus.textContent = 'Nie udało się odczytać kopii. Wybierz plik JSON zapisany przez Plan płatności.';
    return;
  }
  const message = restored.archive === null
    ? 'Wczytać plan ze starszej kopii? Obecna historia zostanie zachowana.'
    : 'Zastąpić plan i historię danymi z kopii? Płatności w kopii: ' + restored.items.length + ', wpisy historii: ' + restored.archive.length + '.';
  if ((items.length || archive.length) && !confirm(message)) {
    backupStatus.textContent = 'Anulowano wczytywanie kopii.';
    return;
  }
  items = restored.items;
  archive = restored.archive ?? archive;
  if (save()) backupStatus.textContent = 'Wczytano kopię. Płatności: ' + items.length + ', wpisy historii: ' + archive.length + '.';
};
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return;
  loadState();
  render();
  if (el('archive').open) showHistory();
});
