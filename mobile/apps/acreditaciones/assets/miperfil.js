// «Mi perfil» (#miperfil): lo ve el operador externo sobre sí mismo. Mismo formato que el perfil de un usuario: datos y, aparte,
// «Mis documentos», donde carga los archivos que pide su formulario para acreditarse como persona. Guardado en localStorage.
(() => {
  const H = window.ACRED_EU; if (!H) return;
  const { esc } = H;
  const KEY = 'naowee.acreditaciones.miperfil.v1', KU = 'naowee.acreditaciones.usuarios.v4';
  const NOMBRE = 'Isa Pabon';
  const ESTADO = { PENDIENTE: ['Por cargar', 'neutral'], POR_REVISAR: ['Por revisar', 'caution'], APROBADO: ['Aprobado', 'positive'], RECHAZADO: ['Rechazado', 'negative'] };
  const lee = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { docs: {} }; } catch (e) { return { docs: {} }; } };
  const guarda = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const usuario = () => { try { return ((JSON.parse(localStorage.getItem(KU) || 'null') || {}).usuarios || []).find((u) => u.nombre === NOMBRE) || null; } catch (e) { return null; } };
  const est = () => window.__ACRED_ESTADO__ || {};
  const nombreTipo = (c) => { const r = (est().roles || []).find((x) => x.code === c); return r ? String(r.role_name || c).replace(/\s*\([^)]*\)\s*$/, '') : c; };
  const evNombre = () => { try { return (JSON.parse(localStorage.getItem('naowee.acreditaciones.active-event') || 'null') || {}).name || 'Juegos Intercolegiados'; } catch (e) { return 'Juegos Intercolegiados'; } };
  const fmt = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');
  const badge = (t, th2) => `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${th2}" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${esc(t)}</div></div></span>`;
  const SV = (d, w) => `<svg viewBox="0 0 24 24" width="${w || 22}" height="${w || 22}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PERFIL = '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', DOCS = '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h5M9.5 16h5"/>';
  // Los documentos que pide su formulario (preguntas de tipo archivo); si no hay formulario, los dos básicos.
  const requeridos = () => {
    const u = usuario(), l = window.ACRED_FORMS ? window.ACRED_FORMS.lista() : [], f = l.find((x) => x.id === ((u && u.formulario) || 'f1')) || l[0];
    const a = f ? (f.preguntas || []).filter((q) => q.tipo === 'archivo').map((q) => ({ k: 'q' + q.uid, t: q.texto, tipos: q.tipos || ['pdf'], mb: q.mb || 5, ia: !!q.ia })) : [];
    if (!a.some((x) => /foto/i.test(x.t))) a.unshift({ k: 'foto', t: 'Foto tipo documento', tipos: ['jpg', 'png'], mb: 5 });
    if (!a.some((x) => /identidad|c[eé]dula/i.test(x.t))) a.push({ k: 'cedula', t: 'Documento de identidad', tipos: ['pdf', 'jpg', 'png'], mb: 5 });
    return a;
  };
  // Al completar los documentos, la persona entra a «Registros» como un registro propio: ahí los revisa y se manda a acreditar.
  const KE = 'naowee.acreditaciones.externo.v1';
  const leeE = () => { try { return JSON.parse(localStorage.getItem(KE) || 'null') || { seq: 0, enlaces: [], registros: [] }; } catch (e) { return { seq: 0, enlaces: [], registros: [] }; } };
  const guardaE = (d) => { try { localStorage.setItem(KE, JSON.stringify(d)); } catch (e) {} };
  const regPropio = () => leeE().registros.find((r) => r.propio && r.usuario === NOMBRE) || null;
  const ahoraT = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  const sincroniza = (u) => {
    const D = lee().docs, rq = requeridos(); if (!rq.every((r) => D[r.k])) return null;
    const d = leeE(), ex = d.registros.find((r) => r.propio && r.usuario === NOMBRE), docs = rq.map((r) => { const o = ex && ex.docs.find((x) => x.uid === r.k); return o && o.archivo === D[r.k].archivo ? o : { uid: r.k, nombre: r.t, archivo: D[r.k].archivo, estado: 'PENDIENTE', nota: '' }; });
    if (ex) { ex.docs = docs; ex.enviado = false; ex.traza.push({ cuando: ahoraT(), quien: NOMBRE, txt: 'Actualizó sus documentos' }); }
    else { d.seq++; d.registros.unshift({ id: 'r' + d.seq, nombre: u.nombre, doc: u.doc || '1020300002', tipoDoc: u.tipoDoc || 'CC', via: 'Mi perfil', formId: (u.formulario || 'f1'), usuario: NOMBRE, propio: true, creado: ahoraT(), resp: {}, enviado: false, docs, traza: [{ cuando: ahoraT(), quien: NOMBRE, txt: 'Cargó sus documentos desde su perfil' }, { cuando: ahoraT(), quien: 'Sistema', txt: 'Los documentos han sido puestos en revisión.' }] }); }
    guardaE(d); return true;
  };
  const TRASH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
  const S = { sec: 'perfil', aviso: '' };
  let cont = null;
  const dibujar = () => {
    if (!cont) return;
    const u = usuario() || { nombre: NOMBRE, tipoDoc: 'CC', doc: '1020300002', correo: 'isa.pabon@demo.co', desde: '2026-11-01', hasta: '2026-12-31', propios: {}, eventos: {}, cupos: 1 };
    const propio = Object.values(u.propios || {}).map(nombreTipo)[0] || 'Coordinador de acreditaciones', registra = Object.values(u.eventos || {}).flat().map(nombreTipo);
    const D = lee().docs, rq = requeridos(), faltan = rq.filter((r) => !D[r.k]).length, rp = regPropio();
    const c = (t, v) => `<div class="ish-pf-c"><span class="ish-pf-c__t">${esc(t)}</span><span class="ish-pf-c__v">${v}</span></div>`;
    const perfil = `<div class="ish-pf-bloque"><div class="ish-pf-bloque__h"><h3>Mis datos</h3></div><div class="ish-pf-grid">${c('Nombre', esc(u.nombre))}${c('Documento', u.doc ? esc((u.tipoDoc || 'CC') + ' ' + u.doc) : '—')}${c('Correo', esc(u.correo))}${c('Rol', 'Operador externo')}${c('Mi tipo de acreditado', esc(propio))}${c('Inicio del acceso', fmt(u.desde))}${c('Cierre del acceso', u.hasta ? fmt(u.hasta) : 'Sin vencimiento')}${c('Evento', esc(evNombre()))}${c('Puedo registrar', esc(registra.length ? registra.join(', ') : '—'))}${c('Cupos de registro', u.cupos ? esc(String(u.cupos)) : 'Sin límite')}</div></div>`;
    const fila = (r) => { const d = D[r.k], od = rp && rp.docs.find((x) => x.uid === r.k), e = !d ? 'PENDIENTE' : od ? (od.estado === 'PENDIENTE' ? 'POR_REVISAR' : od.estado) : d.estado;
      return `<div class="ish-ext-arch ish-mp-doc"><div><span class="nwt-text-font-medium">${esc(r.t)}</span><small class="nwt-smalltext-font-regular ish-cert-sub">${esc(r.tipos.map((t) => t.toUpperCase()).join(', '))} · máx. ${r.mb} MB${r.ia ? ' · se valida con IA' : ''}${od && od.nota ? ' · ' + esc(od.nota) : ''}</small></div>${badge(ESTADO[e][0], ESTADO[e][1])}` +
        `<label class="nwt-button ish-ext-subir" nwt-variant="mute" nwt-size="small"><span class="nwt-button__content">${d ? esc(d.archivo) : 'Subir archivo'}</span><input type="file" hidden data-mp-file="${esc(r.k)}" data-key="mp-${esc(r.k)}"></label>${d && e !== 'APROBADO' ? `<span class="nwt-icon-button" nwt-variant="mute" nwt-size="medium"><button type="button" class="nwt-icon-button__content" data-mp-borrar="${esc(r.k)}" data-key="mpb-${esc(r.k)}" aria-label="Eliminar ${esc(r.t)}" title="Eliminar documento"><div class="nwt-icon">${TRASH}</div></button></span>` : ''}</div>`; };
    const docs = `<div class="ish-pf-bloque"><div class="ish-pf-bloque__h"><h3>Mis documentos</h3></div><p class="nwt-smalltext-font-regular ish-cert-sub ish-mp-sub">Sube los documentos que pide tu formulario para acreditarte. Cuando estén todos, tu usuario pasa a «Registros» para que los revises y te mandes a acreditar.</p>${rp ? `<div class="ish-mp-est"><span class="nwt-smalltext-font-regular">Tu registro</span>${badge(rp.enviado || rp.docs.every((x) => x.estado === 'APROBADO') ? 'Enviado a acreditar' : rp.docs.some((x) => x.estado === 'RECHAZADO') ? 'Rechazado' : 'Por revisar', rp.enviado || rp.docs.every((x) => x.estado === 'APROBADO') ? 'informative' : rp.docs.some((x) => x.estado === 'RECHAZADO') ? 'negative' : 'caution')}<a class="nwt-button" nwt-variant="quiet" nwt-size="small" href="#/registros" data-mp-ir><span class="nwt-button__content">Ir a Registros</span></a></div>` : ''}${rq.map(fila).join('')}</div>`;
    cont.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega ish-pf ish-mp">` +
      `<div class="ish-pf-top"><div class="ish-pf-head"><span class="ish-pf-av" style="background:#bfdbfe;color:#1e3a8a" aria-hidden="true">${esc(u.nombre.split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase())}</span><div class="ish-pf-id"><h1>${esc(u.nombre)}</h1><div class="ish-pf-roles"><span class="ish-pf-rol">Operador externo</span><span class="ish-pf-rol ish-pf-rol--t">${esc(propio)}</span>${badge('Activo', 'positive')}</div></div></div>` +
      `<div class="ish-pf-strip"><div><span>Evento</span><b>${esc(evNombre())}</b></div><div><span>Vigencia</span><b>${fmt(u.desde)} – ${fmt(u.hasta)}</b></div><div><span>Correo</span><b>${esc(u.correo)}</b></div></div></div>` +
      `<div class="ish-pf-body"><aside class="ish-pf-nav" aria-label="Secciones de mi perfil"><button type="button" class="${S.sec === 'perfil' ? 'on' : ''}" data-mp-sec="perfil" data-key="mp-perfil">${SV(PERFIL)}<span>Perfil</span></button>` +
      `<div class="ish-pf-gr">Para acreditarme</div><button type="button" class="${S.sec === 'docs' ? 'on' : ''}" data-mp-sec="docs" data-key="mp-docs">${SV(DOCS)}<span>Mis documentos</span>${faltan ? `<em title="${faltan} por cargar" aria-label="${faltan} por cargar">${faltan}</em>` : ''}</button></aside>` +
      `<div class="ish-pf-main nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="ish-pf-pan">${S.sec === 'docs' ? docs : perfil}</div></div></div></section>`;
  };
  const onClick = (e) => {
    const bo = e.target.closest('[data-mp-borrar]');
    if (bo) { // Eliminar un documento: si ya había pasado a «Registros», ese registro propio se retira hasta volver a completarlos.
      const d = lee(); delete d.docs[bo.dataset.mpBorrar]; guarda(d);
      const x = leeE(); x.registros = x.registros.filter((r) => !(r.propio && r.usuario === NOMBRE)); guardaE(x);
      if (window.ACRED_AVISOS) window.ACRED_AVISOS.agrega('Eliminaste un documento', 'Sube el archivo de nuevo para que tu registro pase a revisión.');
      return dibujar();
    }
    if (e.target.closest('[data-mp-ir]')) { e.preventDefault(); history.pushState(null, '', location.pathname + location.search + '#/registros'); window.dispatchEvent(new PopStateEvent('popstate')); return; } const b = e.target.closest('[data-mp-sec]'); if (!b) return; S.sec = b.dataset.mpSec; dibujar(); };
  const onChange = (e) => {
    const t = e.target; if (!t.matches || !t.matches('[data-mp-file]') || !t.files || !t.files[0]) return;
    const rq = requeridos().find((r) => r.k === t.dataset.mpFile), d = lee(), ahora = new Date().toISOString();
    d.docs[t.dataset.mpFile] = { archivo: t.files[0].name, estado: 'POR_REVISAR', cuando: ahora, nota: '' }; guarda(d);
    const todos = requeridos().every((r) => d.docs[r.k]), u = usuario() || { nombre: NOMBRE, tipoDoc: 'CC', doc: '1020300002' };
    if (todos) sincroniza(u);
    if (window.ACRED_AVISOS) window.ACRED_AVISOS.agrega(todos ? 'Tus documentos están en revisión' : 'Cargaste ' + ((rq && rq.t) || 'un documento'), todos ? 'Tu usuario pasó a «Registros»: revisa tus documentos y mándate a acreditar.' : 'Quedó por revisar. Sigue con los demás documentos de tu perfil.');
    dibujar();
  };
  window.ACRED_PANTALLAS.miperfil = { render(el) { cont = el; if (!el.dataset.mpOk) { el.dataset.mpOk = '1'; el.addEventListener('click', onClick); el.addEventListener('change', onChange); } dibujar(); } };
})();
