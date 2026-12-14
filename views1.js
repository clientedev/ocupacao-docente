/* Shell, Dashboard, Mapa de Ocupação, Encontrar Docente, Calendário Anual */
'use strict';
var PAGES = {};
var NAV = [
  ['inicio', 'Início', 'house'], ['dashboard', 'Dashboard', 'layout-dashboard'], ['mapa', 'Mapa de Ocupação', 'grid-3x3'], ['encontrar', 'Encontrar Docente', 'user-search'], ['calendario', 'Calendário Anual', 'calendar-days'],
  ['sec', 'Cursos'], ['ct', 'Cursos Técnicos', 'graduation-cap'], ['cai', 'Aprendizagem Industrial', 'wrench'], ['fic', 'Cursos FIC', 'clock-3'],
  ['sec', 'Cadastros'], ['docentes', 'Docentes', 'users'], ['matriz', 'Matriz de Habilitação', 'table-2'], ['ucs', 'Unidades Curriculares', 'book-open'], ['turmas', 'Turmas', 'layers'], ['salas', 'Salas', 'door-open'],
  ['sec', 'Gestão'], ['relatorios', 'Relatórios', 'file-bar-chart'], ['importacao', 'Importação de Planilhas', 'file-spreadsheet'], ['config', 'Configurações', 'settings']
];
function shell() {
  document.body.innerHTML = '<div class="app"><nav class="side" aria-label="Menu"><div class="brand"><div class="mk">1.08</div><div><b>Ocupação Docente</b><small><b style="display:inline;color:var(--brand);font-size:12px">SENAI-SP</b> · CFP 1.08</small></div></div><div class="nav">' +
    NAV.map(function (n) { return n[0] === 'sec' ? '<div class="sec">' + n[1] + '</div>' : '<a href="#' + n[0] + '" data-nav="' + n[0] + '">' + icon(n[2]) + n[1] + '</a>'; }).join('') +
    '</div><div class="foot">feito por <a href="https://www.linkedin.com/in/gabriel-eduardo-almeida/" target="_blank" rel="noopener">Gabriel Eduardo Almeida</a></div></nav>' +
    '<div class="main"><div class="strip"></div><header class="top"><button class="btn ghost burger" data-burger aria-label="Abrir menu">' + icon('menu') + '</button><div class="search">' + icon('search') + '<input id="gsearch" placeholder="Buscar docente, componente, sigla, turma…" autocomplete="off"><div class="sres" hidden></div></div>' +
    '<button class="btn" data-assist>' + icon('sparkles') + '<span class="lbl">Assistente</span></button><div class="status"><span class="dot" id="sdot"></span><span class="lbl" id="stxt">Carregando…</span></div></header><main class="content" id="content"></main></div></div><div class="toasts" aria-live="polite"></div>';
  paintIcons();
  $('[data-burger]').onclick = function () { $('.side').classList.toggle('open'); };
  $('.nav').addEventListener('click', function () { $('.side').classList.remove('open'); });
  $('[data-assist]').onclick = assistente;
  var gs = $('#gsearch'), sr = $('.sres');
  gs.addEventListener('input', function () {
    var q = norm(gs.value); if (q.length < 2) { sr.hidden = true; return; }
    var D = App.D, r = [];
    D.docentes.forEach(function (d) { if (norm(d.nome).indexOf(q) >= 0 || d.grafias.some(function (g) { return norm(g).indexOf(q) >= 0; })) r.push(['users', d.nome, 'Docente', function () { perfilDocente(d.id); }]); });
    D.ucs.forEach(function (u) { if (norm(u.nome).indexOf(q) >= 0 || norm(u.sigla) === q) r.push(['book-open', u.sigla + ' — ' + u.nome, D.curso[u.cursoId].nome + ' · ' + u.termo, function () { detalheUC(u.id); }]); });
    var tt = {}; D.W.forEach(function (w) { if (w.turma && norm(w.rotulo + ' ' + w.turma).indexOf(q) >= 0 && !tt[w.rotulo]) { tt[w.rotulo] = 1; r.push(['layers', w.rotulo, 'Turma / ocupação', function () { App.fs.mapa = { turma: [w.turma] }; go('mapa'); }]); } });
    sr.innerHTML = r.slice(0, 14).map(function (x, i) { return '<button data-i="' + i + '">' + icon(x[0]) + '<span><b>' + esc(x[1]) + '</b><br><span class="small muted">' + esc(x[2]) + '</span></span></button>'; }).join('') || '<div class="empty">Nada encontrado</div>';
    sr.hidden = false; paintIcons(); sr._r = r;
  });
  sr.addEventListener('click', function (e) { var b = e.target.closest('button[data-i]'); if (!b) return; sr.hidden = true; gs.value = ''; sr._r[+b.dataset.i][3](); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.search')) sr.hidden = true; });
}
function setStatus() {
  var d = $('#sdot'), t = $('#stxt'); if (!d) return;
  if (App.mode === 'db') { d.className = 'dot ok'; t.textContent = 'Banco de dados compartilhado' + (App.canWrite ? '' : ' · somente leitura'); }
  else if (App.mode === 'local') { d.className = 'dot warn'; t.textContent = 'Modo local (salvo só neste navegador)'; }
  else { d.className = 'dot'; t.textContent = 'Conectando ao banco…'; }
  document.body.classList.toggle('ro', !App.canWrite);
}
function curto(n) { var p = String(n).trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[p.length - 1] : p[0]; }
function go(p) { if (location.hash.slice(1) === p) render(); else location.hash = p; }
var _sch = null;
function schedule() { if (App.dragging) return; clearTimeout(_sch); _sch = setTimeout(render, 30); }
function render() {
  if (!App.D) return;
  var p = location.hash.slice(1) || 'inicio'; if (!PAGES[p]) p = 'inicio'; App.page = p;
  $$('.nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === p); });
  var el = $('#content'), sc = el.scrollTop, same = el.dataset.p === p;
  var keep = document.activeElement && document.activeElement.closest && document.activeElement.closest('#content [data-fk]');
  var kk = keep ? [keep.closest('[data-fb]').dataset.fb, keep.dataset.fk, keep.selectionStart] : null;
  el.innerHTML = PAGES[p]();
  el.dataset.p = p; if (same) el.scrollTop = sc; else el.scrollTop = 0;
  paintIcons(); mountCharts(el);
  if (PAGES[p].after) PAGES[p].after(el);
  if (kk) { var i = $('[data-fb="' + kk[0] + '"] [data-fk="' + kk[1] + '"]'); if (i) { i.focus(); try { i.setSelectionRange(kk[2], kk[2]); } catch (e) { } } }
}
window.addEventListener('hashchange', render);
function ph(t, sub, act) { return '<div class="ph"><div><h1>' + esc(t) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="act">' + (act || '') + '</div></div>'; }
function docOpts(incl) { return App.D.docentes.filter(function (d) { return incl !== false || !d.provisorio; }).map(function (d) { return [d.id, d.nome + (d.provisorio ? ' (a conciliar)' : '')]; }); }
function cargaDoc(id) { var a = 0, m = 0, sem = 0; App.D.W.forEach(function (w) { if (w.docenteId === id) { a += w.aulas; if (w.mins != null) m += w.mins; else sem += w.aulas; } }); return { aulas: a, mins: m, semHora: sem }; }
function livresDoc(id) { var c = App.D.disp[id] || {}, n = 0, m = 0; for (var k in c) if (c[k] === 'L') { n++; var p = k.split('-'); var t = slotTimes(p[1], +p[2]); if (t) m += tmin(t[1]) - tmin(t[0]); } return { n: n, mins: m }; }

/* ============ DASHBOARD ============ */
PAGES.dashboard = function () {
  var D = App.D, W = D.W, C = D.cfg;
  var ocupadas = W.reduce(function (s, w) { return s + (w.mins || 0); }, 0), aulasSemHora = W.filter(function (w) { return w.mins == null; }).reduce(function (s, w) { return s + w.aulas; }, 0);
  var livres = D.docentes.reduce(function (s, d) { return s + livresDoc(d.id).mins; }, 0);
  var semInfo = 0; D.docentes.forEach(function (d) { if (d.provisorio) return; var occ = {}; W.forEach(function (w) { if (w.docenteId === d.id && w.aIni != null) for (var a = w.aIni; a <= w.aFim; a++) occ[w.dia + '-' + w.per + '-' + a] = 1; }); var ds = D.disp[d.id] || {}; for (var di = 0; di < 5; di++) PERS.forEach(function (p) { for (var a = 1; a <= 5; a++) { var k = di + '-' + p[0] + '-' + a; if (!occ[k] && !ds[k]) semInfo++; } }); });
  var turmas = uniq(W.filter(function (w) { return w.turma; }).map(function (w) { return w.tipo + ' ' + w.turma + (w.curso ? '|' + w.curso : ''); })).length;
  var pend = (App.ref.apelidos || []).filter(function (a) { return !App.X.alias[a.chave]; }).length + (App.ref.sugestoes || []).filter(function (s) { return !App.X.docs[s.b] || !App.X.docs[s.b].mergedInto; }).filter(function (s) { return !(App.X.docs[s.b] && App.X.docs[s.b].naoMesmo); }).length;
  var noiteSem = !C.horarios.N.some(function (s) { return s[0]; });
  var mod = countBy(W, function (w) { return w.tipo; }, function (w) { return w.aulas; });
  var html = ph('Visão geral da ocupação', 'Grade semanal recorrente (abas Ocupação e HORÁRIO) cruzada com habilitações (CAI/CT), calendário (Planilha1) e programações FIC.',
    '<button class="btn" onclick="go(\'importacao\')">' + icon('clipboard-check') + 'Relatório de validação</button><button class="btn pri" onclick="go(\'mapa\')">' + icon('grid-3x3') + 'Abrir mapa</button>');
  if (noiteSem) html += '<div class="card" style="margin-bottom:14px;border-left:4px solid var(--warn)"><div class="bd row">' + icon('alarm-clock', 'muted') + '<div><b>Horários do período noturno não constam nas planilhas.</b><div class="small muted">' + aulasSemHora + ' aulas/semana estão contadas em aulas, sem conversão em horas. Informe os horários reais para calcular as horas.</div></div><span class="sp"></span><button class="btn sm" onclick="go(\'config\')">Configurar horários</button></div></div>';
  html += '<div class="kpis">' + [
    ['Docentes', D.docentes.filter(function (d) { return !d.provisorio; }).length, '', "go('docentes')"],
    ['Docentes a conciliar', pend, pend ? 'warn' : 'ok', "go('docentes')"],
    ['Cursos (CAI/CT)', D.cursos.length, '', "go('ct')"],
    ['Turmas', turmas, '', "go('turmas')"],
    ['Unidades curriculares', D.ucs.length, '', "go('ucs')"],
    ['Aulas/semana registradas', W.reduce(function (s, w) { return s + w.aulas; }, 0), '', "go('mapa')"],
    ['Horas ocupadas (c/ horário)', fmtH(ocupadas), '', "go('relatorios')"],
    ['Horas livres confirmadas', fmtH(livres), livres ? 'ok' : '', "App.fs.mapa={};App.fs.mapaV='disp';go('mapa')"],
    ['Aulas sem informação', semInfo, 'warn', "App.fs.mapaV='disp';go('mapa')"],
    ['Conflitos', D.conf.length, D.conf.length ? 'bad' : 'ok', 'listaConflitos()'],
    ['FIC ativos', D.fic.filter(function (f) { return f.situacao !== 'Concluído' && f.situacao !== 'Cancelado'; }).length, '', "go('fic')"],
    ['Aulas sem docente', D.semDocente.length, D.semDocente.length ? 'warn' : '', 'listaSemDocente()']
  ].map(function (k) { return '<button class="kpi ' + k[2] + '" onclick="' + k[3] + '"><div class="v">' + esc(k[1]) + '</div><div class="l">' + esc(k[0]) + '</div></button>'; }).join('') + '</div>';
  html += '<div class="grid g2">' +
    chartCard('dDia', 'Ocupação por dia da semana (aulas)', function () { var m = countBy(W, function (w) { return w.dia; }, function (w) { return w.aulas; }); return { labels: DIAS, datasets: [{ label: 'Aulas', data: DIAS.map(function (_, i) { return m[i] || 0; }) }] }; }, { onClick: function (l, i) { listaItens('Ocupações — ' + l, W.filter(function (w) { return w.dia === i; })); } }) +
    chartCard('dTurno', 'Ocupação por turno (aulas)', function () { var m = countBy(W, function (w) { return w.per; }, function (w) { return w.aulas; }); return { labels: PERS.map(function (p) { return p[1]; }), datasets: [{ label: 'Aulas', data: PERS.map(function (p) { return m[p[0]] || 0; }) }] }; }, { type: 'doughnut', onClick: function (l, i) { listaItens('Ocupações — ' + l, W.filter(function (w) { return w.per === PERS[i][0]; })); } }) +
    chartCard('dMod', 'Ocupação por modalidade / tipo (aulas)', function () { var k = Object.keys(mod); return { labels: k, colors: k.map(function (x) { return tipoInfo(x).cor; }), datasets: [{ label: 'Aulas', data: k.map(function (x) { return mod[x]; }) }] }; }, { type: 'doughnut', onClick: function (l) { listaItens('Ocupações — ' + l, W.filter(function (w) { return w.tipo === l; })); } }) +
    chartCard('dDoc', 'Aulas semanais por docente', function () { var L = D.docentes.map(function (d) { return [d, cargaDoc(d.id).aulas]; }).sort(function (a, b) { return b[1] - a[1]; }); return { labels: L.map(function (x) { return x[0].nome.split(' ')[0] + (x[0].provisorio ? '*' : ' ' + (x[0].nome.split(' ').slice(-1)[0] || '')); }), datasets: [{ label: 'Aulas', data: L.map(function (x) { return x[1]; }) }], ids: L.map(function (x) { return x[0].id; }) }; }, { horizontal: true, h: 420, types: ['bar'], note: '* nome do HORÁRIO ainda não conciliado com o cadastro', onClick: function (l, i) { var d = CHARTS.dDoc.fn(); perfilDocente(d.ids[i]); } }) +
    chartCard('dHab', 'Habilitações por docente (CAI + CT)', function () { var L = D.docentes.filter(function (d) { return !d.provisorio; }).map(function (d) { return [d, D.habDoc(d.id)]; }).sort(function (a, b) { return b[1].length - a[1].length; }); return { labels: L.map(function (x) { return x[0].nome; }), datasets: [{ label: 'CAI', data: L.map(function (x) { return x[1].filter(function (u) { return u.modalidade === 'CAI'; }).length; }) }, { label: 'CT', data: L.map(function (x) { return x[1].filter(function (u) { return u.modalidade === 'CT'; }).length; }) }], ids: L.map(function (x) { return x[0].id; }) }; }, { stacked: true, horizontal: true, h: 420, types: ['bar'], onClick: function (l) { App.fs.matriz = { doc: D.docentes.filter(function (d) { return d.nome === l; }).map(function (d) { return d.id; }) }; go('matriz'); } }) +
    chartCard('dLivre', 'Docentes com disponibilidade confirmada por dia', function () { return { labels: DIAS.slice(0, 5), datasets: PERS.map(function (p) { return { label: p[1], data: DIAS.slice(0, 5).map(function (_, di) { return D.docentes.filter(function (d) { var c = D.disp[d.id] || {}; for (var a = 1; a <= 5; a++) if (c[di + '-' + p[0] + '-' + a] === 'L') return true; return false; }).length; }) }; }) }; }, { note: 'Conta apenas horários marcados como livres no mapa — ausência de registro não é disponibilidade.', types: ['bar', 'line'] }) +
    chartCard('dMes', 'Evolução mensal (aulas no calendário ' + C.ano + ')', function () { return evolucaoMensal(); }, { type: 'line', types: ['line', 'bar', 'area'], note: 'Grade recorrente projetada nos dias letivos da vigência + ocupações por data + FIC.' }) +
    chartCard('dCur', 'Componentes por curso e modalidade', function () { return { labels: D.cursos.map(function (c) { return c.modalidade + ' · ' + c.base + (c.grupo ? ' (' + c.grupo + ')' : ''); }), datasets: [{ label: 'Componentes', data: D.cursos.map(function (c) { return D.ucs.filter(function (u) { return u.cursoId === c.id; }).length; }) }] }; }, { onClick: function (l, i) { go(D.cursos[i].modalidade === 'CT' ? 'ct' : 'cai'); } }) +
    '</div>';
  var alertas = [];
  D.conf.slice(0, 6).forEach(function (c) { alertas.push(['bad', 'Conflito de ' + c.tipo + ': ' + (D.doc[c.a.docenteId] || {}).nome + ' — ' + itemDesc(c.a) + ' × ' + itemDesc(c.b), 'editarItem(App.D.W.filter(function(w){return w.id===' + JSON.stringify(c.a.id).replace(/"/g, '&quot;') + '})[0])']); });
  if (pend) alertas.push(['warn', pend + ' nome(s) aguardando conciliação de docentes (HORÁRIO e grafias diferentes)', "go('docentes')"]);
  var um = D.ucs.filter(function (u) { return D.habUc(u.id).length === 1; }).length, zero = D.ucs.filter(function (u) { return !D.habUc(u.id).length; }).length;
  if (zero) alertas.push(['warn', zero + ' componentes sem nenhum docente habilitado', "App.fs.matriz={risco:['0']};go('matriz')"]);
  if (um) alertas.push(['warn', um + ' componentes dependem de um único docente (risco de concentração)', "App.fs.matriz={risco:['1']};go('matriz')"]);
  var inc = (App.ref.issues || []).filter(function (i) { return i.nivel !== 'info'; }).length;
  if (inc) alertas.push(['warn', inc + ' inconsistências da importação aguardando conferência', "go('importacao')"]);
  html += '<div class="card" style="margin-top:14px"><div class="hd"><h3>Alertas</h3></div><div class="bd" style="display:grid;gap:8px">' + (alertas.map(function (a) { return '<div class="row"><span class="tag ' + a[0] + '">' + (a[0] === 'bad' ? 'Conflito' : 'Atenção') + '</span><span>' + esc(a[1]) + '</span><span class="sp"></span><button class="btn sm" onclick="' + a[2] + '">Ver</button></div>'; }).join('') || '<div class="muted">Sem alertas.</div>') + '</div></div>';
  return html;
};
function evolucaoMensal(docId) {
  var D = App.D, ano = D.cfg.ano, m = new Array(12).fill(0), f = new Array(12).fill(0);
  for (var d = new Date(ano, 0, 1); d.getFullYear() === ano; d = addD(d, 1)) {
    itensDoDia(iso(d), D).forEach(function (w) { if (docId && w.docenteId !== docId) return; if (w.tipo === 'FIC') f[d.getMonth()] += w.aulas || 1; else m[d.getMonth()] += w.aulas; });
  }
  return { labels: MESES.map(function (x) { return x.slice(0, 3); }), datasets: [{ label: 'Aulas (grade + datas)', data: m }, { label: 'Encontros FIC (posições)', data: f }] };
}
function listaConflitos() { listaItens('Conflitos', App.D.conf.reduce(function (a, c) { a.push(c.a, c.b); return a; }, [])); }
function listaSemDocente() {
  var L = App.D.semDocente; var cols = [{ t: 'Curso', k: 'curso' }, { t: 'Turma', v: function (w) { return w.turma + ' ' + w.div; } }, { t: 'UC (sigla)', k: 'uc' }, { t: 'Quando', v: itemQuando }, { t: 'Docente na planilha', k: 'docTexto' }, { t: 'Origem', h: function (w) { return '<span class="orig">' + esc(w.origem) + '</span>'; } }];
  EXP.semdoc = function () { return { nome: 'Aulas sem docente', cols: cols, rows: L }; };
  drawer('Aulas sem docente atribuído', '<div class="row" style="margin-bottom:10px"><span class="muted">Linhas da aba HORÁRIO com “A DEFINIR” ou sem nome.</span><span class="sp"></span>' + expBtns('semdoc') + '</div>' + table(cols, L, { id: 'semdoc' }) + '<p class="small muted">Use <b>Encontrar Docente</b> para localizar um profissional habilitado e disponível.</p><button class="btn pri" onclick="go(\'encontrar\');closeOv()">Encontrar docente</button>');
}

/* ============ MAPA DE OCUPAÇÃO ============ */
function mapaFiltrar() {
  var D = App.D, S = fState('mapa');
  var docs = D.docentes.filter(function (d) { return fmatch(S, 'doc', d.id) && fmatch(S, 'area', d.area || '—') && fmatch(S, 'status', d.provisorio ? 'a conciliar' : (d.status || 'ativo')); });
  var mon = App.week, itens = semanaItens(mon).filter(function (w) {
    return fmatch(S, 'tipo', w.tipo) && fmatch(S, 'turma', w.turma || '—') && fmatch(S, 'curso', w.curso || '—') && fmatch(S, 'uc', w.uc || '—') && fmatch(S, 'dia', w.dia) && fmatch(S, 'per', w.per) && (!S.q || norm(itemDesc(w) + ' ' + (w.turma || '')).indexOf(norm(S.q)) >= 0);
  });
  var anyItemFilter = ['tipo', 'turma', 'curso', 'uc'].some(function (k) { return S[k] && S[k].length; }) || S.q;
  if (anyItemFilter) { var ids = {}; itens.forEach(function (w) { ids[w.docenteId] = 1; }); docs = docs.filter(function (d) { return ids[d.id]; }); }
  return { docs: docs, itens: itens, S: S };
}
PAGES.mapa = function () {
  var D = App.D, C = D.cfg; if (!App.week) App.week = mondayOf(new Date());
  var V = App.fs.mapaV || 'doc', F = mapaFiltrar(), S = F.S;
  var dias = (S.dia && S.dia.length ? S.dia.map(Number) : [0, 1, 2, 3, 4, 5]).sort(); var pers = S.per && S.per.length ? PERS.filter(function (p) { return S.per.indexOf(p[0]) >= 0; }) : PERS;
  var turmas = uniq(D.W.map(function (w) { return w.turma || '—'; })).sort();
  var defs = [{ k: 'q', type: 'text', label: 'Buscar no mapa…' }, { k: 'doc', label: 'Docente', opts: docOpts() }, { k: 'dia', label: 'Dia', opts: DIAS.map(function (d, i) { return [i, d]; }) }, { k: 'per', label: 'Turno', opts: PERS }, { k: 'tipo', label: 'Modalidade / tipo', opts: C.tipos.map(function (t) { return [t.cod, t.cod + ' — ' + t.nome]; }) },
    { k: 'curso', label: 'Curso', opts: uniq(D.W.map(function (w) { return w.curso || '—'; })).sort().map(function (x) { return [x, x]; }) }, { k: 'turma', label: 'Turma', opts: turmas.map(function (t) { return [t, t]; }) }, { k: 'uc', label: 'Unidade curricular', opts: uniq(D.W.map(function (w) { return w.uc || '—'; })).sort().map(function (x) { return [x, x]; }) },
    { k: 'area', label: 'Área tecnológica', opts: uniq(D.docentes.map(function (d) { return d.area || '—'; })).map(function (x) { return [x, x]; }) }, { k: 'status', label: 'Situação', opts: [['ativo', 'Ativo'], ['afastado', 'Afastado'], ['a conciliar', 'A conciliar']] }];
  var wkEnd = addD(App.week, 5);
  var html = ph('Mapa de Ocupação', 'Arraste os blocos para mover (segure <b>Ctrl</b> para copiar), puxe a borda direita para alongar, clique numa célula vazia para criar. Células listradas = <b>sem informação</b> (não é disponibilidade).',
    '<div class="seg">' + [['doc', 'Por docente', 'rows-3'], ['hora', 'Por horário', 'clock'], ['disp', 'Disponibilidade', 'palette']].map(function (v) { return '<button data-mv="' + v[0] + '" class="' + (V === v[0] ? 'on' : '') + '">' + icon(v[2]) + ' ' + v[1] + '</button>'; }).join('') + '</div>' +
    '<button class="btn" onclick="go(\'calendario\')">' + icon('calendar') + 'Calendário</button>' + expBtns('mapa'));
  html += FB('mapa', defs, F.docs.length + ' docentes · ' + F.itens.length, function () { render(); });
  html += '<div class="row" style="margin-bottom:10px"><div class="row small"><button class="btn sm" data-wk="-7" aria-label="Semana anterior">' + icon('chevron-left') + '</button><b>Semana de ' + fmtD(App.week) + ' a ' + fmtD(wkEnd) + '</b><button class="btn sm" data-wk="7" aria-label="Próxima semana">' + icon('chevron-right') + '</button><button class="btn sm ghost" data-wk="0">Hoje</button></div><span class="small muted">A grade é recorrente; a semana só acrescenta ocupações por data, FIC e feriados.</span><span class="sp"></span>' +
    '<div class="brush edit-only"><span class="small muted">Pincel:</span>' + [['L', 'Livre confirmado', 'check'], ['I', 'Indisponível', 'ban'], ['E', 'Apagar marcação', 'eraser']].map(function (b) { return '<button class="btn sm' + (App.brush === b[0] ? ' on' : '') + '" data-brush="' + b[0] + '" title="' + b[1] + '">' + icon(b[2]) + b[1] + '</button>'; }).join('') + '</div></div>';
  // bandeja de arrastar
  var rots = uniq(D.W.filter(function (w) { return w.src !== 'HORÁRIO'; }).map(function (w) { return w.tipo + '|' + w.rotulo; })).sort().slice(0, 40);
  html += '<div class="card edit-only" style="margin-bottom:12px"><div class="bd tray"><span class="small muted">' + icon('hand') + ' Arraste para a grade:</span>' +
    C.tipos.map(function (t) { return '<span class="chip" draggable="true" data-tpl="' + esc(t.cod) + '|" style="background:' + esc(t.cor) + '">+ ' + esc(t.cod) + '</span>'; }).join('') +
    '<details style="display:inline"><summary class="small" style="cursor:pointer">Turmas existentes (' + rots.length + ')</summary><div class="tray" style="margin-top:8px">' + rots.map(function (r) { var p = r.split('|'); return '<span class="chip" draggable="true" data-tpl="' + esc(r) + '" style="background:' + esc(tipoInfo(p[0]).cor) + '">' + esc(p[1]) + '</span>'; }).join('') + '</div></details></div></div>';
  html += '<div class="legend" style="margin-bottom:8px">' + C.tipos.slice(0, 6).map(function (t) { return '<span><i style="background:' + t.cor + '"></i>' + t.cod + '</span>'; }).join('') + '<span><i style="background:var(--okbg);border:1px solid var(--ok)"></i>Livre confirmado</span><span><i style="background:repeating-linear-gradient(135deg,#ccd 0 2px,transparent 2px 4px)"></i>Sem informação</span><span><i style="background:#9aa"></i>Indisponível</span><span><i style="outline:2px solid var(--bad)"></i>Conflito</span><span><i style="background:repeating-linear-gradient(135deg,#888 0 2px,#bbb 2px 4px)"></i>Por data / FIC</span></div>';
  App._mapaSel = App._mapaSel || {};
  var nsel = Object.keys(App._mapaSel).length;
  if (nsel) html += '<div class="card" style="margin-bottom:10px;border-left:4px solid var(--focus)"><div class="bd row"><b>' + nsel + ' selecionado(s)</b><button class="btn sm" data-lote="mover">Alterar em lote</button><button class="btn sm danger" data-lote="del">Excluir</button><button class="btn sm ghost" data-lote="x">Limpar seleção</button></div></div>';
  if (V === 'doc') html += gradeDocentes(F.docs, F.itens, dias, pers);
  else if (V === 'hora') html += gradeHorario(F.docs, F.itens, dias, pers);
  else html += mapaDisp(F.docs, F.itens, dias, pers);
  EXP.mapa = function () { return { nome: 'Mapa de ocupacao', titulo: 'Mapa de Ocupação — semana de ' + fmtD(App.week), cols: [{ t: 'Docente', v: function (w) { return (D.doc[w.docenteId] || {}).nome; } }, { t: 'Dia', v: function (w) { return DIAS[w.dia]; } }, { t: 'Turno', v: function (w) { return PERN[w.per]; } }, { t: 'Aulas', v: function (w) { return w.aIni != null ? w.aIni + 'ª–' + w.aFim + 'ª' : ''; } }, { t: 'Horário', v: function (w) { return w.ti != null ? hhmm(w.ti) + '–' + hhmm(w.tf) : 'não informado'; } }, { t: 'Ocupação', k: 'rotulo' }, { t: 'Tipo', k: 'tipo' }, { t: 'Turma', k: 'turma' }, { t: 'UC', k: 'uc' }, { t: 'Sala', k: 'sala' }, { t: 'Data', v: function (w) { return w._ds ? fmtD(w._ds) : 'recorrente'; } }, { t: 'Origem', v: function (w) { return w.origem || w.src; } }], rows: F.itens.filter(function (w) { return F.docs.some(function (d) { return d.id === w.docenteId; }); }).sort(by(function (w) { return (D.doc[w.docenteId] || {}).nome + w.dia + w.per + w.aIni; })) }; };
  return html;
};
function satN() { return Math.max(1, (cfg().horarios.S || []).length); }
function slotsDe(di) { return di === 5 ? satN() : 5; }
function gradeDocentes(docs, itens, dias, pers) {
  var D = App.D, cols = '200px 44px ' + dias.map(function (di) { return 'repeat(' + slotsDe(di) + ',minmax(30px,1fr))'; }).join(' ');
  var feri = {}; for (var i = 0; i < 6; i++) { var ds = iso(addD(App.week, i)), m = D.marcas[ds]; if (m && m.letivo === false) feri[i] = m.nome; }
  var h = '<div class="scroll card"><div class="og" style="grid-template-columns:' + cols + ';min-width:' + (260 + dias.length * 5 * 34) + 'px">';
  h += '<div class="h" style="grid-row:span 2;position:sticky;left:0;z-index:4">Docente</div><div class="h" style="grid-row:span 2">Turno</div>';
  dias.forEach(function (di) { h += '<div class="h day" style="grid-column:span ' + slotsDe(di) + '">' + DIAS[di] + ' <span class="muted" style="font-weight:400">&nbsp;' + fmtD(addD(App.week, di)).slice(0, 5) + '</span>' + (feri[di] ? ' <span class="tag bad" title="' + esc(feri[di]) + '">não letivo</span>' : '') + '</div>'; });
  dias.forEach(function (di) { for (var a = 1; a <= slotsDe(di); a++) h += '<div class="h">' + (di === 5 && !cfg().horarios.S.length ? '—' : a + 'ª') + '</div>'; });
  var byDoc = {}; itens.forEach(function (w) { (byDoc[w.docenteId] = byDoc[w.docenteId] || []).push(w); });
  if (!docs.length) h += '<div class="empty" style="grid-column:1/-1">Nenhum docente com os filtros atuais.</div>';
  docs.forEach(function (d) {
    var L = byDoc[d.id] || [], ca = cargaDoc(d.id), disp = D.disp[d.id] || {};
    h += '<div class="nm" style="grid-row:span ' + pers.length + '" data-perfil="' + esc(d.id) + '"><b>' + esc(d.nome) + '</b><small>' + (d.provisorio ? '<span class="tag warn">a conciliar</span> ' : '') + ca.aulas + ' aulas/sem' + (ca.mins ? ' · ' + fmtH(ca.mins) : '') + '</small></div>';
    pers.forEach(function (p) {
      h += '<div class="pl">' + p[0] + '</div>';
      dias.forEach(function (di) {
        var n = slotsDe(di), its = L.filter(function (w) { return w.dia === di && w.per === p[0] && !w.dupAB; });
        // pistas (lanes) para sobreposição
        its.sort(by(function (w) { return w.aIni || 0; })); var lanes = []; its.forEach(function (w) { var a = w.aIni || 1, b = w.aFim || n; for (var l = 0; ; l++) { if (!lanes[l] || lanes[l] < a) { lanes[l] = b; w._lane = l; break; } } }); var nl = Math.max(1, lanes.length);
        for (var a = 1; a <= n; a++) {
          var key = di + '-' + p[0] + '-' + a, st = disp[key] || '';
          h += '<div class="cell ' + st + (a === n ? ' dsep' : '') + (feri[di] ? ' fer' : '') + (App.brush ? ' paint' : '') + '" data-d="' + esc(d.id) + '" data-dia="' + di + '" data-per="' + p[0] + '" data-a="' + a + '" title="' + esc(d.nome + ' · ' + DIAS[di] + ' ' + p[1] + ' ' + a + 'ª' + (st === 'L' ? ' · livre confirmado' : st === 'I' ? ' · indisponível' : '')) + '">';
          its.forEach(function (w) {
            var start = di === 5 && w.aIni == null ? 1 : w.aIni; if (start !== a) return;
            var len = di === 5 && w.aIni == null ? n : (Math.min(n, w.aFim) - w.aIni + 1);
            var conf = D.conf.ids[w.id], dated = !!w.datada, ti = tipoInfo(w.tipo), sel = App._mapaSel[w.id];
            var hh = 'calc((100% - 4px) / ' + nl + ')';
            h += '<div class="chip' + (conf ? ' conf' : '') + (dated ? ' dated' : '') + (sel ? ' sel' : '') + '" ' + (dated || !App.canWrite ? '' : 'draggable="true" ') + 'data-it="' + esc(w.id) + '" style="background:' + esc(ti.cor) + ';width:calc(' + len + '00% + ' + (len - 1) + 'px - 4px);top:calc(2px + ' + hh + ' * ' + w._lane + ');height:' + hh + ';bottom:auto" title="' + esc(itemDesc(w) + ' · ' + itemQuando(w) + (conf ? ' · CONFLITO' : '') + (w.origem ? ' · ' + w.origem : '')) + '">' + (conf ? icon('alert-triangle') : '') + esc(w.rotulo || w.tipo) + (w.uc && w.src === 'HORÁRIO' ? ' · ' + esc(w.uc) : '') + (dated || !App.canWrite ? '' : '<span class="rz" data-rz></span>') + '</div>';
          });
          h += '</div>';
        }
      });
    });
  });
  return h + '</div></div>';
}
function gradeHorario(docs, itens, dias, pers) {
  var D = App.D, C = D.cfg;
  var h = '<div class="card scroll" style="max-height:72vh"><table class="t" style="min-width:' + (220 + docs.length * 120) + 'px"><thead><tr><th>Horário</th><th class="num">Livres conf.</th>' + docs.map(function (d) { return '<th data-perfil="' + esc(d.id) + '" style="cursor:pointer">' + esc(curto(d.nome)) + '</th>'; }).join('') + '</tr></thead><tbody>';
  dias.forEach(function (di) { pers.forEach(function (p) { for (var a = 1; a <= (di === 5 ? satN() : 5); a++) {
    var t = slotTimes(p[0], a, C), livres = 0, cells = docs.map(function (d) {
      var w = itens.filter(function (x) { return x.docenteId === d.id && x.dia === di && x.per === p[0] && (x.aIni == null ? di === 5 : x.aIni <= a && x.aFim >= a); });
      var st = (D.disp[d.id] || {})[di + '-' + p[0] + '-' + a];
      if (w.length) return '<td data-it="' + esc(w[0].id) + '" style="cursor:pointer;background:' + esc(tipoInfo(w[0].tipo).cor) + '22;border-left:3px solid ' + esc(tipoInfo(w[0].tipo).cor) + '">' + (w.length > 1 ? '<span class="tag bad">conflito</span> ' : '') + esc(w[0].rotulo) + '</td>';
      if (st === 'L') { livres++; return '<td style="background:var(--okbg);color:var(--ok);font-weight:600">Livre</td>'; }
      if (st === 'I') return '<td class="muted">Indisp.</td>';
      return '<td class="muted small">sem info</td>';
    });
    h += '<tr><td style="white-space:nowrap"><b>' + DIAS_C[di] + ' ' + p[0] + ' ' + a + 'ª</b> <span class="small muted">' + (t ? t[0] + '–' + t[1] : '') + '</span></td><td class="num"><b style="color:var(--ok)">' + livres + '</b></td>' + cells.join('') + '</tr>';
  } }); });
  return h + '</tbody></table></div>';
}
function mapaDisp(docs, itens, dias, pers) {
  var D = App.D;
  var h = '<div class="card scroll"><table class="t"><thead><tr><th>Docente</th>' + dias.map(function (di) { return pers.map(function (p) { return '<th style="text-align:center">' + DIAS_C[di] + ' ' + p[0] + '</th>'; }).join(''); }).join('') + '</tr></thead><tbody>';
  docs.forEach(function (d) {
    h += '<tr><td data-perfil="' + esc(d.id) + '" style="cursor:pointer;white-space:nowrap"><b>' + esc(d.nome) + '</b></td>';
    dias.forEach(function (di) { pers.forEach(function (p) {
      var n = di === 5 ? satN() : 5, o = 0, l = 0, ind = 0, cf = 0, adm = 0, disp = D.disp[d.id] || {};
      for (var a = 1; a <= n; a++) { var w = itens.filter(function (x) { return x.docenteId === d.id && x.dia === di && x.per === p[0] && (x.aIni == null ? di === 5 : x.aIni <= a && x.aFim >= a); }); var st = disp[di + '-' + p[0] + '-' + a]; if (w.length > 1) cf++; else if (w.length) { if (w[0].adm) adm++; else o++; } else if (st === 'L') l++; else if (st === 'I') ind++; }
      var si = n - o - l - ind - cf - adm, bg = cf ? 'var(--badbg)' : o + adm === n ? 'light-dark(#dfe7f7,#1d2c50)' : l === n ? 'var(--okbg)' : l ? 'light-dark(#eef8f1,#132a1d)' : ind === n ? 'var(--none)' : 'transparent';
      h += '<td style="text-align:center;background:' + bg + '" title="ocupado ' + o + ' · adm ' + adm + ' · livre conf. ' + l + ' · indisp. ' + ind + ' · sem info ' + si + ' · conflito ' + cf + '"><span class="small">' + (cf ? '<b style="color:var(--bad)">⚠' + cf + '</b> ' : '') + (o + adm ? '<b>' + (o + adm) + '</b>' : '') + (l ? ' <b style="color:var(--ok)">' + l + 'L</b>' : '') + (si === n ? '<span class="muted">—</span>' : '') + '</span></td>';
    }); });
    h += '</tr>';
  });
  return h + '</tbody></table></div><p class="small muted">Número = aulas ocupadas no turno · L = aulas livres confirmadas · — = sem informação · ⚠ = conflito. Passe o cursor para o detalhamento.</p>';
}
PAGES.mapa.after = function (el) {
  $$('[data-mv]', el).forEach(function (b) { b.onclick = function () { App.fs.mapaV = b.dataset.mv; render(); }; });
  $$('[data-wk]', el).forEach(function (b) { b.onclick = function () { App.week = +b.dataset.wk ? addD(App.week, +b.dataset.wk) : mondayOf(new Date()); render(); }; });
  $$('[data-brush]', el).forEach(function (b) { b.onclick = function () { App.brush = App.brush === b.dataset.brush ? null : b.dataset.brush; render(); }; });
  $$('[data-perfil]', el).forEach(function (b) { b.onclick = function () { perfilDocente(b.dataset.perfil); }; });
  $$('td[data-it]', el).forEach(function (b) { b.onclick = function () { abrirItem(b.dataset.it); }; });
  $$('[data-lote]', el).forEach(function (b) { b.onclick = function () { lote(b.dataset.lote); }; });
  bindGrade(el);
};
function itemById(id) { var w = App.D.W.filter(function (x) { return x.id === id; })[0]; if (w) return w; return semanaItens(App.week).filter(function (x) { return x.id === id; })[0]; }
function abrirItem(id) { var w = itemById(id); if (!w) return; if (w.ficId) return editarFIC(w.ficId); if (w.datada && w.src !== 'FIC') return editarDatada(w); editarItem(w); }
/* arrastar-e-soltar, redimensionar, pincel e toque */
function bindGrade(el) {
  var og = $('.og', el); if (!og) return;
  var drag = null;
  function cellsRange(c, len) { var r = []; var cur = c; for (var i = 0; i < len && cur && cur.classList.contains('cell'); i++) { r.push(cur); cur = cur.nextElementSibling; } return r; }
  function clearOver() { $$('.cell.over,.cell.overbad', og).forEach(function (c) { c.classList.remove('over', 'overbad'); }); }
  function alvo(c) { return { docenteId: c.dataset.d, dia: +c.dataset.dia, per: c.dataset.per, a: +c.dataset.a }; }
  el.addEventListener('dragstart', function (e) {
    var ch = e.target.closest('.chip'); if (!ch) return;
    if (ch.dataset.tpl != null) { var p = ch.dataset.tpl.split('|'); drag = { tpl: true, tipo: p[0], rotulo: p[1] || '', len: 1, off: 0 }; }
    else {
      var w = itemById(ch.dataset.it); if (!w) return;
      var cellW = ch.parentNode.getBoundingClientRect().width, off = Math.max(0, Math.floor((e.clientX - ch.getBoundingClientRect().left) / cellW));
      drag = { w: w, len: w.aIni != null ? w.aFim - w.aIni + 1 : 1, off: Math.min(off, (w.aFim - w.aIni) || 0) };
      setTimeout(function () { ch.classList.add('ghost'); }, 0);
    }
    App.dragging = true; e.dataTransfer.effectAllowed = 'copyMove'; try { e.dataTransfer.setData('text/plain', 'x'); } catch (er) { }
  });
  el.addEventListener('dragend', function () { App.dragging = false; drag = null; clearOver(); $$('.chip.ghost').forEach(function (c) { c.classList.remove('ghost'); }); });
  og.addEventListener('dragover', function (e) {
    var c = e.target.closest('.cell'); if (!c || !drag) return; e.preventDefault();
    e.dataTransfer.dropEffect = drag.tpl || e.ctrlKey || e.altKey || e.metaKey ? 'copy' : 'move';
    var key = c.dataset.d + c.dataset.dia + c.dataset.per + c.dataset.a + (e.ctrlKey ? 'c' : '');
    if (drag._k === key) return; drag._k = key; clearOver();
    var t = alvo(c), start = Math.max(1, t.a - drag.off), first = c; for (var i = t.a; i > start; i--) first = first.previousElementSibling;
    var cand = drag.tpl ? { docenteId: t.docenteId, dia: t.dia, per: t.per, aIni: start, aFim: start + drag.len - 1, tipo: drag.tipo } : Object.assign({}, drag.w, { docenteId: t.docenteId, dia: t.dia, per: t.per, aIni: start, aFim: start + drag.len - 1, hIni: null, hFim: null });
    var bad = checkNovo(cand, drag.tpl || e.ctrlKey ? null : drag.w.id).filter(function (x) { return x.tipo !== 'habilitação'; }).length;
    cellsRange(first, drag.len).forEach(function (x) { x.classList.add(bad ? 'overbad' : 'over'); });
  });
  og.addEventListener('drop', function (e) {
    var c = e.target.closest('.cell'); if (!c || !drag) return; e.preventDefault();
    var t = alvo(c), start = Math.max(1, t.a - drag.off), d0 = drag, copy = e.ctrlKey || e.altKey || e.metaKey; App.dragging = false; clearOver();
    if (d0.tpl) return novoItem({ docenteId: t.docenteId, dia: t.dia, per: t.per, aIni: start, aFim: start, tipo: d0.tipo, rotulo: d0.rotulo || d0.tipo, turma: d0.rotulo ? d0.rotulo.replace(/^\S+\s/, '') : '' });
    var w = d0.w, mud = { docenteId: t.docenteId, dia: t.dia, per: t.per, aIni: start, aFim: Math.min(slotsDe(t.dia), start + d0.len - 1), hIni: null, hFim: null };
    if (t.dia === 5 && !cfg().horarios.S.length) { mud.aIni = null; mud.aFim = null; }
    moverItem(w, mud, copy);
  });
  // redimensionar
  og.addEventListener('pointerdown', function (e) {
    var rz = e.target.closest('[data-rz]');
    if (rz) {
      e.preventDefault(); e.stopPropagation(); var ch = rz.closest('.chip'), w = itemById(ch.dataset.it), cell = ch.parentNode, cw = cell.getBoundingClientRect().width;
      var x0 = e.clientX, n0 = w.aFim - w.aIni + 1, n = n0; App.dragging = true; ch.setPointerCapture(e.pointerId);
      ch.onpointermove = function (ev) { n = Math.max(1, Math.min(slotsDe(w.dia) - w.aIni + 1, n0 + Math.round((ev.clientX - x0) / cw))); ch.style.width = 'calc(' + n + '00% + ' + (n - 1) + 'px - 4px)'; };
      ch.onpointerup = function () { ch.onpointermove = ch.onpointerup = null; App.dragging = false; if (n !== n0) moverItem(w, { aFim: w.aIni + n - 1, hIni: null, hFim: null }); else render(); };
      return;
    }
    if (App.brush) {
      var c = e.target.closest('.cell'); if (!c) return; e.preventDefault(); App.dragging = true; var mudou = {};
      var pinta = function (cc) { if (!cc || !cc.classList.contains('cell')) return; var k = cc.dataset.d; mudou[k] = mudou[k] || {}; mudou[k][cc.dataset.dia + '-' + cc.dataset.per + '-' + cc.dataset.a] = App.brush; cc.classList.remove('L', 'I'); if (App.brush !== 'E') cc.classList.add(App.brush); };
      pinta(c);
      var mv = function (ev) { pinta(document.elementFromPoint(ev.clientX, ev.clientY) && document.elementFromPoint(ev.clientX, ev.clientY).closest('.cell')); };
      var up = function () { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); App.dragging = false; salvarDisp(mudou); };
      document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
    }
  });
  // cliques (abrir/editar, criar, toque)
  og.addEventListener('click', function (e) {
    if (App.brush) return;
    var ch = e.target.closest('.chip');
    if (ch) {
      if (e.shiftKey && !ch.classList.contains('dated')) { if (App._mapaSel[ch.dataset.it]) delete App._mapaSel[ch.dataset.it]; else App._mapaSel[ch.dataset.it] = 1; render(); return; }
      if (App._touch && !ch.classList.contains('dated') && App._tsel !== ch.dataset.it) { App._tsel = ch.dataset.it; $$('.chip.sel', og).forEach(function (x) { x.classList.remove('sel'); }); ch.classList.add('sel'); toast('Toque numa célula para mover · toque de novo para editar'); return; }
      App._tsel = null; abrirItem(ch.dataset.it); return;
    }
    var c = e.target.closest('.cell'); if (!c || !App.canWrite) return; var t = alvo(c);
    if (App._tsel) { var w = itemById(App._tsel); App._tsel = null; if (w) moverItem(w, { docenteId: t.docenteId, dia: t.dia, per: t.per, aIni: t.a, aFim: Math.min(slotsDe(t.dia), t.a + (w.aFim - w.aIni)), hIni: null, hFim: null }); return; }
    novoItem({ docenteId: t.docenteId, dia: t.dia, per: t.per, aIni: t.a, aFim: t.a, tipo: 'CT' });
  });
  og.addEventListener('pointerdown', function (e) { App._touch = e.pointerType === 'touch'; }, true);
}
function salvarDisp(mudou) {
  var D = App.D;
  Object.keys(mudou).forEach(function (did) {
    var cur = Object.assign({}, (App.X.disp[did] || {}).cells || {}), m = mudou[did];
    for (var k in m) { if (m[k] === 'E') delete cur[k]; else cur[k] = m[k]; }
    Store.put('disp', did, { cells: cur }); audit('Disponibilidade', (D.doc[did] || {}).nome, null, m);
  });
  toast('Disponibilidade atualizada');
}
function payload(w) { var o = {}; ['docenteId', 'dia', 'per', 'aIni', 'aFim', 'hIni', 'hFim', 'rotulo', 'tipo', 'turma', 'curso', 'uc', 'ucId', 'div', 'turmaId', 'sala', 'obs', 'rec', 'src', 'origem', 'origemDoc', 'excecao', 'substituiDe'].forEach(function (k) { if (w[k] !== undefined) o[k] = w[k]; }); return o; }
function moverItem(w, mud, copy) {
  var novo = Object.assign(payload(w), mud), id = copy ? uid('m') : w.id;
  if (copy) { novo.src = 'Manual'; novo.origem = 'Cópia de ' + (w.origem || w.id); }
  var cf = checkNovo(novo, copy ? null : w.id);
  var aplicar = function (exc) {
    var antes = App.X.ocup[w.id] ? JSON.parse(JSON.stringify(App.X.ocup[w.id])) : null;
    if (exc) novo.excecao = exc;
    Store.put('ocup', id, novo); audit(copy ? 'Copiou ocupação' : 'Moveu ocupação', itemDesc(w), payload(w), novo);
    if (!copy && w._par) w._par.forEach(function (pid) { var pw = App.D.W.filter(function (x) { return x.id === pid; })[0]; if (pw) Store.put('ocup', pid, Object.assign(payload(pw), mud)); });
    toast(copy ? 'Ocupação copiada' : 'Ocupação movida', '', function () { if (copy) Store.del('ocup', id); else if (antes) Store.put('ocup', id, antes); else Store.del('ocup', id); });
  };
  if (cf.length) modal('Conflito detectado', '<ul style="margin:0;padding-left:18px">' + cf.map(function (c) { return '<li>' + esc(descConf(c)) + '</li>'; }).join('') + '</ul><label class="f"><span>Justificativa da exceção autorizada (opcional)</span><input class="in" id="excj" placeholder="Ex.: turmas em conjunto, aprovado pela coordenação"></label>', [{ t: 'Cancelar', fn: function () { render(); } }, { t: 'Salvar como exceção', cls: 'danger', fn: function () { aplicar($('#excj').value || 'autorizada'); } }]);
  else aplicar();
}
function novoItem(pre) { editarItem(Object.assign({ rec: 'semanal', src: 'Manual' }, pre), true); }
function editarItem(w, novo) {
  if (!w) return; var D = App.D, C = D.cfg;
  var hist = Object.keys(App.X.log).map(function (k) { return App.X.log[k]; }).filter(function (l) { return l.alvo === itemDesc(w); }).sort(by('at')).reverse().slice(0, 8);
  var ucs = D.ucs.filter(function (u) { return !w.docenteId || true; });
  var body = '<div class="grid g2">' +
    '<label class="f"><span>Docente</span><select class="in" id="e_doc">' + docOpts().map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === w.docenteId ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Tipo / modalidade</span><select class="in" id="e_tipo">' + C.tipos.map(function (t) { return '<option' + (t.cod === w.tipo ? ' selected' : '') + '>' + esc(t.cod) + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Identificação (como na planilha)</span><input class="in" id="e_rot" value="' + esc(w.rotulo || '') + '" placeholder="Ex.: CT 3RCB"></label>' +
    '<label class="f"><span>Turma</span><input class="in" id="e_tur" value="' + esc(w.turma || '') + '"></label>' +
    '<label class="f"><span>Curso</span><input class="in" id="e_cur" value="' + esc(w.curso || '') + '" list="dl_cur"></label>' +
    '<label class="f"><span>Unidade curricular</span><select class="in" id="e_uc"><option value="">—</option>' + ucs.map(function (u) { return '<option value="' + esc(u.id) + '"' + (u.id === w.ucId || (!w.ucId && u.sigla === w.uc && false) ? ' selected' : '') + '>' + esc(u.sigla + ' — ' + u.nome + ' (' + u.modalidade + ' ' + (D.curso[u.cursoId].grupo || '') + ' · ' + u.termo + ')') + '</option>'; }).join('') + '</select>' + (w.uc && !w.ucId ? '<span class="small">Sigla na planilha: <b>' + esc(w.uc) + '</b></span>' : '') + '</label>' +
    '<label class="f"><span>Dia</span><select class="in" id="e_dia">' + DIAS.map(function (d, i) { return '<option value="' + i + '"' + (i === w.dia ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Turno</span><select class="in" id="e_per">' + PERS.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === w.per ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Aula inicial</span><select class="in" id="e_a1">' + [1, 2, 3, 4, 5].map(function (a) { return '<option' + (a === w.aIni ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Aula final</span><select class="in" id="e_a2">' + [1, 2, 3, 4, 5].map(function (a) { return '<option' + (a === w.aFim ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Início real (opcional)</span><input type="time" class="in" id="e_hi" value="' + esc(w.hIni || '') + '"></label>' +
    '<label class="f"><span>Término real (opcional)</span><input type="time" class="in" id="e_hf" value="' + esc(w.hFim || '') + '"></label>' +
    '<label class="f"><span>Sala</span><input class="in" id="e_sala" list="dl_sala" value="' + esc(w.sala || '') + '"></label>' +
    '<label class="f"><span>Recorrência</span><select class="in" id="e_rec"><option value="semanal">Semanal recorrente</option><option value="data">Somente em uma data</option></select></label>' +
    '</div><label class="f" id="e_dtw" hidden><span>Data</span><input type="date" class="in" id="e_dt" value="' + iso(addD(App.week || mondayOf(new Date()), w.dia || 0)) + '"></label><label class="f"><span>Observações</span><textarea class="in" id="e_obs" rows="2">' + esc(w.obs || '') + '</textarea></label>' +
    '<datalist id="dl_cur">' + uniq(D.W.map(function (x) { return x.curso; }).filter(Boolean)).map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist><datalist id="dl_sala">' + D.salas.map(function (s) { return '<option value="' + esc(s.nome) + '">'; }).join('') + '</datalist>' +
    '<div id="e_cf"></div>' +
    (w.origem ? '<div class="small muted">Origem: <span class="orig">' + esc(w.origem) + '</span>' + (w.origemDoc ? ' · docente em <span class="orig">' + esc(w.origemDoc) + '</span>' : '') + (w.editado ? ' · <b>editado no sistema</b>' : '') + '</div>' : '') +
    (hist.length ? '<details><summary class="small">Histórico (' + hist.length + ')</summary><div class="small muted">' + hist.map(function (l) { return fmtD(l.at.slice(0, 10)) + ' ' + l.at.slice(11, 16) + ' — ' + esc(l.acao); }).join('<br>') + '</div></details>' : '');
  var get = function () {
    var dt = $('#e_rec').value === 'data';
    var ucId = $('#e_uc').value, u = D.uc[ucId];
    return { docenteId: $('#e_doc').value, tipo: $('#e_tipo').value, rotulo: $('#e_rot').value.trim() || $('#e_tipo').value, turma: $('#e_tur').value.trim(), curso: $('#e_cur').value.trim(), ucId: ucId || (w.ucId || ''), uc: u ? u.sigla : (w.uc || ''), dia: +$('#e_dia').value, per: $('#e_per').value, aIni: Math.min(+$('#e_a1').value, +$('#e_a2').value), aFim: Math.max(+$('#e_a1').value, +$('#e_a2').value), hIni: $('#e_hi').value || null, hFim: $('#e_hf').value || null, sala: $('#e_sala').value.trim(), obs: $('#e_obs').value, rec: dt ? 'data' : 'semanal', data: dt ? $('#e_dt').value : null };
  };
  var btns = [{ t: 'Cancelar' }];
  if (!novo && App.canWrite) {
    btns.unshift({ t: 'Excluir', cls: 'danger', fn: function () { confirmar('Excluir esta ocupação? Registros da planilha ficam marcados como removidos (o arquivo original não é alterado).', function () { var antes = App.X.ocup[w.id]; Store.put('ocup', w.id, Object.assign(payload(w), { deleted: true })); audit('Excluiu ocupação', itemDesc(w), payload(w), null); toast('Ocupação excluída', '', function () { if (antes) Store.put('ocup', w.id, antes); else Store.del('ocup', w.id); }); }, 'Excluir'); } });
    btns.unshift({ t: 'Substituição…', fn: function () { substituicao(w); } });
  }
  if (App.canWrite) btns.push({ t: novo ? 'Criar' : 'Salvar', cls: 'pri', fn: function (ov) {
    var n = get(); if (n.rec === 'data') { var dd = Object.assign(n, { data: n.data, src: 'Manual' }); delete dd.rec; Store.put('datadas', uid('dt'), dd); audit('Ocupação por data', n.rotulo, null, dd); toast('Ocupação registrada só em ' + fmtD(n.data)); return; }
    var cf = checkNovo(n, novo ? null : w.id), box = $('#e_cf', ov);
    if (cf.length && !box.dataset.ok) { box.dataset.ok = 1; box.innerHTML = '<div class="card" style="border-left:4px solid var(--bad)"><div class="bd"><b style="color:var(--bad)">Conflitos encontrados</b><ul style="margin:6px 0;padding-left:18px">' + cf.map(function (c) { return '<li>' + esc(descConf(c)) + '</li>'; }).join('') + '</ul><label class="f"><span>Justificativa para exceção autorizada</span><input class="in" id="e_exc"></label><div class="small muted">Clique em Salvar novamente para registrar como exceção.</div></div></div>'; return false; }
    if (cf.length) n.excecao = ($('#e_exc', ov) || {}).value || 'autorizada';
    var id = novo ? uid('m') : w.id; var antes = App.X.ocup[id];
    Object.assign(n, { src: w.src || 'Manual', origem: w.origem, origemDoc: w.origemDoc, turmaId: w.turmaId, div: w.div }); Object.keys(n).forEach(function (k) { if (n[k] === undefined) delete n[k]; });
    Store.put('ocup', id, n); audit(novo ? 'Criou ocupação' : 'Editou ocupação', itemDesc(n), novo ? null : payload(w), n);
    toast(novo ? 'Ocupação criada' : 'Alterações salvas', '', function () { if (antes) Store.put('ocup', id, antes); else Store.del('ocup', id); });
  } });
  var ov = modal(novo ? 'Nova ocupação' : 'Ocupação — ' + (w.rotulo || ''), body, btns, true);
  $('#e_rec', ov).onchange = function () { $('#e_dtw', ov).hidden = this.value !== 'data'; };
}
function substituicao(w) {
  var D = App.D;
  modal('Registrar substituição', '<p class="small muted" style="margin:0">Cria uma ocupação por data para o substituto e libera o titular nesse dia, sem alterar a grade recorrente.</p><label class="f"><span>Data</span><input type="date" class="in" id="s_dt" value="' + iso(addD(App.week || mondayOf(new Date()), w.dia)) + '"></label><label class="f"><span>Substituto</span><select class="in" id="s_doc">' + D.docentes.filter(function (d) { return d.id !== w.docenteId; }).map(function (d) { var h = w.ucId ? D.hab(w.ucId, d.id) : null; return '<option value="' + esc(d.id) + '">' + esc(d.nome) + (h ? ' ✓ habilitado' : '') + '</option>'; }).join('') + '</select></label><label class="f"><span>Motivo</span><input class="in" id="s_mot"></label>',
    [{ t: 'Cancelar' }, { t: 'Registrar', cls: 'pri', fn: function () {
      var dt = $('#s_dt').value; if (!dt) return false; var sub = $('#s_doc').value, mot = $('#s_mot').value;
      Store.put('datadas', uid('dt'), { docenteId: w.docenteId, data: dt, per: w.per, rotulo: 'Ausência (substituído)', tipo: 'OUTRO', substitui: true, obs: mot });
      Store.put('datadas', uid('dt'), Object.assign(payload(w), { docenteId: sub, data: dt, tipo: 'SUBSTITUIÇÃO', rotulo: 'Subst. ' + (w.rotulo || ''), substituiDe: w.docenteId, obs: mot, src: 'Manual' }));
      audit('Substituição', itemDesc(w), { titular: (D.doc[w.docenteId] || {}).nome }, { substituto: (D.doc[sub] || {}).nome, data: dt });
      toast('Substituição registrada em ' + fmtD(dt));
    } }]);
}
function editarDatada(x) {
  var id = x.id;
  modal('Ocupação em ' + fmtD(x.data), '<div><b>' + esc(x.rotulo || x.tipo) + '</b><div class="small muted">' + esc((App.D.doc[x.docenteId] || {}).nome) + ' · ' + PERN[x.per] + (x.hIni ? ' · ' + x.hIni + '–' + x.hFim : '') + '</div>' + (x.obs ? '<p>' + esc(x.obs) + '</p>' : '') + (x.origem ? '<div class="orig">' + esc(x.origem) + '</div>' : '') + '</div>',
    [{ t: 'Fechar' }].concat(App.X.datadas[id] && App.canWrite ? [{ t: 'Excluir', cls: 'danger', fn: function () { var a = App.X.datadas[id]; Store.del('datadas', id); audit('Excluiu ocupação por data', x.rotulo, a, null); toast('Removida', '', function () { Store.put('datadas', id, a); }); } }] : []));
}
function lote(acao) {
  var ids = Object.keys(App._mapaSel);
  if (acao === 'x') { App._mapaSel = {}; return render(); }
  if (acao === 'del') return confirmar('Excluir ' + ids.length + ' ocupações?', function () { ids.forEach(function (id) { var w = itemById(id); if (w) Store.put('ocup', id, Object.assign(payload(w), { deleted: true })); }); audit('Exclusão em lote', ids.length + ' itens'); App._mapaSel = {}; toast(ids.length + ' ocupações excluídas'); }, 'Excluir');
  modal('Alterar em lote (' + ids.length + ')', '<p class="small muted" style="margin:0">Deixe em branco o que não deve mudar.</p><div class="grid g2"><label class="f"><span>Turno</span><select class="in" id="l_per"><option value="">—</option>' + PERS.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join('') + '</select></label><label class="f"><span>Dia</span><select class="in" id="l_dia"><option value="">—</option>' + DIAS.map(function (d, i) { return '<option value="' + i + '">' + d + '</option>'; }).join('') + '</select></label><label class="f"><span>Tipo</span><select class="in" id="l_tipo"><option value="">—</option>' + cfg().tipos.map(function (t) { return '<option>' + t.cod + '</option>'; }).join('') + '</select></label><label class="f"><span>Sala</span><input class="in" id="l_sala"></label><label class="f"><span>Docente</span><select class="in" id="l_doc"><option value="">—</option>' + docOpts().map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></label></div>',
    [{ t: 'Cancelar' }, { t: 'Aplicar', cls: 'pri', fn: function () {
      var m = {}; if ($('#l_per').value) m.per = $('#l_per').value; if ($('#l_dia').value) m.dia = +$('#l_dia').value; if ($('#l_tipo').value) m.tipo = $('#l_tipo').value; if ($('#l_sala').value) m.sala = $('#l_sala').value; if ($('#l_doc').value) m.docenteId = $('#l_doc').value;
      var n = 0, cf = 0; ids.forEach(function (id) { var w = itemById(id); if (!w) return; var nv = Object.assign(payload(w), m); if (checkNovo(nv, id).length) cf++; Store.put('ocup', id, nv); n++; });
      audit('Alteração em lote', n + ' itens', null, m); App._mapaSel = {}; toast(n + ' ocupações alteradas' + (cf ? ' · ' + cf + ' com conflito' : ''), cf ? 'bad' : '');
    } }]);
}

/* ============ ENCONTRAR DOCENTE ============ */
PAGES.encontrar = function () {
  var D = App.D, Q = App.fs.enc = App.fs.enc || { modo: 'dia', dia: '1', hi: '13:00', hf: '17:00', uc: '', mod: '', data: '' };
  var html = ph('Encontrar docente', 'Cruza habilitações (CAI/CT), grade semanal, calendário, FIC e disponibilidades. Ausência de registro aparece como <b>disponibilidade não confirmada</b>.');
  html += '<div class="card" style="margin-bottom:14px"><div class="bd"><div class="grid g4">' +
    '<label class="f" style="grid-column:span 2"><span>Unidade curricular</span><select class="in" id="q_uc"><option value="">Qualquer (só disponibilidade)</option>' + D.cursos.map(function (c) { return '<optgroup label="' + esc(c.modalidade + ' · ' + c.nome + (c.grupo ? ' (' + c.grupo + ')' : '')) + '">' + D.ucs.filter(function (u) { return u.cursoId === c.id; }).map(function (u) { return '<option value="' + esc(u.id) + '"' + (Q.uc === u.id ? ' selected' : '') + '>' + esc(u.termo + ' · ' + u.sigla + ' — ' + u.nome) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></label>' +
    '<label class="f"><span>Pesquisar por</span><select class="in" id="q_modo"><option value="dia"' + (Q.modo === 'dia' ? ' selected' : '') + '>Dia da semana</option><option value="data"' + (Q.modo === 'data' ? ' selected' : '') + '>Data específica</option></select></label>' +
    (Q.modo === 'dia' ? '<label class="f"><span>Dia</span><select class="in" id="q_dia">' + DIAS.map(function (d, i) { return '<option value="' + i + '"' + (String(i) === Q.dia ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' : '<label class="f"><span>Data</span><input type="date" class="in" id="q_data" value="' + esc(Q.data || iso(new Date())) + '"></label>') +
    '<label class="f"><span>Turno (atalho)</span><select class="in" id="q_turno"><option value="">—</option><option value="M">Manhã</option><option value="T">Tarde</option><option value="N">Noite</option></select></label>' +
    '<label class="f"><span>Início</span><input type="time" class="in" id="q_hi" value="' + esc(Q.hi) + '"></label><label class="f"><span>Término</span><input type="time" class="in" id="q_hf" value="' + esc(Q.hf) + '"></label>' +
    '<label class="f"><span>Docentes</span><select class="in" id="q_grp"><option value="">Todos</option><option value="cad"' + (Q.grp === 'cad' ? ' selected' : '') + '>Só cadastrados (sem “a conciliar”)</option></select></label>' +
    '</div><div class="row" style="margin-top:10px"><button class="btn pri" id="q_go">' + icon('search') + 'Buscar</button><span class="small muted">Exemplo: “docente habilitado para uma UC na terça, das 13h às 17h”.</span></div></div></div>';
  var R = buscarDocentes(Q);
  App._enc = R;
  var cats = [['c1', 'Habilitados e totalmente disponíveis (livre confirmado)'], ['c2', 'Habilitados, sem ocupação — disponibilidade não confirmada'], ['c3', 'Habilitados com disponibilidade parcial'], ['c4', 'Habilitados, porém ocupados / indisponíveis'], ['c5', 'Livres, mas sem habilitação para a UC']];
  html += '<div class="row" style="margin-bottom:10px">' + cats.map(function (c) { var n = R.filter(function (r) { return r.cat === c[0]; }).length; return '<span class="tag ' + (c[0] === 'c1' ? 'ok' : c[0] === 'c4' ? 'bad' : c[0] === 'c3' ? 'warn' : '') + '">' + n + ' · ' + c[1].split(' ')[0] + (c[0] === 'c2' ? ' n/conf.' : c[0] === 'c3' ? ' parcial' : c[0] === 'c4' ? ' ocupados' : c[0] === 'c5' ? ' s/ hab.' : ' livres') + '</span>'; }).join('') + '<span class="sp"></span>' + expBtns('enc') + '</div>';
  html += '<div class="res">' + (R.length ? R.map(function (r, i) {
    return '<div class="rc ' + r.cat + '"><div class="row"><div class="score">' + r.score + '</div><div class="av">' + esc(initials(r.d.nome)) + '</div></div><div><b>' + esc(r.d.nome) + '</b> ' + (r.d.provisorio ? '<span class="tag warn">a conciliar</span> ' : '') + '<span class="tag">' + esc(r.catNome) + '</span><div class="small" style="margin-top:4px">' + esc(r.motivo) + '</div>' + (r.choques.length ? '<div class="small muted">Ocupações no intervalo: ' + r.choques.map(function (w) { return esc(itemDesc(w) + ' (' + itemQuando(w) + ')'); }).join('; ') + '</div>' : '') + '</div><div class="row"><button class="btn sm" data-perfil="' + esc(r.d.id) + '">Ver grade</button>' + (Q.uc && App.canWrite ? '<button class="btn sm pri" data-dist="' + i + '">Distribuir</button>' : '') + '</div></div>';
  }).join('') : '<div class="empty">Sem resultados.</div>') + '</div>';
  EXP.enc = function () { return { nome: 'Encontrar docente', cols: [{ t: 'Compatibilidade', k: 'score' }, { t: 'Docente', v: function (r) { return r.d.nome; } }, { t: 'Categoria', k: 'catNome' }, { t: 'Motivo', k: 'motivo' }], rows: R }; };
  return html;
};
PAGES.encontrar.after = function (el) {
  var Q = App.fs.enc;
  var upd = function () { Q.uc = $('#q_uc').value; Q.modo = $('#q_modo').value; if ($('#q_dia')) Q.dia = $('#q_dia').value; if ($('#q_data')) Q.data = $('#q_data').value; Q.hi = $('#q_hi').value; Q.hf = $('#q_hf').value; Q.grp = $('#q_grp').value; };
  $('#q_turno').onchange = function () { var t = this.value, C = cfg(); if (!t) return; var g = C.horarios[t].filter(function (s) { return s[0]; }); if (g.length) { $('#q_hi').value = g[0][0]; $('#q_hf').value = g[g.length - 1][1]; } else { toast('Horários da noite não configurados — usando o turno inteiro'); $('#q_hi').value = '18:00'; $('#q_hf').value = '23:00'; } };
  $('#q_go').onclick = function () { upd(); render(); };
  $('#q_modo').onchange = function () { upd(); render(); };
  $$('[data-perfil]', el).forEach(function (b) { b.onclick = function () { perfilDocente(b.dataset.perfil); }; });
  $$('[data-dist]', el).forEach(function (b) { b.onclick = function () { var r = App._enc[+b.dataset.dist]; distribuirPara(r.d.id, Q); }; });
};
function buscarDocentes(Q) {
  var D = App.D, C = D.cfg, hi = tmin(Q.hi), hf = tmin(Q.hf), u = D.uc[Q.uc];
  var dia = Q.modo === 'data' ? dowIdx(pd(Q.data || iso(new Date()))) : +Q.dia;
  var itensBase = Q.modo === 'data' ? itensDoDia(Q.data || iso(new Date()), D) : D.W.filter(function (w) { return w.dia === dia; });
  var marca = Q.modo === 'data' ? D.marcas[Q.data] : null;
  // posições de aula dentro do intervalo
  var slots = []; PERS.forEach(function (p) { (C.horarios[p[0]] || []).forEach(function (s, i) { if (s[0] && s[1] && tmin(s[0]) < hf && tmin(s[1]) > hi) slots.push(dia + '-' + p[0] + '-' + (i + 1)); }); });
  var noiteSemHora = hf > 18 * 60 && !C.horarios.N.some(function (s) { return s[0]; });
  if (noiteSemHora) for (var a = 1; a <= 5; a++) if (slots.indexOf(dia + '-N-' + a) < 0) slots.push(dia + '-N-' + a);
  var res = [];
  D.docentes.forEach(function (d) {
    if (Q.grp === 'cad' && d.provisorio) return;
    var hab = u ? D.hab(u.id, d.id) : null;
    var choques = itensBase.filter(function (w) { if (w.docenteId !== d.id) return false; if (w.ti != null && w.tf != null) return w.ti < hf && w.tf > hi; if (w.aIni == null) return false; for (var a = w.aIni; a <= w.aFim; a++) if (slots.indexOf(w.dia + '-' + w.per + '-' + a) >= 0) return true; return false; });
    var disp = D.disp[d.id] || {}, conf = slots.filter(function (k) { return disp[k] === 'L'; }).length, ind = slots.filter(function (k) { return disp[k] === 'I'; }).length;
    var occSlots = {}; choques.forEach(function (w) { if (w.aIni != null) for (var a = w.aIni; a <= w.aFim; a++) occSlots[w.dia + '-' + w.per + '-' + a] = 1; });
    var nocc = slots.filter(function (k) { return occSlots[k]; }).length, livreSlots = slots.length - nocc - ind;
    var cat, catNome, score, mot;
    var hTxt = 'entre ' + Q.hi + ' e ' + Q.hf;
    if (marca && marca.letivo === false) { cat = 'c4'; catNome = 'Dia não letivo'; score = 0; mot = 'Data marcada como ' + marca.nome; }
    else if (d.status === 'afastado') { cat = 'c4'; catNome = 'Afastado'; score = 5; mot = 'Docente com situação “afastado”'; }
    else if (u && !hab) { if (!choques.length && !ind) { cat = 'c5'; catNome = 'Livre, sem habilitação'; score = 30; mot = 'Sem ocupação registrada ' + hTxt + ', mas não há marcação x para ' + u.sigla + ' nas abas CAI/CT.'; } else return; }
    else if (!choques.length && !ind && conf === slots.length && slots.length) { cat = 'c1'; catNome = 'Totalmente disponível'; score = 100; mot = (u ? 'Habilitado para ' + u.sigla + ' (' + u.nome + '), ' : '') + 'com disponibilidade confirmada ' + hTxt + '.'; }
    else if (!choques.length && !ind) { cat = 'c2'; catNome = 'Disponibilidade não confirmada'; score = 70 + Math.round(conf / Math.max(1, slots.length) * 20); mot = (u ? 'Habilitado para o componente curricular, ' : '') + 'sem ocupação registrada ' + hTxt + ', com disponibilidade ' + (conf ? 'confirmada só em ' + conf + ' de ' + slots.length + ' aulas.' : 'ainda não confirmada.'); }
    else if (livreSlots > 0) { cat = 'c3'; catNome = 'Disponibilidade parcial'; score = 40 + Math.round(livreSlots / slots.length * 25); mot = (u ? 'Habilitado; ' : '') + nocc + ' de ' + slots.length + ' aulas ' + hTxt + ' já ocupadas' + (ind ? ', ' + ind + ' marcadas indisponíveis' : '') + '.'; }
    else { cat = 'c4'; catNome = 'Ocupado'; score = 10; mot = (u ? 'Habilitado, mas ' : '') + 'ocupado ' + hTxt + (ind ? ' / marcado indisponível' : '') + '.'; }
    var carga = cargaDoc(d.id).aulas; score -= Math.min(9, Math.round(carga / 5));
    if (noiteSemHora) mot += ' (Horários noturnos não configurados: comparado pelo turno inteiro.)';
    res.push({ d: d, cat: cat, catNome: catNome, score: Math.max(0, score), motivo: mot + ' Carga atual: ' + carga + ' aulas/semana.', choques: choques, hab: hab });
  });
  return res.sort(function (a, b) { return a.cat.localeCompare(b.cat) || b.score - a.score; });
}
function distribuirPara(docId, Q) {
  var D = App.D, u = D.uc[Q.uc], dia = Q.modo === 'data' ? dowIdx(pd(Q.data)) : +Q.dia, per = perOf(Q.hi);
  var g = cfg().horarios[per], a1 = 1, a2 = 5; g.forEach(function (s, i) { if (s[0] && tmin(s[0]) <= tmin(Q.hi)) a1 = i + 1; if (s[1] && tmin(s[1]) <= tmin(Q.hf)) a2 = i + 1; });
  novoItem({ docenteId: docId, dia: dia, per: per, aIni: a1, aFim: Math.max(a1, a2), tipo: u.modalidade, ucId: u.id, uc: u.sigla, curso: D.curso[u.cursoId].nome, rotulo: u.modalidade + ' ', obs: 'Distribuição iniciada pelo Encontrar Docente' });
}

/* ============ CALENDÁRIO ANUAL ============ */
PAGES.calendario = function () {
  var D = App.D, C = D.cfg, S = fState('cal'); App.calV = App.calV || 'mes';
  if (!App.calD) { var hoje = new Date(); App.calD = hoje.getFullYear() === C.ano ? hoje : new Date(C.ano, 0, 1); }
  var cd = App.calD, V = App.calV;
  var defs = [{ k: 'doc', label: 'Docente', opts: docOpts() }, { k: 'per', label: 'Turno', opts: PERS }, { k: 'tipo', label: 'Modalidade / atividade', opts: C.tipos.map(function (t) { return [t.cod, t.cod]; }) }, { k: 'q', type: 'text', label: 'Pesquisar ocupação…' }];
  var html = ph('Calendário anual ' + C.ano, 'Baseado na aba Planilha1: feriados/recessos (vermelho), sábados marcados (amarelo) e marcações azuis. A grade semanal é projetada nos dias letivos; ocupações por data não alteram a grade recorrente.',
    '<div class="seg">' + [['ano', 'Ano'], ['mes', 'Mês'], ['sem', 'Semana'], ['dia', 'Dia']].map(function (v) { return '<button data-cv2="' + v[0] + '" class="' + (V === v[0] ? 'on' : '') + '">' + v[1] + '</button>'; }).join('') + '</div><button class="btn edit-only" id="cal_copy">' + icon('copy') + 'Copiar semana</button><button class="btn pri edit-only" id="cal_new">' + icon('plus') + 'Ocupação por data</button>');
  html += FB('cal', defs, null, function () { render(); });
  var filt = function (w) { return fmatch(S, 'doc', w.docenteId) && fmatch(S, 'per', w.per) && fmatch(S, 'tipo', w.tipo) && (!S.q || norm(itemDesc(w)).indexOf(norm(S.q)) >= 0); };
  var nav = function (lbl) { return '<div class="row" style="margin-bottom:10px"><button class="btn sm" data-cn="-1" aria-label="Anterior">' + icon('chevron-left') + '</button><h2 style="min-width:220px;text-align:center">' + lbl + '</h2><button class="btn sm" data-cn="1" aria-label="Próximo">' + icon('chevron-right') + '</button><button class="btn sm ghost" data-cn="0">Hoje</button><span class="sp"></span><div class="legend"><span><i style="background:#e5484d"></i>Feriado/recesso</span><span><i style="background:#f5d547"></i>Sábado marcado</span><span><i style="background:#22a6dc"></i>Marcação azul</span></div></div>'; };
  var docsAtivos = D.docentes.filter(function (d) { return fmatch(S, 'doc', d.id); });
  if (V === 'ano') {
    html += '<div class="yr">' + MESES.map(function (mn, mi) { var f = new Date(C.ano, mi, 1), pad = dowIdx(f), dim = new Date(C.ano, mi + 1, 0).getDate(), g = ''; for (var i = 0; i < pad; i++) g += '<span></span>'; for (var d = 1; d <= dim; d++) { var ds = iso(new Date(C.ano, mi, d)), m = D.marcas[ds], dw = new Date(C.ano, mi, d).getDay(); g += '<span data-day="' + ds + '" class="' + (m ? m.tipo : '') + (dw === 0 ? ' d0' : '') + '" title="' + esc(m ? m.nome : '') + '">' + d + '</span>'; } return '<div class="mini"><b>' + mn + '</b><div class="g" style="margin-top:6px">' + ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(function (x) { return '<span class="muted">' + x + '</span>'; }).join('') + g + '</div></div>'; }).join('') + '</div>';
    var tot = { fer: 0, sab: 0, extra: 0 }; for (var k in D.marcas) tot[D.marcas[k].tipo] = (tot[D.marcas[k].tipo] || 0) + 1;
    html += '<p class="small muted">' + tot.fer + ' dias não letivos (exceto domingos) · ' + (tot.sab || 0) + ' sábados marcados · ' + (tot.extra || 0) + ' marcações azuis. Clique num dia para ver docentes e períodos.</p>';
  } else if (V === 'mes') {
    html += nav(MESES[cd.getMonth()] + ' ' + cd.getFullYear());
    var first = new Date(cd.getFullYear(), cd.getMonth(), 1), start = addD(first, -dowIdx(first));
    html += '<div class="row" style="align-items:flex-start;gap:14px"><div style="flex:1"><div class="cal">' + ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(function (x) { return '<div class="dh">' + x + '</div>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = addD(start, i), ds = iso(d), m = D.marcas[ds], its = itensDoDia(ds, D).filter(filt), out = d.getMonth() !== cd.getMonth();
      var docsOc = uniq(its.map(function (w) { return w.docenteId; })).filter(function (x) { return docsAtivos.some(function (dd) { return dd.id === x; }); }).length;
      var pct = docsAtivos.length ? docsOc / docsAtivos.length : 0, nd = its.filter(function (w) { return w.datada; }).length;
      html += '<div class="cd' + (out ? ' out' : '') + (m ? ' ' + m.tipo : '') + (d.getDay() === 0 ? ' fds' : '') + (ds === iso(new Date()) ? ' hoje' : '') + '" data-day="' + ds + '"><div class="dn"><span>' + d.getDate() + '</span>' + (nd ? '<span class="tag" title="ocupações por data/FIC">' + nd + '</span>' : '') + '</div>' + (m ? '<div class="mk">' + esc(m.nome.split(' (')[0]) + '</div>' : '') + (its.length ? '<div class="small muted">' + docsOc + ' docente' + (docsOc === 1 ? '' : 's') + ' · ' + its.reduce(function (s, w) { return s + (w.aulas || 1); }, 0) + ' aulas</div><div class="bar" title="' + Math.round(pct * 100) + '% dos docentes com ocupação"><i style="width:' + Math.round(pct * 100) + '%;background:' + (pct > .8 ? 'var(--bad)' : pct > .5 ? 'var(--warn)' : 'var(--graf)') + '"></i></div>' : '') + '</div>';
    }
    html += '</div></div><div class="card edit-only" style="width:210px;flex:none"><div class="hd"><h3>Arraste para um dia</h3></div><div class="bd" style="display:grid;gap:6px;max-height:520px;overflow:auto">' + docsAtivos.map(function (d) { return '<div class="ap" draggable="true" data-dragdoc="' + esc(d.id) + '" style="background:var(--panel2);color:var(--ink);border:1px solid var(--line)">' + esc(d.nome) + '</div>'; }).join('') + '</div></div></div>';
  } else if (V === 'sem' || V === 'dia') {
    var ini = V === 'sem' ? mondayOf(cd) : new Date(cd), n = V === 'sem' ? 7 : 1;
    html += nav(V === 'sem' ? 'Semana de ' + fmtD(ini) : DIAS[dowIdx(cd)] ? DIAS[dowIdx(cd)] + ', ' + fmtD(cd) : 'Domingo, ' + fmtD(cd));
    html += '<div class="card scroll"><table class="t"><thead><tr><th>Docente</th>' + Array.from({ length: n }, function (_, i) { var d = addD(ini, i), m = D.marcas[iso(d)]; return '<th' + (m ? ' style="background:' + (m.tipo === 'fer' ? 'var(--badbg)' : m.tipo === 'sab' ? 'var(--warnbg)' : '') + '"' : '') + '>' + ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][dowIdx(d)] + ' ' + fmtD(d).slice(0, 5) + (m ? '<br><span class="small">' + esc(m.nome.split(' (')[0]) + '</span>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
    var cache = {}; for (var j = 0; j < n; j++) { var dj = iso(addD(ini, j)); cache[dj] = itensDoDia(dj, D).filter(filt); }
    docsAtivos.forEach(function (doc) {
      html += '<tr><td data-perfil="' + esc(doc.id) + '" style="cursor:pointer;white-space:nowrap"><b>' + esc(doc.nome) + '</b></td>';
      for (var j2 = 0; j2 < n; j2++) { var dj2 = iso(addD(ini, j2)); var its2 = cache[dj2].filter(function (w) { return w.docenteId === doc.id; });
        html += '<td>' + PERS.map(function (p) { var x = its2.filter(function (w) { return w.per === p[0]; }); return x.length ? '<div class="small"><b>' + p[0] + '</b> ' + x.map(function (w) { return '<span class="tag m" style="background:' + esc(tipoInfo(w.tipo).cor) + (w.datada ? ';outline:2px dashed #fff8' : '') + '">' + esc(w.rotulo) + '</span>'; }).join(' ') + '</div>' : ''; }).join('') + '</td>'; }
      html += '</tr>';
    });
    html += '</tbody></table></div>';
  }
  return html;
};
PAGES.calendario.after = function (el) {
  $$('[data-cv2]', el).forEach(function (b) { b.onclick = function () { App.calV = b.dataset.cv2; render(); }; });
  $$('[data-cn]', el).forEach(function (b) { b.onclick = function () { var k = +b.dataset.cn, d = App.calD; if (!k) App.calD = new Date(); else if (App.calV === 'mes') App.calD = new Date(d.getFullYear(), d.getMonth() + k, 1); else App.calD = addD(d, k * (App.calV === 'sem' ? 7 : 1)); render(); }; });
  $$('[data-day]', el).forEach(function (b) { b.onclick = function () { diaDetalhe(b.dataset.day); }; });
  $$('[data-perfil]', el).forEach(function (b) { b.onclick = function () { perfilDocente(b.dataset.perfil); }; });
  var nb = $('#cal_new', el); if (nb) nb.onclick = function () { novaDatada({ data: iso(App.calD) }); };
  var cp = $('#cal_copy', el); if (cp) cp.onclick = copiarSemana;
  $$('[data-dragdoc]', el).forEach(function (x) { x.ondragstart = function (e) { e.dataTransfer.setData('text/plain', x.dataset.dragdoc); App._dd = x.dataset.dragdoc; }; });
  $$('.cd', el).forEach(function (c) { c.ondragover = function (e) { if (App._dd) { e.preventDefault(); c.classList.add('over'); } }; c.ondragleave = function () { c.classList.remove('over'); }; c.ondrop = function (e) { e.preventDefault(); c.classList.remove('over'); var d = App._dd; App._dd = null; if (d) novaDatada({ data: c.dataset.day, docenteId: d }); }; });
};
function diaDetalhe(ds) {
  var D = App.D, its = itensDoDia(ds, D), m = D.marcas[ds];
  var rows = D.docentes.map(function (d) { var x = its.filter(function (w) { return w.docenteId === d.id; }); return { d: d, x: x }; }).filter(function (r) { return r.x.length || !r.d.provisorio; });
  var body = (m ? '<div class="tag ' + (m.tipo === 'fer' ? 'bad' : m.tipo === 'sab' ? 'warn' : '') + '" style="margin-bottom:10px">' + esc(m.nome) + (m.origem ? ' · ' + esc(m.origem) : '') + '</div>' : '') +
    '<div class="row" style="margin-bottom:12px"><button class="btn sm pri edit-only" id="dd_new">' + icon('plus') + 'Ocupação nesta data</button><button class="btn sm edit-only" id="dd_mark">' + icon('flag') + 'Marcar dia (feriado/recesso/evento)</button></div>' +
    '<table class="t"><thead><tr><th>Docente</th><th>Manhã</th><th>Tarde</th><th>Noite</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td><b>' + esc(r.d.nome) + '</b></td>' + PERS.map(function (p) { var x = r.x.filter(function (w) { return w.per === p[0]; }); var st = ''; if (!x.length) { var c = D.disp[r.d.id] || {}, di = dowIdx(pd(ds)); for (var a = 1; a <= 5; a++) if (c[di + '-' + p[0] + '-' + a] === 'L') st = '<span class="tag ok">livre conf.</span>'; } return '<td>' + (x.map(function (w) { return '<div class="small"><span class="tag m" style="background:' + esc(tipoInfo(w.tipo).cor) + '">' + esc(w.rotulo) + '</span> ' + (w.datada ? '<span class="muted">(por data)</span>' : '') + '</div>'; }).join('') || st || '<span class="muted small">—</span>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
  var ov = drawer(DIAS[dowIdx(pd(ds))] ? DIAS[dowIdx(pd(ds))] + ', ' + fmtD(ds) : 'Domingo, ' + fmtD(ds), body, its.length + ' ocupações neste dia');
  $('#dd_new', ov).onclick = function () { novaDatada({ data: ds }); };
  $('#dd_mark', ov).onclick = function () { marcarDia(ds); };
}
function novaDatada(pre) {
  var D = App.D, C = D.cfg;
  modal('Ocupação em data específica', '<p class="small muted" style="margin:0">Não altera a grade semanal recorrente.</p><div class="grid g2"><label class="f"><span>Data</span><input type="date" class="in" id="n_dt" value="' + esc(pre.data || iso(new Date())) + '"></label><label class="f"><span>Docente</span><select class="in" id="n_doc">' + docOpts().map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === pre.docenteId ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label><label class="f"><span>Turno</span><select class="in" id="n_per">' + PERS.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join('') + '</select></label><label class="f"><span>Tipo</span><select class="in" id="n_tipo">' + C.tipos.map(function (t) { return '<option>' + t.cod + '</option>'; }).join('') + '</select></label><label class="f"><span>Início (opcional)</span><input type="time" class="in" id="n_hi"></label><label class="f"><span>Término (opcional)</span><input type="time" class="in" id="n_hf"></label></div><label class="f"><span>Descrição</span><input class="in" id="n_rot" placeholder="Ex.: Reunião pedagógica, visita técnica…"></label><label class="row small"><input type="checkbox" id="n_sub"> Substitui a grade recorrente deste turno nesse dia (ausência / troca)</label>',
    [{ t: 'Cancelar' }, { t: 'Salvar', cls: 'pri', fn: function () { var o = { data: $('#n_dt').value, docenteId: $('#n_doc').value, per: $('#n_per').value, tipo: $('#n_tipo').value, rotulo: $('#n_rot').value.trim() || $('#n_tipo').value, hIni: $('#n_hi').value || null, hFim: $('#n_hf').value || null, substitui: $('#n_sub').checked, src: 'Manual' }; if (!o.data) return false; Store.put('datadas', uid('dt'), o); audit('Ocupação por data', o.rotulo, null, o); toast('Registrada em ' + fmtD(o.data)); } }]);
}
function marcarDia(ds) {
  var C = cfg(), m = App.D.marcas[ds];
  modal('Marcar ' + fmtD(ds), '<label class="f"><span>Tipo</span><select class="in" id="m_t"><option value="fer">Feriado / recesso (não letivo)</option><option value="extra">Atividade extraordinária</option><option value="sab">Sábado letivo</option><option value="none">Remover marcação</option></select></label><label class="f"><span>Descrição</span><input class="in" id="m_n" value="' + esc(m ? m.nome : '') + '"></label>',
    [{ t: 'Cancelar' }, { t: 'Salvar', cls: 'pri', fn: function () { var t = $('#m_t').value; Store.put('cal', ds, { tipo: t, nome: $('#m_n').value || ({ fer: 'Feriado / recesso', extra: 'Atividade extraordinária', sab: 'Sábado letivo' }[t] || ''), letivo: t !== 'fer' }); audit('Marcou dia', ds, m, t); toast('Calendário atualizado'); } }]);
}
function copiarSemana() {
  modal('Copiar ocupações por data de uma semana', '<div class="grid g2"><label class="f"><span>Semana de origem (qualquer dia)</span><input type="date" class="in" id="c_de" value="' + iso(mondayOf(App.calD)) + '"></label><label class="f"><span>Semana de destino</span><input type="date" class="in" id="c_para" value="' + iso(addD(mondayOf(App.calD), 7)) + '"></label></div><p class="small muted" style="margin:0">Copia as ocupações por data (não a grade recorrente, que já vale para todas as semanas).</p>',
    [{ t: 'Cancelar' }, { t: 'Copiar', cls: 'pri', fn: function () {
      var de = mondayOf(pd($('#c_de').value)), para = mondayOf(pd($('#c_para').value)), delta = Math.round((para - de) / 864e5), n = 0;
      Object.keys(App.X.datadas).forEach(function (k) { var x = App.X.datadas[k]; if (x.deleted) return; var d = pd(x.data); if (d >= de && d < addD(de, 7)) { var c = JSON.parse(JSON.stringify(x)); c.data = iso(addD(d, delta)); delete c._at; delete c._by; Store.put('datadas', uid('dt'), c); n++; } });
      audit('Copiou semana', fmtD(de) + ' → ' + fmtD(para), null, n); toast(n + ' ocupações copiadas');
    } }]);
}
