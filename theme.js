// Runs before anything is drawn, so a page never flashes the wrong colour.
// The colours themselves are at the top of style.css.
(function () {
  var root = document.documentElement, saved = {}, hour = new Date().getHours();
  try { saved = JSON.parse(localStorage.getItem('sentence')) || {}; } catch (e) { /* private window */ }
  var name = saved.theme || (saved.dark ? 'dark' : 'light');
  root.dataset.theme = ['light', 'dark', 'blue', 'red'].indexOf(name) < 0 ? 'light' : name;
  // By day the light paper is cool. In the evening it's a little warmer, wherever you are.
  root.style.setProperty('--day', hour >= 7 && hour < 17 ? '#FBFCFD' : hour >= 17 && hour < 22 ? '#FDFBF9' : '#F9FAFD');
})();
