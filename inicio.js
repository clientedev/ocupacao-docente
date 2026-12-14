/* Tela inicial: um card por docente com o status de agora e a semana inteira */
'use strict';

function diaDoDocente(docId, d, D) {
  // grade semanal recorrente (semana-tipo) + ocupações por data + FIC, respeitando feriados marcados
  var ds = iso(d), di = dowIdx(d), m = D.marcas[ds], out = [];
  if (m && m.letivo === false) return { fer: m, itens: [] };
  if (di > 5) return { itens: [] };
  var cancel = {}; D.datadas.forEach(function (x) { if (x.data === ds && x.substitui && x.docenteId === docId) cancel[x.per] = 1; });
  D.W.forEach(function (w) { if (w.docenteId === docId && w.dia === di && !w.dupAB && !cancel[w.per]) out.push(w); });
  D.datadas.forEach(function (x) { if (x.data === ds && x.docenteId === docId && !x.substitui) out.push(Object.assign({}, x, { dia: di, datada: true })); });
  D.fic.forEach(function (f) { if (D.res(f.docenteId) !== docId) return; f._s.forEach(function (s) { if (s.data === ds) out.push(calcItem({ id: 'fic:' + f.id + ':' + ds, docenteId: docId, rotulo: 'FIC ' + (f.codigo || f.nome), tipo: 'FIC', dia: di, hIni: s.hIni, hFim: s.hFim, intervalo: s.intervalo, sala: f.sala, ficId: f.id, datada: true }, D.cfg)); }); });
  out.sort(function (a, b) { return 'MTN'.indexOf(a.per) - 'MTN'.indexOf(b.per) || (a.ti || 0) - (b.ti || 0) || (a.aIni || 0) - (b.aIni || 0); });
  return { itens: out, marca: m };
}
function faixa(itens) {
  var t = itens.filter(function (w) { return w.ti != null && w.tf != null; }), sem = itens.filter(function (w) { return w.ti == null; });
  var ini = t.length ? Math.min.apply(null, t.map(function (w) { return w.ti; })) : null, fim = t.length ? Math.max.apply(null, t.map(function (w) { return w.tf; })) : null;
  var semPers = uniq(sem.map(function (w) { return w.per; }));
  return { ini: ini, fim: fim, semPers: semPers };
}
function hcurta(m) { var h = Math.floor(m / 60), r = m % 60; return h + 'h' + (r ? String(r).padStart(2, '0') : ''); }
function txtFaixa(f) {
  var a = f.ini != null ? hcurta(f.ini) + '–' + hcurta(f.fim) : '';
  var b = f.semPers.map(function (p) { return PERN[p]; }).join('/');
  return a && b ? a + '\n+ ' + b : a || b || '';
}
function statusAgora(docId, D, agora) {
  var hoje = diaDoDocente(docId, agora, D), nowM = agora.getHours() * 60 + agora.getMinutes(), its = hoje.itens;
  if (hoje.fer) return { k: 'fer', t: 'Dia não letivo', s: hoje.fer.nome.split(' (')[0], its: its };
  if (!its.length) return { k: 'off', t: dowIdx(agora) === 6 ? 'Domingo' : 'Sem aulas hoje', s: 'Nenhuma ocupação registrada para hoje', its: its };
  var cur = its.filter(function (w) { return w.ti != null && w.ti <= nowM && nowM < w.tf; })[0];
  if (cur) return { k: 'aula', t: 'Em aula agora', s: (cur.rotulo || cur.tipo) + (cur.uc ? ' · ' + cur.uc : '') + ' · até ' + hhmm(cur.tf) + ' (restam ' + fmtDur(cur.tf - nowM) + ')' + (cur.sala ? ' · ' + cur.sala : ''), w: cur, its: its };
  var noiteSem = its.filter(function (w) { return w.ti == null && w.per === 'N'; });
  if (noiteSem.length && nowM >= 18 * 60) return { k: 'aula', t: 'Período noturno', s: noiteSem.map(function (w) { return w.rotulo; }).join(', ') + ' · horário da noite não configurado', w: noiteSem[0], its: its };
  var prox = its.filter(function (w) { return w.ti != null && w.ti > nowM; })[0];
  if (prox) return { k: 'livre', t: 'Livre agora', s: 'Próxima: ' + (prox.rotulo || prox.tipo) + ' às ' + hhmm(prox.ti) + ' (em ' + fmtDur(prox.ti - nowM) + ')', w: prox, its: its };
  if (noiteSem.length) return { k: 'livre', t: 'Livre agora', s: 'À noite: ' + noiteSem.map(function (w) { return w.rotulo; }).join(', '), its: its };
  return { k: 'fim', t: 'Expediente encerrado', s: 'Última atividade terminou às ' + hhmm(faixa(its).fim), its: its };
}
function fmtDur(m) { m = Math.max(0, Math.round(m)); var h = Math.floor(m / 60), r = m % 60; return h ? h + 'h' + (r ? String(r).padStart(2, '0') + 'm' : '') : r + 'min'; }

PAGES.inicio = function () {
  var D = App.D, agora = new Date(), S = fState('inicio');
  if (!App.semIni) App.semIni = mondayOf(agora);
  var mon = App.semIni, hojeIso = iso(agora);
  var defs = [{ k: 'q', type: 'text', label: 'Buscar professor…' }, { k: 'st', label: 'Agora', opts: [['aula', 'Em aula'], ['livre', 'Livre agora'], ['fim', 'Expediente encerrado'], ['off', 'Sem aulas hoje'], ['fer', 'Dia não letivo']] }, { k: 'mod', label: 'Modalidade', opts: D.cfg.tipos.map(function (t) { return [t.cod, t.cod]; }) }, { k: 'per', label: 'Turno', opts: PERS }, { k: 'area', label: 'Área tecnológica', opts: uniq(D.docentes.map(function (d) { return d.area || '—'; })).map(function (x) { return [x, x]; }) }, { k: 'cad', label: 'Cadastro', opts: [['ok', 'Cadastrados'], ['conc', 'A conciliar']] }];
  var cards = D.docentes.map(function (d) {
    var st = statusAgora(d.id, D, agora), W = D.W.filter(function (w) { return w.docenteId === d.id && !w.dupAB; });
    return { d: d, st: st, mods: uniq(W.map(function (w) { return w.tipo; })), pers: uniq(W.map(function (w) { return w.per; })), carga: cargaDoc(d.id) };
  }).filter(function (c) { return (!S.q || norm(c.d.nome + ' ' + c.d.grafias.join(' ')).indexOf(norm(S.q)) >= 0) && fmatch(S, 'st', c.st.k) && fmatch(S, 'mod', c.mods) && fmatch(S, 'per', c.pers) && fmatch(S, 'area', c.d.area || '—') && fmatch(S, 'cad', c.d.provisorio ? 'conc' : 'ok'); });
  var ordem = App.fs.inicioOrd || 'status', rank = { aula: 0, livre: 1, fim: 2, off: 3, fer: 4 };
  cards.sort(function (a, b) { if (a.d.provisorio !== b.d.provisorio) return a.d.provisorio ? 1 : -1; if (ordem === 'nome') return a.d.nome.localeCompare(b.d.nome); if (ordem === 'carga') return b.carga.aulas - a.carga.aulas; return rank[a.st.k] - rank[b.st.k] || a.d.nome.localeCompare(b.d.nome); });
  var todos = D.docentes.map(function (d) { return statusAgora(d.id, D, agora).k; });
  var n = function (k) { return todos.filter(function (x) { return x === k; }).length; };
  var vig = D.cfg.vigencia || {}, fora = (vig.ini && iso(addD(mon, 5)) < vig.ini) || (vig.fim && iso(mon) > vig.fim);
  var html = '<div class="ph"><div><h1>Semana dos professores</h1><p>' + esc(DIAS[dowIdx(agora)] || 'Domingo') + ', ' + fmtD(agora) + ' · <b id="relogio">' + hhmm(agora.getHours() * 60 + agora.getMinutes()) + '</b> — clique num dia para ver e editar, ou no lápis para abrir o professor.</p></div><div class="act"><div class="seg">' + [['status', 'Status'], ['nome', 'Nome'], ['carga', 'Carga']].map(function (o) { return '<button data-ord="' + o[0] + '" class="' + (ordem === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div><button class="btn pri edit-only" onclick="go(\'mapa\')">' + icon('grid-3x3') + 'Editar no mapa</button></div></div>';
  html += '<div class="nowbar">' + [['aula', 'Em aula agora', n('aula')], ['livre', 'Livres agora (entre aulas)', n('livre')], ['fim', 'Expediente encerrado', n('fim')], ['off', 'Sem aulas hoje', n('off') + n('fer')]].map(function (x) { return '<button class="nowk ' + x[0] + (S.st && S.st.length === 1 && S.st[0] === x[0] ? ' sel' : '') + '" data-stk="' + x[0] + '"><i></i><b>' + x[2] + '</b><span>' + x[1] + '</span></button>'; }).join('') + '</div>';
  html += FB('inicio', defs, cards.length, function () { render(); });
  html += '<div class="row" style="margin:-2px 0 12px"><button class="btn sm" data-sem="-7" aria-label="Semana anterior">' + icon('chevron-left') + '</button><b>Semana de ' + fmtD(mon) + ' a ' + fmtD(addD(mon, 5)) + '</b><button class="btn sm" data-sem="7" aria-label="Próxima semana">' + icon('chevron-right') + '</button>' + (iso(mon) !== iso(mondayOf(agora)) ? '<button class="btn sm ghost" data-sem="0">Esta semana</button>' : '') + (fora ? '<span class="small muted">Fora da vigência configurada (' + fmtD(vig.ini) + ' a ' + fmtD(vig.fim) + ') — exibindo a grade semanal de referência.</span>' : '') + '</div>';
  if (!cards.length) return html + '<div class="card"><div class="empty">Nenhum professor com esses filtros.</div></div>';
  html += '<div class="legend" style="margin:0 0 10px">' + D.cfg.tipos.filter(function (t) { return D.W.some(function (w) { return w.tipo === t.cod; }); }).map(function (t) { return '<span><i style="background:' + esc(t.cor) + '"></i>' + esc(t.cod) + ' — ' + esc(t.nome) + '</span>'; }).join('') + '<span><i style="background:#e8f7ee;border:1px solid #b9e6cb"></i>Livre confirmado</span><span><i style="border:1px dashed #adb5bd"></i>Sem registro</span></div>';
  html += '<div class="pcards">' + cards.map(function (c) { return cardDocente(c, mon, hojeIso, agora); }).join('') + '</div>';
  return html;
};
function cardDocente(c, mon, hojeIso, agora) {
  var D = App.D, d = c.d, st = c.st, f = faixa(st.its), nowM = agora.getHours() * 60 + agora.getMinutes();
  var pct = f.ini != null && f.fim > f.ini ? Math.max(0, Math.min(100, Math.round((nowM - f.ini) / (f.fim - f.ini) * 100))) : null;
  var hojeChip = st.w ? (st.w.rotulo || st.w.tipo) : st.its.length ? st.its[0].rotulo : (st.k === 'fer' ? 'Não letivo' : 'Sem aula');
  var corChip = st.w ? tipoInfo(st.w.tipo).cor : st.its.length ? tipoInfo(st.its[0].tipo).cor : '#6c757d';
  var dias = [], tem = { M: 0, T: 0, N: 0 }, disp = D.disp[d.id] || {};
  for (var i = 0; i < 6; i++) { var dd = addD(mon, i), r = diaDoDocente(d.id, dd, D); r.dd = dd; r.i = i; r.hoje = iso(dd) === hojeIso; r.itens.forEach(function (w) { tem[w.per] = 1; }); dias.push(r); }
  var pers = PERS.filter(function (p) { return tem[p[0]]; }); if (!pers.length) pers = PERS.slice(0, 2);
  var semana = '<div class="wk" style="grid-template-columns:54px repeat(6,minmax(0,1fr))"><div></div>' + dias.map(function (r) {
    return '<button class="wkh' + (r.hoje ? ' hoje' : '') + (r.fer ? ' fer' : '') + '" data-wd="' + esc(d.id) + '|' + iso(r.dd) + '"><b>' + ['2ª', '3ª', '4ª', '5ª', '6ª', 'Sáb'][r.i] + '</b><span>' + fmtD(r.dd).slice(0, 5) + '</span></button>';
  }).join('');
  pers.forEach(function (p) {
    semana += '<div class="wkp">' + p[1] + '</div>';
    dias.forEach(function (r) {
      var its = r.itens.filter(function (w) { return w.per === p[0]; }), cls = 'wkc' + (r.hoje ? ' hoje' : '');
      if (r.fer) return semana += '<button class="' + cls + ' fer" data-wd="' + esc(d.id) + '|' + iso(r.dd) + '" title="' + esc(r.fer.nome) + '"><span class="wkf">Feriado</span></button>';
      if (!its.length) {
        var l = 0; for (var a = 1; a <= 5; a++) if (disp[r.i + '-' + p[0] + '-' + a] === 'L') l++;
        return semana += '<button class="' + cls + ' vaz' + (l ? ' liv' : '') + '" data-wd="' + esc(d.id) + '|' + iso(r.dd) + '" title="' + (l ? 'Livre confirmado' : 'Sem ocupação registrada') + '">' + (l ? '<span class="wkl">Livre</span>' : '') + '</button>';
      }
      semana += '<button class="' + cls + '" data-wd="' + esc(d.id) + '|' + iso(r.dd) + '">' + its.slice(0, 2).map(function (w) {
        var c = tipoInfo(w.tipo).cor, nome = w.uc && w.src === 'HORÁRIO' ? w.uc + ' ' + (w.turma || '') : (w.rotulo || w.tipo);
        var hr = w.ti != null ? hcurta(w.ti) + '–' + hcurta(w.tf) : (w.aIni != null ? (w.aIni === 1 && w.aFim === 5 ? 'turno todo' : w.aIni + 'ª–' + w.aFim + 'ª') : '');
        return '<span class="wkb" style="--c:' + esc(c) + '" title="' + esc((w.rotulo || '') + (w.uc ? ' · ' + w.uc : '') + ' · ' + PERN[w.per] + ' ' + hr + (w.sala ? ' · ' + w.sala : '')) + '"><b>' + esc(nome) + '</b><i>' + esc(hr) + '</i></span>';
      }).join('') + (its.length > 2 ? '<span class="wkm">+' + (its.length - 2) + '</span>' : '') + '</button>';
    });
  });
  semana += '</div>';
  return '<article class="pc ' + st.k + '">' +
    '<div class="pc-hd"><button class="pav" data-perfil="' + esc(d.id) + '" aria-label="Abrir ' + esc(d.nome) + '">' + esc(initials(d.nome).toUpperCase()) + '<span class="pdot"></span></button><div class="pc-id"><h3 data-perfil="' + esc(d.id) + '">' + esc(curto(d.nome)) + '</h3><div class="row" style="gap:8px"><span class="pchip" style="--c:' + esc(corChip) + '">' + esc(hojeChip) + ' <small>Hoje</small></span><span class="small muted">' + esc(d.provisorio ? 'Nome a conciliar' : d.area || c.mods.join(' · ') || 'Sem modalidade') + '</span></div></div><button class="ibtn" data-perfil="' + esc(d.id) + '" aria-label="Editar ' + esc(d.nome) + '">' + icon('pencil') + '</button></div>' +
    '<div class="pnow ' + st.k + '"><i class="pnd"></i><div class="pnt"><b>' + esc(st.t) + '</b><span>' + esc(st.s) + '</span></div>' + (f.ini != null || f.semPers.length ? '<div class="ppill">' + esc(f.ini != null ? hhmm(f.ini) + ' - ' + hhmm(f.fim) : f.semPers.map(function (p) { return PERN[p]; }).join('/')) + '</div>' : '') + '</div>' +
    (pct != null ? '<div class="pprog"><div class="row small"><span>Início: ' + hhmm(f.ini) + '</span><b>' + pct + '% cumprido</b><span>Fim: ' + hhmm(f.fim) + '</span></div><div class="pbar"><i style="width:' + pct + '%"></i></div></div>' : '<div class="pprog"><div class="row small muted"><span>' + (st.its.length ? 'Horários do turno não configurados — sem barra de progresso' : 'Sem expediente registrado hoje') + '</span></div><div class="pbar"><i style="width:0"></i></div></div>') +
    semana +
    '<div class="pfoot small muted"><span>' + c.carga.aulas + ' aulas/semana' + (c.carga.mins ? ' · ' + fmtH(c.carga.mins) : '') + '</span><span>' + D.habDoc(d.id).length + ' UCs habilitadas</span></div></article>';
}
PAGES.inicio.after = function (el) {
  $$('[data-perfil]', el).forEach(function (b) { b.onclick = function () { perfilDocente(b.dataset.perfil); }; });
  $$('[data-wd]', el).forEach(function (b) { b.onclick = function () { var p = b.dataset.wd.split('|'); diaProfessor(p[0], p[1]); }; });
  $$('[data-sem]', el).forEach(function (b) { b.onclick = function () { var k = +b.dataset.sem; App.semIni = k ? addD(App.semIni, k) : mondayOf(new Date()); render(); }; });
  $$('[data-ord]', el).forEach(function (b) { b.onclick = function () { App.fs.inicioOrd = b.dataset.ord; render(); }; });
  $$('[data-stk]', el).forEach(function (b) { b.onclick = function () { var S = fState('inicio'); S.st = S.st && S.st.length === 1 && S.st[0] === b.dataset.stk ? [] : [b.dataset.stk]; render(); }; });
};
function diaProfessor(docId, ds) {
  var D = App.D, d = D.doc[docId], dd = pd(ds), r = diaDoDocente(docId, dd, D), di = dowIdx(dd);
  var disp = D.disp[docId] || {};
  var body = (r.fer ? '<div class="tag bad">' + esc(r.fer.nome) + '</div>' : '') +
    '<div style="display:grid;gap:8px">' + (r.itens.length ? r.itens.map(function (w) { return '<button class="ditem" data-it="' + esc(w.id) + '" style="--c:' + esc(tipoInfo(w.tipo).cor) + '"><span class="dh">' + esc(w.ti != null ? hhmm(w.ti) + '–' + hhmm(w.tf) : PERN[w.per] + (w.aIni != null ? ' · ' + w.aIni + 'ª–' + w.aFim + 'ª' : '')) + '</span><span class="dt"><b>' + esc(w.rotulo || w.tipo) + '</b><small>' + esc([w.tipo, w.uc, w.sala, w.datada ? 'só nesta data' : 'semanal', w.origem].filter(Boolean).join(' · ')) + '</small></span>' + icon('pencil') + '</button>'; }).join('') : '<div class="empty">Nenhuma ocupação registrada neste dia.</div>') + '</div>' +
    (di < 6 ? '<h3 style="margin:16px 0 8px">Turnos sem ocupação</h3><div class="row">' + PERS.filter(function (p) { return !r.itens.some(function (w) { return w.per === p[0]; }); }).map(function (p) { var l = 0; for (var a = 1; a <= 5; a++) if (disp[di + '-' + p[0] + '-' + a] === 'L') l++; return '<span class="tag ' + (l ? 'ok' : '') + '">' + p[1] + ': ' + (l ? l + ' aulas livres confirmadas' : 'sem informação') + '</span>'; }).join('') + '</div>' : '') +
    '<div class="row edit-only" style="margin-top:16px"><button class="btn pri" id="dp_new">' + icon('plus') + 'Nova ocupação semanal</button><button class="btn" id="dp_date">' + icon('calendar-plus') + 'Só nesta data</button><button class="btn ghost" id="dp_perfil">Abrir professor</button></div>';
  var ov = drawer(d.nome, body, esc((DIAS[di] || 'Domingo') + ', ' + fmtD(dd)));
  $$('[data-it]', ov).forEach(function (b) { b.onclick = function () { var id = b.dataset.it, w = r.itens.filter(function (x) { return x.id === id; })[0]; if (!w) return; if (w.ficId) return editarFIC(w.ficId); if (w.datada) return editarDatada(w); editarItem(w); }; });
  var nb = $('#dp_new', ov); if (nb) nb.onclick = function () { novoItem({ docenteId: docId, dia: Math.min(di, 5), per: 'M', aIni: 1, aFim: 1, tipo: 'CT' }); };
  var nd = $('#dp_date', ov); if (nd) nd.onclick = function () { novaDatada({ data: ds, docenteId: docId }); };
  $('#dp_perfil', ov).onclick = function () { perfilDocente(docId); };
}
// relógio: atualiza os cards a cada minuto na tela inicial
setInterval(function () { if (App.page === 'inicio' && App.D && !$('.ov') && !App.dragging && !(document.activeElement && document.activeElement.matches && document.activeElement.matches('input,select,textarea'))) render(); }, 60000);
