/* Importador fiel das planilhas de Gestão da Ocupação Docente.
   Lê a estrutura por cabeçalhos, células mescladas e cores — sem linhas fixas.
   Funciona no navegador (window.GOParser) e no Node (module.exports). */
(function (root) {
  'use strict';
  var DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var PER = { 'manhã': 'M', 'manha': 'M', 'tarde': 'T', 'noite': 'N' };

  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function colName(c) { var s = ''; c++; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = (c - m - 1) / 26; } return s; }
  function A(r, c) { return colName(c) + (r + 1); }
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) d[i] = [i];
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function uniqId(set, id) { var k = id, i = 2; while (set[k]) k = id + '~' + (i++); set[k] = 1; return k; }
  var IDS = {};
  function dayIndex(t) {
    var n = norm(t);
    for (var i = 0; i < DIAS.length; i++) if (n.indexOf(norm(DIAS[i])) === 0) return i;
    return -1;
  }
  function fmtTime(cell) {
    if (!cell) return null;
    if (cell.t === 'n') { var mins = Math.round(cell.v * 1440); return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'); }
    var m = String(cell.v).trim().match(/^(\d{1,2}):(\d{2})/);
    return m ? m[1].padStart(2, '0') + ':' + m[2] : null;
  }

  /* Planilha com acesso a mesclagens */
  function Sheet(ws, name) {
    this.ws = ws; this.name = name;
    var ref = ws['!ref'] ? root_XLSX().utils.decode_range(ws['!ref']) : { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } };
    this.maxR = ref.e.r; this.maxC = ref.e.c;
    this.mtl = {}; this.merges = ws['!merges'] || [];
    var self = this;
    this.merges.forEach(function (m) {
      for (var r = m.s.r; r <= m.e.r; r++) for (var c = m.s.c; c <= m.e.c; c++) self.mtl[r + ',' + c] = m;
    });
  }
  Sheet.prototype.cell = function (r, c) { return this.ws[A(r, c)]; };
  Sheet.prototype.raw = function (r, c) { var x = this.cell(r, c); return x ? x.v : null; };
  Sheet.prototype.val = function (r, c) { // valor considerando mesclagem
    var m = this.mtl[r + ',' + c]; if (m) return this.raw(m.s.r, m.s.c); return this.raw(r, c);
  };
  Sheet.prototype.text = function (r, c) { var v = this.val(r, c); return v == null ? '' : String(v); };
  Sheet.prototype.merge = function (r, c) { return this.mtl[r + ',' + c] || null; };
  Sheet.prototype.fill = function (r, c) {
    var x = this.cell(r, c); if (!x || !x.s || x.s.patternType !== 'solid' || !x.s.fgColor) return null;
    return x.s.fgColor.rgb ? String(x.s.fgColor.rgb).slice(-6).toUpperCase() : ('theme' + x.s.fgColor.theme + ':' + (x.s.fgColor.tint || 0).toFixed(2));
  };
  Sheet.prototype.ref = function (r1, c1, r2, c2) {
    return this.name + '!' + A(r1, c1) + (r2 != null && (r2 !== r1 || c2 !== c1) ? ':' + A(r2, c2) : '');
  };
  var _X = null; function root_XLSX() { return _X; }

  /* ---------- Registro de docentes com conciliação ---------- */
  function Registry() { this.list = []; this.byNorm = {}; }
  Registry.prototype.get = function (nome, origem) {
    var raw = String(nome); var n = norm(raw); if (!n) return null;
    var d = this.byNorm[n];
    if (!d) {
      d = { id: 'd_' + slug(raw), nome: raw.trim(), grafias: [], origens: [], status: 'ativo', area: '', fonte: '' };
      this.list.push(d); this.byNorm[n] = d;
    }
    if (d.grafias.indexOf(raw) < 0) d.grafias.push(raw);
    if (origem && d.origens.indexOf(origem.split('!')[0]) < 0) d.origens.push(origem.split('!')[0]);
    return d;
  };

  /* ---------- Abas CAI / CT ---------- */
  function parseHabil(sh, modalidade, reg, out) {
    var blocos = [], cur = null;
    for (var r = 0; r <= sh.maxR; r++) {
      var c3 = norm(sh.raw(r, 2));
      if (c3 === 'componente curricular') {
        // localizar colunas pelo cabeçalho
        var cols = { comp: 2 };
        for (var c = 0; c <= sh.maxC; c++) {
          var h = norm(sh.raw(r, c));
          if (h === 'ch') cols.ch = c; else if (h === 'aulas semestre') cols.sem = c;
          else if (h === 'aulas semanais') cols.semana = c; else if (h === 'siglas' || h === 'sigla') cols.sigla = c;
        }
        var tr = r - 1, titulo = sh.text(tr, 1), grupo = '';
        for (c = 2; c <= (cols.sigla || 6); c++) { var g = sh.raw(tr, c); if (g != null && c > 4) grupo = String(g); }
        // docentes: colunas após SIGLAS, nas 3 linhas acima do cabeçalho
        var docCols = {};
        for (c = (cols.sigla || 6) + 1; c <= sh.maxC; c++) {
          for (var rr = r - 3; rr <= r; rr++) {
            if (rr < 0) continue;
            var m = sh.merge(rr, c), v = m ? (m.s.r === rr && m.s.c === c ? sh.raw(rr, c) : null) : sh.raw(rr, c);
            if (v != null && String(v).trim() && norm(v) !== 'x') {
              var origem = sh.ref(rr, c);
              var d = reg.get(v, origem);
              docCols[c] = { id: d.id, texto: String(v), origem: origem };
            }
          }
        }
        var tParts = titulo.split(' - ');
        function tParts0(t) { return t.split(' - ')[0]; }
        cur = {
          id: uniqId(IDS, modalidade + '-' + slug(tParts0(titulo) + ' ' + grupo)), modalidade: modalidade, nome: titulo.trim(), nomeOriginal: titulo,
          base: tParts[0].trim(), turnoTexto: tParts.slice(1).join(' - ').trim(), grupo: grupo.trim(),
          origem: sh.ref(tr, 1), cols: cols, docCols: docCols, linhaCab: r + 1
        };
        blocos.push(cur);
        out.cursos.push({ id: cur.id, modalidade: modalidade, nome: cur.nome, nomeOriginal: cur.nomeOriginal, base: cur.base, turnoTexto: cur.turnoTexto, grupo: cur.grupo, origem: cur.origem, docentes: Object.keys(docCols).map(function (k) { return docCols[k].id; }) });
        continue;
      }
      if (!cur) continue;
      var comp = sh.raw(r, 2);
      if (comp == null || !String(comp).trim()) {
        // linha vazia: mas verificar marcações órfãs
        for (var k in cur.docCols) if (sh.raw(r, +k) != null && norm(sh.raw(r, +k)) === 'x')
          out.issues.push({ nivel: 'alerta', tipo: 'Marcação sem componente', msg: 'Marcação x em linha sem componente curricular', origem: sh.ref(r, +k) });
        continue;
      }
      if (norm(comp) === 'total') {
        ['ch', 'semana', 'sem'].forEach(function (f) {
          var c = cur.cols[f]; if (c == null) return;
          var cell = sh.cell(r, c); if (!cell) return;
          var termoAtual = out._lastTermo;
          var calc = out.ucs.filter(function (u) { return u.cursoId === cur.id && u.termo === termoAtual && u._row <= r; })
            .reduce(function (s, u) { var v = f === 'ch' ? u.ch : f === 'semana' ? u.aulasSemanais : u.aulasSemestre; return s + (v || 0); }, 0);
          var t = { cursoId: cur.id, termo: termoAtual, campo: f, celula: sh.ref(r, c), formula: cell.f ? '=' + cell.f : null, valorPlanilha: cell.v, valorCalculado: calc, ok: cell.v == null || Number(cell.v) === calc };
          out.totais.push(t);
          if (!t.ok) out.issues.push({ nivel: 'erro', tipo: 'Total divergente', msg: 'Total ' + f + ' da planilha (' + cell.v + ') difere da soma dos componentes (' + calc + ')', origem: t.celula });
          if (cell.f && cell.v == null) out.issues.push({ nivel: 'alerta', tipo: 'Fórmula não interpretada', msg: 'Fórmula sem valor calculado: ' + cell.f, origem: t.celula });
        });
        continue;
      }
      var termo = sh.text(r, 1).trim() || out._lastTermo || '';
      out._lastTermo = termo;
      var num = function (c) { if (c == null) return null; var v = sh.raw(r, c); return v == null || v === '' ? null : Number(v); };
      var sigla = cur.cols.sigla != null ? sh.text(r, cur.cols.sigla).trim() : '';
      var uc = {
        id: uniqId(IDS, cur.id + '-' + slug(termo) + '-' + slug(sigla || comp)), cursoId: cur.id, modalidade: modalidade, termo: termo, nome: String(comp).trim(), nomeOriginal: String(comp),
        ch: num(cur.cols.ch), aulasSemestre: num(cur.cols.sem), aulasSemanais: num(cur.cols.semana), sigla: sigla, origem: sh.ref(r, 2), _row: r
      };
      if (!sigla) out.issues.push({ nivel: 'alerta', tipo: 'Componente sem sigla', msg: uc.nome, origem: uc.origem });
      out.ucs.push(uc);
      var marc = 0;
      for (var dc in cur.docCols) {
        var v = sh.raw(r, +dc); if (v == null || String(v).trim() === '') continue;
        if (norm(v) === 'x') { out.habil.push({ ucId: uc.id, docenteId: cur.docCols[dc].id, origem: sh.ref(r, +dc) }); marc++; }
        else out.issues.push({ nivel: 'alerta', tipo: 'Marcação não reconhecida', msg: 'Valor "' + v + '" na coluna do docente ' + cur.docCols[dc].texto, origem: sh.ref(r, +dc) });
      }
      // valores em colunas sem docente identificado
      for (var cc = (cur.cols.sigla || 6) + 1; cc <= sh.maxC; cc++) {
        if (cur.docCols[cc]) continue; var vv = sh.raw(r, cc);
        if (vv != null && String(vv).trim()) out.issues.push({ nivel: 'alerta', tipo: 'Marcação sem docente', msg: 'Valor "' + vv + '" em coluna sem nome de docente', origem: sh.ref(r, cc) });
      }
    }
    out.ucs.forEach(function (u) { delete u._row; });
    return blocos;
  }

  /* ---------- Aba Ocupação ---------- */
  function tipoDoRotulo(rot) {
    var n = norm(rot), p = n.split(' ')[0];
    if (p === 'ct') return 'CT'; if (p === 'cai') return 'CAI'; if (p === 'fic') return 'FIC';
    if (p === 'pos') return 'PÓS';
    return 'OUTRO';
  }
  function turmaDoRotulo(rot) { var s = String(rot).trim(), i = s.indexOf(' '); var t = tipoDoRotulo(s); return (t === 'OUTRO' || t === 'PÓS' || i < 0) ? '' : s.slice(i + 1).trim(); }

  function parseOcupacao(sh, reg, out) {
    var n = 0, vazios = 0;
    for (var r = 0; r <= sh.maxR; r++) {
      var nome = sh.raw(r, 1); if (nome == null || !String(nome).trim()) continue;
      // cabeçalho de dias na linha seguinte?
      var dias = {}, temDia = false, rowD = r + 1;
      for (var c = 2; c <= sh.maxC; c++) { var t = sh.raw(rowD, c); if (t != null) { var di = dayIndex(t); if (di >= 0) { dias[c] = di; temDia = true; } } }
      if (!temDia) continue;
      var origemNome = sh.ref(r, 1);
      var d = reg.get(nome, origemNome);
      // mapa coluna -> (dia, aula) pela linha "Aulas"
      var rowA = r + 2, colMap = {}, diaAtual = -1, satCol = null;
      for (c = 2; c <= sh.maxC; c++) {
        var m = sh.merge(rowD, c); var dv = m ? sh.raw(m.s.r, m.s.c) : sh.raw(rowD, c);
        if (dv != null) diaAtual = dayIndex(dv);
        var au = sh.raw(rowA, c);
        if (diaAtual >= 0 && au != null && !isNaN(Number(au))) colMap[c] = { dia: diaAtual, aula: Number(au) };
        if (diaAtual === 5 && satCol == null) satCol = c;
      }
      if (satCol != null && !Object.keys(colMap).some(function (k) { return colMap[k].dia === 5; }))
        out.estrutura.push({ tipo: 'Sábado sem posições de aula', msg: 'Sábado aparece no cabeçalho sem as 5 posições de aula (preservado; configurar horários de sábado separadamente)', origem: sh.ref(rowD, satCol) });
      for (var rr = r + 3; rr <= r + 5 && rr <= sh.maxR; rr++) {
        var per = PER[norm(sh.raw(rr, 1))]; if (!per) continue;
        var cols = Object.keys(colMap).map(Number).sort(function (a, b) { return a - b; });
        var i = 0;
        while (i < cols.length) {
          var cc = cols[i], v = sh.raw(rr, cc);
          if (v == null || !String(v).trim()) { vazios++; i++; continue; }
          var j = i;
          while (j + 1 < cols.length && colMap[cols[j + 1]].dia === colMap[cc].dia && String(sh.raw(rr, cols[j + 1]) || '').trim() === String(v).trim() && colMap[cols[j + 1]].aula === colMap[cols[j]].aula + 1) j++;
          var rot = String(v).trim();
          out.ocup.push({
            id: uniqId(IDS, 'o-' + d.id.slice(2) + '-' + colMap[cc].dia + per + colMap[cc].aula), docenteId: d.id, rotulo: rot, tipo: tipoDoRotulo(rot), turma: turmaDoRotulo(rot),
            dia: colMap[cc].dia, per: per, aIni: colMap[cc].aula, aFim: colMap[cols[j]].aula, rec: 'semanal',
            fonte: 'Ocupação', origem: sh.ref(rr, cc, rr, cols[j])
          });
          i = j + 1;
        }
        // sábado: qualquer conteúdo vira registro sem posição
        if (satCol != null) { var sv = sh.raw(rr, satCol); if (sv != null && String(sv).trim()) out.ocup.push({ id: uniqId(IDS, 'o-' + d.id.slice(2) + '-5' + per), docenteId: d.id, rotulo: String(sv).trim(), tipo: tipoDoRotulo(sv), turma: turmaDoRotulo(sv), dia: 5, per: per, aIni: null, aFim: null, rec: 'semanal', fonte: 'Ocupação', origem: sh.ref(rr, satCol) }); }
      }
      d.temGrade = true;
    }
    out.stats.celulasVaziasOcupacao = vazios;
  }

  /* ---------- Aba Planilha1 (calendário anual) ---------- */
  var LET = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  function parseCalendario(sh, reg, out) {
    var rowL = -1, rowN = -1;
    for (var r = 0; r < 8; r++) {
      var cnt = 0, nums = 0;
      for (var c = 0; c <= sh.maxC; c++) { var v = sh.raw(r, c); if (v != null && /^[DSTQ]$/.test(String(v).trim())) cnt++; if (typeof v === 'number' && v >= 1 && v <= 31) nums++; }
      if (cnt > 300) rowL = r; if (nums > 300) rowN = r;
    }
    if (rowL < 0 || rowN < 0) { out.issues.push({ nivel: 'erro', tipo: 'Calendário não reconhecido', msg: 'Linhas de dias da semana/numeração não encontradas', origem: sh.name }); return; }
    var cols = []; for (var c2 = 0; c2 <= sh.maxC; c2++) if (typeof sh.raw(rowN, c2) === 'number') cols.push(c2);
    // descobrir o ano pela sequência de letras
    var anos = [];
    for (var y = 2015; y <= 2045; y++) {
      var len = ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 366 : 365; if (len !== cols.length) continue;
      var ok = true;
      for (var i = 0; i < cols.length && ok; i++) { var dt = new Date(Date.UTC(y, 0, 1 + i)); if (String(sh.raw(rowL, cols[i])).trim() !== LET[dt.getUTCDay()] || sh.raw(rowN, cols[i]) !== dt.getUTCDate()) ok = false; }
      if (ok) anos.push(y);
    }
    var dica = (out._dicaAno || []).filter(function (y) { return anos.indexOf(y) >= 0; });
    var agora = new Date().getFullYear();
    var ano = dica.length ? dica[0] : anos.sort(function (a, b) { return Math.abs(a - agora) - Math.abs(b - agora); })[0];
    if (anos.length > 1) out.estrutura.push({ tipo: 'Ano do calendário', msg: 'Sequência de dias compatível com ' + anos.join(', ') + '. Adotado ' + ano + (dica.length ? ' (ano citado nos arquivos importados)' : ' (mais próximo do ano atual)') + ' — ajustável em Configurações', origem: sh.name });
    if (!ano) { out.issues.push({ nivel: 'erro', tipo: 'Ano do calendário', msg: 'Não foi possível deduzir o ano pela sequência de dias', origem: sh.name }); return; }
    out.cal.ano = ano;
    // linhas de docentes
    var linhas = [], docAtual = null, vaziosSemNome = 0;
    for (r = rowN + 1; r <= sh.maxR; r++) {
      var nome = sh.val(r, 1), per = PER[norm(sh.raw(r, 2))];
      if (!per) continue;
      if (nome != null && String(nome).trim()) { docAtual = reg.get(nome, sh.ref(r, 1)); } else { docAtual = null; }
      if (!docAtual) { vaziosSemNome++; }
      linhas.push({ r: r, per: per, doc: docAtual });
    }
    if (vaziosSemNome) out.estrutura.push({ tipo: 'Linhas sem docente', msg: Math.round(vaziosSemNome / 3) + ' blocos Manhã/Tarde/Noite sem nome de docente (reservados)', origem: sh.name });
    var nd = 0;
    cols.forEach(function (c, i) {
      var dt = new Date(Date.UTC(ano, 0, 1 + i)), iso = dt.toISOString().slice(0, 10);
      var cores = {};
      linhas.forEach(function (L) { var f = sh.fill(L.r, c); cores[f || '-'] = (cores[f || '-'] || 0) + 1; });
      var maj = Object.keys(cores).sort(function (a, b) { return cores[b] - cores[a]; })[0];
      if (maj && maj !== '-') out.cal.marcas.push({ data: iso, cor: maj, dow: dt.getUTCDay(), origem: sh.ref(rowN, c) });
      linhas.forEach(function (L) {
        var v = sh.raw(L.r, c);
        if (v != null && String(v).trim()) {
          if (!L.doc) { out.issues.push({ nivel: 'alerta', tipo: 'Ocupação por data sem docente', msg: String(v), origem: sh.ref(L.r, c) }); return; }
          out.datadas.push({ id: uniqId(IDS, 'cd-' + L.doc.id.slice(2) + '-' + iso + L.per), docenteId: L.doc.id, data: iso, per: L.per, rotulo: String(v).trim(), tipo: tipoDoRotulo(v), fonte: 'Planilha1', origem: sh.ref(L.r, c) });
        }
        var f = sh.fill(L.r, c);
        if (L.doc && f !== (maj === '-' ? null : maj)) out.datadas.push({ id: uniqId(IDS, 'cm-' + L.doc.id.slice(2) + '-' + iso + L.per), docenteId: L.doc.id, data: iso, per: L.per, rotulo: '', cor: f, tipo: 'MARCA', fonte: 'Planilha1', origem: sh.ref(L.r, c) });
      });
    });
    out.stats.diasCalendario = cols.length;
  }

  /* ---------- Planilha HORÁRIO ---------- */
  function splitNomes(t) {
    return String(t).split('/').map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function parseHorario(sh, out) {
    var dayCols = null, aulaMap = null, bloco = 0, blocoHeader = null, prog = {}, n = 0;
    var turmasVistas = {};
    for (var r = 0; r <= sh.maxR; r++) {
      var a = norm(sh.raw(r, 0));
      if (a === 'turno') {
        bloco++; dayCols = []; blocoHeader = { linha: r + 1, dias: {} };
        for (var c = 3; c <= sh.maxC; c++) { var t = sh.raw(r, c); if (t != null) { var di = dayIndex(t); if (di >= 0) { dayCols.push({ c: c, dia: di, texto: String(t).trim() }); blocoHeader.dias[di] = String(t).trim(); } } }
        continue;
      }
      if (!dayCols) continue;
      // linha de números de aula (1ª..5ª)
      var achou = false;
      for (c = 3; c <= sh.maxC; c++) { var vv = sh.raw(r, c); if (vv != null && /^\dª$/.test(String(vv).trim())) { achou = true; break; } }
      if (achou) {
        aulaMap = {};
        for (c = 3; c <= sh.maxC; c++) {
          var av = sh.raw(r, c); if (av == null || !/^\dª$/.test(String(av).trim())) continue;
          var dia = -1; dayCols.forEach(function (d) { if (d.c <= c) dia = d.dia; });
          var hi = fmtTime(sh.cell(r + 1, c)), hf = fmtTime(sh.cell(r + 2, c));
          if (!hi || !hf) out.issues.push({ nivel: 'alerta', tipo: 'Horário inconsistente', msg: 'Aula ' + av + ' sem horário de início/fim', origem: sh.ref(r, c) });
          aulaMap[c] = { dia: dia, aula: parseInt(av, 10), hi: hi, hf: hf };
        }
        continue;
      }
      var turno = sh.text(r, 0).trim(), curso = sh.text(r, 1).trim(), turmaTxt = sh.text(r, 2), div = sh.text(r, 3).trim();
      // rótulo de programa: célula C mesclada com D, sem divisão
      var mC = sh.merge(r, 2);
      if (mC && mC.s.r === r && mC.e.c >= 3 && !/^[AB]$/.test(div)) {
        var bA = sh.merge(r, 0); var key = bA ? bA.s.r : r;
        prog[key] = { texto: turmaTxt.trim(), origem: sh.ref(mC.s.r, mC.s.c, mC.e.r, mC.e.c) };
        out.estrutura.push({ tipo: 'Rótulo de programa', msg: '"' + turmaTxt.trim() + '" aplicado às turmas do bloco ' + bloco + ' (' + curso + ') — confirmar', origem: prog[key].origem });
        continue;
      }
      if (!/^[AB]$/.test(div) || !aulaMap) continue;
      var turma = turmaTxt.trim(); if (!turma) continue;
      var mA = sh.merge(r, 0), progKey = mA ? mA.s.r : -1;
      var rowDoc = r + 1;
      var cols = Object.keys(aulaMap).map(Number).sort(function (x, y) { return x - y; });
      var tKey = bloco + '|' + curso + '|' + turma;
      if (!turmasVistas[tKey]) turmasVistas[tKey] = { id: uniqId(IDS, 't-' + bloco + '-' + slug(curso + ' ' + turma)), bloco: bloco, turno: turno, curso: curso, turma: turma, turmaOriginal: turmaTxt, divisoes: [], cabecalhoDias: blocoHeader.dias, origem: sh.ref(r, 2), progKey: progKey };
      var T = turmasVistas[tKey]; if (T.divisoes.indexOf(div) < 0) T.divisoes.push(div);
      // por slot: sigla + docente (pela mesclagem da linha de docente)
      var slots = cols.map(function (c) {
        var sg = sh.raw(r, c); var dm = sh.merge(rowDoc, c); var dt = dm ? sh.raw(dm.s.r, dm.s.c) : sh.raw(rowDoc, c);
        return { c: c, info: aulaMap[c], sigla: sg == null ? '' : String(sg).trim(), doc: dt == null ? '' : String(dt).trim(), docRef: dm ? sh.ref(dm.s.r, dm.s.c, dm.e.r, dm.e.c) : sh.ref(rowDoc, c) };
      });
      var i = 0;
      while (i < slots.length) {
        var s = slots[i]; if (!s.sigla) { i++; continue; }
        var j = i;
        while (j + 1 < slots.length && slots[j + 1].info.dia === s.info.dia && slots[j + 1].sigla === s.sigla && slots[j + 1].doc === s.doc && slots[j + 1].info.aula === slots[j].info.aula + 1) j++;
        var e = slots[j];
        out.aulas.push({
          id: uniqId(IDS, 'h-' + T.id.slice(2) + '-' + div + '-' + s.info.dia + '-' + s.info.aula), turmaId: T.id, bloco: bloco, turno: turno, curso: curso, turma: turma, div: div, dia: s.info.dia,
          aIni: s.info.aula, aFim: e.info.aula, hIni: s.info.hi, hFim: e.info.hf, sigla: s.sigla, docTexto: s.doc,
          docNomes: /a definir/i.test(s.doc) ? [] : splitNomes(s.doc), origem: sh.ref(r, s.c, r, e.c), origemDoc: s.docRef
        });
        if (!s.doc) out.issues.push({ nivel: 'alerta', tipo: 'Aula sem docente', msg: curso + ' ' + turma + ' ' + div + ' · ' + DIAS[s.info.dia] + ' ' + s.sigla, origem: sh.ref(r, s.c) });
        else if (/a definir/i.test(s.doc)) out.issues.push({ nivel: 'info', tipo: 'Docente a definir', msg: curso + ' ' + turma + ' ' + div + ' · ' + DIAS[s.info.dia] + ' ' + s.sigla, origem: s.docRef });
        i = j + 1;
      }
    }
    Object.keys(turmasVistas).forEach(function (k) {
      var T = turmasVistas[k]; var p = prog[T.progKey];
      T.programa = p ? p.texto : ''; T.programaOrigem = p ? p.origem : '';
      delete T.progKey; out.turmas.push(T);
    });
  }

  /* ---------- Orquestração ---------- */
  function vazio() {
    return { docentes: [], cursos: [], ucs: [], habil: [], totais: [], ocup: [], datadas: [], aulas: [], turmas: [], cal: { ano: null, marcas: [] }, issues: [], estrutura: [], sugestoes: [], stats: {}, arquivos: [] };
  }
  function importar(XLSX, livros) { // livros: [{nome, wb}]
    _X = XLSX; IDS = {};
    var out = vazio(), reg = new Registry();
    out._dicaAno = [];
    livros.forEach(function (L) { var m = String(L.nome).match(/(?:^|\D)(20\d\d)(?:\D|$)/g); (m || []).forEach(function (x) { out._dicaAno.push(Number(x.replace(/\D/g, ''))); }); });
    livros.forEach(function (L) {
      out.arquivos.push({ nome: L.nome, abas: L.wb.SheetNames.slice() });
      L.wb.SheetNames.forEach(function (sn) {
        var sh = new Sheet(L.wb.Sheets[sn], sn), nn = norm(sn);
        if (nn === 'cai') parseHabil(sh, 'CAI', reg, out);
        else if (nn === 'ct') parseHabil(sh, 'CT', reg, out);
        else if (nn === 'ocupacao') parseOcupacao(sh, reg, out);
        else if (nn === 'planilha1' || /calend/.test(nn)) parseCalendario(sh, reg, out);
        else if (nn === 'horario') parseHorario(sh, out);
        else out.issues.push({ nivel: 'alerta', tipo: 'Aba não reconhecida', msg: 'Aba "' + sn + '" não foi interpretada (dados preservados no arquivo)', origem: L.nome });
      });
    });
    delete out._lastTermo; delete out._dicaAno;
    out.docentes = reg.list;
    // nomes do HORÁRIO: apelidos a conciliar (não viram docentes automaticamente)
    var apelidos = {};
    out.aulas.forEach(function (a) { a.docNomes.forEach(function (nm) { var k = norm(nm); (apelidos[k] = apelidos[k] || { texto: nm, aulas: 0, origens: [] }).aulas++; if (apelidos[k].origens.length < 3) apelidos[k].origens.push(a.origemDoc); }); });
    out.apelidos = Object.keys(apelidos).map(function (k) {
      var ap = apelidos[k], cands = [];
      reg.list.forEach(function (d) {
        var first = norm(d.nome).split(' ');
        if (first.indexOf(k) >= 0) cands.push({ docenteId: d.id, motivo: 'nome contém "' + ap.texto + '"' });
        else if (first.some(function (p) { return p.length > 3 && lev(p, k) <= 1; })) cands.push({ docenteId: d.id, motivo: 'grafia parecida' });
      });
      return { chave: k, texto: ap.texto, aulas: ap.aulas, origens: ap.origens, candidatos: cands };
    });
    // possíveis duplicidades entre docentes
    for (var i = 0; i < reg.list.length; i++) for (var j = i + 1; j < reg.list.length; j++) {
      var a = norm(reg.list[i].nome), b = norm(reg.list[j].nome), dist = lev(a, b);
      if (dist > 0 && dist <= 3) out.sugestoes.push({ a: reg.list[i].id, b: reg.list[j].id, dist: dist, msg: '"' + reg.list[i].nome + '" × "' + reg.list[j].nome + '"' });
    }
    out.sugestoes.forEach(function (s) { out.issues.push({ nivel: 'alerta', tipo: 'Possível duplicidade', msg: s.msg + ' — aprovar conciliação', origem: 'Docentes' }); });
    out.apelidos.forEach(function (ap) { out.issues.push({ nivel: 'alerta', tipo: 'Docente não reconhecido', msg: '"' + ap.texto + '" (HORÁRIO, ' + ap.aulas + ' blocos de aula) não corresponde a nenhum nome completo — conciliar', origem: ap.origens[0] }); });
    // siglas do HORÁRIO x siglas das abas CAI/CT
    var siglas = {}; out.ucs.forEach(function (u) { if (u.sigla) siglas[norm(u.sigla)] = 1; });
    var nr = {}; out.aulas.forEach(function (a) { if (!siglas[norm(a.sigla)]) nr[a.sigla] = (nr[a.sigla] || 0) + 1; });
    out.siglasNaoReconhecidas = Object.keys(nr).map(function (s) { return { sigla: s, blocos: nr[s] }; });
    if (out.siglasNaoReconhecidas.length) out.issues.push({ nivel: 'info', tipo: 'Siglas não reconhecidas', msg: out.siglasNaoReconhecidas.length + ' siglas do HORÁRIO sem componente correspondente nas abas CAI/CT: ' + out.siglasNaoReconhecidas.map(function (x) { return x.sigla; }).join(', '), origem: 'HORÁRIO' });
    out.stats.docentes = out.docentes.length; out.stats.cursos = out.cursos.length; out.stats.ucs = out.ucs.length;
    out.stats.habilitacoes = out.habil.length; out.stats.ocupacoes = out.ocup.length; out.stats.aulasHorario = out.aulas.length;
    out.stats.turmas = out.turmas.length; out.stats.marcasCalendario = out.cal.marcas.length;
    out.stats.inconsistencias = out.issues.filter(function (x) { return x.nivel !== 'info'; }).length;
    out.importadoEm = new Date().toISOString();
    return out;
  }

  var api = { importar: importar, norm: norm, lev: lev, DIAS: DIAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GOParser = api;
})(this);
