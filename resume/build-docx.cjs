// Builds the ATS résumé from one content list into two files:
//   resume/Jahin-Tazwar-Resume.docx  (editable, built with the docx package)
//   resume/resume-ats.html           (same content and page setup; printed to PDF by resume/build-pdf.js)
// Run: NODE_PATH=<folder with the docx package> node resume/build-docx.cjs
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ExternalHyperlink, AlignmentType, TabStopType, LevelFormat, BorderStyle,
} = require('docx');

// ---------- content ----------
// a run is a string, or { t, b (bold), i (italic), url }
const L = (t, url) => ({ t, url });
const B = (t) => ({ t, b: true });
const I = (t) => ({ t, i: true });

const C = [];
const name = (t) => C.push({ k: 'name', runs: [t] });
const contact = (...runs) => C.push({ k: 'contact', runs });
const heading = (t) => C.push({ k: 'heading', runs: [t] });
const row = (runs, date, o = {}) => C.push({ k: 'row', runs, date, ...o });
const bullet = (...runs) => C.push({ k: 'bullet', runs });
function project(title, stack, date, bullets, links) {
  row([B(title), ' | ', I(stack)], date, { gap: true });
  const lr = [];
  links.forEach(([label, text, url], i) => { if (i) lr.push('  |  '); lr.push(label + ': ', L(text, url)); });
  row(lr);
  bullets.forEach((r) => bullet(...r));
}

name('JAHIN TAZWAR');
contact('Chittagong, Bangladesh  |  +880 1318 375497  |  ', L('tazwarjahin@gmail.com', 'mailto:tazwarjahin@gmail.com'));
contact(L('jahintazwar.netlify.app', 'https://jahintazwar.netlify.app/'), '  |  ',
  L('github.com/Jahin-Tazwar', 'https://github.com/Jahin-Tazwar'), '  |  ',
  L('linkedin.com/in/jahin-tazwar-71a717417', 'https://www.linkedin.com/in/jahin-tazwar-71a717417/'));

heading('Education');
row([B('Chittagong University of Engineering & Technology (CUET)')], 'Expected 2030');
row(['B.Sc. in Computer Science and Engineering'], null, { after: true });
row([B('Government City College, Chittagong'), ', Higher Secondary Certificate, GPA 5.00/5.00'], '2025');
row([B('Chittagong Government High School'), ', Secondary School Certificate, GPA 5.00/5.00'], '2023');

heading('Technical Skills');
row([B('Languages: '), 'JavaScript, TypeScript, C, C++, Python, SQL']);
row([B('Web: '), 'React, Node.js, Express, REST APIs, Vite, Tailwind CSS']);
row([B('Databases: '), 'PostgreSQL, MongoDB, Supabase (Auth, row-level security, Storage)']);
row([B('Testing and tools: '), 'Vitest, Playwright, Supertest, pytest, Git, GitHub, Linux, Bash, CMake, Emscripten']);
row([B('Problem solving: '), 'data structures and algorithms; regular contest practice on Codeforces and CodeChef']);

heading('Projects');
project('NFA, interpreted programming language', 'C, WebAssembly (Emscripten), React, TypeScript', 'May 2026', [
  ['Wrote a dynamically typed language in C with a hand-written lexer, recursive-descent parser, syntax tree and tree-walking evaluator, supporting functions, loops, arrays, strings and block-scoped variables.'],
  ['Compiled the same C to WebAssembly so programs run in a browser playground with no server; it also builds as a terminal REPL.'],
], [['Live', 'nfa-lang.netlify.app', 'https://nfa-lang.netlify.app'], ['Code', 'github.com/Jahin-Tazwar/NFA', 'https://github.com/Jahin-Tazwar/NFA']]);
project('NFA\'s Gambit, chess engine', 'C++17, raylib, CMake, Emscripten', 'Jun 2026', [
  ['Implemented full legal move generation, including castling, en passant, promotion and pins, by making each candidate move, testing for check and undoing it.'],
  ['Wrote a four-ply minimax search with alpha-beta pruning and capture-first move ordering, scored by material and piece-square tables; you play White against it in the browser.'],
], [['Live', 'nfa-gambit.netlify.app', 'https://nfa-gambit.netlify.app'], ['Code', 'github.com/Jahin-Tazwar/NFA-Gambit', 'https://github.com/Jahin-Tazwar/NFA-Gambit']]);
project('NFA-DB, database storage engine (in progress)', 'C++23, std::expected, CMake', 'Oct 2026 – Present', [
  ['Building a database storage layer from scratch: a pager that reads, writes and allocates fixed 4096-byte pages, and a file header that is validated before a file opens.'],
  ['Defined a binary record format byte by byte, with unit tests for the pager and the records. Storing rows inside pages is in progress; there is no query layer yet.'],
], [['Code', 'github.com/Jahin-Tazwar/nfa-db', 'https://github.com/Jahin-Tazwar/nfa-db']]);
project('Drawer Cloud, self-hosted photo cloud', 'Bash, Linux (Termux), PostgreSQL, Tailscale, age', 'Dec 2026', [
  ['Self-hosted Ente\'s end-to-end encrypted photo server, PostgreSQL and an S3-compatible gateway on an old Android phone with no root, reachable only over Tailscale, with health-check alerts.'],
  ['Scripted nightly database backups encrypted with age and sent to a second phone and Google Drive. Ran a 7-day uptime test with no gap over three minutes, through two power cuts on battery.'],
], [['Live', 'jahin-tazwar.github.io/drawercloud', 'https://jahin-tazwar.github.io/drawercloud/'], ['Code', 'github.com/Jahin-Tazwar/drawercloud', 'https://github.com/Jahin-Tazwar/drawercloud']]);
project('MoneyWise, AI money assistant', 'TypeScript, React, Node.js, Express, Zod, Vitest', 'Oct 2026', [
  ['Wrote most of the code for a team prototype at the WeBank FinTechathon 2026 (International Track): an assistant that pays bills, saves toward goals and cancels subscriptions on a sandbox bank.'],
  ['Built the Express API so the AI only proposes: a policy engine checks each action against rules the user signs, and a PIN approves it. Added PIN lockout, a hash-chained audit log and 18 test files.'],
], [['Live', 'moneywise-ffhs.onrender.com', 'https://moneywise-ffhs.onrender.com'], ['Code', 'github.com/Jahin-Tazwar/mandate-finance-agent', 'https://github.com/Jahin-Tazwar/mandate-finance-agent']]);

heading('Additional');
row([B('Competitions: '), 'WeBank FinTechathon 2026 (International Track), BUP CSE Fest 2026, BUILD@CUET speedathon']);
row([B('Languages: '), 'Bengali (native), English (professional working proficiency)']);

// ---------- page setup, shared by both outputs ----------
const FONT = 'Calibri', PT = 11;          // body size
const PAGE_W = 11906, PAGE_H = 16838;       // A4 in twips
const MX = 1080, MY = 900;                  // 0.75 in sides, 0.625 in top and bottom
const TEXT_W = PAGE_W - MX * 2;

// ---------- DOCX ----------
const half = (pt) => Math.round(pt * 2);
const run = (r, o = {}) => {
  if (typeof r === 'string') r = { t: r };
  const tr = new TextRun({ text: r.t, font: FONT, size: half(o.size || PT), bold: r.b || o.bold, italics: r.i, color: '000000' });
  return r.url ? new ExternalHyperlink({ link: r.url, children: [tr] }) : tr;
};
const para = (blk) => {
  const runs = (o) => blk.runs.map((r) => run(r, o));
  switch (blk.k) {
    case 'name': return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 }, children: runs({ size: 17, bold: true }) });
    case 'contact': return new Paragraph({ alignment: AlignmentType.CENTER, children: runs() });
    case 'heading': return new Paragraph({ keepNext: true, spacing: { before: 160, after: 60 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 1 } },
      children: [run({ t: blk.runs[0].toUpperCase(), b: true }, { size: 11 })] });
    case 'row': return new Paragraph({ keepNext: true, spacing: { before: blk.gap ? 80 : 0, after: blk.after ? 40 : 0 },
      tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }],
      children: [...runs(), ...(blk.date ? [run('\t' + blk.date)] : [])] });
    case 'bullet': return new Paragraph({ numbering: { reference: 'dots', level: 0 }, children: runs() });
  }
};
const doc = new Document({
  creator: 'Jahin Tazwar', title: 'Jahin Tazwar, Résumé',
  styles: { default: { document: { run: { font: FONT, size: half(PT) }, paragraph: { spacing: { line: 240, before: 0, after: 0 } } } } },
  numbering: { config: [{ reference: 'dots', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 300, hanging: 220 } } } }] }] },
  sections: [{ properties: { page: { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MY, bottom: MY, left: MX, right: MX } } }, children: C.map(para) }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(path.join(__dirname, 'Jahin-Tazwar-Resume.docx'), b); console.log('wrote docx'); });

// ---------- HTML twin for the PDF ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const h = (r) => {
  if (typeof r === 'string') r = { t: r };
  let s = esc(r.t);
  if (r.b) s = `<b>${s}</b>`;
  if (r.i) s = `<i>${s}</i>`;
  return r.url ? `<a href="${r.url}">${s}</a>` : s;
};
const tw = (n) => (n / 20).toFixed(1) + 'pt';
const html = [];
let inList = false;
for (const blk of C) {
  if (blk.k !== 'bullet' && inList) { html.push('</ul>'); inList = false; }
  const inner = blk.runs.map(h).join('');
  if (blk.k === 'name') html.push(`<h1>${inner}</h1>`);
  else if (blk.k === 'contact') html.push(`<p class="c">${inner}</p>`);
  else if (blk.k === 'heading') html.push(`<h2>${esc(blk.runs[0])}</h2>`);
  else if (blk.k === 'row') html.push(`<p class="r${blk.gap ? ' g' : ''}${blk.after ? ' a' : ''}"><span>${inner}</span>${blk.date ? `<span class="d">${esc(blk.date)}</span>` : ''}</p>`);
  else if (blk.k === 'bullet') { if (!inList) { html.push('<ul>'); inList = true; } html.push(`<li>${inner}</li>`); }
}
if (inList) html.push('</ul>');
fs.writeFileSync(path.join(__dirname, 'resume-ats.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Jahin Tazwar, Résumé</title>
<!-- generated by build-docx.cjs from the same content as the DOCX; do not edit by hand -->
<style>
@page { size: A4; margin: ${tw(MY)} ${tw(MX)}; }
* { margin: 0; padding: 0; }
body { font: ${PT}pt/1.05 ${FONT}, Carlito, Arial, sans-serif; color: #000; background: #fff; }
p, li { line-height: 1.2; }
a { color: #000; text-decoration: none; white-space: nowrap; }
h1 { text-align: center; font-size: 17pt; font-weight: 700; margin-bottom: 2pt; line-height: 1.15; }
.c { text-align: center; }
h2 { font-size: 11pt; font-weight: 700; text-transform: uppercase; border-bottom: 0.75pt solid #000; padding-bottom: 1pt; margin: 8pt 0 3pt; line-height: 1.2; break-after: avoid; }
.r { display: flex; justify-content: space-between; gap: 12pt; break-after: avoid; }
.r .d { white-space: nowrap; }
.g { margin-top: 4pt; }
.a { margin-bottom: 2pt; }
ul { list-style: disc outside; padding-left: 15pt; }
</style></head><body>
${html.join('\n')}
</body></html>
`);
console.log('wrote html');
