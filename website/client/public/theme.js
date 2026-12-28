// Sets light or dark before the first picture, so the page never flashes.
try { document.documentElement.dataset.theme = (JSON.parse(localStorage.getItem('sutradhar') || '{}').ui || {}).theme || 'light'; } catch (e) { document.documentElement.dataset.theme = 'light'; }
