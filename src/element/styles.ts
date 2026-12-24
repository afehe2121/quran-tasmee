export const STYLE_TEXT = `
:host {
  display: block;
  direction: rtl;
  font-family: "Amiri", "Scheherazade New", "Traditional Arabic", "Noto Naskh Arabic", serif;
  color: #1d1d1f;
  line-height: 2.2;
  font-size: 1.5rem;
}
.toolbar { display: flex; gap: 0.75rem; align-items: center; flex-wrap: wrap; margin-bottom: 0.75rem; font-family: system-ui, sans-serif; font-size: 1rem; }
button {
  font: inherit; font-family: system-ui, sans-serif; font-size: 1rem;
  padding: 0.5rem 1.1rem; border-radius: 999px; border: 1px solid #1d6b4f;
  background: #1d6b4f; color: #fff; cursor: pointer; min-height: 44px; min-width: 44px;
}
button[disabled] { opacity: 0.5; cursor: default; }
button.secondary { background: #fff; color: #1d6b4f; }
.status { color: #555; }
.score { font-weight: 700; color: #1d6b4f; }
.text { text-align: justify; word-spacing: 0.1em; }
.ayah-mark { color: #8a6d1d; font-size: 0.9em; margin: 0 0.2em; }
.word { display: inline-block; padding: 0 0.12em; border-radius: 0.3em; transition: background-color 0.2s; }
.word[data-status="correct"] { color: #0f6b3a; background: #dff3e6; }
.word[data-status="wrong"] { color: #a11d1d; background: #fbe1e1; text-decoration: underline wavy #a11d1d; }
.word[data-status="missing"] { color: #5f5f5f; background: #ececec; text-decoration: underline dashed #5f5f5f; }
.word[data-status="unsure"] { color: #7a5200; background: #fff1cc; }
.word[data-status="hidden"] { color: #9a9a9a; background: #f1f1f1; }
.hint { font-family: system-ui, sans-serif; font-size: 0.75rem; color: #7a5200; margin: 0 0.25rem; }
.scope-note { font-family: system-ui, sans-serif; font-size: 0.85rem; color: #6b4f00; margin: 0 0 0.5rem; line-height: 1.6; }
.empty { color: #777; font-family: system-ui, sans-serif; font-size: 1rem; }
`;
