// Page d'accueil : marque les séances dont le questionnaire est terminé.
try { document.querySelectorAll('.card[data-sid]').forEach((c) => { if (JSON.parse(localStorage.getItem(`arthur.done.${c.dataset.sid}`) || 'false')) c.classList.add('is-done'); }); } catch (e) { /* stockage indisponible */ }
