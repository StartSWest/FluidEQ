/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Dictionary } from '../en';

const termsNotice = {
  'termsNotice.title': '條款已更改',
  'termsNotice.read': '閱讀條款',
  'termsNotice.gotIt': '明白了',
  'termsNotice.change.2':
    '由於付款服務 Buy Me a Coffee 的要求，建立帳戶的最低年齡已從 16 歲提高至 18 歲。',
  'termsNotice.change.3':
    '您在工作室中製作的場景始終屬於您自己：透過檔案共享一個場景可以讓其他成員播放，按讚即可為您贏得排行榜積分。',
  'termsNotice.change.4':
    '視覺化工具，新的相簿：您在其中發布的場景會向 Plus 會員顯示，直到您取消釋出為止，並且條款列出了瀏覽、新增和報告傳送的內容。',
  'termsNotice.change.5':
    'Plus 現在可以按年付費，也可以按月付費，並且會員資格會在您付費的任何期限結束時續訂。現在，任何登入的人都可以看到您在視覺化工具中發布的場景，他們可以觀看該場景播放幾秒鐘；只有 Plus 會員才能完整播放並新增它。 Plus 一次最多可在 5 臺電腦上執行，排行榜會匯總電腦的聆聽情況，而不會讓時間過得比時鐘快。',
  'termsNotice.change.6':
    '這些條款現在還涵蓋免費帳戶可以嘗試的內容 - FluidEQ 的示例場景，而不是會員場景 - 報告和刪除、共享限制、對 FluidEQ 場景副本的檢查、版本說明、Plus 的禮物以及 FluidEQ 連線的所有其他位置。',
  'termsNotice.change.7':
    '排行榜現在僅對具有 Plus 的帳戶進行排名，報告問題還可以向 FluidEQ 的製造者開啟私人電子郵件。',
  'termsNotice.change.8':
    '十四天的退款被撤回。取消後，Plus 仍可在您付費的期限結束前繼續使用，且不再收取任何費用。',
  'termsNotice.change.9':
    '現在，FluidEQ 的製作者會在其他人看到之前閱讀 Visualizers 中發布的每個場景。 Plus 可以無需付款即可到達：新帳戶可以免費試用一次，並且透過批准的場景可以賺取一個月的時間。兩者都不會續訂，也不會收取任何費用。',
  'termsNotice.change.10':
    'FluidEQ 還可以在應用程式中宣佈新場景。新功能還可以播放 fluideq.com 上的應用程式短片，而無需任何關於您的資訊。',
  'termsNotice.change.11':
    '現在，場景將永遠屬於您：每個場景都可從在 Stripe 上支付過一次的包中獲得一個點數，並且經過確認的帳戶可在開始時免費獲得一些點數。每個場景都可以先觀看幾秒鐘。每個帳戶的工作室和發布都是免費的，您自己的場景一旦發布就可以隨處播放。 FluidEQ還可以將自己的一些場景免費提供給大家。 Plus 會員資格不再出售：已經執行的會員資格將繼續有效，直到 FluidEQ 將其會員轉為點數，並且會員新增的場景仍屬於他們。',
  'termsNotice.change.12':
    '製作者取消發布的場景，現在會留給所有取得過它的人。因違反條款而下架或刪除的場景，會把點數退還給購買者，其製作者退回這些購買帶來的收益。帳戶禁止改為暫停：被暫停的帳戶可以申請退還不久前支付的款項，並在不久後被刪除。在拒絕或下架場景時，FluidEQ 的製作者還可以在一段時間內禁止發布這個場景，或某位製作者的所有場景。',
  'termsNotice.change.13':
    'FluidEQ 現在每天一次以匿名總數統計各個音訊引擎有多少台電腦在使用：只傳送引擎名稱，不含任何將它與您、您的帳戶或您的電腦連結起來的資訊。',
  'termsNotice.change.14': '新帳戶現在開始時可免費獲得 1 個點數，而不是 3 個。',
  'termsNotice.change.15':
    'Plus 現在是按月或按年的訂閱，在有效期間可在 FluidEQ 和 FluidWallpapers 中播放「場景」裡的所有場景。Plus 結束後，您只透過 Plus 擁有的場景會停止播放，其下載內容會被刪除；您用點數取得的場景永遠屬於您。您以連結分享的預設會保存在 FluidEQ 的服務中，以便連結能開啟；每個帳戶每天的場景下載會被計數，以執行限額。',
  'termsNotice.change.16':
    '從未擁有過 Plus 的帳戶可能獲得一次免費試用：七天，不需要信用卡，除非您開通 Plus，否則到期直接結束。它絕不收費。',
  'termsNotice.change.17':
    'FluidEQ 不再設定桌面背景，因此不會在您的電腦上記住任何桌面背景。桌布在 FluidWallpapers 裡，使用同一個帳戶。',
  'termsNotice.change.18':
    '商店以點數販售 FluidEQ 的外觀，例如 DSP 外觀和視窗主題。外觀絕不會改變您聽到的聲音，FluidEQ 以前已有的一切仍然免費。每個外觀也可能在其標示的日期加入 Plus，視窗主題的外觀隨主題一起加入。外觀可以在發布日期之前取得，並在當天送達；如果在那之前下架，點數會退還。',
  'termsNotice.change.19':
    '「用人工智慧調音」已列入會離開你電腦的內容：你登入的 AI 助手會收到關於你音樂的數字和你請它調音的對象名稱，從不收到音訊。',
  'termsNotice.change.20':
    'FluidEQ 的服務現在會與您的帳戶一起保存您使用哪些外觀、何時換上以及換上多少次，還有您在應用程式的哪個位置開始每次購買或免費試用；只有 FluidEQ 的作者能看到。商店還會以匿名的每日總數統計每個外觀和場景被開啟、預覽或進入「購買」或「開通 Plus」的次數。您播放什麼、搜尋什麼以及使用 FluidEQ 多久，從不會被保存。',
} satisfies Partial<Dictionary>;

export default termsNotice;
