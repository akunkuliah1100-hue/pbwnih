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
const selectedPackageIds = new Set();
const packageError = 'Pilihan paket tidak valid. Pilih kembali paket dari halaman Layanan.';
const selectionError = 'Pilih setidaknya satu paket sebelum mengirim formulir.';
let invalidPackageSelection = false;

if (!hasDestination) {
  configNotice.textContent = 'Formulir belum bisa dikirim karena nomor WhatsApp tujuan belum dikonfigurasi.';
  configNotice.hidden = false;
}

const packageParam = new URLSearchParams(window.location.search).get('packages');
if (packageParam) {
  const packageIds = [...new Set(packageParam.split(',').filter(Boolean))];
  invalidPackageSelection = packageIds.some(id => !packagesById.has(id));
  packageIds.forEach(id => {
    if (packagesById.has(id)) selectedPackageIds.add(id);
  });
}

function renderPackageSelection() {
  const selectedPackages = packageCatalog.filter(service => selectedPackageIds.has(service.id));
  let total = 0;
  selectedPackagesList.replaceChildren();

  selectedPackages.forEach(service => {
    total += service.price;
    const item = document.createElement('li');
    item.textContent = `${service.name} — ${formatPrice(service.price)}/${service.unit}`;
    selectedPackagesList.append(item);
  });

  const packageSummary = selectedPackages
    .map(service => `${service.name} — ${formatPrice(service.price)}/${service.unit}`)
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

packageCatalog.forEach(service => {
  const label = document.createElement('label');
  label.className = 'form__package-option';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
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
    if (checkbox.checked) selectedPackageIds.add(service.id);
    else selectedPackageIds.delete(service.id);
    label.classList.toggle('is-selected', checkbox.checked);
    renderPackageSelection();
  });
  packageOptions.append(label);
});

renderPackageSelection();
if (invalidPackageSelection) status.textContent = packageError;

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!hasDestination) {
    status.textContent = 'Nomor WhatsApp tujuan belum tersedia.';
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
Nama: ${f.name}
Nomor WhatsApp: ${f.phone}
Paket yang dipilih:
${f.selectedPackages}
Total harga mulai: ${f.estimatedTotal}
Alamat: ${f.address}
Jadwal: ${f.schedule}
Kondisi: ${f.note || '-'}`);
  const whatsappWindow = window.open(`https://wa.me/${WA_NUMBER}?text=${text}`, '_blank');
  status.textContent = whatsappWindow
    ? 'WhatsApp terbuka. Tinjau pesan lalu kirim untuk menyelesaikan permintaan.'
    : 'WhatsApp tidak terbuka. Izinkan pop-up lalu coba lagi.';
});
