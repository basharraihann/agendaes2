/*
 * Motion otomatis (dari SPJ MKDI, js/gerak.js), disesuaikan untuk React/Inertia.
 *  - Grid kartu muncul bergantian, baris tabel memudar masuk, bar progres tumbuh.
 *  - Blok besar (kartu/section) muncul pelan saat masuk layar ketika di-scroll.
 *  - Hanya saat halaman dibuka / pindah halaman; penyegaran data berkala tidak memutar ulang.
 * Memakai atribut data-gerak (bukan class) supaya tidak tertimpa render ulang React.
 * Lewati bagian dengan atribut data-tanpa-gerak.
 */
(function () {
    var root = document.getElementById('app');
    if (!root || !('MutationObserver' in window) || !('IntersectionObserver' in window) || !window.WeakSet) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var LAMA = { tumpuk: 2000, sorot: 1200, pudar: 800, baris: 1400, bar: 1900, kartu: 600 };
    var sudah = new WeakSet();          // tiap elemen hanya dianimasikan sekali
    var path = null, pengamat = null, batas = null;

    var io = new IntersectionObserver(function (entri) {
        entri.forEach(function (e) {
            if (!e.isIntersecting) return;
            var el = e.target;
            io.unobserve(el);
            el.removeAttribute('data-gerak-tunggu');
            // Dilepas setelah selesai agar tidak ada sisa efek pada sticky/fixed/dropdown
            setTimeout(function () { el.removeAttribute('data-gerak'); }, LAMA[el.getAttribute('data-gerak')] || 2000);
        });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });

    function pasang(el, jenis) {
        if (sudah.has(el)) return;
        sudah.add(el);
        el.setAttribute('data-gerak', jenis);
        el.setAttribute('data-gerak-tunggu', '');
        io.observe(el);
    }

    function dilewati(el) {
        return el.closest('[data-tanpa-gerak], form, [role="dialog"], .fc, .animate-pop-in');
    }

    function pindai() {
        if (location.pathname.indexOf('/tv') === 0) return;   // layar TV punya animasi sendiri
        var main = root.querySelector('main');
        if (!main) return;

        // Halaman masuk: hanya dua panel besarnya
        if (location.pathname.indexOf('/login') === 0) {
            root.querySelectorAll('main [class*="rounded-[26px]"], aside.bg-navy').forEach(function (el) { pasang(el, 'kartu'); });
            return;
        }

        // 1. Grid kartu (2–30 anak, bukan formulir / kalender tanggal)
        main.querySelectorAll('.grid').forEach(function (el) {
            var n = el.children.length;
            if (n < 2 || n > 30 || dilewati(el) || el.classList.contains('grid-cols-7')) return;
            if (el.querySelector('input, select, textarea') || el.parentElement.closest('[data-gerak="tumpuk"]')) return;
            pasang(el, 'tumpuk');
        });

        // 2. Blok besar: section dan kartu rounded-2xl yang tidak bersarang di blok/grid lain
        main.querySelectorAll('section, [class*="rounded-2xl"]').forEach(function (el) {
            if (sudah.has(el) || dilewati(el)) return;
            if (el.tagName !== 'SECTION' && !el.classList.contains('rounded-2xl') && !el.classList.contains('sm:rounded-2xl')) return;
            if (el.parentElement.closest('[data-gerak="sorot"], [data-gerak="tumpuk"], [data-gerak="pudar"]')) return;
            pasang(el, el.querySelector('#kal') ? 'pudar' : 'sorot');
        });

        // 3. Baris tabel
        main.querySelectorAll('tbody').forEach(function (tb) {
            if (tb.children.length >= 2 && !dilewati(tb)) pasang(tb, 'baris');
        });

        // 4. Bar progres: anak ber-style width di wadah rounded-full overflow-hidden
        main.querySelectorAll('[style*="width"]').forEach(function (el) {
            var p = el.parentElement;
            if (p && p.classList.contains('rounded-full') && p.classList.contains('overflow-hidden') && !dilewati(el)) pasang(el, 'bar');
        });
    }

    function berhenti() {
        if (pengamat) pengamat.disconnect();
        clearTimeout(batas);
        pengamat = null;
    }

    // Amati render React sebentar setelah halaman berganti
    function mulai() {
        if (location.pathname === path) return;
        path = location.pathname;
        berhenti();
        pengamat = new MutationObserver(pindai);
        pengamat.observe(root, { childList: true, subtree: true });
        batas = setTimeout(berhenti, 1500);
        pindai();
    }

    // Jika halaman pertama lambat dirender, tunggu sampai muncul dulu
    function awal() {
        if (root.querySelector('main')) return mulai();
        var tunggu = new MutationObserver(function () {
            if (!root.querySelector('main')) return;
            tunggu.disconnect();
            mulai();
        });
        tunggu.observe(root, { childList: true, subtree: true });
    }

    awal();
    document.addEventListener('inertia:navigate', mulai);
})();
