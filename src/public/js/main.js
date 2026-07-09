/**
 * Cẩm Nang VNU — Main JS
 */
document.addEventListener('DOMContentLoaded', function () {

  // Init Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js')
      .then(function (reg) { console.log('SW registered:', reg.scope); })
      .catch(function (err) { console.log('SW failed:', err); });
  }

  // Bottom nav touch feedback
  document.querySelectorAll('.bottom-nav-item').forEach(function (item) {
    item.addEventListener('touchstart', function () { this.style.opacity = '0.7'; }, { passive: true });
    item.addEventListener('touchend', function () { this.style.opacity = '1'; }, { passive: true });
  });

  // Report form — chip selection
  var reportChips = document.querySelectorAll('.report-chip');
  reportChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      reportChips.forEach(function (c) { c.classList.remove('selected'); });
      this.classList.add('selected');
      var radio = this.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });

  // Challenge check toggle
  document.querySelectorAll('.challenge-check').forEach(function (el) {
    el.addEventListener('click', function () {
      this.classList.toggle('checked');
      var icon = this.querySelector('svg, [data-lucide]');
      if (icon) icon.style.display = this.classList.contains('checked') ? 'block' : 'none';
    });
  });

  // Password visibility toggle (if implemented later)
  document.querySelectorAll('.password-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = this.parentElement.querySelector('input');
      if (input) {
        input.type = input.type === 'password' ? 'text' : 'password';
      }
    });
  });

  console.log('📗 Cẩm Nang VNU loaded');
});

// Guide accordion toggle
function toggleGuide(header) {
  var card = header.closest('.guide-card');
  var wasOpen = card.classList.contains('open');

  // Close all
  document.querySelectorAll('.guide-card.open').forEach(function (c) {
    c.classList.remove('open');
  });

  // Toggle clicked
  if (!wasOpen) {
    card.classList.add('open');
  }
}
