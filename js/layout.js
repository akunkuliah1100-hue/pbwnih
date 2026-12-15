/* ===== NAVBAR & FOOTER (satu sumber untuk semua halaman) =====
   Edit menu / alamat / kontak di sini saja. */
const NAV = [
  { href: 'index.html', label: 'Beranda', id: 'home' },
  { href: 'layanan.html', label: 'Layanan', id: 'layanan' },
  { href: 'tentang-kami.html', label: 'Tentang Kami', id: 'tentang' },
  { href: 'kontak.html', label: 'Kontak', id: 'kontak' },
];

const page = document.body.dataset.page;

document.getElementById('navbar').innerHTML = `
  <nav class="navbar" aria-label="Navigasi utama">
    <div class="container navbar__inner">
      <a class="navbar__brand" href="index.html">Textile Care</a>
      <button class="navbar__toggle" type="button" aria-label="Buka menu" aria-controls="primary-menu" aria-expanded="false">☰</button>
      <ul class="navbar__menu" id="primary-menu">
        ${NAV.map(n => `<li><a href="${n.href}" ${n.id === page ? 'aria-current="page"' : ''}>${n.label}</a></li>`).join('')}
        <li><a class="btn btn--blue" href="kontak.html">Pesan Sekarang</a></li>
      </ul>
    </div>
  </nav>`;

document.getElementById('footer').innerHTML = `
  <div class="footer">
    <div class="container footer__inner">
      <div><div class="footer__brand">Textile Care</div>Perawatan khusus tekstil interior</div>
      <address class="footer__contact">
        <div><strong>Telepon</strong><span>+62 821-2106-5868</span></div>
        <div><strong>Email</strong><span>halocaretextile@gmail.com</span></div>
        <div><strong>Alamat</strong><span>Jl. Margonda Raya No.100, Pondok Cina, Kecamatan Beji, Kota Depok, Jawa Barat 16424, Indonesia</span></div>
      </address>
    </div>
  </div>`;

const toggle = document.querySelector('.navbar__toggle');
const menu = document.getElementById('primary-menu');
function setMenuOpen(open) {
  menu.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
}

toggle.addEventListener('click', () => {
  setMenuOpen(!menu.classList.contains('is-open'));
});

menu.addEventListener('click', event => {
  if (event.target.closest('a')) setMenuOpen(false);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenuOpen(false);
    toggle.focus();
  }
});

/* ===== IKON (sprite SVG) =====
   Pakai di HTML: <span class="icon"><svg><use href="#i-sofa"/></svg></span> */
document.body.insertAdjacentHTML('afterbegin', `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-sofa" viewBox="0 0 24 24"><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M6 18v2M18 18v2"/></symbol>
  <symbol id="i-carpet" viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="1"/><rect x="7" y="9" width="10" height="6"/><path d="M4 9H2M4 15H2M20 9h2M20 15h2"/></symbol>
  <symbol id="i-curtain" viewBox="0 0 24 24"><path d="M3 4h18"/><path d="M5 4c3 4 3 12 0 16M19 4c-3 4-3 12 0 16"/><path d="M5 4v16M19 4v16M12 4v16"/></symbol>
  <symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.5"/></symbol>
  <symbol id="i-drop" viewBox="0 0 24 24"><path d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5Z"/><path d="M9 15.5a3 3 0 0 0 3 3"/></symbol>
  <symbol id="i-phone" viewBox="0 0 24 24"><path d="M7 3h4l2 5-2.5 1.8a15 15 0 0 0 3.7 3.7L16 11l5 2v4a2 2 0 0 1-2.2 2C10.8 18.2 5.8 13.2 5 5.2A2 2 0 0 1 7 3Z"/></symbol>
  <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></symbol>
  <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
  <symbol id="i-location" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
  <symbol id="i-instagram" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".5"/></symbol>
  <symbol id="i-whatsapp" viewBox="0 0 24 24"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8.5c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4 0 .5l-.5.6c-.2.2-.2.3-.1.5.4.7 1 1.3 1.7 1.7.2.1.3.1.5-.1l.6-.7c.2-.2.3-.2.5-.1l1.6.8c.2.1.3.2.3.4 0 .3-.2.8-.5 1-.4.4-1 .6-1.6.5-1.1-.2-2.4-.9-3.5-2-1.1-1.1-1.7-2.4-1.8-3.4-.1-.6.2-1.1.5-1.3Z"/></symbol>
</svg>`);
