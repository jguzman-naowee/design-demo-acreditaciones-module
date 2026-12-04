// Auditoría del evento (#auditoria, rol Gestor): reúne todo lo que se ha hecho en las demás vistas —acreditaciones y entregas de carnets,
// registros de los operadores externos, validaciones en puerta (concedidas y denegadas), certificados y usuarios— con quién lo hizo y cuándo.
// Se filtra por persona (nombre o documento), fuente, autor, fecha y por los datos del deportista (delegación, deporte, categoría, sexo);
// y se descarga un reporte general o el filtrado. Si los filtros dejan a una sola persona, arriba se resume su estado y sus validaciones.
(() => {
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };
  const p2 = (n) => String(n).padStart(2, '0');
  const sinT = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const EU = () => window.ACRED_EU, UI = () => window.ACRED_DATOS, FI = () => window.ACRED_FILTROS;
  const TAM = 10, DEPORTES = { ATL: 'Atletismo', BAL3: 'Baloncesto 3x3', NAT: 'Natación' };
  const dia = (d) => d.toLocaleDateString('en-CA');
  const fechaTxt = (d) => `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  // «dd/mm/aaaa hh:mm» (como guardan los lotes y los registros) o una fecha ISO.
  const parse = (t) => { const m = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?/.exec(String(t || '')); if (m) return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)); const d = new Date(t); return isNaN(d) ? null : d; };

  // ── Datos: todas las fuentes en una sola lista de movimientos ──────────────
  const reunir = () => {
    const out = [], ENT = window.ACRED_ENTREGA && window.ACRED_ENTREGA.datos ? window.ACRED_ENTREGA.datos() : lee('naowee.acreditaciones.entrega.v1', { personas: [], lotes: [] });
    const porId = {}, porDoc = {}, porNombre = {}; (ENT.personas || []).forEach((p) => { porId[p.id] = p; porDoc[p.doc] = p; porNombre[sinT(p.nombre)] = p; });
    const per = (p, nombre, doc) => (p ? { persona: p.nombre, doc: p.doc, pid: p.id, tipo: p.tipo || '', deleg: p.delegacion || '', deporte: p.deporte || '', cat: p.categoria || '', rama: p.rama || '' } : { persona: nombre || '', doc: doc || '', pid: '', tipo: '', deleg: '', deporte: '', cat: '', rama: '' });
    const push = (e) => { if (!e.d) return; out.push(Object.assign({ cls: 'op', resultado: '', detalle: '', lote: '', loteId: '', autor: '—' }, e)); };
    // Entrega: cada movimiento del lote y, por persona, la acreditación, el carnet entregado y la inactivación.
    (ENT.lotes || []).forEach((l) => {
      const lp = (l.personas || []).map((id) => porId[id]).filter(Boolean), traza = l.traza || [], buscar = (re) => traza.find((t) => re.test(t.txt || ''));
      traza.forEach((t) => push({ d: parse(t.cuando), fuente: 'Entrega', accion: t.txt, detalle: `${lp.length} ${lp.length === 1 ? 'acreditación' : 'acreditaciones'}`, lote: l.num, loteId: l.id, autor: t.quien, ...per(null) }));
      lp.forEach((p) => {
        push({ d: parse(l.cuando) || parse(l.iso), fuente: 'Acreditación', accion: 'Acreditación generada', detalle: '', lote: l.num, loteId: l.id, autor: l.por, ...per(p) });
        if (p.entregada) { const t = buscar(/entreg/i); push({ d: parse(t ? t.cuando : l.cuando), fuente: 'Entrega', accion: 'Carnet entregado', detalle: '', lote: l.num, loteId: l.id, autor: t ? t.quien : l.por, ...per(p) }); }
        if (p.inactiva) { const t = buscar(/inactiv/i); push({ d: parse(t ? t.cuando : l.cuando), fuente: 'Acreditación', accion: 'Acreditación inactivada', detalle: '', lote: l.num, loteId: l.id, autor: t ? t.quien : l.por, ...per(p) }); }
      });
    });
    // Validaciones en puerta.
    const V = window.ACRED_VALIDACIONES ? window.ACRED_VALIDACIONES.lee() : lee('naowee.acreditaciones.validaciones.v1', { items: [] });
    (V.items || []).forEach((x) => { const no = x.ok === false;
      push({ d: new Date(x.cuando), fuente: 'Validación', cls: no ? 'no' : 'ok', resultado: no ? 'Denegado' : 'Concedido', accion: no ? 'Validación no exitosa' : 'Validación exitosa', perm: x.permiso, etq: x.etiqueta || '', motivo: no ? (x.motivo || 'No se pudo validar') : '', vid: String(x.id).padStart(9, '0'), autor: x.validador, ...per(porId[x.personaId] || porNombre[sinT(x.nombre)], x.nombre) }); });
    // Registros de los operadores externos.
    ((lee('naowee.acreditaciones.externo.v1', { registros: [] }).registros) || []).forEach((r) => { const p = porDoc[r.doc];
      (r.traza || []).forEach((t) => push({ d: parse(t.cuando) || parse(r.creado), fuente: 'Registro', accion: t.txt, detalle: `Registrado por ${r.via || '—'}`, autor: t.quien, ...per(p, r.nombre, r.doc) })); });
    // Certificados de participación.
    const C = window.ACRED_CERT && window.ACRED_CERT.lee ? window.ACRED_CERT.lee() : null;
    ((C && C.batches) || []).forEach((b) => (b.traza || []).forEach((t) => push({ d: parse(t.cuando), fuente: 'Certificados', accion: t.txt, detalle: b.kind === 'INDIVIDUAL' ? 'Certificado individual' : `${DEPORTES[b.sport] || 'Deporte'} · ${b.total} ${b.total === 1 ? 'certificado' : 'certificados'}`, autor: t.quien, ...per(b.kind === 'INDIVIDUAL' ? porNombre[sinT(b.nombre)] : null, b.kind === 'INDIVIDUAL' ? b.nombre : '') })));
    // Usuarios de la plataforma.
    ((lee('naowee.acreditaciones.usuarios.v4', { usuarios: [] }).usuarios) || []).forEach((u) => push({ d: parse(u.creado), fuente: 'Usuarios', accion: 'Usuario creado', detalle: `Perfil ${u.perfil || '—'}`, ...per(null, u.nombre, u.doc) }));
    // Casos de ejemplo para la demo: el recorrido de dos deportistas de fútbol prejuvenil masculino de Atlántico y movimientos de otras fuentes.
    const h = (n) => new Date(Date.now() - n * 3600000), P = (n, doc, d, dp, c, r, t) => ({ persona: n, doc, pid: '', tipo: t || 'Deportista', deleg: d, deporte: dp, cat: c, rama: r }), A = P('Andrés Felipe Pacheco Rojas', '1043112233', 'Atlántico', 'Fútbol', 'Prejuvenil', 'Masculino'), J = P('Julián Esteban Cantillo Vega', '1043112240', 'Atlántico', 'Fútbol', 'Prejuvenil', 'Masculino'), M = P('Mateo Alejandro Zuluaga', '1007445512', 'Antioquia', 'Fútbol', 'Prejuvenil', 'Masculino'), K = P('Sara Valentina Ospino', '1043998871', 'Atlántico', 'Fútbol', 'Prejuvenil', 'Femenino');
    const V2 = (d, pr, perm, etq, ok, motivo, vid, autor) => push({ d, fuente: 'Validación', cls: ok ? 'ok' : 'no', resultado: ok ? 'Concedido' : 'Denegado', accion: ok ? 'Validación exitosa' : 'Validación no exitosa', perm, etq, motivo: ok ? '' : motivo, vid, autor, ...pr });
    push({ d: h(120), fuente: 'Registro', accion: 'Registro recibido', detalle: 'Registrado por Operador externo', autor: 'Carolina Duarte Silva', ...A });
    push({ d: h(100), fuente: 'Acreditación', accion: 'Acreditación generada', detalle: '', lote: 322, loteId: 'l322', autor: 'Danna Arrieta', ...A });
    push({ d: h(100), fuente: 'Acreditación', accion: 'Acreditación generada', detalle: '', lote: 322, loteId: 'l322', autor: 'Danna Arrieta', ...J });
    push({ d: h(98), fuente: 'Entrega', accion: 'Carnet entregado', detalle: '', lote: 322, loteId: 'l322', autor: 'Jorge Guzman', ...A });
    V2(h(30), A, 'Acceso', 'Escenarios', true, '', '000000101', 'Carlos Fernando Ruiz');
    V2(h(27), A, 'Alimentación', 'Desayuno', true, '', '000000102', 'Lucía Reyes Torres');
    V2(h(26), A, 'Alimentación', 'Desayuno', false, 'Tope alcanzado: 1 por día', '000000103', 'Lucía Reyes Torres');
    V2(h(5), A, 'Hospedaje', 'Noche 2', false, 'Fuera de fecha', '000000104', 'Esteban Mora');
    V2(h(29), J, 'Acceso', 'Escenarios', false, 'Carnet sin entregar', '000000105', 'Carlos Fernando Ruiz');
    push({ d: h(24), fuente: 'Acreditación', accion: 'Acreditación inactivada', detalle: 'Retiro de la delegación', lote: 322, loteId: 'l322', autor: 'Danna Arrieta', ...J });
    V2(h(3), J, 'Acceso', 'Escenarios', false, 'Acreditación inactiva', '000000106', 'Esteban Mora');
    V2(h(8), M, 'Alimentación', 'Almuerzo', true, '', '000000107', 'Lucía Reyes Torres');
    V2(h(7), K, 'Transporte', 'Ruta 3', false, 'Fuera de fecha', '000000108', 'Esteban Mora');
    push({ d: h(60), fuente: 'Certificados', accion: 'Generó el lote', detalle: 'Fútbol · 2 certificados', autor: 'Jorge Guzman', ...P('', '', 'Atlántico', 'Fútbol', 'Prejuvenil', 'Masculino') });
    push({ d: h(150), fuente: 'Usuarios', accion: 'Usuario creado', detalle: 'Perfil Validador', autor: 'Danna Arrieta', ...P('Esteban Mora', '1098765432', '', '', '', '', 'Validador') });
    out.sort((a, b) => b.d - a.d);
    return { eventos: out, personas: ENT.personas || [], lotes: ENT.lotes || [] };
  };

  // ── Estado de la pantalla ──────────────────────────────────────────────────
  const F = { q: '', fu: '', au: '', rs: '', de: '', dp: '', ca: '', ra: '', desde: '', hasta: '', fil: false, cal: false, cm: '', cv: 'days', rep: false, pag: 1 };
  const LISTAS = [['fu', 'Fuente', 'fuente'], ['au', 'Autor', 'autor'], ['rs', 'Resultado', 'resultado'], ['de', 'Delegación', 'deleg'], ['dp', 'Deporte', 'deporte'], ['ca', 'Categoría', 'cat'], ['ra', 'Sexo', 'rama']];
  let cont = null, D = null;
  const pasa = (x) => { const q = sinT(F.q.trim()); const dd = dia(x.d);
    return (!q || sinT(x.persona).includes(q) || sinT(x.doc).includes(q) || sinT(x.detalle).includes(q) || sinT(x.accion).includes(q) || sinT(x.perm).includes(q)) &&
      LISTAS.every(([k, , campo]) => !F[k] || x[campo] === F[k]) && (!F.desde || (dd >= F.desde && dd <= (F.hasta || F.desde))); };
  const hayFiltro = () => !!(F.q.trim() || LISTAS.some(([k]) => F[k]) || F.desde || F.hasta);
  const opciones = (campo) => [...new Set(D.eventos.map((x) => x[campo]).filter((v) => v && v !== '—'))].sort((a, b) => String(a).localeCompare(String(b), 'es'));

  // ── Fecha: un solo campo con date picker del SDK que permite elegir un rango ───
  const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'], SEM = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const isoD = (y, m, d) => { const x = new Date(y, m, d); return `${x.getFullYear()}-${p2(x.getMonth() + 1)}-${p2(x.getDate())}`; };
  const corto = (i) => { const d = new Date(i + 'T00:00:00'); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3).toLowerCase()} ${d.getFullYear()}`; };
  const etqFecha = () => (!F.desde ? 'Todas' : !F.hasta || F.hasta === F.desde ? corto(F.desde) : `${corto(F.desde)} – ${corto(F.hasta)}`);
  const calendario = () => { const m0 = new Date(F.cm + 'T00:00:00'), y = m0.getFullYear(), m = m0.getMonth(), con = new Set(D.eventos.map((x) => dia(x.d))), hoy = dia(new Date()), v = F.cv, hi = F.hasta || F.desde;
    const titulo = v === 'years' ? `${y}` : `${MESES[m]} de ${y}`, ini0 = y - (y % 4) - 4; let cuerpo = '';
    if (v === 'months') cuerpo = `<div class="nwt-date-picker__grid-select">${MESES.map((t, i) => `<button type="button" class="nwt-date-picker__item${i === m ? ' nwt-date-picker__item--selected' : ''}" data-au-m="${i}">${t.slice(0, 3)}</button>`).join('')}</div>`;
    else if (v === 'years') cuerpo = `<div class="nwt-date-picker__grid-select">${Array.from({ length: 12 }, (_, i) => ini0 + i).map((t) => `<button type="button" class="nwt-date-picker__item${t === y ? ' nwt-date-picker__item--selected' : ''}" data-au-y="${t}">${t}</button>`).join('')}</div>`;
    else { const off = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), c = [];
      for (let i = 0; i < 42; i++) { const d = i - off + 1, otro = d < 1 || d > n, f = isoD(y, m, d), ext = f === F.desde || f === hi, rg = F.desde && f > F.desde && f < hi;
        c.push(`<button type="button" class="nwt-date-picker__day${otro ? ' nwt-date-picker__day--other-month' : ''}${f === hoy ? ' nwt-date-picker__day--today' : ''}${!otro && ext ? ' nwt-date-picker__day--selected' : ''}${!otro && rg ? ' ish-au-rg' : ''}"${otro ? ' tabindex="-1"' : ` data-au-dia="${f}"`}><span class="nwt-date-picker__day-number">${new Date(y, m, d).getDate()}</span>${!otro && con.has(f) ? '<span class="nwt-date-picker__day-content"><i class="ish-dpt"></i></span>' : ''}</button>`); }
      cuerpo = `<div class="nwt-date-picker__content"><div class="nwt-date-picker__week">${SEM.map((t) => `<span class="nwt-date-picker__weekday">${t}</span>`).join('')}</div>${[0, 1, 2, 3, 4, 5].map((w) => `<div class="nwt-date-picker__week">${c.slice(w * 7, w * 7 + 7).join('')}</div>`).join('')}</div>`; }
    return `<div class="ish-au-cal${F.calNew ? ' ish-au-cal--in' : ''}"><div class="ish-dpm"><div class="nwt-date-picker"><div class="nwt-date-picker__header"><button type="button" class="nwt-date-picker__month-selector" data-au-vista aria-label="Cambiar vista"><span class="nwt-date-picker__month">${titulo}</span><span class="nwt-date-picker__month-chevron" aria-hidden="true">${v === 'days' ? '▾' : '▴'}</span></button>` +
      (v !== 'months' ? '<div class="nwt-date-picker__controls"><button type="button" class="nwt-date-picker__nav" data-au-mes="-1" aria-label="Anterior">‹</button><button type="button" class="nwt-date-picker__nav" data-au-mes="1" aria-label="Siguiente">›</button></div>' : '') + `</div>${cuerpo}</div>` +
      `<div class="ish-cal-r">${[['', 'Todas'], ['0', 'Hoy'], ['7', '7 días'], ['30', '30 días']].map(([k, t]) => `<button type="button" class="ish-cal-q" data-au-pre="${k}">${t}</button>`).join('')}</div></div></div>`; };

  // ── Reporte ────────────────────────────────────────────────────────────────
  const detTxt = (x) => (x.perm ? `${x.perm}${x.etq ? ' · ' + x.etq : ''}${x.motivo ? ' · ' + x.motivo : ''} · ID ${x.vid}` : x.detalle);
  const descarga = (filtrado) => {
    const lista = D.eventos.filter((x) => (filtrado ? pasa(x) : true)), cab = ['Fecha y hora', 'Fuente', 'Acción', 'Resultado', 'Lote', 'Detalle', 'Persona', 'Documento', 'Tipo de acreditado', 'Delegación', 'Deporte', 'Categoría', 'Sexo', 'Autor'];
    const fila = (x) => [fechaTxt(x.d), x.fuente, x.accion, x.resultado, x.lote, detTxt(x), x.persona, x.doc, x.tipo, x.deleg, x.deporte, x.cat, x.rama, x.autor];
    const csv = '﻿' + [cab].concat(lista.map(fila)).map((r) => r.map((c) => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = filtrado ? 'auditoria-filtrada.csv' : 'auditoria-general.csv'; document.body.append(a); a.click(); a.remove();
  };

  // ── Vista ──────────────────────────────────────────────────────────────────
  const TEMA = { 'Acreditación': 'informative', Entrega: 'positive', 'Validación': 'informative', Registro: 'neutral', Certificados: 'neutral', Usuarios: 'neutral' };
  const dibujar = () => { if (!cont || !EU() || !FI()) return; const { esc: e2, th, td, tabla, buscador, select } = EU(), ui = UI();
    const foco = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-au-q]'), cur = foco ? document.activeElement.selectionStart : 0;
    D = D || reunir();
    const fl = D.eventos.filter(pasa), pags = Math.max(1, Math.ceil(fl.length / TAM)); if (F.pag > pags) F.pag = pags; const pg = fl.slice((F.pag - 1) * TAM, F.pag * TAM);
    // Sin filtros las tarjetas muestran el evento completo (cifras de ejemplo que suman a los movimientos de la tabla); con filtros, lo que se ve en la tabla.
    const BASE = hayFiltro() ? { g: 0, e: 0, i: 0, v: 0, d: 0 } : { g: 1278, e: 1014, i: 37, v: 8456, d: 556 };
    const n = (f) => fl.filter(f).length, gen = BASE.g + n((x) => x.accion === 'Acreditación generada'), ent = BASE.e + n((x) => x.accion === 'Carnet entregado'), ina = BASE.i + n((x) => x.accion === 'Acreditación inactivada'), vok = BASE.v + n((x) => x.cls === 'ok'), vno = BASE.d + n((x) => x.cls === 'no'), pc = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0), nf = (v) => v.toLocaleString('es-CO');
    const sv = (d) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const IC = { gen: sv('<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="2.5"/><path d="M8 17c.8-2 2.2-3 4-3s3.2 1 4 3"/>'), ent: sv('<path d="M5 12.5l4.5 4.5L19 7.5"/>'), ina: sv('<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>'), val: sv('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>') };
    const kpi = (cl, t, ic, v, sub) => `<div class="nwt-card ish-au-k" nwt-variant="quiet" nwt-size="small"><div class="nwt-card__body"><div class="nwt-card__content"><div class="ish-au-k__h"><span class="nwt-smalltext-font-medium">${t}</span><i class="ish-au-k__i ish-au-k__i--${cl}">${IC[ic]}</i></div><b class="nwt-h3-font-bold ish-au-k__n">${nf(v)}</b>${sub}</div></div></div>`;
    const pill = (a, t) => `<div class="ish-au-k__s"><span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="positive" nwt-size="small" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${a}%</div></div></span><span class="nwt-smalltext-font-regular">${t}</span></div>`;
    const txt = (t) => `<div class="ish-au-k__s"><span class="nwt-smalltext-font-regular">${t}</span></div>`;
    const kpis = `<div class="ish-au-ks">${kpi('azul', 'Generadas', 'gen', gen, txt('Acreditaciones en total'))}${kpi('verde', 'Entregadas', 'ent', ent, pill(pc(ent, gen), `de ${nf(gen)} generadas`))}${kpi('rojo', 'Inactivas', 'ina', ina, pill(pc(ina, gen), `de ${nf(gen)} generadas`))}${kpi('naranja', 'Validaciones exitosas', 'val', vok, txt(`${pc(vok, vok + vno)}% y ${nf(vno)} denegadas`))}</div>`;
    const sels = LISTAS.map(([k, t, campo]) => { const ops = opciones(campo); return ops.length ? `<div class="ish-fil__s">${select(`data-au-f="${k}"`, `au-${k}`, F[k], [['', `${t}: Todos`]].concat(ops.map((o) => [o, o])), `Filtrar por ${t}`)}</div>` : ''; }).join('');
    const fecha = `<div class="ish-fil__s ish-au-fecha"><div class="nwt-dropdown ish-sel"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><button type="button" class="ish-sel__in ish-au-fb" data-au-cal aria-haspopup="dialog" aria-expanded="${F.cal}">Fecha: ${e2(etqFecha())}</button><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div>${F.cal ? calendario() : ''}</div>`;
    const nAct = (F.q.trim() ? 1 : 0) + LISTAS.filter(([k]) => F[k]).length + (F.desde ? 1 : 0), nPan = nAct - (F.q.trim() ? 1 : 0);
    const barra = `<div class="ish-fil ish-au-fil"><div class="ish-fil__q">${buscador('Buscar por nombre o documento', 'data-au-q', F.q, 'Buscar por nombre, documento o detalle')}</div>` +
      `<button type="button" class="nwt-button" nwt-variant="mute" nwt-size="medium" data-au-fil aria-expanded="${F.fil}" aria-controls="au-pan"><span class="nwt-button__content"><div class="nwt-icon nwt-button__icon"><i class="naotech-icon-filter"></i></div>Filtros${nPan ? ` (${nPan})` : ''}<div class="nwt-icon nwt-button__icon ish-au-fchev${F.fil ? ' on' : ''}"><i class="naotech-icon-chevron-down"></i></div></span></button>` +
      (hayFiltro() ? '<button type="button" class="nwt-button" nwt-variant="mute" nwt-size="medium" data-au-quitar><span class="nwt-button__content">Limpiar</span></button>' : '') +
      `<div class="ish-au-pan${F.fil ? ' open' : ''}" id="au-pan"><div class="ish-au-pan__in"><div class="ish-fil__panel">${sels}${fecha}</div></div></div></div>`;
    const menuRep = F.rep ? `<div class="ish-au-menu ish-vf-menu ish-vf-menu--in" role="menu"><button type="button" role="menuitem" data-au-dl="todo"><b>Reporte general</b><small>${D.eventos.length} movimientos · todo el evento</small></button><button type="button" role="menuitem" data-au-dl="fil"${hayFiltro() ? '' : ' disabled'}><b>Reporte filtrado</b><small>${hayFiltro() ? `${fl.length} movimientos · con los filtros actuales` : 'Aplica algún filtro para usarlo'}</small></button></div>` : '';
    const bdg = (t, th2, sz) => `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${th2}" nwt-size="${sz || 'medium'}" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${e2(t)}</div></div></span>`;
    const detalle = (x) => (x.perm ? `<div class="ish-au-d"><b class="ish-au-cut" title="${e2(x.perm)}">${e2(x.perm)}</b>${x.etq ? `<small>${e2(x.etq)}</small>` : ''}${x.motivo ? `<span class="ish-au-mot">${e2(x.motivo)}</span>` : ''}<small>ID ${e2(x.vid)}</small></div>` : `<span class="nwt-smalltext-font-regular ish-au-cut" title="${e2(x.detalle || '')}">${e2(x.detalle || '—')}</span>`);
    const filas = pg.map((x) => `<tr class="nwt-datatable__record">` +
      td('nwt-width-xs-17-5', x.persona ? `<div class="ish-au-p"><span class="ish-au-cut" title="${e2(x.persona)}">${e2(x.persona)}</span><small class="ish-au-cut" title="${e2(x.doc)}${x.deleg ? ' · ' + e2(x.deleg) : ''}">${e2(x.doc)}${x.deleg ? ` · ${e2(x.deleg)}` : ''}</small></div>` : '—') +
      td('nwt-width-xs-12-5', bdg(x.fuente, TEMA[x.fuente] || 'neutral')) +
      td('nwt-width-xs-17-5', `<div class="ish-au-a"><span class="nwt-text-font-medium ish-au-cut" title="${e2(x.accion)}">${e2(x.accion)}</span>${x.resultado ? bdg(x.resultado, x.cls === 'ok' ? 'positive' : 'negative', 'small') : ''}</div>`) +
      td('nwt-width-xs-7-5', x.lote ? `<a href="#/lotesgen" class="ish-lnk" data-au-lote="${e2(x.loteId)}">${e2(x.lote)}</a>` : '—') +
      td('nwt-width-xs-17-5', detalle(x)) + td('nwt-width-xs-12-5', `<span class="ish-au-cut" title="${e2(x.autor)}">${e2(x.autor)}</span>`) +
      td('nwt-width-xs-15', `<div class="ish-au-f"><span>${e2(fechaTxt(x.d).slice(0, 10))}</span><small>${e2(fechaTxt(x.d).slice(11))}</small></div>`) + '</tr>').join('');
    cont.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega ish-au"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><span class="nwt-h5-font-bold">Auditoría del evento</span><small class="nwt-smalltext-font-regular">Todo lo que pasó: acreditaciones, entregas, registros, validaciones y certificados, con quién lo hizo y cuándo.</small></div>` +
      `<div class="nws-access-permissions__actions"><div class="ish-au-rep"><button type="button" class="nwt-button" nwt-variant="loud" nwt-size="medium" data-au-rep aria-haspopup="menu" aria-expanded="${F.rep}"><span class="nwt-button__content"><div class="nwt-icon nwt-button__icon"><i class="naotech-icon-download"></i></div>Descargar reporte</span></button>${menuRep}</div></div></div>` + kpis +
      `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content">${barra}` +
      (pg.length ? tabla(th('nwt-width-xs-17-5', 'Persona') + th('nwt-width-xs-12-5', 'Fuente') + th('nwt-width-xs-17-5', 'Acción') + th('nwt-width-xs-7-5', 'Lote') + th('nwt-width-xs-17-5', 'Detalle') + th('nwt-width-xs-12-5', 'Autor') + th('nwt-width-xs-15', 'Fecha y hora'), filas) + ui.paginador(F.pag, pags) : ui.vacioHTML(hayFiltro(), 'Aún no hay movimientos.', 'Ningún movimiento coincide con los filtros.')) +
      '</div></div></div></section>';
    F.calNew = false;
    if (foco) { const i = cont.querySelector('[data-au-q]'); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(cur, cur); } }
  };

  // ── Eventos ────────────────────────────────────────────────────────────────
  document.addEventListener('click', (e) => { if (!cont || cont.dataset.id !== 'auditoria' || !cont.contains(e.target)) return; const q = (x) => e.target.closest(x); let b;
    if (q('[data-au-fil]')) { F.fil = !F.fil; const pn = cont.querySelector('.ish-au-pan'), bt = q('[data-au-fil]'); if (pn) pn.classList.toggle('open', F.fil); bt.setAttribute('aria-expanded', F.fil); const ch = bt.querySelector('.ish-au-fchev'); if (ch) ch.classList.toggle('on', F.fil); if (!F.fil && F.cal) { F.cal = false; dibujar(); } return; }
    if ((b = q('[data-au-lote]'))) { e.preventDefault(); if (window.ACRED_ENTREGA && window.ACRED_ENTREGA.abrirLote) window.ACRED_ENTREGA.abrirLote(b.dataset.auLote); return; }
    if (F.rep && !q('.ish-au-rep')) { F.rep = false; dibujar(); }
    if (F.cal && !q('.ish-au-fecha')) { F.cal = false; dibujar(); }
    if (q('[data-au-cal]')) { F.cal = !F.cal; F.calNew = true; F.rep = false; F.cv = 'days'; if (F.cal && !F.cm) F.cm = (F.desde || dia(new Date())).slice(0, 8) + '01'; return dibujar(); }
    if ((b = q('[data-au-dia]'))) { const f = b.dataset.auDia; if (!F.desde || F.hasta || f < F.desde) { F.desde = f; F.hasta = ''; } else { F.hasta = f; } F.pag = 1; return dibujar(); }
    if ((b = q('[data-au-pre]'))) { const k = b.dataset.auPre; if (!k) { F.desde = ''; F.hasta = ''; } else { const h = new Date(); F.hasta = dia(h); h.setDate(h.getDate() - (k === '0' ? 0 : Number(k) - 1)); F.desde = dia(h); } F.cal = false; F.pag = 1; return dibujar(); }
    if (q('[data-au-vista]')) { F.cv = F.cv === 'days' ? 'months' : F.cv === 'months' ? 'years' : 'days'; return dibujar(); }
    if ((b = q('[data-au-m]'))) { const d = new Date(F.cm + 'T00:00:00'); d.setMonth(Number(b.dataset.auM)); F.cm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; F.cv = 'days'; return dibujar(); }
    if ((b = q('[data-au-y]'))) { const d = new Date(F.cm + 'T00:00:00'); d.setFullYear(Number(b.dataset.auY)); F.cm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; F.cv = 'months'; return dibujar(); }
    if ((b = q('[data-au-mes]'))) { const d = new Date(F.cm + 'T00:00:00'), n = Number(b.dataset.auMes); if (F.cv === 'years') d.setFullYear(d.getFullYear() + 4 * n); else d.setMonth(d.getMonth() + n); F.cm = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-01`; return dibujar(); }
    if (q('[data-au-rep]')) { F.rep = !F.rep; return dibujar(); }
    if ((b = q('[data-au-dl]'))) { if (b.disabled) return; descarga(b.dataset.auDl === 'fil'); F.rep = false; return dibujar(); }
    if (q('[data-au-quitar]')) { F.q = ''; LISTAS.forEach(([k]) => { F[k] = ''; }); F.desde = ''; F.hasta = ''; F.cal = false; F.pag = 1; return dibujar(); }
    if ((b = q('[data-pag]'))) { F.pag += b.dataset.pag === 'next' ? 1 : -1; return dibujar(); }
  });
  // Al elegir el inicio del rango, los días hasta el que se señala se resaltan sin redibujar.
  const previa = (fin) => { if (!cont) return; cont.querySelectorAll('[data-au-dia]').forEach((b) => { const f = b.dataset.auDia, a = F.desde, z = fin || F.hasta || F.desde; b.classList.toggle('ish-au-rg', !!a && !!z && f > (a < z ? a : z) && f < (a < z ? z : a)); }); };
  document.addEventListener('mouseover', (e) => { if (!cont || cont.dataset.id !== 'auditoria' || !F.cal || !F.desde || F.hasta) return; const b = e.target.closest && e.target.closest('[data-au-dia]'); if (b) previa(b.dataset.auDia); });
  document.addEventListener('mouseout', (e) => { if (!cont || !F.cal || !e.target.closest || !e.target.closest('.ish-au-cal')) return; if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.ish-au-cal')) previa(''); });
  document.addEventListener('input', (e) => { if (!cont || cont.dataset.id !== 'auditoria' || !cont.contains(e.target) || !e.target.matches('[data-au-q]')) return; F.q = e.target.value; F.pag = 1; dibujar(); });
  document.addEventListener('change', (e) => { if (!cont || cont.dataset.id !== 'auditoria' || !cont.contains(e.target)) return; const t = e.target;
    if (t.matches('[data-au-f]')) { F[t.dataset.auF] = t.value; F.pag = 1; dibujar(); } });

  window.ACRED_PANTALLAS = window.ACRED_PANTALLAS || {};
  window.ACRED_PANTALLAS.auditoria = { render(el) { cont = el; D = null; F.rep = false; F.cal = false; F.fil = false; F.pag = 1; (UI() && UI().listo ? UI().listo() : Promise.resolve(null)).catch(() => null).then(() => { if (el.dataset.id === 'auditoria') dibujar(); }); } };
})();
