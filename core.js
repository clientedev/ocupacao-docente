/* Núcleo: armazenamento, derivação dos dados, utilidades de interface. */
'use strict';
var DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
var DIAS_C = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
var PERS = [['M', 'Manhã'], ['T', 'Tarde'], ['N', 'Noite']];
var PERN = { M: 'Manhã', T: 'Tarde', N: 'Noite' };
var MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
var COLLS = ['ocup', 'datadas', 'fic', 'habil', 'docs', 'alias', 'cal', 'disp', 'cfg', 'log', 'favs', 'imports', 'salas', 'ref', 'turmasx'];

var App = { seed: null, ref: null, X: {}, D: null, db: null, mode: 'carregando', user: null, me: null, myName: '', canWrite: true, downloads: null, sample: null, week: null, page: 'dashboard', fs: {}, charts: [], dragging: false };
COLLS.forEach(function (c) { App.X[c] = {}; });

/* ---------------- utilidades ---------------- */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function tmin(t) { if (!t) return null; var p = String(t).split(':'); return +p[0] * 60 + +p[1]; }
function fmtH(m) { if (m == null) return '—'; var h = Math.floor(m / 60), r = Math.round(m % 60); return h + 'h' + (r ? String(r).padStart(2, '0') : ''); }
function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function addD(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var w = (x.getDay() + 6) % 7; return addD(x, -w); }
function dowIdx(d) { return (d.getDay() + 6) % 7; } // seg=0 … dom=6
function fmtD(s) { var d = typeof s === 'string' ? pd(s) : s; return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear(); }
function initials(n) { var p = String(n).trim().split(/\s+/); return ((p[0] || '')[0] || '') + ((p.length > 1 ? p[p.length - 1][0] : '') || ''); }
function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
function by(k) { return function (a, b) { var x = typeof k === 'function' ? k(a) : a[k], y = typeof k === 'function' ? k(b) : b[k]; return x < y ? -1 : x > y ? 1 : 0; }; }
function icon(n, cls) { return '<i data-lucide="' + n + '"' + (cls ? ' class="' + cls + '"' : '') + '></i>'; }
function paintIcons() { try { if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 2 } }); } catch (e) { } }

/* ---------------- configuração padrão ---------------- */
function defaultCfg() {
  // grades de 5 aulas lidas da planilha HORÁRIO (blocos de manhã 08:00 e tarde 13:00)
  var M = [['08:00', '08:45'], ['08:45', '09:30'], ['09:45', '10:30'], ['10:30', '11:15'], ['11:15', '12:00']];
  var T = [['13:00', '13:45'], ['13:45', '14:30'], ['14:45', '15:30'], ['15:30', '16:15'], ['16:15', '17:00']];
  var ano = (App.ref && App.ref.cal.ano) || new Date().getFullYear();
  return {
    horarios: { M: M, T: T, N: [['', ''], ['', ''], ['', ''], ['', ''], ['', '']], S: [] },
    origemHorarios: 'Manhã e tarde: blocos de 5 aulas da aba HORÁRIO (linhas 10–11 e 21–22). Noite e sábado não constam nas planilhas.',
    tipos: [
      { cod: 'CT', nome: 'Curso Técnico', cor: '#2563c9' }, { cod: 'CAI', nome: 'Aprendizagem Industrial', cor: '#0f8a7e' },
      { cod: 'FIC', nome: 'Formação Inicial e Continuada', cor: '#c2550c' }, { cod: 'PÓS', nome: 'Pós-graduação', cor: '#7048a8' },
      { cod: 'ADM', nome: 'Atividade administrativa', cor: '#5b6b85', adm: true }, { cod: 'REUNIÃO', nome: 'Reunião', cor: '#4b5a74', adm: true },
      { cod: 'CAPACITAÇÃO', nome: 'Capacitação', cor: '#3f6d8f', adm: true }, { cod: 'PLANEJAMENTO', nome: 'Planejamento', cor: '#55708a', adm: true },
      { cod: 'SUBSTITUIÇÃO', nome: 'Substituição', cor: '#9a3b6c' }, { cod: 'OUTRO', nome: 'Outra atividade', cor: '#8a6d3b' }
    ],
    rotulos: [{ texto: 'Olimpiada', tipo: 'OUTRO' }, { texto: 'CORREIO', tipo: 'OUTRO' }],
    coresCal: {
      'FF0000': { tipo: 'fer', nome: 'Feriado / recesso (vermelho na Planilha1)', letivo: false },
      'FFFF00': { tipo: 'sab', nome: 'Sábado marcado em amarelo (Planilha1)', letivo: true },
      '00B0F0': { tipo: 'extra', nome: 'Marcação azul — a classificar', letivo: true }
    },
    areas: ['Refrigeração e Climatização', 'Gestão / Administração', 'Tecnologia da Informação', 'Logística'],
    vigencia: { ini: ano + '-01-01', fim: ano + '-12-31' },
    ano: ano, satCfg: false
  };
}
function cfg() { var c = App.X.cfg.main; var d = defaultCfg(); if (!c) return d; var o = JSON.parse(JSON.stringify(d)); for (var k in c) o[k] = c[k]; return o; }
function tipoInfo(cod) { var t = cfg().tipos.filter(function (x) { return x.cod === cod; })[0]; return t || { cod: cod || 'OUTRO', nome: cod || 'Outro', cor: '#8a6d3b' }; }

/* ---------------- armazenamento ---------------- */
var Store = {
  put: function (c, id, data) {
    data = JSON.parse(JSON.stringify(data)); data._at = new Date().toISOString(); data._by = App.me || '';
    App.X[c][id] = data; derive(); schedule();
    if (App.db) return App.db.doc(c + '/' + id).set(data).catch(function (e) { toast('Não foi possível salvar: ' + (e && e.message || e), 'bad'); });
    try { localStorage.setItem('go:' + c, JSON.stringify(App.X[c])); } catch (e) { }
    return Promise.resolve();
  },
  del: function (c, id) {
    delete App.X[c][id]; derive(); schedule();
    if (App.db) return App.db.doc(c + '/' + id).delete().catch(function (e) { toast('Falha ao remover: ' + (e && e.message || e), 'bad'); });
    try { localStorage.setItem('go:' + c, JSON.stringify(App.X[c])); } catch (e) { }
    return Promise.resolve();
  }
};
function audit(acao, alvo, antes, depois) {
  Store.put('log', uid('l'), { at: new Date().toISOString(), by: App.me || '', acao: acao, alvo: alvo || '', antes: antes == null ? null : JSON.stringify(antes).slice(0, 900), depois: depois == null ? null : JSON.stringify(depois).slice(0, 900) });
}

/* ---------------- derivação ---------------- */
function refData() {
  var chunks = Object.keys(App.X.ref).filter(function (k) { return k.indexOf('c') === 0; }).sort(function (a, b) { return +a.slice(1) - +b.slice(1); });
  var meta = App.X.ref.meta;
  if (meta && chunks.length === meta.n) {
    if (App._refKey !== meta.versao) { try { App._ref = JSON.parse(chunks.map(function (k) { return App.X.ref[k].s; }).join('')); App._refKey = meta.versao; } catch (e) { App._ref = null; } }
    if (App._ref) return App._ref;
  }
  return App.seed;
}

function derive() {
  var R = App.ref = refData(); if (!R) return;
  var C = cfg(), D = { cfg: C };
  // docentes + conciliação
  var docs = {}, merged = {};
  R.docentes.forEach(function (d) { docs[d.id] = Object.assign({ area: '', status: 'ativo', obs: '', restricoes: '' }, d); });
  for (var id in App.X.docs) { var o = App.X.docs[id]; if (o.mergedInto) merged[id] = o.mergedInto; docs[id] = Object.assign({}, docs[id] || { id: id, grafias: [], origens: ['Cadastro manual'] }, o, { id: id }); }
  var aliasMap = {};
  (R.apelidos || []).forEach(function (ap) {
    var a = App.X.alias[ap.chave];
    if (a && a.docenteId) aliasMap[ap.chave] = a.docenteId;
    else { var pid = 'ap:' + ap.chave; aliasMap[ap.chave] = pid; docs[pid] = Object.assign({ id: pid, nome: ap.texto, provisorio: true, grafias: [ap.texto], origens: ['HORÁRIO'], area: '', status: 'a conciliar', obs: '', restricoes: '' }, App.X.docs[pid] || {}, { id: pid, provisorio: true }); }
  });
  function res(id) { var g = 0; while (merged[id] && g++ < 10) id = merged[id]; return id; }
  D.res = res;
  D.docentes = Object.keys(docs).filter(function (k) { return !merged[k] && !docs[k].removido; }).map(function (k) { return docs[k]; })
    .sort(function (a, b) { return (a.provisorio ? 1 : 0) - (b.provisorio ? 1 : 0) || a.nome.localeCompare(b.nome); });
  D.doc = {}; D.docentes.forEach(function (d) { D.doc[d.id] = d; });
  D.aliasMap = aliasMap;
  // cursos, UCs, habilitações
  D.cursos = R.cursos.slice(); D.curso = {}; D.cursos.forEach(function (c) { D.curso[c.id] = c; });
  D.ucs = R.ucs.slice(); D.uc = {}; D.ucs.forEach(function (u) { D.uc[u.id] = u; });
  var H = {}; R.habil.forEach(function (h) { H[h.ucId + '|' + res(h.docenteId)] = { origem: h.origem, fonte: 'planilha' }; });
  for (var hk in App.X.habil) { var ho = App.X.habil[hk]; var k2 = ho.ucId + '|' + res(ho.docenteId); if (ho.on) H[k2] = { fonte: 'manual', at: ho._at, obs: ho.obs }; else if (H[k2]) H[k2] = Object.assign({}, H[k2], { off: true, at: ho._at, obs: ho.obs }); }
  D.H = H;
  D.hab = function (ucId, docId) { var x = H[ucId + '|' + docId]; return !!(x && !x.off); };
  D.habDoc = function (docId) { return D.ucs.filter(function (u) { return D.hab(u.id, docId); }); };
  D.habUc = function (ucId) { return D.docentes.filter(function (d) { return D.hab(ucId, d.id); }); };
  // turmas
  D.turmas = R.turmas.slice();
  // ocupações semanais unificadas
  var W = [];
  R.ocup.forEach(function (o) { W.push(Object.assign({}, o, { id: 'o:' + o.id, docenteId: res(o.docenteId), src: 'Ocupação', tipo: rotTipo(o.rotulo, o.tipo) })); });
  D.semDocente = [];
  R.aulas.forEach(function (a) {
    var per = perOf(a.hIni);
    var base = { rotulo: a.curso + ' ' + a.turma + (a.div ? ' ' + a.div : ''), tipo: /^cai/i.test(a.curso) ? 'CAI' : 'CT', turma: a.turma, turmaId: a.turmaId, curso: a.curso, uc: a.sigla, div: a.div, dia: a.dia, per: per, aIni: a.aIni, aFim: a.aFim, hIni: a.hIni, hFim: a.hFim, rec: 'semanal', src: 'HORÁRIO', origem: a.origem, origemDoc: a.origemDoc };
    if (!a.docNomes.length) { D.semDocente.push(Object.assign({ id: 'h:' + a.id }, base, { docTexto: a.docTexto })); return; }
    var cand = R.ucs.filter(function (u) { return norm(u.sigla) === norm(a.sigla) && u.modalidade === base.tipo; });
    if (cand.length === 1) base.ucId = cand[0].id;
    a.docNomes.forEach(function (nm) { var k = norm(nm); W.push(Object.assign({ id: 'h:' + a.id + ':' + k, docenteId: res(aliasMap[k] || ('ap:' + k)) }, base)); });
  });
  var byId = {}; W.forEach(function (w) { byId[w.id] = w; });
  for (var oid in App.X.ocup) {
    var ov = App.X.ocup[oid];
    if (byId[oid]) { if (ov.deleted) byId[oid].deleted = true; else Object.assign(byId[oid], ov, { id: oid, editado: true }); }
    else if (!ov.deleted) { var nw = Object.assign({}, ov, { id: oid, src: ov.src || 'Manual' }); W.push(nw); byId[oid] = nw; }
  }
  W = W.filter(function (w) { return !w.deleted && D.doc[res(w.docenteId)]; });
  var seenAB = {};
  W.forEach(function (w) { w.docenteId = res(w.docenteId); calcItem(w, C);
    if (w.turmaId) { var kab = w.docenteId + '|' + w.turmaId + '|' + w.dia + '|' + w.aIni + '|' + w.aFim; if (seenAB[kab]) { w.dupAB = true; w.aulas = 0; w.mins = 0; var f0 = seenAB[kab]; f0._par = (f0._par || []).concat(w.id); if (/ A$/.test(f0.rotulo)) f0.rotulo += '/B'; } else seenAB[kab] = w; } });
  D.W = W;
  // datadas
  D.datadas = (R.datadas || []).filter(function (x) { return x.tipo !== 'MARCA'; }).map(function (x) { return Object.assign({}, x, { id: 'cd:' + x.id, docenteId: res(x.docenteId) }); });
  for (var did in App.X.datadas) { var dd = App.X.datadas[did]; if (!dd.deleted) D.datadas.push(Object.assign({}, dd, { id: did, docenteId: res(dd.docenteId) })); }
  D.datadas.forEach(function (x) { calcItem(x, C); });
  // FIC
  D.fic = Object.keys(App.X.fic).map(function (k) { return Object.assign({ id: k }, App.X.fic[k]); }).filter(function (f) { return !f.deleted; });
  // calendário
  D.marcas = {};
  (R.cal.marcas || []).forEach(function (m) {
    var info = C.coresCal[m.cor]; if (!info) return;
    if (m.dow === 0 && info.tipo === 'fer') return; // domingos (não letivos por natureza)
    if (m.dow === 6 && info.tipo === 'sab') { D.marcas[m.data] = { tipo: 'sab', nome: info.nome, letivo: true, origem: m.origem }; return; }
    D.marcas[m.data] = { tipo: info.tipo, nome: info.nome, letivo: info.letivo, origem: m.origem };
  });
  for (var cd in App.X.cal) { var cm = App.X.cal[cd]; if (cm.tipo === 'none') delete D.marcas[cd]; else D.marcas[cd] = Object.assign({}, cm, { manual: true }); }
  D.ficSess = {}; D.fic.forEach(function (f) { f._s = ficSessoes(f, D); });
  // disponibilidade
  D.disp = {}; for (var dk in App.X.disp) D.disp[res(dk)] = Object.assign({}, D.disp[res(dk)] || {}, App.X.disp[dk].cells || {});
  // conflitos semanais (recorrentes)
  D.conf = conflitos(W);
  D.salas = Object.keys(App.X.salas).map(function (k) { return Object.assign({ id: k }, App.X.salas[k]); }).filter(function (s) { return !s.deleted; });
  App.D = D;
  return D;
}
function rotTipo(rot, t) { var r = cfg().rotulos.filter(function (x) { return norm(x.texto) === norm(rot); })[0]; return r ? r.tipo : t; }
function perOf(h) { var m = tmin(h); if (m == null) return 'M'; return m < 12 * 60 ? 'M' : m < 18 * 60 ? 'T' : 'N'; }
function slotTimes(per, a, C) { var g = (C || cfg()).horarios[per] || []; var s = g[a - 1]; return s && s[0] && s[1] ? s : null; }
function calcItem(w, C) {
  if (!w.per && w.hIni) w.per = perOf(w.hIni);
  if (w.hIni && w.hFim && (w.aIni == null)) { // mapear horário em posições de aula
    var g = (C.horarios[w.per] || []), a0 = null, a1 = null;
    g.forEach(function (s, i) { if (s[0] && s[1] && tmin(s[0]) < tmin(w.hFim) && tmin(s[1]) > tmin(w.hIni)) { if (a0 == null) a0 = i + 1; a1 = i + 1; } });
    w.aIni = a0 || 1; w.aFim = a1 || 5; w.foraGrade = a0 == null;
  }
  w.aulas = (w.aIni != null && w.aFim != null) ? (w.aFim - w.aIni + 1) : 0;
  if (w.hIni && w.hFim) w.mins = tmin(w.hFim) - tmin(w.hIni) - (+w.intervalo || 0);
  else if (w.aIni != null) { var s = 0, ok = true; for (var a = w.aIni; a <= w.aFim; a++) { var t = slotTimes(w.per, a, C); if (!t) { ok = false; break; } s += tmin(t[1]) - tmin(t[0]); } w.mins = ok ? s : null; }
  else w.mins = null;
  if (w.hIni && w.hFim) { w.ti = tmin(w.hIni); w.tf = tmin(w.hFim); }
  else if (w.aIni != null) { var t1 = slotTimes(w.per, w.aIni, C), t2 = slotTimes(w.per, w.aFim, C); w.ti = t1 ? tmin(t1[0]) : null; w.tf = t2 ? tmin(t2[1]) : null; }
  w.adm = !!tipoInfo(w.tipo).adm;
  return w;
}
function overlap(a, b) {
  if (a.dia !== b.dia) return false;
  if (a.ti != null && b.ti != null && a.tf != null && b.tf != null) return a.ti < b.tf && b.ti < a.tf;
  if (a.per !== b.per) return false;
  if (a.aIni == null || b.aIni == null) return a.dia === 5; // sábado sem posições
  return a.aIni <= b.aFim && b.aIni <= a.aFim;
}
function conflitos(W) {
  var out = [], ids = {}, g = {};
  W.forEach(function (w) { (g[w.docenteId + '|' + w.dia] = g[w.docenteId + '|' + w.dia] || []).push(w); });
  for (var k in g) { var L = g[k]; for (var i = 0; i < L.length; i++) for (var j = i + 1; j < L.length; j++) {
    var a = L[i], b = L[j]; if (a.turmaId && a.turmaId === b.turmaId) continue;
    if (overlap(a, b)) { out.push({ tipo: 'docente', a: a, b: b, docenteId: a.docenteId }); ids[a.id] = 1; ids[b.id] = 1; }
  } }
  // conflito de sala
  var s = {}; W.forEach(function (w) { if (w.sala) (s[w.sala + '|' + w.dia] = s[w.sala + '|' + w.dia] || []).push(w); });
  for (var ks in s) { var M = s[ks]; for (var x = 0; x < M.length; x++) for (var y = x + 1; y < M.length; y++) if (M[x].turma !== M[y].turma && overlap(M[x], M[y])) { out.push({ tipo: 'sala', a: M[x], b: M[y] }); ids[M[x].id] = 1; ids[M[y].id] = 1; } }
  out.ids = ids; return out;
}
function checkNovo(item, ignoreId) { // conflitos de um item candidato
  var w = calcItem(Object.assign({}, item), cfg()), D = App.D, r = [];
  D.W.forEach(function (o) {
    if (o.id === ignoreId) return;
    if (o.docenteId === w.docenteId && !(w.turmaId && w.turmaId === o.turmaId) && overlap(o, w)) r.push({ tipo: 'docente', o: o });
    else if (w.sala && o.sala === w.sala && o.turma !== w.turma && overlap(o, w)) r.push({ tipo: 'sala', o: o });
    else if (w.turma && o.turma === w.turma && o.curso === w.curso && o.div === w.div && o.docenteId !== w.docenteId && overlap(o, w) && w.turma) r.push({ tipo: 'turma', o: o });
  });
  var disp = D.disp[w.docenteId] || {};
  if (w.aIni != null) for (var a = w.aIni; a <= w.aFim; a++) if (disp[w.dia + '-' + w.per + '-' + a] === 'I') { r.push({ tipo: 'indisponível', o: { rotulo: 'marcado como indisponível', dia: w.dia, per: w.per, aIni: a, aFim: a } }); break; }
  if (w.uc && w.ucId && !D.hab(w.ucId, w.docenteId)) r.push({ tipo: 'habilitação', o: { rotulo: 'docente sem habilitação para ' + w.uc } });
  return r;
}
function descConf(c) { var o = c.o; return c.tipo === 'habilitação' ? o.rotulo : (c.tipo === 'indisponível' ? 'Horário marcado como indisponível' : 'Choque de ' + c.tipo + ' com ' + (o.rotulo || '') + ' (' + DIAS_C[o.dia] + ' ' + PERN[o.per] + ' ' + o.aIni + 'ª–' + o.aFim + 'ª)'); }

/* ---------------- FIC: sessões ---------------- */
function ficSessoes(f, D) {
  var s = [], C = cfg(); if (!f.dataIni) return s;
  var ini = pd(f.dataIni), fim = f.dataFim ? pd(f.dataFim) : addD(ini, 365), ex = f.excluir || [];
  var porDia = f.dias || {};
  for (var d = new Date(ini); d <= fim && s.length < 800; d = addD(d, 1)) {
    var di = dowIdx(d), cfgd = porDia[di]; if (!cfgd || !cfgd.on) continue;
    var ds = iso(d), m = D.marcas[ds];
    if (m && m.letivo === false && !f.ignorarFeriados) continue;
    if (ex.indexOf(ds) >= 0) continue;
    s.push({ data: ds, hIni: cfgd.hi, hFim: cfgd.hf, intervalo: +cfgd.int || 0 });
  }
  (f.extras || []).forEach(function (e) { if (e.data && s.every(function (x) { return x.data !== e.data; })) s.push({ data: e.data, hIni: e.hi, hFim: e.hf, intervalo: +e.int || 0 }); });
  s.sort(by('data'));
  var acc = 0, hoje = iso(new Date()), fimPrev = null;
  s.forEach(function (x) { x.mins = Math.max(0, tmin(x.hFim) - tmin(x.hIni) - x.intervalo); acc += x.mins; x.acc = acc; x.feito = x.data < hoje; if (!fimPrev && f.chTotal && acc >= f.chTotal * 60) fimPrev = x.data; });
  s.prev = fimPrev; s.plan = acc; s.exec = s.filter(function (x) { return x.feito; }).reduce(function (a, x) { return a + x.mins; }, 0);
  return s;
}

/* ---------------- ocupação por data (expansão do calendário) ---------------- */
function itensDoDia(ds, D) {
  D = D || App.D; var d = pd(ds), di = dowIdx(d), C = D.cfg, m = D.marcas[ds], out = [];
  var vig = C.vigencia || {}; var naVig = (!vig.ini || ds >= vig.ini) && (!vig.fim || ds <= vig.fim);
  var cancel = {}; D.datadas.forEach(function (x) { if (x.data === ds && x.substitui) cancel[x.docenteId + '|' + x.per] = 1; });
  if (di < 6 && naVig && !(m && m.letivo === false)) D.W.forEach(function (w) { if (w.dia === di && !cancel[w.docenteId + '|' + w.per]) out.push(w); });
  D.datadas.forEach(function (x) { if (x.data === ds) out.push(Object.assign({}, x, { dia: di, datada: true })); });
  D.fic.forEach(function (f) { f._s.forEach(function (s) { if (s.data === ds) out.push(calcItem({ id: 'fic:' + f.id + ':' + ds, docenteId: D.res(f.docenteId), rotulo: 'FIC ' + (f.codigo || f.nome), tipo: 'FIC', turma: f.turma, curso: f.nome, dia: di, hIni: s.hIni, hFim: s.hFim, intervalo: s.intervalo, sala: f.sala, ficId: f.id, datada: true, src: 'FIC' }, C)); }); });
  return out;
}
function semanaItens(monday) { // recorrentes + eventos datados da semana
  var D = App.D, out = D.W.map(function (w) { return w; });
  for (var i = 0; i < 6; i++) {
    var ds = iso(addD(monday, i));
    itensDoDia(ds, D).forEach(function (x) { if (x.datada) out.push(Object.assign({}, x, { _ds: ds })); });
  }
  return out;
}

/* ---------------- interface: toast, modal, drawer ---------------- */
function toast(msg, cls, undo) {
  var box = $('.toasts'); var t = document.createElement('div'); t.className = 'toast ' + (cls || '');
  t.textContent = msg;
  if (undo) { var b = document.createElement('button'); b.textContent = 'Desfazer'; b.onclick = function () { undo(); t.remove(); }; t.appendChild(b); }
  box.appendChild(t); while (box.children.length > 3) box.firstChild.remove(); setTimeout(function () { t.remove(); }, undo ? 7000 : 3800);
}
function closeOv() { var o = $('.ov'); if (o) o.remove(); }
function modal(title, body, buttons, wide) {
  closeOv();
  var ov = document.createElement('div'); ov.className = 'ov c';
  ov.innerHTML = '<div class="modal" role="dialog" aria-modal="true"' + (wide ? ' style="width:min(900px,96vw)"' : '') + '><div class="hd"><h2>' + esc(title) + '</h2><span class="sp"></span><button class="btn ghost sm" data-x aria-label="Fechar">' + icon('x') + '</button></div><div class="bd">' + body + '</div><div class="ft"></div></div>';
  var ft = $('.ft', ov);
  (buttons || [{ t: 'Fechar' }]).forEach(function (b) { var e = document.createElement('button'); e.className = 'btn ' + (b.cls || ''); e.textContent = b.t; e.onclick = function () { var r = b.fn ? b.fn(ov) : null; if (r !== false) ov.remove(); }; ft.appendChild(e); });
  ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); });
  document.body.appendChild(ov); paintIcons();
  var f = $('input,select,textarea', ov); if (f) f.focus();
  return ov;
}
function drawer(title, body, sub) {
  closeOv();
  var ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = '<aside class="drawer"><div class="hd"><div><h2>' + esc(title) + '</h2>' + (sub ? '<div class="small muted">' + sub + '</div>' : '') + '</div><span class="sp"></span><button class="btn ghost sm" data-x aria-label="Fechar">' + icon('x') + '</button></div><div class="bd">' + body + '</div></aside>';
  ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); });
  document.body.appendChild(ov); paintIcons(); return ov;
}
function confirmar(msg, fn, ok) { modal('Confirmar', '<p style="margin:0">' + msg + '</p>', [{ t: 'Cancelar' }, { t: ok || 'Confirmar', cls: 'pri', fn: fn }]); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeOv(); });

/* ---------------- filtros contextuais ---------------- */
function fState(key) { return App.fs[key] = App.fs[key] || {}; }
function FB(key, defs, count, onChange) {
  var S = fState(key), html = '<div class="fbar" data-fb="' + key + '">' + icon('filter', 'muted') ;
  defs.forEach(function (d) {
    var v = S[d.k];
    if (d.type === 'text') html += '<input class="in" style="width:200px;min-height:34px;font-size:14px" placeholder="' + esc(d.label) + '" data-fk="' + d.k + '" value="' + esc(v || '') + '">';
    else if (d.type === 'date') html += '<label class="row small muted">' + esc(d.label) + ' <input type="date" class="in" style="width:auto;min-height:34px" data-fk="' + d.k + '" value="' + esc(v || '') + '"></label>';
    else {
      var sel = v || [], act = sel.length > 0;
      var lbl = act ? (d.label + ': ' + (sel.length === 1 ? ((d.opts.filter(function (o) { return String(o[0]) === String(sel[0]); })[0] || [, sel[0]])[1]) : sel.length + ' sel.')) : d.label;
      html += '<div class="fdd' + (act ? ' act' : '') + '" data-fd="' + d.k + '"><button type="button">' + esc(lbl) + ' ' + icon('chevron-down') + '</button></div>';
    }
  });
  var n = Object.keys(S).filter(function (k) { var v = S[k]; return v && (!Array.isArray(v) || v.length); }).length;
  html += (n ? '<button class="btn sm ghost" data-fclear>' + icon('x') + ' Limpar (' + n + ')</button>' : '');
  html += '<button class="btn sm ghost" data-fsave title="Salvar combinação favorita">' + icon('star') + '</button>';
  var favs = Object.keys(App.X.favs).map(function (k) { return Object.assign({ id: k }, App.X.favs[k]); }).filter(function (f) { return f.key === key; });
  if (favs.length) html += '<select class="in" style="width:auto;min-height:34px;font-size:13px" data-fav><option value="">Favoritos…</option>' + favs.map(function (f) { return '<option value="' + esc(f.id) + '">' + esc(f.nome) + '</option>'; }).join('') + '</select>';
  html += '<span class="fcount">' + (count != null ? count + ' resultado' + (count === 1 ? '' : 's') : '') + '</span></div>';
  FB._defs[key] = { defs: defs, onChange: onChange };
  return html;
}
FB._defs = {};
function fmatch(S, k, v) { var f = S[k]; if (!f || !f.length) return true; if (Array.isArray(v)) return v.some(function (x) { return f.indexOf(String(x)) >= 0; }); return f.indexOf(String(v)) >= 0; }
document.addEventListener('click', function (e) {
  var fd = e.target.closest('.fdd>button');
  $$('.fdd .pop').forEach(function (p) { if (!fd || p.parentNode !== fd.parentNode) { if (!e.target.closest('.fdd .pop')) p.remove(); } });
  if (fd && !$('.pop', fd.parentNode)) {
    var bar = fd.closest('[data-fb]'), key = bar.dataset.fb, k = fd.parentNode.dataset.fd, def = FB._defs[key].defs.filter(function (d) { return d.k === k; })[0], S = fState(key), sel = S[k] || [];
    var pop = document.createElement('div'); pop.className = 'pop';
    pop.innerHTML = (def.opts.length > 8 ? '<input type="text" class="in" placeholder="Buscar…">' : '') + def.opts.map(function (o) { return '<label data-t="' + esc(norm(o[1])) + '"><input type="checkbox" value="' + esc(o[0]) + '"' + (sel.indexOf(String(o[0])) >= 0 ? ' checked' : '') + '> ' + esc(o[1]) + '</label>'; }).join('') + (def.opts.length ? '' : '<div class="muted small">Sem opções</div>');
    fd.parentNode.appendChild(pop);
    var q = $('input[type=text]', pop); if (q) { q.focus(); q.oninput = function () { $$('label', pop).forEach(function (l) { l.style.display = l.dataset.t.indexOf(norm(q.value)) >= 0 ? '' : 'none'; }); }; }
    pop.addEventListener('change', function () { S[k] = $$('input[type=checkbox]:checked', pop).map(function (i) { return i.value; }); FB._defs[key].onChange(); });
  }
  var cl = e.target.closest('[data-fclear]'); if (cl) { var kk = cl.closest('[data-fb]').dataset.fb; App.fs[kk] = {}; FB._defs[kk].onChange(); }
  var sv = e.target.closest('[data-fsave]'); if (sv) { var k3 = sv.closest('[data-fb]').dataset.fb; modal('Salvar filtro favorito', '<label class="f"><span>Nome</span><input class="in" id="favn" placeholder="Ex.: Noite – CT"></label>', [{ t: 'Cancelar' }, { t: 'Salvar', cls: 'pri', fn: function () { var n = $('#favn').value.trim(); if (!n) return false; Store.put('favs', uid('f'), { key: k3, nome: n, s: JSON.stringify(App.fs[k3] || {}) }); toast('Filtro salvo'); } }]); }
});
document.addEventListener('input', function (e) { var i = e.target.closest('[data-fb] [data-fk]'); if (!i) return; var key = i.closest('[data-fb]').dataset.fb; fState(key)[i.dataset.fk] = i.value; clearTimeout(FB._t); FB._t = setTimeout(function () { FB._defs[key].onChange(true); }, i.type === 'date' ? 0 : 250); });
document.addEventListener('change', function (e) { var s = e.target.closest('[data-fav]'); if (!s || !s.value) return; var key = s.closest('[data-fb]').dataset.fb; App.fs[key] = JSON.parse(App.X.favs[s.value].s); FB._defs[key].onChange(); });
function chipsAtivos(key) { return ''; }

/* ---------------- tabelas ---------------- */
function table(cols, rows, opt) {
  opt = opt || {};
  var st = App.fs['_sort_' + (opt.id || '')] || {};
  if (st.k != null) { var c = cols[st.k]; rows = rows.slice().sort(function (a, b) { var x = c.v ? c.v(a) : a[c.k], y = c.v ? c.v(b) : b[c.k]; x = x == null ? '' : x; y = y == null ? '' : y; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt', { numeric: true })) * (st.d ? -1 : 1); }); }
  var lim = opt.page || 200, pg = App.fs['_pg_' + (opt.id || '')] || 0, tot = rows.length, shown = rows.slice(pg * lim, pg * lim + lim);
  var h = '<div class="scroll"' + (opt.max ? ' style="max-height:' + opt.max + 'px"' : '') + '><table class="t stack" data-tid="' + esc(opt.id || '') + '"><thead><tr>' + cols.map(function (c, i) { return '<th data-sort="' + i + '" class="' + (c.num ? 'num' : '') + '">' + esc(c.t) + (st.k === i ? (st.d ? ' ↓' : ' ↑') : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
  if (!shown.length) h += '<tr><td colspan="' + cols.length + '" class="empty">' + (opt.empty || 'Nenhum registro com os filtros atuais.') + '</td></tr>';
  shown.forEach(function (r, i) { h += '<tr' + (opt.click ? ' class="click" data-row="' + esc(opt.key ? opt.key(r) : (pg * lim + i)) + '"' : '') + '>' + cols.map(function (c) { var v = c.h ? c.h(r) : esc(c.v ? c.v(r) : r[c.k]); return '<td class="' + (c.num ? 'num' : '') + '">' + (v == null ? '' : v) + '</td>'; }).join('') + '</tr>'; });
  h += '</tbody></table></div>';
  if (tot > lim) h += '<div class="row small muted" style="padding:8px 0">Mostrando ' + (pg * lim + 1) + '–' + Math.min(tot, pg * lim + lim) + ' de ' + tot + ' <button class="btn sm" data-pg="' + esc(opt.id) + '" data-d="-1"' + (pg ? '' : ' disabled') + '>Anterior</button><button class="btn sm" data-pg="' + esc(opt.id) + '" data-d="1"' + ((pg + 1) * lim < tot ? '' : ' disabled') + '>Próxima</button></div>';
  return h;
}
document.addEventListener('click', function (e) {
  var th = e.target.closest('th[data-sort]'); if (th) { var id = th.closest('table').dataset.tid; var st = App.fs['_sort_' + id] = App.fs['_sort_' + id] || {}; var k = +th.dataset.sort; st.d = st.k === k ? !st.d : false; st.k = k; render(); }
  var pg = e.target.closest('[data-pg]'); if (pg) { var key = '_pg_' + pg.dataset.pg; App.fs[key] = Math.max(0, (App.fs[key] || 0) + +pg.dataset.d); render(); }
});

/* ---------------- exportação ---------------- */
function rowsToAoa(cols, rows) { return [cols.map(function (c) { return c.t; })].concat(rows.map(function (r) { return cols.map(function (c) { var v = c.x ? c.x(r) : c.v ? c.v(r) : r[c.k]; return v == null ? '' : v; }); })); }
async function salvarArquivo(nome, blob, csvTexto) {
  if (App.downloads) {
    try { await App.downloads.save({ filename: nome, data: blob }); toast('Arquivo gerado: ' + nome); return; }
    catch (e) { if (e && /declin|cancel/i.test(e.code || e.message || '')) return; }
  }
  modal('Exportar', '<p style="margin:0">Este visualizador não permite baixar arquivos. Copie os dados (formato CSV) e cole no Excel:</p><textarea class="in" rows="8" readonly>' + esc(csvTexto || '') + '</textarea>', [{ t: 'Fechar' }, { t: 'Copiar', cls: 'pri', fn: function () { navigator.clipboard.writeText(csvTexto || '').then(function () { toast('Copiado'); }, function () { toast('Selecione e copie manualmente', 'bad'); }); return false; } }]);
}
function exportar(nome, cols, rows, fmt, titulo) {
  var aoa = rowsToAoa(cols, rows);
  var csv = aoa.map(function (r) { return r.map(function (v) { v = String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';'); }).join('\n');
  var base = nome.replace(/[^\w\- ]+/g, '').trim() || 'relatorio';
  if (fmt === 'csv') return salvarArquivo(base + '.csv', new Blob(['﻿' + csv], { type: 'text/csv' }), csv);
  if (fmt === 'xlsx') {
    var wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = aoa[0].map(function (_, i) { return { wch: Math.min(48, Math.max.apply(null, aoa.map(function (r) { return String(r[i]).length; })) + 2) }; });
    XLSX.utils.book_append_sheet(wb, ws, 'Dados');
    var out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    return salvarArquivo(base + '.xlsx', new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), csv);
  }
  if (fmt === 'pdf') {
    var J = window.jspdf.jsPDF, doc = new J({ orientation: cols.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(titulo || nome, 36, 40);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(100); doc.text('Gestão da Ocupação Docente · gerado em ' + fmtD(new Date()) + ' · ' + rows.length + ' registros' + (App._filtroTxt ? ' · filtros: ' + App._filtroTxt : ''), 36, 56);
    doc.autoTable({ head: [aoa[0]], body: aoa.slice(1).map(function (r) { return r.map(String); }), startY: 68, styles: { fontSize: 8, cellPadding: 3 }, headStyles: { fillColor: [10, 42, 92] }, alternateRowStyles: { fillColor: [244, 246, 250] }, margin: { left: 36, right: 36 } });
    return salvarArquivo(base + '.pdf', doc.output('blob'), csv);
  }
}
function expBtns(id) { return '<div class="seg">' + ['xlsx', 'pdf', 'csv'].map(function (f) { return '<button data-exp="' + id + '" data-fmt="' + f + '">' + f.toUpperCase() + '</button>'; }).join('') + '</div>'; }
var EXP = {};
document.addEventListener('click', function (e) { var b = e.target.closest('[data-exp]'); if (!b) return; var x = EXP[b.dataset.exp]; if (x) { var r = x(); exportar(r.nome, r.cols, r.rows, b.dataset.fmt, r.titulo); } });

/* ---------------- gráficos ---------------- */
var CHARTS = {};
function chartCard(id, title, fn, opt) {
  opt = opt || {}; CHARTS[id] = { fn: fn, opt: opt, type: App.fs['_ct_' + id] || opt.type || 'bar', view: App.fs['_cv_' + id] || 'g' };
  var types = opt.types || ['bar', 'line', 'doughnut'];
  return '<div class="card" data-chart="' + id + '"><div class="hd"><h3>' + esc(title) + '</h3><span class="sp"></span>' +
    (opt.static ? '' : (types.length > 1 ? '<div class="seg">' + types.map(function (t) { return '<button data-ct="' + t + '" class="' + (CHARTS[id].type === t ? 'on' : '') + '" title="' + t + '">' + icon({ bar: 'bar-chart-3', line: 'line-chart', doughnut: 'pie-chart', area: 'area-chart' }[t]) + '</button>'; }).join('') + '</div>' : '') +
    '<div class="seg"><button data-cv="g" class="' + (CHARTS[id].view === 'g' ? 'on' : '') + '" title="Gráfico">' + icon('bar-chart') + '</button><button data-cv="t" class="' + (CHARTS[id].view === 't' ? 'on' : '') + '" title="Tabela">' + icon('table') + '</button></div>' +
    '<button class="btn sm ghost" data-cexp="' + id + '" title="Exportar dados">' + icon('download') + '</button>') + '</div><div class="bd">' + (CHARTS[id].view === 'g' ? '<div class="chartbox" style="height:' + (opt.h || 260) + 'px"><canvas></canvas></div>' : '<div class="ctab"></div>') + (opt.note ? '<div class="small muted" style="margin-top:8px">' + opt.note + '</div>' : '') + '</div></div>';
}
function mountCharts(root) {
  App.charts = App.charts.filter(function (c) { if (!document.body.contains(c.canvas) || root.contains(c.canvas)) { try { c.destroy(); } catch (e) { } return false; } return true; });
  $$('[data-chart]', root).forEach(function (el) {
    var id = el.dataset.chart, C = CHARTS[id]; if (!C) return; var d = C.fn();
    if (C.view === 't') { $('.ctab', el).innerHTML = table([{ t: 'Categoria', k: 'l' }].concat(d.datasets.map(function (s, i) { return { t: s.label || 'Valor', num: 1, v: function (r) { return r.v[i]; } }; })), d.labels.map(function (l, i) { return { l: l, v: d.datasets.map(function (s) { return s.data[i]; }), i: i }; }), { id: 'ct' + id, click: !!C.opt.onClick, key: function (r) { return r.i; } }); return; }
    if (!window.Chart) return;
    var dark = matchMedia('(prefers-color-scheme: dark)').matches && document.documentElement.dataset.theme !== 'light' || document.documentElement.dataset.theme === 'dark';
    var ink = dark ? '#c9d3e6' : '#3b4760', grid = dark ? 'rgba(255,255,255,.07)' : 'rgba(10,30,70,.07)';
    var t = C.type === 'area' ? 'line' : C.type, pal = ['#333333', '#e30613', '#1f5fbf', '#0f8a7e', '#c2550c', '#7a7a7a', '#7048a8', '#a86a00', '#640c10', '#178a4c'];
    var ds = d.datasets.map(function (s, i) { var col = s.color || (t === 'doughnut' ? d.labels.map(function (_, j) { return (d.colors && d.colors[j]) || pal[j % pal.length]; }) : pal[i % pal.length]); return Object.assign({ borderWidth: t === 'doughnut' ? 1 : 2, backgroundColor: t === 'line' ? (C.type === 'area' ? col + '33' : col) : (t === 'bar' && d.colors && d.datasets.length === 1 ? d.colors : col), borderColor: t === 'doughnut' ? (dark ? '#111a2c' : '#fff') : col, fill: C.type === 'area', tension: .3, borderRadius: t === 'bar' ? 4 : 0, maxBarThickness: 38 }, s); });
    var ch = new Chart($('canvas', el), {
      type: t, data: { labels: d.labels, datasets: ds },
      options: { responsive: true, maintainAspectRatio: false, indexAxis: C.opt.horizontal && t === 'bar' ? 'y' : 'x', animation: { duration: 250 },
        plugins: { legend: { display: t === 'doughnut' || d.datasets.length > 1, position: 'bottom', labels: { color: ink, boxWidth: 12 } }, tooltip: { callbacks: C.opt.fmt ? { label: function (c) { return (c.dataset.label ? c.dataset.label + ': ' : '') + C.opt.fmt(c.raw); } } : {} } },
        scales: t === 'doughnut' ? {} : { x: { stacked: !!C.opt.stacked, ticks: { color: ink, autoSkip: true, maxRotation: 50 }, grid: { color: grid } }, y: { stacked: !!C.opt.stacked, beginAtZero: true, ticks: { color: ink, precision: 0 }, grid: { color: grid } } },
        onClick: function (ev, els) { if (els.length && C.opt.onClick) C.opt.onClick(d.labels[els[0].index], els[0].index, els[0].datasetIndex); },
        onHover: function (ev, els) { ev.native.target.style.cursor = els.length && C.opt.onClick ? 'pointer' : 'default'; } }
    });
    App.charts.push(ch);
  });
}
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-ct]'); if (b) { var id = b.closest('[data-chart]').dataset.chart; App.fs['_ct_' + id] = b.dataset.ct; render(); return; }
  var v = e.target.closest('[data-cv]'); if (v) { var id2 = v.closest('[data-chart]').dataset.chart; App.fs['_cv_' + id2] = v.dataset.cv; render(); return; }
  var x = e.target.closest('[data-cexp]'); if (x) { var C = CHARTS[x.dataset.cexp], d = C.fn(); exportar(x.closest('[data-chart]').querySelector('h3').textContent, [{ t: 'Categoria', k: 'l' }].concat(d.datasets.map(function (s, i) { return { t: s.label || 'Valor', v: function (r) { return r.v[i]; } }; })), d.labels.map(function (l, i) { return { l: l, v: d.datasets.map(function (s) { return s.data[i]; }) }; }), 'xlsx'); return; }
  var tr = e.target.closest('table[data-tid^="ct"] tr[data-row]'); if (tr) { var cid = tr.closest('table').dataset.tid.slice(2), CC = CHARTS[cid], dd = CC.fn(); CC.opt.onClick(dd.labels[+tr.dataset.row], +tr.dataset.row, 0); }
});
function countBy(arr, f, w) { var m = {}; arr.forEach(function (x) { var k = f(x); [].concat(k).forEach(function (kk) { if (kk == null) return; m[kk] = (m[kk] || 0) + (w ? w(x) : 1); }); }); return m; }

/* ---------------- registro listagem ---------------- */
function itemDesc(w) { return (w.rotulo || '') + (w.uc ? ' · ' + w.uc : ''); }
function itemQuando(w) { return (w._ds ? fmtD(w._ds) + ' ' : '') + DIAS_C[w.dia] + ' · ' + PERN[w.per] + (w.aIni != null ? ' · ' + w.aIni + 'ª' + (w.aFim !== w.aIni ? '–' + w.aFim + 'ª' : '') : '') + (w.hIni ? ' (' + w.hIni + '–' + w.hFim + ')' : (w.ti != null ? ' (' + hhmm(w.ti) + '–' + hhmm(w.tf) + ')' : '')); }
function hhmm(m) { return m == null ? '' : String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
function listaItens(title, itens) {
  var cols = [{ t: 'Docente', v: function (w) { return (App.D.doc[w.docenteId] || {}).nome; } }, { t: 'Ocupação', v: itemDesc }, { t: 'Quando', v: itemQuando }, { t: 'Tipo', h: function (w) { return tag(w.tipo); } }, { t: 'Origem', h: function (w) { return '<span class="orig">' + esc(w.origem || w.src || '') + '</span>'; } }];
  EXP.lista = function () { return { nome: title, cols: cols, rows: itens }; };
  drawer(title, '<div class="row" style="margin-bottom:10px"><span class="muted">' + itens.length + ' registros</span><span class="sp"></span>' + expBtns('lista') + '</div>' + table(cols, itens, { id: 'lista', click: true, key: function (w) { return w.id; } }));
  $$('.drawer tr[data-row]').forEach(function (tr) { tr.onclick = function () { var w = itens.filter(function (x) { return x.id === tr.dataset.row; })[0]; if (w) editarItem(w); }; });
}
function tag(t) { var i = tipoInfo(t); return '<span class="tag m" style="background:' + esc(i.cor) + '">' + esc(i.cod) + '</span>'; }
