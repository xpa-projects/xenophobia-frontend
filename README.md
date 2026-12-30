# Xenophobia Frontend

XenoPhobiA（XPA）團隊官網的公開前台，提供派對（活動）目錄、團隊介紹、傳奇榜、最新消息與使用手冊、精彩片段，以及會員專區（活動報名、好友、影片投稿、點數與每日簽到、冰炫風、外觀收藏）、點數商店、Steam 登入、CS2 內戰（場次、排隊配對、比賽室與成績）與 Assetto Corsa 賽車（賽事、盃賽、計時排行、設定檔）。

前台只負責呈現畫面：所有資料都在伺服器端向 [xenophobia-backend](https://github.com/xpa-projects/xenophobia-backend) 的 REST API 取得，前台不保存任何業務資料或規則。

## 技術棧

| 項目 | 使用 |
| --- | --- |
| 框架 | Next.js 16.4.6（App Router，頁面以 Server Component 為主） |
| UI | React 19.2.8、Tailwind CSS 4、shadcn/ui（已 eject，原始碼在 `src/components/ui/`）、lucide 圖示 |
| 字型 | Geist、Geist Mono、Noto Serif TC（標題） |
| 語言 | TypeScript 5 |
| 測試 | Jest 30 + React Testing Library |
| 格式 | Prettier 3（120 欄，Markdown 不格式化，`.gitattributes` 一律 LF） |

> Next.js 16 和多數教學或 AI 訓練資料描述的版本不同。使用不熟悉的 API 前，請先讀 `node_modules/next/dist/docs/` 裡的說明（見 [AGENTS.md](AGENTS.md)）。

## 快速開始

需要 Node.js 20 以上（開發環境使用 24）和 npm，並先啟動後端（預設 `http://localhost:3001`，步驟見[後端 README](https://github.com/xpa-projects/xenophobia-backend/blob/main/README.md)）。

```bash
npm install
cp .env.example .env.local   # 後端在預設位址時可省略
npm run dev                  # http://localhost:3000
```

## 環境變數

在 `.env.local` 設定（範本為 [.env.example](.env.example)）。

| 變數 | 必填 | 預設值 | 說明 |
| --- | --- | --- | --- |
| `BACKEND_URL` | 否 | `NEXT_PUBLIC_BACKEND_URL` | 頁面在伺服器端呼叫後端用的位址。可以是只有伺服器連得到的內部位址，例如容器網路裡的 `http://backend:3001` |
| `NEXT_PUBLIC_BACKEND_URL` | 正式環境必填 | `http://localhost:3001` | **訪客瀏覽器**連得到的後端公開位址。`BACKEND_URL` 沒設定時用它呼叫 API；上傳的封面圖與影片（`/media/...`）的網址一律用它組成 |

另外，`NODE_ENV=production`（`npm run build` / `npm run start`）時，會員登入的 cookie 會加上 `Secure`，所以正式環境必須使用 HTTPS。

## 常用指令

| 指令 | 說明 |
| --- | --- |
| `npm run dev` | 開發伺服器（3000 埠） |
| `npm run build` | 建置正式版本 |
| `npm run start` | 執行建置好的正式版本 |
| `npm run lint` | ESLint |
| `npm run format` | Prettier 格式化（只會動到你改過、還沒格式化的地方） |
| `npm test` | 單元與元件測試，例如 `npm test -- countdown` 只跑單一檔案 |
| `npm run test:watch` | 測試（監看模式） |
| `npm run app:icons` | 從 logo 重新產生安裝圖示（`public/app-icons/`），並更新離線頁的 logo 與 `sw.js` 的版本。換 logo 或改 `public/offline.html` 之後要跑 |
| `npm run check:content` | 依頁面列出還沒提供內容的位置（placeholder），只要還有一處就以非 0 結束，可當作上線前檢查 |
| `npm audit --omit=dev` | 檢查正式依賴的漏洞，必須維持 0 |

## 導覽

頁首的導覽（`components/layout/nav-items.ts`）依序是 Party、Legends、Shop、Clips、**Games**（群組：Counter-Strike 2、Assetto Corsa）、**Info**（群組：About、News、Guide）與 Member。群組是點了才展開的選單（HTML Popover，不開 JavaScript 也能用）。畫面寬度 1280px 以上顯示在頁首，以下全部收進全螢幕選單（群組以小標題展開，選單太長時自己捲動）。

每個遊戲有自己的分頁列（`components/games/game-tabs.tsx`，定義在 `utils/game-pages.ts`）：

- **Counter-Strike 2**：場次（`/matches`）｜排隊（`/games/cs2/queue`）｜排行與戰績（`/games/cs2`）
- **Assetto Corsa**：賽事（`/games/assetto-corsa`）｜盃賽｜計時排行｜設定檔（只有能管理設定檔的會員看得到）

## 頁面

| 路徑 | 內容 |
| --- | --- |
| `/` | 首頁：主視覺、捲動橫移的團隊名稱、團隊宣言（關鍵數據 Est.、Members、Parties、Games）、遊戲項目（每個遊戲的精選影片，依會員的讚數挑選；YouTube 影片按下播放才載入）、傳奇榜（總排行前三名的頒獎台，連到 `/legends`）、下一場派對倒數與近期派對、最新消息（分類「最新消息」的最新 5 則）、聯絡方式 |
| `/about` | 品牌宣言、使命、遊戲項目、里程碑、聯絡方式、網站特色、未來規劃 |
| `/party` | 派對列表，可依狀態（預設全部，`?status=active` 只看進行中）、形式、分類篩選，並以「Sort」切換開始日期由新到舊（預設）或由舊到新（`?order=asc`）；篩選與排序都放在網址上。會員登入後也會看到「會員限定」的線下派對 |
| `/party/[id]` | 派對詳情：封面、日期｜標題與描述｜報名三欄（會員可報名並展開「N 人參加」看名單）、子派對（每列「時間｜內容｜報名」，需先報名主派對）、內戰場次、賽車賽事。會員限定派對對訪客只顯示「此活動僅限會員查看」 |
| `/legends` | 傳奇榜，以連結分頁切換（`?tab=`）：總排行（頒獎台、其餘名次與「各榜榜首」）、派對、內戰、簽到與點數、影片、賽車，以及後端新增、前台還沒分類的「其他」；名次全由後端算好 |
| `/news`、`/news/[id]` | 最新消息與網站更新：分類（`?category=`）、分頁、未讀標示與「全部標記已讀」；單則全文（會員開啟時記為已讀，有行動按鈕時顯示在內文後）。有「登入時提醒」的消息時，任何一頁都會先跳出提醒視窗（不開 JavaScript 也能按「知道了」） |
| `/guide`、`/guide/[ref]` | 使用手冊：已發布的篇目，單篇顯示圖片、影片與內文。固定篇目也以彈窗出現在對應功能旁（「怎麼玩？」「安全嗎？」「怎麼管理？」） |
| `/clips` | 精彩片段（只給會員）：所有上架中的遊戲影片，依遊戲篩選、依最新或熱門排序；每部可按讚、按爛（再按一次收回）與檢舉。見[精彩片段](#精彩片段) |
| `/wall`、`/wall/[id]`、`/wall/contributions` | 塗鴉牆（只給會員）：漂浮泡泡或清單的留言與許願、單則與回覆、被採納的貢獻牆。見[塗鴉牆](#塗鴉牆) |
| `/shop` | 點數商店，以連結分頁切換：首頁（外觀補給為主的精選）、外觀補給（`/shop/draws`）、外觀、冰炫風、賺點數（`?view=`）；會員一直看得到右上角懸浮的「我的點數」。見[點數商店與外觀](#點數商店與外觀) |
| `/ice-creams` | 冰炫風成長史冊（只給會員）：一支冰炫風一張卡片，點了以彈窗顯示它的一生 |
| `/matches` | CS2 內戰場次列表；能建立場次的會員看到「建立場次」 |
| `/matches/new` | 建立場次（標題、選填的遊戲類派對） |
| `/matches/[id]` | 場次頁：報名、邀請好友、比賽室（名單或兩隊、Ban 圖、伺服器與比分）、賽後成績表、建立者的管理區。見[內戰場次](#內戰場次) |
| `/games/cs2` | CS2 的「排行與戰績」：評分天梯與最近的比賽結果（公開） |
| `/games/cs2/queue` | 排隊配對：組小隊、邀請好友、開始排隊、成局時接受或拒絕。見[排隊配對](#排隊配對) |
| `/games/assetto-corsa` | 賽車賽事列表（依階段分組，有賽道照片的列以照片為底）；能開設賽事的會員看到「開設賽事」 |
| `/games/assetto-corsa/new` | 開設賽事：設定檔（右側即時預覽規則與車種）、伺服器（下方列出已排的時段）、標題、計時賽的開始與結束、所屬派對 |
| `/games/assetto-corsa/events/[id]` | 賽事頁：依階段排版（報名中、進行中、已結束），報名挑車與車漆、準備清單（安裝檔、賽道與車種下載，連結只給會員）、加入伺服器、各節成績或計時成績、主辦人的管理區；每 3 秒自動更新直到結束。見[賽車](#賽車) |
| `/games/assetto-corsa/championships`、`…/[id]` | 賽車盃賽：各站、車手排名與各站積分表 |
| `/games/assetto-corsa/tracks`、`…/[id]` | 計時排行：有圈速的賽道，以及單一賽道依車種或車手篩選的排行 |
| `/games/assetto-corsa/profiles`、`…/new`、`…/[id]` | 賽車設定檔（只給有權限的會員）：共用與自己的私人設定檔、從範本或 ini 匯入建立、編輯、複製、刪除。舊網址 `/racing/profiles` 會轉址到這裡 |
| `/member` | 會員專區：上方是暱稱、登出與 Steam 帳號列（依權限另有「建立內戰場次」「賽車設定檔」「開設賽事」），下方以分頁切換（`?tab=`）：個人資料（預設，含裝備中的稱號與頭盔頭像）、參加的活動、內戰場次、我的最佳圈、投稿影片、點數、冰炫風、收藏。條款改版需要重新同意時，只顯示同意區塊。未登入時說明如何成為會員 |
| `/member/friends/[memberId]` | 好友資料頁：暱稱、會員編號、Discord ID、Steam 名稱、內戰分數、手上的冰炫風、最佳圈、頭盔頭像，以及自己的備註表單（只有自己看得到） |
| `/member/login` | 會員登入、以 Steam 登入會員、申請重設密碼 |
| `/member/register` | 會員註冊（需勾選同意使用條款與隱私權政策；註冊後需由管理員開通） |
| `/member/password` | 透過信件中的一次性連結設定密碼（輸入兩次） |
| `/player` | 訪客玩家頁（以 Steam 登入、沒有會員帳號）：暱稱、Steam 帳號、評分紀錄與登出 |

Route Handler（只處理請求，不是頁面）：

| 路徑 | 用途 |
| --- | --- |
| `/steam/login`、`/steam/callback` | Steam 登入，見[Steam 登入](#steam-登入) |
| `/member/videos/upload` | 上傳投稿影片檔（POST），見[會員投稿影片](#會員投稿影片) |
| `/matches/[id]/demo` | 下載內戰 demo（帶會員或訪客的權杖向後端取檔，串流轉給瀏覽器） |
| `/games/cs2/queue/status` | 排隊狀態浮動提示的輪詢（轉送會員 cookie，`no-store`） |

隱私權政策與使用條款沒有獨立頁面，是每頁都有的彈出視窗，見[法律條款](#法律條款)。

## 專案結構

```
src/
├── app/                  # 路由：頁面組成與資料抓取
│   ├── _sections/        # 首頁各區塊（部分與 /about 共用）
│   ├── member/actions.ts # 會員相關的 Server Actions
│   ├── matches/actions.ts# 內戰場次的 Server Actions
│   ├── player/actions.ts # 訪客玩家的 Server Actions
│   ├── games/cs2/queue/actions.ts           # 排隊的 Server Actions
│   ├── games/assetto-corsa/actions.ts       # 賽車賽事的 Server Actions
│   ├── games/assetto-corsa/profiles/actions.ts # 賽車設定檔的 Server Actions
│   └── steam/  member/videos/upload/  matches/[id]/demo/  games/cs2/queue/status/  # Route Handler
├── components/
│   ├── brand/            # 設計系統元件（Section、Heading、BrandName、Placeholder、PopoverDialog、InfoDialog…）
│   ├── ui/               # shadcn/ui 元件（button、badge 有客製，不要用 CLI 覆蓋）
│   ├── layout/           # Header、Footer、行動版選單、導覽項目（nav-items.ts）
│   ├── friends/          # 好友側欄
│   ├── queue/            # 排隊頁的即時更新與每頁的排隊狀態提示
│   ├── racing/           # 賽車：車手列、規則表、設定檔表單、賽事表單、準備清單…
│   ├── cosmetics/        # 外觀的畫法（稱號、玩家框、集點卡、頭盔、杯子）
│   └── about/  clips/  contact/  games/  guide/  ice-cream/  legal/  legends/  match/  member/  news/  party/  player/  shop/  video/
├── hooks/                # 自訂 hook（use-countdown、use-hydrated）
├── lib/                  # 後端存取：public-content-client.ts（公開內容）、member-session.ts（會員）、
│                         # player-session.ts 與 player-actor.ts（訪客與內戰身分）、steam-login.ts、
│                         # forwarded-for.ts（轉送訪客 IP）、youtube-iframe-api.ts
├── types/                # API 回應型別
└── utils/                # 純函式（含測試）
scripts/check-content.mjs # check:content 的實作
public/brand/             # 網站 logo
```

## 資料抓取

- 所有公開內容都透過 `src/lib/public-content-client.ts` 取得，會員資料透過 `src/lib/member-session.ts`。
  - 每個請求只呼叫後端一次（`React.cache`），也不會預先產生頁面，所以後台改的內容會立刻生效。
  - 後端回 404 時頁面顯示「找不到」（真正的 HTTP 404），其他錯誤則交給 `error.tsx`。
  - 派對、場次與賽車的公開讀取會帶上會員的權杖（如果有），讓會員看到會員限定的內容。
- **轉送訪客 IP**：後端以訪客 IP 限制請求次數，但頁面與會員表單都是由前台伺服器代為呼叫後端。所以 `public-content-client.ts` 和 `member-session.ts` 的 `memberFetch` 都會把收到的 `X-Forwarded-For` 轉給後端（`src/lib/forwarded-for.ts`）。前台本身不做任何限流判斷。
- 專案刻意不放 `loading.tsx`：串流的載入畫面要靠 JavaScript 才會換成內容，關閉 JavaScript 的訪客會一直停在載入畫面，`notFound()` 也會變成回 200。

## 會員 session

- 會員的 JWT 只存在 httpOnly cookie `xpa_member`，瀏覽器的 JavaScript 讀不到，也不會直接呼叫會員 API，所以後端的 CORS 不需要額外設定。
- 所有寫入（登入、註冊、設定密碼、修改資料、同意條款、報名、投稿、好友、簽到、冰炫風、購買外觀、排隊、賽車…）都是 Server Action，只負責把請求轉給後端，再回傳後端的訊息與欄位錯誤。後端回 401 時清掉 cookie 並導回登入頁，回 428（需要重新同意條款）時導向 `/member`，回 429 時顯示後端的等待訊息。
- 表單都用 `<form action>` 搭配 `useActionState`，**不開 JavaScript 也能運作**。Server Action 一律在伺服器元件裡 `.bind` 好再傳給客戶端元件（`src/app/server-action-binding.test.ts` 會檢查），在客戶端元件裡 bind 會讓不開 JavaScript 的送出卡住。
- 密碼欄位（`PasswordField`）右側有「顯示密碼」切換按鈕，頁面 hydration 後才出現。
- **根 layout 讀的會員資料**（都不會丟錯，未登入或失敗時當作沒有）：待處理數量（Member 旁顯示冰炫風的數量，好友側欄的把手顯示好友邀請與場次邀請的數量）、最新消息的未讀數與登入提醒、好友側欄的內容、排隊狀態。數字對輔助科技隱藏，另有「N 件待處理」的文字。

## 好友側欄

好友功能全部在每頁都有的右側側欄（`components/friends/`），會員專區沒有好友分頁。

- 右側邊緣中間的「好友」把手打開側欄（HTML Popover，不開 JavaScript 也能開關），內容依序是內戰場次邀請、收到的好友邀請、好友清單（暱稱連到好友資料頁，旁邊是自己寫的備註；刪除前先確認）、加好友（自己的會員編號與輸入對方編號的表單）、送出的好友邀請。
- 送出表單後重新整理 layout，側欄保持開啟並顯示結果；換頁時自動關閉。
- 其他地方需要好友時（新手任務的「去完成」、場次頁沒有好友時）用 `OpenFriendsButton` 直接打開側欄。

## Steam 登入

- 參加內戰需要經 Steam 驗證的 SteamID。會員在會員頁「綁定 Steam」（先輸入目前的密碼）；沒有帳號的朋友在 `/member/login` 或 `/player` 按「以 Steam 登入」成為**訪客玩家**。已綁定 Steam 的會員可以在 `/member/login` 按「以 Steam 登入會員」（`intent=member`）直接登入會員；失敗時導回 `/member/login?steam=<代碼>&via=member`，錯誤顯示在會員登入區。
- 流程（`src/lib/steam-login.ts`）：連結指向 `GET /steam/login?intent=guest|member|link`，它產生隨機 state、寫進 10 分鐘的 httpOnly cookie `xpa_steam_state`，再導向 Steam；Steam 導回 `GET /steam/callback`，state 必須和 cookie 相同才把 `openid.*` 參數轉給後端，**由後端向 Steam 驗證**。前台不判斷是誰，也不接受任何直接傳來的 SteamID。
- **綁定前確認密碼**：`SteamLinkForm` 先把密碼送給後端換一張 10 分鐘的綁定憑證，存在 httpOnly cookie `xpa_steam_link`（路徑 `/steam`），回呼時讀出並刪除；沒有憑證時導回 `/member?steam=reauth-required`。
- 網址：送給 Steam 的回傳網址以 `X-Forwarded-Proto`／`X-Forwarded-Host`（nginx 會帶）組成；它必須等於後端的 `MEMBER_PORTAL_URL`，否則後端拒絕。
- 連結用一般 `<a>`（`SteamLoginLink`），不能用 `next/link`：用戶端導覽無法跟著導向到其他網站。
- 訪客的權杖存在另一個 httpOnly cookie `xpa_player`（`src/lib/player-session.ts`），和會員的 `xpa_member` 分開。失敗時導回原頁並帶 `?steam=<代碼>`，頁面依代碼顯示說明（`STEAM_ERROR_TEXT`），不會顯示網址帶來的任意文字。

## 內戰場次

- 頁面都是伺服器元件，所有操作是 Server Action（`src/app/matches/actions.ts`），只把請求轉給後端並顯示後端的訊息；誰能做什麼由後端決定。
- **身分**（`src/lib/player-actor.ts`）：有會員 cookie 時以會員身分（綁定的 Steam 帳號就是他的玩家），否則以 Steam 訪客的 `xpa_player`。後端回 401 時清掉那個 cookie：訪客導回 `/player`，會員導回 `/member/login`。
- **看得到什麼**：評分、評分變動、比分與數據對所有人公開；已登入的人另外看到自己的報名與小隊邀請碼，參賽者與管理者在可以加入時看到連線方式（`steam://connect/…`）與「下載 demo」。
- **比賽室**（`components/match/match-room.tsx`）：隊伍確認前是依小隊分組的名單（分隊中時所有人都看得到候選）；確認後是「A 隊｜舞台｜B 隊」三欄（窄螢幕舞台在最上面），舞台依狀態顯示分差、Ban 圖、伺服器與比分。每位玩家帶裝備中的稱號、玩家框與比賽室展示的冰炫風。整個比賽室每 3 秒自動更新（`MatchAutoRefresh`，分頁不在前景時暫停），直到完成或取消。
- **Ban 圖**（`components/match/veto-panel.tsx`）：地圖卡片圍繞著雙方各地圖勝場的雷達圖（寬度不夠時改為雷達在上、卡片兩欄），輪到的隊長每張地圖有一個「Ban」按鈕；倒數到 0 顯示「時間到，即將隨機 Ban」，後端幾秒內替那隊隨機 Ban。
- **賽後成績表**（`components/match/match-scoreboard.tsx`）：完成後在比賽室下方，每隊一張表，SWING 在最前並依數值上色，每隊各自依欄位排序（排序放在網址上，不開 JavaScript 也能用）。
- **管理區**（建立這場的會員）：依狀態顯示鎖定名單、從派對帶入、產生分隊並選候選（點整張候選卡片，不開 JavaScript 也能用）、確認分隊（A／B 切換、隊長、隊名）、開始 Ban 圖與代為 Ban、選伺服器開打、手動比分、不記比分、改標題、退回分隊、解除鎖定、取消。移出、解除鎖定、取消等要先勾選確認（沒有 JavaScript 就沒有對話框）。旁邊的「怎麼管理？」開啟使用手冊。
- **排隊場次**：自動推進中時管理區顯示「系統自動進行中」；隊長可以把隊長轉交給隊友或隨機。

## 排隊配對

- `/games/cs2/queue`：能不能排隊由後端決定（沒綁定 Steam 時連到會員頁）。依序顯示進行中的排隊場次、伺服器維修中的提示、成局（每個人的接受狀態、倒數、接受／拒絕）、自己的小隊（隊長可移出成員、開始或離開排隊）、收到的邀請與瀏覽器通知的開關。訪客只看到排隊人數。
- 排隊中或有成局時每 3 秒更新；新的成局會發出提示音、瀏覽器通知（允許時）並讓分頁標題閃爍（偏好減少動態時改為固定前綴）。
- **每頁的排隊提示**（`components/queue/queue-indicator.tsx`）：排隊中、找到對戰或對戰已成立時，左下角浮動顯示狀態與時間，每 5 秒經 `/games/cs2/queue/status` 更新，在排隊頁本身不顯示。

## 賽車

- **賽事頁**（`/games/assetto-corsa/events/[id]`）依階段排版（`utils/race-event.ts` 的 `eventPhase()`）：報名中先是報名名單與報名表單（彈窗裡每台車一張卡片，挑車與車漆，額滿的停用），計時賽是開放時間與倒數；進行中先是加入伺服器（`acmanager://` 連結、位址、密碼），再是目前的成績；結束後先是成績，規則與名單收合。準備清單列出安裝檔、賽道與每台車的下載連結（未登入顯示「登入會員後即可下載」，原廠內容不用下載）。屬於派對的賽事要先報名派對。
- **車手列**（`components/racing/driver-row.tsx`）：報名名單、各節成績、計時成績、未出賽、計時排行與盃賽排名都用同一種列，帶名次（前三名獎盃）、頭盔、暱稱、稱號與玩家框；寬的時候各欄對齊，窄的時候數值換到第二行，不會橫向捲動。
- **設定檔**：表單（`components/racing/`）全部是一般欄位，不開 JavaScript 也能送出；每台車一張卡片（縮圖、台數上限、加重、進氣、可用的車漆），寬螢幕左側有目錄與儲存按鈕。新增頁可從範本開始，或上傳 `server_cfg.ini`／`entry_list.ini` 匯入成草稿。

## 點數商店與外觀

- **分頁**（`utils/shop-views.ts`、`components/shop/shop-tabs.tsx`）：沒有 `view` 是首頁，`?view=looks`／`ice-creams`／`earn` 是外觀、冰炫風、賺點數；外觀補給是獨立的 `/shop/draws`，顯示同一列分頁。只帶 `category`、`owned` 或 `base` 的舊網址開啟外觀分頁。分頁列固定在畫面上方，`globals.css` 的 `--shop-tabs-space` 讓錨點與鍵盤焦點不被它遮住。
- **首頁**（`components/shop/shop-home.tsx`）：主打獎池與最多三個其他獎池（`fetchDrawPools()`，讀不到時略過；沒有開放中的改列預告）、賺點數窄列、限時與限量、各類外觀一排、冰炫風。放哪些商品由後端的 `home` 決定，前台只依參照找卡片。三個區塊沿用 `shelf-tasks`、`shelf-cosmetics`、`shelf-ice-creams` 作為 id，因為已發布的消息可能連到 `/shop#shelf-tasks`，而 `#` 後面的部分無法轉址。
- **賺點數**：已領取的項目留在清單原位、以 CSS 收起（`.task-shelf`），勾選「顯示已領取的 N 項」才列出；剛領取的那張會留著，因為移到別的清單會讓表單重建、「已領取 N 點」消失。
- **貨架**：冰炫風（限定期、建立冰炫風）、點數任務（限時領點、每日簽到、連續簽到活動、新手任務）、外觀。所有商品都是同樣的卡片（`components/shop/product-card.tsx`），以 subgrid 讓同一列的圖片、文字與按鈕對齊。
- **外觀分頁**：依「全部｜商品專區｜種類（稱號、玩家框、集點卡、頭盔、冰炫風杯、頭像）」分頁（`?category=`），會員可隱藏已擁有的；分段可以收合。限量商品顯示剩餘份數，預告的商品顯示開賣時間，升級鏈合成一張可切換等級的卡片，有配色的商品可在卡片上預覽每一組配色。購買前一律二次確認。
- **外觀的畫法**（`components/cosmetics/`）：後端只給樣板與參數，顏色一律透過 `skinVars()` 變成 CSS 自訂屬性（不是 `#rrggbb` 的值會被丟掉），不認得的樣板顯示預設外觀。稱號出現在暱稱旁（傳奇榜、比賽室、好友、參加者名單、車手列），玩家框框住比賽室與車手列的一列，集點卡外觀套在點數分頁的集點卡，頭盔是會員頁與好友頁的頭像及車手列的圖示，杯子畫在冰炫風上。
- **收藏分頁**（`/member?tab=cosmetics`）：依種類列出擁有的外觀，裝備或卸下、購買與切換配色，以及杯子庫存。

## 精彩片段

- `/clips`（`fetchClips()`）只給已開通的會員，其他人只看到登入提示。遊戲篩選、排序與分頁都是連結。
- 每部影片一張卡片：YouTube 影片先顯示縮圖，按下才載入不追蹤的播放器（避免同一 IP 載入太多嵌入被 YouTube 要求登入）；上傳的影片用原生播放器。按讚與按爛是同一個表單的兩個按鈕（`aria-pressed`），檢舉以彈窗選分類並填說明；暫停或沒有權限時按鈕停用並說明原因。

## 塗鴉牆

- 三個頁面都只給已開通的會員，其他人只看到說明與登入連結；標題與連結預覽是固定文字，不含留言內容。
- 分類、排序、頁數與要引用的回覆（`?quote=`）都在網址，表單是 Server Action（`app/wall/actions.ts`），不開 JavaScript 也能用。被拒絕時保留輸入的文字。
- 作者一律由 `components/wall/wall-labels.tsx` 的 `WallAuthorLine` 顯示：具名用 `PlayerIdentity`，匿名只有後端給的稱呼。熱度、原 PO、能不能公開暱稱都由後端決定。
- 檢舉彈窗 `components/report/report-dialog.tsx` 與精彩片段共用。
- **寫一則**是電競風的便條（`globals.css` 的 `.sticky-note`）：深色切角面板、警示斜紋與橫線書寫區。重點色 `--note-accent` 由選中的分類決定，閒聊紅色、許願金色。
- **泡泡檢視**（`components/wall/bubbles/`）是 `/wall` 與貢獻牆的預設，`?view=list` 是清單，兩者同一頁 30 則：
  - 伺服器以 `flex-wrap` 排出全部泡泡（尺寸由 `bubble-layout.ts` 算成容器單位，任何舞台大小都放得下），停用 JavaScript 時就是這個樣子。水合後 `BubbleController` 從原位開始只改 `transform`；模擬（`bubble-physics.ts`）與拖曳判斷（`bubble-drag.ts`）是純函式。
  - 舞台畫成電競風的浴室（`bathtub.tsx`：六角格牆、有 LED 燈條與 XPA 標誌的浴缸、打光的泡沫、戴耳機的小鴨，靜止、`aria-hidden`、不接收點擊），泡泡是肥皂泡泡的樣子。顏色都是 `globals.css` 的 `--xpa-bath-*` 與 `--xpa-soap-*`；改亮時要重新量泡泡裡文字的對比。
  - 分頁在背景、舞台離開畫面、開著留言、暫停漂浮（`lib/wall-drift-setting.ts`，存在 `localStorage`）、減少動態效果或裝置跟不上時都不漂浮。
  - `?post=` 打開留言面板，內容與 `/wall/[id]` 共用 `components/wall/wall-thread.tsx`；寬度 1024px 以上蓋在舞台右側，較窄時接在舞台下方。
  - 手機一次 10 顆：「換一批」先輪完同一頁的三組，再到下一頁。
  - `.bubble-link` 要明寫 `text-decoration: none`：基底樣式的 `inherit` 會讓瀏覽器每格重算整顆泡泡，越跑越慢。

## 會員投稿影片

- 位置：會員頁的「投稿影片」分頁（`/member?tab=videos`）。角色沒有「可投稿影片」權限或投稿暫停時只顯示說明與投稿紀錄；被下架的投稿顯示「已下架」與原因。
- Leetify 引導：「影片來源」同一列右側的「從 Leetify 找片段」以彈出視窗說明步驟；已綁定 Steam 時直接連到自己的 Leetify 個人頁。只是連結，網站不呼叫 Leetify。
- **YouTube 連結**：和其他會員表單一樣是 Server Action，不開 JavaScript 也能送出。
- **上傳影片檔**：Server Action 無法顯示上傳進度，所以表單用 `XMLHttpRequest` 送到同網域的 Route Handler `POST /member/videos/upload`，再由它轉送給後端。這個表單需要 JavaScript，頁面上有說明。
  - Route Handler 沒有 Server Action 內建的來源檢查，所以自己比對 `Origin` 與 `Host`（或 nginx 帶的 `X-Forwarded-Host`），不同就回 403。
  - 轉送用 `node:http` 加 `stream.pipeline`，記憶體不會隨檔案變大。**不要改用 `fetch(..., { duplex: 'half' })`**：實測它不等後端，300 MB 的上傳會讓前台伺服器多占約 330 MB 記憶體。
  - **不要新增 `proxy.ts`**（舊稱 middleware）：有它時 Next 會把請求內容整個緩衝在記憶體，而且上限 10 MB，上傳會失敗。
- 送出前會先檢查副檔名（MP4／WebM）與大小（500 MB），並依後端回傳的 `uploadsLeftToday` 停用上傳；最後一律以後端判斷為準。
- **其他遊戲**：遊戲選單最後一項是「其他（自行輸入）」，選了才顯示「遊戲名稱」欄位（CSS `:has`，不開 JavaScript 也能用）。
- **權利確認**：兩種投稿表單都有必勾的「我擁有這部影片的權利，並同意公開與上傳」。

## 法律條款

- 隱私權政策與使用條款由後台編輯，**沒有 `/privacy`、`/terms` 頁面**。根版型抓這兩份文件（失敗時當作 `null`），在頁尾之後放兩個 `LegalDialog`（`components/legal/`）。
- 視窗用 HTML Popover API：`<div popover="auto" role="dialog">`，開啟按鈕是 `<button popoverTarget>`，所以**不開 JavaScript 也能開關**。開啟的地方：頁尾的 `LegalLinks`，以及註冊與投稿勾選框文字裡的 `LegalDialogButton`。
- 內文是純文字，由 `PlainText`（`components/brand/plain-text.tsx`，也用在最新消息、使用手冊與派對描述）排版：空行分隔段落，`# ` 開頭是小標，`- ` 開頭成為清單；不解析 HTML。還沒發布時顯示 `Placeholder`，`check:content` 會列出。
- **重新同意**：條款改版要求重新同意時，會員頁以 `LegalConsentPanel` 取代分頁，每份文件列出與自己上次同意版本的差異（後端算好的，`<del>`／`<ins>` 加上可見的 −／+）與最新全文的連結，勾選後送出。同意前，後端對會員的所有寫入回 `428`，前台一律導向 `/member`。

## 設計系統

完整規格見 [openspec/specs/visual-design-system](https://github.com/xpa-projects/xenophobia-portal/blob/main/openspec/specs/visual-design-system/spec.md)。開發時最常用到的規則：

- **合併 class**：一律用 `@/lib/utils` 的 `cn()`。它用 `createCn` 把自訂字級（`text-display`、`text-h1`…`text-label`）登記為字級，否則 tailwind-merge 會把它們當成顏色而丟掉。新增字級 token 時要一起加到 `TEXT_SIZES`。
- **顏色**：一律使用 `src/app/globals.css` 定義的 token（`ink`、`surface`、`line`、`signal`、`cta`…），不寫死色碼；唯一的例外是後台設定、經後端檢查過對比的外觀顏色（只以 CSS 自訂屬性進入頁面）。網站只有深色模式。
- **版面**：用 `Section`、`Container`、`EditorialGrid` 排版，標題用 `Heading`，團隊名稱一律用 `BrandName`。清單用細線分隔的列，不用卡片格；商店、冰炫風、精彩片段與成績表是刻意的例外。
- **橫向捲動區**（成績表、天梯、分頁列）除了 `overflow-x-auto` 也要 `relative`，否則裡面的 `sr-only` 文字會把整頁撐寬（手機上會整頁縮小）。
- **缺內容**：還沒有內容的地方放 `Placeholder`，不要自己編寫文案，並登記到 `placeholder-registry.ts` 或 `check-content.mjs`。
- **對話框**：用 `PopoverDialog`／`InfoDialog`／`ConfirmDialog`（HTML Popover，不開 JavaScript 也能開關）。
- **動態**：只用 CSS，全部包在 `prefers-reduced-motion: no-preference` 裡；保留清楚的焦點框。品牌特效（捲動橫移大字、逐字點亮、圖片遮罩揭示、清單列滑入、游標聚光、按鈕光澤、亂碼解讀標籤、集點卡蓋章）都在 `globals.css` 最後的「Brand effects」一節，偏好減少動態、不支援捲動驅動動畫或沒有 JavaScript 時退回靜態的最終樣子。
- **首頁 Header**（`.site-header`）：在 Hero 上隱藏，Hero 捲出時固定在頂端淡入；鍵盤焦點進入時立即顯示；用滑鼠時移到頂端就由上往下展開。
- **遊戲輪播**（`GameCarousel`）：一個遊戲一個面板，一次展開一個（第一個在伺服器 HTML 就已展開）。展開的遊戲依後端挑選的順序播一輪精選影片；YouTube 影片先是縮圖（`YouTubeFacade`），訪客按下播放後該遊戲的 YouTube 影片才直接載入並有聲播放。日後若加上 CSP，`script-src` 需要允許 `https://www.youtube.com`。
- **狀態標示**：狀態、形式、分類不能只靠顏色區分，一定要有文字標籤與圖示。
- **圖示**：一律使用 lucide 的細線條圖示，例外是品牌標誌（社群連結、Steam，取自 Simple Icons）、手繪的冰炫風杯（`IceCreamIcon`）與頭盔（`HelmetIcon`）。圖示跟著文字的顏色，搭配文字時加上 `aria-hidden`，名稱以文字為準。

## 部署注意

- `NEXT_PUBLIC_BACKEND_URL` 必須是訪客瀏覽器連得到的公開位址；圖片和影片由瀏覽器直接向後端讀取。它在 `npm run build` 時就會寫進程式，改了之後要重新建置。
- 正式環境要使用 HTTPS，會員 cookie 才能帶上 `Secure`。
- nginx 要讓 `/member/videos/upload` 收 500 MB 的請求並關閉請求緩衝（[deploy/](https://github.com/xpa-projects/xenophobia-portal/blob/main/deploy/README.md) 的設定已包含），其他路徑維持預設的 1 MB。
- **前台只能經由 nginx 對外**：Next 會保留訪客自己帶來的 `X-Forwarded-For`，只有 nginx 設定的位址可信。前台伺服器的位址也要列在後端的 `TRUST_PROXY` 中。用根目錄 [deploy/](https://github.com/xpa-projects/xenophobia-portal/blob/main/deploy/README.md) 的 Docker compose 部署時已設定好；其他部署方式見 [docs/deploy](https://github.com/xpa-projects/xenophobia-portal/blob/main/docs/deploy/README.md)。

## 以容器執行

正式環境用根目錄 [deploy/](https://github.com/xpa-projects/xenophobia-portal/blob/main/deploy/README.md) 的 Docker compose 執行整套服務，這裡只說明前台映像。

- **standalone**：`next.config.ts` 設定了 `output: "standalone"`。`Dockerfile` 只把 `.next/standalone`、`.next/static` 與 `public` 放進映像，以 `node` 使用者執行 `node server.js`（3000 埠）。本機的 `npm run dev` 不受影響。
- **建置參數 `NEXT_PUBLIC_BACKEND_URL`（必填）**：瀏覽器連得到的後端網址，用來組出圖片與影片網址，在建置時寫入。改了要重新建置。
- **建置參數 `DEPLOYMENT_ID`（選填）**：部署代號，設定成 `next.config.ts` 的 `deploymentId`。換版腳本（`deploy/scripts/update.sh`）會帶入前台的 commit。換版後，使用者在舊版開著的頁面點連結或送出表單時，會整頁重新載入新版，不會出現找不到舊程式檔或 Server Action 的錯誤。
- **執行時的 `BACKEND_URL`**：前台伺服器呼叫後端的內部網址，例如 `http://backend:3001`。
- **`.env*` 不會進入映像**（見 `.dockerignore`）。
- **單獨建置**：`docker build --build-arg NEXT_PUBLIC_BACKEND_URL=https://api.example.com -t xpa-frontend .`

## 相關文件

- [根目錄 README](https://github.com/xpa-projects/xenophobia-portal/blob/main/README.md)：整套系統的啟動方式與文件索引
- [後端 README](https://github.com/xpa-projects/xenophobia-backend/blob/main/README.md)：API 與環境設定
- [openspec/specs/](https://github.com/xpa-projects/xenophobia-portal/tree/main/openspec/specs/)：系統行為規格（以此為準）
- [CLAUDE.md](https://github.com/xpa-projects/xenophobia-portal/blob/main/CLAUDE.md)：給開發者的實作細節與慣例
