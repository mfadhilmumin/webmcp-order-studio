# WebMCP Order Studio

Prototipe micro-tool web ringan yang menerapkan standar terbuka **W3C WebMCP** (`document.modelContext.registerTool` dan Declarative HTML `<form toolname>`).

## Fitur & Tool WebMCP yang Terdaftar
1. `filter_service_catalog` (Imperative JS) — menyaring katalog layanan sesuai kategori, kata kunci, dan anggaran.
2. `estimate_web_project` (Imperative JS) — menghitung estimasi biaya dan durasi proyek secara transparan.
3. `list_submitted_briefs` (Imperative JS) — membaca daftar brief proyek yang sudah masuk dalam format JSON terstruktur.
4. `create_project_brief` (Declarative HTML `<form toolname="create_project_brief">`) — mengisi dan menyimpan formulir brief proyek lewat jalur WebMCP.

Dilengkapi juga dengan **Agent Inspector** (polyfill + simulator agen bawaan) sehingga seluruh tool bisa langsung diuji di browser biasa.

## Cara Menjalankan Lokal
```bash
git clone https://github.com/mfadhilmumin/webmcp-order-studio.git
cd webmcp-order-studio
node server.mjs
```
Buka preview di browser: `http://127.0.0.1:4173`

## Sumber Referensi Resmi
- W3C WebMCP GitHub: https://github.com/webmachinelearning/webmcp
- Opera WebMCP Launch (10 Des 2026): https://blogs.opera.com/news/2026/12/opera-is-the-first-browser-company-to-let-its-built-in-ai-work-with-websites-ai-tools-through-webmcp/
- Chrome WebMCP Docs: https://developer.chrome.com/docs/ai/webmcp
