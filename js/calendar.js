/* ===== KALENDER & PILIH WAKTU (halaman Kontak) =====
   Atur hari libur, jam, dan tanggal penuh di CONFIG. */
const CONFIG = {
  closedWeekdays: [0],                 // 0 = Minggu
  fullDates: [],                       // contoh: ['2026-12-12']
  slots: ['08.00 – 11.00', '11.00 – 13.00', '13.00 – 15.00', '15.00 – 17.00'],
};
const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const DOW = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];

const el = document.getElementById('calendar');
const state = { y: new Date().getFullYear(), m: new Date().getMonth(), date: null, slot: null };
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today = new Date(); today.setHours(0,0,0,0);

function render(focusSelector) {
  const first = new Date(state.y, state.m, 1);
  const days = new Date(state.y, state.m + 1, 0).getDate();
  const previousMonth = new Date(state.y, state.m - 1, 1);
  const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const previousDisabled = previousMonth < currentMonth;
  const slotsConfigured = Array.isArray(CONFIG.slots) && CONFIG.slots.length > 0;
  let cells = DOW.map(d => `<div class="cal__dow">${d}</div>`).join('') + '<div class="cal__spacer" aria-hidden="true"></div>'.repeat(first.getDay());
  let availableDays = 0;
  for (let d = 1; d <= days; d++) {
    const dt = new Date(state.y, state.m, d);
    const date = iso(dt);
    const off = !slotsConfigured || dt < today || CONFIG.closedWeekdays.includes(dt.getDay()) || CONFIG.fullDates.includes(date);
    if (!off) availableDays++;
    cells += `<button type="button" class="cal__day ${state.date === date ? 'is-selected' : ''}" data-date="${date}" aria-label="${DOW[dt.getDay()]} ${d} ${MONTHS[state.m]} ${state.y}" aria-pressed="${state.date === date}" ${date === iso(today) ? 'aria-current="date"' : ''} ${off ? 'disabled' : ''}><span class="cal__day-number">${d}</span><span class="cal__day-weekday">${DOW[dt.getDay()]}</span></button>`;
  }
  el.innerHTML = `
    <div class="cal" aria-live="polite">
      <div class="cal__head">
        <button type="button" data-nav="-1" aria-label="Bulan sebelumnya" ${previousDisabled ? 'disabled' : ''}>‹</button>
        <span>${MONTHS[state.m]} ${state.y}</span>
        <button type="button" data-nav="1" aria-label="Bulan berikutnya">›</button>
      </div>
      <div class="cal__grid">${cells}</div>
      <div class="cal__legend"><span>Tanggal abu-abu tidak tersedia.</span><span>Tanggal berwarna dipilih.</span></div>
      ${availableDays === 0 ? '<p class="cal__empty" role="status">Tidak ada jadwal tersedia pada bulan ini.</p>' : ''}
      ${slotsConfigured ? '' : '<p class="cal__empty" role="alert">Jadwal belum dikonfigurasi.</p>'}
    </div>
    ${state.date && slotsConfigured ? `<p class="form__hint" style="margin-top:.75rem">Pilih waktu untuk ${state.date}</p>
      <div class="slots">${CONFIG.slots.map(s => `<button type="button" class="slot ${state.slot === s ? 'is-selected' : ''}" data-slot="${s}">${s}</button>`).join('')}</div>` : ''}`;
  document.getElementById('schedule').value = state.date && state.slot ? `${state.date} ${state.slot}` : '';
  if (focusSelector) {
    const focusTarget = el.querySelector(focusSelector);
    if (focusTarget && !focusTarget.disabled) focusTarget.focus();
    else el.querySelector('[data-nav="1"]').focus();
  }
}

el.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]'), day = e.target.closest('[data-date]'), slot = e.target.closest('[data-slot]');
  if (!nav && !day && !slot) return;
  let focusSelector = null;
  if (nav) {
    state.m += Number(nav.dataset.nav);
    if (state.m > 11) { state.m = 0; state.y++; }
    if (state.m < 0) { state.m = 11; state.y--; }
    focusSelector = `[data-nav="${nav.dataset.nav}"]`;
  }
  if (day) {
    state.date = day.dataset.date;
    state.slot = null;
    focusSelector = `[data-date="${state.date}"]`;
  }
  if (slot) {
    state.slot = slot.dataset.slot;
    focusSelector = `[data-slot="${state.slot}"]`;
  }
  render(focusSelector);
});
render();
