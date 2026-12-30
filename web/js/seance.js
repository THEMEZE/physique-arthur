// Comportement des pages de séance : niveau mathématique, QCM (3 niveaux), progression locale, formules.
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* mode privé */ } } };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// ---- niveau mathématique ----
let lvl = store.get('arthur.math', 2);
function applyLevel() { $$('#mathseg button').forEach((b) => b.classList.toggle('on', +b.dataset.n === lvl)); $$('.math').forEach((m) => { m.hidden = +m.dataset.niveau > lvl; }); store.set('arthur.math', lvl); }
$$('#mathseg button').forEach((b) => b.addEventListener('click', () => { lvl = +b.dataset.n; applyLevel(); }));
applyLevel();
// ---- formules (KaTeX local) ----
function renderMath() { if (window.renderMathInElement) window.renderMathInElement(document.body, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); else setTimeout(renderMath, 80); }
window.addEventListener('load', renderMath);
// ---- QCM ----
const data = JSON.parse($('#qcm-data')?.textContent || '[]'), root = $('#qcm-root'), sid = $('.qcm-sec')?.dataset.seance;
if (root && data.length) {
  const key = `arthur.qcm.${sid}`; let prog = store.get(key, {}), filt = '';
  const LET = 'ABCDEF', NIV = { decouverte: 'Découverte', comprehension: 'Compréhension', approfondissement: 'Approfondissement' }, TYP = { qcm: 'QCM', prediction: 'Prédiction', ouverte: 'Question ouverte', piege: 'Question piège' };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  function score() { const n = Object.keys(prog).length, ok = Object.values(prog).filter((p) => p.ok).length; $('#qcm-score').textContent = `${n} question(s) traitée(s) sur ${data.length} — ${ok} bonne(s) réponse(s) du premier coup ou réussie(s)`; if (n >= data.length) store.set(`arthur.done.${sid}`, true); }
  function build() {
    root.innerHTML = '';
    data.forEach((q, i) => {
      if (filt && q.niveau !== filt) return;
      const box = document.createElement('div'); box.className = 'qcm'; const st = prog[i];
      box.innerHTML = `<div class="qh"><span class="pill">${NIV[q.niveau]}</span><span>${i + 1}</span><span class="type">${TYP[q.type || 'qcm']}</span></div><div class="enonce">${fmt(q.enonce)}</div>`;
      const fb = document.createElement('div'); fb.className = 'fb'; let chosen = st?.choice ?? null, just;
      if (q.choix) {
        const cw = document.createElement('div'); cw.className = 'choix';
        q.choix.forEach((c, k) => { const b = document.createElement('button'); b.innerHTML = `<b>${LET[k]}.</b> ${fmt(c)}`; b.addEventListener('click', () => { if (prog[i]?.done) return; chosen = k; $$('button', cw).forEach((x, j) => x.classList.toggle('sel', j === k)); val.disabled = false; }); cw.append(b); });
        box.append(cw);
      }
      if (q.justification || q.type === 'ouverte' || q.type === 'prediction') { just = document.createElement('textarea'); just.placeholder = q.type === 'ouverte' ? 'Ta réponse…' : 'Avant de valider : pourquoi ce choix ? (justifie en une ou deux phrases)'; just.value = st?.text || ''; box.append(just); }
      const act = document.createElement('div'); act.className = 'actions'; const val = document.createElement('button'); val.className = 'btn primary'; val.textContent = q.choix ? 'Valider' : 'Voir une réponse attendue'; val.disabled = !!q.choix && chosen === null; act.append(val); box.append(act, fb);
      function reveal() {
        if (q.choix) {
          const cw = $('.choix', box); $$('button', cw).forEach((b, k) => { b.disabled = true; b.classList.toggle('good', k === q.bonne); b.classList.toggle('wrong', k === chosen && k !== q.bonne); b.classList.toggle('sel', false); });
          const ok = chosen === q.bonne; let h = `<strong>${ok ? 'Bien vu.' : 'Pas tout à fait.'}</strong> ${fmt(q.explications[q.bonne])}`;
          q.choix.forEach((c, k) => { if (k !== q.bonne && (k === chosen || !ok)) h += `<div class="why"><b class="no">${LET[k]}</b> ${fmt(q.explications[k] || '')}</div>`; });
          fb.innerHTML = h; prog[i] = { done: true, ok, choice: chosen, text: just?.value || '' };
        } else { fb.innerHTML = `<strong>Réponse attendue (à comparer avec la tienne) :</strong> ${fmt(q.corrige || '')}`; prog[i] = { done: true, ok: true, text: just?.value || '' }; }
        val.disabled = true; store.set(key, prog); score(); renderMath();
      }
      val.addEventListener('click', reveal); if (st?.done) reveal(); root.append(box);
    });
    score(); renderMath();
  }
  $$('#lvlseg button').forEach((b) => b.addEventListener('click', () => { filt = b.dataset.l; $$('#lvlseg button').forEach((x) => x.classList.toggle('on', x === b)); build(); }));
  $('#lvlseg button').classList.add('on'); build();
}
