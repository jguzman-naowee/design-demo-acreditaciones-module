// Notificaciones de la campana (hoy, para el operador externo): lista guardada en localStorage con leídas / sin leer.
// Otras pantallas agregan avisos con ACRED_AVISOS.agrega(titulo, texto); la campana muestra el conteo y «Marcar como leídas».
(() => {
  const KEY = 'naowee.acreditaciones.avisos.v1';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lee = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { items: [] }; } catch (e) { return { items: [] }; } };
  const guarda = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const cuando = (iso) => { const d = new Date(iso), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())} ${MES[d.getMonth()]} ${d.getFullYear()} · ${p(d.getHours())}:${p(d.getMinutes())}`; };
  const sembrar = () => {
    const d = lee(); if (d.sembrado) return d; d.sembrado = 1; const t = Date.now();
    d.items = [
      { id: 2, t: 'Sube tus documentos para acreditarte', x: 'En «Mi perfil» carga tu foto tipo documento y tu documento de identidad.', c: new Date(t - 3600000).toISOString(), l: 0 },
      { id: 1, t: 'Ya puedes registrar a tu gente', x: 'El gestor te asignó un formulario de registro y un cupo de personas para registrar.', c: new Date(t - 7200000).toISOString(), l: 0 }
    ]; guarda(d); return d;
  };
  const lista = () => sembrar().items.slice().sort((a, b) => (a.c < b.c ? 1 : -1));
  const n = () => lista().filter((i) => !i.l).length;
  const html = () => { const l = lista();
    return `<div class="ish-av__h"><h2>Notificaciones</h2>${n() ? '<button type="button" class="ish-av__leer" data-av-leidas>Marcar como leídas</button>' : ''}</div>` +
      (l.length ? `<ul class="ish-av__l">${l.map((i) => `<li class="ish-av__i${i.l ? '' : ' nueva'}"><span class="ish-av__p" aria-hidden="true"></span><div><b>${esc(i.t)}</b><span>${esc(i.x)}</span><small>${cuando(i.c)}</small></div></li>`).join('')}</ul>` : '<p>No tienes notificaciones.</p>'); };
  // Repinta la campana y su lista sin cerrar el menú.
  const refrescar = () => {
    const dd = document.querySelector('.ish-avisos'), b = document.querySelector('.ish-bell'); if (!dd || !b) return;
    dd.innerHTML = html(); const c = b.querySelector('.ish-bell__n'); if (c) c.remove();
    if (n()) b.insertAdjacentHTML('beforeend', `<span class="ish-bell__n">${n()}</span>`);
  };
  const agrega = (t, x) => { const d = sembrar(); d.items.push({ id: Date.now(), t, x, c: new Date().toISOString(), l: 0 }); guarda(d); refrescar(); };
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-av-leidas]')) return; const d = sembrar(); d.items.forEach((i) => { i.l = 1; }); guarda(d); refrescar(); });
  window.ACRED_AVISOS = { lista, n, html, agrega, refrescar };
  window.dispatchEvent(new Event('acred-avisos'));
})();
