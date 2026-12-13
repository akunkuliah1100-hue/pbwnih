const packageCatalog = window.TEXTILE_CARE_PACKAGES;
const packagesById = new Map(packageCatalog.map(service => [service.id, service]));
const formatPrice = amount => `Rp${new Intl.NumberFormat('id-ID').format(amount)}`;
const packageStorage = window.textileCarePackageStorage;
const selectedPackages = new Set(packageStorage.get().filter(id => packagesById.has(id)));
const cards = [...document.querySelectorAll('.service-card[data-package-id]')];
const selectionBar = document.getElementById('selection-bar');
const selectionCount = document.getElementById('selection-count');
const selectionItems = document.getElementById('selection-items');
const selectionTotal = document.getElementById('selection-total');
const continueButton = document.getElementById('continue-order');
const mainContent = document.getElementById('main-content');
const selectionPlaceholder = document.getElementById('selection-bar-placeholder');
let barHideTimeout = null;
let previousScrollY = window.scrollY;

function updateSelectionBarPosition(scrollDirection) {
  if (selectionBar.hidden || selectedPackages.size === 0) return;

  const placeholderTop = selectionPlaceholder.getBoundingClientRect().top;
  const flowGap = parseFloat(getComputedStyle(selectionBar).getPropertyValue('--selection-bar-flow-gap')) || 28;
  const normalTop = placeholderTop + flowGap;
  const barHeight = selectionBar.getBoundingClientRect().height;
  const offset = parseFloat(getComputedStyle(selectionBar).getPropertyValue('--selection-bar-offset')) || 16;
  const fixedTop = window.innerHeight - barHeight - offset;
  const isInFlow = selectionBar.classList.contains('is-at-boundary');

  if (!isInFlow && normalTop <= fixedTop) {
    selectionBar.classList.add('is-at-boundary');
    mainContent.classList.add('selection-bar-in-flow');
  } else if (isInFlow && scrollDirection === 'up' && normalTop > fixedTop) {
    selectionBar.classList.remove('is-at-boundary');
    mainContent.classList.remove('selection-bar-in-flow');
  }
}

function updateSelectionBarVisibility() {
  if (selectedPackages.size > 0) {
    if (barHideTimeout !== null) {
      window.clearTimeout(barHideTimeout);
      barHideTimeout = null;
    }

    if (selectionBar.hidden) {
      selectionBar.hidden = false;
      window.requestAnimationFrame(() => {
        if (selectedPackages.size > 0) {
          selectionBar.classList.add('is-visible');
          updateSelectionBarPosition('');
        }
      });
    } else {
      selectionBar.classList.add('is-visible');
      window.requestAnimationFrame(() => updateSelectionBarPosition(''));
    }
    return;
  }

  selectionBar.classList.remove('is-at-boundary');
  mainContent.classList.remove('selection-bar-in-flow');
  if (selectionBar.hidden) return;

  selectionBar.classList.remove('is-visible');
  barHideTimeout = window.setTimeout(() => {
    if (selectedPackages.size === 0) {
      selectionBar.hidden = true;
    }
    barHideTimeout = null;
  }, 300);
}

function renderSelection(addedPackageId) {
  selectionItems.replaceChildren();
  let total = 0;

  cards.forEach(card => {
    const service = packagesById.get(card.dataset.packageId);
    if (!service) throw new Error(`Paket tidak dikenal: ${card.dataset.packageId}`);

    const price = card.querySelector('[data-package-price]');
    const toggle = card.querySelector('[data-package-toggle]');
    if (!price || !toggle) throw new Error(`Elemen paket ${service.name} tidak lengkap.`);

    price.replaceChildren(document.createTextNode(`Mulai ${formatPrice(service.price)}`));
    if (service.unit) {
      const unit = document.createElement('span');
      unit.textContent = `/${service.unit}`;
      price.append(unit);
    }

    const isSelected = selectedPackages.has(service.id);
    toggle.setAttribute('aria-pressed', String(isSelected));
    toggle.setAttribute('aria-label', isSelected
      ? `Batalkan pilihan ${service.name}`
      : `Tambahkan ${service.name} ke pilihan`);
    toggle.textContent = isSelected ? 'Dipilih ✓' : 'Tambah paket';

    if (!isSelected) return;
    total += service.price;

    const item = document.createElement('li');
    item.className = 'selection-bar__item';
    if (service.id === addedPackageId) item.classList.add('selection-bar__item--new');
    const check = document.createElement('span');
    check.className = 'selection-bar__check';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';
    const info = document.createElement('span');
    info.className = 'selection-bar__package-info';
    const name = document.createElement('strong');
    name.className = 'selection-bar__package-name';
    name.textContent = service.name;
    const priceLabel = document.createElement('span');
    priceLabel.className = 'selection-bar__package-price';
    priceLabel.textContent = `${formatPrice(service.price)}/${service.unit}`;
    info.append(name, priceLabel);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'selection-bar__remove';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Hapus ${service.name} dari pilihan`);
    remove.addEventListener('click', () => {
      selectedPackages.delete(service.id);
      packageStorage.remove(service.id);
      renderSelection();
    });
    item.append(check, info, remove);
    selectionItems.append(item);
  });

  selectionCount.textContent = String(selectedPackages.size);
  const formattedTotal = formatPrice(total);
  if (selectionTotal.textContent !== formattedTotal) {
    selectionTotal.classList.remove('is-changing');
    selectionTotal.textContent = formattedTotal;
    void selectionTotal.offsetWidth;
    selectionTotal.classList.add('is-changing');
  }
  continueButton.disabled = selectedPackages.size === 0;
  updateSelectionBarVisibility();
}

cards.forEach(card => {
  const serviceId = card.dataset.packageId;
  if (!packagesById.has(serviceId)) throw new Error(`Paket tidak dikenal: ${serviceId}`);

  card.querySelector('[data-package-toggle]').addEventListener('click', () => {
    let addedPackageId;
    if (selectedPackages.has(serviceId)) {
      selectedPackages.delete(serviceId);
      packageStorage.remove(serviceId);
    } else {
      selectedPackages.add(serviceId);
      packageStorage.add(serviceId);
      addedPackageId = serviceId;
    }
    renderSelection(addedPackageId);
  });
});

window.addEventListener('scroll', () => {
  const currentScrollY = window.scrollY;
  const direction = currentScrollY < previousScrollY ? 'up' : currentScrollY > previousScrollY ? 'down' : '';
  previousScrollY = currentScrollY;
  updateSelectionBarPosition(direction);
}, { passive: true });
window.addEventListener('resize', () => updateSelectionBarPosition(''));
document.querySelectorAll('.service-card__details').forEach(details => {
  details.addEventListener('toggle', () => updateSelectionBarPosition(''));
});

continueButton.addEventListener('click', () => {
  if (selectedPackages.size === 0) return;
  packageStorage.set([...selectedPackages]);
  const query = new URLSearchParams({ packages: [...selectedPackages].join(',') });
  window.location.href = `kontak.html?${query.toString()}`;
});

renderSelection();
