// 介面文字：繁體中文（zh）與英文（en）。簡體中文由 tools/build-hans.mjs 自動轉出（gen-hans.js）。
// 簡體字表（gen-hans.js）不小，只有簡體介面才載入
let HANS = null, hansP = null;
export const loadHans = () => hansP || (hansP = import('./gen-hans.js').then((m) => { HANS = m.HANS; }).catch((e) => { hansP = null; throw e; }));

export const VERSION = '1.6.0';
export const IL = 'https://interlinear-bible-bcq.pages.dev/'; // 原文對照聖經（經節視窗的按鈕連到這裏）
export const PORTAL = 'https://isaiahovercomer.github.io/';

export const STR = {
  app: ['主恢復多語言介係詞互動學習', 'Multilingual Prepositions in 3D'],
  appShort: ['介係詞 3D', 'Prepositions 3D'],
  tagline: ['用 3D 動畫看懂各種語言的介係詞', 'See the prepositions of many languages in animated 3D'],
  'tab.learn': ['學習', 'Learn'], 'tab.map': ['全圖', 'Map'], 'tab.ref': ['經節', 'Verse'], 'tab.table': ['對照', 'Compare'], 'tab.quiz': ['測驗', 'Quiz'], 'tab.more': ['更多', 'More'],
  langs: ['語言', 'Languages'],
  pickLangs: ['選擇要學習、比對的語言（可複選）', 'Choose the languages to learn and compare'],
  pickHint: ['選兩種以上，就會並排在一起對照。之後隨時可以按右上角的「語言」更改。', 'Pick two or more to see them side by side. You can change this any time with the Languages button.'],
  done: ['完成', 'Done'], all: ['全選', 'All'], clear: ['清除', 'Clear'], close: ['關閉', 'Close'],
  'preset.bible': ['中英＋聖經原文', 'zh / en + biblical'], 'preset.asia': ['東亞', 'East Asia'], 'preset.europe': ['歐洲', 'Europe'], 'preset.all': ['全部', 'All'],
  needOne: ['至少要選一種語言', 'Select at least one language'],
  // 3D 場景裏的標籤
  'l.tr': ['主體', 'figure'], 'l.lm': ['參照物', 'reference'], 'l.speaker': ['說話者', 'speaker'], 'l.listener': ['聽者', 'listener'], 'l.observer': ['觀察者', 'observer'],
  'l.event': ['事件', 'event'], 'l.time': ['時間 →', 'time →'], 'l.now': ['現在', 'now'], 'l.limit': ['期限', 'time limit'], 'l.facing': ['正面朝這邊', 'facing this way'], 'l.means': ['憑藉', 'the means'], 'l.pattern': ['樣式', 'pattern'],
  'more.theme': ['主題', 'Theme'],
  'cmp.tabLang': ['各語言對照表', 'Languages table'], 'cmp.tabCmp': ['介系詞比較', 'Compare prepositions'], 'cmp.title': ['介系詞比較', 'Compare prepositions'],
  'cmp.lead': ['把兩到四個介系詞擺在一起：圖並排，逐項標出相同和不同的地方，也看各種語言是用同一個字還是分開的字。', 'Put two to four prepositions side by side: pictures, a point-by-point list of what is the same and what differs, and whether each language uses one word or separate words.'],
  'cmp.add': ['加一個', 'Add'], 'cmp.change': ['重新選', 'Choose again'], 'cmp.remove': ['拿掉', 'Remove'], 'cmp.min': ['至少要選兩個。', 'Choose at least two.'], 'cmp.max': ['最多比四個。', 'Four at most.'], 'cmp.open': ['看這個概念的動畫', 'See this concept’s animation'],
  'cmp.same': ['相同', 'same'], 'cmp.diff': ['不同', 'different'], 'cmp.sameAt': ['相同的地方：', 'The same: '], 'cmp.diffAt': ['不同的地方：', 'Different: '], 'cmp.noDiff': ['這幾項都相同；差別在下面各語言的用字。', 'These points are all the same; the difference lies in the wording below.'],
  'cmp.h.feat': ['逐項對照', 'Point by point'], 'cmp.h.words': ['各語言怎麼說', 'How each language says it'], 'cmp.wordsHint': ['金色的字表示這種語言用同一個字表達不只一個概念；點任何一個字可以聽發音。', 'Gold words are used by that language for more than one of these concepts. Tap a word to hear it.'],
  'cmp.oneWord': ['有共用的字', 'shares a word'], 'cmp.apart': ['分開的字', 'separate words'], 'cmp.save': ['把這一頁存成圖片', 'Save this comparison as an image'], 'cmp.saved': ['比較圖', 'Comparison image'],
  'cmp.savedHint': ['按「下載」存到手機或電腦；如果按了沒反應，長按圖片也可以儲存。', 'Tap Download to keep it. If nothing happens, press and hold the image to save it.'], 'cmp.download': ['下載', 'Download'], 'cmp.share': ['分享', 'Share'],
  'cmp.pick': ['選要比較的介系詞', 'Choose prepositions to compare'], 'cmp.pickHint': ['選兩到四個（已選 {0} 個）。', 'Choose two to four ({0} chosen).'], 'cmp.fromLearn': ['把這幾個擺在一起比較', 'Compare these side by side'],
  'cmp.note': ['「逐項對照」是本站為了教學所作的整理，用來抓住大方向；實際用法仍要看上下文。', 'The point-by-point list is this site’s own teaching summary; actual usage depends on context.'],
  'ref.title': ['從經節查介系詞', 'Look up a verse'], 'ref.lead': ['選一節經文，看裏面用了哪些介系詞，以及哪些字是用介系詞作字首組成的（例如「先見」πρόγνωσις 的 πρό）。', 'Pick a verse to see its prepositions — and the words built on a prepositional prefix, such as πρό in πρόγνωσις “foreknowledge”.'],
  'ref.book': ['書卷', 'Book'], 'ref.ch': ['章', 'Chapter'], 'ref.v': ['節', 'Verse'], 'ref.ot': ['舊約', 'Old Testament'], 'ref.nt': ['新約', 'New Testament'], 'ref.ph': ['直接輸入：彼前一2、約3:16、1Pet 1:2', 'Type a reference: John 3:16, 1Pet 1:2'], 'ref.go': ['查', 'Go'],
  'ref.bad': ['看不懂這個出處，請用「彼前一2」或「約3:16」的寫法。', 'That reference was not understood. Try “John 3:16” or “1Pet 1:2”.'], 'ref.prev': ['上一節', 'Previous verse'], 'ref.next': ['下一節', 'Next verse'],
  'ref.tap': ['點有顏色的字，或點下面的小圖，上面就播放那個介系詞的動畫。', 'Tap a colored word, or a small picture below, to play that preposition’s animation.'], 'ref.items': ['這一節裏的介系詞與字首（{0}）', 'Prepositions and prefixes in this verse ({0})'],
  'ref.none': ['這一節沒有本站收錄的介系詞，也沒有用介系詞作字首的字。', 'No prepositions covered here, and no words with a prepositional prefix, in this verse.'], 'ref.prep': ['介系詞', 'preposition'], 'ref.pfx': ['字首', 'prefix'],
  'ref.rcv': ['　恢復本常譯：', ''], 'ref.root': ['字根', 'a root'], 'ref.via': ['經由', 'via'], 'ref.all': ['看這一節所有的介系詞', 'All prepositions in this verse'],
  'ref.src': ['原文與英文簡釋出自 STEPBible（CC BY 4.0）；字首的組成依 Strong 字典的字源，個別的字學者看法不一；「恢復本常譯」是整本新約統計出來最常見的譯法，不一定就是這一節的譯法，請按上面的按鈕對照經文。', 'Original text and English glosses: STEPBible (CC BY 4.0). Prefix analysis follows the etymologies in Strong’s dictionary; scholars differ on some words.'],
  'inapp.line': ['你在 LINE 裏面開啟，發音和麥克風可能不能用。', 'Opened inside LINE: sound and the microphone may not work here.'], 'inapp.other': ['你在 App 內建的瀏覽器裏，發音和麥克風可能不能用；請從選單選「以瀏覽器開啟」。', 'This is an in-app browser: sound and the microphone may not work. Choose “Open in browser” from the menu.'], 'inapp.open': ['改用瀏覽器', 'Open in browser'],
  noTTS: ['這個瀏覽器不支援發音，請改用 Chrome 或 Safari 開啟。', 'This browser cannot speak. Please open the page in Chrome or Safari.'], newVersion: ['有新版本，重新整理後生效。', 'A new version is ready — reload to use it.'],
  'chains': ['恢復本裏連用的介系詞', 'Prepositions used together'], 'chainsHint': ['同一節裏接連用了幾個介系詞，各有所指。點任何一個，就看它的動畫。', 'Several prepositions stand side by side in one verse, each with its own sense. Tap one to see its animation.'], 'openIL': ['在原文聖經打開這一節', 'Open this verse in the interlinear Bible'],
  'l.source': ['源頭', 'source'], 'l.goal': ['歸宿', 'goal'], 'l.cause': ['原因', 'cause'], 'l.base': ['根基', 'foundation'], 'l.standard': ['標準', 'standard'], 'l.excluded': ['除外', 'left out'],
  // 舞台按鈕
  'c.play': ['播放', 'Play'], 'c.pause': ['暫停', 'Pause'], 'c.speed': ['速度', 'Speed'], 'c.rotate': ['自動旋轉', 'Auto-rotate'], 'c.tags': ['顯示標示', 'Show labels'],
  'c.reset': ['重設視角', 'Reset view'], 'c.view': ['切換視角（正面／側面／俯視）', 'Switch view (front / side / top)'], 'c.shot': ['存成圖片', 'Save as image'], 'c.full': ['全螢幕', 'Fullscreen'],
  'v.iso': ['斜視', 'Angled'], 'v.front': ['正面', 'Front'], 'v.side': ['側面', 'Side'], 'v.top': ['俯視', 'Top'],
  dragHint: ['拖曳旋轉・滾輪或雙指縮放・方向鍵也可以', 'Drag to rotate · wheel or pinch to zoom · arrow keys too'],
  speak: ['發音', 'Pronounce'],
  sameAs: ['與「{0}」同一個字', 'same word as “{0}”'],
  notAttested: ['聖經裏沒有對應的介系詞', 'no matching preposition in the biblical text'],
  noSeparate: ['沒有獨立的說法', 'no separate word'],
  bibleRefs: ['聖經出處', 'In the Bible'],
  times: ['{0} 次', '{0}×'],
  insight: ['跨語言觀察', 'Across languages'],
  seeAlso: ['容易混淆，點一下對照', 'Easily confused — tap to compare'],
  prev: ['上一個', 'Previous'], next: ['下一個', 'Next'],
  langNote: ['這個語言的特色', 'How this language works'],
  'map.title': ['方位全圖', 'The whole map'],
  'map.desc': ['同一個方塊，四周同時擺出各種位置（小球）和路徑（箭頭）。可以旋轉、縮放；點任何一個字，就進入它的動畫。', 'One cube with every position (balls) and path (arrows) around it. Rotate and zoom; tap any word to open its animation.'],
  'map.lang': ['標籤語言', 'Label language'],
  'table.title': ['並排對照表', 'Side-by-side table'],
  'table.hint': ['點字聽發音；點最左欄看動畫。', 'Tap a word to hear it; tap the first column for its animation.'],
  concept: ['概念', 'Concept'],
  search: ['搜尋任何語言的字…', 'Search a word in any language…'],
  noResult: ['找不到符合的字', 'No match'],
  // 測驗
  'quiz.title': ['測驗', 'Quiz'], 'quiz.mode': ['題型', 'Mode'],
  'q.anim': ['看動畫選字', 'Animation → word'], 'q.animD': ['看 3D 動畫，選出正確的介係詞。', 'Watch the animation and choose the right word.'],
  'q.word': ['看字選動畫', 'Word → animation'], 'q.wordD': ['看一個字，從四個動畫裏選出它。', 'Read a word and pick its animation out of four.'],
  'q.cross': ['跨語言互考', 'Across languages'], 'q.crossD': ['看甲語言的字，選出乙語言裏同一個意思的字。', 'See a word in one language and choose its equivalent in another.'],
  'q.listen': ['聽音選意思', 'Listen → meaning'], 'q.listenD': ['聽發音，選出它的意思。', 'Hear a word and choose what it means.'],
  'q.speak': ['看動畫說出來', 'Animation → say it'], 'q.speakD': ['看動畫，對著麥克風說出那個字。', 'Watch the animation and say the word into the microphone.'],
  'q.point': ['在全圖上指出來', 'Point on the map'], 'q.pointD': ['看一個字，在 3D 全圖上點出它的位置。', 'Read a word and tap its place on the 3D map.'],
  'quiz.ask': ['出題語言', 'Question language'], 'quiz.ans': ['作答語言', 'Answer language'], 'quiz.cats': ['範圍', 'Scope'], 'quiz.count': ['題數', 'Questions'],
  'quiz.weak': ['常錯的題目優先出', 'Favor the ones I often miss'], 'quiz.auto': ['答完自動發音', 'Pronounce after each answer'],
  'quiz.start': ['開始測驗', 'Start'], 'quiz.next': ['下一題', 'Next'], 'quiz.finish': ['看結果', 'See result'], 'quiz.again': ['再測一次', 'Try again'], 'quiz.back': ['改設定', 'Settings'], 'quiz.quit': ['結束', 'Quit'],
  'quiz.correct': ['答對了！', 'Correct!'], 'quiz.wrong': ['再想想——正確答案是：', 'Not quite — the answer is:'],
  'quiz.score': ['答對 {0}／{1} 題', '{0} of {1} correct'], 'quiz.review': ['需要加強的（點一下去複習）', 'To review (tap to study)'], 'quiz.perfect': ['全部答對！', 'All correct!'],
  'quiz.which': ['這個動畫是哪一個字？', 'Which word matches this animation?'],
  'quiz.whichAnim': ['哪一個動畫是這個字？', 'Which animation matches this word?'],
  'quiz.whichCross': ['這個字在{0}怎麼說？', 'How do you say this in {0}?'],
  'quiz.whichListen': ['聽到的字是甚麼意思？', 'What does the word you hear mean?'],
  'quiz.replay': ['再聽一次', 'Play again'],
  'quiz.sayIt': ['用{0}說出這個動畫的字', 'Say the word for this animation in {0}'],
  'quiz.mic': ['按一下開始說', 'Tap and speak'], 'quiz.listening': ['聆聽中…', 'Listening…'], 'quiz.heard': ['聽到：', 'Heard: '],
  'quiz.noMic': ['這個瀏覽器不支援語音辨識（或這個語言不能辨識），請看答案自己核對。', 'Speech recognition is not available here (or not for this language) — reveal the answer and check yourself.'],
  'quiz.micErr': ['沒有聽到聲音，請再試一次，或看答案自己核對。', 'Nothing was heard. Try again, or reveal the answer and check yourself.'],
  'quiz.right': ['我說對了', 'I got it'], 'quiz.miss': ['我說錯了', 'I missed it'], 'quiz.show': ['看答案', 'Show answer'],
  'quiz.pointIt': ['在上面的全圖點出這個字的位置', 'Tap the place of this word on the map above'],
  'quiz.need2': ['這個題型要先選兩種以上的語言。', 'This mode needs two or more languages selected.'],
  'quiz.few': ['可以出題的字不夠，請放寬範圍或換語言。', 'Not enough words for a quiz — widen the scope or change the language.'],
  'quiz.qn': ['第 {0}／{1} 題', 'Question {0} of {1}'],
  // 聖經出處
  'occ.count': ['共 {0} 次，分佈在 {1} 節經文', '{0} occurrences in {1} verses'],
  'occ.ot': ['舊約', 'OT'], 'occ.nt': ['新約', 'NT'],
  'occ.cases': ['依所接名詞的格', 'By the case of its object'],
  'occ.caseNote': ['格是由後面的名詞自動判斷的，少數判斷不出來的不列入。', 'Case is detected automatically from the following noun; a few undetermined ones are left out.'],
  'occ.all': ['全部', 'All'], 'occ.g': ['所有格', 'genitive'], 'occ.d': ['間接受格', 'dative'], 'occ.a': ['直接受格', 'accusative'],
  'occ.rcv': ['恢復本常見的譯法', 'Common renderings in the Recovery Version'],
  'occ.rcvNote': ['依「原文對照聖經」的逐字對照統計。', 'Counted from the word alignment of the Interlinear Bible.'],
  'occ.rcvNoteOT': ['舊約的逐字對照是自動產生的，數字僅供參考。', 'The Old Testament alignment is automatic; figures are indicative only.'],
  'occ.key': ['代表經節', 'Key verses'],
  'occ.rcvIs': ['恢復本：', 'RcV: '],
  'occ.prefix': ['作字首的複合詞', 'As a prefix in compound words'],
  'occ.usage': ['在本站圖解裏的意思', 'Meanings illustrated on this site'],
  'occ.books': ['各卷書的出處', 'By book'],
  'occ.open': ['在原文聖經開啟（可對照恢復本）', 'Open in the Interlinear Bible (with the Recovery Version)'],
  'occ.loading': ['載入中…', 'Loading…'],
  'page.fail': ['這一頁沒有載入完成，請檢查網路後再試一次。', 'This page did not finish loading. Please check your connection and try again.'], reload: ['重新載入', 'Reload'],
  'stage.loading': ['3D 動畫載入中…', 'Loading the 3D animation…'],
  'no3d.h': ['這裏不能顯示 3D 動畫', '3D animation cannot be shown here'],
  'no3d.p': ['這個瀏覽器關閉了或不支援 3D 繪圖（WebGL）。文字、發音、經節查詢和比較都可以照常使用；要看動畫請改用 Chrome 或 Safari 開啟。', '3D graphics (WebGL) is turned off or not supported in this browser. Words, pronunciation, verse lookup and comparison still work; to see the animations, open this page in Chrome or Safari.'],
  'occ.fail': ['這一節暫時讀不到，請稍後再試。', 'This verse could not be loaded. Please try again later.'],
  'occ.tap': ['點一節看逐字的原文，這個字會標出來。', 'Tap a reference to read the verse word by word in the original, with this word marked.'],
  'occ.back': ['回到動畫', 'Back to the animation'],
  'occ.none': ['找不到這個字的資料。', 'No data for this word.'],
  // 更多
  'more.ui': ['介面語言', 'Interface language'],
  'more.howto': ['操作方法', 'How to use'],
  'more.h1': ['滑鼠：左鍵拖曳旋轉，滾輪縮放，右鍵拖曳平移。', 'Mouse: drag to rotate, wheel to zoom, right-drag to pan.'],
  'more.h2': ['觸控：單指旋轉，雙指縮放與平移。', 'Touch: one finger rotates; two fingers zoom and pan.'],
  'more.h3': ['鍵盤（先點一下 3D 畫面）：方向鍵旋轉，＋／－ 縮放，W A S D 平移，Q E 升降，空白鍵暫停，R 重設，[ ] 換上一個／下一個。', 'Keyboard (click the 3D view first): arrows rotate, + / − zoom, W A S D pan, Q E raise / lower, Space pauses, R resets, [ ] previous / next.'],
  'more.h4': ['看影子：影子落在哪裏、離球多遠，就看得出「接觸」還是「不接觸」。', 'Watch the shadow: where it falls and how far it is from the ball shows contact or no contact.'],
  'more.h5': ['小球是「主體」（要說明位置的東西），方塊是「參照物」（介係詞後面的名詞）；顏色隨主題而不同。', 'The ball is the figure (what is being located); the cube is the reference (the noun after the preposition).'],
  'more.new': ['新功能', 'What’s new'],
  'more.cases': ['格位縮寫', 'Case abbreviations'],
  'more.sources': ['資料來源', 'Sources'],
  'more.src1': ['原文經文、英文逐字簡釋與 Strong 編號：STEPBible 的 TAGNT／TAHOT（Tyndale House, Cambridge；CC BY 4.0），取自「原文對照聖經」資料庫。', 'Original texts, word glosses and Strong’s numbers: STEPBible TAGNT / TAHOT (Tyndale House, Cambridge; CC BY 4.0), via the Interlinear Bible database.'],
  'more.src2': ['恢復本經文不存放在本站；要對照恢復本，請在經節視窗按「在原文聖經開啟」。恢復本常見譯法的次數，是由原文對照聖經的逐字對照統計而來。', 'Recovery Version text is not stored on this site; to read it, use “Open in the Interlinear Bible” in the verse window. The rendering counts are statistics drawn from that site’s word alignment.'],
  'more.src3': ['3D 繪圖：three.js（MIT 授權）。', '3D rendering: three.js (MIT licence).'],
  'more.src4': ['各語言的詞彙若有錯漏，歡迎回報修正。', 'Corrections to any language are welcome.'],
  'more.voice': ['發音使用裝置內建的語音。古典語言用最接近的現代語音代替：希臘文→現代希臘語，希伯來文、亞蘭文→現代希伯來語，拉丁文、世界語→義大利語。', 'Pronunciation uses the voices built into your device. Ancient languages borrow the closest modern voice: Greek → Modern Greek; Hebrew and Aramaic → Modern Hebrew; Latin and Esperanto → Italian.'],
  'more.links': ['相關網站', 'Related sites'], 'more.il': ['原文對照聖經', 'Interlinear Bible'], 'more.portal': ['網頁總覽', 'All sites'],
  'more.share': ['分享這一頁', 'Share this page'], copied: ['已複製連結', 'Link copied'],
  noVoice: ['這台裝置沒有「{0}」的語音；可到系統的「文字轉語音」設定安裝。', 'This device has no voice for {0}. You can install one in the system text-to-speech settings.'],
  version: ['版本', 'Version'],
  offline: ['可離線使用', 'Works offline'],
};

// 主題：bar＝瀏覽器網址列的顏色；sw＝選單上的小色塊〔背景、參照物、主體〕
export const THEMES = [
  { id: 'navy', zh: '星空藍', en: 'Night blue', sub: { zh: '深色', en: 'dark' }, bar: '#0b1533', sw: ['#14235a', '#f6ecd0', '#f5c451'] },
  { id: 'board', zh: '黑板', en: 'Chalkboard', sub: { zh: '深色・經典科學', en: 'dark · classic science' }, bar: '#12241b', sw: ['#1b382b', '#f3f0e4', '#f6d55c'] },
  { id: 'paper', zh: '教科書', en: 'Textbook', sub: { zh: '淺色・經典科學', en: 'light · classic science' }, bar: '#f4efe1', light: true, sw: ['#f6f0de', '#2f5fa8', '#d9482b'] },
  { id: 'pop', zh: '可愛科普', en: 'Cute science', sub: { zh: '淺色・可愛', en: 'light · cute' }, bar: '#fff8f3', light: true, sw: ['#d6f1fd', '#54c4f0', '#ffb703'] },
];
export const WHATS_NEW = [
  { v: '1.6.0', date: '2026-12-29', items: [
    ['打開快很多：文字先出現，3D 動畫隨後就到；小圖預先畫好，一打開不再卡住。', 'Opens much faster: the words appear first and the 3D animation follows; thumbnails are pre-drawn, so the page no longer stutters on opening.'],
    ['不能顯示 3D 的瀏覽器也能用了：文字、發音、經節查詢、比較都照常，只有動畫的位置換成一段說明。', 'Browsers that cannot show 3D can now use the site too: words, pronunciation, verse lookup and comparison all work; only the animation is replaced by a short note.'],
    ['按鈕加大、更好按；淺色主題的字更清楚；「全圖」的標籤不再互相擋住。', 'Bigger, easier buttons; clearer text in the light themes; labels on the overview map no longer cover one another.'],
  ] },
  { v: '1.5.0', date: '2026-12-27', items: [
    ['新增「經節」頁：選書卷、章、節，或直接輸入「彼前一2」「約3:16」，就列出這一節裏的介系詞，點了上面播放它的動畫。', 'New “Verse” page: choose a book, chapter and verse — or type “John 3:16” — to list the prepositions in that verse and play their animations.'],
    ['用介系詞作字首組成的字也會標出來並拆開：例如彼前一2「先見」πρόγνωσις ＝ πρό ＋ γινώσκω，彼後一2「充分認識」ἐπίγνωσις ＝ ἐπί ＋ γινώσκω；新約共收 1,500 多個這樣的字，附字根、恢復本常見譯法，並連到那個介系詞的動畫和所有出處。', 'Words built on a prepositional prefix are marked and taken apart — πρόγνωσις = πρό + γινώσκω (1 Pet. 1:2), ἐπίγνωσις = ἐπί + γινώσκω (2 Pet. 1:2); over 1,500 such New Testament words, each linked to the preposition’s animation and occurrences.'],
    ['新增「介系詞比較」（在「對照」頁上方切換，或從學習頁「容易混淆的概念」進入）：兩到四個介系詞的圖並排，逐項標出相同和不同（動或靜、位置、接觸、方向、邊界…），並標出各語言是共用一個字還是分開的字；可以整頁存成一張圖片。', 'New “Compare prepositions” (switch at the top of the Compare page, or from “Easily confused” on a concept): pictures of two to four prepositions side by side, a point-by-point list of what is the same and what differs, and which languages share one word — all of which can be saved as a single image.'],
    ['希伯來文的前綴介系詞（בְּ、לְ、מִ…）在舊約經節裏同樣會標出來。網站名稱改為「主恢復多語言介係詞互動學習」。', 'Hebrew prefixed prepositions (בְּ, לְ, מִ …) are marked in Old Testament verses too.'],
  ] },
  { v: '1.4.0', date: '2026-12-27', items: [
    ['新增寮文和柬埔寨文（高棉文），60 個概念都有對應的詞和拼音。加上原有的泰文、越南文、日文、韓文，現在共 28 種語言；到右上角「語言」勾選，就能並排對照。', 'Added Lao and Khmer, with words and romanization for all 60 concepts. Together with Thai, Vietnamese, Japanese and Korean there are now 28 languages — tick them under “Languages” to compare side by side.'],
  ] },
  { v: '1.3.0', date: '2026-12-27', items: [
    ['新增三種主題，連 3D 動畫一起換色：黑板（深色・經典科學）、教科書（淺色・經典科學，方格紙上的紅球與藍方塊）、可愛科普（淺色，小球有一張臉）。原本的星空藍仍是預設，到「更多 → 主題」切換，下次打開會記得。', 'Three new themes that recolor the 3D scenes as well: Chalkboard (dark, classic science), Textbook (light, classic science — a red ball and a blue block on graph paper) and Cute science (light — the ball has a little face). Night blue remains the default; switch under More → Theme, and your choice is remembered.'],
  ] },
  { v: '1.2.0', date: '2026-12-27', items: [
    ['新增「恢復本裏連用的介系詞」：羅十一36（本於、藉著、歸於）、弗四6（超越、貫徹、在…之內）、彼前一2（照著、藉著、以致）、受浸的三個介系詞等九組，列在相關概念底下，點任何一個就看它的動畫。', 'New: “Prepositions used together” — nine sets such as Rom. 11:36 (out from, through, to), Eph. 4:6 (over, through, in), 1 Pet. 1:2 (according to, in, unto) and the three prepositions of baptism, shown under the related concepts; tap any one to see its animation.'],
    ['概念說明依恢復本註解補齊：παρά「從…同…」（約一14註6）、πρός「向著」、εἰς「進入／以致／歸於」、ἐκ「出於」、ἐν 指範圍、ἐπί「靠著…的名」等，並加上對應的代表經節。', 'Concept notes now follow the Recovery Version footnotes — παρά “from with” (John 1:14, note 6), πρός “toward”, εἰς “into / unto”, ἐκ “out of”, ἐν as the sphere, ἐπί “upon the name” — with matching key verses.'],
  ] },
  { v: '1.1.0', date: '2026-12-26', items: [
    ['新增 8 個概念，補齊恢復本常見的介系詞用法：從…身旁而來（παρά，「從…同」）、本於、歸於、因為、基於、超過、逐一（挨家挨戶）、除了…以外；每一個都有 3D 動畫和 26 種語言的說法。', 'Eight new concepts for prepositional senses prominent in the Recovery Version — from beside (παρά, “from with”), out of (source), unto, because of, on the basis of, more than, each (house to house) and except — each with a 3D animation and words in 26 languages.'],
    ['聖經出處頁：會接不同格的希臘文介系詞，點選「所有格／間接受格／直接受格」，就分別列出那一種格在恢復本的譯法。', 'Occurrence pages: for Greek prepositions that take more than one case, choosing genitive / dative / accusative now shows the Recovery Version renderings for that case alone.'],
    ['希臘文詞條補上 εἰς（往、為著）、πρός 與 παρά（與…同在）、ἐντός（在…中間）、ὑπέρ（替）等用法，並加上羅十一36、弗四6、徒二38 等處的說明。', 'Greek entries now include further uses of εἰς, πρός, παρά, ἐντός and ὑπέρ, with notes on Rom. 11:36, Eph. 4:6, Acts 2:38 and more.'],
  ] },
  { v: '1.0.0', date: '2026-12-26', items: [
    ['52 個空間關係的 3D 循環動畫：位置、路徑、時間、關係、指示與來去，都可以自由旋轉、縮放，也能用鍵盤操作。', '52 looping 3D animations — location, motion, time, relations and deixis — that you can rotate, zoom and drive from the keyboard.'],
    ['26 種語言並排對照：中文為主，加上 20 種世界主要語言、希臘文、希伯來文、亞蘭文、拉丁文和世界語；每個字都能點選發音。', '26 languages side by side: Chinese, 20 major world languages, Greek, Hebrew, Aramaic, Latin and Esperanto — every word can be pronounced.'],
    ['方位全圖：一個方塊四周同時擺出 19 種位置與路徑，標籤可換成任何一種語言。', 'The whole map: 19 positions and paths around one cube, labelled in any language you choose.'],
    ['六種測驗：看動畫選字、看字選動畫、跨語言互考、聽音選意思、對麥克風說出來、在 3D 全圖上指出來。', 'Six quiz modes: animation → word, word → animation, across languages, listening, speaking into the microphone, and pointing on the 3D map.'],
    ['聖經出處：希臘文、希伯來文、亞蘭文每個介系詞出現在哪些經節、接甚麼格、恢復本常怎麼譯；點經節可看逐字的原文，並連到原文聖經對照恢復本。', 'In the Bible: where every Greek, Hebrew and Aramaic preposition occurs, with which case and how the Recovery Version usually renders it; tap a reference for the verse word by word, with a link to the Interlinear Bible.'],
    ['繁體中文、簡體中文、英文三種介面；可加到主畫面離線使用。', 'Traditional Chinese, Simplified Chinese and English interfaces; installable and usable offline.'],
  ] },
];

let ui = 'zh-Hant';
export const getUI = () => ui;
export const setUI = (v) => { ui = v; document.documentElement.lang = v; };
export const isEn = () => ui === 'en';
export const hans = (s) => (ui === 'zh-Hans' && HANS ? (HANS[s] ?? s) : s);
const fill = (s, a) => s.replace(/\{(\d)\}/g, (_, i) => a[+i] ?? '');
/** 介面字串 */
export function t(key, ...a) { const e = STR[key]; if (!e) return key; return fill(ui === 'en' ? e[1] : hans(e[0]), a); }
/** {zh,en} 物件或 [zh,en] 陣列 */
export function T(o) { if (!o) return ''; if (Array.isArray(o)) return ui === 'en' ? o[1] : hans(o[0]); return ui === 'en' ? o.en : hans(o.zh); }
/** 文法欄：⟦中文¦English⟧ 片段依介面語言取用 */
export function gram(s) { return (s || '').replace(/⟦([^¦⟧]*)¦([^⟧]*)⟧/g, (_, zh, en) => (ui === 'en' ? en : hans(zh))); }
export const num = (n) => Number(n).toLocaleString('en-US');
