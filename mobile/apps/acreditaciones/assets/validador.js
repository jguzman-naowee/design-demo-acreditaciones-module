// Validaciones en puerta. Dos pantallas propias:
//  · #validador (rol Validador): un celular con la cámara que «escanea» el QR de un carnet y pasa a la app, donde solo salen los
//    permisos que el validador tiene asignados Y que la persona también tiene; cada uno respeta sus etiquetas y topes (Tipos).
//  · #accesos (Gestor y Operador): lista de todo lo que se validó, con quién lo hizo.
// Las validaciones viven en localStorage `naowee.acreditaciones.validaciones.v1` (la lee también el historial del perfil).
(() => {
  const KEY = 'naowee.acreditaciones.validaciones.v1', EKEY = 'naowee.acreditaciones.entrega.v1', UKEY = 'naowee.acreditaciones.usuarios.v4';
  const EU = () => window.ACRED_EU, UI = () => window.ACRED_DATOS;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  const hoy = () => new Date().toLocaleDateString('en-CA'), dia = (iso) => new Date(iso).toLocaleDateString('en-CA');
  const p2 = (n) => String(n).padStart(2, '0');
  const fechaTxt = (iso) => { const d = new Date(iso); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const idTxt = (n) => String(n).padStart(9, '0');
  const esVal = () => !window.__ACRED_ROL__ || window.__ACRED_ROL__() === 'validador';
  const quien = () => (window.__ACRED_PERSONA__ && window.__ACRED_PERSONA__()) || 'Esteban Mora';

  const esPant = (el) => !!el && !!el.dataset && (el.dataset.id === 'validador' || el.dataset.id === 'perfilvalidador');

  // ── Almacén ────────────────────────────────────────────────────────────────
  const semilla = () => { const h = (n) => new Date(Date.now() - n * 3600000).toISOString(); const it = (id, personaId, nombre, permiso, etiqueta, cuando, validador) => ({ id, personaId, nombre, permiso, etiqueta, cuando, validador });
    return { seq: 5, ejNo: 1, items: [Object.assign(it(5, 'p9', 'Daniela Manotas Pérez', 'Alimentación', 'Almuerzo', h(1), quien()), { ok: false, motivo: 'Tope alcanzado: 1 por día' }), it(1, 'p8', 'Isabella Charris Mendoza', 'Alimentación', 'Desayuno', h(26), 'Lucía Reyes Torres'), it(2, 'p9', 'Daniela Manotas Pérez', 'Alimentación', 'Desayuno', h(26), 'Lucía Reyes Torres'), it(3, 'p19', 'Marcela Vargas Uribe', 'Alimentación', 'Almuerzo', h(27), 'Carlos Fernando Ruiz'), it(4, 'p8', 'Isabella Charris Mendoza', 'Alimentación', 'Almuerzo', h(28), 'Carlos Fernando Ruiz')] }; };
  const leeV = () => { const d = lee(KEY, null); if (d) { if (!d.ejNo) { d.ejNo = 1; if (!d.items.some((x) => x.ok === false)) { d.seq = Math.max(d.seq || 0, 4) + 1; d.items.unshift({ id: d.seq, personaId: 'p9', nombre: 'Daniela Manotas Pérez', permiso: 'Alimentación', etiqueta: 'Almuerzo', cuando: new Date(Date.now() - 3600000).toISOString(), validador: quien(), ok: false, motivo: 'Tope alcanzado: 1 por día' }); } guardaV(d); } return d; } const s = semilla(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s; };
  const guardaV = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const personas = () => ((window.ACRED_ENTREGA && window.ACRED_ENTREGA.datos ? window.ACRED_ENTREGA.datos() : lee(EKEY, { personas: [] })).personas || []).filter((p) => p.estado === 'ACREDITADO');

  // ── Reglas: qué puede validar quien escanea ────────────────────────────────
  let EST = null;
  const rolDe = (p) => ((EST && EST.roles) || []).find((r) => String(r.role_name || '').replace(/\s*\([^)]*\)\s*$/, '') === p.tipo);
  const catalogo = (id) => ((EST && EST.accessPermissions) || []).find((a) => String(a.id) === String(id));
  // Datos de la demo: el servicio «Alimentación» (con etiquetas y topes por día) llega a Deportista y a Prensa, y Esteban valida ese servicio.
  const sembrar = () => {
    if (!EST || !EST.roles) return; try { window.ACRED_DATOS.asegurar(EST); } catch (x) {} const ali = (EST.accessPermissions || []).find((a) => /^alimentaci/i.test(a.name) && a.kind !== 'zona'); if (!ali) return; let cambio = false;
    const tope = (u) => ({ usos: String(u), por: 'dia', desde: '', hasta: '' }), vacio = () => ({ usos: '', por: 'total', desde: '', hasta: '' });
    [['Deportista', ['Desayuno', 'Almuerzo', 'Cena']], ['Prensa', ['Almuerzo']]].forEach(([nom, tags]) => {
      const r = EST.roles.find((x) => String(x.role_name || '').replace(/\s*\([^)]*\)\s*$/, '') === nom); if (!r) return; r.permissions = r.permissions || [];
      if (r.permissions.some((x) => String(x.permission_id) === String(ali.id))) return;
      const et = {}; tags.forEach((t) => { et[t] = tope(1); });
      r.permissions.push({ permission_id: ali.id, permission_name: ali.name, has_limit: false, order: r.permissions.length + 1, tags: tags.slice(), validation: { activa: true, global: vacio(), etiquetas: et } }); cambio = true;
    });
    if (cambio) { try { window.__ACRED_PERSISTIR__ && window.__ACRED_PERSISTIR__(); } catch (e) {} }
    const d = lee(UKEY, null), u = d && (d.usuarios || []).find((x) => x.nombre === quien());
    if (u && u.perm) { const v = (u.perm.valida || []).map((id) => { const c = catalogo(id); return c && c.kind === 'zona' && /aliment/i.test(c.name) ? ali.id : id; }); if (JSON.stringify(v) !== JSON.stringify(u.perm.valida || [])) { u.perm.valida = v; try { localStorage.setItem(UKEY, JSON.stringify(d)); } catch (e) {} } }
    window.__VAL_ALI__ = ali.id;
  };
  const misIds = () => { const d = lee(UKEY, null), u = d && (d.usuarios || []).find((x) => x.nombre === quien()); return u && u.perm ? (u.perm.valida || []) : window.__VAL_ALI__ ? [window.__VAL_ALI__] : []; };
  // Tope: fuera de fecha o número de usos (total o por día) ya alcanzado.
  const tope = (t, lista) => { if (!t) return null; const h = hoy(); if ((t.desde && h < t.desde) || (t.hasta && h > t.hasta)) return 'fecha'; if (/^\d+$/.test(String(t.usos || '').trim())) { const n = t.por === 'dia' ? lista.filter((x) => dia(x.cuando) === h).length : lista.length; if (n >= +t.usos) return 'tope'; } return null; };
  const topeTxt = (t) => (t && /^\d+$/.test(String(t.usos || '').trim()) ? `${t.usos} ${t.por === 'dia' ? 'por día' : 'en total'}` : '');
  const opciones = (p) => {
    const rol = rolDe(p), V = leeV(), out = [];
    if (!rol) return out;
    (esVal() ? misIds() : (rol.permissions || []).map((x) => x.permission_id)).forEach((id) => {
      const rp = (rol.permissions || []).find((x) => String(x.permission_id) === String(id)); if (!rp) return;
      const cat = catalogo(id) || {}, tags = Array.isArray(rp.tags) && rp.tags.length ? rp.tags : (Array.isArray(cat.tags) ? cat.tags : []), v = rp.validation || {};
      const nombre = rp.permission_name || cat.name || 'Permiso', usos = V.items.filter((x) => x.ok !== false && x.personaId === p.id && (x.permisoId != null ? String(x.permisoId) === String(id) : x.permiso === nombre));
      const fila = (tag) => { const t = tag ? (v.etiquetas || {})[tag] : v.global, mios = tag ? usos.filter((x) => x.etiqueta === tag) : usos, bloq = tope(t, mios) || (tag ? tope(v.global, usos) : null);
        return { tag, tope: topeTxt(t), usados: mios.length, hoy: mios.filter((x) => dia(x.cuando) === hoy()).length, bloq, max: t && /^\d+$/.test(String(t.usos || '').trim()) ? +t.usos : 0, por: t ? t.por : '' }; };
      out.push({ id, nombre, filas: tags.length ? tags.map(fila) : [fila('')] });
    });
    return out;
  };

  // ── Estado de la pantalla del celular ──────────────────────────────────────
  const S = { pant: 'inicio', pers: '', scan: '', ok: null, tab: 'scan', fallo: false, vq: '', vsm: [], vem: [], vf: 'hoy', vfd: '', vcm: '', vdd: '', vdn: '', vvista: 'days', vfa: true, vqa: false };
  let cont = null, tm = 0;
  const ICO = {
    flash: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    scan: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/></svg>',
    lista: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
  };
  const qr = (seed) => { const n = 21; let h = 7, r = ''; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7); let on;
      if (f) { const fx = x < 7 ? x : x - (n - 7), fy = y < 7 ? y : y - (n - 7); on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4); } else on = (((h ^ (x * 73856093) ^ (y * 19349663)) >>> 7) & 1) === 1;
      if (on) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
    return `<svg viewBox="0 0 ${n} ${n}" fill="#25203f" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`; };
  const ini = (n) => String(n).split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

  // ── Celular ────────────────────────────────────────────────────────────────
  const ALERTA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9.5v4.2M12 17h.01"/></svg>';
  const INFO = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
  const aviso = (t, no) => `<div class="nwt-alert nwt-alert--visible ish-vr-alerta" nwt-theme="${no ? 'negative' : 'informative'}" nwt-variant="quiet" role="${no ? 'alert' : 'status'}"><div class="nwt-alert__content"><div class="nwt-alert__icon"><div class="nwt-icon"><i class="naotech-icon-info"></i></div></div><span class="nwt-alert__label">${t}</span></div></div>`;
  const USR = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg>';
  const estado = () => '<div class="ish-ph-st"><span>9:30</span><span class="ish-ph-st__r"><span class="ish-ph-sig"><i></i><i></i><i></i><i></i></span><span class="ish-ph-bat"></span></span><i class="ish-ph-isla"></i></div>';
  const cab = () => `<div class="ish-ph-hero"><img src="${window.__BASE__ || ''}/assets/logos/logo-intercolegiados.png" alt="Juegos Intercolegiados"><button type="button" class="ish-ph-usr" data-ph-tab="perfil" aria-label="Mi perfil">${USR}</button></div>`;
  // Mi perfil: mismo diseño que el resto (banner del evento, foto, datos en cajas con borde y servicios como badges naranja).
  const vPerfil = () => { const d = lee(UKEY, null), u = (d && (d.usuarios || []).find((x) => x.nombre === quien())) || (quien() === 'Esteban Mora' ? { correo: 'esteban.mora@demo.co', tipoDoc: 'CC', doc: '1020300004', desde: '2026-11-01', hasta: '2026-12-31' } : {}), esValidador = !window.__ACRED_ROL__ || window.__ACRED_ROL__() === 'validador';
    const ev = lee('naowee.acreditaciones.active-event', null), evento = (ev && (ev.name || ev.eventName)) || 'Juegos Intercolegiados', fase = ev && ev.phaseName ? String(ev.phaseName).replace(/^Fase\s+/i, '') : 'Regional';
    const servicios = (esValidador ? misIds() : []).map((id) => (catalogo(id) || {}).name).filter(Boolean);
    const fila = (t, v) => `<div class="ish-vp-f"><small>${esc(t)}</small><b>${esc(v || '—')}</b></div>`;
    return `<div class="ish-ph-app ish-vr"><div class="ish-vr-scr ish-vr-todo"><section class="ish-vr-tj" aria-label="Mi perfil"><header class="ish-vr-banner"><img src="${img('portada.jpg')}" alt=""><span class="ish-vr-reg"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4.5a3.5 3.5 0 0 0 3.8 4M16 6h3.5a3.5 3.5 0 0 1-3.8 4M12 13v4M8.5 20h7M10 17h4"/></svg>${esc(fase)}</span></header>` +
      `<div class="ish-vr-av ish-vp-av">${esc(ini(quien()))}</div><div class="ish-vr-nf ish-vp-nf"><div><h3>${esc(quien())}</h3><div class="ish-vr-meta"><b>Validador</b><span class="ish-vr-est">Activo</span></div><div class="ish-vp-tipo"><span class="ish-vl-bdg">Coordinador Naowee</span></div></div></div></section>` +
      `<h4 class="ish-vr-t ish-vr-t--sec">Mis datos</h4><div class="ish-vr-caja ish-vp-caja">${fila('Correo', u.correo)}${fila('Documento', u.doc ? `${u.tipoDoc || 'CC'} ${u.doc}` : '')}${fila('Evento', `${evento} · ${fase}`)}${fila('Acceso', u.desde ? `${u.desde} al ${u.hasta}` : '')}</div>` +
      (servicios.length ? `<h4 class="ish-vr-t ish-vr-t--sec" style="margin-top:6px">Servicios que validas</h4><div class="ish-vp-sv">${servicios.map((t) => `<span class="ish-vl-bdg">${esc(t)}</span>`).join('')}</div>` : '') + '</div></div>'; };
  const vCam = () => { const p = S.scan && S.scan !== 'fallo' && personas().find((x) => x.id === S.scan), leyendo = !!S.scan && !S.fallo, roto = S.scan === 'fallo';
    return `<div class="ish-ph-cam"><div class="ish-ph-cam__top"><button type="button" class="ish-ph-cerrar" data-ph-cerrar data-key="ph-cerrar" aria-label="Volver a la app"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></button><span>${ICO.flash}</span><b>HDR</b><span class="ish-ph-live"></span></div>` +
      `<div class="ish-ph-cam__vf${leyendo ? ' leyendo' : ''}"><i></i><i></i><i></i><i></i>${p ? `<div class="ish-ph-carnet"><b>${esc(p.nombre)}</b><small>${esc(p.tipo)}</small><div class="ish-ph-carnet__qr">${qr(p.id + p.doc)}</div></div><span class="ish-ph-linea"></span>` : ''}${roto ? `<div class="ish-ph-carnet ish-ph-carnet--roto"><b>Carnet</b><small>Código dañado</small><div class="ish-ph-carnet__qr ish-ph-qrroto">${qr('roto-demo')}</div></div><span class="ish-ph-linea"></span>` : ''}</div>` +
      (S.fallo ? `<div class="ish-ph-fallo"><div class="nwt-alert nwt-alert--visible ish-vr-alerta" nwt-theme="negative" nwt-variant="quiet" role="alert"><div class="nwt-alert__content"><div class="nwt-alert__icon"><div class="nwt-icon"><i class="naotech-icon-info"></i></div></div><span class="nwt-alert__label"><b>No se pudo leer el código QR</b><br>Revisa que el carnet esté limpio, sin dobleces, y que el código quede dentro del recuadro.</span></div></div><button type="button" class="ish-ph-btn ish-ph-btn--l" data-ph-abrir data-key="ph-reint">Intentar de nuevo</button><button type="button" class="ish-ph-otro" data-ph-cerrar data-key="ph-volver">Volver a la app</button></div>` : `<p class="ish-ph-cam__t">${leyendo ? 'Leyendo código QR…' : 'Apunta la cámara al código QR del carnet'}</p>`) +
      `<div class="ish-ph-cam__bar"><span>SLO-MO</span><span>VIDEO</span><b>PHOTO</b><span>PORTRAIT</span></div><div class="ish-ph-cam__ob"><i></i><span class="ish-ph-disp"></span><i></i></div></div>`; };
  // Inicio de Escanear: solo la acción de validar (sin banner ni textos).
  const vInicio = () => `<div class="ish-ph-app ish-vr"><div class="ish-vr-scr ish-vi"><button type="button" class="ish-ph-grande" data-ph-abrir data-key="ph-abrir"><span>${ICO.scan}</span><b>Escanear código QR</b><small>Abre la cámara</small></button></div></div>`;
  const bloqTxt = { fecha: 'Fuera de fecha', tope: 'Tope alcanzado' };
  // Resultado del escaneo: el mismo perfil de la acreditación (banner, foto, nombre, tipo, deporte y delegación) y, debajo, lo que se puede
  // validar con su botón y su tope. La cabecera queda fija; solo se desplazan los servicios.
  const img = (f) => `${window.__BASE__ || ''}/assets/acreditacion/${f}`;
  const filaHTML = (p, o, f) => { const lbl = f.tag || 'Validar acceso', info = f.tope ? `Tope: ${f.tope}` : (f.usados ? `${f.usados} validación${f.usados > 1 ? 'es' : ''} hechas` : 'Sin tope'),
      uso = f.max ? `${f.por === 'dia' ? f.hoy : f.usados}/${f.max}` : '';
    return `<div class="ish-vr-fila"><div class="ish-vr-fila__t"><b>${esc(lbl)}</b><small>${esc(info)}</small></div>${uso ? `<span class="ish-vr-cnt" title="Usos del tope">${esc(uso)}</span>` : ''}` +
      (f.bloq ? `<span class="ish-ph-tag ish-ph-tag--no">${bloqTxt[f.bloq]}</span>` : '') + (f.bloq ? '' : `<button type="button" class="ish-vr-btn" data-ph-val="${o.id}|${esc(f.tag)}" data-key="ph-v-${o.id}-${esc(f.tag)}">Validar</button>`) + '</div>'; };
  const vRes = () => { const p = personas().find((x) => x.id === S.pers); if (!p) { S.pant = 'inicio'; return vInicio(); }
    const off = !!p.inactiva, deleg = p.origen === 'delegacion', ops = off ? [] : opciones(p), c = (window.ACRED_CATS && window.ACRED_CATS.porSiglas(p.catAcred)) || {};
    const ev = lee('naowee.acreditaciones.active-event', null), fase = ev && ev.phaseName ? String(ev.phaseName).replace(/^Fase\s+/i, '') : 'Regional';
    const w = String(p.nombre || '').trim().split(/\s+/), nAp = w.length >= 3 ? 2 : (w.length === 2 ? 1 : 0), nombres = w.slice(0, w.length - nAp).join(' '), apellidos = w.slice(w.length - nAp).join(' ');
    const sig = String(p.tipo).normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 3).toUpperCase(), col = off ? '#9c9ebf' : (c.color || '#458a4b');
    const BAND = '<span class="ish-vr-bandera" aria-hidden="true"><i></i><i></i><i></i></span>', DEP = `<img class="ish-vr-ic" src="${img('balonmano.svg')}" alt="">`;
    const MED = '<svg class="ish-vr-ic" viewBox="0 0 24 24" fill="none" stroke="#d74009" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5"/><path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5L15 13.5"/></svg>';
    const dato = (ico, rot, val) => `<div class="ish-vr-it">${ico}<div><small>${esc(rot)}</small><strong>${esc(val)}</strong></div></div>`;
    const panel = deleg ? dato(DEP, 'Deporte', p.deporte) + dato(BAND, 'Delegación', p.delegacion) : dato(MED, 'Categoría', c.nombre || p.catAcred) + dato(BAND, 'Vía de registro', p.via);
    return `<div class="ish-ph-app ish-vr"><div class="ish-vr-scr ish-vr-todo"><section class="ish-vr-tj" aria-label="Datos de la persona acreditada"><header class="ish-vr-banner"><img src="${img('portada.jpg')}" alt=""><button type="button" class="ish-vr-x" data-ph-salir data-key="ph-salir" aria-label="Cerrar y volver a Mis validaciones"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button><span class="ish-vr-reg"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4.5a3.5 3.5 0 0 0 3.8 4M16 6h3.5a3.5 3.5 0 0 1-3.8 4M12 13v4M8.5 20h7M10 17h4"/></svg>${esc(fase)}</span></header>` +
      `<div class="ish-vr-av"><img src="${esc(p.foto || img('foto.jpg'))}" alt="Foto de ${esc(p.nombre)}"></div>` +
      `<div class="ish-vr-nf"><div><h3>${esc(nombres)}${apellidos ? `<span>${esc(apellidos)}</span>` : ''}</h3><div class="ish-vr-meta"><b>${esc(p.tipo)}</b><span class="ish-vr-est${off ? ' off' : ''}">${off ? 'Inactiva' : 'Activo'}</span></div></div><div class="ish-vr-dep" style="background:${esc(col)}">${esc(sig)}</div></div>` +
      `<div class="ish-vr-panel">${panel}</div></section>` +
      `<h4 class="ish-vr-t ish-vr-t--sec">Validar acceso</h4><p class="ish-vr-sub">Esto es lo que puedes validar para esta persona:</p>` +
      (off ? aviso('<b>Acreditación inactiva.</b> No se puede validar ningún acceso.', true) : ops.length ? ops.map((o) => `<section class="ish-vr-caja"><h5>${esc(o.nombre)}<span class="ish-vr-n">${o.filas.length}</span></h5>${o.filas.map((f) => filaHTML(p, o, f)).join('')}</section>`).join('') : aviso('<b>Sin servicios para ti.</b> Esta persona no tiene ninguno de los permisos que tienes asignados.')) +
      `</div><button type="button" class="ish-ph-otro ish-vr-flota" data-ph-otro data-key="ph-otro">Escanear otro carnet</button></div>`; };
  // Mis validaciones: título con el perfil y, en lo que se desplaza, el componente de filtros (buscar por nombre, permiso con casillas, fecha y etiqueta en
  // grupos de píldoras) seguido de las tarjetas agrupadas por día; cada una con la persona primero, el permiso como badge y la etiqueta aparte.
  const TAG = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12 12 20a2 2 0 0 1-2.8 0L3 13.8V4h9.8L20 11.2a1 1 0 0 1 0 .8z"/><circle cx="8" cy="8" r="1.3"/></svg>';
  const LUPA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>';
  const CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const CHK2 = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const fechaLarga = (iso) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  const sinEt = (x) => x.etiqueta || 'Sin etiqueta';
  const sinT = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const misVal = () => leeV().items.filter((x) => x.validador === quien()).slice().reverse();
  const filtrar = (todas) => { const q = sinT(S.vq.trim()); return todas.filter((x) => (!q || sinT(x.nombre).includes(q)) && (!S.vsm.length || S.vsm.includes(x.permiso)) && (!S.vem.length || S.vem.includes(sinEt(x))) && (S.vf === 'fecha' ? dia(x.cuando) === S.vfd : enRango(x.cuando, S.vf))); };
  const hayFiltro = () => !!(S.vq.trim() || S.vsm.length || S.vem.length || S.vf);
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const corta = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${p2(d)} de ${MESES[m - 1]}. ${y}`; };
  const hoyCorto = () => corta(hoy());
  const etqFechaDe = (st) => (st.vf === 'hoy' ? `Hoy, ${hoyCorto()}` : st.vf === 'fecha' ? corta(st.vfd) : st.vf ? (FECHAS.find((f) => f[0] === st.vf) || [])[1] : 'Todas las fechas');
  const etqFecha = () => etqFechaDe(S);
  const resumen = () => [S.vq.trim() ? `“${esc(S.vq.trim())}”` : '', S.vsm.length ? S.vsm.map(esc).join(', ') : 'Todos los permisos', S.vem.map(esc).join(', '), S.vf ? (S.vf === 'hoy' ? 'Hoy' : S.vf === 'fecha' ? corta(S.vfd) : (FECHAS.find((f) => f[0] === S.vf) || [])[1]) : ''].filter(Boolean).join(' › ');
  const tarjeta = (x) => `<article class="ish-vl-it"><div class="ish-vl-a"><b>${esc(x.nombre)}</b><span class="ish-ph-tag ish-ph-tag--${x.ok === false ? 'no' : 'ok'}">${x.ok === false ? 'No exitosa' : 'Exitosa'}</span></div>` +
    `<div class="ish-vl-p"><span class="ish-vl-bdg">${esc(x.permiso)}</span>${x.etiqueta ? `<em>${TAG}${esc(x.etiqueta)}</em>` : ''}</div>` +
    `${x.ok === false ? `<div class="ish-vl-mot">${esc(x.motivo || 'No se pudo validar')}</div>` : ''}<div class="ish-vl-m"><span>${esc(fechaTxt(x.cuando))}</span><span>ID ${idTxt(x.id)}</span></div></article>`;
  const cuerpoLista = (todas, l) => { const dias = []; l.forEach((x) => { const k = dia(x.cuando); let g = dias.find((y) => y.k === k); if (!g) { g = { k, l: [] }; dias.push(g); } g.l.push(x); });
    return l.length ? dias.map((g) => `<h5 class="ish-vl-dia">${g.k === hoy() ? 'Hoy · ' : ''}${esc(fechaLarga(g.l[0].cuando))}</h5>` + g.l.map(tarjeta).join('')).join('')
      : todas.length ? aviso('Ninguna validación coincide con los filtros.') : aviso('Aún no has validado a nadie.'); };
  const QX = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  const FL = (d) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const resFiltros = () => (hayFiltro() ? `<span class="ish-vf-t">${resumen()}</span><button type="button" class="ish-vf-q" data-vf-quitar data-key="vf-quitar">${QX}Quitar filtros</button>` : '');
  // Campo desplegable: permiso y etiqueta con casillas; fecha con selector de calendario.
  const campo = (id, texto, menu, cl, st = S, P = 'vf') => `<div class="ish-vf-dd ${cl || ''}"><button type="button" class="ish-vf-sel" data-${P}-dd="${id}" aria-haspopup="listbox" aria-expanded="${st.vdd === id}"><span>${texto}</span>${CHEV}</button>${st.vdd === id ? `<div class="ish-vf-menu${st.vdn === id ? ' ish-vf-menu--in' : ''}" role="listbox">${menu}</div>` : ''}</div>`;
  // Selector de fecha del SDK (nwt-date-picker): días, meses y años; los días con validaciones llevan un punto.
  const MESES_C = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'], SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const calendario = (todas, st = S, P = 'vf') => { const m0 = new Date(st.vcm + 'T00:00:00'), y = m0.getFullYear(), m = m0.getMonth(), con = new Set(todas.map((x) => dia(x.cuando))), vista = st.vvista;
    const titulo = vista === 'years' ? `${y}` : `${MESES_C[m]} de ${y}`, ini0 = y - (y % 4) - 4;
    const iso = (yy, mm, dd) => { const d = new Date(yy, mm, dd); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
    let cuerpo = '';
    if (vista === 'months') cuerpo = `<div class="nwt-date-picker__grid-select">${MESES_C.map((t, i) => `<button type="button" class="nwt-date-picker__item${i === m ? ' nwt-date-picker__item--selected' : ''}" data-${P}-m="${i}">${t}</button>`).join('')}</div>`;
    else if (vista === 'years') cuerpo = `<div class="nwt-date-picker__grid-select">${Array.from({ length: 12 }, (_, i) => ini0 + i).map((t) => `<button type="button" class="nwt-date-picker__item${t === y ? ' nwt-date-picker__item--selected' : ''}" data-${P}-y="${t}">${t}</button>`).join('')}</div>`;
    else { const off = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), celdas = [];
      for (let i = 0; i < 42; i++) { const d = i - off + 1, otro = d < 1 || d > n, f = iso(y, m, d); celdas.push(`<button type="button" class="nwt-date-picker__day${otro ? ' nwt-date-picker__day--other-month' : ''}${f === hoy() ? ' nwt-date-picker__day--today' : ''}${st.vf === 'fecha' && f === st.vfd ? ' nwt-date-picker__day--selected' : ''}"${otro ? ' tabindex="-1"' : ` data-${P}-dia="${f}"`}><span class="nwt-date-picker__day-number">${new Date(y, m, d).getDate()}</span>${!otro && con.has(f) ? '<span class="nwt-date-picker__day-content"><i class="ish-dpt"></i></span>' : ''}</button>`); }
      cuerpo = `<div class="nwt-date-picker__content"><div class="nwt-date-picker__week">${SEMANA.map((t) => `<span class="nwt-date-picker__weekday">${t}</span>`).join('')}</div>${[0, 1, 2, 3, 4, 5].map((w) => `<div class="nwt-date-picker__week">${celdas.slice(w * 7, w * 7 + 7).join('')}</div>`).join('')}</div>`; }
    return `<div class="ish-dpm"><div class="nwt-date-picker"><div class="nwt-date-picker__header"><button type="button" class="nwt-date-picker__month-selector" data-${P}-vista aria-label="Cambiar vista"><span class="nwt-date-picker__month">${titulo}</span><span class="nwt-date-picker__month-chevron" aria-hidden="true">${vista === 'days' ? '▾' : '▴'}</span></button>` +
      (vista !== 'months' ? `<div class="nwt-date-picker__controls"><button type="button" class="nwt-date-picker__nav" data-${P}-mes="-1" aria-label="Anterior">‹</button><button type="button" class="nwt-date-picker__nav" data-${P}-mes="1" aria-label="Siguiente">›</button></div>` : '') + `</div>${cuerpo}</div>` +
      `<div class="ish-cal-r">${[['', 'Todas'], ['hoy', 'Hoy'], ['7', '7 días'], ['30', '30 días']].map(([v, t]) => `<button type="button" class="ish-cal-q${st.vf === v ? ' on' : ''}" data-${P}-pick="vf|${v}">${t}</button>`).join('')}</div></div>`; };
  const txtPerm = () => (!S.vsm.length ? 'Todos los permisos' : S.vsm.length === 1 ? esc(S.vsm[0]) : `${S.vsm.length} permisos`);
  const txtEt = () => (!S.vem.length ? 'Todas las etiquetas' : S.vem.length === 1 ? esc(S.vem[0]) : `${S.vem.length} etiquetas`);
  const nFiltros = () => [S.vq.trim(), S.vsm.length, S.vem.length, S.vf].filter(Boolean).length;
  const opcion = (att, v, t, on) => `<button type="button" class="ish-vf-op" role="checkbox" aria-checked="${on}" ${att}="${esc(v)}"><span class="ish-vf-cb${on ? ' on' : ''}">${on ? CHK2 : ''}</span>${esc(t)}</button>`;
  const menuPerm = (todas) => opcion('data-vf-perm', '', 'Todos los permisos', !S.vsm.length) + [...new Set(todas.map((x) => x.permiso))].map((t) => opcion('data-vf-perm', t, t, S.vsm.includes(t))).join('');
  const menuEtq = (todas) => opcion('data-vf-etq', '', 'Todas las etiquetas', !S.vem.length) + [...new Set(todas.map(sinEt))].map((t) => opcion('data-vf-etq', t, t, S.vem.includes(t))).join('');
  const menuDe = (id, todas) => (id === 'perm' ? menuPerm(todas) : id === 'et' ? menuEtq(todas) : calendario(todas));
  const btnFiltros = () => { const nf = nFiltros(); return `Filtros${nf ? `<i>${nf}</i>` : ''}<span class="ish-vl-fch${S.vfa ? ' abierto' : ''}">${CHEV}</span>`; };
  const vLista = () => { const todas = misVal(), l = filtrar(todas), nf = nFiltros(), busca = !!(S.vqa || S.vq);
    return `<div class="ish-ph-app ish-vr"><div class="ish-vr-top ish-vl-top"><div class="ish-vl-th"><div class="ish-vl-tt"><h4 class="ish-vr-t">Mis validaciones<br>del día</h4></div>` +
      (todas.length ? `<button type="button" class="ish-vl-ftr${nf ? ' on' : ''}" data-vf-filtros aria-expanded="${S.vfa}">${btnFiltros()}</button>` : '') +
      `</div><p class="ish-vr-sub">Consulta lo que has validado en este evento.</p></div><div class="ish-vr-scr">` +
      (todas.length ? `<div class="ish-vf-wrap${S.vfa ? '' : ' cerrado'}" data-vf-wrap><div class="ish-vf-in"><div class="ish-vf">` +
        `<div class="ish-vf-row1${busca ? ' busca' : ''}" data-vf-row1>${campo('perm', txtPerm(), menuPerm(todas), 'ish-vf-dd--ancho')}` +
        `<div class="ish-vf-bs"><button type="button" class="ish-vf-lupa" data-vf-lupa aria-label="Buscar por nombre">${LUPA}</button><input type="search" placeholder="Buscar por nombre" value="${esc(S.vq)}" data-vf-q aria-label="Buscar por nombre" autocomplete="off" tabindex="${busca ? 0 : -1}"></div></div>` +
        `<div class="ish-vf-row ish-vf-row--2">${campo('et', txtEt(), menuEtq(todas), 'ish-vf-dd--izq')}${campo('fe', esc(etqFecha()), calendario(todas), 'ish-vf-dd--der ish-vf-dd--cal')}</div>` +
        `<div class="ish-vf-res${hayFiltro() ? '' : ' oculto'}" data-vl-res>${resFiltros()}</div></div></div></div>` : '') +
      `<div data-vl-cuerpo>${cuerpoLista(todas, l)}</div></div></div>`; };
  // Actualización en el lugar al cambiar un filtro: etiquetas, contador, resumen y tarjetas cambian con transición, sin redibujar toda la pantalla.
  const refresca = (anima) => { if (!cont) return; const todas = misVal(), l = filtrar(todas), q2 = (x) => cont.querySelector(x);
    [['perm', txtPerm()], ['et', txtEt()], ['fe', esc(etqFecha())]].forEach(([id, t]) => { const e = q2(`[data-vf-dd="${id}"] > span`); if (e) e.innerHTML = t; });
    const fb = q2('[data-vf-filtros]'); if (fb) { fb.classList.toggle('on', nFiltros() > 0); fb.innerHTML = btnFiltros(); }
    const r = q2('[data-vl-res]'); if (r) { if (hayFiltro()) { r.innerHTML = resFiltros(); r.classList.remove('oculto'); } else { r.classList.add('oculto'); setTimeout(() => { if (!hayFiltro()) r.innerHTML = ''; }, 320); } }
    const c = q2('[data-vl-cuerpo]'); if (!c) return;
    const poner = () => { c.innerHTML = cuerpoLista(todas, l); if (anima) { c.classList.remove('ish-vl-sale'); c.classList.remove('ish-vl-entra'); void c.offsetWidth; c.classList.add('ish-vl-entra'); setTimeout(() => c.classList.remove('ish-vl-entra'), 700); } };
    if (anima) { c.classList.add('ish-vl-sale'); setTimeout(poner, 130); } else poner(); };
  // Casillas de una lista abierta: se actualizan sin recrear el menú (para que no se repita su animación).
  const refrescaMenu = (id) => { const m = cont.querySelector('.ish-vf-menu'); if (!m) return; m.classList.remove('ish-vf-menu--in'); m.innerHTML = menuDe(id, misVal()); };
  // Al escribir se actualizan solo las tarjetas, el contador y el resumen, para no perder el foco del buscador.
  const parcial = () => refresca(false);
  const ICO_NO = '<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>';
  const vOk = () => { const o = S.ok, no = o.ok === false;
    return `<div class="ish-ph-modal"><div class="ish-ph-modal__c"><span class="ish-ph-modal__ok${no ? ' ish-ph-modal__ok--no' : ''}">${no ? ICO_NO : ICO.ok}</span><h3>${no ? 'Validación no exitosa' : 'Validación registrada'}</h3><p><b>${esc(o.nombre)}</b><br>${esc(o.permiso)}${o.etiqueta ? ' · ' + esc(o.etiqueta) : ''}</p>${no ? `<p class="ish-ph-modal__mot">${esc(o.motivo || 'No se pudo validar')}</p>` : ''}<p class="ish-ph-modal__n">${no ? 'Se guardó el intento con el ID' : 'Su ID de validación es el No.'} ${idTxt(o.id)}</p><button type="button" class="ish-ph-btn ish-ph-btn--l" data-ph-seguir data-key="ph-seguir">Listo</button></div></div>`; };
  const pantalla = () => (S.tab === 'perfil' ? vPerfil() : S.tab === 'lista' ? vLista() : S.pant === 'res' ? vRes() : S.pant === 'cam' ? vCam() : vInicio());
  const ICO_P = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c.8-3.6 3.6-5.4 7-5.4s6.2 1.8 7 5.4"/></svg>';
  const tabs = () => `<nav class="ish-ph-tabs"><button type="button" data-ph-tab="lista" class="${S.tab === 'lista' ? 'on' : ''}" data-key="ph-t2">${ICO.lista}<span>Mis validaciones</span></button><button type="button" data-ph-tab="scan" class="${S.tab === 'scan' ? 'on' : ''}" data-key="ph-t1">${ICO.scan}<span>Escanear</span></button><button type="button" data-ph-tab="perfil" class="${S.tab === 'perfil' ? 'on' : ''}" data-key="ph-t3">${ICO_P}<span>Mi perfil</span></button></nav><i class="ish-ph-home"></i>`;
  const dibujar = () => { if (!cont) return; const ps = personas(), me = esVal() ? misIds().map((id) => (catalogo(id) || {}).name).filter(Boolean) : [];
    cont.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega ish-val${cont.dataset.id === 'perfilvalidador' ? ' ish-val--perfil' : ''}"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><span class="nwt-h5-font-bold">App de validación</span><small class="nwt-smalltext-font-regular">Así se ve en el celular de ${esc(quien())}. ${esVal() ? (me.length ? 'Valida: ' + esc(me.join(', ')) + '.' : 'Aún no tiene permisos asignados para validar.') : 'Puede validar todos los permisos que tenga la persona escaneada.'}</small></div></div>` +
      `<div class="ish-val__g"><div class="ish-ph"><div class="ish-ph__scr${S.tab === 'scan' && S.pant === 'cam' ? ' oscuro' : ''}${(S.tab === 'scan' && (S.pant === 'res' || S.pant === 'inicio')) || S.tab === 'lista' || S.tab === 'perfil' ? ' claro' : ''}">${estado()}${pantalla()}${S.ok ? vOk() : ''}${tabs()}</div></div>` +
      `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><span class="ish-cert-t">Carnets para escanear</span><p class="nwt-smalltext-font-regular ish-cert-sub">Elige a quién le escaneas el QR. Así pruebas cómo cambia lo que puedes validar según el tipo, las etiquetas y los topes.</p><div class="ish-val__l">` +
      (ps.length ? `<button type="button" class="ish-val__p ish-val__p--roto" data-ph-esc="fallo" data-key="esc-fallo"><span class="ish-val__qr ish-val__qr--roto">${qr('roto-demo')}</span><span><b>Carnet con QR dañado</b><small>Ejemplo de fallo en la lectura</small></span></button>` + `<button type="button" class="ish-val__p ish-val__p--roto" data-ph-ejno data-key="esc-ejno"><span class="ish-val__qr ish-val__qr--roto"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#b42318" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></span><span><b>Validación no exitosa</b><small>Ejemplo: se intenta validar con el tope ya alcanzado</small></span></button>` + ps.map((p) => `<button type="button" class="ish-val__p" data-ph-esc="${p.id}" data-key="esc-${p.id}"><span class="ish-val__qr">${qr(p.id + p.doc)}</span><span><b>${esc(p.nombre)}</b><small>${esc(p.tipo)}${p.inactiva ? ' · Inactiva' : ''}</small></span></button>`).join('') : '<p class="nwt-smalltext-font-regular ish-cert-sub">Aún no hay acreditaciones generadas.</p>') + '</div></div></div></div></div></section>';
  };
  const abrirCam = () => { clearTimeout(tm); S.tab = 'scan'; S.pant = 'cam'; S.scan = ''; S.fallo = false; dibujar(); };
  const cerrarCam = () => { clearTimeout(tm); S.scan = ''; S.fallo = false; if (S.pers) S.pant = 'res'; else { S.tab = 'lista'; S.pant = 'inicio'; } dibujar(); };
  const escanea = (id) => { S.tab = 'scan'; S.pant = 'cam'; S.scan = id; S.fallo = false; dibujar(); clearTimeout(tm);
    tm = setTimeout(() => { if (id === 'fallo') { S.fallo = true; dibujar(); return; } S.scan = ''; S.pers = id; S.pant = 'res'; dibujar(); }, id === 'fallo' ? 2000 : 1800); };
  const valida = (pid, tag) => { const p = personas().find((x) => x.id === S.pers); if (!p) return; const o = opciones(p).find((x) => String(x.id) === String(pid)); if (!o) return; const f = o.filas.find((x) => x.tag === tag); if (!f) return;
    const V = leeV(); V.seq += 1; const it = { id: V.seq, personaId: p.id, nombre: p.nombre, permisoId: o.id, permiso: o.nombre, etiqueta: tag, cuando: new Date().toISOString(), validador: quien() };
    if (f.bloq) { it.ok = false; it.motivo = f.bloq === 'fecha' ? 'Fuera de fecha' : `Tope alcanzado${f.tope ? ': ' + f.tope : ''}`; } V.items.push(it); guardaV(V); S.ok = it; dibujar(); };

  document.addEventListener('click', (e) => {
    if (!cont || !cont.dataset || !esPant(cont) || !cont.contains(e.target)) return;
    const q = (s) => e.target.closest(s); let b;
    if ((b = q('[data-ph-esc]'))) return escanea(b.dataset.phEsc);
    if ((b = q('[data-ph-val]'))) { const [pid, tag] = b.dataset.phVal.split('|'); return valida(pid, tag || ''); }
    if (q('[data-ph-seguir]')) { S.ok = null; return dibujar(); }
    if (q('[data-ph-ejno]')) { const p0 = personas().filter((x) => !x.inactiva)[0]; if (!p0) return; S.tab = 'scan'; S.pers = p0.id; S.pant = 'res'; const o0 = opciones(p0)[0] || { nombre: 'Alimentación' }, f0 = (o0.filas || [])[0] || {}; S.ok = { ok: false, id: leeV().seq + 1, nombre: p0.nombre, permiso: o0.nombre, etiqueta: f0.tag || '', motivo: 'Tope alcanzado: 1 por día' }; return dibujar(); }
    // Cierre suave de la lista desplegable (se anima la salida y luego se quita).
    const cierraSuave = (despues) => { const m = cont.querySelector('.ish-vf-menu'); S.vdd = ''; if (!m) { if (despues) despues(); return; } m.classList.remove('ish-vf-menu--in'); m.classList.add('ish-vf-menu--out'); setTimeout(() => { m.remove(); cont.querySelectorAll('[data-vf-dd]').forEach((x) => x.setAttribute('aria-expanded', 'false')); if (despues) despues(); }, 150); };
    const cierraMenus = () => { S.vdd = ''; cont.querySelectorAll('.ish-vf-menu').forEach((m) => m.remove()); cont.querySelectorAll('[data-vf-dd]').forEach((x) => x.setAttribute('aria-expanded', 'false')); };
    if (S.vdd && !q('.ish-vf-dd')) cierraSuave();
    // Lupa: la barra de búsqueda se expande y el permiso se encoge a un círculo; al tocar el círculo, al revés. Se hace en el lugar para que corra la animación.
    const fila1 = () => cont.querySelector('[data-vf-row1]');
    const busqueda = (on) => { const f = fila1(); if (!f) return; cierraMenus(); S.vqa = on; f.classList.toggle('busca', on); const i2 = f.querySelector('[data-vf-q]'); if (i2) { i2.tabIndex = on ? 0 : -1; if (on) setTimeout(() => { i2.focus({ preventScroll: true }); const sc = cont.querySelector('.ish-vr-scr'); if (sc) sc.scrollLeft = 0; }, 260); else i2.blur(); } };
    if (q('[data-vf-lupa]')) { const f = fila1(); if (f && !f.classList.contains('busca')) busqueda(true); else { const i2 = f && f.querySelector('[data-vf-q]'); if (i2) i2.focus({ preventScroll: true }); } return; }
    if ((b = q('[data-vf-dd="perm"]')) && fila1() && fila1().classList.contains('busca')) { busqueda(false); return; }
    if ((b = q('[data-vf-dd]'))) { const id = b.dataset.vfDd; if (S.vdd === id) return cierraSuave(); S.vdd = id; S.vdn = id; S.vvista = 'days'; dibujar(); S.vdn = ''; return; }
    if ((b = q('[data-vf-perm]'))) { const v = b.dataset.vfPerm; S.vsm = !v ? [] : S.vsm.includes(v) ? S.vsm.filter((t) => t !== v) : S.vsm.concat(v); refrescaMenu('perm'); return refresca(true); }
    if ((b = q('[data-vf-etq]'))) { const v = b.dataset.vfEtq; S.vem = !v ? [] : S.vem.includes(v) ? S.vem.filter((t) => t !== v) : S.vem.concat(v); refrescaMenu('et'); return refresca(true); }
    if ((b = q('[data-vf-pick]'))) { const [k, v] = b.dataset.vfPick.split('|'); S[k] = v; return cierraSuave(() => refresca(true)); }
    if ((b = q('[data-vf-dia]'))) { S.vf = 'fecha'; S.vfd = b.dataset.vfDia; return cierraSuave(() => refresca(true)); }
    if (q('[data-vf-vista]')) { S.vvista = S.vvista === 'days' ? 'months' : S.vvista === 'months' ? 'years' : 'days'; return refrescaMenu('fe'); }
    if ((b = q('[data-vf-m]'))) { const d = new Date(S.vcm + 'T00:00:00'); d.setMonth(Number(b.dataset.vfM)); S.vcm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; S.vvista = 'days'; return refrescaMenu('fe'); }
    if ((b = q('[data-vf-y]'))) { const d = new Date(S.vcm + 'T00:00:00'); d.setFullYear(Number(b.dataset.vfY)); S.vcm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; S.vvista = 'months'; return refrescaMenu('fe'); }
    if ((b = q('[data-vf-mes]'))) { const d = new Date(S.vcm + 'T00:00:00'), n = Number(b.dataset.vfMes); if (S.vvista === 'years') d.setFullYear(d.getFullYear() + 4 * n); else d.setMonth(d.getMonth() + n); S.vcm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; return refrescaMenu('fe'); }
    // Filtros: el bloque se pliega y se despliega con animación (se cambia la clase en el lugar).
    if ((b = q('[data-vf-filtros]'))) { S.vfa = !S.vfa; cierraMenus(); const w = cont.querySelector('[data-vf-wrap]'); if (w) { w.classList.add('anim'); w.classList.toggle('cerrado', !S.vfa); setTimeout(() => w.classList.remove('anim'), 420); } b.setAttribute('aria-expanded', String(S.vfa)); const c = b.querySelector('.ish-vl-fch'); if (c) c.classList.toggle('abierto', S.vfa); return; }
    if (q('[data-vf-quitar]')) { const f = fila1(), i2 = f && f.querySelector('[data-vf-q]'); if (i2) i2.value = ''; S.vq = ''; S.vsm = []; S.vem = []; S.vf = ''; if (f && f.classList.contains('busca')) busqueda(false); else S.vqa = false; cierraMenus(); return refresca(true); }
    if (q('[data-ph-abrir]') || q('[data-ph-otro]')) return abrirCam();
    if (q('[data-ph-cerrar]')) return cerrarCam();
    if (q('[data-ph-salir]')) { clearTimeout(tm); S.pers = ''; S.scan = ''; S.pant = 'inicio'; S.tab = 'lista'; S.vdd = ''; return dibujar(); }
    if (q('[data-ph-ultimo]')) { S.pant = 'res'; return dibujar(); }
    if ((b = q('[data-ph-tab]'))) { S.vdd = ''; if (b.dataset.phTab === 'scan') return abrirCam(); S.tab = b.dataset.phTab; return dibujar(); }
  });

  document.addEventListener('input', (e) => { if (!cont || !cont.dataset || !esPant(cont) || !cont.contains(e.target) || !e.target.matches('[data-vf-q]')) return; S.vq = e.target.value; parcial(); });

  // ── Control de accesos (Gestor y Operador) ─────────────────────────────────
  const A = { q: '', vsm: [], vem: [], vf: '', vfd: '', vcm: '', vvista: 'days', vdd: '', vdn: '', pag: 1 };
  let contA = null; const TAM = 8;
  const FECHAS = [['hoy', 'Hoy'], ['7', 'Últimos 7 días'], ['30', 'Últimos 30 días']];
  const sinTx = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pasaA = (x) => { const q = sinTx(A.q.trim()); return (!q || sinTx(x.nombre).includes(q) || idTxt(x.id).includes(q)) && (!A.vsm.length || A.vsm.includes(x.permiso)) && (!A.vem.length || A.vem.includes(x.etiqueta || 'Sin etiqueta')) && (A.vf === 'fecha' ? dia(x.cuando) === A.vfd : enRango(x.cuando, A.vf)); };
  const enRango = (iso, k) => { if (!k) return true; const d = new Date(iso), h = new Date(); if (k === 'hoy') return dia(iso) === hoy(); return (h - d) / 86400000 <= Number(k); };
  // Conteo de topes de una validación: cuántas lleva esa persona en ese servicio y etiqueta, contra el tope definido en su tipo.
  const topeFila = (x) => { const p = personas().find((q) => q.id === x.personaId), rol = p && rolDe(p), rp = rol && (rol.permissions || []).find((r) => (x.permisoId != null ? String(r.permission_id) === String(x.permisoId) : r.permission_name === x.permiso)); if (!rp) return '—';
    const v = rp.validation || {}, t = x.etiqueta ? (v.etiquetas || {})[x.etiqueta] : v.global; if (!t || !/^\d+$/.test(String(t.usos || '').trim())) return 'Sin tope';
    const l = leeV().items.filter((y) => y.ok !== false && y.personaId === x.personaId && y.permiso === x.permiso && (y.etiqueta || '') === (x.etiqueta || '') && (t.por !== 'dia' || dia(y.cuando) === dia(x.cuando)) && new Date(y.cuando) <= new Date(x.cuando));
    return `${l.length}/${t.usos}${t.por === 'dia' ? ' por día' : ''}`; };
  const dibujarA = () => { if (!contA || !EU()) return; const { esc: e2, th, td, tabla, buscador, UI: ui } = EU(), V = leeV(), mio = esVal(), todos = V.items.filter((x) => !mio || x.validador === quien()).reverse();
    const permisosA = [...new Set(todos.map((x) => x.permiso))], etiquetas = [...new Set(todos.map((x) => x.etiqueta || 'Sin etiqueta'))];
    const fl = todos.filter(pasaA);
    const pags = Math.max(1, Math.ceil(fl.length / TAM)); if (A.pag > pags) A.pag = pags; const pg = fl.slice((A.pag - 1) * TAM, A.pag * TAM);
    const hayA = !!(A.q.trim() || A.vsm.length || A.vem.length || A.vf);
    const txtPA = 'Permiso: ' + (!A.vsm.length ? 'Todos' : A.vsm.length === 1 ? e2(A.vsm[0]) : `${A.vsm.length} seleccionados`), txtEA = 'Etiqueta: ' + (!A.vem.length ? 'Todas' : A.vem.length === 1 ? e2(A.vem[0]) : `${A.vem.length} seleccionadas`);
    const opA = (att, v, t, on) => `<button type="button" class="ish-vf-op" role="checkbox" aria-checked="${on}" ${att}="${e2(v)}"><span class="ish-vf-cb${on ? ' on' : ''}">${on ? CHK2 : ''}</span>${e2(t)}</button>`;
    const resA = [A.q.trim() ? `“${e2(A.q.trim())}”` : '', A.vsm.length ? A.vsm.map(e2).join(', ') : 'Todos los permisos', A.vem.map(e2).join(', '), A.vf ? (A.vf === 'hoy' ? 'Hoy' : A.vf === 'fecha' ? corta(A.vfd) : (FECHAS.find((f) => f[0] === A.vf) || [])[1]) : ''].filter(Boolean).join(' › ');
    const filtrosA = `<div class="ish-af"><label class="ish-vf-campo ish-af-q">${LUPA}<input type="search" placeholder="Buscar por nombre o ID de validación" data-acc-q value="${e2(A.q)}" aria-label="Buscar por nombre o ID de validación" autocomplete="off"></label>` +
      campo('perm', txtPA, opA('data-af-perm', '', 'Todos los permisos', !A.vsm.length) + permisosA.map((t) => opA('data-af-perm', t, t, A.vsm.includes(t))).join(''), 'ish-af-dd', A, 'af') +
      campo('et', txtEA, opA('data-af-etq', '', 'Todas las etiquetas', !A.vem.length) + etiquetas.map((t) => opA('data-af-etq', t, t, A.vem.includes(t))).join(''), 'ish-af-dd', A, 'af') +
      campo('fe', 'Fecha: ' + e2(A.vf ? etqFechaDe(A) : 'Todas'), calendario(todos, A, 'af'), 'ish-vf-dd--der ish-vf-dd--cal ish-af-dd', A, 'af') + `</div>` +
      `<div class="ish-vf-res ish-af-res${hayA ? '' : ' oculto'}"><span class="ish-vf-t">${hayA ? resA : ''}</span><button type="button" class="ish-vf-q" data-af-quitar>${QX}Quitar filtros</button></div>`;
    contA.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><span class="nwt-h5-font-bold">${mio ? 'Mis validaciones' : 'Control de accesos'}</span><small class="nwt-smalltext-font-regular">${mio ? 'Todo lo que se valida lo puedes gestionar desde aquí' : `Todo lo que se valida lo puedes gestionar desde aquí`}</small></div><div class="nws-access-permissions__actions"><button type="button" class="nwt-button" nwt-variant="loud" nwt-size="medium" data-acc-informe data-key="informe"><span class="nwt-button__content">Descargar informe</span></button></div></div>` +
      `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content">${filtrosA}` +
      (pg.length ? tabla(th('nwt-width-xs-12-5', 'ID de validación') + th('nwt-width-xs-20', 'Nombre') + th('nwt-width-xs-17-5', 'Servicio') + th('nwt-width-xs-15', 'Fecha de lectura') + th('nwt-width-xs-12-5', 'Topes') + th('nwt-width-xs-15', 'Validador') + th('nwt-width-xs-7-5 ish-c', 'Estado'), pg.map((x) => `<tr class="nwt-datatable__record">${td('nwt-width-xs-12-5', idTxt(x.id))}${td('nwt-width-xs-20', `<span class="nwt-text-font-medium">${e2(x.nombre)}</span>`)}${td('nwt-width-xs-17-5', `<div class="ish-svc"><span>${e2(x.permiso)}</span>${x.etiqueta ? `<span class="nwt-badge nwt-badge--vignette ish-badge-gris" role="status" nwt-theme="informative" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${e2(x.etiqueta)}</div></div></span>` : ''}</div>`)}${td('nwt-width-xs-15', e2(fechaTxt(x.cuando)))}${td('nwt-width-xs-12-5', e2(topeFila(x)))}${td('nwt-width-xs-15', e2(x.validador))}${td('nwt-width-xs-7-5 ish-c', `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${x.ok === false ? 'negative' : 'positive'}" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${x.ok === false ? 'No exitosa' : 'Exitosa'}</div></div></span>`)}</tr>`).join('')) + ui().paginador(A.pag, pags) : '<p class="nwt-smalltext-font-regular ish-cert-sub">No hay validaciones con estos filtros.</p>') + '</div></div></div></section>';
  };
  const filtradas = () => leeV().items.filter((x) => !esVal() || x.validador === quien()).reverse().filter(pasaA);
  const informe = () => { const f = [['ID de validación', 'Nombre', 'Servicio', 'Etiqueta', 'Fecha de lectura', 'Topes', 'Validador']].concat(filtradas().map((x) => [idTxt(x.id), x.nombre, x.permiso, x.etiqueta || '', fechaTxt(x.cuando), topeFila(x), x.validador])), csv = '\ufeff' + f.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'informe-validaciones.csv'; document.body.append(a); a.click(); a.remove(); };
  // Filtros de Control de accesos: los mismos del celular (permiso y etiqueta con casillas, selector de fecha del SDK, resumen y «Quitar filtros»).
  document.addEventListener('click', (e) => { if (!contA || contA.dataset.id !== 'accesos' || !contA.contains(e.target)) return; const q = (x) => e.target.closest(x); let b;
    if (A.vdd && !q('.ish-vf-dd')) { A.vdd = ''; dibujarA(); }
    if ((b = q('[data-af-dd]'))) { const id = b.dataset.afDd; A.vdd = A.vdd === id ? '' : id; A.vdn = A.vdd; A.vvista = 'days'; dibujarA(); A.vdn = ''; return; }
    if ((b = q('[data-af-perm]'))) { const v = b.dataset.afPerm; A.vsm = !v ? [] : A.vsm.includes(v) ? A.vsm.filter((t) => t !== v) : A.vsm.concat(v); A.pag = 1; return dibujarA(); }
    if ((b = q('[data-af-etq]'))) { const v = b.dataset.afEtq; A.vem = !v ? [] : A.vem.includes(v) ? A.vem.filter((t) => t !== v) : A.vem.concat(v); A.pag = 1; return dibujarA(); }
    if ((b = q('[data-af-pick]'))) { const [k, v] = b.dataset.afPick.split('|'); A[k] = v; A.vdd = ''; A.pag = 1; return dibujarA(); }
    if ((b = q('[data-af-dia]'))) { A.vf = 'fecha'; A.vfd = b.dataset.afDia; A.vdd = ''; A.pag = 1; return dibujarA(); }
    if (q('[data-af-vista]')) { A.vvista = A.vvista === 'days' ? 'months' : A.vvista === 'months' ? 'years' : 'days'; return dibujarA(); }
    if ((b = q('[data-af-m]'))) { const d = new Date(A.vcm + 'T00:00:00'); d.setMonth(Number(b.dataset.afM)); A.vcm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; A.vvista = 'days'; return dibujarA(); }
    if ((b = q('[data-af-y]'))) { const d = new Date(A.vcm + 'T00:00:00'); d.setFullYear(Number(b.dataset.afY)); A.vcm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; A.vvista = 'months'; return dibujarA(); }
    if ((b = q('[data-af-mes]'))) { const d = new Date(A.vcm + 'T00:00:00'), n = Number(b.dataset.afMes); if (A.vvista === 'years') d.setFullYear(d.getFullYear() + 4 * n); else d.setMonth(d.getMonth() + n); A.vcm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; return dibujarA(); }
    if (q('[data-af-quitar]')) { A.q = ''; A.vsm = []; A.vem = []; A.vf = ''; A.vdd = ''; A.pag = 1; return dibujarA(); }
  });
  document.addEventListener('click', (e) => { if (!contA || contA.dataset.id !== 'accesos' || !contA.contains(e.target)) return; const b = e.target.closest('[data-pag]'); if (b) { A.pag += b.dataset.pag === 'next' ? 1 : -1; dibujarA(); } if (e.target.closest('[data-acc-informe]')) informe(); });
  document.addEventListener('input', (e) => { if (!contA || contA.dataset.id !== 'accesos' || !contA.contains(e.target) || !e.target.matches('[data-acc-q]')) return; A.q = e.target.value; A.pag = 1; const p = e.target.selectionStart; dibujarA(); const n = contA.querySelector('[data-acc-q]'); if (n) { n.focus(); n.setSelectionRange(p, p); } });
  document.addEventListener('change', (e) => { if (!contA || contA.dataset.id !== 'accesos' || !contA.contains(e.target) || !e.target.matches('[data-acc]')) return; A[e.target.dataset.acc] = e.target.value; A.pag = 1; dibujarA(); });

  // Piezas del componente de filtros que reutiliza la Auditoría.
  window.ACRED_FILTROS = { campo, calendario, etqFechaDe, corta, LUPA, QX, CHK2, FECHAS, enRango, hoyIso: hoy };
  window.ACRED_VALIDACIONES = { lee: leeV, porValidador: (n) => leeV().items.filter((x) => x.validador === n) };
  window.ACRED_PANTALLAS = window.ACRED_PANTALLAS || {};
  window.ACRED_PANTALLAS.validador = { render(el) { cont = el; S.tab = 'scan'; S.pant = 'cam'; S.vq = ''; S.vsm = []; S.vem = []; S.vf = 'hoy'; S.vfd = hoy(); S.vcm = hoy().slice(0, 8) + '01'; S.vdd = ''; S.vfa = true; S.vqa = false; S.pant = 'cam'; S.fallo = false; S.pers = ''; S.scan = ''; S.ok = null; S.tab = 'scan'; const ir = () => { if (el.dataset.id === 'validador') dibujar(); }; (UI() ? UI().listo() : Promise.resolve(null)).then((est) => { EST = est || window.__ACRED_ESTADO__ || null; try { sembrar(); } catch (x) { console.error("sembrar", x); } ir(); }).catch(ir); } };
  // «Mi perfil» del menú del validador: el mismo celular, abierto en la pestaña de perfil.
  window.ACRED_PANTALLAS.perfilvalidador = { render(el) { cont = el; S.tab = 'perfil'; S.pant = 'inicio'; S.pers = ''; S.scan = ''; S.ok = null; S.fallo = false; S.vdd = ''; const ir = () => { if (el.dataset.id === 'perfilvalidador') dibujar(); }; (UI() ? UI().listo() : Promise.resolve(null)).then((est) => { EST = est || window.__ACRED_ESTADO__ || null; try { sembrar(); } catch (x) {} ir(); }).catch(ir); } };
  window.ACRED_PANTALLAS.accesos = { render(el) { contA = el; A.pag = 1; A.vcm = hoy().slice(0, 8) + '01'; A.vfd = hoy(); A.vdd = ''; (UI() ? UI().listo() : Promise.resolve(null)).then((est) => { EST = est || window.__ACRED_ESTADO__ || EST; if (el.dataset.id === 'accesos') dibujarA(); }).catch(() => dibujarA()); } };
})();
