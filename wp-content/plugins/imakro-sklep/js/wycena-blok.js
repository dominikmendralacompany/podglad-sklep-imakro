/* IMAKRO - płatność "czekam na wycenę dostawy" w kasie blokowej (pokazuje się tylko przy dostawie "Wycena"). */
(function () {
  var wc = window.wc || {};
  if (!wc.wcBlocksRegistry || !wc.wcSettings || !window.wp || !window.wp.element) return;
  var dane = wc.wcSettings.getSetting('imakro_wycena_data', {});
  var el = window.wp.element.createElement;
  var tytul = dane.title || 'Bez płatności teraz - czekam na wycenę dostawy';
  function Opis() { return el('p', null, dane.description || ''); }
  wc.wcBlocksRegistry.registerPaymentMethod({
    name: 'imakro_wycena',
    label: el('span', null, tytul),
    ariaLabel: tytul,
    content: el(Opis),
    edit: el(Opis),
    canMakePayment: function (a) {
      var m = (a && a.selectedShippingMethods) || [];
      if (!Array.isArray(m)) m = Object.values(m);
      for (var i = 0; i < m.length; i++) { if (String(m[i]).indexOf('imakro_wycena') === 0) return true; }
      return false;
    },
    supports: { features: dane.supports || ['products'] }
  });
})();
