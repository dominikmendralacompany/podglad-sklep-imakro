/* IMAKRO - jeden mały skrypt motywu (bez jQuery). Działanie 1:1 z makiet:
   menu kategorii (panele działów; na telefonie cały ekran z podkategoriami jak smyk.com), wyszukiwarka z kategorią, schowek (serca), adres e-mail składany skryptem,
   galeria i wybór koloru na karcie produktu, filtry listy (komputer: od razu po zmianie, telefon: panel z licznikiem). */
(function () {
  'use strict';

  function ileProduktow(n) {
    if (n === 1) return '1 produkt';
    if ([2, 3, 4].indexOf(n % 10) >= 0 && [12, 13, 14].indexOf(n % 100) < 0) return n + ' produkty';
    return n + ' produktów';
  }
  function each(lista, fn) { Array.prototype.forEach.call(lista, fn); }

  // ---------- Menu kategorii: zamykanie kliknięciem obok i klawiszem Esc ----------
  var menu = document.getElementById('menu-kategorie');
  if (menu) {
    document.addEventListener('click', function (e) {
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
  }

  // ---------- Adres e-mail producenta składany skryptem (bez maila w surowym HTML) ----------
  each(document.querySelectorAll('.js-mail'), function (el) {
    var adres = el.getAttribute('data-u') + '@' + el.getAttribute('data-d');
    var a = document.createElement('a');
    a.href = 'mailto:' + adres;
    a.textContent = adres;
    el.appendChild(a);
  });

  // ---------- Galeria karty produktu ----------
  var tor = document.getElementById('tor');
  var pokazZdjecie = function () {};
  if (tor) {
    var zdjecia = tor.querySelectorAll('img');
    var miniatury = document.querySelectorAll('#miniatury button');
    var licznik = document.getElementById('licznik');
    var wstecz = document.getElementById('wstecz');
    var dalej = document.getElementById('dalej');
    var ile = zdjecia.length;
    var biezace = 0;
    var ustawStan = function (i) {
      biezace = i;
      if (licznik) licznik.textContent = (i + 1) + '/' + ile;
      if (wstecz) wstecz.disabled = i === 0;
      if (dalej) dalej.disabled = i === ile - 1;
      each(miniatury, function (m, k) { m.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    };
    pokazZdjecie = function (i) {
      i = Math.max(0, Math.min(ile - 1, i));
      tor.scrollTo({ left: i * tor.clientWidth, behavior: 'auto' });
      ustawStan(i);
    };
    var czeka = false;
    tor.addEventListener('scroll', function () {
      if (czeka) return;
      czeka = true;
      requestAnimationFrame(function () {
        czeka = false;
        var i = Math.round(tor.scrollLeft / tor.clientWidth);
        if (i !== biezace) ustawStan(i);
      });
    });
    if (wstecz) wstecz.addEventListener('click', function () { pokazZdjecie(biezace - 1); });
    if (dalej) dalej.addEventListener('click', function () { pokazZdjecie(biezace + 1); });
    each(miniatury, function (m, k) { m.addEventListener('click', function () { pokazZdjecie(k); }); });
  }

  // ---------- Wybór koloru (wariantu): zdjęcie, cena, nazwa koloru, kod, EAN, pole formularza ----------
  var daneProduktu = document.getElementById('produkt-dane');
  var kolory = document.getElementById('kolory');
  if (daneProduktu && kolory) {
    var warianty = JSON.parse(daneProduktu.textContent);
    var poId = {};
    warianty.forEach(function (w) { poId[w.id] = w; });
    var ustaw = function (id, el) { var x = document.getElementById(id); if (x) x.textContent = el; };
    each(kolory.querySelectorAll('button'), function (p) {
      p.addEventListener('click', function () {
        var w = poId[p.getAttribute('data-wariant')];
        if (!w) return;
        each(kolory.querySelectorAll('button'), function (q) { q.setAttribute('aria-pressed', q === p ? 'true' : 'false'); });
        var cena = document.getElementById('cena');
        if (cena) cena.innerHTML = w.c + '<span class="waluta">zł</span>';
        var obn = document.getElementById('obnizka');
        if (obn) {
          obn.hidden = !w.p && !w.m;
          ustaw('cena-stara', w.p ? w.p + '\u00a0zł' : '');
          ustaw('omnibus', w.m || '');
        }
        ustaw('kolor-nazwa', w.n);
        ustaw('p-kolor', w.n);
        ustaw('p-kod', w.k);
        ustaw('p-ean', w.e);
        var pole = document.getElementById('wariant-id');
        if (pole) pole.value = w.id;
        var atr = document.getElementById('wariant-atr');
        if (atr) atr.value = w.s;
        var przycisk = document.getElementById('do-koszyka');
        if (przycisk) {
          przycisk.disabled = !w.ok;
          przycisk.textContent = w.ok ? 'Dodaj do koszyka' : 'Chwilowo niedostępny';
        }
        pokazZdjecie(w.o);
      });
    });
  }

  // ---------- Filtry listy ----------
  var form = document.getElementById('filtry-form');
  if (form) {
    var komputer = window.matchMedia('(min-width: 900px)');
    var sortuj = document.getElementById('sortuj');
    var pokaz = document.getElementById('pokaz');
    var cenaOd = document.getElementById('cena-od');
    var cenaDo = document.getElementById('cena-do');
    var daneEl = document.getElementById('filtry-dane');
    var produkty = daneEl ? JSON.parse(daneEl.textContent) : [];

    var zaznaczone = function (nazwa) {
      return Array.prototype.map.call(form.querySelectorAll('input[name="' + nazwa + '[]"]:checked'), function (i) { return i.value; });
    };
    var liczba = function (pole) {
      if (!pole) return null;
      var v = parseFloat(pole.value.replace(',', '.').replace(/[^0-9.]/g, ''));
      return isNaN(v) ? null : v;
    };
    // Adres listy z natywnymi parametrami WooCommerce (wiele wartości po przecinku, "lub" w obrębie cechy).
    var adres = function () {
      var p = [];
      [['filter_wiek', 'wiek'], ['filter_product_brand', ''], ['filter_kolor', 'kolor']].forEach(function (f) {
        var w = zaznaczone(f[0]);
        if (!w.length) return;
        p.push(f[0] + '=' + w.map(encodeURIComponent).join(','));
        if (f[1] && w.length > 1) p.push('query_type_' + f[1] + '=or');
      });
      var od = liczba(cenaOd), do_ = liczba(cenaDo);
      if (od !== null) p.push('min_price=' + od);
      if (do_ !== null) p.push('max_price=' + do_);
      if (sortuj && sortuj.value && sortuj.value !== 'menu_order') p.push('orderby=' + encodeURIComponent(sortuj.value));
      each(form.querySelectorAll('input[type="hidden"]'), function (h) { p.unshift(h.name + '=' + encodeURIComponent(h.value)); });
      var baza = form.getAttribute('action');
      return baza + (p.length ? (baza.indexOf('?') >= 0 ? '&' : '?') + p.join('&') : '');
    };
    var wyslij = function () { window.location.assign(adres()); };
    // Telefon: licznik przed wysłaniem (te same zasady co lista: kolor i cena w obrębie wariantu).
    var policz = function () {
      var wiek = zaznaczone('filter_wiek'), marka = zaznaczone('filter_product_brand'), kolor = zaznaczone('filter_kolor');
      var od = liczba(cenaOd), do_ = liczba(cenaDo);
      var n = 0;
      produkty.forEach(function (p) {
        if (wiek.length && !p.w.some(function (x) { return wiek.indexOf(x) >= 0; })) return;
        if (marka.length && !p.m.some(function (x) { return marka.indexOf(x) >= 0; })) return;
        var ok = p.v.some(function (v) {
          return (!kolor.length || kolor.indexOf(v[0]) >= 0) && (od === null || v[1] >= od) && (do_ === null || v[1] <= do_);
        });
        if (ok) n++;
      });
      if (pokaz) pokaz.textContent = 'Pokaż ' + ileProduktow(n);
      var aktywne = wiek.length + marka.length + kolor.length + (od !== null ? 1 : 0) + (do_ !== null ? 1 : 0);
      var napis = document.getElementById('filtry-napis');
      if (napis) napis.textContent = aktywne ? 'Filtry (' + aktywne + ')' : 'Filtry';
    };

    form.addEventListener('submit', function (e) { e.preventDefault(); wyslij(); });
    form.addEventListener('change', function (e) {
      if (komputer.matches) {
        if (e.target === cenaOd || e.target === cenaDo) return; // cena: po Enter albo wyjściu z pola
        wyslij();
      } else {
        policz();
      }
    });
    [cenaOd, cenaDo].forEach(function (pole) {
      if (!pole) return;
      pole.addEventListener('input', function () { if (!komputer.matches) policz(); });
      pole.addEventListener('change', function () { if (komputer.matches) wyslij(); });
    });
    if (sortuj) sortuj.addEventListener('change', wyslij);

    // Telefon: panel filtrów pod przyciskiem
    var otworz = document.getElementById('otworz-filtry');
    var zamknij = document.getElementById('filtry-zamknij');
    var ustawPanel = function (otwarty) {
      document.body.classList.toggle('filtry-otwarte', otwarty);
      if (otworz) otworz.setAttribute('aria-expanded', otwarty ? 'true' : 'false');
      if (otwarty && zamknij) zamknij.focus(); else if (otworz) otworz.focus();
    };
    if (otworz) otworz.addEventListener('click', function () { ustawPanel(true); });
    if (zamknij) zamknij.addEventListener('click', function () { ustawPanel(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('filtry-otwarte')) ustawPanel(false);
    });
  } else {
    // Lista bez filtrów (np. wyniki wyszukiwania bez produktów): samo sortowanie.
    var s = document.getElementById('sortuj');
    if (s) s.addEventListener('change', function () {
      var u = new URL(window.location.href);
      if (s.value === 'menu_order') u.searchParams.delete('orderby'); else u.searchParams.set('orderby', s.value);
      window.location.assign(u.toString());
    });
  }

  // ---------- Menu kategorii (komputer): dział pod kursorem albo w fokusie pokazuje swój panel ----------
  var mega = document.querySelector('.mega');
  if (mega) {
    var dzialy = mega.querySelectorAll('.mega-dzial[data-panel]');
    var panele = mega.querySelectorAll('.mega-panel');
    var pokazDzial = function (a) {
      each(dzialy, function (d) { d.classList.toggle('aktywny', d === a); });
      each(panele, function (pn) { pn.classList.toggle('widoczny', pn.id === a.getAttribute('data-panel')); });
    };
    each(dzialy, function (a) {
      a.addEventListener('mouseenter', function () { pokazDzial(a); });
      a.addEventListener('focus', function () { pokazDzial(a); });
    });

    // Telefon (jak smyk.com): dotknięcie działu pokazuje jego podkategorie, "wstecz" wraca do listy działów.
    // Linki zostają w HTML (Google i bez JavaScriptu - zwykłe przejście na stronę działu).
    var waski = window.matchMedia('(max-width: 899px)');
    var wstecz = document.getElementById('menu-wstecz');
    var zamknij = document.getElementById('menu-zamknij');
    var tytul = document.getElementById('menu-gora-tytul');
    var ostatniDzial = null;
    var widokListy = function () {
      mega.classList.remove('podmenu');
      if (tytul) tytul.textContent = 'Kategorie';
      if (wstecz) wstecz.hidden = true;
    };
    each(dzialy, function (a) {
      a.addEventListener('click', function (e) {
        if (!waski.matches || !wstecz || !tytul) return;
        e.preventDefault();
        ostatniDzial = a;
        pokazDzial(a);
        mega.classList.add('podmenu');
        tytul.textContent = '';
        var ikona = a.querySelector('.i');
        if (ikona) tytul.appendChild(ikona.cloneNode(true));
        tytul.appendChild(document.createTextNode(a.querySelector('span').textContent));
        wstecz.hidden = false;
        mega.scrollTop = 0;
        wstecz.focus();
      });
    });
    if (wstecz) {
      wstecz.addEventListener('click', function () {
        widokListy();
        if (ostatniDzial) ostatniDzial.focus();
      });
    }
    if (zamknij && menu) {
      zamknij.addEventListener('click', function () { menu.open = false; menu.querySelector('summary').focus(); });
    }
    if (menu) {
      menu.addEventListener('toggle', function () {
        document.body.classList.toggle('menu-otwarte', menu.open && waski.matches);
        if (!menu.open) widokListy();
      });
    }
  }

  // ---------- Wyszukiwarka: "Wszystkie kategorie" nie dokłada pustego parametru do adresu ----------
  var wybor = document.getElementById('szukaj-kategoria');
  if (wybor && wybor.form) {
    wybor.form.addEventListener('submit', function () { if (!wybor.value) wybor.disabled = true; });
    window.addEventListener('pageshow', function () { wybor.disabled = false; });
  }

  // ---------- Schowek (serca): lista w pamięci przeglądarki, bez konta i bez wtyczki ----------
  var KLUCZ = 'imakro_schowek';
  var licznikSchowka = document.getElementById('schowek-licznik');
  var listaSchowka = document.getElementById('schowek-lista');
  var pustySchowek = document.getElementById('schowek-pusty');
  var czytajSchowek = function () {
    try {
      var x = JSON.parse(window.localStorage.getItem(KLUCZ) || '[]');
      return Array.isArray(x) ? x.filter(function (n) { return typeof n === 'number' && n > 0 && n % 1 === 0; }) : [];
    } catch (e) { return []; }
  };
  var odswiezSchowek = function () {
    var ids = czytajSchowek();
    if (licznikSchowka) {
      licznikSchowka.hidden = !ids.length;
      licznikSchowka.textContent = ids.length ? String(ids.length) : '';
    }
    each(document.querySelectorAll('[data-schowek]'), function (b) {
      var w = ids.indexOf(parseInt(b.getAttribute('data-schowek'), 10)) >= 0;
      var n = b.getAttribute('data-nazwa') || '';
      b.setAttribute('aria-pressed', w ? 'true' : 'false');
      b.setAttribute('aria-label', (w ? 'Usuń ze schowka: ' : 'Dodaj do schowka: ') + n);
      var s = b.querySelector('span');
      if (s) s.textContent = w ? 'W schowku' : 'Dodaj do schowka';
    });
  };
  var zapiszSchowek = function (ids) {
    try { window.localStorage.setItem(KLUCZ, JSON.stringify(ids.slice(0, 100))); } catch (e) { /* tryb prywatny albo pełna pamięć */ }
    odswiezSchowek();
  };
  var pokazPustySchowek = function () { if (pustySchowek) pustySchowek.hidden = false; };
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-schowek]') : null;
    if (!b) return;
    e.preventDefault();
    var id = parseInt(b.getAttribute('data-schowek'), 10);
    var ids = czytajSchowek();
    var i = ids.indexOf(id);
    if (i >= 0) ids.splice(i, 1); else ids.unshift(id);
    zapiszSchowek(ids);
    if (i >= 0 && listaSchowka && listaSchowka.contains(b)) {
      var li = b.closest('li');
      if (li) li.parentNode.removeChild(li);
      if (!ids.length) pokazPustySchowek();
    }
  });
  window.addEventListener('storage', function (e) { if (e.key === KLUCZ) odswiezSchowek(); });
  odswiezSchowek();

  // Strona Schowek: karty z publicznego Store API WooCommerce (nazwa, zdjęcie, cena).
  var tekstZHtml = function (h) { var d = document.createElement('textarea'); d.innerHTML = h || ''; return d.value; };
  var cenaTxt = function (kwota, jedn) {
    var v = (parseInt(kwota, 10) / Math.pow(10, jedn)).toFixed(2).split('.');
    return v[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + v[1];
  };
  var kartaSchowka = function (p) {
    var nazwa = tekstZHtml(p.name);
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.className = 'karta';
    a.href = p.permalink;
    var f = document.createElement('div');
    f.className = 'karta-foto';
    var img = document.createElement('img');
    var o = p.images && p.images[0];
    if (o) {
      img.src = o.src;
      if (o.srcset) { img.srcset = o.srcset; img.sizes = '(min-width: 900px) 300px, 47vw'; }
    }
    img.alt = (o && tekstZHtml(o.alt)) || nazwa;
    img.width = 300; img.height = 300; img.loading = 'lazy'; img.decoding = 'async';
    f.appendChild(img);
    a.appendChild(f);
    var n = document.createElement('p');
    n.className = 'karta-nazwa';
    n.textContent = nazwa;
    a.appendChild(n);
    var ceny = p.prices || {};
    var jedn = typeof ceny.currency_minor_unit === 'number' ? ceny.currency_minor_unit : 2;
    var z = ceny.price_range;
    var od = !!(z && z.min_amount && z.max_amount && z.min_amount !== z.max_amount);
    var c = document.createElement('p');
    c.className = 'karta-cena';
    c.textContent = (od ? 'od ' : '') + cenaTxt(od ? z.min_amount : ceny.price, jedn);
    var wal = document.createElement('span');
    wal.className = 'waluta';
    wal.textContent = 'zł';
    c.appendChild(wal);
    a.appendChild(c);
    li.appendChild(a);
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'serce';
    b.setAttribute('data-schowek', String(p.id));
    b.setAttribute('data-nazwa', nazwa);
    b.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-serce"/></svg>';
    li.appendChild(b);
    return li;
  };
  if (listaSchowka) {
    var zapisane = czytajSchowek();
    if (!zapisane.length || !window.fetch) {
      pokazPustySchowek();
    } else {
      window.fetch(listaSchowka.getAttribute('data-api') + '?include=' + zapisane.join(',') + '&per_page=100', { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then(function (produkty) {
          var poId = {};
          produkty.forEach(function (pr) { poId[pr.id] = pr; });
          var sa = zapisane.filter(function (id) { return poId[id]; });
          if (sa.length !== zapisane.length) zapiszSchowek(sa); // produkt zdjęty ze sklepu wypada ze schowka
          if (!sa.length) { pokazPustySchowek(); return; }
          sa.forEach(function (id) { listaSchowka.appendChild(kartaSchowka(poId[id])); });
          odswiezSchowek();
        })
        .catch(function () {
          var bl = document.createElement('p');
          bl.textContent = 'Nie udało się wczytać schowka. Odśwież stronę.';
          listaSchowka.parentNode.insertBefore(bl, listaSchowka);
        });
    }
  }

})();
