# 獵人圖鑑｜Monster Atlas

Monster Hunter 5e 繁體中文可搜尋怪物圖鑑，內含 325 筆靜態研究記錄。這份版本保留既有深色介面、名稱與遊戲資料，採用 React、Wouter、Tailwind CSS 與 Vite，可直接建構為 GitHub Pages 靜態網站，不需要後端、登入服務、API 金鑰或付費外掛。

## 本機執行

使用 Node.js 22 LTS（至少 22.12）及 pnpm 10.4.1：

```bash
npm install --global pnpm@10.4.1
pnpm install --frozen-lockfile
pnpm check
pnpm dev
```

開啟 Vite 在終端列出的網址，並加上 `/monster-atlas/`。預設專案基底是 `/monster-atlas/`，本機和正式部署使用同一套路由設定。

產生與預覽正式網站：

```bash
pnpm build
pnpm preview
```

建構結果位於 `dist/`；預覽時同樣開啟 `/monster-atlas/`。`dist/` 和 `node_modules/` 是本機產物，不應上傳至原始碼儲存庫。

## GitHub Pages 部署

公開儲存庫為 [sano8762-ship-it/monster-atlas](https://github.com/sano8762-ship-it/monster-atlas)，專案網址為 <https://sano8762-ship-it.github.io/monster-atlas/>。以下步驟也適用於自行建立副本或重新部署。

1. 建立名為 `monster-atlas` 的公開 GitHub 儲存庫，把本資料夾的原始碼放到 `main` 分支；根目錄應直接包含 `package.json` 與 `.github/`。
2. 在儲存庫的 **Settings → Pages → Build and deployment → Source** 選擇 **GitHub Actions**。
3. 推送 `main`，或到 **Actions → Deploy Monster Atlas to GitHub Pages → Run workflow** 手動執行。
4. 等待 build 與 deploy 工作完成。若儲存庫設定需要部署核准，請由管理者核准 `github-pages` 環境。

工作流程使用標準 `ubuntu-latest` runner 與固定主要版本的 GitHub 官方 Actions：`checkout@v6`、`setup-node@v7`、`configure-pages@v5`、`upload-pages-artifact@v4` 和 `deploy-pages@v4`。這些版本依官方文件核對，不使用未固定的 `main` 或 `latest` 動作參照。安裝 pnpm 版本固定為 10.4.1；先執行 TypeScript 檢查，再建構、上傳 `dist/` 及部署。權限僅設為 `contents: read`、`pages: write` 和 `id-token: write`，不需要自行新增秘密金鑰。

本專案沒有購買功能或付費部署服務；GitHub 的可用性、限制與帳戶規則仍以 GitHub 當時政策為準。

### 更換儲存庫名稱或基底

Vite 的 `base` 與 Wouter 的路由基底由同一個設定產生。不同專案名稱可在儲存庫 **Settings → Secrets and variables → Actions → Variables** 新增一般變數 `BASE_PATH`，例如 `/another-atlas/`。這不是秘密金鑰。自訂網域或使用者首頁可設定為 `/`。

本機也能使用環境變數覆寫：

```bash
BASE_PATH=/ pnpm dev
BASE_PATH=/another-atlas/ pnpm build
BASE_PATH=/another-atlas/ pnpm preview
```

Windows PowerShell 可先執行 `$env:BASE_PATH = "/another-atlas/"`，再執行同樣的 pnpm 指令。建構與預覽請使用相同基底。條目網址仍使用首頁查詢參數，例如 `/monster-atlas/?monster=<既有條目ID>`，不用伺服器重寫子路由；直接重新載入或分享這種網址可從首頁載入。GitHub Pages 不會提供一般 SPA 任意子路徑重寫，請使用首頁與查詢參數。

## 資料與重建工具

`client/src/data/monsters.ts` 已包含可建構所需的完整 325 筆靜態資料。中文 `name` 與英文 `englishName` 是既有正式名稱欄位；本公開版不變更它們，也不變更 CR、種類、遭遇定位、段落或全文搜尋內容。

`pnpm rebuild:data` 保留 Python 3 資料匯出工具。重建需要另行準備既有 Markdown 快照：每個 `.md` 包含 JSON 字串值的 YAML front matter，欄位包括名稱、英文名稱、挑戰等級_CR、種類、來源與穩定條目 ID；遭遇定位為選用欄位。可用 `id`，也相容原快照的 `notion_page_id`，僅當作穩定的 opaque 條目 ID。

```bash
pnpm rebuild:data --source /path/to/local/source/monsters
# 或直接使用 Python：
python3 scripts/build_monster_data.py --source /path/to/local/source/monsters
```

若未指定 `--source`，工具會尋找本專案的 `source/monsters/`；預設 `--target` 是本專案的 `client/src/data/monsters.ts`。原工具曾硬編碼私人的掛載資料夾和另一個專案的絕對輸出路徑，本版已改為專案相對預設值及 CLI 參數，避免誤寫原專案。

私人 SQLite 原始資料庫與 Markdown 來源快照均未隨附，普通 `pnpm build` 不需要它們。這支工具讀取 Markdown，不直接讀取 SQLite；若要從資料庫重建，須先在私有環境匯出相同格式的 Markdown，再執行工具。來源資料夾與資料庫已加入忽略規則，不應公開上傳。

這是既有網站的靜態資料快照，不會自動同步本機資料庫或 FVTT 模組。未來資料修正後，需重建 `monsters.ts` 並提交至 `main`，GitHub Actions 才會發布新版本；原 Manus 網站也不會隨此儲存庫自動更新。

### 公開版隱私清理

已從每筆資料移除 `notionUrl`，共 325 個私人頁面 URL，並刪除詳細資料中的「原始記錄」連結與不再使用的連結 CSS。既有 325 個 opaque `id` 保留，避免破壞既有 `?monster=` 條目連結；因此這不是完全匿名化的匯出。ID 不帶網址、授權或 token，UI 不提供私人頁面導向。

已排除 Git 歷史、環境設定、平台專案設定、模板 metadata、平台紀錄與 debug 注入腳本。Vite 僅使用 React 及 Tailwind plugins，不含平台 runtime、storage/debug proxy、定位插件或分析追蹤。未被 UI 使用的登入常數、登入對話框、代理地圖元件、伺服器入口、路由蒐集修補與其他未引用模板元件不納入此版。所有保留來源的 imports 都有相應依賴；原字型 CDN 保留，瀏覽器會向 Google Fonts 請求字型。

重建工具不匯出來源頁面 URL metadata，並在寫入前拒絕內容中出現 Notion 網址。私人資料來源新增內容後仍應在公開前檢查權利與隱私。

## 第三方內容與權利聲明

本專案為非官方的愛好者整理與查詢介面，資料來源標示為 **Monster Hunter Monster Manual**。Monster Hunter 名稱、魔物設定、商標與相關素材權利屬於 CAPCOM 或各權利人；Dungeons & Dragons／D&D 的商標與規則相關權利屬於其權利人。第三方手冊、翻譯、規則、圖片或素材的授權應分別依來源與權利人規定確認。

本儲存庫不宣稱整份資料集、第三方規則或素材以 MIT 授權，也不因原始碼公開而授予重製、散布或商業使用第三方內容的權利。未另行指定本專案的統一授權；使用到的開源依賴仍各自依其授權。正式公開前，請由維護者確認第三方內容的再發布權限及必要的署名／授權條款。如需移除或修正內容，請聯絡儲存庫維護者。

## 官方部署文件

- [GitHub Pages 自訂工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [GitHub Actions 建構與測試 Node.js](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs)
