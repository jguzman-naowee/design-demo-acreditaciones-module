// Pantallas propias de Entrega: «Gestión de acreditables» (#habilitados) y «Lotes de carnets» (#lotesgen).
// Habilitados = personas con todo listo (la delegación llega de inscripción › promoción › documentación; el personal del evento, por
// operador externo, formulario o registro manual). Se agrupan: delegación + deporte + categoría + rama, o tipo + categoría. Cada
// grupo genera sus lotes («parte 1», «parte 2»…) a medida que llegan las personas. Todo queda con trazabilidad (quién y cuándo).
// Datos en localStorage `naowee.acreditaciones.entrega.v1`; permisos de la matriz de Usuarios (filas «nuevos» y «generar»).
(() => {
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sinTildes = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const UI = () => window.ACRED_DATOS;
  const KEY = 'naowee.acreditaciones.entrega.v1';
  const puede = (fila, a) => { const f = window.__ACRED_PERMISO__; return f ? !!f(fila, a) : true; };
  const quien = () => (window.__ACRED_PERSONA__ && window.__ACRED_PERSONA__()) || 'Gestor';
  const p2 = (n) => String(n).padStart(2, '0');
  const ahora = () => { const d = new Date(); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const hoyIso = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const ESTADOS = { DESCARGADO: ['Descargado', 'informative'], ENTREGADO: ['Entregado', 'positive'] };

  // ── Datos ──────────────────────────────────────────────────────────────────
  const semilla = () => {
    const D = (id, nombre, doc, d, dep, cat, rama, est, lote) => ({ id, origen: 'delegacion', tipo: 'Deportista', tipoDoc: 'CC', nombre, doc, delegacion: d, deporte: dep, categoria: cat, rama, catAcred: 'COC', via: 'Inscripción', estado: est || 'HABILITADO', lote: lote || null });
    const E = (id, nombre, doc, tipo, cat, via, est, lote) => ({ id, origen: 'evento', tipo, tipoDoc: 'CC', nombre, doc, catAcred: cat, via, estado: est || 'HABILITADO', lote: lote || null });
    const g1 = ['Magdalena', 'Baloncesto', 'Prejuvenil', 'Masculino'], g2 = ['Atlántico', 'Atletismo', 'Juvenil', 'Femenino'], g3 = ['Cauca', 'Natación', 'Juvenil', 'Masculino'];
    return {
      seq: 321,
      pendientes: { 'D|Magdalena|Baloncesto|Prejuvenil|Masculino': 9, 'D|Cauca|Natación|Juvenil|Masculino': 1 },
      personas: [
        D('p1', 'Santiago Pérez Mejía', '1004112001', ...g1), D('p2', 'Mateo Rodríguez Ariza', '1004112002', ...g1), D('p3', 'Samuel Ortega Cantillo', '1004112003', ...g1),
        D('p4', 'Valentina Pacheco Cure', '1002345101', ...g2), D('p5', 'Laura Daniela Barrios', '1002345102', ...g2), D('p6', 'María José Escorcia', '1002345103', ...g2), D('p7', 'Karen Sofía Polo', '1002345104', ...g2),
        D('p8', 'Isabella Charris Mendoza', '1002345105', ...g2, 'ACREDITADO', 'l320'), D('p9', 'Daniela Manotas Pérez', '1002345106', ...g2, 'ACREDITADO', 'l320'),
        D('p10', 'Juan David Ipia Chocué', '1006778201', ...g3), D('p11', 'Cristian Camilo Mosquera', '1006778202', ...g3), D('p12', 'Andrés Felipe Ulchur', '1006778203', ...g3), D('p13', 'Brayan Stiven Dagua', '1006778204', ...g3), D('p14', 'Jhon Alexander Tombé', '1006778205', ...g3),
        E('p15', 'Carolina Duarte Silva', '1020334401', 'Prensa', 'COJNJ', 'Operador externo'), E('p16', 'Felipe Rincón Mora', '1020334402', 'Prensa', 'COJNJ', 'Formulario'), E('p17', 'Natalia Ospina Vélez', '1020334403', 'Prensa', 'COJNJ', 'Formulario'), E('p18', 'Esteban Cuéllar Rey', '1020334404', 'Prensa', 'COJNJ', 'Registro manual'),
        E('p19', 'Marcela Vargas Uribe', '1020334405', 'Prensa', 'COJNJ', 'Operador externo', 'ACREDITADO', 'l319'), E('p20', 'Iván Dorado Salcedo', '1020334406', 'Prensa', 'COJNJ', 'Formulario', 'ACREDITADO', 'l319'),
        E('p21', 'Hernán Gaitán Pardo', '1030445501', 'Logística', 'COJNJ', 'Operador externo'), E('p22', 'Luz Marina Cifuentes', '1030445502', 'Logística', 'COJNJ', 'Operador externo'), E('p23', 'Óscar Iván Beltrán', '1030445503', 'Logística', 'COJNJ', 'Registro manual'),
        E('p24', 'Camila Andrea Torres', '1040556601', 'Voluntario', 'MINDEP', 'Formulario'), E('p25', 'Julián David Castaño', '1040556602', 'Voluntario', 'MINDEP', 'Formulario'), E('p26', 'Paula Andrea Quintero', '1040556603', 'Voluntario', 'MINDEP', 'Formulario')
      ],
      lotes: [
        { id: 'l320', num: 320, grupo: 'D|Atlántico|Atletismo|Juvenil|Femenino', parte: 1, personas: ['p8', 'p9'], estado: 'ENTREGADO', por: 'Danna Arrieta', cuando: '25/11/2026 15:20', iso: '2026-11-25', traza: [{ cuando: '25/11/2026 15:20', quien: 'Danna Arrieta', txt: 'Generó el lote' }, { cuando: '25/11/2026 15:20', quien: 'Danna Arrieta', txt: 'Descargó el lote' }, { cuando: '26/11/2026 09:05', quien: 'Jorge Guzman', txt: 'Marcó el lote como entregado' }] },
        { id: 'l319', num: 319, grupo: 'E|Prensa|COJNJ', parte: 1, personas: ['p19', 'p20'], estado: 'DESCARGADO', por: 'Jorge Guzman', cuando: '24/11/2026 11:42', iso: '2026-11-24', traza: [{ cuando: '24/11/2026 11:42', quien: 'Jorge Guzman', txt: 'Generó el lote' }, { cuando: '24/11/2026 11:42', quien: 'Jorge Guzman', txt: 'Descargó el lote' }] }
      ]
    };
  };
  // Las acreditaciones de un lote ya entregado cuentan como entregadas (datos guardados antes de existir ese estado).
  const conEstados = (d) => { d.personas.forEach((q) => { if (q.estado !== 'ACREDITADO') return; if (q.entregada === undefined) { const l = d.lotes.find((x) => x.id === q.lote); q.entregada = q.acr === 'ENTREGADA' || (!q.acr && !!l && l.estado === 'ENTREGADO'); } if (q.inactiva === undefined) q.inactiva = q.acr === 'INACTIVA'; delete q.acr; }); return d; };
  const lee = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) return conEstados(d); } catch (x) {} return conEstados(semilla()); };
  const guarda = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} };
  const clave = (p) => (p.origen === 'delegacion' ? ['D', p.delegacion, p.deporte, p.categoria, p.rama] : ['E', p.tipo, p.catAcred]).join('|');
  const etiqueta = (k) => { const a = k.split('|'); return a[0] === 'D' ? `${a[1]} · ${a[2]} · ${a[3]} · ${a[4]}` : `${a[1]} · ${a[2]}`; };
  const grupos = (d) => {
    const m = {};
    d.personas.forEach((p) => { const k = clave(p); (m[k] = m[k] || { k, habilitados: [], acreditados: 0 }); if (p.estado === 'HABILITADO') m[k].habilitados.push(p); else m[k].acreditados++; });
    return Object.values(m).map((g) => Object.assign(g, { pend: (d.pendientes && d.pendientes[g.k]) || 0, origen: g.k[0] === 'D' ? 'delegacion' : 'evento', partes: d.lotes.filter((l) => l.grupo === g.k).length }));
  };

  // ── Piezas comunes ─────────────────────────────────────────────────────────
  const CHK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const ico = (n, et, a) => `<span class="nwt-icon-button" nwt-variant="mute" nwt-size="medium"><button type="button" class="nwt-icon-button__content" aria-label="${esc(et)}" title="${esc(et)}" ${a}><div class="nwt-icon">${n === 'check' ? CHK : `<i class="naotech-icon-${n}"></i>`}</div></button></span>`;
  const btn = (v, a, t, tam) => `<button type="button" class="nwt-button" nwt-variant="${v}" nwt-size="${tam || 'medium'}" ${a}><span class="nwt-button__content">${t}</span></button>`;
  const badge = (st) => { const [t, th] = ESTADOS[st] || [st, 'neutral']; return `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${th}" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${esc(t)}</div></div></span>`; };
  const th = (c, t) => `<th class="nwt-datatable__title ${c}">${t}</th>`;
  const td = (c, h) => `<td class="nwt-datatable__cell ${c}">${h}</td>`;
  const tabla = (cab, filas) => `<div class="nwt-datatable"><div class="nwt-datatable__table"><table><thead class="nwt-datatable__head"><tr class="nwt-datatable__header">${cab}</tr></thead><tbody class="nwt-datatable__body">${filas}</tbody></table></div></div>`;
  const buscador = (ph, attr, val, et) => `<div class="ish-busca"><div class="nwt-searchbox"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><div class="nwt-searchbox__container"><div class="nwt-icon"><i class="naotech-icon-search"></i></div><input class="nwt-searchbox__input" placeholder="${ph}" type="text" value="${esc(val)}" ${attr} data-key="${attr.replace(/\W/g, '')}" aria-label="${et}"></div></div></div></div></div></div>`;
  const select = (attr, key, val, ops, et) => `<div class="nwt-dropdown ish-sel"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select class="ish-sel__in" ${attr} data-key="${key}" aria-label="${et}">${ops.map(([k, t]) => `<option value="${esc(k)}"${val === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div>`;
  const alerta = (th2, txt) => `<div class="nwt-alert nwt-alert--visible" nwt-theme="${th2}" nwt-variant="quiet" role="status"><div class="nwt-alert__content"><div class="nwt-alert__icon"><div class="nwt-icon"><i class="naotech-icon-${th2 === 'caution' ? 'caution' : 'info'}"></i></div></div><span class="nwt-alert__label">${esc(txt)}</span></div></div>`;
  // PDF mínimo en el navegador (una página por persona): en la demo no hay servidor que lo genere.
  const descargaPdf = (archivo, paginas) => {
    const t = (x) => String(x).replace(/[^\x20-\x7e]/g, '?').replace(/([()\\])/g, '\\$1');
    const obj = ['', '']; const kids = [];
    paginas.forEach((ls) => {
      const flujo = 'BT /F1 18 Tf 72 700 Td ' + ls.map((l, i) => `${i ? '0 -26 Td ' : ''}(${t(l)}) Tj`).join(' ') + ' ET';
      const n = obj.length + 1; kids.push(`${n} 0 R`);
      obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${n + 1} 0 R /Resources << /Font << /F1 FUENTE 0 R >> >> >>`, `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`);
    });
    obj[0] = '<< /Type /Catalog /Pages 2 0 R >>'; obj[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`; obj.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    let pdf = '%PDF-1.4\n'; const pos = [];
    obj.forEach((o, i) => { pos.push(pdf.length); pdf += `${i + 1} 0 obj\n${o.replace('FUENTE', obj.length)}\nendobj\n`; });
    const xr = pdf.length; pdf += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' })); a.download = archivo; document.body.append(a); a.click(); a.remove();
  };
  const pdfLote = (d, l) => descargaPdf(`lote-${l.num}.pdf`, l.personas.map((id) => d.personas.find((p) => p.id === id)).filter(Boolean).map((p) => ['Acreditacion', p.nombre, `${p.tipo} - ${p.catAcred}`, `Documento ${p.doc}`, etiqueta(clave(p)), `Lote ${l.num}`]));

  // ── Modal compartido ───────────────────────────────────────────────────────
  let modalEl = null, opener = null, M = null, ctx = null;
  const modalBase = (cuerpo, pie, titulo, ancho) => `<div class="nwt-modal nwt-modal--visible nws-accreditations-module nws-access-permission-modal ish-modal${ancho ? ' ish-modal--ancho' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo || 'Aviso')}"><div class="nwt-modal__content"><div class="nwt-modal__header"><div class="nwt-modal__header__description">${titulo ? `<span class="ish-modal__t">${esc(titulo)}</span>` : ''}</div><span class="nwt-modal__close" role="button" tabindex="0" aria-label="Cerrar" data-cerrar><div class="nwt-icon"><i class="naotech-icon-close"></i></div></span></div><div class="nwt-modal__component"><div class="nws-access-permission-modal__body">${cuerpo}</div><footer class="nws-access-permission-modal__footer ish-modal__footer">${pie}</footer></div></div><div class="nwt-modal__backdrop" data-cerrar></div></div>`;
  const montar = (html, foco) => {
    const rep = !!modalEl; if (modalEl) modalEl.remove();
    modalEl = document.createElement('div'); modalEl.id = 'ish-modal-entrega'; modalEl.innerHTML = html; if (rep) modalEl.classList.add("ish-remonta");
    modalEl.querySelectorAll('[data-err]').forEach((p) => { const pe = p.previousElementSibling; if (pe) { const ib = pe.matches('.nwt-input-box') ? pe : pe.querySelector('.nwt-input-box'); if (ib) ib.classList.add('nwt-input-box--error'); } });
    document.body.append(modalEl);
    const e = foco && modalEl.querySelector(`[data-key="${foco}"]`); (e || modalEl.querySelector('input,select,button')).focus();
  };
  const cerrar = () => { if (modalEl) { modalEl.remove(); modalEl = null; } M = null; if (opener && document.contains(opener)) opener.focus(); if (S.pend) { const id = S.pend; S.pend = null; muestra(id); } };

  // ── Gestión de acreditables ────────────────────────────────────────────────
  const F0 = () => ({ q: '', origen: '', tipo: '', deleg: '', dep: '', cat: '', rama: '', est: '', ent: '' });
  // Cada acreditación ya generada tiene dos cosas independientes: si está Activa o Inactiva (su validez) y si ya fue Entregada (se le dio el carnet).
  // Entregada no reemplaza a Activa: una acreditación entregada sigue activa hasta que se inactive.
  const inactiva = (p) => !!p.inactiva, entregada = (p) => !!p.entregada;
  const S = { fv: { g: false, a: false }, f: F0(), fa: F0(), col: {}, sel: {}, aviso: '', det: '', dt: 'acred', zoom: 100, dq: '', lq: '', lfd: '', lfh: '', pag: 1, pagA: 1, selA: {}, menuA: false, sp: '', pend: null, resalta: '' };
  let cont = null, cont2 = null, cont3 = null, tAv = null;
  // Filtros específicos (los mismos en «Gestión» y en «Lista de acreditados»): buscador por nombre, documento o correo, más listas.
  const CAMPOS = [['origen', 'Origen', (p) => (p.origen === 'delegacion' ? 'Delegación' : 'Personal del evento')], ['tipo', 'Tipo', (p) => p.tipo], ['deleg', 'Delegación', (p) => p.delegacion], ['dep', 'Deporte', (p) => p.deporte], ['cat', 'Categoría', (p) => p.categoria], ['rama', 'Sexo', (p) => p.rama], ['est', 'Estado', (p) => (p.estado === 'ACREDITADO' ? (inactiva(p) ? 'Inactiva' : 'Activa') : undefined)], ['ent', 'Entrega', (p) => (p.estado === 'ACREDITADO' ? (entregada(p) ? 'Entregada' : 'Por entregar') : undefined)]];
  const coincide = (p, f) => { const q = sinTildes(f.q.trim()); if (q && !sinTildes([p.nombre, p.doc, p.tipoDoc + p.doc, p.tipoDoc + ' ' + p.doc, p.correo || ''].join(' ')).includes(q)) return false; return CAMPOS.every(([k, , g]) => !f[k] || g(p) === f[k]); };
  const hayFiltro = (f) => !!f.q.trim() || CAMPOS.some(([k]) => f[k]);
  const nFil = (f) => CAMPOS.filter(([k]) => f[k]).length;
  const barra = (ns, f, lista) => `<div class="ish-fil"><div class="ish-fil__q">${buscador('Buscar por nombre, documento o correo', `data-fq="${ns}"`, f.q, 'Buscar')}</div>` +
    (hayFiltro(f) ? `<button type="button" class="nwt-button" nwt-variant="mute" nwt-size="medium" data-limpiar-f="${ns}"><span class="nwt-button__content">Limpiar</span></button>` : '') +
    `<div class="ish-fil__panel">` + CAMPOS.map(([k, t, g]) => { const ops = [...new Set(lista.map(g).filter(Boolean))].sort(); return ops.length ? `<div class="ish-fil__s">${select(`data-fil="${ns}:${k}"`, `fil-${ns}-${k}`, f[k], [['', `${t}: Todos`]].concat(ops.map((o) => [o, o])), `Filtrar por ${t}`)}</div>` : ''; }).join('') + '</div></div>';
  const aviso = () => { clearTimeout(tAv); if (S.aviso) tAv = setTimeout(() => { S.aviso = ''; document.querySelectorAll('.ish-entrega .ish-guardado').forEach((e) => { e.textContent = ''; }); }, 4000); };
  const catPill = (sg) => { const c = window.ACRED_CATS && window.ACRED_CATS.porSiglas(sg); return c ? `<span class="ish-catp" style="background:${esc(c.color)}" title="${esc(c.nombre)}">${esc(sg)}</span>` : esc(sg); };
  const dibujarG = () => {
    if (!cont) return; aviso();
    const foco = document.activeElement && cont.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const d = lee(), gsAll = grupos(d), todos = d.personas.filter((p) => p.estado === 'HABILITADO'), act = hayFiltro(S.f);
    const gs = gsAll.map((g) => Object.assign(g, { vis: g.habilitados.filter((p) => coincide(p, S.f)) })).filter((g) => (act ? g.vis.length : g.habilitados.length || g.pend));
    const crea = puede('generar', 'crear'), nuevos = puede('nuevos', 'crear');
    const filaP = (g, p) => `<tr class="nwt-datatable__record${S.resalta === p.id ? ' ish-flash' : ''}" data-fila="${p.id}">${td('nwt-width-xs-5', `<label class="ish-chk"><input type="checkbox" data-marca="${p.id}" data-key="m-${p.id}"${(S.sel[g.k] || []).includes(p.id) ? ' checked' : ''} aria-label="Marcar a ${esc(p.nombre)}"></label>`)}${td('nwt-width-xs-15', esc(p.tipo))}${td('nwt-width-xs-27-5', `<span class="nwt-text-font-medium">${esc(p.nombre)}</span>`)}${td('nwt-width-xs-17-5', esc(p.tipoDoc + ' ' + p.doc))}${td('nwt-width-xs-17-5', esc(p.via))}${td('nwt-width-xs-15', catPill(p.catAcred))}</tr>`;
    const bloque = (g) => {
      const marc = (S.sel[g.k] || []).filter((id) => g.habilitados.some((p) => p.id === id)), n = marc.length || g.habilitados.length, abierto = !S.col[g.k], total = g.habilitados.length + g.acreditados + g.pend;
      const todas = g.vis.length && g.vis.every((p) => marc.includes(p.id));
      return `<div class="ish-grupo" data-grupo="${esc(g.k)}"><div class="ish-grupo__cab"><button type="button" class="ish-m-colapsa${abierto ? ' abierta' : ''}" data-colapsa="${esc(g.k)}" data-key="col-${esc(g.k)}" aria-expanded="${abierto}" aria-label="${abierto ? 'Contraer' : 'Expandir'} ${esc(etiqueta(g.k))}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></button>` +
        `<div class="ish-grupo__t"><span class="nwt-text-font-medium">${esc(etiqueta(g.k))}</span><small class="nwt-smalltext-font-regular ish-cert-sub">${g.habilitados.length} ${g.habilitados.length === 1 ? 'habilitado' : 'habilitados'} · ${g.acreditados} ${g.acreditados === 1 ? 'acreditado' : 'acreditados'} · ${g.pend} para completar el grupo (de ${total})${g.partes ? ` · ${g.partes} ${g.partes === 1 ? 'lote' : 'lotes'}` : ''}</small></div>` +
        `<div class="ish-grupo__acc">${crea && g.habilitados.length ? btn('loud', `data-lote="${esc(g.k)}" data-key="lote-${esc(g.k)}"`, marc.length ? `Generar lote (${n} marcados)` : `Generar lote (${n})`, 'small') : ''}</div></div>` +
        (abierto ? `<div class="ish-grupo__cuerpo">` + (g.vis.length ? tabla(th('nwt-width-xs-5', `<label class="ish-chk"><input type="checkbox" data-marca-todos="${esc(g.k)}" data-key="mt-${esc(g.k)}"${todas ? ' checked' : ''} aria-label="Marcar todos"></label>`) + th('nwt-width-xs-15', 'Tipo') + th('nwt-width-xs-30', 'Nombre') + th('nwt-width-xs-17-5', 'Documento') + th('nwt-width-xs-17-5', 'Vía') + th('nwt-width-xs-15', 'Categoría'), g.vis.map((p) => filaP(g, p)).join('')) : '<p class="nwt-smalltext-font-regular ish-cert-s">Nadie habilitado por ahora: faltan documentos por aprobar.</p>') + '</div>' : '') + '</div>';
    };
    const cuerpo = gs.map(bloque).join('') || UI().vacioHTML(act, 'Aún no hay personas habilitadas para acreditar.', 'Nadie coincide con la búsqueda.');
    cont.innerHTML =
      `<section class="nws-access-permissions ish-perms ish-entrega"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><span class="nwt-h5-font-bold">Gestión de acreditables</span>` +
      `<small class="nwt-smalltext-font-regular">Personas con todo listo para acreditar. Marca a quién acreditar y genera el lote; al generarlo, pasan a la lista de acreditados.</small></div>` +
      `<div class="nws-access-permissions__actions"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span>${puede('nuevos', 'descargar') ? btn('mute', 'data-reporte data-key="rep"', '<div class="nwt-icon nwt-button__icon"><i class="naotech-icon-download"></i></div>Descargar reporte') : ''}${nuevos ? btn('loud', 'data-nuevo data-key="nuevo"', '+ Nuevo acreditado') : ''}</div></div>` +
      `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content">${barra('g', S.f, todos)}${gs.length ? `<div class="ish-colapsa-todo">${(() => { const ab = gs.some((g) => !S.col[g.k]), et = ab ? 'Contraer todos' : 'Expandir todos'; return btn('mute', `data-colapsa-todo data-key="coltodo" aria-label="${et}"`, `<span class="nwt-icon"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ab ? '<path d="m7 20 5-5 5 5"/><path d="m7 4 5 5 5-5"/>' : '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>'}</svg></span>${et}`); })()}</div>` : ''}${cuerpo}</div></div></div></section>`;
    if (foco) { const e = [...cont.querySelectorAll('[data-key]')].find((x) => x.dataset.key === foco); if (e) { e.focus(); if (e.matches('[data-fq]')) e.setSelectionRange(e.value.length, e.value.length); } }
  };
  // Al buscar o filtrar se abren los grupos donde hay coincidencias.
  const abreCoincidentes = () => { const d = lee(); grupos(d).forEach((g) => { if (g.habilitados.some((p) => coincide(p, S.f))) S.col[g.k] = false; }); };
  // Tras crear a alguien a mano: se abre su grupo, se quitan los filtros y se resalta dónde quedó.
  const muestra = (id) => {
    const d = lee(), p = d.personas.find((x) => x.id === id); if (!p) return;
    S.col[clave(p)] = false; S.f = F0(); S.resalta = id; dibujarG();
    const f = cont && cont.querySelector(`[data-fila="${id}"]`); if (f) f.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(() => { S.resalta = ''; const x = cont && cont.querySelector('.ish-flash'); if (x) x.classList.remove('ish-flash'); }, 3200);
  };

  // Nuevo acreditado (registro manual) — con categoría.
  const tiposEvento = () => { const e = window.__ACRED_ESTADO__; return ((e && e.roles) || []).filter((r) => r.is_active !== false && !(['ATHLETE', 'SUPPORT_PERSONNEL'].includes(r.platform_role) || /delegad/i.test(r.role_name || ''))); };
  const catsActivas = () => (window.ACRED_CATS ? window.ACRED_CATS.activas() : []);
  const vacioN = () => ({ tipoDoc: 'CC', doc: '', n1: '', n2: '', a1: '', a2: '', sexo: '', correo: '', tipo: '', cat: '', ver: false });
  const errN = (f) => {
    const e = {}, d = lee();
    if (!f.doc.trim()) e.doc = 'Escribe el número de documento.'; else if (d.personas.some((p) => p.doc === f.doc.trim())) e.doc = 'Ya existe una persona con ese documento.';
    if (!f.n1.trim()) e.n1 = 'Escribe el nombre.'; if (!f.a1.trim()) e.a1 = 'Escribe el apellido.'; if (!f.sexo) e.sexo = 'Selecciona el sexo.';
    if (!f.correo.trim()) e.correo = 'Escribe el correo electrónico.'; else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim())) e.correo = 'Escribe un correo válido.';
    if (!f.tipo) e.tipo = 'Selecciona el tipo de acreditado.'; if (!f.cat) e.cat = catsActivas().length ? 'Selecciona la categoría.' : 'Primero crea una categoría en «Categorías».';
    return e;
  };
  const erN = (k) => { const m = M && M.f.ver && errN(M.f)[k]; return m ? `<p class="ish-err" role="alert" data-err="${k}">${esc(m)}</p>` : ''; };
  const campo = (rot, k, req, ph, tipo) => `<div class="nwt-text-field"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label">${rot}${req ? '<span class="nwt-input-box__required">*</span>' : ''}</label><div class="nwt-input-box__control"><input class="nwt-text-field__input" type="${tipo || 'text'}" value="${esc(M.f[k])}" data-nf="${k}" data-key="nf-${k}" placeholder="${ph || ''}" autocomplete="off"></div></div></div></div>${erN(k)}`;
  const selN = (rot, k, ops, ph) => `<div class="nwt-dropdown ish-sel ish-sel--full"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="nf-${k}">${rot}<span class="nwt-input-box__required">*</span></label><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select id="nf-${k}" class="ish-sel__in" data-nf="${k}" data-key="nf-${k}"><option value=""${M.f[k] ? '' : ' selected'} disabled>${ph}</option>${ops.map(([v, t]) => `<option value="${esc(v)}"${M.f[k] === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div>${erN(k)}`;
  const modalNuevo = () => {
    const sec = (t) => `<div class="ish-sec-t">${t}</div>`;
    const cuerpo = `<div class="naotech-grid naotech-grid--4">${'' }` + `<div class="naotech-col--4">${sec('Información básica')}</div>` +
      `<div class="naotech-col--1"><div class="nwt-dropdown ish-sel ish-sel--full"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="nf-tipoDoc">Tipo de documento<span class="nwt-input-box__required">*</span></label><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select id="nf-tipoDoc" class="ish-sel__in" data-nf="tipoDoc" data-key="nf-tipoDoc">${['CC', 'CE', 'TI', 'PAS'].map((t) => `<option${M.f.tipoDoc === t ? ' selected' : ''}>${t}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div></div>` +
      `<div class="naotech-col--3">${campo('Número de documento', 'doc', true, '# Documento')}</div>` +
      `<div class="naotech-col--2">${campo('Nombre', 'n1', true)}</div><div class="naotech-col--2">${campo('Segundo nombre', 'n2', false)}</div>` +
      `<div class="naotech-col--2">${campo('Apellido', 'a1', true)}</div><div class="naotech-col--2">${campo('Segundo apellido', 'a2', false)}</div>` +
      `<div class="naotech-col--2">${selN('Sexo', 'sexo', [['Masculino', 'Masculino'], ['Femenino', 'Femenino']], 'Seleccionar sexo')}</div><div class="naotech-col--2">${campo('Correo electrónico', 'correo', true, 'juan.perez@naowee.com', 'email')}</div>` +
      `<div class="naotech-col--4">${sec('Información de acreditación')}</div>` +
      `<div class="naotech-col--2">${selN('Tipo de acreditado', 'tipo', tiposEvento().map((r) => [r.code, r.role_name]), 'Seleccionar')}</div><div class="naotech-col--2">${selN('Categoría', 'cat', catsActivas().map((c) => [c.siglas, `${c.siglas} · ${c.nombre}`]), 'Seleccionar')}</div></div>`;
    return modalBase(cuerpo, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-crear', 'Crear', 'large'), 'Nuevo acreditado', true);
  };
  const crearN = () => {
    const f = M.f; if (Object.keys(errN(f)).length) { f.ver = true; montar(modalNuevo()); const p = modalEl.querySelector('[data-err]'); const c = p && p.previousElementSibling && p.previousElementSibling.querySelector('input,select'); if (c) c.focus(); return; }
    const d = lee(), r = tiposEvento().find((x) => x.code === f.tipo), nombre = [f.n1, f.n2, f.a1, f.a2].map((s) => s.trim()).filter(Boolean).join(' ');
    d.personas.push({ id: 'p' + Date.now(), origen: 'evento', tipo: r ? r.role_name : f.tipo, tipoDoc: f.tipoDoc, nombre, doc: f.doc.trim(), correo: f.correo.trim(), sexo: f.sexo, catAcred: f.cat, via: 'Registro manual', estado: 'HABILITADO', lote: null, registro: { por: quien(), cuando: ahora() } });
    const nid = d.personas[d.personas.length - 1].id; guarda(d); const doc = f.doc.trim(); S.pend = null; cerrar(); S.pend = nid;
    montar(modalBase(`<div class="ish-exito"><span class="ish-exito__i">${CHK}</span><h3>Creación exitosa</h3><p>Se creó con éxito el nuevo acreditado con el No. de documento ${esc(doc)}.</p><p class="nwt-smalltext-font-regular ish-cert-sub">Quedó habilitado en su grupo de «Gestión de acreditables». Búscalo por su documento.</p></div>`, btn('loud', 'data-cerrar', 'Cerrar', 'large'), 'Nuevo acreditado'));
  };

  // Generar lote (individual o del grupo / de lo marcado).
  const abrirLote = (k, ids) => {
    const d = lee(), g = grupos(d).find((x) => x.k === k); if (!g) return;
    const marc = ids || ((S.sel[k] || []).filter((id) => g.habilitados.some((p) => p.id === id))), personas = marc.length ? marc : g.habilitados.map((p) => p.id);
    opener = document.activeElement; M = { modo: 'lote', k, personas, parte: g.partes + 1 };
    montar(modalBase(`<div class="ish-conf-w"><p class="ish-conf">Estás a punto de generar un lote de acreditaciones.</p><p class="ish-conf">¿Quieres generarlo?</p><ul class="ish-resumen"><li><b>Grupo:</b> ${esc(etiqueta(k))}</li><li><b>Acreditaciones:</b> ${personas.length}</li><li><b>Lote:</b> parte ${M.parte} del grupo</li></ul>` + alerta('caution', 'Después de generar las acreditaciones, cualquier cambio deberá ser gestionado por el equipo de soporte.') + `<p class="nwt-smalltext-font-regular ish-cert-s">Podrás ver el estado de cada acreditación en el listado de acreditados. El PDF se descarga automáticamente.</p></div>`, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-confirma', 'Sí, generar', 'large'), 'Generar lote'), 'x');
  };
  const generarLote = () => {
    const d = lee(), m = M, num = d.seq++, id = 'l' + num, c = ahora();
    d.personas.forEach((p) => { if (m.personas.includes(p.id)) { p.estado = 'ACREDITADO'; p.lote = id; } });
    const lote = { id, num, grupo: m.k, parte: m.parte, personas: m.personas.slice(), estado: 'DESCARGADO', por: quien(), cuando: c, iso: hoyIso(), traza: [{ cuando: c, quien: quien(), txt: 'Generó el lote' }, { cuando: c, quien: quien(), txt: 'Descargó el lote' }] };
    d.lotes.unshift(lote); guarda(d); delete S.sel[m.k]; cerrar(); dibujarG(); pdfLote(d, lote);
    montar(modalBase(`<div class="ish-exito"><span class="ish-exito__i">${CHK}</span><h3>¡Lote creado exitosamente!</h3><p>Creaste el lote <b>${num}</b> con <b>${lote.personas.length} ${lote.personas.length === 1 ? 'acreditación' : 'acreditaciones'}</b> de ${esc(etiqueta(m.k))}. Se registrarán con la fecha de creación y su estado será activo.</p><p class="nwt-smalltext-font-regular ish-cert-sub">El documento se descargó automáticamente. Si no sucede, descárgalo desde «Lotes de carnets».</p></div>`, btn('quiet', 'data-cerrar', 'Cerrar', 'large') + btn('loud', `data-vel="${id}"`, 'Ver lote', 'large'), ''));
  };
  const reporte = () => { const d = lee(); descargaPdf('reporte-habilitados.pdf', [['Reporte de habilitados', ahora()].concat(grupos(d).filter((g) => g.habilitados.length).map((g) => `${etiqueta(g.k)}: ${g.habilitados.length}`))]); S.aviso = 'Reporte descargado'; dibujarG(); };

  // ── Lotes de carnets ───────────────────────────────────────────────────────
  const carnet = (p, l) => { const c = (window.ACRED_CATS && window.ACRED_CATS.porSiglas(p.catAcred)) || { color: '#d9532b', nombre: '' }, ini = p.nombre.split(' ').slice(0, 2).map((s) => s[0]).join('');
    return `<div class="ish-carnet"><div class="ish-carnet__foto" aria-hidden="true">${esc(ini)}</div><div class="ish-carnet__n">${esc(p.nombre)}</div><div class="ish-carnet__t">${esc(p.tipo).toUpperCase()}</div><div class="ish-carnet__d">${esc(p.origen === 'delegacion' ? p.delegacion + ' · ' + p.deporte : p.via)}</div><div class="ish-carnet__qr" aria-hidden="true"></div><div class="ish-carnet__franja" style="background:${esc(c.color)}">${esc(p.catAcred)}</div><div class="ish-carnet__l">Lote ${l.num}</div></div>`; };

  // Hoja del carnet: lo que Naowee genera por persona (nombre, tipo, categoría, sedes, zonas, servicios, QR y número); el resto es plantilla de impresión masiva.
  const SEDE_COD = (n) => n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  const qrCarnet = (seed) => { const n = 25; let h = 7, r = ''; for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7); let on;
      if (f) { const fx = x < 7 ? x : x - (n - 7), fy = y < 7 ? y : y - (n - 7); on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4); } else on = (((h ^ (x * 73856093) ^ (y * 19349663)) >>> 7) & 1) === 1;
      if (on) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
    return `<svg viewBox="0 0 ${n} ${n}" fill="#282834" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`; };
  const hojaCarnet = (p, l, n) => {
    if (!window.__ACRED_ESTADO__ && !S.cargandoEst && UI() && UI().listo) { S.cargandoEst = true; UI().listo().then(() => { S.cargandoEst = false; if (cont2 && cont2.dataset.id === 'lotesgen') dibujarL(); }).catch(() => { S.cargandoEst = false; }); }
    const est = window.__ACRED_ESTADO__ || {}, aps = est.accessPermissions || [], rol = (est.roles || []).find((r) => String(r.role_name || '').replace(/\s*\([^)]*\)\s*$/, '') === p.tipo);
    const mios = new Set(((rol && rol.permissions) || []).map((x) => (x && x.permission_id != null ? x.permission_id : x))), tiene = (a) => mios.has(a.id);
    const kd = (a) => a.kind || (/^(área|area|zona)/i.test(a.name || a.permission_name || '') ? 'zona' : /aliment|transporte|servicio|lavander/i.test(a.name || '') ? 'servicio' : 'zona');
    const zonas = aps.filter((a) => kd(a) === 'zona' && a.is_active !== false), servs = aps.filter((a) => kd(a) === 'servicio' && a.is_active !== false);
    const sedesT = []; aps.forEach((a) => (a.venue_list || []).forEach((v) => { if (!sedesT.includes(v)) sedesT.push(v); }));
    const todas = aps.some((a) => tiene(a) && a.venue_name === 'Todas las sedes'), propias = new Set(); aps.filter(tiene).forEach((a) => (a.venue_list || []).forEach((v) => propias.add(v)));
    const c = (window.ACRED_CATS && window.ACRED_CATS.porSiglas(p.catAcred)) || { color: '#2f8a4a' }, col = c.color || '#2f8a4a';
    const sig = String(p.tipo).normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 3).toUpperCase(), deleg = p.origen === 'delegacion';
    const nm = p.nombre.split(' '), nombre = nm.length > 2 ? nm.slice(0, 2).join(' ') + ' ' + nm.slice(2).join(' ').toUpperCase() : p.nombre;
    const cod = (l ? l.num : '') + String(p.id).replace(/\D/g, '').padStart(3, '0') + '-02', num = String(n).padStart(2, '0').split('').join(' ');
    const ini = nm.slice(0, 2).map((x) => x[0]).join('').toUpperCase();
    const A = (x, y, w, h, st, cl, html) => `<div class="cn-a ${cl || ''}" style="left:${x / 12.9}%;top:${y / 9.85}%;${w ? `width:${w / 12.9}%;` : ''}${h ? `height:${h / 9.85}%;` : ''}${st || ''}">${html || ''}</div>`;
    const caja = (t, on, w) => `<span class="cn-k${on ? ' on' : ''}">${esc(t)}</span>`;
    const fila = (items, x, y, dx) => items.map((it, i) => A(x + (i % 3) * dx, y + Math.floor(i / 3) * 56, 0, 0, '', 'cn-it' + (it.on ? ' on' : ''), `${caja(it.k, it.on)}<span>${esc(it.t)}</span>`)).join('');
    const sedesIt = sedesT.slice(0, 3).map((v) => ({ k: SEDE_COD(v), t: v, on: todas || propias.has(v) })).concat([{ k: 'ALL', t: 'Todas las sedes', on: todas, all: true }]);
    const zonasIt = zonas.slice(0, 6).map((a, i) => ({ k: a.indicativo || String(i + 1), t: a.zone_name || a.name, on: tiene(a) }));
    const servIt = servs.slice(0, 3).map((a) => ({ k: a.icon_data ? `<img src="${a.icon_data}" alt="">` : '•', t: a.name, on: tiene(a), img: !!a.icon_data }));
    const kk = (it) => (it.img ? `<span class="cn-k cn-k--i${it.on ? ' on' : ''}">${it.k}</span>` : caja(it.k, it.on));
    const filaS = (items, x, y, dx) => items.map((it, i) => A(x + (i % 3) * dx, y + Math.floor(i / 3) * 56, 0, 0, '', 'cn-it' + (it.on ? ' on' : ''), `${kk(it)}<span>${esc(it.t)}</span>`)).join('');
    return `<div class="cn" role="img" aria-label="Acreditación de ${esc(p.nombre)}">` +
      A(35, 42, 223, 273, '', 'cn-foto', esc(ini)) + A(286, 246, 333, 69, `background:${esc(col)}`, 'cn-sig', sig) +
      A(35, 345, 0, 0, '', 'cn-nom', esc(nombre)) + A(35, 395, 0, 0, '', 'cn-tip', esc(p.tipo)) +
      A(124, 462, 0, 0, '', 'cn-dato', esc(deleg ? p.deporte : p.catAcred)) + A(124, 518, 0, 0, '', 'cn-dato', esc(deleg ? p.delegacion : (p.via || ''))) +
      A(35, 510, 90, 46, `background:linear-gradient(#2f4ea0 0 33%,#fff 33% 66%,${esc(col)} 66%)`, 'cn-band') +
      A(447, 475, 0, 0, '', 'cn-cod', esc(cod)) + A(445, 505, 130, 130, '', 'cn-qr', qrCarnet(cod + p.doc)) +
      servs.filter(tiene).slice(0, 3).map((a, i) => A(129 + i * 62, 618, 56, 56, '', 'cn-sv', a.icon_data ? `<img src="${a.icon_data}" alt="">` : '•')).join('') +
      A(36, 737, 100, 55, '', 'cn-all', todas ? 'ALL' : esc(SEDE_COD([...propias][0] || 'ALL'))) +
      A(35, 842, 585, 143, `background:${esc(col)}`, 'cn-banda', `<b>${num}</b>`) + A(674, 842, 586, 143, `background:${esc(col)}`, 'cn-banda cn-banda--r', `<i>${esc(sig)}</i><b>${num}</b>`) +
      A(720, 182, 107, 130, '', 'cn-foto cn-foto--s', esc(ini)) + A(846, 188, 0, 0, '', 'cn-nom cn-nom--s', esc(nombre)) +
      A(846, 217, 0, 0, `background:${esc(col)}`, 'cn-pill', esc(p.tipo.toUpperCase())) + A(848, 248, 0, 0, '', 'cn-sub', esc(deleg ? p.deporte : p.catAcred)) +
      A(1148, 222, 92, 92, '', 'cn-qr', qrCarnet(cod + p.doc)) +
      fila(sedesIt.map((x) => x), 703, 407, 185).replace(/<\/?x>/g, '') + filaS(zonasIt, 703, 522, 185) + filaS(servIt, 703, 636, 185) + `</div>`; };
  const dibujarL = () => {
    if (!cont2) return; aviso();
    const d = lee(), foco = document.activeElement && cont2.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const nom = (l) => `Lote ${l.num}`, gl = (l) => `${etiqueta(l.grupo).split(' · ').join(' - ')} - parte ${l.parte}`;
    if (S.det) {
      const l = d.lotes.find((x) => x.id === S.det); if (!l) { S.det = ''; return dibujarL(); }
      const ps = l.personas.map((id) => d.personas.find((p) => p.id === id)).filter(Boolean), q = sinTildes(S.dq.trim()), fl = ps.filter((p) => !q || sinTildes(p.nombre + ' ' + p.doc).includes(q));
      const sel = ps.find((p) => p.id === S.sp) || ps[0];
      const dtabs = `<div class="ish-tabs"><div class="nwt-tabs"><div class="nwt-tabs__list" role="tablist" aria-label="Detalle del lote"><div class="nwt-tabs__divider"></div>${[['acred', `Acreditaciones (${ps.length})`], ['traza', 'Trazabilidad']].map(([k, t]) => `<button type="button" role="tab" class="nwt-tabs__tab nwt-tabs__tab--auto${S.dt === k ? ' nwt-tabs__tab--active' : ''}" aria-selected="${S.dt === k}" data-dtab="${k}" data-key="dtab-${k}"><span class="nwt-tabs__label"><span class="nwt-tabs__label-text">${t}</span></span></button>`).join('')}<span class="nwt-tabs__indicator" aria-hidden="true"></span></div></div></div>`;
      const ICO_T = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.4 2.4 4.6-5"/></svg>', ini2 = (n) => String(n).split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
      const tl = (l.traza || []).slice().reverse(), trz = `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><span class="ish-cert-t">Trazabilidad</span><div class="ish-tl">${tl.map((t, k) => { const sis = t.quien === 'Sistema'; return `<div class="ish-tl__r"><div class="ish-tl__rail"><span class="ish-tl__ico ish-tl__ico--ok">${ICO_T}</span>${k < tl.length - 1 ? '<span class="ish-tl__line"></span>' : ''}</div><div class="ish-tl__m"><div class="ish-tl__t">${esc(t.txt)}</div></div><div class="ish-tl__w"><div class="ish-tl__when">${esc(t.cuando)}</div><div class="ish-tl__who">${esc(t.quien)}</div></div><span class="ish-tl__av ish-tl__av--${sis ? 'rev' : 'ben'}" aria-hidden="true">${sis ? 'S' : esc(ini2(t.quien))}</span></div>`; }).join('')}</div></div></div></div>`;
      cont2.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><nav class="ish-crumb" aria-label="Ruta"><a href="#" data-volver data-key="volver">Lotes de carnets</a><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><b aria-current="page">Detalle del lote</b></nav><span class="nwt-h5-font-bold">${esc(nom(l))}</span><small class="nwt-smalltext-font-regular">${esc(gl(l))}</small></div>` +
        `<div class="nws-access-permissions__actions"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span>${puede('generar', 'descargar') ? btn('loud', `data-desc="${l.id}" data-key="desc"`, 'Descargar lote') : ''}</div></div>` +
        dtabs + (S.dt === 'traza' ? trz : '') + (S.dt === 'traza' ? '' : `<div class="ish-lote-grid"><div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><span class="ish-cert-t">Acreditaciones del lote (${ps.length})</span><div class="ish-filtros">${buscador('Buscar por nombre o documento', 'data-bd', S.dq, 'Buscar en el lote')}</div>` +
        (fl.length ? tabla(th('nwt-width-xs-7-5', 'No.') + th('nwt-width-xs-27-5', 'Nombre') + th('nwt-width-xs-25', 'Documento') + th('nwt-width-xs-15', 'Estado') + th('nwt-width-xs-17-5', 'Entrega') + th('nwt-width-xs-7-5', ''), fl.map((p, i) => `<tr class="nwt-datatable__record ish-fila-sel${sel && sel.id === p.id ? ' on' : ''}${S.fp === p.id ? ' ish-flash' : ''}" data-ver="${p.id}" tabindex="0">${td('nwt-width-xs-7-5', i + 1)}${td('nwt-width-xs-27-5', `<span class="nwt-text-font-medium">${esc(p.nombre)}</span>`)}${td('nwt-width-xs-25', `<div class="ish-doc"><small>${esc(p.tipoDoc)}</small><span>${esc(p.doc)}</span></div>`)}${td('nwt-width-xs-15', badgeEst(p))}${td('nwt-width-xs-17-5', badgeEnt(p))}${td('nwt-width-xs-7-5', puede('generar', 'descargar') ? ico('download', 'Descargar el carnet de ' + p.nombre, `data-carnet="${p.id}" data-key="cn-${p.id}"`) : '')}</tr>`).join('')) : UI().vacioHTML(!!S.dq, '', 'Nadie coincide con la búsqueda.')) + `</div></div></div>` +
        `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><span class="ish-cert-t">Previsualización</span>${sel ? `<div class="ish-pvl"><div class="ish-pvl__hoja"><div class="ish-pvl__bar">${ico('zoom-in', 'Acercar', 'data-zoom="1" data-key="z-in"')}${ico('zoom-out', 'Alejar', 'data-zoom="-1" data-key="z-out"')}${puede('generar', 'descargar') ? ico('download', 'Descargar el carnet de ' + sel.nombre, `data-carnet="${sel.id}" data-key="cn-prev"`) : ''}</div><div class="ish-pvl__vista"><div class="cn-w" style="width:${S.zoom}%">${hojaCarnet(sel, l, ps.indexOf(sel) + 1)}</div></div></div></div>` : ''}</div></div></div></div>` +
        '') + `</section>`;
    } else {
      const q = sinTildes(S.lq.trim()), fl = d.lotes.filter((l) => (!q || sinTildes(nom(l) + ' ' + gl(l) + ' ' + l.por).includes(q)) && (!S.lfd || l.iso >= S.lfd) && (!S.lfh || l.iso <= S.lfh));
      const TAM = UI().TAM, pags = Math.max(1, Math.ceil(fl.length / TAM)); if (S.pag > pags) S.pag = pags; const pg = fl.slice((S.pag - 1) * TAM, S.pag * TAM);
      const cuerpo = pg.length ? tabla(th('nwt-width-xs-40', 'Lote') + th('nwt-width-xs-15', 'Acreditaciones') + th('nwt-width-xs-22-5', 'Generado por') + th('nwt-width-xs-22-5', 'Estado'),
        pg.map((l) => `<tr class="nwt-datatable__record">${td('nwt-width-xs-40', `<div class="ish-lote-c"><button type="button" class="ish-enlace" data-abrir="${l.id}" data-key="ab-${l.id}"><span class="nwt-text-font-medium">${esc(nom(l))}</span></button><small class="nwt-smalltext-font-regular ish-cert-sub">${esc(gl(l))}</small></div>`)}${td('nwt-width-xs-15', l.personas.length)}${td('nwt-width-xs-22-5', `<div>${esc(l.por)}<small class="nwt-smalltext-font-regular ish-cert-sub">${esc(l.cuando)}</small></div>`)}${td('nwt-width-xs-22-5', `<div class="ish-cert-est">${badge(l.estado)}${puede('generar', 'descargar') ? ico('download', 'Descargar el lote', `data-desc="${l.id}" data-key="d-${l.id}"`) : ''}</div>`)}</tr>`).join('')) + UI().paginador(S.pag, pags)
        : UI().vacioHTML(!!(S.lq || S.lfd || S.lfh), 'Aún no se han generado lotes.', 'Ningún lote coincide con la búsqueda.');
      cont2.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><span class="nwt-h5-font-bold">Lotes de carnets</span><small class="nwt-smalltext-font-regular">Lotes de acreditaciones generados, ordenados por grupo y por parte. Cada lote guarda quién lo generó y cuándo.</small></div><div class="nws-access-permissions__actions"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span></div></div>` +
        `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><div class="ish-filtros">${buscador('Buscar por lote, grupo o quién lo generó', 'data-bl', S.lq, 'Buscar lotes')}<div class="ish-filtro-fecha"><label class="nwt-smalltext-font-regular ish-cert-sub" for="lfd">Desde</label><div class="nwt-text-field"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><input id="lfd" class="nwt-text-field__input" type="date" value="${esc(S.lfd)}" data-lfd data-key="lfd" aria-label="Desde (fecha de generación)" title="Desde (fecha de generación)"></div></div></div></div></div><div class="ish-filtro-fecha"><label class="nwt-smalltext-font-regular ish-cert-sub" for="lfh">Hasta</label><div class="nwt-text-field"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><input id="lfh" class="nwt-text-field__input" type="date" value="${esc(S.lfh)}" data-lfh data-key="lfh" aria-label="Hasta (fecha de generación)" title="Hasta (fecha de generación)"></div></div></div></div></div></div>${cuerpo}</div></div></div></div></section>`;
    }
    if (foco) { const e = [...cont2.querySelectorAll('[data-key]')].find((x) => x.dataset.key === foco); if (e) { e.focus(); if (e.matches('[data-bl],[data-bd]')) e.setSelectionRange(e.value.length, e.value.length); } }
  };
  const descargar = (id) => { const d = lee(), l = d.lotes.find((x) => x.id === id); if (!l) return; pdfLote(d, l); l.traza.push({ cuando: ahora(), quien: quien(), txt: 'Descargó el lote' }); guarda(d); S.aviso = 'Lote descargado'; dibujarL(); };
  // Carnet individual: un PDF de una página; queda en la trazabilidad del lote.
  const carnetPdf = (d, p, l) => descargaPdf(`carnet-${p.doc}.pdf`, [['Acreditacion', p.nombre, `${p.tipo} - ${p.catAcred}`, `Documento ${p.doc}`, etiqueta(clave(p)), l ? `Lote ${l.num}` : '']]);
  const descargarCarnet = (pid, recarga) => { const d = lee(), p = d.personas.find((x) => x.id === pid), l = p && d.lotes.find((x) => x.id === p.lote); if (!p) return; carnetPdf(d, p, l); if (l) { l.traza.push({ cuando: ahora(), quien: quien(), txt: `Descargó el carnet de ${p.nombre}` }); guarda(d); } S.aviso = 'Carnet descargado'; recarga(); };
  const entregar = (id) => { const d = lee(), l = d.lotes.find((x) => x.id === id); if (!l) return; l.estado = 'ENTREGADO'; l.personas.forEach((id) => { const x = d.personas.find((q) => q.id === id); if (x && !inactiva(x)) x.entregada = true; }); l.traza.push({ cuando: ahora(), quien: quien(), txt: 'Marcó el lote como entregado' }); guarda(d); S.aviso = 'Lote entregado'; dibujarL(); };


  // ── Lista de acreditados ───────────────────────────────────────────────────
  const SVG_PERFIL = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5a6.5 6.5 0 0 1 11 0"/></svg>';
  const mini = (t, th2) => `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${th2}" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${t}</div></div></span>`;
  const badgeEst = (p) => (inactiva(p) ? mini('Inactiva', 'neutral') : mini('Activa', 'positive'));
  const badgeEnt = (p) => (entregada(p) ? '<span class="ish-ent ish-ent--si"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Entregada</span>' : '<span class="ish-ent">Por entregar</span>');
  const puedeEntregar = () => puede('generar', 'crear'), puedeInactivar = () => puede('generar', 'inhabilitar');
  const dibujarA = () => {
    if (!cont3) return; aviso();
    const foco = document.activeElement && cont3.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const d = lee(), todos = d.personas.filter((p) => p.estado === 'ACREDITADO'), fl = todos.filter((p) => coincide(p, S.fa)), TAM = UI().TAM, pags = Math.max(1, Math.ceil(fl.length / TAM)); if (S.pagA > pags) S.pagA = pags;
    const pg = fl.slice((S.pagA - 1) * TAM, S.pagA * TAM), lote = (p) => d.lotes.find((l) => l.id === p.lote);
    const acc = puedeEntregar() || puedeInactivar(), sel = fl.filter((p) => S.selA[p.id]), nEnt = todos.filter((p) => entregada(p)).length, nAct = todos.filter((p) => !inactiva(p)).length;
    const fila = (p) => { const l = lote(p); return `<tr class="nwt-datatable__record">${acc ? td('nwt-width-xs-5', `<label class="ish-chk"><input type="checkbox" data-amarca="${p.id}" data-key="am-${p.id}"${S.selA[p.id] ? ' checked' : ''} aria-label="Marcar a ${esc(p.nombre)}"></label>`) : ''}` +
      td('nwt-width-xs-17-5', `<span class="nwt-text-font-medium">${esc(p.nombre)}</span>`) + td('nwt-width-xs-12-5', esc(p.tipoDoc + ' ' + p.doc)) + td('nwt-width-xs-10', esc(p.tipo)) +
      td(acc ? 'nwt-width-xs-22-5' : 'nwt-width-xs-27-5', `<div>${esc(etiqueta(clave(p)))}<small class="nwt-smalltext-font-regular ish-cert-sub">${esc(p.catAcred)}</small></div>`) + td('nwt-width-xs-5', l ? `<a href="#/lotesgen" class="ish-lnk" data-lote-ir="${l.id}" data-lotep="${p.id}" data-key="ali-${l.id}-${p.id}">${l.num}</a>` : '—') +
      td('nwt-width-xs-10 ish-c', badgeEst(p)) + td('nwt-width-xs-12-5 ish-c', badgeEnt(p)) + td('nwt-width-xs-5', l ? `<span class="nwt-icon-button" nwt-variant="mute" nwt-size="medium"><button type="button" class="nwt-icon-button__content" aria-label="Ver perfil público de ${esc(p.nombre)}" title="Ver perfil público" data-ablote="${l.id}" data-ablotep="${p.id}" data-key="al-${l.id}-${p.id}"><div class="nwt-icon">${SVG_PERFIL}</div></button></span>` : '') + `</tr>`; };
    const cuerpo = pg.length ? tabla((acc ? th('nwt-width-xs-5', `<label class="ish-chk"><input type="checkbox" data-amarca-todos data-key="amt" aria-label="Marcar todos"${sel.length && sel.length === fl.length ? ' checked' : ''}></label>`) : '') + th('nwt-width-xs-17-5', 'Nombre') + th('nwt-width-xs-12-5', 'Documento') + th('nwt-width-xs-10', 'Tipo') + th(acc ? 'nwt-width-xs-22-5' : 'nwt-width-xs-27-5', 'Grupo') + th('nwt-width-xs-5', 'Lote') + th('nwt-width-xs-10 ish-c', 'Estado') + th('nwt-width-xs-12-5 ish-c', 'Entrega') + th('nwt-width-xs-5', ''), pg.map(fila).join('')) + UI().paginador(S.pagA, pags)
      : UI().vacioHTML(hayFiltro(S.fa), 'Aún no hay acreditados. Genera el primer lote en «Gestión de acreditables».', 'Nadie coincide con la búsqueda.');
    const accionesBtn = acc ? `<div class="ish-acciones"><button type="button" class="nwt-button" nwt-variant="loud" nwt-size="medium" data-acciones aria-haspopup="menu" aria-expanded="${S.menuA}" data-key="acciones"${sel.length ? '' : ' disabled'}><span class="nwt-button__content">Acciones${sel.length ? ` (${sel.length})` : ''}<span class="nwt-icon nwt-button__icon"><i class="naotech-icon-chevron-down"></i></span></span></button>` +
      (S.menuA && sel.length ? `<div class="ish-menu" role="menu">${puedeEntregar() ? `<button type="button" role="menuitem" data-entregar-sel data-key="entsel"${sel.length ? '' : ' disabled'}>${CHK.replace('width="20" height="20"', 'width="18" height="18"')}<span>Marcar como entregadas</span></button>` : ''}${puedeInactivar() ? `<button type="button" role="menuitem" data-inactivar-sel data-key="inasel"${sel.some((p) => !inactiva(p)) ? '' : ' disabled'}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></svg><span>Inactivar</span></button><button type="button" role="menuitem" data-activar-sel data-key="actsel"${sel.some((p) => inactiva(p)) ? '' : ' disabled'}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg><span>Reactivar</span></button>` : ''}</div>` : '') + '</div>' : '';
    cont3.innerHTML = `<section class="nws-access-permissions ish-perms ish-entrega"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><span class="nwt-h5-font-bold">Lista de acreditados</span><small class="nwt-smalltext-font-regular">${todos.length} acreditaciones generadas · ${nAct} activas · ${nEnt} entregadas. Marca varias para entregarlas, inactivarlas o reactivarlas; el número de lote abre su detalle y el icono, el perfil público.</small></div><div class="nws-access-permissions__actions"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span>${accionesBtn}</div></div>` +
      `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content">${barra('a', S.fa, todos)}${cuerpo}</div></div></div></section>`;
    if (foco) { const e = [...cont3.querySelectorAll('[data-key]')].find((x) => x.dataset.key === foco); if (e) { e.focus(); if (e.matches('[data-fq]')) e.setSelectionRange(e.value.length, e.value.length); } }
  };
  // Entrega o inactivación en bloque: pide confirmar, deja la traza en cada lote y, si todo el lote quedó entregado, el lote pasa a «Entregado».
  const accionMasiva = (tipo) => {
    const d = lee(), ids = Object.keys(S.selA).filter((k) => S.selA[k]), ps = d.personas.filter((p) => ids.includes(p.id) && p.estado === 'ACREDITADO');
    const aplica = tipo === 'ENTREGADA' ? ps.filter((p) => !inactiva(p)) : tipo === 'INACTIVA' ? ps.filter((p) => !inactiva(p)) : ps.filter((p) => inactiva(p)); if (!ps.length) return;
    const n = aplica.length, txt = n === 1 ? 'la acreditación' : `las ${n} acreditaciones`, omit = ps.length - n;
    const T = { ENTREGADA: [`Vas a marcar ${txt} como <b>entregadas</b>.`, 'Siguen activas y pasan a «Entregada». Quedará registrado quién y cuándo.', 'Sí, marcar como entregadas', 'Marcar como entregadas'], INACTIVA: [`Vas a <b>inactivar</b> ${txt}.`, 'Las acreditaciones inactivas pierden su validez, aunque ya hayan sido entregadas. Quedará registrado quién y cuándo.', 'Sí, inactivar', 'Inactivar acreditaciones'], ACTIVA: [`Vas a <b>reactivar</b> ${txt}.`, 'Vuelven a ser válidas. Quedará registrado quién y cuándo.', 'Sí, reactivar', 'Reactivar acreditaciones'] }[tipo];
    if (!n) { S.aviso = tipo === 'ENTREGADA' ? 'Las acreditaciones inactivas no se entregan: reactívalas primero.' : 'No hay acreditaciones a las que aplicar esta acción.'; return dibujarA(); }
    opener = document.activeElement; M = { modo: 'masiva', tipo };
    montar(modalBase(`<div class="ish-conf-w"><p class="ish-conf">${T[0]}</p><p class="ish-conf ish-conf--sub">${T[1]}</p>${omit ? alerta('caution', `${omit === 1 ? 'Una de las marcadas no aplica' : omit + ' de las marcadas no aplican'} y se dejan como están.`) : ''}</div>`, btn('quiet', 'data-cerrar', 'Cancelar', 'large') + btn('loud', 'data-confirma-masiva', T[2], 'large'), T[3]));
  };
  const confirmaMasiva = (b) => {
    if (b.disabled) return; b.disabled = true; b.innerHTML = '<span class="ish-spin" aria-hidden="true"></span>Aplicando…';
    setTimeout(() => {
      const d = lee(), tipo = M.tipo, ids = Object.keys(S.selA).filter((k) => S.selA[k]), todas = d.personas.filter((p) => ids.includes(p.id) && p.estado === 'ACREDITADO'),
        ps = tipo === 'ACTIVA' ? todas.filter((p) => inactiva(p)) : todas.filter((p) => !inactiva(p)), porLote = {};
      ps.forEach((p) => { if (tipo === 'ENTREGADA') p.entregada = true; else p.inactiva = tipo === 'INACTIVA'; (porLote[p.lote] = porLote[p.lote] || []).push(p); });
      const VERBO = { ENTREGADA: ['Marcó', 'como entregada'], INACTIVA: ['Inactivó', ''], ACTIVA: ['Reactivó', ''] }[tipo];
      Object.keys(porLote).forEach((lid) => { const l = d.lotes.find((x) => x.id === lid); if (!l) return; const n = porLote[lid].length;
        l.traza.push({ cuando: ahora(), quien: quien(), txt: `${VERBO[0]} ${n === 1 ? '1 acreditación' : n + ' acreditaciones'}${VERBO[1] ? ' ' + VERBO[1] + (n === 1 ? '' : 's') : ''}: ${porLote[lid].map((x) => x.nombre).join(', ')}` });
        const vivas = l.personas.map((id) => d.personas.find((x) => x.id === id)).filter((x) => x && !inactiva(x));
        if (vivas.length && vivas.every((x) => entregada(x)) && l.estado !== 'ENTREGADO') { l.estado = 'ENTREGADO'; l.traza.push({ cuando: ahora(), quien: 'Sistema', txt: 'Todas las acreditaciones activas del lote fueron entregadas' }); } });
      guarda(d); const n = ps.length; S.selA = {}; S.menuA = false; cerrar();
      S.aviso = `${n} ${tipo === 'ENTREGADA' ? (n === 1 ? 'acreditación entregada' : 'acreditaciones entregadas') : tipo === 'INACTIVA' ? (n === 1 ? 'acreditación inactivada' : 'acreditaciones inactivadas') : (n === 1 ? 'acreditación reactivada' : 'acreditaciones reactivadas')}`; dibujarA();
    }, 900);
  };
  const clickA = (e) => {
    const q = (s2) => e.target.closest(s2); let b;
    if ((b = q('[data-pag]'))) { S.pagA += b.dataset.pag === 'next' ? 1 : -1; return dibujarA(); }
    if (q('[data-acciones]')) { S.menuA = !S.menuA; return dibujarA(); }
    if (q('[data-entregar-sel]')) { S.menuA = false; dibujarA(); return accionMasiva('ENTREGADA'); }
    if (q('[data-inactivar-sel]')) { S.menuA = false; dibujarA(); return accionMasiva('INACTIVA'); }
    if (q('[data-activar-sel]')) { S.menuA = false; dibujarA(); return accionMasiva('ACTIVA'); }
    if ((b = q('[data-amarca-todos]'))) { const d2 = lee(); d2.personas.filter((p) => p.estado === 'ACREDITADO' && coincide(p, S.fa)).forEach((p) => { S.selA[p.id] = b.checked; }); return dibujarA(); }
    if ((b = q('[data-amarca]'))) { S.selA[b.dataset.amarca] = b.checked; return dibujarA(); }
    if ((b = q("[data-lote-ir]"))) { e.preventDefault(); S.dt = 'acred'; S.det = b.dataset.loteIr; S.dq = ''; S.sp = b.dataset.lotep || ''; S.fp = S.sp; setTimeout(() => { S.fp = ''; const x = document.querySelector('.ish-fila-sel.ish-flash'); if (x) x.classList.remove('ish-flash'); }, 2600); history.pushState(null, '', location.pathname + location.search + '#/lotesgen'); window.dispatchEvent(new PopStateEvent('popstate')); if (cont2 && cont2.dataset.id === 'lotesgen') dibujarL(); return; }
    if ((b = q('[data-ablote]'))) { guarda(lee()); location.href = new URL('acreditacion.html', document.baseURI).href + '?demo=1&p=' + encodeURIComponent(b.dataset.ablotep || ''); return; }
    if (q('[data-limpiar-f]') || q('[data-limpiar]')) { S.fa = F0(); S.pagA = 1; dibujarA(); }
  };

  // ── Eventos ────────────────────────────────────────────────────────────────
  const en = (id, f) => (e) => { const c = id === 'habilitados' ? cont : id === 'acreditados' ? cont3 : cont2; if (c && c.dataset.id === id) f(e); };
  const clickG = (e) => {
    const q = (s) => e.target.closest(s); let b;
    if ((b = q('[data-colapsa]'))) { S.col[b.dataset.colapsa] = !S.col[b.dataset.colapsa]; return dibujarG(); }
    if ((b = q('[data-lote]'))) return abrirLote(b.dataset.lote);
    if (q('[data-nuevo]')) { opener = document.activeElement; M = { modo: 'nuevo', f: vacioN() }; return montar(modalNuevo(), 'nf-tipoDoc'); }
    if (q('[data-reporte]')) return reporte();
        if (q('[data-colapsa-todo]')) { const d = lee(), g = grupos(d).filter((x) => x.habilitados.length || x.pend), abiertos = g.some((x) => !S.col[x.k]); g.forEach((x) => { S.col[x.k] = abiertos; }); return dibujarG(); }
    if ((b = q('[data-limpiar-f]'))) { S.f = F0(); return dibujarG(); }
    if (q('[data-limpiar]')) { S.f = F0(); dibujarG(); }
  };
  const clickL = (e) => {
    const q = (s) => e.target.closest(s); let b;
    if ((b = q('[data-pag]'))) { S.pag += b.dataset.pag === 'next' ? 1 : -1; return dibujarL(); }
    if ((b = q('[data-abrir]'))) { S.dt = 'acred'; S.det = b.dataset.abrir; S.dq = ''; S.sp = ''; return dibujarL(); }
    if ((b = q('[data-zoom]'))) { S.zoom = Math.max(50, Math.min(200, S.zoom + 25 * Number(b.dataset.zoom))); return dibujarL(); }
    if ((b = q('[data-dtab]'))) { S.dt = b.dataset.dtab; return dibujarL(); }
    if (q('[data-volver]')) { e.preventDefault(); S.det = ''; return dibujarL(); }
    if ((b = q('[data-carnet]'))) return descargarCarnet(b.dataset.carnet, dibujarL);
    if ((b = q('[data-desc]'))) return descargar(b.dataset.desc);
    if ((b = q('[data-entregar]'))) return entregar(b.dataset.entregar);
    if ((b = q('[data-ver]'))) { S.sp = b.dataset.ver; return dibujarL(); }
    if (q('[data-limpiar]')) { S.lq = ''; S.lfd = ''; S.lfh = ''; S.dq = ''; dibujarL(); }
  };
  document.addEventListener('click', (e) => { const nv = e.target.closest && e.target.closest('.ish-nav [data-pantalla="lotesgen"]'); if (nv && S.det && cont2 && cont2.dataset.id === 'lotesgen') { S.det = ''; S.dt = 'acred'; dibujarL(); } }, true);
  document.addEventListener('click', (e) => {
    if (!modalEl || !modalEl.contains(e.target)) return;
    const q = (s) => e.target.closest(s); let b;
    if (q('[data-cerrar]')) return cerrar();
    if (q('[data-crear]')) return crearN();
    if ((b = q('[data-confirma-masiva]'))) return confirmaMasiva(b);
    if ((b = q('[data-confirma]'))) { if (b.disabled) return; b.disabled = true; b.innerHTML = '<span class="ish-spin" aria-hidden="true"></span>Generando…'; const cx = document.querySelector('.ish-modal [data-cerrar].nwt-button'); if (cx) cx.disabled = true; setTimeout(generarLote, 1100); return; }
    if ((b = q('[data-vel]'))) { const id = b.dataset.vel; cerrar(); S.dt = 'acred'; S.det = id; S.sp = ''; S.dq = ''; history.pushState(null, '', location.pathname + location.search + '#/lotesgen'); window.dispatchEvent(new PopStateEvent('popstate')); if (cont2 && cont2.dataset.id === 'lotesgen') dibujarL(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (modalEl && modalEl.contains(t) && M && M.modo === 'nuevo' && t.dataset.nf) { M.f[t.dataset.nf] = t.value; if (M.f.ver) { const er0 = errN(M.f); modalEl.querySelectorAll('[data-err]').forEach((p) => { if (!er0[p.dataset.err]) { const pe = p.previousElementSibling; if (pe) { const ib = pe.matches('.nwt-input-box') ? pe : pe.querySelector('.nwt-input-box'); if (ib) ib.classList.remove('nwt-input-box--error'); } p.remove(); } }); } return; }
    if (cont && cont.dataset.id === 'habilitados' && cont.contains(t)) {
      if (t.matches('[data-fq="g"]')) { S.f.q = t.value; if (t.value.trim()) abreCoincidentes(); dibujarG(); } else if (t.matches('[data-marca]')) { const g = t.closest('.ish-grupo').querySelector('[data-lote]'); const k = g && g.dataset.lote; if (k) { const a = S.sel[k] || (S.sel[k] = []); const i = a.indexOf(t.dataset.marca); if (t.checked && i < 0) a.push(t.dataset.marca); if (!t.checked && i >= 0) a.splice(i, 1); dibujarG(); } }
    }
    if (cont3 && cont3.dataset.id === 'acreditados' && cont3.contains(t) && t.matches('[data-fq="a"]')) { S.fa.q = t.value; S.pagA = 1; dibujarA(); }
    if (cont2 && cont2.dataset.id === 'lotesgen' && cont2.contains(t)) { if (t.matches('[data-bl]')) { S.lq = t.value; S.pag = 1; dibujarL(); } else if (t.matches('[data-bd]')) { S.dq = t.value; dibujarL(); } }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (modalEl && modalEl.contains(t) && M && M.modo === 'nuevo' && t.dataset.nf) { M.f[t.dataset.nf] = t.value; if (t.dataset.nf === 'tipo') { const r = tiposEvento().find((x) => x.code === t.value); if (r && r.acred_categoria && !M.f.cat) M.f.cat = r.acred_categoria; montar(modalNuevo(), 'nf-' + (M.f.cat ? 'cat' : 'tipo')); } return; }
    if (cont && cont.dataset.id === 'habilitados' && t.matches('[data-fil^="g:"]')) { S.f[t.dataset.fil.slice(2)] = t.value; abreCoincidentes(); dibujarG(); }
    if (cont && cont.dataset.id === 'habilitados' && t.matches('[data-marca-todos]')) { const k = t.dataset.marcaTodos, d = lee(), g = grupos(d).find((x) => x.k === k); if (g) { const vis = g.habilitados.filter((p) => coincide(p, S.f)).map((p) => p.id); S.sel[k] = t.checked ? [...new Set([...(S.sel[k] || []), ...vis])] : (S.sel[k] || []).filter((id) => !vis.includes(id)); dibujarG(); } }
    if (cont3 && cont3.dataset.id === 'acreditados' && t.matches('[data-fil^="a:"]')) { S.fa[t.dataset.fil.slice(2)] = t.value; S.pagA = 1; dibujarA(); }
    if (cont2 && cont2.dataset.id === 'lotesgen' && t.matches('[data-lfd],[data-lfh]')) { if (t.matches('[data-lfd]')) S.lfd = t.value; else S.lfh = t.value; S.pag = 1; dibujarL(); }
  });
  document.addEventListener('keydown', (e) => {
    if (modalEl && (modalEl.contains(e.target) || e.key === 'Escape')) {
      if (e.key === 'Escape') { e.stopPropagation(); return cerrar(); }
      if (e.key === 'Enter' && M && M.modo === 'nuevo' && e.target.matches && e.target.matches('input[data-nf]')) { e.preventDefault(); return crearN(); }
      if (e.target.matches && e.target.matches('[data-cerrar][role=button]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); cerrar(); }
      if (e.key === 'Tab') { const f = [...modalEl.querySelectorAll('button:not([disabled]),input,select,[tabindex="0"]')].filter((x) => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    } else if (cont2 && cont2.dataset.id === 'lotesgen' && e.target.matches && e.target.matches('[data-ver]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.sp = e.target.dataset.ver; dibujarL(); }
  });

  // Piezas y datos para otras pantallas propias (Operador externo): mismos componentes y mismo almacén de Entrega.
  window.ACRED_EU = { esc, sinTildes, ico, btn, th, td, tabla, buscador, select, alerta, modalBase, CHK, ahora, hoyIso, p2, quien, UI };
  window.ACRED_ENTREGA = { datos: () => lee(), abrirLote: (id) => { S.dt = 'acred'; S.det = id; S.dq = ''; S.sp = ''; history.pushState(null, '', location.pathname + location.search + '#/lotesgen'); window.dispatchEvent(new PopStateEvent('popstate')); }, agregar: (lista) => { const d = lee(); lista.forEach((x) => d.personas.push(Object.assign({ origen: 'evento', tipoDoc: 'CC', estado: 'HABILITADO', lote: null }, x))); guarda(d); } };
  window.ACRED_PANTALLAS = window.ACRED_PANTALLAS || {};
  // Estado de carga al abrir una pantalla: esqueleto breve antes de pintar (simula la consulta al servidor).
  const SKEL = '<section class="nws-access-permissions ish-perms ish-entrega ish-skel" aria-busy="true" aria-label="Cargando"><div class="ish-skel__t"></div><div class="ish-skel__s"></div><div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content"><div class="ish-skel__b"></div>' + '<div class="ish-skel__f"></div>'.repeat(5) + '</div></div></div></section>';
  const conCarga = (el, id, pinta) => { el.innerHTML = SKEL; setTimeout(() => { if (el.dataset.id === id || !el.dataset.id) pinta(); }, 450); };
  window.ACRED_PANTALLAS.habilitados = { render(el) { cont = el; S.aviso = ''; S.sel = {}; if (!cont.__ligH) { cont.addEventListener('click', en('habilitados', clickG)); cont.__ligH = true; } conCarga(cont, 'habilitados', dibujarG); } };
  window.ACRED_PANTALLAS.acreditados = { render(el) { cont3 = el; S.aviso = ''; if (!cont3.__ligA) { cont3.addEventListener('click', en('acreditados', clickA)); cont3.__ligA = true; } conCarga(cont3, 'acreditados', dibujarA); } };
  window.ACRED_PANTALLAS.lotesgen = { render(el) { cont2 = el; S.aviso = ''; if (!cont2.__ligL) { cont2.addEventListener('click', en('lotesgen', clickL)); cont2.__ligL = true; } conCarga(cont2, 'lotesgen', dibujarL); } };
})();
