// Belegungsplan: heutigen Wochentag hervorheben (eigene Datei wegen Content-Security-Policy).
(function () {
  var d = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][new Date().getDay()];
  document.querySelectorAll('.day[data-day="' + d + '"]').forEach(function (el) { el.classList.add('today'); });
})();
