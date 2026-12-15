const WA_NUMBER = '6282121065868';
const form = document.getElementById('order-form');
const status = document.getElementById('form-status');
const configNotice = document.getElementById('whatsapp-config-notice');
const submitButton = form.querySelector('button[type="submit"]');
const packageOptions = document.getElementById('package-options');
const selectedPackagesList = document.getElementById('selected-packages-list');
const selectedPackagesEmpty = document.getElementById('selected-packages-empty');
const selectedPackagesValue = document.getElementById('selected-packages-value');
const estimatedTotalValue = document.getElementById('estimated-total');
const hasDestination = /^[1-9]\d{7,14}$/.test(WA_NUMBER);
const formatPrice = amount => `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
const packageCatalog = window.TEXTILE_CARE_PACKAGES;
const packagesById = new Map(packageCatalog.map(service => [service.id, service]));
const packageStorage = window.textileCarePackageStorage;
const selectedPackageIds = new Set();
const packageError = 'Pilihan paket tidak valid. Pilih kembali paket dari halaman Layanan.';
const selectionError = 'Pilih setidaknya satu paket sebelum mengirim formulir.';
const storageKey = 'textile-care-contact-form';
const searchParams = new URLSearchParams(window.location.search);
const hasUrlPackageSelection = searchParams.has('paket') || searchParams.has('packages');
let invalidPackageSelection = false;

function formatWhatsAppNumber(value) {
  if (!/^\+?\d+(?:[ -]+\d+)*$/.test(value)) return '';

  const match = /^(?:0|\+?62)(8[1-9]\d{7,10})$/.exec(value.replace(/[ -]/g, ''));
  return match ? `+62${match[1]}` : '';
}

const identityRules = {
  name: {
    isValid: value => /^\p{L}[\p{L}\p{M}]*(?: +\p{L}[\p{L}\p{M}]*)*$/u.test(value),
    requiredMessage: 'Masukkan nama lengkap Anda.',
    formatMessage: 'Nama hanya boleh berisi huruf dan spasi, tanpa angka atau tanda baca.',
  },
  phone: {
    isValid: value => Boolean(formatWhatsAppNumber(value)),
    requiredMessage: 'Masukkan nomor WhatsApp Anda.',
    formatMessage: 'Masukkan nomor WhatsApp Indonesia yang diawali 08 atau +628. Contoh: 081234567890.',
  },
  address: {
    isValid: value => /^[\p{L}\p{M}\p{N} .,'’\/()#&:–-]+$/u.test(value)
      && /\p{L}/u.test(value)
      && value.match(/[\p{L}\p{N}]+/gu).length >= 2,
    requiredMessage: 'Masukkan alamat lengkap Anda.',
    formatMessage: 'Isi alamat dengan keterangan seperti nama jalan dan nomor rumah atau nama wilayah.',
  },
};
const identityFields = Object.keys(identityRules).map(name => form.elements.namedItem(name));

function validateIdentityField(field) {
  const rule = identityRules[field.name];
  const value = field.value.trim();
  const message = !value ? rule.requiredMessage : rule.isValid(value) ? '' : rule.formatMessage;

  field.setCustomValidity(message);
  field.setAttribute('aria-invalid', String(Boolean(message)));
  document.getElementById(`${field.id}-error`).textContent = message;
  return !message;
}

function loadFormState() {
  try {
    const storedValue = sessionStorage.getItem(storageKey);
    return storedValue ? JSON.parse(storedValue) : null;
  } catch {
    return null;
  }
}

function saveFormState() {
  const fields = {};
  const choices = {};
  Array.from(form.elements).forEach(control => {
    if (!control.name) return;
    if (control.type === 'checkbox' || control.type === 'radio') {
      if (control.checked) {
        if (!choices[control.name]) choices[control.name] = [];
        choices[control.name].push(control.value);
      }
    } else if (control.type !== 'submit' && control.type !== 'button') {
      fields[control.name] = control.value;
    }
  });

  packageStorage.set([...selectedPackageIds]);
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ fields, choices }));
  } catch {
    // Storage may be unavailable or full; the form remains usable.
  }
}

function clearFormState() {
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // Storage may be unavailable; the form remains usable.
  }
}

const savedFormState = loadFormState();

if (!hasDestination) {
  configNotice.textContent = 'Formulir belum bisa dikirim karena nomor WhatsApp tujuan belum dikonfigurasi.';
  configNotice.hidden = false;
}

function renderPackageSelection() {
  const selectedPackages = packageCatalog.filter(service => selectedPackageIds.has(service.id));
  let total = 0;
  selectedPackagesList.replaceChildren();

  selectedPackages.forEach(service => {
    total += service.price;
    const item = document.createElement('li');
    item.textContent = `${service.name}   ${formatPrice(service.price)}/${service.unit}`;
    selectedPackagesList.append(item);
  });

  const packageSummary = selectedPackages
    .map(service => `${service.name}   ${formatPrice(service.price)}/${service.unit}`)
    .join('\n');
  selectedPackagesEmpty.hidden = selectedPackages.length > 0;
  document.getElementById('selected-packages-total').textContent = formatPrice(total);
  selectedPackagesValue.value = packageSummary;
  estimatedTotalValue.value = formatPrice(total);
  submitButton.disabled = !hasDestination || selectedPackages.length === 0;

  if (status.textContent === selectionError || status.textContent === packageError) {
    status.textContent = '';
  }
}

function setPackageSelection(packageIds) {
  selectedPackageIds.clear();
  packageIds.forEach(id => {
    if (packagesById.has(id)) selectedPackageIds.add(id);
  });
  packageOptions.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
    checkbox.checked = selectedPackageIds.has(checkbox.value);
    checkbox.closest('.form__package-option').classList.toggle('is-selected', checkbox.checked);
  });
  renderPackageSelection();
}

packageCatalog.forEach(service => {
  const label = document.createElement('label');
  label.className = 'form__package-option';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.name = 'package';
  checkbox.value = service.id;
  checkbox.checked = selectedPackageIds.has(service.id);
  const details = document.createElement('span');
  const name = document.createElement('strong');
  name.textContent = service.name;
  const price = document.createElement('small');
  price.textContent = `${formatPrice(service.price)}/${service.unit}`;
  details.append(name, price);
  label.append(checkbox, details);
  label.classList.toggle('is-selected', checkbox.checked);
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) {
      selectedPackageIds.add(service.id);
      packageStorage.add(service.id);
    } else {
      selectedPackageIds.delete(service.id);
      packageStorage.remove(service.id);
    }
    label.classList.toggle('is-selected', checkbox.checked);
    renderPackageSelection();
  });
  packageOptions.append(label);
});

if (savedFormState && savedFormState.fields) {
  Object.entries(savedFormState.fields).forEach(([name, value]) => {
    const control = Array.from(form.elements).find(item => item.name === name
      && item.type !== 'checkbox' && item.type !== 'radio');
    if (control && typeof value === 'string') control.value = value;
  });
}
if (savedFormState && savedFormState.choices) {
  Object.entries(savedFormState.choices).forEach(([name, values]) => {
    if (name === 'package') return;
    Array.from(form.elements)
      .filter(control => control.name === name && (control.type === 'checkbox' || control.type === 'radio'))
      .forEach(control => {
        control.checked = Array.isArray(values) && values.includes(control.value);
      });
  });
}

let restoredPackageIds = packageStorage.get();
if (!packageStorage.has() && savedFormState) {
  const legacyPackageIds = Array.isArray(savedFormState.packages)
    ? savedFormState.packages
    : savedFormState.choices && savedFormState.choices.package;
  if (Array.isArray(legacyPackageIds)) restoredPackageIds = legacyPackageIds;
}
restoredPackageIds.forEach(id => {
  if (packagesById.has(id)) selectedPackageIds.add(id);
});

if (savedFormState && savedFormState.fields && savedFormState.fields.schedule) {
  window.textileCareCalendar.restoreSchedule(savedFormState.fields.schedule);
}

if (hasUrlPackageSelection) {
  let urlPackageIds = [];
  if (searchParams.has('paket')) {
    const packageId = searchParams.get('paket');
    if (packageId) urlPackageIds.push(packageId);
    if (!packagesById.has(packageId)) invalidPackageSelection = true;
  }
  if (searchParams.has('packages')) {
    const packageIds = [...new Set((searchParams.get('packages') || '').split(',').filter(Boolean))];
    if (packageIds.some(id => !packagesById.has(id))) invalidPackageSelection = true;
    urlPackageIds.push(...packageIds);
  }
  // Merge URL selections with the restored shared cart before saving.
  urlPackageIds.forEach(id => selectedPackageIds.add(id));
}

setPackageSelection([...selectedPackageIds]);
form.noValidate = true;
identityFields.forEach(field => {
  field.addEventListener('blur', () => validateIdentityField(field));
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true') validateIdentityField(field);
  });
});
form.addEventListener('input', saveFormState);
form.addEventListener('change', saveFormState);
document.getElementById('calendar').addEventListener('click', saveFormState);
saveFormState();

if (invalidPackageSelection) status.textContent = packageError;

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!hasDestination) {
    status.textContent = 'Nomor WhatsApp tujuan belum tersedia.';
    return;
  }

  const [firstInvalidField] = identityFields.filter(field => !validateIdentityField(field));
  if (firstInvalidField) {
    firstInvalidField.focus();
    return;
  }

  if (!window.validateBookingSchedule()) {
    status.textContent = 'Tanggal atau jam tidak valid. Periksa kembali jadwal pemesanan.';
    return;
  }

  const f = Object.fromEntries(new FormData(form));
  if (!f.schedule) {
    status.textContent = 'Pilih tanggal dan waktu terlebih dahulu.';
    return;
  }

  if (!f.selectedPackages) {
    status.textContent = selectionError;
    return;
  }

  const text = encodeURIComponent(`Halo Textile Care, saya ingin pesan perawatan.
Nama: ${f.name.trim()}
Nomor WhatsApp: ${formatWhatsAppNumber(f.phone.trim())}
Paket yang dipilih:
${f.selectedPackages}
Total harga mulai: ${f.estimatedTotal}
Alamat: ${f.address.trim()}
Jadwal: ${f.schedule}
Kondisi: ${f.note.trim() || '-'}`);
  const whatsappWindow = window.open(`https://wa.me/${WA_NUMBER}?text=${text}`, '_blank');
  if (whatsappWindow) {
    clearFormState();
    packageStorage.clear();
    form.reset();
    selectedPackageIds.clear();
    packageOptions.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
      checkbox.checked = false;
      checkbox.closest('.form__package-option').classList.remove('is-selected');
    });
    renderPackageSelection();
    window.textileCareCalendar.clearSelection();
  }
  status.textContent = whatsappWindow
    ? 'WhatsApp terbuka. Tinjau pesan lalu kirim untuk menyelesaikan permintaan.'
    : 'WhatsApp tidak terbuka. Izinkan pop-up lalu coba lagi.';
});
