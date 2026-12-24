// Prints resume/resume-ats.html to resume/Jahin-Tazwar-Resume.pdf (Playwright, A4).
async (page) => {
  const B = page.context().browser();
  const c = await B.newContext();
  const p = await c.newPage();
  await p.goto('file:///C:/Portfolio/resume/resume-ats.html');
  await p.evaluate(() => document.fonts.ready);
  const font = await p.evaluate(() => document.fonts.check('10.5pt Calibri'));
  await p.pdf({ path: 'C:/Portfolio/resume/Jahin-Tazwar-Resume.pdf', format: 'A4', preferCSSPageSize: true, printBackground: false });
  await c.close();
  return { calibri: font };
}
