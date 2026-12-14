/* Planejamento (distribuição inteligente), Salas, Relatórios, Importação, Configurações, Assistente, inicialização */
'use strict';

/* ============ PLANEJAR NOVA TURMA ============ */
function rankDocentes(ucId, dia, per, a1, a2) {
  var D = App.D, cargas = D.docentes.map(function (d) { return cargaDoc(d.id).aulas; }), media = cargas.reduce(function (a, b) { return a + b; }, 0) / Math.max(1, cargas.length), max = Math.max.apply(null, cargas.concat(1));
  return D.docentes.filter(function (d) { return d.status !== 'inativo'; }).map(function (d) {
    var hab = ucId ? D.hab(ucId, d.id) : false, cf = checkNovo({ docenteId: d.id, dia: dia, per: per, aIni: a1, aFim: a2 }, null).filter(function (c) { return c.tipo === 'docente' || c.tipo === 'indisponível'; });
    var disp = D.disp[d.id] || {}, n = a2 - a1 + 1, conf = 0; for (var a = a1; a <= a2; a++) if (disp[dia + '-' + per + '-' + a] === 'L') conf++;
    var carga = cargaDoc(d.id).aulas;
    var s = (hab ? 40 : 0) + (cf.length ? 0 : 25) + Math.round(conf / n * 15) + Math.round((1 - carga / max) * 12) + (carga <= media ? 8 : 0);
    var j = [hab ? 'habilitado (x na planilha ou ajuste)' : 'sem habilitação', cf.length ? 'conflito: ' + descConf(cf[0]) : 'sem choque de horário', conf === n ? 'disponibilidade integral confirmada' : conf ? 'disponibilidade confirmada em ' + conf + '/' + n + ' aulas' : 'disponibilidade não confirmada', 'carga atual ' + carga + ' aulas/sem' + (carga <= media ? ' (abaixo da média)' : ' (acima da média)')];
    return { d: d, s: s, hab: hab, cf: cf.length, just: j.join(' · ') };
  }).sort(function (a, b) { return b.s - a.s; });
}
function planejamento() {
  var D = App.D, ids = Object.keys(App.X.turmasx).filter(function (k) { return !App.X.turmasx[k].deleted; });
  var P = App._plan = App._plan || (ids.length ? Object.assign({ id: ids[0] }, JSON.parse(JSON.stringify(App.X.turmasx[ids[0]]))) : { id: uid('pl'), nome: '', cursoId: D.cursos[0].id, termo: '', per: 'N', blocos: [] });
  var ucs = D.ucs.filter(function (u) { return u.cursoId === P.cursoId && (!P.termo || u.termo === P.termo); });
  var termos = uniq(D.ucs.filter(function (u) { return u.cursoId === P.cursoId; }).map(function (u) { return u.termo; }));
  var html = '<div class="card" style="margin-bottom:12px"><div class="bd grid g4"><label class="f"><span>Rascunho</span><select class="in" id="pl_sel"><option value="">+ Novo planejamento</option>' + ids.map(function (k) { return '<option value="' + esc(k) + '"' + (k === P.id ? ' selected' : '') + '>' + esc(App.X.turmasx[k].nome || 'sem nome') + '</option>'; }).join('') + '</select></label><label class="f"><span>Identificação da turma</span><input class="in" id="pl_nome" value="' + esc(P.nome) + '" placeholder="Ex.: CT 1RD"></label><label class="f"><span>Curso</span><select class="in" id="pl_cur">' + D.cursos.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === P.cursoId ? ' selected' : '') + '>' + esc(c.modalidade + ' · ' + c.base + (c.grupo ? ' (' + c.grupo + ')' : '')) + '</option>'; }).join('') + '</select></label><div class="grid g2"><label class="f"><span>Termo</span><select class="in" id="pl_ter"><option value="">Todos</option>' + termos.map(function (t) { return '<option' + (t === P.termo ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label><label class="f"><span>Turno</span><select class="in" id="pl_per">' + PERS.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === P.per ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label></div></div></div>';
  html += '<div class="board"><div><div class="small muted" style="margin-bottom:8px">' + icon('hand') + ' Arraste os componentes para a grade da nova turma</div>' + ucs.map(function (u) { var placed = P.blocos.filter(function (b) { return b.ucId === u.id; }).reduce(function (s, b) { return s + b.a2 - b.a1 + 1; }, 0), need = u.aulasSemanais || 0, n = D.habUc(u.id).length; return '<div class="uccard' + (placed >= need ? ' done' : '') + '" draggable="true" data-uc="' + esc(u.id) + '" style="border-left-color:' + tipoInfo(u.modalidade).cor + '"><b>' + esc(u.sigla) + ' — ' + esc(u.nome) + '</b><div class="small muted">' + esc(u.termo) + ' · ' + placed + '/' + need + ' aulas · ' + n + ' habilitado' + (n === 1 ? '' : 's') + '</div></div>'; }).join('') + '</div>';
  html += '<div><div class="card scroll"><div class="og" style="grid-template-columns:44px repeat(5,minmax(90px,1fr))"><div class="h"></div>' + DIAS.slice(0, 5).map(function (d) { return '<div class="h day">' + d + '</div>'; }).join('');
  for (var a = 1; a <= 5; a++) { var t = slotTimes(P.per, a); html += '<div class="pl">' + a + 'ª' + (t ? '<br>' + t[0] : '') + '</div>'; for (var di = 0; di < 5; di++) { html += '<div class="cell" style="min-height:54px" data-pdia="' + di + '" data-pa="' + a + '">'; P.blocos.forEach(function (b, i) { if (b.dia === di && b.a1 === a) { var u = D.uc[b.ucId], d = D.doc[b.docenteId], n = b.a2 - b.a1 + 1; html += '<div class="chip" data-pb="' + i + '" style="background:' + tipoInfo(u ? u.modalidade : 'CT').cor + ';height:calc(' + n + '00% + ' + (n - 1) + 'px - 4px);bottom:auto;right:2px;flex-direction:column;align-items:flex-start;justify-content:center;white-space:normal;line-height:1.2;cursor:pointer"><span>' + esc(u ? u.sigla : '?') + '</span><span style="font-weight:400">' + (d ? esc(d.nome.split(' ')[0]) : '⚠ escolher docente') + '</span></div>'; } }); html += '</div>'; } }
  html += '</div></div><div class="row" style="margin-top:10px"><span class="small muted">' + P.blocos.length + ' blocos · ' + P.blocos.filter(function (b) { return !b.docenteId; }).length + ' sem docente. Nada é atribuído sem a sua aprovação.</span><span class="sp"></span><button class="btn" id="pl_save">Salvar rascunho</button><button class="btn danger" id="pl_del">Descartar</button><button class="btn pri" id="pl_ok">' + icon('check') + 'Aprovar e lançar na grade</button></div></div></div>';
  return html;
}
PAGES.turmas.planAfter = function (el) {
  var P = App._plan; if (!P || !$('#pl_cur', el)) return; var D = App.D;
  var save = function (silent) { Store.put('turmasx', P.id, { nome: P.nome, cursoId: P.cursoId, termo: P.termo, per: P.per, blocos: P.blocos }); if (!silent) toast('Rascunho salvo'); };
  $('#pl_sel', el).onchange = function () { var k = this.value; App._plan = k ? Object.assign({ id: k }, JSON.parse(JSON.stringify(App.X.turmasx[k]))) : { id: uid('pl'), nome: '', cursoId: D.cursos[0].id, termo: '', per: 'N', blocos: [] }; render(); };
  $('#pl_nome', el).onchange = function () { P.nome = this.value; };
  $('#pl_cur', el).onchange = function () { P.cursoId = this.value; P.termo = ''; render(); };
  $('#pl_ter', el).onchange = function () { P.termo = this.value; render(); };
  $('#pl_per', el).onchange = function () { P.per = this.value; render(); };
  $$('[data-uc]', el).forEach(function (c) { c.ondragstart = function (e) { App._pu = c.dataset.uc; e.dataTransfer.setData('text/plain', 'uc'); }; });
  $$('[data-pb]', el).forEach(function (c) { c.draggable = true; c.ondragstart = function (e) { App._pmove = +c.dataset.pb; e.dataTransfer.setData('text/plain', 'pb'); }; c.onclick = function () { escolherDocBloco(+c.dataset.pb); }; });
  $$('[data-pdia]', el).forEach(function (c) {
    c.ondragover = function (e) { if (App._pu || App._pmove != null) { e.preventDefault(); c.classList.add('over'); } };
    c.ondragleave = function () { c.classList.remove('over'); };
    c.ondrop = function (e) {
      e.preventDefault(); c.classList.remove('over'); var di = +c.dataset.pdia, a = +c.dataset.pa;
      var ocup = function (x, ign) { return P.blocos.some(function (b, i) { return i !== ign && b.dia === di && b.a1 <= x && b.a2 >= x; }); };
      if (App._pmove != null) { var b = P.blocos[App._pmove], n = b.a2 - b.a1; App._pmove = null; for (var k = a; k <= a + n; k++) if (k > 5 || ocup(k, P.blocos.indexOf(b))) return toast('Não cabe nesse horário', 'bad'); b.dia = di; b.a1 = a; b.a2 = a + n; b.docenteId = b.docenteId && rankDocentes(b.ucId, di, P.per, b.a1, b.a2).filter(function (r) { return r.d.id === b.docenteId && !r.cf; }).length ? b.docenteId : ''; save(true); return; }
      var u = D.uc[App._pu]; App._pu = null; if (!u) return;
      var feito = P.blocos.filter(function (b) { return b.ucId === u.id; }).reduce(function (s, b) { return s + b.a2 - b.a1 + 1; }, 0), resta = Math.max(1, (u.aulasSemanais || 1) - feito), a2 = a;
      if (ocup(a)) return toast('Horário já usado nesta turma', 'bad');
      while (a2 + 1 <= 5 && a2 - a + 1 < resta && !ocup(a2 + 1)) a2++;
      P.blocos.push({ ucId: u.id, dia: di, a1: a, a2: a2, docenteId: '' }); save(true);
      setTimeout(function () { escolherDocBloco(P.blocos.length - 1); }, 50);
    };
  });
  $('#pl_save', el).onclick = function () { P.nome = $('#pl_nome', el).value; save(); };
  $('#pl_del', el).onclick = function () { confirmar('Descartar este planejamento?', function () { Store.put('turmasx', P.id, { deleted: true }); App._plan = null; }); };
  $('#pl_ok', el).onclick = function () {
    P.nome = $('#pl_nome', el).value.trim(); if (!P.nome) return toast('Informe a identificação da turma', 'bad');
    var ok = P.blocos.filter(function (b) { return b.docenteId; }); if (!ok.length) return toast('Escolha os docentes dos blocos', 'bad');
    var c = D.curso[P.cursoId];
    confirmar('Lançar ' + ok.length + ' blocos da turma <b>' + esc(P.nome) + '</b> na grade semanal?' + (P.blocos.length > ok.length ? '<br><span class="small">' + (P.blocos.length - ok.length) + ' blocos sem docente ficarão no rascunho.</span>' : ''), function () {
      ok.forEach(function (b) { var u = D.uc[b.ucId]; Store.put('ocup', uid('m'), { docenteId: b.docenteId, dia: b.dia, per: P.per, aIni: b.a1, aFim: b.a2, tipo: c.modalidade, rotulo: P.nome, turma: P.nome.replace(/^\S+\s/, ''), curso: c.nome, ucId: u.id, uc: u.sigla, rec: 'semanal', src: 'Planejamento', origem: 'Planejamento ' + P.nome }); });
      P.blocos = P.blocos.filter(function (b) { return !b.docenteId; }); save(true);
      audit('Aprovou distribuição', P.nome, null, ok.length + ' blocos'); toast('Turma lançada na grade');
    }, 'Lançar');
  };
};
function escolherDocBloco(i) {
  var P = App._plan, b = P.blocos[i], D = App.D, u = D.uc[b.ucId], R = rankDocentes(b.ucId, b.dia, P.per, b.a1, b.a2);
  var ov = modal(u.sigla + ' · ' + DIAS[b.dia] + ' ' + b.a1 + 'ª–' + b.a2 + 'ª — docentes recomendados', '<p class="small muted" style="margin:0">Classificação: habilitação (40) · sem conflito (25) · disponibilidade confirmada (15) · carga atual (12) · equilíbrio (8).</p><div style="display:grid;gap:8px">' + R.slice(0, 12).map(function (r) { return '<label class="rc ' + (r.hab && !r.cf ? 'c1' : r.hab ? 'c3' : 'c5') + '" style="cursor:pointer"><div class="score">' + r.s + '</div><div><b>' + esc(r.d.nome) + '</b><div class="small">' + esc(r.just) + '</div></div><input type="radio" name="rk" value="' + esc(r.d.id) + '"' + (r.d.id === b.docenteId ? ' checked' : '') + '></label>'; }).join('') + '</div><div class="row"><label class="small">Aulas: <input type="number" class="in" id="bk_n" min="1" max="5" value="' + (b.a2 - b.a1 + 1) + '" style="width:70px"></label></div>',
    [{ t: 'Remover bloco', cls: 'danger', fn: function () { P.blocos.splice(i, 1); Store.put('turmasx', P.id, { nome: P.nome, cursoId: P.cursoId, termo: P.termo, per: P.per, blocos: P.blocos }); } }, { t: 'Cancelar' }, { t: 'Confirmar', cls: 'pri', fn: function (o) { var r = $('input[name=rk]:checked', o); b.docenteId = r ? r.value : ''; b.a2 = Math.min(5, b.a1 + Math.max(1, +$('#bk_n', o).value) - 1); Store.put('turmasx', P.id, { nome: P.nome, cursoId: P.cursoId, termo: P.termo, per: P.per, blocos: P.blocos }); } }], true);
}

/* ============ SALAS ============ */
PAGES.salas = function () {
  var D = App.D, uso = countBy(D.W.filter(function (w) { return w.sala; }), function (w) { return w.sala; }, function (w) { return w.aulas; });
  var html = ph('Salas', 'O nome do arquivo de horários menciona salas, mas nenhuma célula da aba HORÁRIO traz sala. Cadastre aqui e informe a sala nas ocupações — o sistema passa a apontar conflitos de sala.', '<button class="btn pri edit-only" id="s_new">' + icon('plus') + 'Nova sala</button>');
  var confS = D.conf.filter(function (c) { return c.tipo === 'sala'; });
  if (confS.length) html += '<div class="card" style="margin-bottom:12px;border-left:4px solid var(--bad)"><div class="bd">' + confS.map(function (c) { return '<div>' + esc(c.a.sala + ': ' + itemDesc(c.a) + ' × ' + itemDesc(c.b) + ' — ' + itemQuando(c.a)) + '</div>'; }).join('') + '</div></div>';
  html += '<div class="card">' + table([{ t: 'Sala', h: function (s) { return '<b>' + esc(s.nome) + '</b>'; }, v: function (s) { return s.nome; } }, { t: 'Tipo', k: 'tipo' }, { t: 'Capacidade', k: 'cap', num: 1 }, { t: 'Aulas/semana', v: function (s) { return uso[s.nome] || 0; }, num: 1 }, { t: 'Observações', k: 'obs' }], D.salas, { id: 'salas', click: true, key: function (s) { return s.id; }, empty: 'Nenhuma sala cadastrada.' }) + '</div>';
  return html;
};
PAGES.salas.after = function (el) {
  var ed = function (id) { var s = id ? App.X.salas[id] : {}; modal(id ? 'Sala ' + s.nome : 'Nova sala', '<label class="f"><span>Nome</span><input class="in" id="sa_n" value="' + esc(s.nome || '') + '"></label><div class="grid g2"><label class="f"><span>Tipo</span><input class="in" id="sa_t" value="' + esc(s.tipo || '') + '" placeholder="Laboratório, sala teórica…"></label><label class="f"><span>Capacidade</span><input type="number" class="in" id="sa_c" value="' + esc(s.cap || '') + '"></label></div><label class="f"><span>Observações</span><input class="in" id="sa_o" value="' + esc(s.obs || '') + '"></label>', [{ t: 'Cancelar' }].concat(id ? [{ t: 'Excluir', cls: 'danger', fn: function () { Store.put('salas', id, Object.assign({}, s, { deleted: true })); } }] : []).concat([{ t: 'Salvar', cls: 'pri', fn: function () { var n = $('#sa_n').value.trim(); if (!n) return false; Store.put('salas', id || uid('s'), { nome: n, tipo: $('#sa_t').value, cap: +$('#sa_c').value || null, obs: $('#sa_o').value }); audit('Sala', n); } }])); };
  var b = $('#s_new', el); if (b) b.onclick = function () { ed(); };
  $$('tr[data-row]', el).forEach(function (tr) { tr.onclick = function () { if (App.canWrite) ed(tr.dataset.row); }; });
};

/* ============ RELATÓRIOS ============ */
function relatorios() {
  var D = App.D, W = D.W, nome = function (id) { return (D.doc[id] || {}).nome || ''; };
  var cW = [{ t: 'Docente', v: function (w) { return nome(w.docenteId); } }, { t: 'Dia', v: function (w) { return DIAS[w.dia]; } }, { t: 'Turno', v: function (w) { return PERN[w.per]; } }, { t: 'Aulas', v: function (w) { return w.aIni != null ? w.aIni + 'ª–' + w.aFim + 'ª' : ''; } }, { t: 'Horário', v: function (w) { return w.ti != null ? hhmm(w.ti) + '–' + hhmm(w.tf) : 'não informado'; } }, { t: 'Ocupação', k: 'rotulo' }, { t: 'Tipo', k: 'tipo' }, { t: 'Turma', k: 'turma' }, { t: 'UC', k: 'uc' }, { t: 'Sala', k: 'sala' }, { t: 'Origem', v: function (w) { return w.origem || w.src; } }];
  var ordW = function (L) { return L.slice().sort(by(function (w) { return nome(w.docenteId) + w.dia + 'MTN'.indexOf(w.per) + (w.aIni || 0); })); };
  var vagos = function (agrup) { var rows = []; D.docentes.filter(function (d) { return !d.provisorio; }).forEach(function (d) { var occ = {}; W.forEach(function (w) { if (w.docenteId === d.id && w.aIni != null) for (var a = w.aIni; a <= w.aFim; a++) occ[w.dia + '-' + w.per + '-' + a] = 1; }); var ds = D.disp[d.id] || {}; for (var di = 0; di < 5; di++) PERS.forEach(function (p) { var l = 0, s = 0; for (var a = 1; a <= 5; a++) { var k = di + '-' + p[0] + '-' + a; if (!occ[k]) { if (ds[k] === 'L') l++; else if (ds[k] !== 'I') s++; } } rows.push({ d: d.nome, dia: di, per: p[0], l: l, s: s }); }); }); return rows; };
  var cargaRows = D.docentes.map(function (d) { var c = cargaDoc(d.id); var m = countBy(W.filter(function (w) { return w.docenteId === d.id; }), function (w) { return w.tipo; }, function (w) { return w.aulas; }); return { d: d.nome, aulas: c.aulas, h: +(c.mins / 60).toFixed(2), sem: c.semHora, ct: m.CT || 0, cai: m.CAI || 0, pos: m['PÓS'] || 0, out: c.aulas - (m.CT || 0) - (m.CAI || 0) - (m['PÓS'] || 0), liv: livresDoc(d.id).n }; });
  var media = cargaRows.reduce(function (s, r) { return s + r.aulas; }, 0) / Math.max(1, cargaRows.length);
  return [
    { id: 'geral', n: 'Ocupação geral dos docentes', cols: cW, rows: function () { return ordW(W); } },
    { id: 'ind', n: 'Ocupação individual', doc: true, cols: cW, rows: function (S) { return ordW(W.filter(function (w) { return !S.doc || w.docenteId === S.doc; })); } },
    { id: 'dispdia', n: 'Disponibilidade por dia', cols: [{ t: 'Dia', v: function (r) { return DIAS[r.dia]; } }, { t: 'Docentes com livre confirmado', k: 'l', num: 1 }, { t: 'Aulas livres confirmadas', k: 'al', num: 1 }, { t: 'Aulas sem informação', k: 's', num: 1 }], rows: function () { var v = vagos(); return [0, 1, 2, 3, 4].map(function (di) { var x = v.filter(function (r) { return r.dia === di; }); return { dia: di, l: uniq(x.filter(function (r) { return r.l; }).map(function (r) { return r.d; })).length, al: x.reduce(function (s, r) { return s + r.l; }, 0), s: x.reduce(function (s, r) { return s + r.s; }, 0) }; }); } },
    { id: 'dispturno', n: 'Disponibilidade por turno', cols: [{ t: 'Turno', v: function (r) { return PERN[r.per]; } }, { t: 'Aulas livres confirmadas', k: 'l', num: 1 }, { t: 'Aulas sem informação', k: 's', num: 1 }], rows: function () { var v = vagos(); return PERS.map(function (p) { var x = v.filter(function (r) { return r.per === p[0]; }); return { per: p[0], l: x.reduce(function (s, r) { return s + r.l; }, 0), s: x.reduce(function (s, r) { return s + r.s; }, 0) }; }); } },
    { id: 'matriz', n: 'Matriz de habilitação', cols: function () { return [{ t: 'Curso', v: function (u) { return D.curso[u.cursoId].modalidade + ' ' + D.curso[u.cursoId].base + ' ' + (D.curso[u.cursoId].grupo || ''); } }, { t: 'Termo', k: 'termo' }, { t: 'Sigla', k: 'sigla' }, { t: 'Componente', k: 'nome' }].concat(D.docentes.filter(function (d) { return !d.provisorio && D.habDoc(d.id).length; }).map(function (d) { return { t: d.nome, v: function (u) { return D.hab(u.id, d.id) ? 'x' : ''; } }; })); }, rows: function () { return D.ucs; } },
    { id: 'habdoc', n: 'Habilitações por docente', cols: [{ t: 'Docente', k: 'd' }, { t: 'Qtd.', k: 'n', num: 1 }, { t: 'Componentes', k: 'l' }], rows: function () { return D.docentes.filter(function (d) { return !d.provisorio; }).map(function (d) { var h = D.habDoc(d.id); return { d: d.nome, n: h.length, l: h.map(function (u) { return u.sigla + ' (' + (D.curso[u.cursoId].grupo || u.modalidade) + ' ' + u.termo + ')'; }).join(', ') }; }); } },
    { id: 'habuc', n: 'Habilitações por componente curricular', cols: [{ t: 'Modalidade', k: 'modalidade' }, { t: 'Curso', v: function (u) { return D.curso[u.cursoId].base + ' ' + (D.curso[u.cursoId].grupo || ''); } }, { t: 'Termo', k: 'termo' }, { t: 'Sigla', k: 'sigla' }, { t: 'Componente', k: 'nome' }, { t: 'Qtd.', v: function (u) { return D.habUc(u.id).length; }, num: 1 }, { t: 'Docentes', v: function (u) { return D.habUc(u.id).map(function (d) { return d.nome; }).join(', '); } }], rows: function () { return D.ucs; } },
    { id: 'ct', n: 'Distribuição de CT', cols: cW, rows: function () { return ordW(W.filter(function (w) { return w.tipo === 'CT'; })); } },
    { id: 'cai', n: 'Distribuição de CAI', cols: cW, rows: function () { return ordW(W.filter(function (w) { return w.tipo === 'CAI'; })); } },
    { id: 'fic', n: 'Programação FIC', cols: [{ t: 'Curso', k: 'nome' }, { t: 'Código', k: 'codigo' }, { t: 'Docente', v: function (f) { return nome(D.res(f.docenteId)); } }, { t: 'Data', k: 'data' }, { t: 'Início', k: 'hIni' }, { t: 'Término', k: 'hFim' }, { t: 'Horas', v: function (r) { return +(r.mins / 60).toFixed(2); }, num: 1 }, { t: 'Realizado', v: function (r) { return r.feito ? 'sim' : 'não'; } }], rows: function () { var r = []; D.fic.forEach(function (f) { f._s.forEach(function (s) { r.push(Object.assign({ nome: f.nome, codigo: f.codigo, docenteId: f.docenteId }, s)); }); }); return r; } },
    { id: 'cargadoc', n: 'Carga horária por docente', cols: [{ t: 'Docente', k: 'd' }, { t: 'Aulas/sem', k: 'aulas', num: 1 }, { t: 'Horas/sem (c/ horário)', k: 'h', num: 1 }, { t: 'Aulas s/ horário', k: 'sem', num: 1 }, { t: 'CT', k: 'ct', num: 1 }, { t: 'CAI', k: 'cai', num: 1 }, { t: 'PÓS', k: 'pos', num: 1 }, { t: 'Outras', k: 'out', num: 1 }, { t: 'Livres confirmadas', k: 'liv', num: 1 }], rows: function () { return cargaRows; } },
    { id: 'cargacur', n: 'Carga horária por curso', cols: [{ t: 'Modalidade', k: 'm' }, { t: 'Curso', k: 'c' }, { t: 'Termo', k: 't' }, { t: 'Componentes', k: 'n', num: 1 }, { t: 'CH total', k: 'ch', num: 1 }, { t: 'Aulas semanais', k: 'as', num: 1 }], rows: function () { var r = []; D.cursos.forEach(function (c) { uniq(D.ucs.filter(function (u) { return u.cursoId === c.id; }).map(function (u) { return u.termo; })).forEach(function (t) { var L = D.ucs.filter(function (u) { return u.cursoId === c.id && u.termo === t; }); r.push({ m: c.modalidade, c: c.nome + ' ' + (c.grupo || ''), t: t, n: L.length, ch: L.reduce(function (s, u) { return s + (u.ch || 0); }, 0), as: L.reduce(function (s, u) { return s + (u.aulasSemanais || 0); }, 0) }); }); }); return r; } },
    { id: 'vagos', n: 'Horários vagos', cols: [{ t: 'Docente', k: 'd' }, { t: 'Dia', v: function (r) { return DIAS[r.dia]; } }, { t: 'Turno', v: function (r) { return PERN[r.per]; } }, { t: 'Aulas livres confirmadas', k: 'l', num: 1 }, { t: 'Aulas sem informação', k: 's', num: 1 }], rows: function () { return vagos().filter(function (r) { return r.l || r.s; }); } },
    { id: 'conf', n: 'Conflitos', cols: [{ t: 'Tipo', k: 'tipo' }, { t: 'Docente', v: function (c) { return nome(c.a.docenteId); } }, { t: 'Item A', v: function (c) { return itemDesc(c.a) + ' — ' + itemQuando(c.a); } }, { t: 'Item B', v: function (c) { return itemDesc(c.b) + ' — ' + itemQuando(c.b); } }], rows: function () { return D.conf; } },
    { id: 'mensal', n: 'Ocupação mensal', cols: [{ t: 'Mês', k: 'm' }, { t: 'Docente', k: 'd' }, { t: 'Aulas no mês', k: 'a', num: 1 }], rows: function () { var r = []; D.docentes.forEach(function (d) { var e = evolucaoMensal(d.id).datasets[0].data; e.forEach(function (v, i) { if (v) r.push({ m: MESES[i], d: d.nome, a: v }); }); }); return r; } },
    { id: 'anual', n: 'Ocupação anual', cols: [{ t: 'Docente', k: 'd' }].concat(MESES.map(function (m, i) { return { t: m.slice(0, 3), v: function (r) { return r.e[i]; }, num: 1 }; })).concat([{ t: 'Total', k: 't', num: 1 }]), rows: function () { return D.docentes.map(function (d) { var e = evolucaoMensal(d.id).datasets[0].data; return { d: d.nome, e: e, t: e.reduce(function (a, b) { return a + b; }, 0) }; }); } },
    { id: 'turmasdoc', n: 'Turmas por docente', cols: [{ t: 'Docente', k: 'd' }, { t: 'Turmas', k: 't' }, { t: 'Qtd.', k: 'n', num: 1 }], rows: function () { return D.docentes.map(function (d) { var t = uniq(W.filter(function (w) { return w.docenteId === d.id; }).map(function (w) { return w.rotulo; })); return { d: d.nome, t: t.join(', '), n: t.length }; }); } },
    { id: 'semdoc', n: 'Componentes sem docente atribuído', cols: [{ t: 'Situação', k: 's' }, { t: 'Curso / turma', k: 'c' }, { t: 'UC', k: 'u' }, { t: 'Detalhe', k: 'x' }], rows: function () { return D.semDocente.map(function (w) { return { s: 'Aula sem docente (HORÁRIO)', c: w.curso + ' ' + w.turma + ' ' + w.div, u: w.uc, x: itemQuando(w) + ' · ' + (w.docTexto || '') }; }).concat(D.ucs.filter(function (u) { return !D.habUc(u.id).length; }).map(function (u) { return { s: 'UC sem docente habilitado', c: D.curso[u.cursoId].modalidade + ' ' + D.curso[u.cursoId].base + ' ' + (D.curso[u.cursoId].grupo || ''), u: u.sigla + ' — ' + u.nome, x: u.termo }; })); } },
    { id: 'equil', n: 'Análise de equilíbrio de ocupação', cols: [{ t: 'Docente', k: 'd' }, { t: 'Aulas/sem', k: 'aulas', num: 1 }, { t: 'Diferença da média', v: function (r) { return +(r.aulas - media).toFixed(1); }, num: 1 }, { t: 'Situação', v: function (r) { return r.aulas > media * 1.25 ? 'acima da média' : r.aulas < media * .75 ? 'abaixo da média' : 'equilibrado'; } }], rows: function () { return cargaRows.slice().sort(function (a, b) { return b.aulas - a.aulas; }); } }
  ];
}
PAGES.relatorios = function () {
  var R = relatorios(), sel = App.fs.relSel || 'geral', r = R.filter(function (x) { return x.id === sel; })[0], S = fState('rel');
  var D = App.D;
  var cols = typeof r.cols === 'function' ? r.cols() : r.cols, rows = r.rows({ doc: S.doc1 });
  var defs = [{ k: 'q', type: 'text', label: 'Buscar no relatório…' }];
  if (rows.length && rows[0].docenteId !== undefined) defs.push({ k: 'doc', label: 'Docente', opts: docOpts() }, { k: 'tipo', label: 'Modalidade', opts: cfg().tipos.map(function (t) { return [t.cod, t.cod]; }) }, { k: 'dia', label: 'Dia', opts: DIAS.map(function (d, i) { return [i, d]; }) }, { k: 'per', label: 'Turno', opts: PERS });
  rows = rows.filter(function (x) { return (!S.q || norm(cols.map(function (c) { return c.v ? c.v(x) : x[c.k]; }).join(' ')).indexOf(norm(S.q)) >= 0) && (x.docenteId === undefined || (fmatch(S, 'doc', x.docenteId) && fmatch(S, 'tipo', x.tipo) && fmatch(S, 'dia', x.dia) && fmatch(S, 'per', x.per))); });
  App._filtroTxt = Object.keys(S).filter(function (k) { return S[k] && S[k].length; }).map(function (k) { return k + '=' + [].concat(S[k]).join('/'); }).join(' ');
  var html = ph('Relatórios', 'Todos os relatórios respeitam os filtros aplicados e exportam em Excel, PDF ou CSV.');
  html += '<div class="row" style="align-items:flex-start;gap:14px"><div class="card" style="width:270px;flex:none"><div class="bd" style="display:grid;gap:2px;padding:8px">' + R.map(function (x) { return '<button class="btn ghost sm" style="justify-content:flex-start;' + (x.id === sel ? 'background:var(--brand);color:#fff' : '') + '" data-rel="' + x.id + '">' + esc(x.n) + '</button>'; }).join('') + '</div></div><div style="flex:1;min-width:0">';
  html += '<div class="row" style="margin-bottom:10px"><h2>' + esc(r.n) + '</h2><span class="sp"></span>' + expBtns('rel') + '</div>';
  if (r.doc) html += '<label class="f" style="max-width:340px;margin-bottom:10px"><span>Docente</span><select class="in" id="rel_doc"><option value="">Todos</option>' + docOpts().map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === S.doc1 ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
  html += FB('rel', defs, rows.length, function () { render(); }) + '<div class="card">' + table(cols, rows, { id: 'rel' + sel, page: 100 }) + '</div></div></div>';
  EXP.rel = function () { return { nome: r.n, titulo: r.n + (S.doc1 ? ' — ' + D.doc[S.doc1].nome : ''), cols: cols, rows: rows }; };
  return html;
};
PAGES.relatorios.after = function (el) { $$('[data-rel]', el).forEach(function (b) { b.onclick = function () { App.fs.relSel = b.dataset.rel; App.fs.rel = {}; render(); }; }); var d = $('#rel_doc', el); if (d) d.onchange = function () { fState('rel').doc1 = d.value; render(); }; };

/* ============ IMPORTAÇÃO ============ */
PAGES.importacao = function () {
  var R = App.ref, st = R.stats, meta = App.X.ref.meta;
  var issues = R.issues || [], inc = issues.filter(function (i) { return i.nivel !== 'info'; });
  var html = ph('Importação de planilhas', 'Carregue novas versões dos arquivos Excel. O sistema lê a estrutura, mostra a pré-visualização e as diferenças, e só grava após a sua aprovação. Dados existentes nunca são apagados automaticamente.');
  html += '<div class="steps">' + ['Upload', 'Abas', 'Estrutura', 'Interpretação', 'Pré-visualização', 'Alterações', 'Novos docentes', 'Novos componentes', 'Conflitos', 'Aprovação'].map(function (s, i) { return '<span class="' + (App._imp ? (i <= 8 ? 'dn' : 'on') : i === 0 ? 'on' : '') + '">' + (i + 1) + '. ' + s + '</span>'; }).join('') + '</div>';
  if (App._imp) html += previewImport();
  else html += '<label class="drop edit-only" id="drop">' + icon('upload-cloud') + '<div><b>Arraste os arquivos .xlsx aqui</b> ou clique para escolher</div><div class="small muted">Grade_Docentes (abas CAI, CT, Ocupação, Planilha1) e/ou HORÁRIO CURSOS REGULARES (aba HORÁRIO)</div><input type="file" id="fup" accept=".xlsx,.xls" multiple hidden></label>';
  html += '<div class="card" style="margin-top:14px"><div class="hd"><h2>Relatório de validação — versão de referência atual</h2><span class="sp"></span>' + expBtns('val') + '</div><div class="bd">';
  html += '<div class="small muted" style="margin-bottom:10px">' + (meta ? 'Versão importada em ' + fmtD(meta.at.slice(0, 10)) + ' ' + meta.at.slice(11, 16) + ' · modo ' + esc(meta.modo) : 'Versão inicial carregada a partir dos arquivos enviados') + ' · arquivos: ' + esc((R.arquivos || []).map(function (a) { return a.nome + ' [' + a.abas.join(', ') + ']'; }).join(' · ')) + '</div>';
  html += '<div class="kpis">' + [['Docentes identificados', st.docentes], ['Componentes identificados', st.ucs], ['Marcações x (habilitações)', st.habilitacoes], ['Ocupações (aba Ocupação)', st.ocupacoes], ['Blocos de aula (HORÁRIO)', st.aulasHorario], ['Turmas (HORÁRIO)', st.turmas], ['Dias do calendário', st.diasCalendario], ['Marcações coloridas', st.marcasCalendario], ['Inconsistências', inc.length], ['Conferência manual', inc.length + (R.estrutura || []).filter(function (e) { return /confirmar|ajust/.test(e.msg); }).length]].map(function (k) { return '<div class="kpi" style="cursor:default"><div class="v">' + esc(k[1]) + '</div><div class="l">' + k[0] + '</div></div>'; }).join('') + '</div>';
  var tots = R.totais || [];
  html += '<p class="small"><b>Fórmulas de total conferidas:</b> ' + tots.filter(function (t) { return t.ok; }).length + ' de ' + tots.length + ' iguais à soma recalculada' + (tots.some(function (t) { return !t.ok; }) ? ' — <b style="color:var(--bad)">divergências encontradas</b>' : ' ✓') + '. Células vazias da aba Ocupação (' + st.celulasVaziasOcupacao + ') foram mantidas como <b>sem informação</b>, não como disponibilidade.</p>';
  html += '<h3 style="margin:12px 0 6px">Inconsistências e pendências (' + issues.length + ')</h3>' + table([{ t: 'Nível', h: function (i) { return '<span class="tag ' + (i.nivel === 'erro' ? 'bad' : i.nivel === 'alerta' ? 'warn' : '') + '">' + esc(i.nivel) + '</span>'; }, v: function (i) { return i.nivel; } }, { t: 'Tipo', k: 'tipo' }, { t: 'Descrição', k: 'msg' }, { t: 'Origem', h: function (i) { return '<span class="orig">' + esc(i.origem) + '</span>'; }, v: function (i) { return i.origem; } }, { t: 'Situação', v: function (i) { return pendResolvida(i) ? 'resolvida' : 'pendente'; }, h: function (i) { return pendResolvida(i) ? '<span class="tag ok">resolvida</span>' : '<span class="tag">pendente</span>'; } }], issues, { id: 'iss' });
  html += '<h3 style="margin:14px 0 6px">Particularidades estruturais preservadas</h3>' + table([{ t: 'Tipo', k: 'tipo' }, { t: 'Descrição', k: 'msg' }, { t: 'Origem', h: function (i) { return '<span class="orig">' + esc(i.origem) + '</span>'; }, v: function (i) { return i.origem; } }], dedupe(R.estrutura || []), { id: 'est' });
  html += '</div></div>';
  var imps = Object.keys(App.X.imports).map(function (k) { return Object.assign({ id: k }, App.X.imports[k]); }).sort(by('at')).reverse();
  html += '<div class="card" style="margin-top:14px"><div class="hd"><h3>Histórico de importações</h3></div><div class="bd">' + (imps.length ? table([{ t: 'Data', v: function (i) { return fmtD(i.at.slice(0, 10)) + ' ' + i.at.slice(11, 16); } }, { t: 'Por', v: function (i) { return App._names[i.by] || (i.by ? 'usuário' : '—'); } }, { t: 'Modo', k: 'modo' }, { t: 'Arquivos', k: 'arquivos' }, { t: 'Novos', k: 'novos', num: 1 }, { t: 'Alterados', k: 'alterados', num: 1 }, { t: 'Ausentes na nova versão', k: 'removidos', num: 1 }], imps, { id: 'imps' }) : '<div class="muted small">Nenhuma importação além da versão inicial.</div>') + '</div></div>';
  EXP.val = function () { return { nome: 'Relatorio de validacao', cols: [{ t: 'Nível', k: 'nivel' }, { t: 'Tipo', k: 'tipo' }, { t: 'Descrição', k: 'msg' }, { t: 'Origem', k: 'origem' }], rows: issues.concat((R.estrutura || []).map(function (e) { return Object.assign({ nivel: 'estrutura' }, e); })).concat(Object.keys(st).map(function (k) { return { nivel: 'contagem', tipo: k, msg: String(st[k]), origem: '' }; })) }; };
  return html;
};
function dedupe(L) { var m = {}; L.forEach(function (e) { var k = e.tipo + e.msg; if (m[k]) m[k].n++; else m[k] = Object.assign({ n: 1 }, e); }); return Object.keys(m).map(function (k) { var e = m[k]; return e.n > 1 ? Object.assign({}, e, { msg: e.msg + ' (' + e.n + ' ocorrências)', origem: e.origem.replace(/\d+$/, '…') }) : e; }); }
function pendResolvida(i) {
  if (i.tipo === 'Docente não reconhecido') { var m = i.msg.match(/^"([^"]+)"/); return m && App.X.alias[norm(m[1])]; }
  if (i.tipo === 'Possível duplicidade') return (App.ref.sugestoes || []).some(function (s) { var x = App.X.docs[s.b] || {}, y = App.X.docs[s.a] || {}; return i.msg.indexOf(s.msg) === 0 && (x.mergedInto || y.mergedInto || x.naoMesmo); });
  return false;
}
PAGES.importacao.after = function (el) {
  var drop = $('#drop', el), inp = $('#fup', el);
  if (drop) {
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = function () { drop.classList.remove('over'); };
    drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('over'); lerArquivos(e.dataTransfer.files); };
    inp.onchange = function () { lerArquivos(inp.files); };
  }
  $$('[data-impmode]', el).forEach(function (b) { b.onclick = function () { App._imp.modo = b.dataset.impmode; render(); }; });
  var ok = $('#imp_ok', el); if (ok) ok.onclick = aprovarImport;
  var cx = $('#imp_cancel', el); if (cx) cx.onclick = function () { App._imp = null; render(); };
};
function lerArquivos(files) {
  var L = Array.prototype.slice.call(files || []); if (!L.length) return;
  if (!window.XLSX) return toast('Biblioteca de leitura do Excel ainda carregando — tente de novo', 'bad');
  toast('Lendo ' + L.length + ' arquivo(s)…');
  Promise.all(L.map(function (f) { return f.arrayBuffer().then(function (b) { return { nome: f.name, wb: XLSX.read(b, { type: 'array', cellStyles: true, cellFormula: true }) }; }); })).then(function (livros) {
    var atuais = App.ref.arquivos || [];
    // complementar com o arquivo não reenviado: reaproveita os dados atuais desse arquivo
    var novo = GOParser.importar(XLSX, livros);
    var abasNovas = []; livros.forEach(function (l) { abasNovas = abasNovas.concat(l.wb.SheetNames.map(norm)); });
    App._imp = { novo: novo, livros: livros.map(function (l) { return l.nome; }), abas: abasNovas, modo: 'Atualização' };
    App._imp.diff = diffRef(App.ref, novo, abasNovas);
    render();
  }).catch(function (e) { toast('Não foi possível ler: ' + e.message, 'bad'); });
}
var SECOES = [['docentes', 'Docentes', function (x) { return x.nome; }, null], ['ucs', 'Componentes curriculares', function (x) { return x.sigla + ' — ' + x.nome + ' (' + x.termo + ')'; }, ['cai', 'ct']], ['habil', 'Habilitações (x)', function (x) { return x.ucId.split('-').slice(-1)[0] + ' · ' + x.docenteId.slice(2); }, ['cai', 'ct']], ['ocup', 'Ocupações (aba Ocupação)', function (x) { return x.docenteId.slice(2) + ' · ' + DIAS_C[x.dia] + ' ' + x.per + ' ' + (x.aIni || '') + '–' + (x.aFim || '') + ' ' + x.rotulo; }, ['ocupacao']], ['aulas', 'Aulas (HORÁRIO)', function (x) { return x.curso + ' ' + x.turma + ' ' + x.div + ' · ' + DIAS_C[x.dia] + ' ' + x.aIni + 'ª ' + x.sigla + ' ' + x.docTexto; }, ['horario']], ['turmas', 'Turmas (HORÁRIO)', function (x) { return x.curso + ' ' + x.turma; }, ['horario']]];
function keyOf(sec, x) { return sec === 'habil' ? x.ucId + '|' + x.docenteId : x.id; }
function diffRef(A, B, abas) {
  var out = {};
  SECOES.forEach(function (s) {
    var temAba = !s[3] || s[3].some(function (a) { return abas.indexOf(a) >= 0; });
    var ma = {}, mb = {}; (A[s[0]] || []).forEach(function (x) { ma[keyOf(s[0], x)] = x; }); (B[s[0]] || []).forEach(function (x) { mb[keyOf(s[0], x)] = x; });
    var clean = function (x) { var o = Object.assign({}, x); delete o.origem; delete o.origens; delete o.grafias; delete o.origemDoc; return JSON.stringify(o); };
    out[s[0]] = { novos: Object.keys(mb).filter(function (k) { return !ma[k]; }).map(function (k) { return mb[k]; }), alterados: Object.keys(mb).filter(function (k) { return ma[k] && clean(ma[k]) !== clean(mb[k]); }).map(function (k) { return { a: ma[k], b: mb[k] }; }), removidos: temAba ? Object.keys(ma).filter(function (k) { return !mb[k]; }).map(function (k) { return ma[k]; }) : [], semAba: !temAba };
  });
  return out;
}
function previewImport() {
  var I = App._imp, N = I.novo, d = I.diff, inc = N.issues.filter(function (i) { return i.nivel !== 'info'; });
  var html = '<div class="card"><div class="hd"><h2>Pré-visualização</h2><span class="small muted">' + esc(I.livros.join(' · ')) + '</span></div><div class="bd">';
  html += '<div class="small" style="margin-bottom:10px">Abas identificadas: ' + N.arquivos.map(function (a) { return esc(a.nome) + ' → <b>' + esc(a.abas.join(', ')) + '</b>'; }).join(' · ') + '</div>';
  html += '<div class="kpis">' + [['Docentes', N.stats.docentes], ['Componentes', N.stats.ucs], ['Habilitações', N.stats.habilitacoes], ['Ocupações', N.stats.ocupacoes], ['Aulas HORÁRIO', N.stats.aulasHorario], ['Inconsistências', inc.length]].map(function (k) { return '<div class="kpi" style="cursor:default"><div class="v">' + esc(k[1] == null ? '—' : k[1]) + '</div><div class="l">' + k[0] + '</div></div>'; }).join('') + '</div>';
  html += '<table class="t"><thead><tr><th>Seção</th><th class="num">Novos</th><th class="num">Alterados</th><th class="num">Ausentes na nova versão</th><th>Exemplos</th></tr></thead><tbody>' + SECOES.map(function (s) { var x = d[s[0]]; return '<tr><td><b>' + s[1] + '</b>' + (x.semAba ? '<div class="small muted">aba não enviada — mantida como está</div>' : '') + '</td><td class="num">' + x.novos.length + '</td><td class="num">' + x.alterados.length + '</td><td class="num">' + x.removidos.length + '</td><td class="small">' + esc(x.novos.slice(0, 3).map(s[2]).concat(x.alterados.slice(0, 2).map(function (y) { return '~ ' + s[2](y.b); })).concat(x.removidos.slice(0, 2).map(function (y) { return '− ' + s[2](y); })).join(' | ')) + '</td></tr>'; }).join('') + '</tbody></table>';
  var novosDoc = d.docentes.novos, apel = (N.apelidos || []).filter(function (a) { return !(App.ref.apelidos || []).some(function (b) { return b.chave === a.chave; }); });
  html += '<div class="grid g2" style="margin-top:12px"><div><h3>Docentes novos / não reconhecidos</h3><div class="small">' + (novosDoc.map(function (x) { return esc(x.nome); }).concat(apel.map(function (a) { return esc(a.texto) + ' (HORÁRIO)'; })).join(', ') || '—') + '</div><h3 style="margin-top:10px">Siglas não reconhecidas</h3><div class="small">' + esc((N.siglasNaoReconhecidas || []).map(function (s) { return s.sigla; }).join(', ') || '—') + '</div></div><div><h3>Inconsistências / fórmulas / horários</h3><div class="small scroll" style="max-height:180px">' + (inc.map(function (i) { return '<div><span class="tag ' + (i.nivel === 'erro' ? 'bad' : 'warn') + '">' + esc(i.tipo) + '</span> ' + esc(i.msg) + ' <span class="orig">' + esc(i.origem) + '</span></div>'; }).join('') || 'Nenhuma') + '</div></div></div>';
  html += '<h3 style="margin:14px 0 8px">Como aplicar</h3><div class="seg">' + [['Atualização', 'Usa a nova versão e mantém, marcados, os registros que sumiram'], ['Complementação', 'Só acrescenta o que é novo; não altera existentes'], ['Nova versão de referência', 'Substitui a referência (a anterior fica no histórico)']].map(function (m) { return '<button data-impmode="' + m[0] + '" class="' + (I.modo === m[0] ? 'on' : '') + '" title="' + m[1] + '">' + m[0] + '</button>'; }).join('') + '</div><p class="small muted">Ajustes feitos no sistema (grade editada, habilitações, conciliações, FIC, disponibilidades) são preservados em qualquer modo.</p>';
  html += (inc.length ? '<p class="small" style="color:var(--warn)"><b>' + inc.length + ' inconsistências</b> serão listadas no relatório de validação para conferência da gestão.</p>' : '') + '<div class="row"><button class="btn" id="imp_cancel">Cancelar</button><button class="btn pri edit-only" id="imp_ok">' + icon('check') + 'Aprovar importação</button></div></div></div>';
  return html;
}
async function aprovarImport() {
  var I = App._imp, A = App.ref, B = I.novo, modo = I.modo, R = JSON.parse(JSON.stringify(B));
  // seções de abas não enviadas permanecem como estão
  SECOES.forEach(function (s) { if (I.diff[s[0]].semAba) R[s[0]] = A[s[0]]; });
  if (I.diff.aulas.semAba) { R.apelidos = A.apelidos; R.siglasNaoReconhecidas = A.siglasNaoReconhecidas; }
  if (!(I.abas.indexOf('planilha1') >= 0)) R.cal = A.cal;
  if (!(I.abas.indexOf('cai') >= 0 || I.abas.indexOf('ct') >= 0)) { R.cursos = A.cursos; R.totais = A.totais; }
  // docentes: união sempre (nunca apagar)
  var md = {}; R.docentes.forEach(function (d) { md[d.id] = 1; }); A.docentes.forEach(function (d) { if (!md[d.id]) R.docentes.push(Object.assign({}, d, { ausenteNaPlanilha: true })); });
  if (modo === 'Atualização') SECOES.forEach(function (s) { if (s[0] === 'docentes') return; I.diff[s[0]].removidos.forEach(function (x) { R[s[0]].push(Object.assign({}, x, { ausenteNaPlanilha: true })); }); });
  if (modo === 'Complementação') SECOES.forEach(function (s) { if (s[0] === 'docentes') return; var keep = A[s[0]].slice(); I.diff[s[0]].novos.forEach(function (x) { keep.push(x); }); R[s[0]] = keep; });
  R.arquivos = B.arquivos.concat((A.arquivos || []).filter(function (a) { return !B.arquivos.some(function (b) { return norm(b.nome).slice(0, 10) === norm(a.nome).slice(0, 10); }); }));
  R.stats = Object.assign({}, A.stats, B.stats, { docentes: R.docentes.length, ucs: R.ucs.length, habilitacoes: R.habil.length, ocupacoes: R.ocup.length, aulasHorario: R.aulas.length, turmas: R.turmas.length });
  var s = JSON.stringify(R), n = Math.ceil(s.length / 90000), ver = uid('v');
  toast('Gravando nova referência…');
  try {
    for (var i = 0; i < n; i++) await Store.put('ref', 'c' + i, { s: s.slice(i * 90000, (i + 1) * 90000) });
    Object.keys(App.X.ref).forEach(function (k) { if (k[0] === 'c' && +k.slice(1) >= n) Store.del('ref', k); });
    await Store.put('ref', 'meta', { n: n, versao: ver, at: new Date().toISOString(), by: App.me || '', modo: modo });
    var c = function (k) { return I.diff[k]; };
    Store.put('imports', ver, { at: new Date().toISOString(), by: App.me || '', modo: modo, arquivos: I.livros.join(', '), novos: SECOES.reduce(function (t, x) { return t + c(x[0]).novos.length; }, 0), alterados: SECOES.reduce(function (t, x) { return t + c(x[0]).alterados.length; }, 0), removidos: SECOES.reduce(function (t, x) { return t + c(x[0]).removidos.length; }, 0) });
    audit('Importou planilhas (' + modo + ')', I.livros.join(', '));
    App._imp = null; toast('Importação aprovada e registrada'); render();
  } catch (e) { toast('Falha ao gravar: ' + (e.message || e), 'bad'); }
}

/* ============ CONFIGURAÇÕES ============ */
PAGES.config = function () {
  var C = cfg(), D = App.D;
  var grade = function (k, n) { var g = C.horarios[k] || []; var rows = ''; for (var i = 0; i < Math.max(n, g.length); i++) { var s = g[i] || ['', '']; rows += '<tr><td>' + (i + 1) + 'ª</td><td><input type="time" class="in" data-h="' + k + '|' + i + '|0" value="' + esc(s[0]) + '"></td><td><input type="time" class="in" data-h="' + k + '|' + i + '|1" value="' + esc(s[1]) + '"></td></tr>'; } return rows; };
  var html = ph('Configurações', 'Horários por turno, sábado, tipos de ocupação, legenda do calendário e áreas tecnológicas. ' + esc(C.origemHorarios), '<button class="btn pri edit-only" id="cfg_save">' + icon('save') + 'Salvar configurações</button>');
  html += '<div class="grid g4">' + PERS.map(function (p) { return '<div class="card"><div class="hd"><h3>' + p[1] + '</h3></div><div class="bd"><table class="t"><thead><tr><th>Aula</th><th>Início</th><th>Término</th></tr></thead><tbody>' + grade(p[0], 5) + '</tbody></table>' + (p[0] === 'N' && !C.horarios.N.some(function (s) { return s[0]; }) ? '<p class="small" style="color:var(--warn)">Não informado nas planilhas.</p>' : '') + '</div></div>'; }).join('') +
    '<div class="card"><div class="hd"><h3>Sábado</h3></div><div class="bd"><p class="small muted" style="margin-top:0">A aba Ocupação tem o sábado no cabeçalho, sem as 5 posições. Defina as aulas de sábado aqui.</p><label class="f"><span>Número de aulas no sábado</span><input type="number" min="0" max="8" class="in" id="cfg_satn" value="' + (C.horarios.S || []).length + '"></label><table class="t"><tbody>' + grade('S', (C.horarios.S || []).length) + '</tbody></table></div></div></div>';
  html += '<div class="grid g2" style="margin-top:14px"><div class="card"><div class="hd"><h3>Vigência da grade semanal</h3></div><div class="bd grid g2"><label class="f"><span>Início</span><input type="date" class="in" id="cfg_vi" value="' + esc(C.vigencia.ini) + '"></label><label class="f"><span>Fim</span><input type="date" class="in" id="cfg_vf" value="' + esc(C.vigencia.fim) + '"></label><label class="f"><span>Ano do calendário</span><input type="number" class="in" id="cfg_ano" value="' + C.ano + '"></label><p class="small muted">Período em que a grade recorrente é projetada no calendário (ex.: 1º semestre).</p></div></div>' +
    '<div class="card"><div class="hd"><h3>Legenda de cores da Planilha1</h3></div><div class="bd">' + Object.keys(C.coresCal).map(function (cor) { var x = C.coresCal[cor]; return '<div class="row" style="margin-bottom:6px"><span style="width:22px;height:22px;border-radius:4px;background:#' + cor + '"></span><select class="in" style="width:auto" data-cc="' + cor + '|tipo">' + [['fer', 'Não letivo'], ['sab', 'Sábado letivo'], ['extra', 'Atividade extraordinária']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === x.tipo ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select><input class="in" style="flex:1" data-cc="' + cor + '|nome" value="' + esc(x.nome) + '"></div>'; }).join('') + '</div></div></div>';
  html += '<div class="card" style="margin-top:14px"><div class="hd"><h3>Tipos de ocupação</h3><span class="sp"></span><button class="btn sm edit-only" id="cfg_addt">' + icon('plus') + 'Tipo</button></div><div class="bd"><table class="t"><thead><tr><th>Código</th><th>Nome</th><th>Cor</th><th>Administrativa</th></tr></thead><tbody id="cfg_tipos">' + C.tipos.map(function (t, i) { return '<tr data-ti="' + i + '"><td><input class="in" value="' + esc(t.cod) + '" data-tk="cod"></td><td><input class="in" value="' + esc(t.nome) + '" data-tk="nome"></td><td><input type="color" value="' + esc(t.cor) + '" data-tk="cor"></td><td><input type="checkbox" data-tk="adm"' + (t.adm ? ' checked' : '') + '></td></tr>'; }).join('') + '</tbody></table>' +
    '<h3 style="margin:14px 0 6px">Identificações originais da aba Ocupação</h3><p class="small muted" style="margin-top:0">O texto original é sempre preservado; aqui você só define como cada identificação é classificada.</p><table class="t"><thead><tr><th>Identificação</th><th>Ocorrências</th><th>Classificar como</th></tr></thead><tbody>' + uniq(App.ref.ocup.map(function (o) { return o.rotulo; })).sort().map(function (r) { var tp = rotTipo(r, App.ref.ocup.filter(function (o) { return o.rotulo === r; })[0].tipo); return '<tr><td><b>' + esc(r) + '</b></td><td>' + App.ref.ocup.filter(function (o) { return o.rotulo === r; }).length + '</td><td><select class="in" style="width:auto" data-rot="' + esc(r) + '">' + C.tipos.map(function (t) { return '<option' + (t.cod === tp ? ' selected' : '') + '>' + esc(t.cod) + '</option>'; }).join('') + '</select></td></tr>'; }).join('') + '</tbody></table></div></div>';
  html += '<div class="grid g2" style="margin-top:14px"><div class="card"><div class="hd"><h3>Áreas tecnológicas</h3></div><div class="bd"><textarea class="in" id="cfg_areas" rows="5">' + esc(C.areas.join('\n')) + '</textarea><p class="small muted">Uma por linha.</p></div></div><div class="card"><div class="hd"><h3>Área de cada docente</h3></div><div class="bd scroll" style="max-height:280px">' + D.docentes.filter(function (d) { return !d.provisorio; }).map(function (d) { return '<div class="row" style="margin-bottom:6px"><span style="flex:1">' + esc(d.nome) + '</span><select class="in" style="width:auto" data-area="' + esc(d.id) + '"><option value="">—</option>' + C.areas.map(function (a) { return '<option' + (a === d.area ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div></div></div>';
  html += '<div class="card" style="margin-top:14px"><div class="hd"><h3>Acesso e auditoria</h3></div><div class="bd small">' + (App.mode === 'db' ? 'Dados gravados no banco compartilhado do artefato. Quem tem acesso de edição altera; leitores só consultam. ' + (App.canWrite ? 'Você pode editar.' : 'Você está em modo somente leitura.') : 'Sem banco compartilhado neste visualizador — alterações ficam apenas neste navegador.') + ' Todas as alterações são registradas no histórico (' + Object.keys(App.X.log).length + ' registros).</div></div>';
  return html;
};
PAGES.config.after = function (el) {
  var add = $('#cfg_addt', el); if (add) add.onclick = function () { $('#cfg_tipos').insertAdjacentHTML('beforeend', '<tr data-ti="n"><td><input class="in" data-tk="cod"></td><td><input class="in" data-tk="nome"></td><td><input type="color" value="#5b6b85" data-tk="cor"></td><td><input type="checkbox" data-tk="adm"></td></tr>'); };
  $('#cfg_satn', el).onchange = function () { var C = cfg(), n = +this.value; var S = (C.horarios.S || []).slice(0, n); while (S.length < n) S.push(['', '']); C.horarios.S = S; Store.put('cfg', 'main', C); };
  $$('[data-area]', el).forEach(function (s) { s.onchange = function () { Store.put('docs', s.dataset.area, Object.assign({}, App.X.docs[s.dataset.area] || {}, { area: s.value })); }; });
  var sv = $('#cfg_save', el); if (sv) sv.onclick = function () {
    var C = cfg();
    $$('[data-h]', el).forEach(function (i) { var p = i.dataset.h.split('|'); C.horarios[p[0]] = C.horarios[p[0]] || []; C.horarios[p[0]][+p[1]] = C.horarios[p[0]][+p[1]] || ['', '']; C.horarios[p[0]][+p[1]][+p[2]] = i.value; });
    C.vigencia = { ini: $('#cfg_vi').value, fim: $('#cfg_vf').value }; C.ano = +$('#cfg_ano').value || C.ano;
    $$('[data-cc]', el).forEach(function (i) { var p = i.dataset.cc.split('|'); C.coresCal[p[0]][p[1]] = i.value; C.coresCal[p[0]].letivo = C.coresCal[p[0]].tipo !== 'fer'; });
    C.tipos = $$('#cfg_tipos tr', el).map(function (tr) { return { cod: $('[data-tk=cod]', tr).value.trim(), nome: $('[data-tk=nome]', tr).value.trim(), cor: $('[data-tk=cor]', tr).value, adm: $('[data-tk=adm]', tr).checked }; }).filter(function (t) { return t.cod; });
    C.rotulos = $$('[data-rot]', el).map(function (s) { return { texto: s.dataset.rot, tipo: s.value }; });
    C.areas = $('#cfg_areas').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    Store.put('cfg', 'main', C); audit('Configurações', 'horários/tipos/calendário'); toast('Configurações salvas');
  };
};

/* ============ ASSISTENTE ============ */
var ASSIST = [];
function assistente() {
  var sugest = ['Quem está livre na terça-feira à tarde?', 'Quais docentes podem ministrar Desenho Técnico?', 'Quais componentes possuem somente um docente habilitado?', 'Qual é o dia com maior disponibilidade?', 'Quais docentes estão com maior carga horária?', 'Quais horários posso utilizar para abrir um FIC?', 'Mostre a ocupação do Gabriel nas próximas duas semanas.'];
  var ov = drawer('Assistente', '<div class="chat" id="chat">' + ASSIST.map(msgHtml).join('') + '</div>' + (App.sample ? '' : '<p class="small" style="color:var(--warn)">Consulta em linguagem livre indisponível neste visualizador — as perguntas rápidas abaixo funcionam com os dados do sistema.</p>') + '<div class="row" style="margin:12px 0">' + sugest.map(function (s) { return '<button class="btn sm" data-sug>' + esc(s) + '</button>'; }).join('') + '</div><form id="askf" class="row"><input class="in" id="ask" style="flex:1" placeholder="Pergunte sobre ocupação, habilitações, disponibilidade…"' + (App.sample ? '' : ' disabled') + '><button class="btn pri"' + (App.sample ? '' : ' disabled') + '>' + icon('send') + '</button></form>', 'Responde só com os dados deste sistema — nunca inventa disponibilidade ou competência.');
  $$('[data-sug]', ov).forEach(function (b) { b.onclick = function () { perguntar(b.textContent); }; });
  $('#askf', ov).onsubmit = function (e) { e.preventDefault(); var q = $('#ask').value.trim(); if (q) { $('#ask').value = ''; perguntar(q); } };
  bindChat(ov);
}
function msgHtml(m) { return '<div class="msg' + (m.me ? ' me' : '') + '">' + esc(m.t) + (m.tela ? '<div style="margin-top:8px"><button class="btn sm" data-tela="' + esc(m.tela) + '" data-fil="' + esc(m.fil || '') + '">' + icon('external-link') + ' Abrir tela e aplicar filtros</button></div>' : '') + '</div>'; }
function bindChat(ov) { $$('[data-tela]', ov).forEach(function (b) { b.onclick = function () { var t = b.dataset.tela; try { var f = b.dataset.fil ? JSON.parse(b.dataset.fil) : null; if (f && t === 'encontrar') App.fs.enc = Object.assign(App.fs.enc || {}, f); else if (f) App.fs[t] = f; } catch (e) { } closeOv(); go(t); }; }); }
function redrawChat() { var c = $('#chat'); if (!c) return; c.innerHTML = ASSIST.map(msgHtml).join(''); paintIcons(); bindChat($('.ov')); c.parentNode.scrollTop = c.parentNode.scrollHeight; }
function localResposta(q) {
  var D = App.D, n = norm(q), C = D.cfg;
  var dia = DIAS.findIndex(function (d) { return n.indexOf(norm(d)) >= 0; }), per = n.indexOf('tarde') >= 0 ? 'T' : n.indexOf('manha') >= 0 ? 'M' : n.indexOf('noite') >= 0 ? 'N' : null;
  if (/livre|disponiv/.test(n) && dia >= 0 && per) { var g = C.horarios[per].filter(function (s) { return s[0]; }); var Q = { modo: 'dia', dia: String(dia), hi: g.length ? g[0][0] : '18:00', hf: g.length ? g[g.length - 1][1] : '23:00', uc: '' }; var R = buscarDocentes(Q); var c1 = R.filter(function (r) { return r.cat === 'c1'; }), c2 = R.filter(function (r) { return r.cat === 'c2'; }); return { t: 'Resultado: ' + c1.length + ' docente(s) com disponibilidade confirmada e ' + c2.length + ' sem ocupação registrada (não confirmada) em ' + DIAS[dia] + ' — ' + PERN[per] + ' (' + Q.hi + '–' + Q.hf + ').\n\nConfirmados: ' + (c1.map(function (r) { return r.d.nome; }).join(', ') || 'nenhum') + '\nSem registro (confirmar): ' + (c2.map(function (r) { return r.d.nome; }).join(', ') || 'nenhum') + '\n\nOrigem: grade semanal (abas Ocupação/HORÁRIO) + marcações de disponibilidade.', tela: 'encontrar', fil: JSON.stringify(Q) }; }
  if (/somente um|so um|apenas um|unico/.test(n)) { var L = D.ucs.filter(function (u) { return D.habUc(u.id).length === 1; }); return { t: 'Resultado: ' + L.length + ' componentes dependem de um único docente.\n\n' + L.map(function (u) { return '• ' + u.sigla + ' — ' + u.nome + ' (' + D.curso[u.cursoId].modalidade + ' ' + (D.curso[u.cursoId].grupo || '') + ', ' + u.termo + '): ' + D.habUc(u.id)[0].nome; }).join('\n') + '\n\nOrigem: marcações x das abas CAI e CT.', tela: 'matriz', fil: JSON.stringify({ risco: ['1'] }) }; }
  if (/podem ministrar|habilitad/.test(n)) { var termo = n.replace(/.*(ministrar|para)\s+/, '').replace(/[?.]/g, '').trim(); var U = D.ucs.filter(function (u) { return norm(u.nome).indexOf(termo) >= 0 || norm(u.sigla) === termo; }); if (U.length) return { t: U.map(function (u) { var h = D.habUc(u.id); return u.sigla + ' — ' + u.nome + ' (' + D.curso[u.cursoId].modalidade + ' ' + (D.curso[u.cursoId].grupo || '') + ', ' + u.termo + '): ' + (h.map(function (d) { return d.nome; }).join(', ') || 'nenhum docente habilitado'); }).join('\n') + '\n\nOrigem: abas CAI/CT (' + U.map(function (u) { return u.origem; }).join(', ') + ').', tela: 'matriz', fil: JSON.stringify({ q: termo }) }; }
  if (/maior disponibilidade|dia com mais/.test(n)) { var cont = DIAS.slice(0, 5).map(function (d, di) { var l = 0, s = 0; D.docentes.forEach(function (doc) { if (doc.provisorio) return; var ds = D.disp[doc.id] || {}; PERS.forEach(function (p) { for (var a = 1; a <= 5; a++) { var occ = D.W.some(function (w) { return w.docenteId === doc.id && w.dia === di && w.per === p[0] && w.aIni <= a && w.aFim >= a; }); if (!occ) { if (ds[di + '-' + p[0] + '-' + a] === 'L') l++; else s++; } } }); }); return { d: d, l: l, s: s }; }); var best = cont.slice().sort(function (a, b) { return b.l - a.l || b.s - a.s; })[0]; return { t: 'Resultado: ' + best.d + ' (' + best.l + ' aulas livres confirmadas, ' + best.s + ' sem registro).\n\n' + cont.map(function (c) { return c.d + ': ' + c.l + ' confirmadas · ' + c.s + ' sem registro'; }).join('\n') + '\n\nJustificativa: contagem de posições de aula sem ocupação na grade semanal; “sem registro” não é disponibilidade confirmada.', tela: 'mapa', fil: JSON.stringify({}) }; }
  if (/carga|mais aulas|maior carga/.test(n)) { var L2 = D.docentes.map(function (d) { return [d.nome, cargaDoc(d.id)]; }).sort(function (a, b) { return b[1].aulas - a[1].aulas; }).slice(0, 8); return { t: 'Maiores cargas (aulas/semana):\n' + L2.map(function (x) { return '• ' + x[0] + ': ' + x[1].aulas + ' aulas' + (x[1].mins ? ' (' + fmtH(x[1].mins) + ' com horário definido)' : ''); }).join('\n') + '\n\nOrigem: grade semanal recorrente.', tela: 'relatorios' }; }
  if (/fic/.test(n) && /horario|abrir/.test(n)) { var op = []; DIAS.slice(0, 5).forEach(function (d, di) { PERS.forEach(function (p) { var livres = D.docentes.filter(function (doc) { return !doc.provisorio && !D.W.some(function (w) { return w.docenteId === doc.id && w.dia === di && w.per === p[0]; }); }); op.push({ k: d + ' ' + p[1], n: livres.length, c: livres.filter(function (doc) { var ds = D.disp[doc.id] || {}; return ds[di + '-' + p[0] + '-1'] === 'L'; }).length }); }); }); op.sort(function (a, b) { return b.c - a.c || b.n - a.n; }); return { t: 'Turnos com mais docentes sem ocupação registrada (para abrir FIC):\n' + op.slice(0, 6).map(function (o) { return '• ' + o.k + ': ' + o.n + ' docentes sem ocupação (' + o.c + ' com disponibilidade confirmada)'; }).join('\n') + '\n\nConfirme a disponibilidade antes de programar.', tela: 'encontrar' }; }
  var dn = D.docentes.filter(function (d) { return n.indexOf(norm(d.nome.split(' ')[0])) >= 0; })[0];
  if (dn && /ocupac|agenda|semana/.test(n)) { var out = [], d0 = new Date(); for (var i = 0; i < 14; i++) { var ds = iso(addD(d0, i)); var its = itensDoDia(ds).filter(function (w) { return w.docenteId === dn.id; }); if (its.length) out.push(fmtD(ds) + ' (' + (DIAS[dowIdx(pd(ds))] || 'Dom') + '): ' + its.map(function (w) { return w.rotulo + ' ' + PERN[w.per]; }).join(', ')); } return { t: dn.nome + (dn.provisorio ? ' (nome do HORÁRIO ainda não conciliado)' : '') + ' — próximas duas semanas:\n' + (out.join('\n') || 'Nenhuma ocupação registrada (feriados e vigência considerados).'), tela: 'calendario', fil: JSON.stringify({ doc: [dn.id] }) }; }
  return null;
}
async function perguntar(q) {
  ASSIST.push({ me: 1, t: q }); redrawChat();
  var loc = localResposta(q);
  if (loc && !App.sample) { ASSIST.push(loc); return redrawChat(); }
  if (!App.sample) { ASSIST.push({ t: 'Não consegui interpretar essa pergunta sem o assistente de linguagem. Tente uma das perguntas rápidas.' }); return redrawChat(); }
  var m = { t: 'Consultando os dados…' }; ASSIST.push(m); redrawChat();
  var D = App.D;
  var tools = [
    { name: 'buscar_disponibilidade', description: 'Docentes por categoria de disponibilidade num dia da semana (0=segunda…5=sábado) ou data, num intervalo de horas, opcionalmente para uma UC (busca por nome ou sigla).', inputSchema: { type: 'object', properties: { dia: { type: 'integer' }, data: { type: 'string', description: 'AAAA-MM-DD' }, inicio: { type: 'string' }, fim: { type: 'string' }, uc: { type: 'string' } }, required: ['inicio', 'fim'] }, execute: function (i) { var u = i.uc ? D.ucs.filter(function (x) { return norm(x.nome).indexOf(norm(i.uc)) >= 0 || norm(x.sigla) === norm(i.uc); })[0] : null; var Q = { modo: i.data ? 'data' : 'dia', dia: String(i.dia || 0), data: i.data, hi: i.inicio, hf: i.fim, uc: u ? u.id : '' }; return { uc: u ? u.sigla + ' — ' + u.nome : null, filtroTela: Q, resultados: buscarDocentes(Q).slice(0, 20).map(function (r) { return { docente: r.d.nome, categoria: r.catNome, motivo: r.motivo }; }) }; } },
    { name: 'habilitados', description: 'Componentes curriculares que contêm o texto e seus docentes habilitados (marcações x).', inputSchema: { type: 'object', properties: { busca: { type: 'string' } }, required: ['busca'] }, execute: function (i) { return D.ucs.filter(function (u) { return norm(u.nome + ' ' + u.sigla).indexOf(norm(i.busca)) >= 0; }).slice(0, 15).map(function (u) { return { uc: u.sigla + ' — ' + u.nome, curso: D.curso[u.cursoId].nome + ' ' + (D.curso[u.cursoId].grupo || ''), termo: u.termo, origem: u.origem, docentes: D.habUc(u.id).map(function (d) { return d.nome; }) }; }); } },
    { name: 'ocupacao_docente', description: 'Ocupações de um docente entre duas datas (AAAA-MM-DD).', inputSchema: { type: 'object', properties: { nome: { type: 'string' }, inicio: { type: 'string' }, fim: { type: 'string' } }, required: ['nome'] }, execute: function (i) { var d = D.docentes.filter(function (x) { return norm(x.nome).indexOf(norm(i.nome)) >= 0; })[0]; if (!d) return { erro: 'docente não encontrado' }; var a = i.inicio ? pd(i.inicio) : new Date(), b = i.fim ? pd(i.fim) : addD(a, 13), out = []; for (var x = new Date(a); x <= b && out.length < 80; x = addD(x, 1)) itensDoDia(iso(x)).forEach(function (w) { if (w.docenteId === d.id) out.push({ data: iso(x), turno: PERN[w.per], ocupacao: w.rotulo, uc: w.uc || '', aulas: w.aIni ? w.aIni + '-' + w.aFim : '' }); }); return { docente: d.nome, docenteId: d.id, conciliado: !d.provisorio, ocupacoes: out }; } },
    { name: 'cargas', description: 'Aulas por semana e horas de cada docente.', inputSchema: { type: 'object', properties: {} }, execute: function () { return D.docentes.map(function (d) { var c = cargaDoc(d.id); return { docente: d.nome, aulas: c.aulas, horas: +(c.mins / 60).toFixed(1), aulasSemHorario: c.semHora }; }); } },
    { name: 'riscos_habilitacao', description: 'Componentes sem docente ou com apenas um habilitado.', inputSchema: { type: 'object', properties: {} }, execute: function () { return D.ucs.filter(function (u) { return D.habUc(u.id).length < 2; }).map(function (u) { return { uc: u.sigla + ' — ' + u.nome, termo: u.termo, curso: D.curso[u.cursoId].nome, habilitados: D.habUc(u.id).map(function (d) { return d.nome; }) }; }); } },
    { name: 'resumo_disponibilidade', description: 'Por dia e turno: docentes sem ocupação registrada e com disponibilidade confirmada.', inputSchema: { type: 'object', properties: {} }, execute: function () { var r = []; DIAS.slice(0, 5).forEach(function (d, di) { PERS.forEach(function (p) { var sem = D.docentes.filter(function (doc) { return !D.W.some(function (w) { return w.docenteId === doc.id && w.dia === di && w.per === p[0]; }); }); r.push({ dia: d, turno: p[1], semOcupacao: sem.length, confirmados: sem.filter(function (doc) { var ds = D.disp[doc.id] || {}; for (var a = 1; a <= 5; a++) if (ds[di + '-' + p[0] + '-' + a] === 'L') return true; return false; }).length }); }); }); return r; } }
  ];
  var sys = 'Você é o assistente da plataforma de Gestão da Ocupação Docente de uma unidade do SENAI-SP. Hoje é ' + iso(new Date()) + '. Use EXCLUSIVAMENTE os dados das ferramentas; nunca invente disponibilidades, competências ou horários. "Sem ocupação registrada" NÃO é disponibilidade confirmada — diga isso quando aparecer. Horários do período noturno podem não estar configurados. Responda em português, texto simples (sem markdown), com: Resultado, Justificativa, Horários (se houver) e Origem dos dados. Na última linha escreva TELA=<mapa|encontrar|matriz|calendario|docentes|fic|relatorios> e, se fizer sentido, FILTRO=<json>. Para encontrar use o objeto filtroTela devolvido; para calendario/mapa use {"doc":["<docenteId>"]}; para matriz use {"q":"<texto>"}.';
  try {
    var r = await App.sample([{ role: 'user', content: sys + '\n\nPergunta: ' + q }], { tools: tools, cache: false, onText: function (x) { m.t = x.text.replace(/\n?TELA=.*$/s, ''); redrawChat(); } });
    var txt = r.text || '', tm = txt.match(/TELA=(\w+)/), fm = txt.match(/FILTRO=(\{.*\})/);
    m.t = txt.replace(/\n?TELA=[\s\S]*$/, '').trim(); if (tm && PAGES[tm[1]]) { m.tela = tm[1]; m.fil = fm ? fm[1] : ''; }
  } catch (e) { m.t = loc ? loc.t : 'Não foi possível consultar agora (' + (e.code || e.message || 'erro') + ').'; if (loc) { m.tela = loc.tela; m.fil = loc.fil; } }
  redrawChat();
}

/* ============ INICIALIZAÇÃO ============ */
App._names = {};
async function boot() {
  shell();
  try { var r = await fetch('seed.json'); App.seed = await r.json(); } catch (e) { $('#content').innerHTML = '<div class="empty">Não foi possível carregar os dados importados.</div>'; return; }
  App.mode = 'carregando'; derive(); App.week = mondayOf(new Date()); setStatus(); render();
  var fallback = setTimeout(function () { if (App.mode === 'carregando') modoLocal(); }, 12000);
  if (window.claude && claude.use) {
    claude.use('downloads').then(function (d) { App.downloads = d; }).catch(function () { });
    claude.use('sample').then(function (s) { App.sample = s; }).catch(function () { });
    claude.use('user').then(async function (u) { App.user = u; if (!u) return; try { App.me = await u.id(); var w = await u.can('data.write'); if (w === false) { App.canWrite = false; setStatus(); render(); } } catch (e) { } }).catch(function () { });
    claude.use('db').then(function (db) {
      if (!db) { clearTimeout(fallback); return modoLocal(); }
      App.db = db; var pend = COLLS.length;
      COLLS.forEach(function (c) {
        db.collection(c).onSnapshot(function (snap) {
          var o = {}; snap.docs.forEach(function (d) { o[d.id] = d.data(); }); App.X[c] = o;
          if (pend > 0 && !snap.metadata?.fromCache) { pend--; }
          if (App.mode !== 'db') { App.mode = 'db'; clearTimeout(fallback); setStatus(); }
          derive(); schedule();
        }, function (err) { toast('Erro ao ler ' + c + ': ' + (err && err.message || err), 'bad'); });
      });
    }).catch(function () { clearTimeout(fallback); modoLocal(); });
  } else { clearTimeout(fallback); modoLocal(); }
}
function modoLocal() {
  App.mode = 'local';
  COLLS.forEach(function (c) { try { var v = localStorage.getItem('go:' + c); if (v) App.X[c] = JSON.parse(v); } catch (e) { } });
  derive(); setStatus(); render();
}
boot();
