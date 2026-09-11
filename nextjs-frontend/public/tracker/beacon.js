(function () {
  window.addEventListener('load', function () {
    try {
      var payload = JSON.stringify({
        referrer: document.referrer || '',
        page: window.location.pathname + window.location.search,
        screen: window.screen.width + 'x' + window.screen.height,
        tz: (Intl.DateTimeFormat().resolvedOptions().timeZone) || ''
      });

      var blob = new Blob([payload], { type: 'application/json' });

      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/track', blob);
      } else {
        fetch('/api/track', {
          method: 'POST',
          body: payload,
          headers: { 'Content-Type': 'application/json' },
          keepalive: true
        }).catch(function () {});
      }
    } catch (e) {}
  });
})();
