// Perfil de un usuario del evento (#perfilusuario): lo ven el Gestor (todos) y el Operador de acreditaciones (su equipo: externos y
// validadores). Se abre desde «Usuarios». Dos secciones: «Perfil» (datos editables en el mismo lugar, permisos; inactivar) y «Gestión»
// (lo que hace esa persona: registros del externo con revisión completa, validaciones del validador, equipo del operador).
// La jerarquía manda: el gestor hace todo lo que hacen los demás; el operador, lo de su equipo.
(() => {
  const H = window.ACRED_EU; if (!H) return;
  const { esc, sinTildes, btn, th, td, tabla, modalBase } = H;
  const KEY = 'naowee.acreditaciones.usuarios.v4';
  const ROLES = { gestor: ['Gestor de acreditaciones', '#c4b5fd', '#4c1d95'], operador: ['Operador de acreditaciones', '#fed7aa', '#9a3412'], externo: ['Operador externo', '#bfdbfe', '#1e3a8a'], validador: ['Validador', '#bbf7d0', '#166534'] };
  const FILAS = { nuevos: 'Gestión de acreditables', generar: 'Lotes de carnets', lista: 'Lista de acreditados', certificados: 'Certificados de participación', externos: 'Operadores externos', formularios: 'Formularios de registro', validadores: 'Validadores' };
  const ACC = { crear: 'crear', editar: 'editar', inhabilitar: 'inactivar', descargar: 'descargar' };
  const EXT = { registrar: 'registrar', revisar: 'revisar', decidir: 'aprobar o rechazar', mandar: 'mandar a acreditar', link: 'crear enlace' };
  const REG_E = { POR_REVISAR: ['Por revisar', 'caution'], RECHAZADO: ['Rechazado', 'negative'], ENVIADO: ['Enviado a acreditar', 'informative'] };
  const miRol = () => (window.__ACRED_ROL__ ? window.__ACRED_ROL__() : 'gestor');
  const puede = (a) => miRol() === 'gestor' || !window.__ACRED_PERMISO__ || !!window.__ACRED_PERMISO__('externos', a);
  const hoy = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const fmt = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—');
  const leeU = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { usuarios: [] }; } catch (e) { return { usuarios: [] }; } };
  const guardaU = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const leeR = () => { try { return JSON.parse(localStorage.getItem('naowee.acreditaciones.externo.v1') || 'null') || { registros: [] }; } catch (e) { return { registros: [] }; } };
  const estadoReg = (r) => (r.enviado || !r.docs.length || r.docs.every((d) => d.estado === 'APROBADO') ? 'ENVIADO' : r.docs.some((d) => d.estado === 'RECHAZADO') ? 'RECHAZADO' : 'POR_REVISAR');
  const estadoU = (u) => (!u.activo ? 'Inactivo' : u.hasta && u.hasta < hoy() ? 'Vencido' : 'Activo');
  const temaU = (e) => (e === 'Activo' ? 'positive' : e === 'Vencido' ? 'warning' : 'neutral');
  const est = () => window.__ACRED_ESTADO__ || {};
  const nombreTipo = (c) => { const r = (est().roles || []).find((x) => x.code === c); return r ? String(r.role_name || c).replace(/\s*\([^)]*\)\s*$/, '') : c; };
  const nombrePerm = (id) => { const p = (est().accessPermissions || []).find((x) => x.id === id); return p ? p.name : '—'; };
  const evNombre = () => { try { return (JSON.parse(localStorage.getItem('naowee.acreditaciones.active-event') || 'null') || {}).name || 'Juegos Intercolegiados'; } catch (e) { return 'Juegos Intercolegiados'; } };
  const iniciales = (n) => String(n).split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const formDe = (u) => ((window.ACRED_FORMS && window.ACRED_FORMS.lista().find((f) => f.id === u.formulario)) || {}).nombre || '—';
  const badge = (t, th2) => `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${th2}" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${esc(t)}</div></div></span>`;
  const SVG = {
    editar: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    perfil: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    gestion: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
    flecha: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
    atras: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    descarga: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg>',
    ojo: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'
  };

  const S = { sec: 'perfil', aviso: '', edit: false, f: null, err: {}, pila: [], fq: '', fe: '', fv: '', ph: 1 };
  let cont = null, modalEl = null, tAv = null;
  const usuario = () => leeU().usuarios.find((u) => u.id === Number(window.__PERFIL_USR__));
  const irA = (id) => { history.pushState(null, '', location.pathname + location.search + '#/' + id); window.dispatchEvent(new PopStateEvent('popstate')); };
  const aviso = (t) => { S.aviso = t; clearTimeout(tAv); tAv = setTimeout(() => { S.aviso = ''; document.querySelectorAll('.ish-pf .ish-guardado').forEach((e) => { e.textContent = ''; }); }, 3500); document.querySelectorAll('.ish-pf .ish-guardado').forEach((e) => { e.textContent = t; }); };
  const regsDe = (u) => { if (window.ACRED_EXTERNO && window.ACRED_EXTERNO.sembrarOtros) window.ACRED_EXTERNO.sembrarOtros(); return leeR().registros.filter((r) => (r.usuario || 'Isa Pabon') === u.nombre); };
  const porAtender = (u) => (u.perfil === 'externo' ? regsDe(u).filter((r) => estadoReg(r) !== 'ENVIADO').length : 0);
  // Quién queda bajo la mirada de cada rol: el gestor ve a todos menos a otros gestores; el operador, a su equipo (externos y validadores).
  const equipoDe = (u) => leeU().usuarios.filter((x) => x.id !== u.id && (u.perfil === 'gestor' ? x.perfil !== 'gestor' : u.perfil === 'operador' ? x.perfil === 'externo' || x.perfil === 'validador' : false));

  // ── Gestión según el rol ───────────────────────────────────────────────────
  const btnOjo = (attr, et, tip) => `<span class="nwt-icon-button" nwt-variant="mute" nwt-size="medium"><button type="button" class="nwt-icon-button__content" aria-label="${esc(et)}" title="${esc(tip)}" ${attr}><div class="nwt-icon">${SVG.ojo}</div></button></span>`;
  const gestionExterno = (u) => {
    const rs = regsDe(u), cuenta = (k) => rs.filter((r) => estadoReg(r) === k).length, q = sinTildes(S.fq.trim());
    const fl = rs.filter((r) => (!S.fe || estadoReg(r) === S.fe) && (!S.fv || r.via === S.fv) && (!q || sinTildes(r.nombre + ' ' + r.doc).includes(q))), hay = !!(S.fe || S.fv || q);
    const kp = [['POR_REVISAR', 'Por revisar'], ['RECHAZADO', 'Rechazados'], ['ENVIADO', 'Enviados a acreditar']];
    const op = (v, t, a) => `<option value="${esc(v)}"${a === v ? ' selected' : ''}>${esc(t)}</option>`;
    return `<div class="ish-ext-kpis ish-ext-kpis--3">${kp.map(([k, t]) => `<button type="button" class="ish-ext-kpi" data-kpi="${k}" data-key="kpi-${k}"><span class="ish-ext-kpi__v">${cuenta(k)}</span><span class="ish-ext-kpi__t">${t}</span></button>`).join('')}</div>` +
      `<div class="ish-pf-fil"><div class="ish-busca"><div class="nwt-searchbox"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><div class="nwt-searchbox__container"><div class="nwt-icon"><i class="naotech-icon-search"></i></div><input class="nwt-searchbox__input" placeholder="Buscar por nombre o documento" type="text" value="${esc(S.fq)}" data-fq data-key="fq" aria-label="Buscar registros"></div></div></div></div></div></div>` +
      `<select class="ish-pf-sel" data-fest data-key="fest" aria-label="Estado">${op('', 'Estado: Todos', S.fe)}${kp.map(([k, t]) => op(k, REG_E[k][0], S.fe)).join('')}</select><select class="ish-pf-sel" data-fvia data-key="fvia" aria-label="Vía">${op('', 'Vía: Todas', S.fv)}${op('Manual', 'Manual', S.fv)}${op('Enlace', 'Enlace', S.fv)}</select>${hay ? '<button type="button" class="ish-pf-lim" data-limpiar-f data-key="limf">Limpiar</button>' : ''}</div>` +
      (fl.length ? tabla(th('nwt-width-xs-27-5', 'Persona') + th('nwt-width-xs-10', 'Vía') + th('nwt-width-xs-20', 'Documentos') + th('nwt-width-xs-20', 'Estado') + th('nwt-width-xs-15', 'Registrado') + th('nwt-width-xs-7-5', ''),
        fl.slice(0, 12).map((r) => `<tr class="nwt-datatable__record">${td('nwt-width-xs-27-5', `<div class="ish-lote-c"><span class="nwt-text-font-medium">${esc(r.nombre)}</span><small class="nwt-smalltext-font-regular ish-cert-sub">${esc(r.tipoDoc + ' ' + r.doc)}</small></div>`)}${td('nwt-width-xs-10', esc(r.via))}${td('nwt-width-xs-20', `${r.docs.filter((d) => d.estado === 'APROBADO').length} de ${r.docs.length} aprobados`)}${td('nwt-width-xs-20', badge(...REG_E[estadoReg(r)]))}${td('nwt-width-xs-15', esc(r.creado.slice(0, 10)))}${td('nwt-width-xs-7-5', btnOjo(`data-abrir-reg="${r.id}" data-key="rg-${r.id}"`, 'Revisar a ' + r.nombre, 'Revisar documentos'))}</tr>`).join(''))
        : rs.length ? `<div class="ish-pf-vacio"><b>Nadie coincide con los filtros</b><span><a href="#" data-limpiar-f>Limpiar búsqueda y filtros</a></span></div>` : `<div class="ish-pf-vacio"><b>Aún no ha registrado a nadie</b><span>Cuando ${esc(u.nombre.split(' ')[0])} registre personas, o comparta su enlace, se verán aquí con su documentación y su estado.</span></div>`);
  };
  const gestionValidador = (u) => `<div class="ish-ext-kpis"><div class="ish-ext-kpi"><span class="ish-ext-kpi__v">0</span><span class="ish-ext-kpi__t">Validaciones hoy</span></div><div class="ish-ext-kpi"><span class="ish-ext-kpi__v">0</span><span class="ish-ext-kpi__t">Accesos permitidos</span></div><div class="ish-ext-kpi"><span class="ish-ext-kpi__v">0</span><span class="ish-ext-kpi__t">Accesos denegados</span></div><div class="ish-ext-kpi"><span class="ish-ext-kpi__v">${((u.perm && u.perm.valida) || []).length}</span><span class="ish-ext-kpi__t">Permisos que valida</span></div></div>` +
    `<div class="ish-pf-vacio"><b>Aún no hay validaciones</b><span>Las lecturas de carnets que haga ${esc(u.nombre.split(' ')[0])} en las puertas de acceso aparecerán aquí. Esta pantalla llega con «Escanear y validar».</span></div>`;
  const gestionEquipo = (u) => {
    const eq = equipoDe(u);
    return 
      (eq.length ? tabla(th('nwt-width-xs-24', 'Nombre') + th('nwt-width-xs-18', 'Rol') + th('nwt-width-xs-22', 'Formulario') + th('nwt-width-xs-12', 'Por atender') + th('nwt-width-xs-14', 'Estado') + th('nwt-width-xs-10', ''),
        eq.map((x) => `<tr class="nwt-datatable__record">${td('nwt-width-xs-24', `<span class="nwt-text-font-medium">${esc(x.nombre)}</span>`)}${td('nwt-width-xs-18', esc(ROLES[x.perfil][0]))}${td('nwt-width-xs-22', esc(x.perfil === 'externo' ? formDe(x) : '—'))}${td('nwt-width-xs-12', x.perfil === 'externo' ? porAtender(x) : '—')}${td('nwt-width-xs-14', badge(estadoU(x), temaU(estadoU(x))))}${td('nwt-width-xs-10', btnOjo(`data-ir="${x.id}" data-key="ir-${x.id}"`, 'Ver la gestión de ' + x.nombre, 'Ver perfil y gestión'))}</tr>`).join('')) : '<div class="ish-pf-vacio"><b>Aún no tiene personas a cargo</b></div>');
  };
  const gestion = (u) => (u.perfil === 'externo' ? gestionExterno(u) : u.perfil === 'validador' ? gestionValidador(u) : gestionEquipo(u));

  // ── Historial (como en la revisión de documentos): riel con ícono, título, descripción, fecha y quién lo hizo ──
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fechaH = (c) => { const m = /^(\d+)\/(\d+)\/(\d+)\s+(\d+:\d+)/.exec(c || ''); return m ? `${+m[1]} ${MES[+m[2] - 1]} ${m[3]} ${m[4]}` : c; };
  const clave = (c) => { const m = /^(\d+)\/(\d+)\/(\d+)\s+(\d+):(\d+)/.exec(c || ''); return m ? +`${m[3]}${m[2].padStart(2, '0')}${m[1].padStart(2, '0')}${m[4].padStart(2, '0')}${m[5]}` : 0; };
  const ICO_H = (k) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/>${k === 'ok' ? '<path d="m9 14.5 2 2 4-4"/>' : k === 'no' ? '<path d="m9.5 12.5 5 5M14.5 12.5l-5 5"/>' : '<circle cx="12" cy="15" r="1.6"/>'}</svg>`;
  const eventoH = (t, r) => {
    let m;
    if (/^CERT\|/.test(t.txt)) { const tx = t.txt.slice(5); return ['Certificados', `${esc(tx)}: <b>${esc(r.nombre)}</b>.`, r.bad && /Reintent/.test(tx) ? 'no' : 'ok']; }
    if (/^VAL\|/.test(t.txt)) return ['Validación', `Validó <b>${esc(t.txt.slice(4))}</b> a <b>${esc(r.nombre)}</b> con el QR de su carnet.`, 'ok'];
    if (/^LOTE\|/.test(t.txt)) { const tx = t.txt.slice(5); return [tx, `${esc(r.nombre)}: ${esc(tx.toLowerCase())}.`, /Entreg|Descarg|Gener/.test(tx) ? 'ok' : 'pend']; }
    if (/^Se registró|^Registró a/.test(t.txt)) return ['Registro creado', `Se registró a <b>${esc(r.nombre)}</b> con el formulario.`, 'pend'];
    if (/^Cargó (\d+)/.test(t.txt)) return ['Enviado', `El formulario de <b>${esc(r.nombre)}</b> con documentos ${r.docs.map((d) => `<b>${esc(d.archivo)}</b>`).join(', ')} ha sido enviado exitosamente.`, 'ok'];
    if (/^Los documentos han sido/.test(t.txt)) return ['Pendiente en revisión', `Los documentos de <b>${esc(r.nombre)}</b> han sido puestos en revisión.`, 'pend'];
    if ((m = /^Aprobó «(.+)»/.exec(t.txt))) return ['Aprobado', `El documento <b>${esc(m[1])}</b> de <b>${esc(r.nombre)}</b> fue aprobado.`, 'ok'];
    if (/^Aprobó todos/.test(t.txt)) return ['Aprobado', `Se aprobaron todos los documentos de <b>${esc(r.nombre)}</b>.`, 'ok'];
    if ((m = /^Rechazó «(.+?)»: (.*)$/.exec(t.txt))) return ['Rechazado', `El documento <b>${esc(m[1])}</b> de <b>${esc(r.nombre)}</b> fue rechazado: ${esc(m[2])}`, 'no'];
    if (/^Mandó a acreditar/.test(t.txt)) return ['Enviado a acreditar', `El registro de <b>${esc(r.nombre)}</b> pasó a «Gestión de acreditables».`, 'ok'];
    if (/^Volvió a cargar/.test(t.txt)) return ['Nueva carga', `<b>${esc(r.nombre)}</b> volvió a cargar los documentos rechazados.`, 'pend'];
    return [t.txt, '', 'pend'];
  };
  const historial = (u) => {
    const ev = [];
    if (u.perfil === 'externo') regsDe(u).forEach((r) => (r.traza || []).forEach((t) => ev.push([t, r])));
    else {
      // Gestor y operador: todo lo que hicieron revisando registros ajenos y generando o entregando lotes de carnets.
      if (window.ACRED_EXTERNO && window.ACRED_EXTERNO.sembrarOtros) window.ACRED_EXTERNO.sembrarOtros();
      leeR().registros.forEach((r) => (r.traza || []).forEach((t) => { if (t.quien === u.nombre) ev.push([t, r]); }));
      try { ((JSON.parse(localStorage.getItem('naowee.acreditaciones.entrega.v1') || 'null') || { lotes: [] }).lotes || []).forEach((l) => (l.traza || []).forEach((t) => { if (t.quien === u.nombre) ev.push([{ cuando: t.cuando, quien: t.quien, txt: 'LOTE|' + t.txt }, { nombre: 'Lote ' + l.num, docs: [] }]); })); } catch (er) {}
      // Lotes de certificados de participación (Entrega › Certificados): quién los generó o reintentó.
      try { const DEP = { ATL: 'Atletismo', BAL3: 'Baloncesto 3x3', NAT: 'Natación' }; ((window.ACRED_CERT ? window.ACRED_CERT.lee() : { batches: [] }).batches || []).forEach((bt) => (bt.traza || []).forEach((t) => { if (t.quien === u.nombre) ev.push([{ cuando: t.cuando, quien: t.quien, txt: 'CERT|' + t.txt }, { nombre: bt.kind === 'BULK' ? `Lote de certificados de ${DEP[bt.sport] || bt.sport} (${bt.total})` : `Certificado de ${bt.nombre}`, docs: [], bad: /error|fall/i.test(bt.status || '') }]); })); } catch (er) {}
      try { const p2 = (n) => String(n).padStart(2, '0'); ((window.ACRED_VALIDACIONES && window.ACRED_VALIDACIONES.porValidador(u.nombre)) || []).forEach((x) => { const d = new Date(x.cuando); ev.push([{ cuando: `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`, quien: u.nombre, txt: 'VAL|' + x.permiso + (x.etiqueta ? ' · ' + x.etiqueta : '') }, { nombre: x.nombre, docs: [] }]); }); } catch (er) {}
      if (!ev.length) return '<div class="ish-pf-vacio"><b>Aún no hay historial</b><span>Lo que haga esta persona en el evento, revisar registros, generar lotes y más, quedará registrado aquí.</span></div>';
    }
    ev.forEach((x, i) => { x.i = i; });
    ev.sort((a, b) => clave(b[0].cuando) - clave(a[0].cuando) || b.i - a.i); // los más recientes primero; a igual minuto, el último que ocurrió va arriba
    if (!ev.length) return '<div class="ish-pf-vacio"><b>Aún no hay historial</b></div>';
    const TAMH = 5, pags = Math.max(1, Math.ceil(ev.length / TAMH)); if (S.ph > pags) S.ph = pags; const pagina = ev.slice((S.ph - 1) * TAMH, S.ph * TAMH);
    return `<div class="ish-tl ish-tl--fijo">${pagina.map(([t, r], i, l) => { const [ti, de, k] = eventoH(t, r), reg = t.quien === r.nombre;
      return `<div class="ish-tl__r"><div class="ish-tl__rail"><span class="ish-tl__ico ish-tl__ico--${k}">${ICO_H(k)}</span>${i < l.length - 1 ? '<span class="ish-tl__line"></span>' : ''}</div><div class="ish-tl__m"><div class="ish-tl__t">${esc(ti)}</div><div class="ish-tl__d">${de}</div></div><div class="ish-tl__w"><div class="ish-tl__when">${esc(fechaH(t.cuando))}</div><div class="ish-tl__who">${esc(t.quien)}</div></div><span class="ish-tl__av ish-tl__av--${reg ? 'ben' : 'rev'}" aria-hidden="true">${esc(t.quien === 'Sistema' ? 'S' : iniciales(t.quien))}</span></div>`; }).join('')}</div>` + (pags > 1 ? window.ACRED_DATOS.paginador(S.ph, pags) : '');
  };

  // ── Perfil ─────────────────────────────────────────────────────────────────
  const campo = (t, v) => `<div class="ish-pf-c"><span class="ish-pf-c__t">${esc(t)}</span><span class="ish-pf-c__v">${v === '' || v == null ? '—' : v}</span></div>`;
  const inp = (t, k, tipo, req) => `<div class="ish-pf-c"><div class="nwt-text-field"><div class="nwt-input-box${S.err[k] ? ' nwt-input-box--error' : ''}"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="pf-${k}">${esc(t)}${req ? '<span class="nwt-input-box__required">*</span>' : ''}</label><div class="nwt-input-box__control"><input id="pf-${k}" class="nwt-text-field__input" type="${tipo}" value="${esc(S.f[k])}" data-f="${k}" data-key="pf-${k}" autocomplete="off"></div></div></div></div>${S.err[k] ? `<p class="ish-err">${esc(S.err[k])}</p>` : ''}</div>`;
  const TD = [['CC', 'Cédula de ciudadanía'], ['CE', 'Cédula de extranjería'], ['TI', 'Tarjeta de identidad'], ['PA', 'Pasaporte'], ['PEP', 'Permiso especial (PEP)']];
  const selDoc = () => `<div class="ish-pf-c"><div class="nwt-dropdown ish-sel ish-sel--full"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="pf-tipoDoc">Tipo de documento</label><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select id="pf-tipoDoc" class="ish-sel__in" data-f="tipoDoc" data-key="pf-tipoDoc">${TD.map(([k, t]) => `<option value="${k}"${(S.f.tipoDoc || 'CC') === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div></div>`;
  const datos = (u) => {
    const tipos = Object.values(u.eventos || {}).flat().map(nombreTipo), propio = Object.values(u.propios || {}).map(nombreTipo), ed = S.edit, forms = (window.ACRED_FORMS ? window.ACRED_FORMS.activos() : []);
    const ps = ed ? [inp('Nombre', 'nombre', 'text', true), inp('Correo', 'correo', 'email', true), campo('Rol', esc(ROLES[u.perfil][0])), selDoc(), inp('Número de documento', 'doc', 'text', true), inp('Inicio del acceso', 'desde', 'date'), inp('Cierre del acceso', 'hasta', 'date'), campo('Evento', esc(u.eventos ? evNombre() : 'Todos los eventos'))]
      : [campo('Nombre', esc(u.nombre)), campo('Correo', esc(u.correo)), campo('Rol', esc(ROLES[u.perfil][0])), campo('Documento', u.doc ? esc(`${u.tipoDoc || 'CC'} ${u.doc}`) : ''), campo('Inicio del acceso', fmt(u.desde)), campo('Cierre del acceso', u.hasta ? fmt(u.hasta) : 'Sin vencimiento'), campo('Evento', esc(u.eventos ? evNombre() : 'Todos los eventos'))];
    if (u.perfil === 'externo') {
      ps.push(ed ? `<div class="ish-pf-c"><div class="nwt-dropdown ish-sel ish-sel--full"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="pf-formulario">Formulario de registro</label><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select id="pf-formulario" class="ish-sel__in" data-f="formulario" data-key="pf-formulario">${forms.map((f) => `<option value="${esc(f.id)}"${S.f.formulario === f.id ? ' selected' : ''}>${esc(f.nombre)}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div></div>` : campo('Formulario de registro', esc(formDe(u))), campo('Tipo de acreditado propio', esc(propio.join(', '))), campo('Puede registrar', esc(tipos.join(', '))));
      if (ed) ps.push(campo('Tipo de acreditado propio', esc(propio.join(', '))), campo('Puede registrar', esc(tipos.join(', '))));
    }
    if (u.perfil === 'validador') ps.push(campo('Permisos que valida', esc(((u.perm && u.perm.valida) || []).map(nombrePerm).join(', '))));
    if (u.perfil === 'operador') ps.push(campo('Tipos que gestiona', esc(tipos.length ? tipos.join(', ') : 'Todos los tipos')));
    return `<div class="ish-pf-grid">${ps.join('')}</div>`;
  };
  const AREA_ACC = { nuevos: ['crear', 'editar', 'inhabilitar', 'descargar'], generar: ['crear', 'inhabilitar', 'descargar'], lista: ['descargar'], certificados: ['crear', 'editar', 'descargar'], externos: ['crear', 'editar', 'inhabilitar'], formularios: ['crear', 'editar', 'inhabilitar'], validadores: ['crear', 'editar', 'inhabilitar'] };
  const ACC_T = { crear: 'Crear', editar: 'Editar', inhabilitar: 'Inactivar', descargar: 'Descargar' };
  const GRUPOS_P = [['Entrega de acreditaciones', [['nuevos', 'Nuevos acreditados'], ['generar', 'Generar acreditaciones'], ['lista', 'Lista de acreditados'], ['certificados', 'Certificados de participación']]], ['Usuarios y formularios', [['externos', 'Operadores externos'], ['formularios', 'Formularios de registro']]], ['Validaciones', [['validadores', 'Validadores']]]];
  const ckP = (attr, on, dis, et) => `<label class="ish-pf-ck ish-pf-ck--m"><input type="checkbox" ${attr}${on ? ' checked' : ''}${dis ? ' disabled' : ''} aria-label="${esc(et)}"><span></span></label>`;
  const permisos = (u) => {
    const ed = S.edit && S.f && S.f.perm, pf = ed ? S.f.perm : { filas: (u.perm && u.perm.filas) || {}, ext: (u.perm && u.perm.ext) || {} };
    if (u.perfil === 'validador') return '<p class="nwt-smalltext-font-regular ish-cert-sub">Lo que valida se define al crear el usuario.</p>';
    if (u.perfil === 'externo') return `<div class="ish-pf-perm-ext">${Object.keys(EXT).map((k) => `<label class="ish-pf-perm-ext__i">${ckP(`data-pe="${k}" data-key="pe-${k}"`, pf.ext[k], !ed, EXT[k])}<span>${esc(EXT[k].charAt(0).toUpperCase() + EXT[k].slice(1))}</span></label>`).join('')}</div>`;
    const cols = ['crear', 'editar', 'inhabilitar', 'descargar'];
    return `<div class="ish-pf-mx" role="table" aria-label="Permisos"><div class="ish-pf-mx__c" role="row"><span></span>${cols.map((c) => `<span role="columnheader">${ACC_T[c]}</span>`).join('')}</div>` +
      GRUPOS_P.map(([g, fs]) => `<div class="ish-pf-mx__g">${esc(g)}</div>` + fs.map(([k, t]) => `<div class="ish-pf-mx__f" role="row"><span class="nwt-text-font-medium">${esc(t)}</span>${cols.map((c) => `<span role="cell">${AREA_ACC[k].includes(c) ? ckP(`data-pp="${k}:${c}" data-key="pp-${k}-${c}"`, pf.filas[k] && pf.filas[k][c], !ed, t + ' ' + ACC_T[c]) : ''}</span>`).join('')}</div>`).join('')).join('') + '</div>';
  };

  // ── Pantalla ───────────────────────────────────────────────────────────────
  const etiquetaLista = () => (miRol() === 'operador' ? 'Usuarios' : 'Usuarios');
  const migas = (u) => { const p = S.pila[S.pila.length - 1]; return `<nav class="ish-crumb" aria-label="Ruta"><a href="#" data-raiz data-key="lista">${etiquetaLista()}</a>${SVG.flecha}${p ? `<a href="#" data-lista data-key="padre">${esc(p.nombre)}</a>${SVG.flecha}` : ''}<b aria-current="page">${esc(u.nombre)}</b></nav>`; };
  const ICO_RELOJ = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const dibujar = () => {
    const u = usuario(); if (!u) { cont.innerHTML = '<section class="nws-access-permissions ish-perms ish-entrega ish-pf"><div class="ish-pf-vacio"><b>No encontramos al usuario</b><span><a href="#" data-raiz>Volver a la lista</a></span></div></section>'; return; }
    const r = ROLES[u.perfil], e = estadoU(u), pend = porAtender(u), edita = puede('editar'), inact = puede('inhabilitar');
    const propio = Object.values(u.propios || {}).map(nombreTipo)[0], hayEquipo = u.perfil === 'gestor' || u.perfil === 'operador';
    if (hayEquipo && S.sec === 'gestion') S.sec = 'perfil';
    const grupo = u.perfil === 'externo' ? ['Registros', 'Como operador externo'] : u.perfil === 'validador' ? ['Validaciones', 'Como validador'] : u.perfil === 'operador' ? ['Usuarios', 'Como operador de acreditaciones'] : ['Equipo', 'Como gestor'];
    const cuerpo = S.sec === 'perfil' ? `<div class="ish-pf-bloque"><div class="ish-pf-bloque__h"><h3>Datos y acceso</h3>${edita && !S.edit ? btn('mute', 'data-editar data-key="editar"', `<span class="ish-pf-bi">${SVG.editar}Editar</span>`) : ''}</div>${datos(u)}</div><div class="ish-pf-bloque"><div class="ish-pf-bloque__h"><h3>Permisos</h3></div>${permisos(u)}</div>${S.edit ? `<div class="ish-pf-edbar">${btn('quiet', 'data-cancelar-ed data-key="canced"', 'Cancelar', 'large')}${btn('loud', 'data-guardar-ed data-key="guaed"', 'Guardar cambios', 'large')}</div>` : ''}`
      : S.sec === 'gestion' && !hayEquipo ? `<div class="ish-pf-bloque"><div class="ish-pf-bloque__h"><h3>${u.perfil === 'externo' ? 'Registros' : hayEquipo ? 'Su equipo' : 'Validaciones'}</h3>${u.perfil === 'externo' && regsDe(u).length ? btn('mute', 'data-descargar data-key="descargar"', `<span class="ish-pf-bi">${SVG.descarga}Descargar</span>`) : ''}</div>${hayEquipo ? '<p class="nwt-smalltext-font-regular ish-cert-sub ish-pf-nota">Abre a cada persona para ver su gestión y hacer lo mismo que ella: revisar documentos, aprobar y mandar a acreditar.</p>' : ''}${gestion(u)}</div>`
        : `<div class="ish-pf-bloque"><div class="ish-pf-bloque__h"><h3>Historial</h3></div>${historial(u)}</div>`;
    cont.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega ish-pf">` +
      `<div class="ish-pf-nav0">${migas(u)}<a href="#" class="ish-atras" data-lista data-key="lista2">${SVG.atras}Volver a la lista</a></div>` +
      `<div class="ish-pf-top"><div class="ish-pf-head"><span class="ish-pf-av" style="background:${r[1]};color:${r[2]}" aria-hidden="true">${esc(iniciales(u.nombre))}</span><div class="ish-pf-id"><h1>${esc(u.nombre)}</h1><div class="ish-pf-roles"><span class="ish-pf-rol">${esc(r[0])}</span>${propio ? `<span class="ish-pf-rol ish-pf-rol--t">${esc(propio)}</span>` : ''}${badge(e, temaU(e))}</div></div>` +
      `<div class="ish-pf-acc"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span>${inact ? btn('loud', 'data-estado data-key="estado"', u.activo ? 'Inactivar' : 'Activar') : ''}</div></div>` +
      `<div class="ish-pf-strip"><div><span>Evento</span><b>${esc(u.eventos ? evNombre() : 'Todos los eventos')}</b></div><div><span>Vigencia</span><b>${u.desde || u.hasta ? `${fmt(u.desde)} – ${fmt(u.hasta)}` : 'Sin vencimiento'}</b></div><div><span>Correo</span><b>${esc(u.correo)}</b></div></div></div>` +
      `<div class="ish-pf-body"><aside class="ish-pf-nav" aria-label="Secciones del perfil"><button type="button" class="${S.sec === 'perfil' ? 'on' : ''}" data-sec="perfil" data-key="sec-perfil">${SVG.perfil}<span>Perfil</span></button>${hayEquipo ? '' : `<div class="ish-pf-gr">${esc(grupo[1])}</div><button type="button" class="${S.sec === 'gestion' ? 'on' : ''}" data-sec="gestion" data-key="sec-gestion">${SVG.gestion}<span>${esc(grupo[0])}</span>${pend ? `<em>${pend} por atender</em>` : ''}</button>`}<div class="ish-pf-gr">Otras cosas</div><button type="button" class="${S.sec === 'historial' ? 'on' : ''}" data-sec="historial" data-key="sec-historial">${ICO_RELOJ}<span>Historial</span></button></aside>` +
      `<div class="ish-pf-main nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="ish-pf-pan">${cuerpo}</div></div></div></section>`;
  };
  const cerrarM = () => { if (modalEl) { modalEl.remove(); modalEl = null; } };
  const confirmarEstado = () => {
    const u = usuario(); if (!u) return;
    modalEl = document.createElement('div'); modalEl.id = 'ish-modal-perfil';
    modalEl.innerHTML = modalBase(`<div class="ish-conf-w"><p class="ish-conf">${u.activo ? `Vas a inactivar a <b>${esc(u.nombre)}</b>.` : `Vas a activar a <b>${esc(u.nombre)}</b>.`}</p><p class="ish-conf ish-conf--sub">${u.activo ? 'Perderá el acceso a la plataforma. Podrás reactivarlo cuando quieras.' : 'Recuperará el acceso a la plataforma.'}</p></div>`, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-confirma', u.activo ? 'Sí, inactivar' : 'Sí, activar', 'large'), u.activo ? 'Inactivar usuario' : 'Activar usuario');
    document.body.append(modalEl); modalEl.querySelector('[data-confirma]').focus();
  };
  const valida = () => {
    const f = S.f, e = {};
    if (!f.nombre.trim()) e.nombre = 'Escribe el nombre.';
    if (!String(f.doc || '').trim()) e.doc = 'Escribe el número de documento.'; else if (!/^[A-Za-z0-9]{4,20}$/.test(String(f.doc).trim())) e.doc = 'Solo letras y números, entre 4 y 20 caracteres.';
    if (!f.correo.trim()) e.correo = 'Escribe el correo.'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim())) e.correo = 'Escribe un correo válido.';
    if (f.desde && f.hasta && f.hasta < f.desde) e.hasta = 'El cierre no puede ser antes del inicio.';
    S.err = e; return !Object.keys(e).length;
  };
  const guardarEd = () => {
    if (!valida()) { dibujar(); const p = cont.querySelector('.ish-err'); const c = p && p.parentElement.querySelector('input'); if (c) c.focus(); return; }
    const d = leeU(), u = d.usuarios.find((x) => x.id === Number(window.__PERFIL_USR__)); if (!u) return;
    const vencido = u.hasta && u.hasta < hoy();
    Object.assign(u, { nombre: S.f.nombre.trim(), correo: S.f.correo.trim(), tipoDoc: S.f.tipoDoc || 'CC', doc: String(S.f.doc || '').trim(), desde: S.f.desde, hasta: S.f.hasta }); if (S.f.formulario !== undefined && u.perfil === 'externo') u.formulario = S.f.formulario;
    if (S.f.perm) { u.perm = u.perm || {}; u.perm.filas = u.perm.filas || {}; Object.keys(AREA_ACC).forEach((k) => { if (u.perfil === 'externo') return; u.perm.filas[k] = u.perm.filas[k] || {}; AREA_ACC[k].forEach((a) => { u.perm.filas[k][a] = !!(S.f.perm.filas[k] && S.f.perm.filas[k][a]); }); }); if (u.perfil === 'externo') { u.perm.ext = u.perm.ext || {}; Object.keys(EXT).forEach((k) => { u.perm.ext[k] = !!S.f.perm.ext[k]; }); } }
    if (vencido && (!u.hasta || u.hasta >= hoy())) u.activo = true;
    guardaU(d); window.dispatchEvent(new CustomEvent('acred-permisos')); S.edit = false; S.err = {}; dibujar(); aviso('Cambios guardados.');
  };
  const activo = () => cont && cont.dataset.id === 'perfilusuario';
  document.addEventListener('click', (e) => {
    const q = (s) => e.target.closest(s); let b;
    if (modalEl && modalEl.contains(e.target)) {
      if (q('[data-cerrar]')) return cerrarM();
      if (q('[data-confirma]')) { const d = leeU(), u = d.usuarios.find((x) => x.id === Number(window.__PERFIL_USR__)); if (u) { u.activo = !u.activo; if (u.activo && u.hasta && u.hasta < hoy()) { const x = new Date(); x.setDate(x.getDate() + 30); u.hasta = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; } guardaU(d); window.dispatchEvent(new CustomEvent('acred-permisos')); cerrarM(); dibujar(); aviso(u.activo ? 'Usuario activado.' : 'Usuario inactivado.'); } }
      return;
    }
    if (!activo() || !cont.contains(e.target)) return;
    if (q('[data-raiz]')) { e.preventDefault(); S.edit = false; S.pila = []; return irA('usuarios'); }
    if (q('[data-lista]')) { e.preventDefault(); S.edit = false; const p = S.pila.pop(); if (p) return window.ACRED_PERFIL.abrir(p.id, p.sec, null, true); return irA('usuarios'); }
    if ((b = q('[data-ir]'))) { const u = usuario(); return window.ACRED_PERFIL.abrir(Number(b.dataset.ir), 'gestion', { id: u.id, nombre: u.nombre, sec: S.sec }); }
    if (q('[data-descargar]')) { const u = usuario(), q2 = sinTildes(S.fq.trim()), fl = regsDe(u).filter((r) => (!S.fe || estadoReg(r) === S.fe) && (!S.fv || r.via === S.fv) && (!q2 || sinTildes(r.nombre + ' ' + r.doc).includes(q2)));
      const filas = [['Persona', 'Documento', 'Vía', 'Documentos aprobados', 'Estado', 'Registrado']].concat(fl.map((r) => [r.nombre, r.tipoDoc + ' ' + r.doc, r.via, `${r.docs.filter((d) => d.estado === 'APROBADO').length} de ${r.docs.length}`, REG_E[estadoReg(r)][0], r.creado]));
      const csv = '\ufeff' + filas.map((x) => x.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'registros-' + u.nombre.toLowerCase().replace(/\s+/g, '-') + '.csv'; document.body.append(a); a.click(); a.remove(); aviso('Descargaste ' + fl.length + (fl.length === 1 ? ' registro.' : ' registros.')); return; }
    if ((b = q('[data-pag]'))) { S.ph += b.dataset.pag === 'next' ? 1 : -1; return dibujar(); }
    if ((b = q('[data-kpi]'))) { S.fe = S.fe === b.dataset.kpi ? '' : b.dataset.kpi; return dibujar(); }
    if (q('[data-limpiar-f]')) { e.preventDefault(); S.fq = ''; S.fe = ''; S.fv = ''; return dibujar(); }
    if ((b = q('[data-sec]'))) { S.sec = b.dataset.sec; S.ph = 1; return dibujar(); }
    if (q('[data-editar]')) { const u = usuario(); S.edit = true; S.sec = 'perfil'; S.err = {}; S.f = { nombre: u.nombre, correo: u.correo, tipoDoc: u.tipoDoc || 'CC', doc: u.doc || '', desde: u.desde || '', hasta: u.hasta || '', formulario: u.formulario, perm: { filas: JSON.parse(JSON.stringify((u.perm && u.perm.filas) || {})), ext: JSON.parse(JSON.stringify((u.perm && u.perm.ext) || {})) } }; dibujar(); const c = cont.querySelector('[data-f="nombre"]'); if (c) c.focus(); return; }
    if (q('[data-cancelar-ed]')) { S.edit = false; S.err = {}; return dibujar(); }
    if (q('[data-guardar-ed]')) return guardarEd();
    if (q('[data-estado]')) return confirmarEstado();
    if (q('[data-abrir-regs]')) { const u = usuario(); return window.ACRED_EXTERNO.abrirDe(u.nombre); }
    if ((b = q('[data-abrir-reg]'))) { const u = usuario(); return window.ACRED_EXTERNO.abrirDe(u.nombre, b.dataset.abrirReg); }
  });
  document.addEventListener('input', (e) => { const t = e.target; if (activo() && S.edit && t.matches && t.matches('input[data-f]')) { S.f[t.dataset.f] = t.value; if (S.err[t.dataset.f]) { delete S.err[t.dataset.f]; const p = t.closest('.ish-pf-c'), m = p && p.querySelector('.ish-err'); if (m) m.remove(); const ib = t.closest('.nwt-input-box'); if (ib) ib.classList.remove('nwt-input-box--error'); } } });
  document.addEventListener('change', (e) => { const t = e.target; if (!activo() || !t.matches) return; if (S.edit && S.f && S.f.perm && t.matches('input[data-pp]')) { const [k, a] = t.dataset.pp.split(':'); S.f.perm.filas[k] = S.f.perm.filas[k] || {}; S.f.perm.filas[k][a] = t.checked; } if (S.edit && S.f && S.f.perm && t.matches('input[data-pe]')) S.f.perm.ext[t.dataset.pe] = t.checked; if (S.edit && t.matches('select[data-f]')) S.f[t.dataset.f] = t.value; if (t.matches('[data-fest]')) { S.fe = t.value; dibujar(); } if (t.matches('[data-fvia]')) { S.fv = t.value; dibujar(); } });
  document.addEventListener('input', (e) => { const t = e.target; if (activo() && t.matches && t.matches('input[data-fq]')) { S.fq = t.value; const p = t.selectionStart; dibujar(); const n = cont.querySelector('[data-fq]'); if (n) { n.focus(); n.setSelectionRange(p, p); } } });
  document.addEventListener('keydown', (e) => { if (modalEl && e.key === 'Escape') { e.stopPropagation(); cerrarM(); } });

  window.ACRED_PERFIL = { abrir: (id, sec, desde, atras) => { if (desde) S.pila.push(desde); else if (!atras) S.pila = []; window.__PERFIL_USR__ = id; S.sec = sec || 'perfil'; S.edit = false; S.err = {}; S.fq = ''; S.fe = ''; S.fv = ''; S.ph = 1; if (activo()) { window.scrollTo(0, 0); dibujar(); } else irA('perfilusuario'); } };
  window.ACRED_PANTALLAS = window.ACRED_PANTALLAS || {};
  const SKEL = '<section class="nws-access-permissions ish-perms ish-entrega ish-skel" aria-busy="true" aria-label="Cargando"><div class="ish-skel__t"></div><div class="ish-skel__s"></div><div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content">' + '<div class="ish-skel__f"></div>'.repeat(4) + '</div></div></div></section>';
  window.ACRED_PANTALLAS.perfilusuario = { global: true, render(el) { cont = el; S.aviso = ''; el.innerHTML = SKEL; setTimeout(() => { if (el.dataset.id === 'perfilusuario') dibujar(); }, 350); } };
})();
