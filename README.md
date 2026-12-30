# ResumeIQ · AI Resume Screener

A browser-based resume comparison tool. It uses a curated skill dictionary and transparent rules. No paid API, model, server database or account is needed.

## Run locally

Open index.html in a modern browser or run `python -m http.server 8000 --bind 127.0.0.1` in this folder and visit http://127.0.0.1:8000. Keep app.js and match.js beside index.html.

- **ATS Scorer** compares up to 10 resumes with a job description and sorts by skill coverage. Paste one resume or choose multiple files in a single selection.
- **Role Matcher** combines a recognized role profile with explicit skills in the target text.
- **Career Discovery** shows up to three overlapping profiles. Download the current results as a text report.

Try a job description of "SQL, Excel, Python" and a resume of "Built reports using PostgreSQL and Python". Expect 67% coverage, with Excel missing.

## Interpretation and privacy

Coverage is the rounded percentage of distinct target skills found in the resume. Repetition adds no points. A short title without recognized skills can fall back to a profile. Review the actual documents before making any decision. The tool cannot verify proficiency, negation, years of experience or eligibility. Unknown terms are ignored and abbreviations may match incorrectly.

Documents are processed in memory. PDF and DOCX parsing dynamically loads third-party code from jsDelivr (PDF.js and JSZip), requiring internet access. Use trusted documents only. Text input and TXT work offline. Files are limited to 5 MB each and PDFs to 30 pages. Image-only scans require external OCR or pasted text. Reports include filenames, so handle them as private data.

## Development

Edit profiles and aliases in match.js. Run `node --test match.test.js` with Node 20 or later. No npm install is needed.
