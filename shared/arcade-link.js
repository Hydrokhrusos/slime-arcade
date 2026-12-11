'use strict';
/* Opened from the arcade (index.html?arcade): add a link back to it on the title screen. Load after the #title element. */
if (/[?&]arcade\b/.test(location.search)) { const a = document.createElement('a'); a.id = 'arcadeLink'; a.href = '../index.html'; a.textContent = '← All games'; document.getElementById('title').append(a); }
