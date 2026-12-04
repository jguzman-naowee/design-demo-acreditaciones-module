// Pantalla propia «Certificados de participación» (Entrega): una sola vista con tres pestañas. «Fechas de entrega»: fecha general del
// evento y fecha por deporte (la excepción). Cada persona descarga su certificado desde su perfil cuando llega su fecha.
// «Lotes» y «Vigentes»: generación manual (individual o por deporte) para las excepciones que necesitan el certificado antes.
// Lo que cada rol puede hacer sale de la matriz de Usuarios, fila «Certificados de participación»: Editar = fechas, Crear = generar
// lotes, Descargar = bajar los PDF. Config en `naowee.acreditaciones.certificados`; lotes en `naowee.acreditaciones.certgen`.
(() => {
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sinTildes = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const UI = () => window.ACRED_DATOS;
  const KEY = 'naowee.acreditaciones.certgen', CFG = 'naowee.acreditaciones.certificados';
  const DEPORTES = { ATL: 'Atletismo', BAL3: 'Baloncesto 3x3', NAT: 'Natación' };
  const ESTADOS = { PROCESSING: ['Generando', 'informative'], COMPLETED: ['Completado', 'positive'], FAILED: ['Fallido', 'negative'] };
  // Datos de ejemplo con los que arranca la vista (hasta que se guarda algo, o tras ?reset=1). Los códigos de acreditación de
  // las primeras personas son los del estado de la demo, para que generar de nuevo reemplace su certificado.
  // Un certificado no depende de datos del acreditado (foto, etc.): si falla es del sistema, y se resuelve reintentando.
  const ERR_SIS = 'Error del sistema al generar el PDF. Reintenta; si se repite, avisa a soporte.';
  const ahora = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  const quien = () => (window.__ACRED_PERSONA__ && window.__ACRED_PERSONA__()) || 'Gestor';
  const semilla = () => {
    const c = (n, acred, nombre, documento, rol, fecha, status, batch, error) => ({ id: batch + '-' + n, acred, nombre, documento, rol, fecha, status, batch, error: error || '' });
    const A = 'aaaa1111-0000-4000-8000-00000000000', T = (cuando, quien, txt) => ({ cuando, quien, txt });
    return {
      batches: [
        { id: 's4', kind: 'INDIVIDUAL', sport: null, nombre: 'Juan Esteban Ríos Peña', fecha: '2026-12-30', total: 1, status: 'FAILED', por: 'Jorge Guzman', cuando: '26/11/2026 10:42', error: ERR_SIS, traza: [T('26/11/2026 10:42', 'Jorge Guzman', 'Generó el lote'), T('26/11/2026 10:43', 'Sistema', 'El lote falló: ' + ERR_SIS)] },
        { id: 's3', kind: 'INDIVIDUAL', sport: null, nombre: 'María Camila Arias Díaz', fecha: '2026-12-30', total: 1, status: 'COMPLETED', por: 'Danna Arrieta', cuando: '26/11/2026 09:15', traza: [T('26/11/2026 09:15', 'Danna Arrieta', 'Generó el lote'), T('26/11/2026 09:16', 'Sistema', 'Lote completado')] },
        { id: 's2', kind: 'BULK', sport: 'BAL3', nombre: '', fecha: '2026-12-22', total: 4, status: 'COMPLETED', por: 'Danna Arrieta', cuando: '25/11/2026 16:30', traza: [T('25/11/2026 16:30', 'Danna Arrieta', 'Generó el lote'), T('25/11/2026 16:33', 'Sistema', 'Lote completado')] },
        { id: 's1', kind: 'BULK', sport: 'ATL', nombre: '', fecha: '2026-12-20', total: 1, status: 'COMPLETED', por: 'Danna Arrieta', cuando: '25/11/2026 11:05', traza: [T('25/11/2026 11:05', 'Danna Arrieta', 'Generó el lote'), T('25/11/2026 11:06', 'Sistema', 'Lote completado')] }
      ],
      certs: [
        c(1, A + '3', 'Juan Esteban Ríos Peña', '150001004055', 'Cuerpo de prensa', '2026-12-30', 'FAILED', 's4', ERR_SIS),
        c(1, A + '2', 'María Camila Arias Díaz', '150001003081', 'Delegado', '2026-12-30', 'COMPLETED', 's3'),
        c(1, 'bal-1', 'Camilo Torres Ibarra', '150001011021', 'Deportista', '2026-12-22', 'COMPLETED', 's2'),
        c(2, 'bal-2', 'Sofía Mejía Cardona', '150001011087', 'Deportista', '2026-12-22', 'COMPLETED', 's2'),
        c(3, 'bal-3', 'Daniel Ospina Ruiz', '150001011132', 'Deportista', '2026-12-22', 'COMPLETED', 's2'),
        c(4, 'bal-4', 'Valentina Rojas León', '150001011176', 'Deportista', '2026-12-22', 'COMPLETED', 's2'),
        c(1, A + '1', 'Andrés Camilo Martínez Rodríguez', '150001002001', 'Deportista', '2026-12-20', 'COMPLETED', 's1')
      ]
    };
  };
  const lee = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) return d; } catch (x) {} return semilla(); };
  const guarda = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (x) {} };
  const config = () => { try { return JSON.parse(localStorage.getItem(CFG) || 'null') || { enabled: true, general: '', deportes: {} }; } catch (x) { return { enabled: true, general: '', deportes: {} }; } };
  const fechaTxt = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
  const activos = () => { const e = window.__ACRED_ESTADO__, vistos = new Set(); return ((e && e.accreditations) || []).filter((a) => { if (a.status !== 'ACTIVE' || vistos.has(a.document_number)) return false; vistos.add(a.document_number); return true; }); };
  const rolTxt = (a) => String(a.role_name || '').replace(/\s*\([A-Z_]+\)$/, '');

  const puede = (a) => { const f = window.__ACRED_PERMISO__; return f ? !!f('certificados', a) : true; };
  const S = { tab: '', q: '', ql: '', fl: '', pag: 1, modal: null, gen: null, aviso: '', cfg: null, ver: false };
  const guardaCfg = (c) => { try { localStorage.setItem(CFG, JSON.stringify(c)); return true; } catch (x) { return false; } };
  let cont = null, modalEl = null, opener = null, tAv = null, tGen = null, tRe = null;

  const badge = (st) => { const [t, th] = ESTADOS[st] || [st, 'neutral']; return `<span class="nwt-badge nwt-badge--vignette" role="status" nwt-theme="${th}" nwt-size="medium" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">${esc(t)}</div></div></span>`; };
  const alerta = (th, txt) => `<div class="nwt-alert nwt-alert--visible" nwt-theme="${th}" nwt-variant="quiet" role="status"><div class="nwt-alert__content"><div class="nwt-alert__icon"><div class="nwt-icon"><i class="naotech-icon-info"></i></div></div><span class="nwt-alert__label">${esc(txt)}</span></div></div>`;
  const ico = (nombre, etiqueta, attrs) => `<span class="nwt-icon-button" nwt-variant="mute" nwt-size="medium"><button type="button" class="nwt-icon-button__content" aria-label="${esc(etiqueta)}" title="${esc(etiqueta)}" ${attrs}><div class="nwt-icon"><i class="naotech-icon-${nombre}"></i></div></button></span>`;
  // El motivo del fallo va en un icono junto al estado (tooltip), no como texto en la fila.
  const estadoF = (st, motivo) => badge(st) + (st === 'FAILED' ? `<span class="ish-cert-aviso" role="img" aria-label="${esc(motivo || ERR_SIS)}" title="${esc(motivo || ERR_SIS)}"><div class="nwt-icon"><i class="naotech-icon-caution"></i></div></span>` : '');
  const th = (c, t) => `<th class="nwt-datatable__title ${c}">${t}</th>`;
  const td = (c, h) => `<td class="nwt-datatable__cell ${c}">${h}</td>`;
  const tabla = (cab, filas) => `<div class="nwt-datatable"><div class="nwt-datatable__table"><table><thead class="nwt-datatable__head"><tr class="nwt-datatable__header">${cab}</tr></thead><tbody class="nwt-datatable__body">${filas}</tbody></table></div></div>`;

  const vigentes = () => { const q = sinTildes(S.q.trim()); return lee().certs.filter((c) => !q || sinTildes(c.nombre + ' ' + c.documento).includes(q)); };
  const tabs = (nl, nv, nf) => `<div class="ish-tabs"><div class="nwt-tabs"><div class="nwt-tabs__list" role="tablist" aria-label="Certificados"><div class="nwt-tabs__divider"></div>` +
    [['fechas', 'Fechas de entrega', nf], ['lotes', 'Lotes de generación', nl], ['vigentes', 'Certificados vigentes', nv]].map(([k, t, n]) => `<button type="button" role="tab" class="nwt-tabs__tab nwt-tabs__tab--auto${S.tab === k ? ' nwt-tabs__tab--active' : ''}" aria-selected="${S.tab === k}" data-tab="${k}" data-key="tab-${k}"><span class="nwt-tabs__label"><span class="nwt-tabs__label-text">${t}${n === '' ? '' : ` (${n})`}</span></span></button>`).join('') +
    `<span class="nwt-tabs__indicator" aria-hidden="true"></span></div></div></div>`;
  const pildora = () => { const l = cont && cont.querySelector('.nwt-tabs__list'), a = l && l.querySelector('.nwt-tabs__tab--active'), p = l && l.querySelector('.nwt-tabs__indicator'); if (!a || !p) return; p.style.transition = 'none'; p.style.width = a.offsetWidth + 'px'; p.style.insetInlineStart = a.offsetLeft + 'px'; void p.offsetWidth; p.style.transition = ''; };
  // Fechas: la general del evento y una por deporte de la fase. Un deporte con otra fecha es una excepción (antes o después).
  const sw = (on, edita) => `<div class="nwt-switch${on ? ' nwt-switch--checked' : ''}" role="switch" tabindex="${edita ? 0 : -1}" aria-checked="${on}" aria-labelledby="cert-sw"${edita ? ' data-habilitar' : ' aria-disabled="true"'} data-key="sw"><div class="nwt-switch__component"><div class="nwt-switch__component__element"></div></div></div>`;
  const filaF = (clave, rotulo, valor, req, edita) => {
    const c = S.cfg, err = req && S.ver && !valor, g = c.general;
    let marca = '';
    if (!req) marca = !valor ? `<small class="nwt-smalltext-font-regular ish-cert-sub">${g ? `Usa la fecha general (${fechaTxt(g)})` : 'Usa la fecha general'}</small>` : g && valor !== g ? `<span class="nwt-badge nwt-badge--vignette ish-cert-exc" nwt-theme="caution" nwt-size="small" nwt-variant="quiet"><div class="nwt-badge__content"><div class="nwt-badge__label">Excepción · ${valor < g ? 'antes' : 'después'}</div></div></span>` : '';
    return `<div class="ish-cert-fila${req ? ' ish-cert-fila--general' : ''}"><div><span class="nwt-text-font-medium">${esc(rotulo)}</span>${marca}</div><div class="ish-cert-fecha"><div class="nwt-text-field"><div class="nwt-input-box${err ? ' nwt-input-box--error' : ''}"><div class="nwt-input-box__content"><label class="nwt-input-box__label">Fecha de entrega${req ? '<span class="nwt-input-box__required">*</span>' : ''}</label><div class="nwt-input-box__control"><input class="nwt-text-field__input" type="date" value="${esc(valor || '')}" data-cfecha="${clave}" data-key="f-${clave}" aria-label="Fecha de entrega · ${esc(rotulo)}"${req ? ' aria-required="true"' : ''}${edita ? '' : ' disabled'}></div></div></div></div>${err ? '<p class="ish-err" role="alert" data-err="general">Este campo debe diligenciarse.</p>' : ''}</div></div>`;
  };
  const panelFechas = () => {
    const c = S.cfg, edita = puede('editar');
    return `<div class="ish-val-top">${sw(c.enabled, edita)}<span id="cert-sw" class="nwt-text-font-medium">Generación de certificados habilitada</span></div>` +
      `<p class="nwt-smalltext-font-regular ish-cert-s">Con la fecha general, todas las personas del evento descargan su certificado desde su perfil ese día. A un deporte se le puede dar otra fecha: es una excepción de entrega, antes o después de la general. Un deporte sin fecha usa la general.</p>` +
      `<div class="ish-cert-filas">${filaF('general', 'Fecha general del evento', c.general, true, edita)}${Object.keys(DEPORTES).map((k) => filaF(k, DEPORTES[k], c.deportes[k], false, edita)).join('')}</div>` +
      (edita ? `<div class="ish-cert-pie"><button type="button" class="nwt-button" nwt-variant="loud" nwt-size="medium" data-guardar-f data-key="guardar"><span class="nwt-button__content">Guardar fechas</span></button></div>` : `<p class="nwt-smalltext-font-regular ish-cert-s">Tu rol no puede cambiar las fechas.</p>`);
  };
  const dibujar = () => {
    if (!cont) return;
    clearTimeout(tAv); if (S.aviso) tAv = setTimeout(() => { S.aviso = ''; const e = cont && cont.querySelector('.ish-guardado'); if (e) e.textContent = ''; }, 4000);
    const foco = document.activeElement && cont.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    if (!S.tab) S.tab = 'fechas'; if (!S.cfg) S.cfg = config();
    const d = lee(), generando = S.gen && S.gen.estado === 'generando';
    const ql = sinTildes(S.ql.trim()), lf = d.batches.filter((b) => (!ql || sinTildes((b.sport ? DEPORTES[b.sport] || b.sport : b.nombre || 'Individual') + ' ' + (b.por || '')).includes(ql)) && (!S.fl || b.fecha === S.fl));
    const TAM = UI().TAM, pagsL = Math.max(1, Math.ceil(lf.length / TAM)); if (S.pag > pagsL && S.tab === 'lotes') S.pag = pagsL;
    const bl = S.tab === 'lotes' ? lf.slice((S.pag - 1) * TAM, S.pag * TAM) : [];
    const lotes = lf.length
      ? tabla(th('nwt-width-xs-22-5', 'Lote') + th('nwt-width-xs-12-5', 'Tipo') + th('nwt-width-xs-15', 'Fecha de entrega') + th('nwt-width-xs-12-5', 'Certificados') + th('nwt-width-xs-17-5', 'Generado por') + th('nwt-width-xs-20', 'Estado'),
        bl.map((b) => `<tr class="nwt-datatable__record">${td('nwt-width-xs-22-5', `<span class="nwt-text-font-medium">${esc(b.sport ? DEPORTES[b.sport] || b.sport : b.nombre || 'Individual')}</span>`)}${td('nwt-width-xs-12-5', b.kind === 'BULK' ? 'Por deporte' : 'Individual')}${td('nwt-width-xs-15', fechaTxt(b.fecha))}${td('nwt-width-xs-12-5', b.total)}${td('nwt-width-xs-17-5', `<div>${esc(b.por || '—')}<small class="nwt-smalltext-font-regular ish-cert-sub">${esc(b.cuando || '')}</small></div>`)}${td('nwt-width-xs-20', `<div class="ish-cert-est">${estadoF(b.status, b.error)}${b.status === 'COMPLETED' && puede('descargar') ? ico('download', 'Descargar los certificados del lote', `data-pdf="${esc(b.id)}" data-key="pdf-${esc(b.id)}"`) : b.status === 'FAILED' && puede('crear') ? ico('refresh', 'Reintentar el lote', `data-reintentar="${esc(b.id)}" data-key="re-${esc(b.id)}"${generando ? ' disabled' : ''}`) : ''}</div>`)}</tr>`).join('')) + UI().paginador(S.pag, pagsL)
      : UI().vacioHTML(!!(S.ql || S.fl), 'Aún no se han generado certificados para este evento.', 'Ningún lote coincide con la búsqueda.');
    const todos = vigentes(), pags = Math.max(1, Math.ceil(todos.length / TAM)); if (S.tab === 'vigentes' && S.pag > pags) S.pag = pags;
    const l = todos.slice((S.pag - 1) * TAM, S.pag * TAM);
    const certs = l.length
      ? tabla(th('nwt-width-xs-30', 'Nombre') + th('nwt-width-xs-17-5', 'Documento') + th('nwt-width-xs-20', 'Rol') + th('nwt-width-xs-15', 'Fecha de entrega') + th('nwt-width-xs-17-5', 'Estado'),
        l.map((c) => `<tr class="nwt-datatable__record">${td('nwt-width-xs-30', `<span class="nwt-text-font-medium">${esc(c.nombre)}</span>`)}${td('nwt-width-xs-17-5', esc(c.documento))}${td('nwt-width-xs-20', esc(c.rol))}${td('nwt-width-xs-15', fechaTxt(c.fecha))}${td('nwt-width-xs-17-5', `<div class="ish-cert-est">${estadoF(c.status, c.error)}${c.status === 'FAILED' ? (puede('crear') ? ico('refresh', 'Reintentar el certificado', `data-reintentar="${esc(c.batch)}" data-cert="${esc(c.id)}" data-key="rc-${esc(c.id)}"${generando ? ' disabled' : ''}`) : '') : ''}</div>`)}</tr>`).join('')) + UI().paginador(S.pag, pags)
      : UI().vacioHTML(!!S.q, 'Genera el primero por deporte o de forma individual.', 'Ningún certificado coincide con la búsqueda.');
    const aviso = !S.gen ? '' : generando ? alerta('informative', 'Generando certificados… El PDF de cada persona tarda unos segundos.') : S.gen.error ? alerta('negative', S.gen.error) : alerta('positive', `Listo: ${S.gen.total} ${S.gen.total === 1 ? 'certificado' : 'certificados'} con fecha de entrega ${fechaTxt(S.gen.fecha)}.`);
    const btn = (v, attrs, txt) => `<button type="button" class="nwt-button" nwt-variant="${v}" nwt-size="medium" ${attrs}${generando ? ' disabled' : ''}><span class="nwt-button__content">${txt}</span></button>`;
    cont.innerHTML =
      `<section class="nws-access-permissions ish-perms ish-cert"><div class="nws-access-permissions__header"><div class="nws-access-permissions__description"><span class="nwt-h5-font-bold">Certificados de participación</span>` +
      `<small class="nwt-smalltext-font-regular">Define desde qué fecha cada persona descarga su certificado desde su perfil. Si alguien lo necesita antes, genéralo a mano: individual o por deporte.</small></div>` +
      `<div class="nws-access-permissions__actions"><span class="ish-guardado" role="status" aria-live="polite">${esc(S.aviso)}</span>${puede('crear') ? btn('mute', 'data-nuevo="individual" data-key="ind"', 'Generar individual') + btn('loud', 'data-nuevo="sport" data-key="dep"', 'Generar por deporte') : ''}</div></div>${aviso}` +
      `<div class="nwt-card" nwt-variant="quiet" nwt-size="medium"><div class="nwt-card__body"><div class="nwt-card__content">${tabs(d.batches.length, todos.length, '')}` +
      (S.tab === 'fechas' ? panelFechas() : S.tab === 'lotes' ? `<div class="ish-filtros"><div class="ish-busca"><div class="nwt-searchbox"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><div class="nwt-searchbox__container"><div class="nwt-icon"><i class="naotech-icon-search"></i></div><input class="nwt-searchbox__input" placeholder="Buscar por lote o quién lo generó" type="text" value="${esc(S.ql)}" data-buscarl data-key="buscarl" aria-label="Buscar lotes"></div></div></div></div></div></div>` +
        `<div class="ish-filtro-fecha"><div class="nwt-text-field"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><input class="nwt-text-field__input" type="date" value="${esc(S.fl)}" data-fl data-key="fl" aria-label="Filtrar por fecha de entrega" title="Filtrar por fecha de entrega"></div></div></div></div></div></div>` +
        alerta('informative', 'La generación manual es para las excepciones: sirve cuando un deporte o una persona necesita el certificado antes de su fecha de entrega. Se genera, se descarga y se envía.') + lotes
        : `<div class="ish-filtros"><div class="ish-busca"><div class="nwt-searchbox"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><div class="nwt-searchbox__container"><div class="nwt-icon"><i class="naotech-icon-search"></i></div>` +
          `<input class="nwt-searchbox__input" placeholder="Buscar por nombre o documento" type="text" value="${esc(S.q)}" data-buscar data-key="buscar" aria-label="Buscar certificados"></div></div></div></div></div></div></div>${certs}`) +
      `</div></div></div></section>`;
    pildora();
    if (foco) { const e = [...cont.querySelectorAll('[data-key]')].find((x) => x.dataset.key === foco); if (e) { e.focus(); if (e.matches('[data-buscar],[data-buscarl]')) e.setSelectionRange(e.value.length, e.value.length); } }
  };

  // ── Modal ──────────────────────────────────────────────────────────────────
  const candidatos = (f) => { const q = sinTildes(f.q.trim()); return activos().filter((a) => !q || sinTildes(a.full_name + ' ' + a.document_number).includes(q)); };
  const er = (f) => (f.ver && !(S.modal.modo === 'sport' ? f.sport : f.picked) ? `<p class="ish-err" role="alert" data-err="sel">${S.modal.modo === 'sport' ? 'Selecciona el deporte.' : 'Selecciona un acreditado.'}</p>` : '');
  const listaCand = (f) => { const l = candidatos(f); return l.length ? l.map((a) => `<button type="button" class="ish-cand${f.picked === a.code ? ' on' : ''}" data-cand="${esc(a.code)}" data-key="c-${esc(a.code)}"><span class="nwt-text-font-medium">${esc(a.full_name)}</span><span class="nwt-smalltext-font-regular">${esc(a.document_number)}${rolTxt(a) ? ' · ' + esc(rolTxt(a)) : ''}</span></button>`).join('') : '<span class="nwt-smalltext-font-regular">Sin acreditados activos que coincidan.</span>'; };
  const modalHTML = () => {
    const m = S.modal, f = m.f, sp = m.modo === 'sport', titulo = sp ? 'Generar certificados por deporte' : 'Generar certificado individual';
    const campo = sp
      ? `<div class="nwt-dropdown ish-sel ish-sel--full"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label" for="ish-dep">Deporte<span class="nwt-input-box__required">*</span></label><div class="nwt-input-box__control"><div class="nwt-dropdown__content"><select id="ish-dep" class="ish-sel__in" data-deporte data-key="dep"><option value=""${f.sport ? '' : ' selected'} disabled>Selecciona el deporte</option>${Object.keys(DEPORTES).map((k) => `<option value="${k}"${f.sport === k ? ' selected' : ''}>${esc(DEPORTES[k])}</option>`).join('')}</select><div class="nwt-dropdown__chevron" aria-hidden="true"><div class="nwt-icon"><i class="naotech-icon-chevron-down"></i></div></div></div></div></div></div></div>`
      : `<div class="ish-busca"><div class="nwt-searchbox"><div class="nwt-input-box"><div class="nwt-input-box__content"><div class="nwt-input-box__control"><div class="nwt-searchbox__container"><div class="nwt-icon"><i class="naotech-icon-search"></i></div><input class="nwt-searchbox__input" placeholder="Buscar acreditado por nombre o documento" type="text" value="${esc(f.q)}" data-bq data-key="bq" aria-label="Buscar acreditado"></div></div></div></div></div></div><div class="ish-cands" data-cands>${listaCand(f)}</div>`;
    return `<div class="nwt-modal nwt-modal--visible nws-accreditations-module nws-access-permission-modal ish-modal" role="dialog" aria-modal="true" aria-label="${titulo}"><div class="nwt-modal__content"><div class="nwt-modal__header"><div class="nwt-modal__header__description"><span class="ish-modal__t">${titulo}</span></div>` +
      `<span class="nwt-modal__close" role="button" tabindex="0" aria-label="Cerrar" data-cerrar><div class="nwt-icon"><i class="naotech-icon-close"></i></div></span></div><div class="nwt-modal__component"><div class="nws-access-permission-modal__body"><div class="naotech-grid naotech-grid--4">` +
      `<div class="naotech-col--4">${campo}${er(f)}</div>` +
      `<div class="naotech-col--4"><div class="nwt-text-field"><div class="nwt-input-box"><div class="nwt-input-box__content"><label class="nwt-input-box__label">Fecha de entrega</label><div class="nwt-input-box__control"><input class="nwt-text-field__input" type="date" value="${esc(f.fecha)}" data-fecha data-key="fecha" aria-label="Fecha de entrega"></div></div></div></div><p class="nwt-smalltext-font-regular ish-cert-s">Opcional. Pisa la fecha configurada en Parametrización.</p></div>` +
      `</div></div><footer class="nws-access-permission-modal__footer ish-modal__footer"><button type="button" class="nwt-button" nwt-variant="quiet" nwt-size="large" data-cerrar><span class="nwt-button__content">Cancelar</span></button><button type="button" class="nwt-button" nwt-variant="loud" nwt-size="large" data-generar><span class="nwt-button__content">Generar</span></button></footer></div></div><div class="nwt-modal__backdrop" data-cerrar></div></div>`;
  };
  const montar = (foco) => {
    const rep = !!modalEl; if (modalEl) modalEl.remove();
    modalEl = document.createElement('div'); modalEl.id = 'ish-modal-certgen'; modalEl.innerHTML = modalHTML(); if (rep) modalEl.classList.add("ish-remonta");
    modalEl.querySelectorAll('[data-err]').forEach((p) => { const pe = p.previousElementSibling; if (pe) { const ib = pe.matches('.nwt-input-box') ? pe : pe.querySelector('.nwt-input-box'); if (ib) ib.classList.add('nwt-input-box--error'); } });
    document.body.append(modalEl);
    const e = foco && [...modalEl.querySelectorAll('[data-key]')].find((x) => x.dataset.key === foco); (e || modalEl.querySelector('select,input,[data-cerrar]')).focus();
  };
  const abrir = (modo) => { opener = document.activeElement; S.modal = { modo, f: { sport: '', fecha: '', q: '', picked: '', ver: false } }; montar(modo === 'sport' ? 'dep' : 'bq'); };
  const cerrar = () => { if (modalEl) { modalEl.remove(); modalEl = null; } S.modal = null; if (opener && document.contains(opener)) opener.focus(); };

  // ── Generar (simulado) ─────────────────────────────────────────────────────
  const fallo = (msg) => { S.gen = { estado: 'error', error: msg }; dibujar(); };
  const generar = () => {
    const m = S.modal, f = m.f, sp = m.modo === 'sport';
    if (!(sp ? f.sport : f.picked)) { f.ver = true; return montar(); }
    const cfg = config(), fecha = f.fecha || (sp && cfg.deportes[f.sport]) || cfg.general;
    cerrar(); S.tab = 'lotes'; S.pag = 1;
    if (!cfg.enabled) return fallo('La generación de certificados está deshabilitada. Habilítala en Parametrización › Certificados.');
    if (!fecha) return fallo('No hay fecha de entrega. Configura la fecha general en Parametrización › Certificados o indica una en el modal.');
    const gente = sp ? activos().filter((a) => (a.sport_codes || []).includes(f.sport)) : activos().filter((a) => a.code === f.picked);
    if (!gente.length) return fallo('No hay acreditados activos en ese deporte.');
    const d = lee(), id = 'b' + Date.now(), previos = new Set(gente.map((a) => a.code));
    d.certs = d.certs.filter((c) => !previos.has(c.acred));
    d.batches.unshift({ id, kind: sp ? 'BULK' : 'INDIVIDUAL', sport: sp ? f.sport : null, nombre: sp ? '' : gente[0].full_name, fecha, total: gente.length, status: 'PROCESSING', por: quien(), cuando: ahora(), traza: [{ cuando: ahora(), quien: quien(), txt: 'Generó el lote' }] });
    gente.forEach((a, i) => d.certs.unshift({ id: id + '-' + i, acred: a.code, nombre: a.full_name, documento: a.document_number, rol: rolTxt(a), fecha, status: 'PROCESSING', batch: id }));
    guarda(d); S.gen = { estado: 'generando', total: gente.length, fecha }; dibujar();
    clearTimeout(tGen);
    tGen = setTimeout(() => {
      const x = lee(); x.batches.forEach((b) => { if (b.id === id) { b.status = 'COMPLETED'; b.traza.push({ cuando: ahora(), quien: 'Sistema', txt: 'Lote completado' }); } }); x.certs.forEach((c) => { if (c.batch === id) c.status = 'COMPLETED'; }); guarda(x);
      S.gen = { estado: 'listo', total: gente.length, fecha }; if (cont && cont.dataset.id === 'certgen') dibujar();
    }, 1500);
  };
  // Reintento: repite solo lo fallido (un certificado o todo el lote) con la misma fecha, y queda en la trazabilidad del lote.
  const reintentar = (bid, cid) => {
    const d = lee(), b = d.batches.find((x) => x.id === bid); if (!b) return;
    const falla = d.certs.filter((c) => c.batch === bid && c.status === 'FAILED' && (!cid || c.id === cid)); if (!falla.length) return;
    falla.forEach((c) => { c.status = 'PROCESSING'; c.error = ''; });
    b.status = 'PROCESSING'; b.error = ''; b.traza = b.traza || [];
    b.traza.push({ cuando: ahora(), quien: quien(), txt: cid ? `Reintentó el certificado de ${falla[0].nombre}` : 'Reintentó el lote' });
    guarda(d); S.gen = { estado: 'generando', total: falla.length, fecha: b.fecha }; dibujar();
    clearTimeout(tGen);
    tGen = setTimeout(() => {
      const x = lee(), bb = x.batches.find((y) => y.id === bid);
      x.certs.forEach((c) => { if (c.batch === bid && c.status === 'PROCESSING') c.status = 'COMPLETED'; });
      bb.status = x.certs.some((c) => c.batch === bid && c.status === 'FAILED') ? 'FAILED' : 'COMPLETED';
      bb.traza.push({ cuando: ahora(), quien: 'Sistema', txt: bb.status === 'COMPLETED' ? 'Lote completado' : 'Quedan certificados con error' }); guarda(x);
      S.gen = { estado: 'listo', total: falla.length, fecha: b.fecha }; if (cont && cont.dataset.id === 'certgen') dibujar();
    }, 1500);
  };
  const guardarFechas = () => {
    if (!S.cfg.general) { S.ver = true; S.aviso = ''; dibujar(); const i = cont.querySelector('[data-cfecha="general"]'); if (i) i.focus(); return; }
    S.ver = false; S.aviso = guardaCfg(S.cfg) ? 'Fechas guardadas' : 'No se pudo guardar'; dibujar();
  };
  // PDF mínimo en el navegador: en la demo no hay servidor que lo genere.
  // Descarga del lote: un PDF con una página por certificado (en el producto real son un PDF por persona).
  const descargarLote = (bid) => {
    const d = lee(), b = d.batches.find((x) => x.id === bid), cs = d.certs.filter((c) => c.batch === bid && c.status === 'COMPLETED'); if (!b || !cs.length) return;
    const t = (x) => String(x).replace(/[^\x20-\x7e]/g, '?').replace(/([()\\])/g, '\\$1');
    const obj = ['', '']; const kids = [];
    cs.forEach((c) => {
      const flujo = `BT /F1 20 Tf 72 700 Td (Certificado de participacion) Tj 0 -40 Td /F1 14 Tf (${t(c.nombre)}) Tj 0 -24 Td (Documento ${t(c.documento)}) Tj 0 -24 Td (Se entrega el ${t(fechaTxt(c.fecha))}) Tj ET`;
      const n = obj.length + 1; kids.push(`${n} 0 R`);
      obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${n + 1} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`, `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`);
    });
    obj[0] = '<< /Type /Catalog /Pages 2 0 R >>'; obj[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
    // El objeto 3 es la fuente: se reubica al final y se ajustan las referencias.
    const fuente = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'; obj.push(fuente);
    const idF = obj.length; let pdf = '%PDF-1.4\n'; const pos = [];
    obj.forEach((o, i) => { pos.push(pdf.length); pdf += `${i + 1} 0 obj\n${o.replace(/\/F1 3 0 R/g, `/F1 ${idF} 0 R`).replace(/^(<< \/Type \/Page \/Parent 2 0 R)/, '$1')}\nendobj\n`; });
    const xr = pdf.length; pdf += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
    a.download = 'certificados-' + (b.sport || sinTildes(b.nombre).replace(/\s+/g, '-')) + '-' + b.fecha + '.pdf'; document.body.append(a); a.click(); a.remove();
  };

  // ── Eventos ────────────────────────────────────────────────────────────────
  const onClick = (e) => {
    const q = (s) => e.target.closest(s); let b;
    if (q('[data-habilitar]')) { S.cfg.enabled = !S.cfg.enabled; return dibujar(); }
    if (q('[data-guardar-f]')) return guardarFechas();
    if ((b = q('[data-tab]'))) { if (S.tab !== b.dataset.tab) { S.tab = b.dataset.tab; S.pag = 1; dibujar(); } return; }
    if ((b = q('[data-pag]'))) { S.pag += b.dataset.pag === 'next' ? 1 : -1; return dibujar(); }
    if (q('[data-limpiar]')) { S.q = ''; S.ql = ''; S.fl = ''; S.pag = 1; return dibujar(); }
    if ((b = q('[data-nuevo]'))) return abrir(b.dataset.nuevo);
    if ((b = q('[data-reintentar]'))) return reintentar(b.dataset.reintentar, b.dataset.cert);
    if ((b = q('[data-pdf]'))) return descargarLote(b.dataset.pdf);
  };
  document.addEventListener('click', (e) => {
    if (!modalEl || !modalEl.contains(e.target)) return;
    const q = (s) => e.target.closest(s); let b;
    if (q('[data-cerrar]')) return cerrar();
    if (q('[data-generar]')) return generar();
    if ((b = q('[data-cand]'))) { S.modal.f.picked = b.dataset.cand; modalEl.querySelectorAll('[data-cand]').forEach((x) => x.classList.toggle('on', x === b)); const p = modalEl.querySelector('[data-err]'); if (p) p.remove(); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (modalEl && modalEl.contains(t) && S.modal) {
      const f = S.modal.f;
      if (t.matches('[data-fecha]')) f.fecha = t.value;
      else if (t.matches('[data-bq]')) { f.q = t.value; const c = modalEl.querySelector('[data-cands]'); if (c) c.innerHTML = listaCand(f); }
    } else if (cont && cont.dataset.id === 'certgen' && cont.contains(t) && t.matches('[data-cfecha]')) { const k = t.dataset.cfecha; if (k === 'general') S.cfg.general = t.value; else S.cfg.deportes[k] = t.value; if (S.ver && S.cfg.general) S.ver = false;
    } else if (cont && cont.dataset.id === 'certgen' && cont.contains(t) && t.matches('[data-buscarl]')) { S.ql = t.value; S.pag = 1; dibujar();
    } else if (cont && cont.dataset.id === 'certgen' && cont.contains(t) && t.matches('[data-buscar]')) { S.q = t.value; S.pag = 1; dibujar(); }
  });
  document.addEventListener('change', (e) => { const t = e.target; if (cont && cont.dataset.id === 'certgen' && cont.contains(t) && t.matches('[data-fl]')) { S.fl = t.value; S.pag = 1; return dibujar(); }
    if (cont && cont.dataset.id === 'certgen' && cont.contains(t) && t.matches('[data-cfecha]')) return dibujar(); if (modalEl && modalEl.contains(t) && t.matches('[data-deporte]')) { S.modal.f.sport = t.value; const p = modalEl.querySelector('[data-err]'); if (p) p.remove(); } });
  document.addEventListener('keydown', (e) => {
    if (cont && cont.dataset.id === 'certgen' && e.target.matches && e.target.matches('[role=switch][data-habilitar]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); S.cfg.enabled = !S.cfg.enabled; return dibujar(); }
    if (!modalEl || !(modalEl.contains(e.target) || e.key === 'Escape')) return;
    if (e.key === 'Escape') { e.stopPropagation(); return cerrar(); }
    if (e.target.matches && e.target.matches('[data-cerrar][role=button]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); cerrar(); }
    if (e.key === 'Tab') { const f = [...modalEl.querySelectorAll('button:not([disabled]),input,select,[tabindex="0"]')].filter((x) => x.offsetParent); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });

  window.ACRED_CERT = { lee }; // el historial de los perfiles lee de acá quién generó cada lote
  window.ACRED_PANTALLAS = window.ACRED_PANTALLAS || {};
  window.ACRED_PANTALLAS.certgen = {
    render(el) {
      cont = el; S.aviso = ''; S.modal = null; S.cfg = config(); S.ver = false; S.tab = ''; S.ql = ''; S.fl = ''; if (S.gen && S.gen.estado === 'generando') S.gen = null;
      if (!cont.__ligadoG) { cont.addEventListener('click', (e) => { if (cont.dataset.id === 'certgen') onClick(e); }); cont.__ligadoG = true; }
      dibujar();
    }
  };
})();
