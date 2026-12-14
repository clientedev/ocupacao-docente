// Gera seed.json a partir das planilhas, com o mesmo importador usado no navegador.
// Uso: npm install && node tools/importar.js "Grade_Docentes CFP 1.08.xlsx" "HORÁRIO CURSOS REGULARES ... .xlsx"
const XLSX = require('xlsx'), P = require('../parser.js'), fs = require('fs'), path = require('path');
const arquivos = process.argv.slice(2);
if (!arquivos.length) { console.error('Informe os arquivos .xlsx'); process.exit(1); }
const out = P.importar(XLSX, arquivos.map(f => ({ nome: path.basename(f), wb: XLSX.readFile(f, { cellStyles: true, cellFormula: true }) })));
fs.writeFileSync(path.join(__dirname, '..', 'seed.json'), JSON.stringify(out));
console.log(out.stats);
console.log(out.issues.length + ' pendências — veja Importação de Planilhas › Relatório de validação');
