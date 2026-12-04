// Perfil «Operador externo» (tipo de acreditado: Coordinador de acreditaciones): pantalla «Registros» (#registros).
// Registra a su gente con el formulario que el gestor le asignó (a mano o por un enlace público sin login), revisa la documentación
// (aprueba o rechaza con motivo, como en la revisión documental de Incentivos) y manda a acreditar: la persona pasa a «Gestión de
// acreditables». Datos en localStorage `naowee.acreditaciones.externo.v1`; el enlace público es registro.html.
(() => {
  const H = window.ACRED_EU; if (!H) return;
  const { esc, sinTildes, ico, btn, th, td, tabla, buscador, alerta, modalBase, CHK, ahora, quien } = H;
  const KEY = 'naowee.acreditaciones.externo.v1';
  const HORAS = 72;
  const ESTADOS = { POR_REVISAR: ['Por revisar', 'caution'], LISTO: ['Listo para acreditar', 'positive'], RECHAZADO: ['Rechazado', 'negative'], ENVIADO: ['Enviado a acreditar', 'informative'] };
  const DOCS = { PENDIENTE: ['En revisión', 'informative'], APROBADO: ['Aprobado', 'positive'], RECHAZADO: ['Rechazado', 'negative'] };
  const KPIS = [['POR_REVISAR', 'Por revisar'], ['RECHAZADO', 'Rechazados'], ['ENVIADO', 'Enviados a acreditar']];
  const TABS = [['POR_REVISAR', 'Por revisar'], ['APROBADOS', 'Aprobados'], ['RECHAZADO', 'Rechazados']];
  const tabDe = (e) => (e === 'LISTO' || e === 'ENVIADO' ? 'APROBADOS' : e);

  // ── Datos ──────────────────────────────────────────────────────────────────
  const lee = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) return d; } catch (x) {} return { seq: 0, enlaces: [], registros: [] }; };
  const guarda = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} };
  // De quién son los registros: el operador externo ve los suyos; el gestor y el operador de acreditaciones pueden abrir los de otra persona.
  const dueno = () => ((window.__ACRED_ROL__ && window.__ACRED_ROL__()) !== 'externo' && window.__EXT_OWNER__) || quien();
  const usuario = () => { try { const d = JSON.parse(localStorage.getItem('naowee.acreditaciones.usuarios.v4') || 'null'); return d && (d.usuarios || []).find((x) => x.nombre === dueno()); } catch (x) { return null; } };
  const formulario = () => { const u = usuario(), id = (u && u.formulario) || 'f1', l = window.ACRED_FORMS ? window.ACRED_FORMS.lista() : []; return l.find((f) => f.id === id) || l[0] || null; };
  // Al aprobar todos los documentos el registro pasa de una vez a «Enviado a acreditar».
  const estadoDe = (r) => (r.enviado || !r.docs.length || r.docs.every((d) => d.estado === 'APROBADO') ? 'ENVIADO' : r.docs.some((d) => d.estado === 'RECHAZADO') ? 'RECHAZADO' : 'POR_REVISAR');
  const preguntasDe = (f) => (f ? f.preguntas : []);
  // Nombre = primer y segundo nombre + apellidos (en el orden del formulario); si el formulario trae «Nombre completo», ese.
  const nombresQ = (ps) => { const n = ps.filter((q) => q.tipo === 'abierta' && /(nombre|apellido)/i.test(q.texto) && !/documento/i.test(q.texto)); return n.length ? n : ps.filter((q) => q.tipo === 'abierta').slice(0, 1); };
  const docQ = (ps) => ps.find((q) => q.tipo === 'abierta' && /n[uú]mero de documento|documento|c[eé]dula|identi/i.test(q.texto));
  const tipoDocQ = (ps) => ps.find((q) => q.tipo === 'selector' && /tipo de documento/i.test(q.texto));
  const archivos = (ps) => ps.filter((q) => q.tipo === 'archivo');
  const fechaCorta = (t) => { const d = new Date(t), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`; };
  const base = () => window.__BASE__ || '';
  const urlEnlace = (e) => `${location.origin}${base()}/registro.html?t=${e.token}`;
  const enlaceVigente = () => { const d = lee(); return (d.enlaces || []).slice().reverse().find((e) => e.expira > Date.now()) || null; };
  const crearRegistro = (d, f, via, resp, archivosSub) => {
    const ps = preguntasDe(f), dq = docQ(ps), tq = tipoDocQ(ps);
    d.seq++; const r = { id: 'r' + d.seq, nombre: nombresQ(ps).map((q) => String(resp[q.uid] || '').trim()).filter(Boolean).join(' ') || 'Sin nombre', doc: String((dq && resp[dq.uid]) || '').trim(), tipoDoc: (tq && resp[tq.uid]) || 'CC', via, formId: f.id, creado: ahora(), resp, enviado: false,
      docs: archivos(ps).filter((q) => archivosSub[q.uid]).map((q) => ({ uid: q.uid, nombre: q.texto, archivo: archivosSub[q.uid], estado: 'PENDIENTE', nota: '' })), traza: [] };
    r.traza.push({ cuando: ahora(), quien: via === 'Enlace' ? r.nombre : quien(), txt: via === 'Enlace' ? 'Se registró desde el enlace' : 'Registró a la persona' });
    if (r.docs.length) { r.traza.push({ cuando: ahora(), quien: via === 'Enlace' ? r.nombre : quien(), txt: `Cargó ${r.docs.length} ${r.docs.length === 1 ? 'documento' : 'documentos'}` }); r.traza.push({ cuando: ahora(), quien: 'Sistema', txt: 'Los documentos han sido puestos en revisión.' }); }
    d.registros.unshift(r); return r;
  };
  // Datos de ejemplo: registros de un operador externo con SU formulario. `estados[i]`: P por revisar, L listo, R rechazado, E enviado.
  const sembrarPara = (usuario, f, gente, estados, doc0) => {
    if (!f) return; const d = lee();
    const ps = preguntasDe(f), nms = nombresQ(ps), dq = docQ(ps), ar = archivos(ps), ext = (q) => ((q.tipos || [])[0] || 'pdf');
    gente.forEach(([n, a, doc, via], i) => {
      const resp = {}, pn = n.split(' '), pa = a.split(' ');
      nms.forEach((q) => { const t = q.texto.toLowerCase(); resp[q.uid] = /segundo nombre/.test(t) ? pn[1] || '' : /segundo apellido/.test(t) ? pa[1] || '' : /apellido/.test(t) ? pa[0] : /nombre/.test(t) ? pn[0] : n + ' ' + a; });
      if (dq) resp[dq.uid] = doc;
      ps.forEach((q) => { if (q.tipo === 'selector' && q.opciones[0]) resp[q.uid] = /tipo de documento/i.test(q.texto) ? 'CC' : q.geo ? (q.geo === 'pais' ? 'Colombia' : q.opciones[0]) : q.opciones[i % q.opciones.length]; else if (q.tipo === 'abierta' && q.req && !resp[q.uid]) resp[q.uid] = q.geo === 'ciudad' ? 'Medellín' : q.formato === 'fecha' ? '2001-0' + (i + 1) + '-15' : q.formato === 'numero' ? String(300 + i) : q.texto; });
      const sub = {}; ar.forEach((q) => { sub[q.uid] = `${sinTildes(q.texto).replace(/\W+/g, '-')}-${i + 1}.${ext(q)}`; });
      const r = crearRegistro(d, f, via, resp, sub); r.usuario = usuario;
      r.traza.forEach((t) => { if (t.quien === quien()) t.quien = via === 'Enlace' ? r.nombre : usuario; });
      const e = estados[i] || 'P';
      if (e === 'L' || e === 'E') { r.docs.forEach((x) => { x.estado = 'APROBADO'; }); r.traza.push({ cuando: ahora(), quien: usuario, txt: 'Aprobó todos los documentos' }); }
      if (e === 'R' && r.docs.length) { r.docs[r.docs.length - 1].estado = 'RECHAZADO'; r.docs[r.docs.length - 1].nota = 'El archivo no se lee completo. Súbelo de nuevo.'; r.traza.push({ cuando: ahora(), quien: usuario, txt: `Rechazó «${r.docs[r.docs.length - 1].nombre}»: ${r.docs[r.docs.length - 1].nota}` }); if (r.docs.length > 1) { r.docs[0].estado = 'APROBADO'; } }
      if (e === 'E') { r.enviado = true; r.traza.push({ cuando: ahora(), quien: usuario, txt: 'Mandó a acreditar' }); }
    });
    guarda(d);
  };
  const GENTE = [['Camila Andrea', 'Torres Mejía', '1040556601', 'Enlace'], ['Julián David', 'Castaño Ríos', '1040556602', 'Enlace'], ['Paula Andrea', 'Quintero Gil', '1040556603', 'Manual'], ['Sergio Nicolás', 'Bernal Peña', '1040556604', 'Enlace'], ['Daniela', 'Rojas Pardo', '1040556605', 'Manual']];
  const sembrar = () => { const f = formulario(); if (!f || lee().registros.some((r) => (r.usuario || 'Isa Pabon') === dueno())) return; sembrarPara(dueno(), f, GENTE, ['P', 'P', 'P', 'E', 'R']); };
  // Ejemplos de OTROS operadores externos (cada uno con su formulario) para el perfil y la gestión que ven el gestor y el operador de acreditaciones.
  const sembrarOtros = () => {
    const d = lee(); if (d.otros) return; d.otros = true; guarda(d);
    const fs = window.ACRED_FORMS ? window.ACRED_FORMS.lista() : [], f2 = fs.find((x) => x.id === 'f2'), f3 = fs.find((x) => x.id === 'f3');
    sembrarPara('Marcela Ríos Salazar', f2, [['Andrea Carolina', 'Pineda Ruiz', '1020301101', 'Enlace'], ['Mauricio', 'Cárdenas Vega', '1020301102', 'Manual'], ['Luz Dary', 'Mejía Orozco', '1020301103', 'Enlace'], ['Felipe', 'Arango Sierra', '1020301104', 'Enlace'], ['Natalia', 'Posada Gil', '1020301105', 'Manual']], ['P', 'P', 'E', 'R', 'E']);
    sembrarPara('Camilo Duarte Ibáñez', f3, [['Wilson', 'Barrera Núñez', '1030402201', 'Manual'], ['Yeimy Paola', 'Cortés León', '1030402202', 'Enlace'], ['Edwin', 'Montoya Parra', '1030402203', 'Manual'], ['Karen Julieth', 'Sosa Rey', '1030402204', 'Enlace']], ['E', 'P', 'E', 'R']);
  };
  window.ACRED_EXTERNO = { sembrar, sembrarOtros, abrirDe: (nombre, id) => { window.__EXT_OWNER__ = nombre; window.__EXT_OPEN__ = id || null; history.pushState(null, '', location.pathname + location.search + '#/registros'); window.dispatchEvent(new PopStateEvent('popstate')); } };

  // ── Estado de la vista ─────────────────────────────────────────────────────
  const S = { tab: 'POR_REVISAR', fe: '', pv: true, nt: {}, q: '', pag: 1, sel: {}, det: '', dsel: '', dtab: 'doc', dr: {}, dsl: {}, zoom: 100, aviso: '' };
  let cont = null, modalEl = null, M = null, opener = null, tAv = null;
  const lista = () => lee().registros.filter((r) => (r.usuario || 'Isa Pabon') === dueno());
  // Cupos: tope opcional de personas que el operador puede registrar (a mano o por enlace); al llenarlos se bloquea el registro.
  // Isa Pabon (la persona de ejemplo) trae 1 cupo aunque «Usuarios» no se haya abierto aún y su registro no exista.
  const cupos = () => { const u = usuario(), max = u ? (u.cupos ? +u.cupos : 0) : (dueno() === 'Isa Pabon' ? 1 : 0), n = lista().filter((r) => !r.propio).length; return { max, n, lleno: max > 0 && n >= max }; };
  const por = (id) => lista().find((r) => r.id === id);
  const aviso = (t) => { S.aviso = t; clearTimeout(tAv); tAv = setTimeout(() => { S.aviso = ''; document.querySelectorAll('.ish-ext .ish-guardado').forEach((e) => { e.textContent = ''; }); }, 3500); document.querySelectorAll('.ish-ext .ish-guardado').forEach((e) => { e.textContent = t; }); };
  const SVG_LINK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>';
  const SVG_FL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  const SVG_ATRAS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';
  const SVG_COPY = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  const badge = (m, k) => { const [t, th2] = m[k] || [k, 'neutral']; return `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${th2}" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${esc(t)}</div></div></span>`; };
  const cuenta = (k) => lista().filter((r) => tabDe(estadoDe(r)) === k || estadoDe(r) === k).length;
  const encaja = (r) => { const q = sinTildes(S.q.trim()); return !q || sinTildes(r.nombre + ' ' + r.doc).includes(q); };

  // ── Lista ──────────────────────────────────────────────────────────────────
  const ajeno = () => dueno() !== quien(), usuarioId = () => { try { return ((JSON.parse(localStorage.getItem('naowee.acreditaciones.usuarios.v4') || 'null') || {}).usuarios || []).find((x) => x.nombre === dueno()).id; } catch (x) { return 0; } };
  const cabecera = (f) => `<div class="nws-access-permissions__header"><div class="nws-access-permissions__description">${ajeno() ? `<nav class="ish-crumb" aria-label="Ruta"><a href="#" data-al-perfil data-key="alperfil">${esc(dueno())}</a>${SVG_FL}<b aria-current="page">Registros</b></nav>` : ''}<span class="nwt-h5-font-bold">${ajeno() ? 'Registros de ' + esc(dueno()) : 'Registros'}</span><small class="nwt-smalltext-font-regular">${ajeno() ? 'Personas que registró' : 'Personas que registras'} para el evento${f ? ` con el formulario «${esc(f.nombre)}»` : ''}. Revisa su documentación${ajeno() ? '' : ' y mándalas a acreditar'}.</small>${cupos().max ? `<small class="nwt-smalltext-font-regular ish-ext-cupos${cupos().lleno ? ' lleno' : ''}" role="status">Cupos: ${cupos().n} de ${cupos().max}${cupos().lleno ? ' · completos' : ''}</small>` : ''}</div>` +
    `<div class="nws-access-permissions__actions"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span>${btn('mute', 'data-enlace data-key="enlace"', 'Enlace de registro')}${btn('loud', `data-nuevo data-key="nuevo"${cupos().lleno ? ' disabled' : ''}`, '+ Registrar acreditado')}${ajeno() ? `<a href="#" class="ish-atras" data-al-perfil data-key="alperfil2">${SVG_ATRAS}Volver al perfil</a>` : ''}</div></div>`;
  const vacio = (f) => `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><div class="ish-ext-vacio"><span class="ish-ext-vacio__i">${SVG_LINK.replace('width="18" height="18"', 'width="32" height="32"')}</span><h3>Aún no has registrado a nadie</h3><p>Registra a tus voluntarios a mano con el formulario que te asignó el gestor, o comparte un enlace para que se registren ellos mismos, sin iniciar sesión.</p></div></div></div></div>`;
  const kpis = () => `<div class="ish-ext-kpis">${KPIS.map(([k, t]) => `<div class="ish-ext-kpi"><span class="ish-ext-kpi__v">${cuenta(k)}</span><span class="ish-ext-kpi__t">${t}</span></div>`).join('')}</div>`;
  const dibujarL = () => {
    const f = formulario(), todos = lista();
    if (!todos.length) { cont.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega ish-ext">${cabecera(f)}${f ? vacio(f) : alerta('caution', 'El gestor aún no te asignó un formulario de registro.')}</section>`; return; }
    const aprob = S.tab === 'APROBADOS', fl = todos.filter((r) => tabDe(estadoDe(r)) === S.tab && (!aprob || !S.fe || estadoDe(r) === S.fe) && encaja(r)), TAM = H.UI().TAM, pags = Math.max(1, Math.ceil(fl.length / TAM)); if (S.pag > pags) S.pag = pags;
    const pg = fl.slice((S.pag - 1) * TAM, S.pag * TAM), listosFl = fl.filter((r) => estadoDe(r) === 'LISTO'), marcados = listosFl.filter((r) => S.sel[r.id]).map((r) => r.id);
    const fila = (r) => { const ap = r.docs.filter((x) => x.estado === 'APROBADO').length, lis = estadoDe(r) === 'LISTO';
      return `<tr class="nwt-datatable__record">` +
        td('nwt-width-xs-22-5', `<div class="ish-lote-c"><span class="nwt-text-font-medium">${esc(r.nombre)}</span><small class="nwt-smalltext-font-regular ish-cert-sub">${esc(r.tipoDoc + ' ' + r.doc)}</small></div>`) +
        td('nwt-width-xs-10', esc(r.via)) + td('nwt-width-xs-17-5', r.docs.length ? `${ap} de ${r.docs.length} aprobados` : 'Sin documentos') + td('nwt-width-xs-17-5', `<div class="ish-cert-est">${badge(ESTADOS, estadoDe(r))}</div>`) + td('nwt-width-xs-12-5', esc(r.creado.slice(0, 10))) +
        td('nwt-width-xs-20', `<button type="button" class="ish-ext-rev" data-abrir="${r.id}" data-key="ab-${r.id}" aria-label="Revisar a ${esc(r.nombre)}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg><span>Revisar</span></button>`) + `</tr>`; };
    const cuerpo = pg.length ? tabla(th('nwt-width-xs-22-5', 'Persona') + th('nwt-width-xs-10', 'Vía') + th('nwt-width-xs-17-5', 'Documentos') + th('nwt-width-xs-17-5', 'Estado') + th('nwt-width-xs-12-5', 'Registrado') + th('nwt-width-xs-20', ''), pg.map(fila).join('')) + H.UI().paginador(S.pag, pags)
      : H.UI().vacioHTML(!!(S.q || S.fe), 'No hay registros en esta pestaña.', 'Nadie coincide con la búsqueda.');
    cont.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega ish-ext">${cabecera(f)}${kpis()}<div class="ish-tabs"><div class="nwt-tabs"><div class="nwt-tabs__list" role="tablist" aria-label="Estado de los registros"><div class="nwt-tabs__divider"></div>` +
      TABS.map(([k, t]) => `<button type="button" role="tab" class="nwt-tabs__tab nwt-tabs__tab--auto${S.tab === k ? ' nwt-tabs__tab--active' : ''}" aria-selected="${S.tab === k}" data-tab="${k}" data-key="tab-${k}"><span class="nwt-tabs__label"><span class="nwt-tabs__label-text">${t} (${cuenta(k)})</span></span></button>`).join('') + `<span class="nwt-tabs__indicator" aria-hidden="true"></span></div></div></div>` +
      `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><div class="ish-filtros">${buscador('Buscar por nombre o documento', 'data-bq', S.q, 'Buscar registros')}</div>${cuerpo}</div></div></div></section>`;
    const x = cont.querySelector('[data-marca-todos]'); if (x && marcados.length && marcados.length < listosFl.length) x.indeterminate = true;
  };

  // ── Detalle (revisión documental) ──────────────────────────────────────────
  const docEst = (r, d) => (S.dr[d.uid] ? S.dr[d.uid].e : d.estado);
  const editable = (r) => !r.enviado && r.docs.some((d) => d.estado === 'PENDIENTE');
  const ICO_DOC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#a0a3bd" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/></svg>';
  const ICO_BAN = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg>';
  const visor = (r, d) => `<div class="ish-ext-vw"><div class="ish-ext-vw__bar"><span class="nwt-smalltext-font-regular ish-cert-sub">${esc(d.archivo)}</span><span class="ish-ext-vw__a">${ico('zoom-in', 'Acercar', 'data-zoom="1" data-key="z-in"')}${ico('zoom-out', 'Alejar', 'data-zoom="-1" data-key="z-out"')}${ico('download', 'Descargar documento', `data-bajar="${d.uid}" data-key="z-dl"`)}</span></div>` +
    `<div class="ish-ext-vw__st"><div class="ish-ext-doc" style="transform:scale(${S.zoom / 100})"><b>${esc(d.nombre.toUpperCase())}</b><span>${esc(d.archivo)}</span><span>${esc(r.nombre)} · ${esc(r.tipoDoc + ' ' + r.doc)}</span><i class="ph"></i><i class="ln" style="top:76px;width:120px"></i><i class="ln" style="top:90px;width:90px"></i><i class="ln" style="top:104px;width:110px"></i></div></div></div>`;
  // Historial del registro (como en Incentivos): riel con ícono, título, descripción, fecha y quién lo hizo.
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaH = (c) => { const m = /^(\d+)\/(\d+)\/(\d+)\s+(\d+:\d+)/.exec(c || ''); return m ? `${+m[1]} ${MES[+m[2] - 1]} ${m[3]} ${m[4]}` : c; };
  const iniciales = (n) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const ICO_H = (k) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/>${k === 'ok' ? '<path d="m9 14.5 2 2 4-4"/>' : k === 'no' ? '<path d="m9.5 12.5 5 5M14.5 12.5l-5 5"/>' : '<circle cx="12" cy="15" r="1.6"/>'}</svg>`;
  const evento = (t, r) => {
    let m;
    if (/^Se registró|^Registró a/.test(t.txt)) return ['Registro creado', `Se registró a <b>${esc(r.nombre)}</b> con el formulario.`, 'pend'];
    if ((m = /^Cargó (\d+)/.exec(t.txt))) return ['Enviado', `El formulario con documentos ${r.docs.map((d) => `<b>${esc(d.archivo)}</b>`).join(', ')} ha sido enviado exitosamente.`, 'ok'];
    if (/^Los documentos han sido/.test(t.txt)) return ['Pendiente en revisión', 'Los documentos han sido puestos en revisión.', 'pend'];
    if ((m = /^Aprobó «(.+)»/.exec(t.txt))) return ['Aprobado', `El documento <b>${esc(m[1])}</b> fue aprobado.`, 'ok'];
    if ((m = /^Rechazó «(.+?)»: (.*)$/.exec(t.txt))) return ['Rechazado', `El documento <b>${esc(m[1])}</b> fue rechazado: ${esc(m[2])}`, 'no'];
    if (/^Mandó a acreditar/.test(t.txt)) return ['Enviado a acreditar', 'El registro pasó a «Gestión de acreditables».', 'ok'];
    if (/^Volvió a cargar/.test(t.txt)) return ['Nueva carga', 'La persona volvió a cargar los documentos rechazados.', 'pend'];
    return [t.txt, '', 'pend'];
  };
  const historial = (r) => { const l = r.traza.slice().reverse(); return `<div class="ish-tl">${l.map((t, i) => { const [ti, de, k] = evento(t, r), sis = t.quien === 'Sistema' || t.quien !== r.nombre;
    return `<div class="ish-tl__r"><div class="ish-tl__rail"><span class="ish-tl__ico ish-tl__ico--${k}">${ICO_H(k)}</span>${i < l.length - 1 ? '<span class="ish-tl__line"></span>' : ''}</div><div class="ish-tl__m"><div class="ish-tl__t">${esc(ti)}</div><div class="ish-tl__d">${de}</div></div><div class="ish-tl__w"><div class="ish-tl__when">${esc(fechaH(t.cuando))}</div><div class="ish-tl__who">${esc(t.quien)}</div></div><span class="ish-tl__av ish-tl__av--${sis ? 'rev' : 'ben'}" aria-hidden="true">${esc(t.quien === 'Sistema' ? 'S' : iniciales(t.quien))}</span></div>`; }).join('')}</div>`; };
  const dibujarD = (foco) => {
    const r = por(S.det); if (!r) { S.det = ''; return dibujarL(); }
    if (!S.dsel || !r.docs.some((d) => String(d.uid) === String(S.dsel))) S.dsel = r.docs[0] ? String(r.docs[0].uid) : '';
    const ed = editable(r), sel = r.docs.find((d) => String(d.uid) === String(S.dsel)), est = estadoDe(r), sinDecidir = r.docs.filter((d) => d.estado === 'PENDIENTE' && !S.dr[d.uid]).length;
    const todoOk = ed && sinDecidir === 0 && r.docs.every((d) => docEst(r, d) === 'APROBADO'), marcados = r.docs.filter((d) => S.dsl[d.uid]), decidibles = r.docs.filter((d) => d.estado === 'PENDIENTE'), fecha = r.creado.slice(0, 10);
    // Con más de un documento por decidir aparece la casilla para elegir varios (aprobarlos de una vez).
    const multi = ed && r.docs.filter((d) => d.estado === 'PENDIENTE').length > 1, nDec = r.docs.filter((d) => d.estado === 'PENDIENTE');
    const fila = (d) => { const e = docEst(r, d), dec = d.estado === 'PENDIENTE' && ed;
      return `<tr class="nwt-datatable__record ish-fila-ext${String(d.uid) === String(S.dsel) ? ' on' : ''}${S.dsl[d.uid] ? ' marcada' : ''}" data-doc="${d.uid}" tabindex="0">` + (multi ? td('nwt-width-xs-7-5', dec ? `<label class="ish-chk"><input type="checkbox" data-dmarca="${d.uid}" data-key="dm-${d.uid}"${S.dsl[d.uid] ? ' checked' : ''} aria-label="Marcar ${esc(d.nombre)}"></label>` : '') : '') +
        td(multi ? 'nwt-width-xs-37-5' : 'nwt-width-xs-45', `<div class="ish-ext-fd"><svg class="ish-ext-fi" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/></svg><span class="nwt-text-font-medium">${esc(d.nombre)}</span></div>`) + td('nwt-width-xs-27-5', badge(DOCS, e)) + td('nwt-width-xs-27-5', esc(fecha)) + `</tr>`; };
    const marcados2 = nDec.filter((d) => S.dsl[d.uid]);
    const chkTodos = `<label class="ish-chk"><input type="checkbox" data-dmarca-todos data-key="dmt" aria-label="Marcar todos"${marcados2.length && marcados2.length === nDec.length ? ' checked' : ''}></label>`;
    const dr = sel && S.dr[sel.uid], dec = sel && sel.estado === 'PENDIENTE' && ed, nota = sel ? (dr ? dr.nota : (S.nt[sel.uid] || '')) : '';
    const req = sel ? `<div class="ish-ext-rq"><span>Documento</span><span>Estado</span><span>Acciones</span></div><div class="ish-ext-rqr"><span>${esc(sel.nombre)}</span>${badge(DOCS, docEst(r, sel))}<span class="ish-ext-dec">${dec ? `<span class="ish-ext-no${dr && dr.e === 'RECHAZADO' ? ' on' : ''}"><span class="nwt-icon-button" nwt-variant="mute" nwt-size="medium"><button type="button" class="nwt-icon-button__content" aria-label="Rechazar ${esc(sel.nombre)}" title="Rechazar" data-rechazar="${sel.uid}" data-key="re-${sel.uid}"><div class="nwt-icon">${ICO_BAN}</div></button></span></span><span class="ish-ext-ok${dr && dr.e === 'APROBADO' ? ' on' : ''}">${ico('check', 'Aprobar ' + sel.nombre, `data-aprobar="${sel.uid}" data-key="ap-${sel.uid}"`)}</span>` : ''}</span></div>` +
      `<div class="ish-ext-nota${dr && dr.err ? ' bad' : ''}"><label for="ish-nota">Nota</label><textarea id="ish-nota" data-nota="${sel.uid}" data-key="nota" placeholder="Motivo del rechazo: explica qué debe corregir la persona."${dec ? '' : ' disabled'}>${esc(sel.estado === 'RECHAZADO' ? sel.nota : nota)}</textarea><span class="ish-ext-err">Escribe el motivo del rechazo.</span></div>` +
      `<div class="ish-ext-pv"><button type="button" class="ish-ext-pv__h" data-pv aria-expanded="${S.pv}" data-key="pv"><span>Previsualización del documento</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(${S.pv ? 0 : 180}deg)"><path d="m6 15 6-6 6 6"/></svg></button>${S.pv ? `<div class="ish-ext-pv__b">${visor(r, sel)}</div>` : ''}</div>` : '<p class="nwt-smalltext-font-regular ish-cert-sub">Esta persona no cargó documentos.</p>';
    const traza = historial(r);
    cont.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega ish-ext"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><nav class="ish-crumb" aria-label="Ruta"><a href="#" data-volver data-key="volver">${ajeno() ? esc(dueno()) : 'Registros'}</a><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><b aria-current="page">Revisión</b></nav><div class="ish-ext-nom"><span class="nwt-h5-font-bold">${esc(r.nombre)}</span>${badge(ESTADOS, est)}</div><small class="nwt-smalltext-font-regular">${esc((r.tipoDoc + ' ' + r.doc).trim())} · Registrado ${esc(r.via === 'Enlace' ? 'desde el enlace' : r.via === 'Mi perfil' ? 'desde su perfil' : 'a mano')} el ${esc(r.creado)}</small></div>` +
      `<div class="nws-access-permissions__actions"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span>${est === 'LISTO' ? btn('loud', `data-mandar="${r.id}" data-key="mandar"`, 'Mandar a acreditar') : ''}${est === 'RECHAZADO' ? btn('mute', `data-recarga="${r.id}" data-key="recarga"`, 'Simular nueva carga') : ''}<a href="#" class="ish-atras" data-volver data-key="volver2"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>${ajeno() ? 'Volver al perfil' : 'Volver a la lista'}</a></div></div>` +
      `<div class="ish-ext-split"><div class="ish-ext-split__l">` +
      (multi ? `<div class="ish-ext-bulk${marcados2.length && marcados2.length === nDec.length ? '' : ' oculto'}">${btn('mute', `data-rechazar-sel data-key="rcs"${marcados2.length ? '' : ' disabled'}`, marcados2.length && marcados2.length === nDec.length ? 'Rechazar todos' : marcados2.length ? `Rechazar (${marcados2.length})` : 'Rechazar todos', 'small').replace('nwt-button"', 'nwt-button ish-bulk-no"')}${btn('mute', `data-aprobar-sel data-key="aps"${marcados2.length ? '' : ' disabled'}`, marcados2.length && marcados2.length === nDec.length ? 'Aprobar todos' : marcados2.length ? `Aprobar (${marcados2.length})` : 'Aprobar todos', 'small').replace('nwt-button"', 'nwt-button ish-bulk-ok"')}</div>` : '') +
      (r.docs.length ? tabla((multi ? th('nwt-width-xs-7-5', chkTodos) : '') + th(multi ? 'nwt-width-xs-37-5' : 'nwt-width-xs-45', 'Documento') + th('nwt-width-xs-27-5', 'Estado') + th('nwt-width-xs-27-5', 'Fecha de cargue'), r.docs.map(fila).join('')) : H.UI().vacioHTML(false, 'Sin documentos para revisar.', '')) + `</div>` +
      `<div class="ish-ext-split__r"><div class="ish-ext-split__t">Detalle del documento</div><div class="ish-tabs ish-tabs--par"><div class="nwt-tabs"><div class="nwt-tabs__list" role="tablist" aria-label="Detalle"><div class="nwt-tabs__divider"></div>${[['doc', 'Requerimientos'], ['traza', 'Historial']].map(([k, t]) => `<button type="button" role="tab" class="nwt-tabs__tab nwt-tabs__tab--auto${S.dtab === k ? ' nwt-tabs__tab--active' : ''}" aria-selected="${S.dtab === k}" data-dtab="${k}" data-key="dt-${k}"><span class="nwt-tabs__label"><span class="nwt-tabs__label-text">${t}</span></span></button>`).join('')}<span class="nwt-tabs__indicator" aria-hidden="true"></span></div></div></div>` +
      `<div class="ish-ext-split__c">${S.dtab === 'traza' ? traza : req}</div>` +
      (ed ? `<div class="ish-ext-split__f"><span class="nwt-smalltext-font-regular ish-cert-sub">Documentos sin decidir: ${sinDecidir}</span>${btn('loud', `data-enviar-rev data-key="enviar"${sinDecidir ? ' disabled' : ''}`, todoOk ? 'Enviar a acreditar' : 'Enviar')}</div>` : '') + `</div></div></section>`;
    const e = foco && cont.querySelector(`[data-key="${foco}"]`); if (e) e.focus();
  };
  // Marcar documentos actualiza la tabla en el lugar (sin redibujar): filas, casilla general y barra de acciones con transición suave.
  const pintaSel = () => {
    const r = por(S.det); if (!r || !cont) return;
    const nDec = r.docs.filter((d) => d.estado === 'PENDIENTE'), n = nDec.filter((d) => S.dsl[d.uid]).length;
    cont.querySelectorAll('tr[data-doc]').forEach((tr) => { const on = !!S.dsl[tr.dataset.doc], c = tr.querySelector('[data-dmarca]'); tr.classList.toggle('marcada', on); if (c) c.checked = on; });
    const t = cont.querySelector('[data-dmarca-todos]'); if (t) t.checked = n > 0 && n === nDec.length;
    const barra = cont.querySelector('.ish-ext-bulk'); if (!barra) return;
    const todos = n > 0 && n === nDec.length; barra.classList.toggle('oculto', !todos);
    const txt = (sel, base) => { const b = barra.querySelector(sel); if (!b) return; b.disabled = !todos; const c = b.querySelector('.nwt-button__content'); if (c) c.textContent = base + ' todos'; };
    txt('[data-rechazar-sel]', 'Rechazar'); txt('[data-aprobar-sel]', 'Aprobar');
  };
  const dibuja = (foco) => (S.det ? dibujarD(foco) : dibujarL());

  // ── Modales ────────────────────────────────────────────────────────────────
  const montar = (html, foco) => { const rep = !!modalEl, bd = rep && modalEl.querySelector('.nws-access-permission-modal__body'), sc = bd ? bd.scrollTop : 0; if (modalEl) modalEl.remove(); modalEl = document.createElement('div'); modalEl.id = 'ish-modal-externo'; if (rep) modalEl.className = 'ish-sin-anim'; modalEl.innerHTML = html; document.body.append(modalEl); if (rep) { const b2 = modalEl.querySelector('.nws-access-permission-modal__body'); if (b2) b2.scrollTop = sc; } const e = foco && modalEl.querySelector(`[data-key="${foco}"]`); (e || modalEl.querySelector('input,select,textarea,button')).focus(); };
  const cerrar = () => { if (modalEl) { modalEl.remove(); modalEl = null; } M = null; if (opener && document.contains(opener)) opener.focus(); };
  const exito = (titulo, texto, pie) => montar(modalBase(`<div class="ish-exito"><span class="ish-exito__i">${CHK}</span><h3>${esc(titulo)}</h3><p>${texto}</p></div>`, pie || btn('loud', 'data-cerrar', 'Cerrar', 'large'), ''));
  const campoQ = (q) => `<div class="ish-ext-c">${campoQ0(q)}</div>`;
  const campoQ0 = (q) => {
    const COL = window.ACRED_COL || {};
    if (q.geo === 'pais') M.resp[q.uid] = 'Colombia';
    const v = M.resp[q.uid] || '', er = M.ver && M.err[q.uid] ? `<p class="ish-err" data-err>${esc(M.err[q.uid])}</p>` : '', req = q.req ? '<span class="nwt-input-box__required">*</span>' : '', sub = q.sub ? `<small class="nwt-smalltext-font-regular ish-cert-sub">${esc(q.sub)}</small>` : '';
    if (q.geo === 'pais') return `<div class="nwt-text-field"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label">${esc(q.texto)}${req}</label><div class="nwt-input-box__control"><input class="nwt-text-field__input" type="text" value="Colombia" disabled aria-disabled="true" data-key="q-${q.uid}"></div></div></div></div>`;
    if (q.geo === 'ciudad') { const dq = preguntasDe(M.f).find((x) => x.geo === 'depto'), dep = dq && M.resp[dq.uid], ops = (dep && COL[dep]) || []; return `<div class="nwt-dropdown ish-sel ish-sel--full"><div class="nwt-input-box${dep ? '' : ' nwt-input-box--disabled'}"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="q-${q.uid}">${esc(q.texto)}${req}</label><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select id="q-${q.uid}" class="ish-sel__in" data-q="${q.uid}" data-key="q-${q.uid}"${dep ? '' : ' disabled'}><option value=""${v ? '' : ' selected'} disabled>${dep ? 'Seleccionar' : 'Primero elige el departamento'}</option>${ops.map((c) => `<option${v === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div>${er}`; }
    if (q.tipo === 'selector') return `<div class="nwt-dropdown ish-sel ish-sel--full"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="q-${q.uid}">${esc(q.texto)}${req}</label><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select id="q-${q.uid}" class="ish-sel__in" data-q="${q.uid}" data-key="q-${q.uid}"><option value=""${v ? '' : ' selected'} disabled>Seleccionar</option>${q.opciones.map((o) => `<option${v === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div>${er}`;
    if (q.tipo === 'archivo') { const a = M.arch[q.uid]; return `<div class="ish-ext-arch"><div><span class="nwt-text-font-medium">${esc(q.texto)}${req}</span><small class="nwt-smalltext-font-regular ish-cert-sub">${esc((q.tipos || []).map((t) => t.toUpperCase()).join(', '))} · máx. ${q.mb || 5} MB</small></div>${a ? badge({ ok: ['Cargado', 'positive'] }, 'ok') : badge({ x: ['Por cargar', 'neutral'] }, 'x')}<label class="nwt-button ish-ext-subir" nwt-variant="mute" nwt-size="small"><span class="nwt-button__content">${a ? esc(a) : 'Subir archivo'}</span><input type="file" hidden data-file="${q.uid}" data-key="f-${q.uid}"></label></div>${er}`; }
    const tipo = q.formato === 'numero' ? 'number' : q.formato === 'fecha' ? 'date' : 'text';
    return `<div class="nwt-text-field"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label">${esc(q.texto)}${req}</label><div class="nwt-input-box__control"><input class="nwt-text-field__input" type="${tipo}" value="${esc(v)}" data-q="${q.uid}" data-key="q-${q.uid}" autocomplete="off"></div></div></div></div>${sub}${er}`;
  };
  const errores = (f, resp, arch) => { const e = {}; preguntasDe(f).forEach((q) => { if (!q.req) return; if (q.tipo === 'archivo' ? !arch[q.uid] : !String(resp[q.uid] || '').trim()) e[q.uid] = q.tipo === 'archivo' ? 'Sube el documento.' : 'Este campo es obligatorio.'; }); return e; };
  const modalNuevo = () => { const f = M.f; return modalBase(`<div class="ish-ext-form"><p class="nwt-smalltext-font-regular ish-cert-sub">Formulario: ${esc(f.nombre)}</p><div class="ish-ext-campos">${preguntasDe(f).filter((q) => q.tipo !== 'archivo').map(campoQ).join('')}</div>${archivos(preguntasDe(f)).length ? '<h4 class="ish-ext-sec">Documentos</h4>' + archivos(preguntasDe(f)).map(campoQ).join('') : ''}</div>`, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-crear data-key="crear"' + (Object.keys(errores(f, M.resp, M.arch)).length ? ' disabled' : ''), 'Registrar', 'large'), 'Registrar acreditado', true); };
  const abrirNuevo = (btnEl) => { if (cupos().lleno) return aviso('Ya llenaste tus cupos de registro.'); const f = formulario(); if (!f) return aviso('El gestor aún no te asignó un formulario.'); opener = btnEl; M = { modo: 'nuevo', f, resp: {}, arch: {}, ver: false, err: {} }; montar(modalNuevo()); };
  const crear = () => {
    const m = M; if (Object.keys(errores(m.f, m.resp, m.arch)).length) return; m.err = errores(m.f, m.resp, m.arch); if (Object.keys(m.err).length) { m.ver = true; montar(modalNuevo()); const p = modalEl.querySelector('[data-err]'); const c = p && p.previousElementSibling && p.previousElementSibling.querySelector('input,select'); if (c) c.focus(); return; }
    const d = lee(), r = crearRegistro(d, m.f, 'Manual', m.resp, m.arch); r.usuario = dueno(); guarda(d); if (window.ACRED_AVISOS) { window.ACRED_AVISOS.agrega('Registraste a ' + r.nombre, 'Quedó «Por revisar»: revisa sus documentos y mándalo a acreditar.'); if (cupos().lleno) window.ACRED_AVISOS.agrega('Completaste tus cupos', 'Ya no puedes registrar a más personas ni recibir registros por enlace.'); } cerrar(); S.tab = tabDe(estadoDe(r)); S.fe = ''; S.sel = {}; dibuja();
    exito('Registro creado', `${esc(r.nombre)} quedó registrada${r.docs.length ? ' y sus documentos están <b>por revisar</b>' : ''}.`);
  };
  const abrirEnlace = (btnEl, nuevo) => {
    opener = btnEl; let e = enlaceVigente();
    if (!e || nuevo) { const f = formulario(); if (!f) return aviso('El gestor aún no te asignó un formulario.'); const d = lee(); e = { token: Math.random().toString(36).slice(2, 10), creado: Date.now(), expira: Date.now() + HORAS * 3600000, formId: f.id, form: { nombre: f.nombre, descripcion: f.descripcion || '', preguntas: f.preguntas }, por: dueno() }; d.enlaces.push(e); guarda(d); }
    const hrs = Math.max(1, Math.round((e.expira - Date.now()) / 3600000));
    montar(modalBase(`<div class="ish-ext-enlace"><p class="ish-conf">Comparte este enlace con quien quieras registrar. Abre el formulario <b>${esc(e.form.nombre)}</b> sin iniciar sesión.</p>${cupos().lleno ? '<div class="nwt-alert nwt-alert--visible ish-alerta" nwt-theme="negative" nwt-variant="quiet" role="alert"><div class="nwt-alert__content"><div class="nwt-alert__icon"><div class="nwt-icon"><i class="naotech-icon-info"></i></div></div><span class="nwt-alert__label">Tus cupos están completos: el enlace ya no recibe registros.</span></div></div>' : ''}<div class="ish-ext-url"><input type="text" readonly value="${esc(urlEnlace(e))}" data-url data-key="url" aria-label="Enlace de registro"><span class="nwt-icon-button" nwt-variant="mute" nwt-size="large"><button type="button" class="nwt-icon-button__content" aria-label="Copiar enlace" title="Copiar enlace" data-copiar data-key="copiar"><div class="nwt-icon">${SVG_COPY}</div></button></span></div><p class="nwt-smalltext-font-regular ish-cert-sub">Válido hasta ${fechaCorta(e.expira)} (expira en ${hrs} horas) Cada persona que lo use queda en "Por revisar".</p><p class="nwt-smalltext-font-regular ish-ext-copiado" role="status" aria-live="polite"></p></div>`,
      btn('quiet', 'data-nuevo-enlace data-key="nuevoenl"', 'Generar uno nuevo') + `<a class="nwt-button" nwt-variant="loud" nwt-size="large" href="${esc(urlEnlace(e))}" target="_blank" rel="noopener" data-key="abrirenl"><span class="nwt-button__content">Abrir enlace</span></a>`, 'Enlace de registro', true), 'copiar');
  };
  const mandar = (ids) => {
    const f = ids.map(por).filter(Boolean); if (!f.length) return;
    opener = document.activeElement; M = { modo: 'mandar', ids };
    montar(modalBase(`<div class="ish-conf-w"><p class="ish-conf">Vas a mandar a acreditar ${f.length === 1 ? `a <b>${esc(f[0].nombre)}</b>` : `a <b>${f.length} personas</b>`}.</p><p class="ish-conf ish-conf--sub">El equipo ya podrá generar su lote e imprimir su acreditación.</p></div>`, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-confirma-mandar', 'Sí, mandar', 'large'), 'Mandar a acreditar'));
  };
  // Al mandar a acreditar, la persona entra a «Gestión de acreditables» con el tipo que registra su operador (y la categoría de ese tipo);
  // si venía del enlace, su vía es «Formulario»; si la registró el operador, «Operador externo».
  const tipoDe = (nombreOp) => {
    try {
      const us = (JSON.parse(localStorage.getItem('naowee.acreditaciones.usuarios.v4') || 'null') || {}).usuarios || [], u = us.find((x) => x.nombre === nombreOp), codes = u && u.eventos ? Object.values(u.eventos).flat() : [];
      if (!u || u.formulario === 'f1' || !u.formulario) return ['Voluntario', 'MINDEP']; // el formulario de voluntarios registra voluntarios
      const roles = (window.__ACRED_ESTADO__ && window.__ACRED_ESTADO__.roles) || [], rol = roles.find((x) => x.code === codes[0]);
      if (rol) { const nom = String(rol.role_name || '').replace(/\s*\([^)]*\)\s*$/, '') || 'Voluntario'; return [nom, rol.acred_categoria || (/prensa/i.test(nom) ? 'COJNJ' : 'MINDEP')]; }
    } catch (e) {}
    return ['Voluntario', 'MINDEP'];
  };
  const aEntrega = (d, r) => { r.enviado = true; r.traza.push({ cuando: ahora(), quien: quien(), txt: 'Mandó a acreditar' }); const [tipo, cat] = tipoDe(r.usuario || 'Isa Pabon'); return { id: 'px' + r.id + Date.now(), nombre: r.nombre, doc: r.doc, tipoDoc: r.tipoDoc, tipo, catAcred: cat, via: r.via === 'Enlace' ? 'Formulario' : 'Operador externo', registro: { por: quien(), cuando: ahora() } }; };
  const confirmaMandar = (b) => {
    if (b.disabled) return; b.disabled = true; b.innerHTML = '<span class="ish-spin" aria-hidden="true"></span>Enviando…';
    setTimeout(() => { const ids = M.ids, d = lee(), lis = []; ids.forEach((id) => { const r = d.registros.find((x) => x.id === id); if (!r) return; lis.push(aEntrega(d, r)); });
      guarda(d); if (window.ACRED_ENTREGA) window.ACRED_ENTREGA.agregar(lis); cerrar(); S.sel = {}; S.det = ''; S.tab = 'APROBADOS'; S.fe = 'ENVIADO'; dibuja(); exito('Enviado a acreditar', `${lis.length === 1 ? 'La persona pasó' : `${lis.length} personas pasaron`} a «Gestión de acreditables». El equipo de acreditaciones generará su carnet.`); }, 1000);
  };
  const enviarRev = () => {
    const r = por(S.det); if (!r) return; const rech = r.docs.filter((d) => S.dr[d.uid] && S.dr[d.uid].e === 'RECHAZADO'), mal = rech.filter((d) => !String(S.dr[d.uid].nota || '').trim());
    if (mal.length) { mal.forEach((d) => { S.dr[d.uid].err = true; }); S.dsel = String(mal[0].uid); S.dtab = 'doc'; dibujarD(); return; }
    const apr = r.docs.filter((d) => S.dr[d.uid] && S.dr[d.uid].e === 'APROBADO'), todo = !rech.length && r.docs.every((d) => docEst(r, d) === 'APROBADO');
    opener = document.activeElement; M = { modo: 'rev', acreditar: todo };
    if (todo) return montar(modalBase(`<div class="ish-conf-w"><p class="ish-conf">Todos los documentos de <b>${esc(r.nombre)}</b> están aprobados.</p><p class="ish-conf ish-conf--sub">El equipo ya podrá generar su lote e imprimir su acreditación.</p></div>`, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-confirma-rev', 'Sí, enviar a acreditar', 'large'), 'Enviar a acreditar'));
    montar(modalBase(`<div class="ish-conf-w"><p class="ish-conf">Vas a enviar la revisión de <b>${esc(r.nombre)}</b>.</p><ul class="ish-resumen"><li><b>Aprobados:</b> ${apr.length}</li><li><b>Rechazados:</b> ${rech.length}</li></ul>${rech.length ? alerta('caution', 'A quien se rechaza se le avisa el motivo y debe volver a cargar el documento.') : ''}</div>`, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-confirma-rev', 'Enviar revisión', 'large'), 'Enviar revisión'));
  };
  const confirmaRev = (b) => {
    if (b.disabled) return; b.disabled = true; b.innerHTML = '<span class="ish-spin" aria-hidden="true"></span>Enviando…';
    setTimeout(() => { const d = lee(), r = d.registros.find((x) => x.id === S.det); if (r) { r.docs.forEach((x) => { const dr = S.dr[x.uid]; if (!dr) return; x.estado = dr.e; x.nota = dr.e === 'RECHAZADO' ? dr.nota.trim() : ''; r.traza.push({ cuando: ahora(), quien: quien(), txt: dr.e === 'APROBADO' ? `Aprobó «${x.nombre}»` : `Rechazó «${x.nombre}»: ${x.nota}` }); }); guarda(d); }
      const ac = M && M.acreditar, lis = [];
      if (ac && r) { const d2 = lee(), r2 = d2.registros.find((x) => x.id === r.id); if (r2 && !r2.enviado && r2.docs.every((x) => x.estado === 'APROBADO')) { lis.push(aEntrega(d2, r2)); guarda(d2); if (window.ACRED_ENTREGA) window.ACRED_ENTREGA.agregar(lis); } }
      S.dr = {}; S.dsl = {}; S.nt = {}; cerrar(); S.det = ''; S.sel = {}; S.q = '';
      if (lis.length) { S.tab = 'APROBADOS'; S.fe = 'ENVIADO'; dibuja(); exito('Enviado a acreditar', 'La persona pasó a «Gestión de acreditables». El equipo de acreditaciones generará su carnet.'); }
      else { S.tab = 'RECHAZADO'; S.fe = ''; dibuja(); exito('Revisión enviada', 'El registro pasó a «Rechazados». Se le avisó el motivo para que vuelva a cargar el documento.'); }
      }, 900);
  };

  // ── Eventos ────────────────────────────────────────────────────────────────
  const activo = () => cont && cont.dataset.id === 'registros';
  const clic = (e) => {
    const q = (s) => e.target.closest(s); let b;
    if (modalEl && modalEl.contains(e.target)) {
      if (q('[data-cerrar]')) return cerrar();
      if (q('[data-crear]')) return crear();
      if ((b = q('[data-confirma-mandar]'))) return confirmaMandar(b);
      if ((b = q('[data-confirma-rev]'))) return confirmaRev(b);
      if ((b = q('[data-copiar]'))) { const u = modalEl.querySelector('[data-url]'); u.select(); try { navigator.clipboard.writeText(u.value); } catch (x) {} b.querySelector('.nwt-icon').innerHTML = CHK; b.title = '¡Enlace copiado!'; const nt = modalEl.querySelector('.ish-ext-copiado'); if (nt) nt.textContent = '¡Enlace copiado!'; return; }
      if (q('[data-nuevo-enlace]')) { cerrar(); return abrirEnlace(document.activeElement, true); }
      return;
    }
    if (!activo() || !cont.contains(e.target)) return;
    if (q('[data-al-perfil]')) { e.preventDefault(); if (window.ACRED_PERFIL) window.ACRED_PERFIL.abrir(usuarioId(), 'gestion'); return; }
    if (q('[data-limpiar]')) { S.q = ''; S.fe = ''; S.pag = 1; return dibujarL(); }
    if ((b = q('[data-nuevo]'))) return abrirNuevo(b);
    if ((b = q('[data-enlace]'))) return abrirEnlace(b);
    if ((b = q('[data-tab]'))) { S.tab = b.dataset.tab; S.fe = ''; S.pag = 1; S.sel = {}; return dibujarL(); }
    if ((b = q('[data-abrir]'))) { S.det = b.dataset.abrir; S.dsel = ''; S.dtab = 'doc'; S.dr = {}; S.dsl = {}; S.nt = {}; S.pv = true; S.zoom = 100; return dibujarD(); }
    if (q('[data-volver]')) { e.preventDefault(); if (ajeno() && window.ACRED_PERFIL) { S.det = ''; S.dr = {}; return window.ACRED_PERFIL.abrir(usuarioId(), 'gestion'); } S.det = ''; S.dr = {}; return dibujarL(); }
    if ((b = q('[data-marca-todos]'))) { const fl = lista().filter((r) => estadoDe(r) === 'LISTO' && (!S.fe || S.fe === 'LISTO') && encaja(r)); fl.forEach((r) => { S.sel[r.id] = b.checked; }); return dibujarL(); }
    if ((b = q('[data-marca]'))) { S.sel[b.dataset.marca] = b.checked; return dibujarL(); }
    if (q('[data-mandar-sel]')) return mandar(Object.keys(S.sel).filter((id) => S.sel[id]));
    if ((b = q('[data-mandar]'))) return mandar([b.dataset.mandar]);
    if ((b = q('[data-recarga]'))) { const d = lee(), r = d.registros.find((x) => x.id === b.dataset.recarga); if (r) { r.docs.forEach((x) => { if (x.estado === 'RECHAZADO') { x.estado = 'PENDIENTE'; x.nota = ''; } }); r.traza.push({ cuando: ahora(), quien: r.nombre, txt: 'Volvió a cargar los documentos rechazados' }); guarda(d); } aviso('La persona volvió a cargar; queda por revisar.'); return dibujarD(); }
    if ((b = q('[data-dtab]'))) { S.dtab = b.dataset.dtab; return dibujarD(); }
    if ((b = q('[data-zoom]'))) { S.zoom = Math.max(50, Math.min(200, S.zoom + 25 * Number(b.dataset.zoom))); return dibujarD(); }
    if ((b = q('[data-bajar]'))) { aviso('Descarga de ejemplo: en la versión real baja el archivo cargado.'); return; }
    if ((b = q('[data-aprobar]'))) { S.dr[b.dataset.aprobar] = { e: 'APROBADO', nota: '' }; S.dsel = b.dataset.aprobar; return dibujarD(); }
    if ((b = q('[data-rechazar]'))) { const id = b.dataset.rechazar, antes = S.dr[id]; S.dr[id] = { e: 'RECHAZADO', nota: (antes && antes.nota) || S.nt[id] || '', err: false }; S.dsel = id; S.dtab = 'doc'; return dibujarD('nota'); }
    if ((b = q('[data-dmarca-todos]'))) { const r = por(S.det); r.docs.forEach((d) => { if (d.estado === 'PENDIENTE') S.dsl[d.uid] = b.checked; }); return pintaSel(); }
    if ((b = q('[data-dmarca]'))) { S.dsl[b.dataset.dmarca] = b.checked; return pintaSel(); }
    if (q('[data-rechazar-sel]')) { const r = por(S.det); let primero = ''; r.docs.forEach((d) => { if (S.dsl[d.uid] && d.estado === 'PENDIENTE') { const antes = S.dr[d.uid]; S.dr[d.uid] = { e: 'RECHAZADO', nota: (antes && antes.nota) || S.nt[d.uid] || '', err: false }; if (!primero) primero = d.uid; } }); S.dsl = {}; if (primero) { S.dsel = primero; S.dtab = 'doc'; } return dibujarD(primero ? 'nota' : ''); }
    if (q('[data-aprobar-sel]')) { const r = por(S.det); r.docs.forEach((d) => { if (S.dsl[d.uid] && d.estado === 'PENDIENTE') S.dr[d.uid] = { e: 'APROBADO', nota: '' }; }); S.dsl = {}; return dibujarD(); }
    if (q('[data-pv]')) { S.pv = !S.pv; return dibujarD(); }
    if (q('[data-enviar-rev]')) return enviarRev();
    if ((b = q('[data-doc]'))) { S.dsel = b.dataset.doc; return dibujarD(); }
  };
  document.addEventListener('click', clic);
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (modalEl && modalEl.contains(t) && t.matches('[data-q]')) { M.resp[t.dataset.q] = t.value; if (M.modo === 'nuevo') { const bc = modalEl.querySelector('[data-crear]'); if (bc) bc.disabled = Object.keys(errores(M.f, M.resp, M.arch)).length > 0; } return; }
    if (!activo() || !cont.contains(t)) return;
    if (t.matches('[data-bq]')) { S.q = t.value; S.pag = 1; const p = t.selectionStart; dibujarL(); const n = cont.querySelector('[data-bq]'); if (n) { n.focus(); n.setSelectionRange(p, p); } }
    else if (t.matches('[data-nota]')) { S.nt[t.dataset.nota] = t.value; const dr = S.dr[t.dataset.nota]; if (dr && dr.e === 'RECHAZADO') { dr.nota = t.value; dr.err = false; const w = t.closest('.ish-ext-nota'); if (w) w.classList.remove('bad'); } }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (modalEl && modalEl.contains(t)) { if (t.matches('select[data-q]')) { M.resp[t.dataset.q] = t.value; const dq = preguntasDe(M.f).find((x) => x.geo === 'depto'); if (dq && String(dq.uid) === t.dataset.q) { const cq = preguntasDe(M.f).find((x) => x.geo === 'ciudad'); if (cq) delete M.resp[cq.uid]; montar(modalNuevo(), t.dataset.key); } } if (t.matches('[data-file]')) { const f = t.files && t.files[0]; if (f) { M.arch[t.dataset.file] = f.name; const k = t.dataset.key; montar(modalNuevo(), k); } } return; }
    if (activo() && cont.contains(t) && t.matches('[data-fe]')) { S.fe = t.value; S.pag = 1; S.sel = {}; return dibujarL(); }
  });
  document.addEventListener('keydown', (e) => {
    if (modalEl && e.key === 'Escape') { e.stopPropagation(); cerrar(); }
    if (activo() && !modalEl && e.target.matches && e.target.matches('[data-doc]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.dsel = e.target.dataset.doc; dibujarD(); }
  });

  window.ACRED_PANTALLAS = window.ACRED_PANTALLAS || {};
  const SKEL = '<section class="nws-access-permissions ish-perms ish-entrega ish-skel" aria-busy="true" aria-label="Cargando"><div class="ish-skel__t"></div><div class="ish-skel__s"></div><div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><div class="ish-skel__b"></div>' + '<div class="ish-skel__f"></div>'.repeat(4) + '</div></div></div></section>';
  window.ACRED_PANTALLAS.registros = { render(el) { cont = el; S.aviso = ''; S.det = ''; S.dr = {}; el.innerHTML = SKEL; setTimeout(() => { if (el.dataset.id !== 'registros') return; const ab = window.__EXT_OPEN__; window.__EXT_OPEN__ = null; if (ab && por(ab)) { S.det = ab; S.dsel = ''; S.dtab = 'doc'; S.dr = {}; S.dsl = {}; S.nt = {}; S.pv = true; } dibuja(); }, 450); } };
})();
