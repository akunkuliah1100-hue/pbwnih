/* Operational hours and fixed booking slots are evaluated in Jakarta time. */
const CONFIG = Object.freeze({
  timeZone: 'Asia/Jakarta',
  closedWeekdays: [0],
  fullDates: [],
  openingMinutes: 8 * 60,
  closingMinutes: 17 * 60,
  bookingCutoffMinutes: 45,
  refreshIntervalMs: 30 * 1000,
  slots: Object.freeze([
    Object.freeze({ id: '08:00', startMinutes: 8 * 60, endMinutes: 9 * 60 + 30, label: '08.00 - 09.30' }),
    Object.freeze({ id: '10:30', startMinutes: 10 * 60 + 30, endMinutes: 12 * 60, label: '10.30 - 12.00' }),
    Object.freeze({ id: '13:00', startMinutes: 13 * 60, endMinutes: 14 * 60 + 30, label: '13.00 - 14.30' }),
    Object.freeze({ id: '15:30', startMinutes: 15 * 60 + 30, endMinutes: 17 * 60, label: '15.30 - 17.00' }),
  ]),
});

(() => {
  const calendar = document.getElementById('calendar');
  const calendarDays = document.getElementById('calendar-days');
  const calendarMonth = document.getElementById('calendar-month');
  const calendarSlots = document.getElementById('calendar-slots');
  const selectionLabel = document.getElementById('calendar-selection-label');
  const previousMonthButton = document.getElementById('calendar-prev');
  const nextMonthButton = document.getElementById('calendar-next');
  const scheduleHours = document.getElementById('schedule-hours');
  const scheduleInput = document.getElementById('schedule');
  const scheduleError = document.getElementById('schedule-error');
  const bookingForm = document.getElementById('order-form');

  const wibFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: CONFIG.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const indonesiaDateFormatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const indonesiaMonthFormatter = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  });
  const weekdayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const state = {
    year: 0,
    month: 0,
    selectedDate: null,
    selectedSlot: null,
  };

  function formatTime(minutes) {
    const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
    const remainder = String(minutes % 60).padStart(2, '0');
    return `${hours}.${remainder}`;
  }

  function getTodayCutoffMinutes() {
    const lastSlotStart = Math.max(...CONFIG.slots.map(slot => slot.startMinutes));
    return lastSlotStart - CONFIG.bookingCutoffMinutes;
  }

  function getClosedSlotMessage() {
    return `Slot ini sudah ditutup. Pemesanan ditutup ${CONFIG.bookingCutoffMinutes} menit sebelum jam mulai.`;
  }

  function getWibNow(date = new Date()) {
    const parts = Object.fromEntries(wibFormatter.formatToParts(date).map(part => [part.type, part.value]));
    const minutes = Number(parts.hour) * 60 + Number(parts.minute);

    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      weekday: new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day))).getUTCDay(),
      minutes,
      seconds: Number(parts.second),
      secondsSinceMidnight: minutes * 60 + Number(parts.second),
    };
  }

  function parseIsoDate(value) {
    if (typeof value !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;

    return { year, month, day, weekday: date.getUTCDay() };
  }

  function addDays(value, amount) {
    const parsed = parseIsoDate(value);
    if (!parsed) return null;
    const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + amount));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
  }

  function isOperatingDate(value) {
    const parsed = parseIsoDate(value);
    return Boolean(parsed)
      && !CONFIG.closedWeekdays.includes(parsed.weekday)
      && !CONFIG.fullDates.includes(value);
  }

  function normalizeNow(now) {
    if (now instanceof Date) return getWibNow(now);
    if (now && typeof now.date === 'string' && Number.isFinite(now.secondsSinceMidnight)) return now;
    return getWibNow();
  }

  function getDateAvailability(dateValue, nowValue = new Date()) {
    const now = normalizeNow(nowValue);
    const parsed = parseIsoDate(dateValue);
    const isToday = dateValue === now.date;
    const isOperating = Boolean(parsed)
      && dateValue >= now.date
      && isOperatingDate(dateValue);
    const slots = CONFIG.slots.map(slot => ({
      ...slot,
      available: isOperating
        && slot.startMinutes >= CONFIG.openingMinutes
        && slot.endMinutes <= CONFIG.closingMinutes
        && (!isToday
          || slot.startMinutes * 60 - now.secondsSinceMidnight > CONFIG.bookingCutoffMinutes * 60),
    }));

    return {
      available: isOperating && slots.some(slot => slot.available),
      isToday,
      slots,
    };
  }

  function getNextAvailableDate(nowValue = new Date()) {
    const now = normalizeNow(nowValue);
    let date = now.date;
    for (let dayOffset = 0; dayOffset < 370; dayOffset += 1) {
      if (getDateAvailability(date, now).available) return date;
      date = addDays(date, 1);
    }
    return null;
  }

  function formatIndonesianDate(dateValue) {
    const parsed = parseIsoDate(dateValue);
    if (!parsed) return '';
    const date = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day));
    const label = indonesiaDateFormatter.format(date);
    return label.charAt(0).toLocaleUpperCase('id-ID') + label.slice(1);
  }

  function setScheduleError(message) {
    scheduleError.textContent = message;
  }

  function setViewToDate(dateValue) {
    const parsed = parseIsoDate(dateValue);
    if (!parsed) return;
    state.year = parsed.year;
    state.month = parsed.month - 1;
  }

  function changeMonth(amount) {
    refreshCalendar({ announce: true });
    const date = new Date(Date.UTC(state.year, state.month + amount, 1));
    state.year = date.getUTCFullYear();
    state.month = date.getUTCMonth();
    renderCalendar(getWibNow());
  }

  function renderCalendar(now) {
    const firstOfMonth = new Date(Date.UTC(state.year, state.month, 1));
    const daysInMonth = new Date(Date.UTC(state.year, state.month + 1, 0)).getUTCDate();
    const currentParts = parseIsoDate(now.date);
    const viewingCurrentOrEarlierMonth = state.year < currentParts.year
      || (state.year === currentParts.year && state.month <= currentParts.month - 1);
    const monthName = indonesiaMonthFormatter.format(firstOfMonth);
    calendarMonth.textContent = monthName.charAt(0).toLocaleUpperCase('id-ID') + monthName.slice(1);
    previousMonthButton.disabled = viewingCurrentOrEarlierMonth;
    nextMonthButton.disabled = false;

    let html = weekdayLabels.map(label => `<span class="calendar__weekday" aria-hidden="true">${label}</span>`).join('');
    for (let blank = 0; blank < firstOfMonth.getUTCDay(); blank += 1) {
      html += '<span class="calendar__empty" aria-hidden="true"></span>';
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateValue = `${state.year}-${String(state.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const availability = getDateAvailability(dateValue, now);
      const selected = dateValue === state.selectedDate;
      const today = dateValue === now.date;
      const label = formatIndonesianDate(dateValue);
      const classes = ['calendar__day'];
      if (selected) classes.push('is-selected');
      html += `<button class="${classes.join(' ')}" type="button" data-date="${dateValue}" aria-label="${label}${availability.available ? ', tersedia' : ', tidak tersedia'}" aria-pressed="${selected}"${today ? ' aria-current="date"' : ''}${availability.available ? '' : ' disabled'}>${day}</button>`;
    }
    calendarDays.innerHTML = html;
  }

  function updateScheduleValue(now) {
    if (!state.selectedDate || !state.selectedSlot) {
      scheduleInput.value = '';
      return;
    }

    const availability = getDateAvailability(state.selectedDate, now);
    const slot = availability.slots.find(item => item.id === state.selectedSlot);
    scheduleInput.value = availability.available && slot && slot.available
      ? `${state.selectedDate} ${slot.label}`
      : '';
  }

  function renderSlots(now) {
    if (!state.selectedDate) {
      selectionLabel.textContent = 'Tidak ada tanggal tersedia.';
      calendarSlots.innerHTML = '<p class="calendar__empty-message">Tidak ada jadwal yang dapat dipilih.</p>';
      return;
    }

    const availability = getDateAvailability(state.selectedDate, now);
    selectionLabel.textContent = `Pilih waktu untuk ${formatIndonesianDate(state.selectedDate)}`;
    calendarSlots.innerHTML = availability.slots.map(slot => {
      const selected = slot.id === state.selectedSlot && slot.available;
      return `<button class="calendar__slot${selected ? ' is-selected' : ''}" type="button" data-slot="${slot.id}" aria-pressed="${selected}"${slot.available ? '' : ' disabled'}>${slot.label}</button>`;
    }).join('');
  }

  function render(now = getWibNow()) {
    const activeElement = document.activeElement;
    let activeControl = null;
    if (calendarDays.contains(activeElement) && activeElement.dataset.date) {
      activeControl = { type: 'date', value: activeElement.dataset.date };
    } else if (calendarSlots.contains(activeElement) && activeElement.dataset.slot) {
      activeControl = { type: 'slot', value: activeElement.dataset.slot };
    }

    renderCalendar(now);
    renderSlots(now);
    updateScheduleValue(now);

    if (activeControl) {
      const selector = activeControl.type === 'date'
        ? `button[data-date="${activeControl.value}"]`
        : `button[data-slot="${activeControl.value}"]`;
      const replacement = calendar.querySelector(selector);
      if (replacement && !replacement.disabled) replacement.focus();
      else if (activeControl.type === 'date') calendarDays.querySelector('button:not(:disabled)')?.focus();
      else focusAvailableSlot();
    }
  }

  function refreshCalendar({ announce = false } = {}) {
    const now = getWibNow();
    let message = '';

    if (!state.selectedDate) {
      state.selectedDate = getNextAvailableDate(now);
      if (state.selectedDate) setViewToDate(state.selectedDate);
    } else {
      const availability = getDateAvailability(state.selectedDate, now);
      if (!availability.available) {
        const previousDate = state.selectedDate;
        state.selectedDate = getNextAvailableDate(now);
        state.selectedSlot = null;
        if (state.selectedDate) setViewToDate(state.selectedDate);
        if (announce) {
          message = previousDate === now.date
            ? `Pemesanan hari ini telah ditutup pukul ${formatTime(getTodayCutoffMinutes())} WIB. Tanggal dipindahkan ke ${formatIndonesianDate(state.selectedDate)}.`
            : `Tanggal yang dipilih sudah tidak tersedia. Tanggal dipindahkan ke ${formatIndonesianDate(state.selectedDate)}.`;
        }
      } else if (state.selectedSlot) {
        const slot = availability.slots.find(item => item.id === state.selectedSlot);
        if (!slot || !slot.available) {
          state.selectedSlot = null;
          if (announce) message = getClosedSlotMessage();
        }
      }
    }

    render(now);
    if (message) setScheduleError(message);
    else if (!state.selectedDate && announce) setScheduleError('Tidak ada tanggal operasional yang tersedia.');
  }

  function selectDate(dateValue) {
    const now = getWibNow();
    if (!getDateAvailability(dateValue, now).available) {
      refreshCalendar({ announce: true });
      setScheduleError('Tanggal tersebut sudah tidak tersedia. Pilih tanggal operasional lainnya.');
      return;
    }
    state.selectedDate = dateValue;
    state.selectedSlot = null;
    setViewToDate(dateValue);
    setScheduleError('');
    render(now);
  }

  function selectSlot(slotId) {
    const now = getWibNow();
    const availability = getDateAvailability(state.selectedDate, now);
    const slot = availability.slots.find(item => item.id === slotId);
    if (!availability.available) {
      refreshCalendar({ announce: true });
      return;
    }
    if (!slot || !slot.available) {
      refreshCalendar({ announce: true });
      setScheduleError(slot
        ? getClosedSlotMessage()
        : 'Slot pilihan sudah tidak tersedia. Pilih slot lain.');
      return;
    }
    state.selectedSlot = slotId;
    setScheduleError('');
    render(now);
  }

  function focusAvailableSlot() {
    const availableSlot = calendarSlots.querySelector('button:not(:disabled)');
    if (availableSlot) availableSlot.focus();
  }

  function validateBookingSchedule() {
    const now = getWibNow();
    const availability = state.selectedDate ? getDateAvailability(state.selectedDate, now) : null;

    if (!availability || !availability.available) {
      refreshCalendar({ announce: true });
      if (!scheduleError.textContent) setScheduleError('Pilih tanggal operasional yang masih tersedia.');
      const availableDate = calendarDays.querySelector('button:not(:disabled)');
      if (availableDate) availableDate.focus();
      return false;
    }

    const slot = availability.slots.find(item => item.id === state.selectedSlot);
    if (!slot) {
      state.selectedSlot = null;
      render(now);
      setScheduleError('Pilih salah satu slot waktu yang tersedia.');
      focusAvailableSlot();
      return false;
    }

    if (!slot.available) {
      state.selectedSlot = null;
      render(now);
      setScheduleError(getClosedSlotMessage());
      focusAvailableSlot();
      return false;
    }

    scheduleInput.value = `${state.selectedDate} ${slot.label}`;
    setScheduleError('');
    return true;
  }

  function restoreSchedule(value) {
    const match = /^(\d{4}-\d{2}-\d{2}) (.+)$/.exec(value || '');
    const slot = match && CONFIG.slots.find(item => item.label === match[2]);
    const availability = match && getDateAvailability(match[1]);
    if (!match || !slot || !availability || !availability.available
      || !availability.slots.some(item => item.id === slot.id && item.available)) {
      refreshCalendar();
      return false;
    }

    state.selectedDate = match[1];
    state.selectedSlot = slot.id;
    setViewToDate(match[1]);
    setScheduleError('');
    render(getWibNow());
    return true;
  }

  function clearSelection() {
    state.selectedSlot = null;
    state.selectedDate = getNextAvailableDate();
    if (state.selectedDate) setViewToDate(state.selectedDate);
    render();
  }

  calendarDays.addEventListener('click', event => {
    const button = event.target.closest('button[data-date]');
    if (button && !button.disabled) selectDate(button.dataset.date);
  });

  calendarSlots.addEventListener('click', event => {
    const button = event.target.closest('button[data-slot]');
    if (button && !button.disabled) selectSlot(button.dataset.slot);
  });

  previousMonthButton.addEventListener('click', () => changeMonth(-1));
  nextMonthButton.addEventListener('click', () => changeMonth(1));
  bookingForm.addEventListener('focusin', event => {
    if (!calendar.contains(event.target)) refreshCalendar({ announce: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshCalendar({ announce: true });
  });
  window.setInterval(() => refreshCalendar({ announce: true }), CONFIG.refreshIntervalMs);

  const initialNow = getWibNow();
  scheduleHours.textContent = `Jam operasional Senin-Sabtu, ${formatTime(CONFIG.openingMinutes)}-${formatTime(CONFIG.closingMinutes)} WIB. Pemesanan ditutup ${CONFIG.bookingCutoffMinutes} menit sebelum jam mulai slot.`;
  const initialDate = getNextAvailableDate(initialNow);
  if (initialDate) {
    state.selectedDate = initialDate;
    setViewToDate(initialDate);
  } else {
    state.year = Number(initialNow.date.slice(0, 4));
    state.month = Number(initialNow.date.slice(5, 7)) - 1;
  }

  window.validateBookingSchedule = validateBookingSchedule;
  window.textileCareCalendar = Object.freeze({
    getWibNow,
    getDateAvailability,
    getNextAvailableDate,
    restoreSchedule,
    clearSelection,
  });

  render(initialNow);
})();
