/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const termsNotice = {
  'termsNotice.title': '條款已變更',
  'termsNotice.read': '閱讀條款',
  'termsNotice.gotIt': '知道了',
  'termsNotice.change.2':
    '由於付款服務 Buy Me a Coffee 的要求，建立帳戶的最低年齡已從 16 歲提高至 18 歲。',
  'termsNotice.change.3':
    '你在工作室中製作的場景始終屬於你：以檔案分享後，其他會員就能播放，獲得的讚會為你累積排行榜積分。',
  'termsNotice.change.4':
    '新的畫廊 Visualizers：你在那裡發布的場景會向 Plus 會員顯示，直到你取消發布為止；條款列出了瀏覽、新增和檢舉時會傳送的內容。',
  'termsNotice.change.5':
    'Plus 現在可以按月或按年付費，會員資格會在你所付費的期限結束時續訂。你在 Visualizers 發布的場景，現在任何登入的人都能看到，並可觀看幾秒鐘的播放；只有 Plus 會員能完整播放並加入它。Plus 最多可同時在 5 台電腦上使用，排行榜會加總你各台電腦的聆聽時間，但一天的累計不會超過實際經過的時間。',
  'termsNotice.change.6':
    '條款現在還涵蓋免費帳戶可以試用的內容（FluidEQ 的範例場景，而非會員的場景）、檢舉與下架、分享限制、是否抄襲 FluidEQ 場景的檢查、版本說明、贈送 Plus，以及 FluidEQ 會連線的其他所有地方。',
  'termsNotice.change.7':
    '排行榜現在只會在帳戶擁有 Plus 期間為其排名；「報告問題」也可以開啟一封寫給 FluidEQ 製作者的私人電子郵件。',
  'termsNotice.change.8':
    '十四天退款已取消。取消訂閱後，Plus 仍會保留到你所付費的期限結束，且不會再收取任何費用。',
  'termsNotice.change.9':
    '現在，在 Visualizers 發布的每個場景，都會先由 FluidEQ 的製作者審閱，其他人才能看到。Plus 也可以不經付款取得：新帳戶可使用一次的免費試用，以及場景通過審核後獲得的一個月。兩者都不會續訂，也不會收取任何費用。',
  'termsNotice.change.10':
    'FluidEQ 也可以在應用程式中公告新場景。「新內容」也可以播放來自 fluideq.com 的應用程式短片，過程中不會傳送任何關於你的資訊。',
  'termsNotice.change.11':
    '場景現在永遠屬於你：每個場景一個點數，點數來自在 Stripe 一次付清的點數包，通過驗證的帳戶一開始會獲得一些免費點數。每個場景都可以先觀看幾秒鐘。工作室和發布功能對所有帳戶免費，你自己的場景發布後可在任何地方播放。FluidEQ 也可以將自己的部分場景免費提供給所有人。Plus 會員資格不再販售：目前仍有效的會員資格會繼續，直到 FluidEQ 將會員轉為點數制，屆時會員已加入的場景仍屬於他們。',
  'termsNotice.change.12':
    '製作者取消發布的場景，現在會留給所有取得過它的人。因違反條款而下架或刪除的場景，會把點數退還給購買者，其製作者退回這些購買帶來的收益。帳戶禁止改為暫停：被暫停的帳戶可以申請退還不久前支付的款項，並在不久後被刪除。在拒絕或下架場景時，FluidEQ 的製作者還可以在一段時間內禁止發布這個場景，或某位製作者的所有場景。',
  'termsNotice.change.13':
    'FluidEQ 現在每天一次以匿名總數統計各個音訊引擎有多少台電腦在使用：只傳送引擎名稱，不含任何將它與你、你的帳戶或你的電腦連結起來的資訊。',
  'termsNotice.change.14': '新帳戶現在開始時可免費獲得 1 個點數，而不是 3 個。',
  'termsNotice.change.15':
    'Plus 現在是按月或按年的訂閱，在有效期間可在 FluidEQ 和 FluidWallpapers 中播放「場景」裡的所有場景。Plus 結束後，你只透過 Plus 擁有的場景會停止播放，其下載內容會被刪除；你用點數取得的場景永遠屬於你。你以連結分享的預設組會保存在 FluidEQ 的服務中，以便連結能開啟；每個帳戶每天的場景下載會被計數，以執行限額。',
  'termsNotice.change.16':
    '從未擁有過 Plus 的帳戶可能獲得一次免費試用：七天，不需要信用卡，除非你開通 Plus，否則到期直接結束。它絕不收費。',
  'termsNotice.change.17':
    'FluidEQ 不再設定桌面背景，因此不會在你的電腦上記住任何桌面背景。桌布在 FluidWallpapers 裡，使用同一個帳戶。',
  'termsNotice.change.18':
    '「Plus」分頁以點數販售 FluidEQ 的外觀，例如 DSP 外觀和視窗主題。外觀絕不會改變你聽到的聲音，FluidEQ 以前已有的一切仍然免費。每個外觀也可能在其標示的日期加入 Plus，視窗主題的外觀隨主題一起加入。外觀可以在發布日期之前取得，並在當天送達；如果在那之前下架，點數會退還。',
  'termsNotice.change.19':
    '「用人工智慧調音」已列入會離開你電腦的內容：你登入的 AI 助手會收到關於你音樂的數字和你請它調音的對象名稱，從不收到音訊。',
  'termsNotice.change.20':
    'FluidEQ 的服務現在會與你的帳戶一起保存你使用哪些外觀、何時換上以及換上多少次，還有你在應用程式的哪個位置開始每次購買或免費試用；只有 FluidEQ 的製作者能看到。「Plus」分頁還會以匿名的每日總數統計每個外觀和場景被開啟、預覽或進入「購買」或「開通 Plus」的次數。你播放什麼、搜尋什麼以及使用 FluidEQ 多久，從不會被保存。',
  'termsNotice.change.21':
    '現在可以為「Plus」分頁裡的外觀按讚了。你的讚會隨你的帳戶保存，直到你收回；所有已登入的人都能看到外觀有多少讚，但絕不會看到是誰按的。',
  'termsNotice.change.23':
    '現在可以申請接收 Plus 新內容的電子郵件：免費一週結束後最多三封，只有勾選後才會寄送，每封都有停止接收的連結。同一位 Plus 會員在任意 30 天內最多為一位作者帶來 5 點數，免費一週每人一次。條款現在也寫明了你以連結分享的遊戲設定檔、免費一週結束時你可以給出的回答，以及你登入的 AI 會收到什麼。',
} satisfies Partial<Dictionary>;

export default termsNotice;
