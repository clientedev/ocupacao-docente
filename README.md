# Gestão da Ocupação Docente — SENAI-SP · CFP 1.08

Plataforma web para planejar, controlar e analisar a ocupação dos docentes (CT, CAI e FIC), construída a partir das planilhas
**Grade_Docentes CFP 1.08.xlsx** (abas CAI, CT, Ocupação, Planilha1) e **HORÁRIO CURSOS REGULARES 1.03_1S 2027** (aba HORÁRIO).

## Telas
- **Início** — um card por professor: status de agora (em aula / livre / encerrado), barra do expediente e a semana (2ª a sábado). Clique num dia para ver e editar; lápis abre o perfil.
- **Mapa de Ocupação** — grade no formato da aba Ocupação, com arrastar e soltar (Ctrl copia), alongar pela borda, pincel de disponibilidade e detecção de conflitos.
- **Encontrar Docente**, **Calendário Anual**, **Cursos Técnicos**, **Aprendizagem Industrial**, **Cursos FIC**, **Docentes** (conciliação por arrastar), **Matriz de Habilitação**, **Unidades Curriculares**, **Turmas** (inclui planejamento de nova turma), **Salas**, **Relatórios** (Excel/PDF/CSV), **Importação de Planilhas** e **Configurações**.

## Como rodar
Site estático, sem build:

```bash
npm start            # serve a pasta em http://localhost:5173
```

Fora do Claude o sistema funciona em **modo local** (alterações salvas no navegador). Publicado como artefato no Claude, usa o banco compartilhado.

## Atualizar os dados de referência
Pela tela **Importação de Planilhas** (pré-visualização, diferenças e aprovação), ou pela linha de comando:

```bash
npm install
npm run importar -- "Grade_Docentes CFP 1.08.xlsx" "HORÁRIO CURSOS REGULARES 1.03_1S 2027 v.1 com salas.xlsx"
```

## Estrutura
| Arquivo | Conteúdo |
|---|---|
| `parser.js` | Importador fiel das planilhas (blocos, mesclagens, cores, fórmulas) — navegador e Node |
| `core.js` | Armazenamento, derivação dos dados, conflitos, filtros, tabelas, gráficos, exportação |
| `inicio.js` | Tela inicial com os cards dos professores |
| `views1.js` `views2.js` `views3.js` | Demais telas e inicialização |
| `styles.css` | Identidade visual (Montserrat, vermelho SENAI #E30613, grafite) |
| `seed.json` | Versão de referência importada das planilhas |

> `seed.json` contém nomes de docentes e a grade da unidade: mantenha o repositório privado.

---
Feito por [Gabriel Eduardo Almeida](https://www.linkedin.com/in/gabriel-eduardo-almeida/)
