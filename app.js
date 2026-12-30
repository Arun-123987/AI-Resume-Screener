'use strict';
const byId = id => document.getElementById(id);
const report = byId('report');
const description = byId('text-ats_jd');
const resumes = new Map();
const pending = new Set();
const buttons = [...document.querySelectorAll('.btn-action')];
const tools = ['ats','swot','jobs'];
const reset = () => report.replaceChildren();

document.querySelectorAll('.tool-btn').forEach((button, i) => {
  button.onclick = () => {
    document.querySelectorAll('.tool-btn').forEach(tab => tab.classList.toggle('active', tab === button));
    tools.forEach(key => byId('tool-' + key).classList.toggle('active', key === tools[i]));
    reset();
  };
});

async function extract(file) {
  if (file.size > 5 * 1024 ** 2) throw Error('Maximum file size is 5 MB.');
  const ext = file.name.split('.').pop().toLowerCase();
  if (ext === 'txt') return file.text();
  if (ext === 'pdf') {
    const base = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.6.205/build/';
    const pdfjs = await import(base + 'pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument({data: await file.arrayBuffer(), isEvalSupported:false}).promise;
    try {
      if (pdf.numPages > 30) throw Error('Maximum 30 pages.');
      const pages = [];
      for (let i=1; i<=pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        pages.push((await page.getTextContent()).items.map(item => item.str).join(' '));
      }
      return pages.join('\n');
    } finally { await pdf.destroy(); }
  }
  if (ext === 'docx') {
    await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
    const xml = await zip.file('word/document.xml').async('string');
    const doc = new DOMParser().parseFromString(xml,'application/xml');
    return Array.from(doc.getElementsByTagNameNS('*','p'), p => p.textContent).join('\n');
  }
  throw Error('Choose PDF, DOCX or TXT.');
}

for (const key of [...tools, 'ats_jd']) {
  const zone = byId('drop-' + key);
  const input = byId('file-' + key);
  const status = byId('name-' + key);
  const jd = key === 'ats_jd';
  zone.tabIndex = 0;
  zone.setAttribute('role','button');
  status.setAttribute('role','status');
  zone.onclick = e => { if (e.target !== input) input.click(); };
  zone.onkeydown = e => {
    if (['Enter',' '].includes(e.key)) { e.preventDefault(); input.click(); }
  };
  zone.ondragover = e => e.preventDefault();
  zone.ondrop = e => { e.preventDefault(); read([...e.dataTransfer.files]); };
  input.onchange = () => { read([...input.files]); input.value = ''; };
  if (!jd) {
    const paste = document.createElement('textarea');
    paste.className = 'input-field';
    paste.rows = 3;
    paste.placeholder = 'Or paste one resume here (replaces this selection)';
    paste.setAttribute('aria-label','Resume text');
    zone.after(paste);
    paste.oninput = () => {
      reset();
      status.textContent = '';
      zone.classList.remove('has-file');
      resumes.set(key, [{name:'Pasted resume', text:paste.value}]);
    };
  }
  async function read(files) {
    if (!files.length || pending.has(key)) return;
    reset();
    resumes.delete(key);
    const field = jd ? description : zone.nextElementSibling;
    field.value = '';
    field.disabled = true;
    zone.classList.remove('has-file');
    pending.add(key);
    buttons.forEach(b => b.disabled = true);
    status.style.color = '#334155';
    status.textContent = 'Reading…';
    let current = '';
    try {
      const limit = key === 'ats' ? 10 : 1;
      if (files.length > limit) throw Error('Select at most ' + limit + ' file(s).');
      const rows = [];
      for (const file of files) {
        current = file.name + ' — ';
        const text = (await extract(file)).trim();
        if (!text) throw Error('No readable text. Paste text for scanned documents.');
        rows.push({name:file.name, text});
      }
      if (jd) description.value = rows[0].text;
      else resumes.set(key, rows);
      zone.classList.add('has-file');
      status.textContent = rows.map(row => row.name).join(', ');
    } catch (error) {
      status.style.color = '#b91c1c';
      status.textContent = current + error.message + ' Selection cleared. Try pasting text.';
    } finally {
      field.disabled = false;
      pending.delete(key);
      buttons.forEach(b => b.disabled = pending.size > 0);
    }
  }
}

description.oninput = byId('role-input').oninput = reset;
const list = keys => keys.map(label).join(', ') || 'None';
function add(parent, tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}

buttons.forEach((button,i) => button.onclick = () => {
  reset();
  try {
    const key = tools[i];
    const input = resumes.get(key);
    if (!input?.[0].text.trim()) throw Error('Upload or paste a resume first.');
    let rows;
    let title;
    if (key === 'jobs') {
      rows = discover(skills(input[0].text));
      if (!rows.length) throw Error('No profile overlap found. Include specific tools or skills.');
      title = 'Suggested roles';
    } else {
      const query = key === 'ats' ? description.value : byId('role-input').value;
      if (!query.trim()) throw Error('Enter a job description or target role.');
      const goal = target(query, key === 'swot');
      title = goal.name;
      rows = input.map(row => ({name:row.name, ...compare(skills(row.text),goal.keys)}))
        .sort((a,b) => b.score - a.score);
    }
    add(report,'h2',title);
    add(report,'p','Coverage = matched skills ÷ recognized target skills. Check experience and context manually. A mention does not prove proficiency.');
    for (const row of rows) {
      const card = add(report,'article','');
      add(card,'h3',row.name + ' · ' + row.score + '%');
      const bar = add(card,'progress','');
      bar.max = 100;
      bar.value = row.score;
      bar.setAttribute('aria-label','Skill coverage');
      add(card,'p','Matched (' + row.matched.length + '): ' + list(row.matched));
      add(card,'p','Not found (' + row.missing.length + '): ' + list(row.missing));
      const focus = label(row.missing[0] || row.matched[0]);
      add(card,'p',row.missing.length ? 'If you have used ' + focus + ', describe a project and its outcome. Otherwise, build a small example before claiming it.' : 'Show how you used ' + focus + ' and quantify the result.');
    }
    const output = report.innerText;
    const save = add(report,'button','Download report (.txt)');
    save.className = 'btn-download';
    save.onclick = () => {
      const link = document.createElement('a');
      link.download = 'resume-match.txt';
      link.href = URL.createObjectURL(new Blob([output],{type:'text/plain'}));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href),1000);
    };
  } catch (error) { report.textContent = error.message; }
  report.focus();
  report.scrollIntoView({block:'nearest'});
});
