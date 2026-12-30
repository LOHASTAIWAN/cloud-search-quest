// ============================================================================
// SheetMaster 試算表與圖表特工隊 v2.0：20 關 × 3 題基本題（共 60 題國中白話題庫）
// 100% 統一依據官方《goole試算表學生成績表》（工作表名稱：學生成績表，範圍 A1:J12）
// 初階入門（8 關）：S01～S07 ＋ S09（全數達 66 分以上即解鎖進階挑戰）
// 進階挑戰（12 關）：S08 ＋ S10～S20
// 每關 3 題基本題｜每題 60 秒｜33 / 33 / 34 分（滿分 100 分）｜全公式題附積木按鈕
// ============================================================================

const CLASS_GRADEBOOK = {
  sheetName: '學生成績表',
  headers: ['座號', '姓名', '國文', '英文', '數學', '社會', '自然', '總分', '平均', '名次'],
  colLetters: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'],
  students: [
    { row: 2,  seat: 1,  name: '哲宇', scores: [65, 80, 59, 90, 70], sum: 364, avg: 72.8, avgInt: 73, rank: 6,  grade: '乙', max: 90, min: 59, diff: 31 },
    { row: 3,  seat: 2,  name: '亭安', scores: [70, 75, 70, 95, 75], sum: 385, avg: 77.0, avgInt: 77, rank: 4,  grade: '乙', max: 95, min: 70, diff: 25 },
    { row: 4,  seat: 3,  name: '雅婷', scores: [81, 84, 62, 85, 76], sum: 388, avg: 77.6, avgInt: 78, rank: 3,  grade: '乙', max: 85, min: 62, diff: 23 },
    { row: 5,  seat: 4,  name: '志偉', scores: [59, 76, 64, 91, 74], sum: 364, avg: 72.8, avgInt: 73, rank: 6,  grade: '乙', max: 91, min: 59, diff: 32 },
    { row: 6,  seat: 5,  name: '俊豪', scores: [67, 66, 50, 76, 71], sum: 330, avg: 66.0, avgInt: 66, rank: 10, grade: '丙', max: 76, min: 50, diff: 26 },
    { row: 7,  seat: 6,  name: '郁雯', scores: [83, 69, 60, 76, 67], sum: 355, avg: 71.0, avgInt: 71, rank: 8,  grade: '乙', max: 83, min: 60, diff: 23 },
    { row: 8,  seat: 7,  name: '家宏', scores: [90, 70, 45, 85, 65], sum: 355, avg: 71.0, avgInt: 71, rank: 8,  grade: '乙', max: 90, min: 45, diff: 45 },
    { row: 9,  seat: 8,  name: '佩蓉', scores: [94, 81, 65, 80, 79], sum: 399, avg: 79.8, avgInt: 80, rank: 1,  grade: '甲', max: 94, min: 65, diff: 29 },
    { row: 10, seat: 9,  name: '承恩', scores: [86, 79, 63, 88, 80], sum: 396, avg: 79.2, avgInt: 79, rank: 2,  grade: '乙', max: 88, min: 63, diff: 25 },
    { row: 11, seat: 10, name: '冠宇', scores: [78, 65, 49, 93, 82], sum: 367, avg: 73.4, avgInt: 73, rank: 5,  grade: '乙', max: 93, min: 49, diff: 44 }
  ],
  subjectAverages: {
    chinese: 77.3,
    english: 74.5,
    math:    58.7,
    social:  85.9,
    science: 73.9,
    sumAvg:  370.3,
    allAvg:  74.1
  },
  failingCellsCount: 5,
  top3: [
    { rank: 1, name: '佩蓉', sum: 399, avg: 79.8, scores: [94, 81, 65, 80, 79] },
    { rank: 2, name: '承恩', sum: 396, avg: 79.2, scores: [86, 79, 63, 88, 80] },
    { rank: 3, name: '雅婷', sum: 388, avg: 77.6, scores: [81, 84, 62, 85, 76] }
  ]
};

const BASIC_STAGE_IDS = ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S09'];
const BASIC_PASS_SCORE = 66;

const SHEETS_STAGES = [
  // ==========================================================================
  // [初階 1/8] 第 1 關：認識格子座標（A1:J12）
  // ==========================================================================
  {
    stageId: 'S01',
    stageNum: 1,
    tier: 'basic',
    skillRef: '初階技巧 1：認識座標',
    title: '座標大師・找對格子',
    icon: 'fa-table-cells',
    subtitle: '學會看懂直欄（英文字母）與橫列（數字），輕鬆找到每個分數的格子！',
    questions: [
      {
        id: 'S01-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '班級成績單排好囉！我們先練習找 1 號同學「哲宇」的數學成績。',
        prompt: '請在下方表格中，點一下「哲宇（第 2 列）的數學（E 欄）59 分」那一個格子，再按確認送出！',
        howTo: '步驟：① 在下方表格點一下數字 59（E2 格）➔ ② 點右下角「確認送出操作」。',
        config: { mode: 'cell', targetCell: 'E2', previewRows: 12 },
        answer: 'E2',
        hint: '先找上面的英文字母「E（數學）」，再往下對到左邊數字「2（1 號哲宇）」，就是 E2 格喔！',
        explanation: '試算表找格子口訣是「先看上面英文、再看左邊數字」，所以數學(E)配第 2 列就是 E2！'
      },
      {
        id: 'S01-Q2',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '老師說要圈出「哲宇的國文到自然五科成績」，也就是從 C2 一直連到 G2。',
        prompt: '在 Google 試算表裡，從 C2 到 G2 這一整排連續格子要怎麼寫？',
        howTo: '步驟：直接點擊下面 4 張選項卡中正確的那一張！',
        config: {
          options: ['C2:G2', 'C2+G2', 'C2-G2', 'C2,G2'],
          correctOption: 'C2:G2'
        },
        answer: 'C2:G2',
        hint: '表示「從哪一格到哪一格」的連續範圍，中間用的是「冒號 :」喔！',
        explanation: '在試算表中，「:（冒號）」代表「到」，所以 C2:G2 就是從 C2 連續選到 G2 共 5 格。'
      },
      {
        id: 'S01-Q3',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '現在換你動手框選範圍！我們要把 1 號哲宇的五科分數（國文到自然）一起選起來。',
        prompt: '請在下方表格中，框選「C2 到 G2（哲宇的五科分數）」，選好後按確認送出！',
        howTo: '步驟：① 先點一下起點 C2（65 分）➔ ② 再點一下終點 G2（70 分）➔ ③ 按「確認送出操作」。',
        config: { mode: 'range', targetRange: 'C2:G2', previewRows: 12 },
        answer: 'C2:G2',
        hint: '只要點一下哲宇的國文（C2），再點一下哲宇的自然（G2），中間 5 格就會自動框起來！不要選到座號和姓名喔。',
        explanation: 'C2:G2 剛好就是哲宇的國、英、數、社、自五科成績，之後算總分跟平均都會用到這個範圍！'
      }
    ]
  },

  // ==========================================================================
  // [初階 2/8] 第 2 關：自動填滿座號（藍色小方點）
  // ==========================================================================
  {
    stageId: 'S02',
    stageNum: 2,
    tier: 'basic',
    skillRef: '初階技巧 2：自動填滿',
    title: '閃電填滿・一拉填座號',
    icon: 'fa-wand-magic-sparkles',
    subtitle: '學會拉動右下角的藍色小方點，1 秒自動填滿 1～10 號座號！',
    questions: [
      {
        id: 'S02-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '我們已經在 A2 填好「1」、A3 填好「2」並框好了，現在要用小藍點一口氣填到 10 號冠宇！',
        prompt: '請先點 A3 右下角的「藍色小方點」，再點 A11（10 號冠宇那格），完成自動填滿！',
        howTo: '步驟：① 點 A3 格右下角小小的「藍色圓點」➔ ② 點 A11 空格 ➔ ③ 按「確認送出操作」。',
        config: { mode: 'autofill', sourceRange: 'A2:A3', targetEndCell: 'A11', fillType: 'seat_numbers', previewRows: 12 },
        answer: '從 A2:A3 向下自動填滿至 A11',
        hint: '先點一下 A3 右下角發亮的藍色小點點（填滿控點），接著直接點第 11 列的 A11 就完成囉！',
        explanation: '把「1、2」一起選起來再拉小藍點，試算表就會看懂要 +1 遞增，瞬間幫你填滿 1～10 號！'
      },
      {
        id: 'S02-Q2',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '小明想快速拉出 1、2、3、4、5 號，但他「只選了 1 格（數字 1）」就直接往下拉。',
        prompt: '請問只選「1」這一格往下拉，下面幾格會變成什麼？',
        howTo: '步驟：選出最符合試算表實際行為的選項！',
        config: {
          options: [
            '全部都變成 1（1、1、1、1…）',
            '自動變成 1、2、3、4、5',
            '全部變成空白',
            '跳出錯誤訊息'
          ],
          correctOption: '全部都變成 1（1、1、1、1…）'
        },
        answer: '全部都變成 1（1、1、1、1…）',
        hint: '只給試算表一個數字，它不知道你要加多少，只好一直「複製」同一個數字喔！',
        explanation: '只選 1 格往下拉是「重複複製」；一定要先打 1 和 2 並「同時框選兩格」往下拉，才會變成 1, 2, 3…！'
      },
      {
        id: 'S02-Q3',
        type: 'order',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '把剛剛學到的「拉出 1～10 號座號」流程整理成 3 個簡單步驟吧！',
        prompt: '請依先後順序點擊下方卡片，排好自動填滿座號的 3 個步驟：',
        howTo: '步驟：依照第 1 步 ➔ 第 2 步 ➔ 第 3 步依序點擊卡片，排好後按「鎖定步驟順序送出」。',
        config: {
          steps: [
            '在 A2 打 1、在 A3 打 2，並同時框選這兩格',
            '把滑鼠移到右下角的「藍色小方點」上',
            '按住滑鼠左鍵往下拖曳到 A11 就完成'
          ]
        },
        answer: '打1與2並框選 ➔ 移到藍色小方點 ➔ 往下拉到A11',
        hint: '一定是先輸入數字建立規律，再找小藍點，最後往下拖曳！',
        explanation: '記住這三步口訣「先給兩格規律 ➔ 抓小藍點 ➔ 往下拉」，以後填日期、座號、星期都超快！'
      }
    ]
  },

  // ==========================================================================
  // [初階 3/8] 第 3 關：表格美化（框線、置中、底色）
  // ==========================================================================
  {
    stageId: 'S03',
    stageNum: 3,
    tier: 'basic',
    skillRef: '初階技巧 3：表格美化',
    title: '門面設計・表格變漂亮',
    icon: 'fa-palette',
    subtitle: '學會加黑框線、標題置中與塗底色，讓成績單整齊又好看！',
    questions: [
      {
        id: 'S03-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '試算表原本淺灰色的線印出來會不見！我們已經幫你框好整張表（A1:J12）。',
        prompt: '請直接點擊上方工具列的「所有框線」按鈕，幫整張表格加上黑色格線！',
        howTo: '步驟：在表格上方的白色工具列，找到並點擊「所有框線」按鈕即可送出！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J12', targetTool: 'borders_all', previewRows: 12 },
        answer: '點擊「所有框線」按鈕',
        hint: '看看表格上方工具列的第一個按鈕，圖示長得像「田」字的就是「所有框線」喔！',
        explanation: '加上「所有框線」後，表格每個格子都有清楚的邊界，看分數或列印出來都不會看花眼！'
      },
      {
        id: 'S03-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '第 1 列標題（座號、姓名、國文…）已經幫你框好了，現在想幫它塗上柔和的淺藍色底色！',
        prompt: '請點擊上方工具列的「填滿色彩」按鈕，替標題列上色！',
        howTo: '步驟：在表格上方的白色工具列，找到油漆桶圖示的「填滿色彩」按鈕並點一下！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J1', targetTool: 'fill_color', previewRows: 12 },
        answer: '點擊「填滿色彩」按鈕',
        hint: '要幫格子「塗背景色」，要找長得像「油漆桶」的「填滿色彩」按鈕喔！',
        explanation: '替標題列加上「填滿色彩」＋「置中對齊」，就能一眼分出哪裡是標題、哪裡是學生分數。'
      },
      {
        id: 'S03-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '把成績單排版好時，突然發現某個格子裡出現一堆「###」符號，看不到數字了！',
        prompt: '請問格子出現「###」是什麼意思？怎麼解決最快？',
        howTo: '步驟：點選正確的原因與解決方式！',
        config: {
          options: [
            '格子太窄裝不下數字，把欄位拉寬（或點兩下欄邊界）就好',
            '電腦中毒了，必須馬上關機重開',
            '分數考太差被系統隱藏了',
            '公式寫錯無法救回，整張表要重打'
          ],
          correctOption: '格子太窄裝不下數字，把欄位拉寬（或點兩下欄邊界）就好'
        },
        answer: '格子太窄裝不下數字，把欄位拉寬就好',
        hint: '「###」不是算錯喔，只是欄位寬度不夠顯示完整數字而已！',
        explanation: '看到「###」別慌張，只要把滑鼠移到英文欄標中間的邊界線「點兩下」，欄寬就會自動變剛剛好！'
      }
    ]
  },

  // ==========================================================================
  // [初階 4/8] 第 4 關：凍結第一列（往下滑不迷路）
  // ==========================================================================
  {
    stageId: 'S04',
    stageNum: 4,
    tier: 'basic',
    skillRef: '初階技巧 4：凍結窗格',
    title: '捲動不迷路・凍結標題',
    icon: 'fa-snowflake',
    subtitle: '把第 1 列科目標題固定在最上方，往下滑看分數也不會搞混科目！',
    questions: [
      {
        id: 'S04-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '往下滑看 10 號冠宇的分數時，最上面第 1 列的「國文、英文、數學…」標題常會滑不見！',
        prompt: '請點擊上方工具列的「凍結第一列」按鈕，把第 1 列標題鎖在最上方！',
        howTo: '步驟：在表格上方的白色工具列，找到雪花圖示的「凍結第一列」按鈕點一下！',
        config: { mode: 'toolbar', targetTool: 'freeze_row1', previewRows: 12 },
        answer: '點擊「凍結第一列」按鈕',
        hint: '在工具列找「❄️ 凍結第一列」那個按鈕按下去就完成了！',
        explanation: '開啟「凍結第一列」後，第 1 列下方會出現一條固定線，往下滑看再多同學都不會忘記哪一欄是哪一科！'
      },
      {
        id: 'S04-Q2',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '在真的 Google 試算表網頁裡，要從最上面的文字選單（檔案、編輯、檢視、插入…）找到「凍結」。',
        prompt: '請問「凍結 → 1 列」藏在上方哪一個主選單裡面？',
        howTo: '步驟：想一想，凍結是改變「畫面怎麼看」，不會改到成績數字喔！',
        config: {
          options: ['檢視 (View)', '插入 (Insert)', '資料 (Data)', '檔案 (File)'],
          correctOption: '檢視 (View)'
        },
        answer: '檢視 (View)',
        hint: '跟「看畫面、縮放、格線、凍結」有關的功能，都放在「檢視」裡面！',
        explanation: '路徑是「檢視 → 凍結 → 1 列」。不改數值、只改畫面顯示方式的功能都在「檢視」選單。'
      },
      {
        id: 'S04-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '除了固定最上面的標題列，也可以固定最左邊的座號與姓名欄喔！',
        prompt: '請把左邊的「需求」配對到右邊正確的「凍結設定」：',
        howTo: '步驟：先點左邊一張卡片 ➔ 再點右邊對應的格子即可配對（也能用滑鼠拖曳）！',
        config: {
          pairs: [
            { item: '上下滑動時，想留住第 1 列科目標題', slot: '檢視 → 凍結 → 1 列' },
            { item: '左右滑動時，想留住座號(A)與姓名(B)', slot: '檢視 → 凍結 → 2 欄' },
            { item: '不想固定了，恢復全部自由滑動', slot: '檢視 → 凍結 → 無列數／無欄數' }
          ]
        },
        answer: '留標題=凍結1列 / 留座號姓名=凍結2欄 / 解除=無列數或無欄數',
        hint: '標題是橫的（1 列），座號和姓名在最左邊佔了直的「2 欄」喔！',
        explanation: '「列」固定最上面、「欄」固定最左邊，取消凍結就選「無列數／無欄數」，超好記！'
      }
    ]
  },

  // ==========================================================================
  // [初階 5/8] 第 5 關：算個人總分（=SUM）
  // ==========================================================================
  {
    stageId: 'S05',
    stageNum: 5,
    tier: 'basic',
    skillRef: '初階技巧 5：SUM 總分',
    title: '總分計算機・SUM 加總',
    icon: 'fa-calculator',
    subtitle: '點積木拼出 =SUM(C2:G2)，1 秒算出全班每個人的五科總分！',
    questions: [
      {
        id: 'S05-Q1',
        type: 'sheet_formula',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '我們要幫 1 號「哲宇」算五科總分（國文 C2 到自然 G2），把公式放在 H2 格。',
        prompt: '請用下方的「公式積木按鈕」（或自己打字）在 H2 組成加總公式 =SUM(C2:G2)！',
        howTo: '步驟：① 依序點擊下方積木「=SUM(」➔「C2:G2」➔「)」➔ ② 按「Enter 套用」。',
        config: {
          targetCell: 'H2',
          accepted: ['=SUM(C2:G2)'],
          expectedValue: '364',
          previewRows: 12,
          snippetChips: ['=SUM(', 'C2:G2', 'A2:G2', ')', '=AVERAGE(']
        },
        answer: '=SUM(C2:G2)',
        hint: '加總要用「=SUM(」，哲宇的五科成績是「C2:G2」（不要選到 A2 座號喔！），最後補上「)」！',
        explanation: '=SUM(C2:G2) 會自動把哲宇的國文到自然 5 科相加（65+80+59+90+70 = 364 分），超級省時！'
      },
      {
        id: 'S05-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: 'H2 已經算好哲宇的總分 364 了！不用重打 9 次公式，直接往下拉小藍點就好！',
        prompt: '請先點 H2 右下角的「藍色小方點」，再點 H11，一口氣複製總分公式給全班！',
        howTo: '步驟：① 點 H2 格右下角的藍色小點 ➔ ② 點 H11 ➔ ③ 按「確認送出操作」。',
        config: { mode: 'autofill', sourceRange: 'H2', targetEndCell: 'H11', fillType: 'sum_formula', previewRows: 12 },
        answer: '從 H2 向下自動填滿至 H11',
        hint: '找到 364（H2）右下角的藍色小點點一下，再點第 11 列的 H11 就全部算完囉！',
        explanation: '往下拉填滿控點時，試算表會很聰明地自動幫第 3 列改成 C3:G3、第 4 列改成 C4:G4，全班 1 秒算完！'
      },
      {
        id: 'S05-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '小華在格子裡打了「SUM(C2:G2)」，結果按 Enter 後沒有算出分數，只出現英文字！',
        prompt: '請問小華忘了打哪一個最關鍵的符號，才會讓試算表沒有開始計算？',
        howTo: '步驟：選出每個試算表公式「最開頭」一定要打的符號！',
        config: {
          options: ['開頭漏了等號「=」', '忘記全部改小寫', '忘記加句號「。」', '格子忘記塗底色'],
          correctOption: '開頭漏了等號「=」'
        },
        answer: '開頭漏了等號「=」',
        hint: '沒有告訴試算表「我要算數學」，它就會當成普通英文單字喔！公式第一個字一定要是…？',
        explanation: '在試算表中，所有公式最前面「一定要有半形等號 =」，像 =SUM(C2:G2) 才會真的幫你算總分！'
      }
    ]
  },

  // ==========================================================================
  // [初階 6/8] 第 6 關：算個人與各科平均（=AVERAGE）
  // ==========================================================================
  {
    stageId: 'S06',
    stageNum: 6,
    tier: 'basic',
    skillRef: '初階技巧 6：AVERAGE 平均',
    title: '平均大師・算個人與各科平均',
    icon: 'fa-chart-simple',
    subtitle: '學會用 =AVERAGE() 算個人平均（橫的）與各科平均（直的）！',
    questions: [
      {
        id: 'S06-Q1',
        type: 'sheet_formula',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '現在要算 1 號哲宇的「個人五科平均」，放在 I2 格。',
        prompt: '請用下方的「公式積木按鈕」在 I2 拼出平均公式 =AVERAGE(C2:G2)！',
        howTo: '步驟：① 依序點擊「=AVERAGE(」➔「C2:G2」➔「)」➔ ② 按「Enter 套用」。',
        config: {
          targetCell: 'I2',
          accepted: ['=AVERAGE(C2:G2)'],
          expectedValue: '72.8',
          showSums: true,
          previewRows: 12,
          snippetChips: ['=AVERAGE(', 'C2:G2', 'C2:H2', ')', '=SUM(']
        },
        answer: '=AVERAGE(C2:G2)',
        hint: '平均函數是「=AVERAGE(」，範圍只選五科「C2:G2」（千萬別把 H2 總分算進去喔！），最後加「)」。',
        explanation: '=AVERAGE(C2:G2) 會幫你把五科相加再除以 5，算出哲宇平均 72.8 分！'
      },
      {
        id: 'S06-Q2',
        type: 'sheet_formula',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '接下來要算最下面第 12 列「全班 10 位同學的國文平均」，放在 C12 格（國文是直的 C2 到 C11）。',
        prompt: '請用下方的「公式積木按鈕」在 C12 拼出國文全班平均公式 =AVERAGE(C2:C11)！',
        howTo: '步驟：① 依序點擊「=AVERAGE(」➔「C2:C11」➔「)」➔ ② 按「Enter 套用」。',
        config: {
          targetCell: 'C12',
          accepted: ['=AVERAGE(C2:C11)'],
          expectedValue: '77.3',
          showSums: true,
          previewRows: 12,
          snippetChips: ['=AVERAGE(', 'C2:C11', 'C2:G2', ')', '=SUM(']
        },
        answer: '=AVERAGE(C2:C11)',
        hint: '全班 10 位同學的國文分數是「直的一條」從 C2 到 C11 喔！',
        explanation: '算「個人平均」是橫的 C2:G2，算「全班國文平均」是直的 C2:C11，算出 77.3 分！'
      },
      {
        id: 'S06-Q3',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: 'C12 算好國文平均（77.3）了！現在要往右拉，一次把英文、數學、社會、自然平均都算出來！',
        prompt: '請先點 C12 右下角的「藍色小方點」，再點 G12（自然平均格）向右填滿！',
        howTo: '步驟：① 捲動到第 12 列點 C12 右下角藍色小點 ➔ ② 點 G12 ➔ ③ 按「確認送出操作」。',
        config: { mode: 'autofill', sourceRange: 'C12', targetEndCell: 'G12', fillType: 'subject_avg', showSums: true, previewRows: 12 },
        answer: '從 C12 向右自動填滿至 G12',
        hint: '點一下 77.3（C12）右下角的藍色小點，再點同一排自然欄的 G12 就可以囉！',
        explanation: '小藍點不只可以往下拉，也可以「往右拉」！一拉就自動算出英 74.5、數 58.7、社 85.9、自 73.9！'
      }
    ]
  },

  // ==========================================================================
  // [初階 7/8] 第 7 關：小數點統一（一位小數）
  // ==========================================================================
  {
    stageId: 'S07',
    stageNum: 7,
    tier: 'basic',
    skillRef: '初階技巧 7：統一小數點',
    title: '精準小數點・整齊好閱讀',
    icon: 'fa-hashtag',
    subtitle: '學會用工具列一鍵調整小數點位數，讓所有平均分數都整齊對齊！',
    questions: [
      {
        id: 'S07-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '算出平均後，有些數字出現像 74.0600 這樣超長的小數點！我們已經幫你框選好平均區了。',
        prompt: '請點擊上方工具列的「.0← 減少小數」按鈕，把多餘的小數位數收起來！',
        howTo: '步驟：在表格上方的白色工具列，找到「.0← 減少小數」按鈕點一下！',
        config: { mode: 'toolbar', preSelectedRange: 'C12:I12', targetTool: 'dec_decimal', showSums: true, showAvgs: true, previewRows: 12 },
        answer: '點擊「.0← 減少小數」按鈕',
        hint: '按鈕上箭頭指向左邊的「.0← 減少小數」可以把小數點位數變少喔！',
        explanation: '工具列的「.0←（減少小數）」和「.00→（增加小數）」能一秒把所有平均調成統一的小數點後一位！'
      },
      {
        id: 'S07-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '如果平均分數只顯示整數（例如 77），想要多顯示一位小數變成「77.0」更整齊。',
        prompt: '請點擊上方工具列的「.00→ 增加小數」按鈕！',
        howTo: '步驟：在表格上方的白色工具列，找到「.00→ 增加小數」按鈕點一下！',
        config: { mode: 'toolbar', preSelectedRange: 'I2:I11', targetTool: 'inc_decimal', showSums: true, showAvgs: true, previewRows: 12 },
        answer: '點擊「.00→ 增加小數」按鈕',
        hint: '箭頭指向右邊的「.00→ 增加小數」會讓小數點位數變多一位！',
        explanation: '把全部平均欄位統一成「小數點後一位」，77.0 和 72.8 排在一起超整齊！'
      },
      {
        id: 'S07-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '全班總平均原本算出來是 74.06，我們按了「減少小數」讓它只顯示小數點後一位。',
        prompt: '請問畫面上會自動四捨五入顯示成哪一個數字？',
        howTo: '步驟：把 74.06 四捨五入到小數第一位，選出正確數字！',
        config: {
          options: ['74.1', '74.0', '74.6', '75.0'],
          correctOption: '74.1'
        },
        answer: '74.1',
        hint: '看小數第二位是「6」，大於等於 5 要進位，所以 74.06 進位成…？',
        explanation: '減少小數位數時，試算表會自動幫你四捨五入顯示（74.06 ➔ 74.1），而且原本精確數值還會保留在背景裡喔！'
      }
    ]
  },

  // ==========================================================================
  // [進階 1/12] 第 8 關：F4 絕對參照鎖定（進階解鎖）
  // ==========================================================================
  {
    stageId: 'S08',
    stageNum: 8,
    tier: 'advanced',
    skillRef: '進階技巧 1：F4 鎖定範圍',
    title: '絕對參照・F4 鎖定術',
    icon: 'fa-lock',
    subtitle: '搞懂為什麼公式往下拉會跑掉，學會用「$」與 F4 鍵把範圍鎖死！',
    questions: [
      {
        id: 'S08-Q1',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '我們想把全班總分範圍「H2:H11」鎖死，讓它往下複製公式時絕對不會跟著往下移。',
        prompt: '在試算表裡，要在欄跟列前面加上哪一個符號，才能把範圍鎖定成「$H$2:$H$11」？',
        howTo: '步驟：選出試算表用來「鎖定座標」的專用符號！',
        config: {
          options: ['$（錢字號）', '#（井字號）', '@（小老鼠）', '%（百分比）'],
          correctOption: '$（錢字號）'
        },
        answer: '$（錢字號）',
        hint: '口訣很好記：「有錢（$）就能把位置鎖住不亂跑」！',
        explanation: '在欄跟列前面加上錢字號「$」（例如 $H$2:$H$11）就叫「絕對參照」，往下拉再多列都不會跑掉！'
      },
      {
        id: 'S08-Q2',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '如果要手動打四個「$」符號有點慢，鍵盤上有一顆超方便的快速鍵！',
        prompt: '寫公式時，按鍵盤上哪一顆功能鍵，可以一鍵把 H2:H11 瞬間變成 $H$2:$H$11？',
        howTo: '步驟：選出快速加上 $ 鎖定的鍵盤快速鍵！',
        config: {
          options: ['F4 鍵', 'F1 鍵', 'Esc 鍵', 'Space 空白鍵'],
          correctOption: 'F4 鍵'
        },
        answer: 'F4 鍵',
        hint: '就在鍵盤最上面一排功能鍵裡，數字是 4 的那一顆！',
        explanation: '把游標停在範圍 H2:H11 上按一下「F4 鍵」，就會瞬間自動加上四個 $ 變成 $H$2:$H$11！'
      },
      {
        id: 'S08-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '比較一下「沒有 $」和「有 $」在往下複製公式時的差別！',
        prompt: '請把左邊的寫法配對到右邊正確的效果：',
        howTo: '步驟：先點左邊卡片 ➔ 再點右邊對應格子完成配對！',
        config: {
          pairs: [
            { item: 'H2（沒加 $）', slot: '往下拉會跟著變成 H3、H4…（每個學生輪流算）' },
            { item: '$H$2:$H$11（有加 $）', slot: '往下拉永遠鎖死不變（固定和全班比名次）' },
            { item: '按 F4 快速鍵', slot: '一秒自動幫範圍加上 $ 鎖定符號' }
          ]
        },
        answer: 'H2=會跟著變 / $H$2:$H$11=鎖死不變 / F4=快速加$',
        hint: '有加 $ 的會乖乖待在原地，沒加 $ 的往下拉會跟著往下走！',
        explanation: '算排名時，自己分數 H2 不加 $（每人不同），全班名單 $H$2:$H$11 要加 $（大家都要跟同一批全班比）！'
      }
    ]
  },

  // ==========================================================================
  // [初階 8/8] 第 9 關：榮譽排行榜（=RANK 算名次）
  // ==========================================================================
  {
    stageId: 'S09',
    stageNum: 9,
    tier: 'basic',
    skillRef: '初階技巧 8：RANK 排名',
    title: '榮譽排行榜・RANK 算名次',
    icon: 'fa-trophy',
    subtitle: '用積木拼出 =RANK(H2, $H$2:$H$11)，1 秒算出全班第 1 名到第 10 名！',
    questions: [
      {
        id: 'S09-Q1',
        type: 'sheet_formula',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '我們要在 J2 算出 1 號哲宇（總分 H2）在全班總分（$H$2:$H$11）中排第幾名！',
        prompt: '請依序點擊下方積木，拼出排名公式 =RANK(H2, $H$2:$H$11)！',
        howTo: '步驟：① 點積木「=RANK(」➔「H2, 」➔「$H$2:$H$11」➔「)」➔ ② 按「Enter 套用」。',
        config: {
          targetCell: 'J2',
          accepted: ['=RANK(H2,$H$2:$H$11)', '=RANK(H2,$H$2:$H$11,0)'],
          expectedValue: '6',
          showSums: true,
          showAvgs: true,
          f4Helper: true,
          previewRows: 12,
          snippetChips: ['=RANK(', 'H2, ', '$H$2:$H$11', 'H2:H11', ')']
        },
        answer: '=RANK(H2, $H$2:$H$11)',
        hint: '排名函數是「=RANK(」，先放自己分數「H2, 」，再放鎖好的全班範圍「$H$2:$H$11」，最後加「)」！',
        explanation: '=RANK(自己分數, 鎖定的全班範圍) 會自動算出名次，哲宇 364 分排全班第 6 名！'
      },
      {
        id: 'S09-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: 'J2 已經算好哲宇第 6 名了！現在把它往下拉，算出全班 10 位同學的名次！',
        prompt: '請先點 J2 右下角的「藍色小方點」，再點 J11 完成全班名次！',
        howTo: '步驟：① 點 J2 格右下角的藍色小點 ➔ ② 點 J11 ➔ ③ 按「確認送出操作」。',
        config: { mode: 'autofill', sourceRange: 'J2', targetEndCell: 'J11', fillType: 'rank_formula', showSums: true, showAvgs: true, previewRows: 12 },
        answer: '從 J2 向下自動填滿至 J11',
        hint: '點一下 J2（數字 6）右下角的藍色小點，再點最下面的 J11 就全部排好名次了！',
        explanation: '因為剛剛把全班範圍鎖成 $H$2:$H$11，往下拉到 J11 後全班名次通通精準無誤！'
      },
      {
        id: 'S09-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '全班名次排出來囉！可以點右上角「查成績單」確認一下總分最高的同學。',
        prompt: '請問我們這張《學生成績表》中，總分 399 分勇奪「全班第 1 名」的是哪一位同學？',
        howTo: '步驟：如果記不得，可點上方「查成績單」看一眼，再點選正確姓名！',
        config: {
          options: ['佩蓉（399 分）', '承恩（396 分）', '雅婷（388 分）', '哲宇（364 分）'],
          correctOption: '佩蓉（399 分）'
        },
        answer: '佩蓉（399 分）',
        hint: '8 號同學考了 399 分，差 1 分就破 400 分囉！',
        explanation: '佩蓉以 399 分拿下全班第 1 名，承恩 396 分第 2 名，雅婷 388 分第 3 名！恭喜你完成初階入門 8 關核心技巧！'
      }
    ]
  },

  // ==========================================================================
  // [進階 2/12] 第 10 關：不及格紅字標記（條件式格式）
  // ==========================================================================
  {
    stageId: 'S10',
    stageNum: 10,
    tier: 'advanced',
    skillRef: '進階技巧 2：條件式格式',
    title: '紅牌雷達・自動標紅字',
    icon: 'fa-highlighter',
    subtitle: '設定「小於 60 分自動變紅字紅底」，1 秒抓出全班不及格科目！',
    questions: [
      {
        id: 'S10-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '老師想把 1～10 號的「五科原始成績」一起框起來設定不及格標紅（不要選到座號、總分或平均列喔）。',
        prompt: '請在下方表格中，框選「C2 到 G11（10 位同學的五科成績）」，選好後按確認送出！',
        howTo: '步驟：① 先點起點 C2（哲宇國文 65）➔ ② 再點終點 G11（冠宇自然 82）➔ ③ 按「確認送出操作」。',
        config: { mode: 'range', targetRange: 'C2:G11', showSums: true, showAvgs: true, previewRows: 12 },
        answer: 'C2:G11',
        hint: '國文在 C 欄、自然在 G 欄，1～10 號在第 2～11 列，所以起點是 C2、終點是 G11！',
        explanation: '只框選 C2:G11，才不會把座號 1～10（也小於 60！）誤判成不及格標紅喔！'
      },
      {
        id: 'S10-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '已經幫你框好 C2:G11 了！現在要一鍵啟動「小於 60 分標示紅底紅字」。',
        prompt: '請點擊上方工具列的「條件式格式(<60)」按鈕，看看哪些分數亮紅燈！',
        howTo: '步驟：在表格上方的白色工具列，找到螢光筆圖示的「條件式格式(<60)」點一下！',
        config: { mode: 'toolbar', preSelectedRange: 'C2:G11', targetTool: 'cond_format', showSums: true, showAvgs: true, previewRows: 12 },
        answer: '點擊「條件式格式(<60)」按鈕',
        hint: '找按鈕文字寫著「條件式格式(<60)」的那一顆按下去！',
        explanation: '套用後全班 5 個不及格分數（志偉國文 59＋數學 4 格）瞬間亮起紅底紅字，以後改分數也會自動變色！'
      },
      {
        id: 'S10-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '剛才套用「小於 60」紅字規則時，有個同學問：如果改選「小於或等於 60」會怎樣？',
        prompt: '我們班 6 號郁雯的數學剛好考 60 分（及格），要避免把 60 分誤標紅字，條件應該選哪一個？',
        howTo: '步驟：60 分算及格！選出「不含 60 分」的條件！',
        config: {
          options: ['小於 60', '小於或等於 60', '大於 60', '等於 60'],
          correctOption: '小於 60'
        },
        answer: '小於 60',
        hint: '59 分以下才是不及格，60 分已經及格了，所以不能選「等於 60」喔！',
        explanation: '選「小於 60」只會標記 59 分以下，剛好考 60 分的郁雯就不會被誤判成紅字了！'
      }
    ]
  },

  // ==========================================================================
  // [進階 3/12] 第 11 關：資料排序與篩選
  // ==========================================================================
  {
    stageId: 'S11',
    stageNum: 11,
    tier: 'advanced',
    skillRef: '進階技巧 3：篩選與排序',
    title: '秩序特攻隊・篩選排序',
    icon: 'fa-arrow-down-wide-short',
    subtitle: '避開第 12 列平均列建立篩選器，一鍵把全班依總分從高到低排好！',
    questions: [
      {
        id: 'S11-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '建立篩選器前，要先框選「標題列＋1～10 號學生」，千萬不要選到第 12 列的「平均」，不然平均列會被一起排亂！',
        prompt: '請在下方表格框選「A1 到 J11（避開第 12 列平均）」，選好後按確認送出！',
        howTo: '步驟：① 先點左上角 A1（座號）➔ ② 再點右下角 J11（10 號名次）➔ ③ 按「確認送出操作」。',
        config: { mode: 'range', targetRange: 'A1:J11', showSums: true, showAvgs: true, showRanks: true, previewRows: 12 },
        answer: 'A1:J11',
        hint: '從 A1 框到第 11 列的 J11 就停，故意跳過最底下的第 12 列「平均」！',
        explanation: '框選 A1:J11 避開第 12 列平均列，排序時第 12 列就會乖乖留在最下面不動！'
      },
      {
        id: 'S11-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '已經幫你框好 A1:J11 了，現在要打開篩選器，讓第 1 列每個標題旁邊都出現小漏斗！',
        prompt: '請點擊上方工具列的「建立篩選器」按鈕！',
        howTo: '步驟：在表格上方的白色工具列，找到漏斗圖示的「建立篩選器」點一下！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J11', targetTool: 'create_filter', showSums: true, showAvgs: true, showRanks: true, previewRows: 12 },
        answer: '點擊「建立篩選器」按鈕',
        hint: '找畫著小漏斗寫著「建立篩選器」的按鈕點一下喔！',
        explanation: '建立篩選器後，點標題旁邊的下拉圖示就能自由排序或只看特定同學的分數！'
      },
      {
        id: 'S11-Q3',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '篩選器打開了！現在想讓「總分最高（第 1 名佩蓉 399 分）」排在最上面！',
        prompt: '請點擊上方工具列的「依總分排序 Z→A（由高到低）」按鈕！',
        howTo: '步驟：在表格上方的白色工具列，點最右邊的「依總分排序 Z→A」按鈕！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J11', targetTool: 'sort_desc', showSums: true, showAvgs: true, showRanks: true, previewRows: 12 },
        answer: '點擊「依總分排序 Z→A」按鈕',
        hint: '在試算表裡，「Z→A」代表從大排到小（高分排前面）喔！',
        explanation: '按 Z→A 排序後，第 1 名佩蓉、第 2 名承恩、第 3 名雅婷立刻整齊排在最前面，而且全列姓名分數會一起移動不亂掉！'
      }
    ]
  },

  // ==========================================================================
  // [進階 4/12] 第 12 關：圖表（一）各科平均直條圖
  // ==========================================================================
  {
    stageId: 'S12',
    stageNum: 12,
    tier: 'advanced',
    skillRef: '進階技巧 4：各科直條圖',
    title: '圖表魔法（一）・各科直條圖',
    icon: 'fa-chart-column',
    subtitle: '把五科平均畫成直條圖加上數字標籤，一眼看出哪科最強、哪科最弱！',
    questions: [
      {
        id: 'S12-Q1',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '我們想同時選取第 1 列的科目名稱（C1:G1）和最底下第 12 列的平均分數（C12:G12），但它們中間隔了 10 位學生！',
        prompt: '要同時選取「分開的兩塊格子」，左手要按住鍵盤哪一顆按鍵不放？',
        howTo: '步驟：選出跨區多選必按的鍵盤按鍵！',
        config: {
          options: ['Ctrl 鍵（Mac 為 Command）', 'Enter 鍵', 'Backspace 刪除鍵', 'Caps Lock 大寫鍵'],
          correctOption: 'Ctrl 鍵（Mac 為 Command）'
        },
        answer: 'Ctrl 鍵',
        hint: '這顆鍵就在鍵盤最左下角，平常複製 Ctrl+C 也會用到它！',
        explanation: '先選第一塊 C1:G1，再按住「Ctrl 鍵」不放去選第二塊 C12:G12，就能只抓這兩列來畫圖！'
      },
      {
        id: 'S12-Q2',
        type: 'chart_lab',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '進入圖表實驗室！請幫老師做出一張「各科平均直條圖」，並且在每根柱子上面顯示分數。',
        prompt: '請依序選好：①範圍「C1:G1, C12:G12」、②圖表選「直條圖」、③勾選「顯示資料標籤」，最後按套用！',
        howTo: '步驟：① 下拉選單選 C1:G1, C12:G12 ➔ ② 點「直條圖」➔ ③ 勾選「資料標籤」➔ ④ 按「套用圖表設定並檢驗」。',
        config: {
          rangeChoices: ['C1:G1, C12:G12', 'A1:J12', 'B1:B11, H1:H11', 'C2:G11'],
          targetRange: 'C1:G1, C12:G12',
          targetChartType: 'column',
          requireDataLabels: true
        },
        answer: '範圍 C1:G1, C12:G12 + 直條圖 + 顯示資料標籤',
        hint: '範圍選包含科目(C1:G1)與平均(C12:G12)的那一項，圖表點直條圖，記得打勾資料標籤喔！',
        explanation: '加上資料標籤後，直條圖上立刻清楚標出 77.3、74.5、58.7、85.9、73.9，一眼就看出數學平均最低！'
      },
      {
        id: 'S12-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '看剛剛畫好的五科平均直條圖（國 77.3、英 74.5、數 58.7、社 85.9、自 73.9）。',
        prompt: '從直條圖一眼看過去，全班平均「最高」跟「最低」分別是哪兩科？',
        howTo: '步驟：比較五個數字大小，選出最高與最低的科目組合！',
        config: {
          options: ['最高：社會（85.9）／最低：數學（58.7）', '最高：國文（77.3）／最低：自然（73.9）', '最高：英文（74.5）／最低：社會（85.9）', '五科平均幾乎一樣高'],
          correctOption: '最高：社會（85.9）／最低：數學（58.7）'
        },
        answer: '最高：社會（85.9）／最低：數學（58.7）',
        hint: '85.9 最高、58.7 唯一不及格最低喔！',
        explanation: '圖表最大的威力就是讓重點一秒跳出來：社會平均最高（85.9），數學平均最低（58.7），相差 27.2 分！'
      }
    ]
  },

  // ==========================================================================
  // [進階 5/12] 第 13 關：圖表（二）全班總分橫條圖
  // ==========================================================================
  {
    stageId: 'S13',
    stageNum: 13,
    tier: 'advanced',
    skillRef: '進階技巧 5：總分橫條圖',
    title: '圖表魔法（二）・總分橫條圖',
    icon: 'fa-chart-bar',
    subtitle: '用橫條圖比較 10 位同學的總分高低，名字橫著寫最清楚不擠在一起！',
    questions: [
      {
        id: 'S13-Q1',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '我們想畫「全班 10 位同學的總分排行榜」，要把「姓名（B1:B11）」和「總分（H1:H11）」做成橫條圖。',
        prompt: '為什麼比較 10 位同學（甚至全班 30 人）的姓名與總分時，用「橫條圖」比「直條圖」更適合？',
        howTo: '步驟：想像一下 30 個中文名字擠在圖表最底下 vs 整齊排在左邊！',
        config: {
          options: [
            '人名橫著排在左側清楚好讀，不會斜掉或重疊擠在一起',
            '因為 Google 試算表不能畫直條圖',
            '橫條圖可以自動幫同學加分',
            '橫條圖只能畫 3 個人'
          ],
          correctOption: '人名橫著排在左側清楚好讀，不會斜掉或重疊擠在一起'
        },
        answer: '人名橫著排在左側清楚好讀，不會擠在一起',
        hint: '項目人數很多時，把名字排在左邊由上往下念最輕鬆！',
        explanation: '直條圖適合少數項目（如 5 個科目）；項目較多（10～30 位同學）時改用「橫條圖」最清楚好讀！'
      },
      {
        id: 'S13-Q2',
        type: 'chart_lab',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '請在圖表實驗室幫全班製作「總分橫條圖」，並在條狀末端顯示每個人總分！',
        prompt: '請選好：①範圍「B1:B11, H1:H11」、②圖表選「橫條圖」、③勾選「資料標籤」，按套用！',
        howTo: '步驟：① 下拉選 B1:B11, H1:H11 ➔ ② 點「橫條圖」➔ ③ 打勾「資料標籤」➔ ④ 按「套用圖表設定並檢驗」。',
        config: {
          rangeChoices: ['B1:B11, H1:H11', 'C1:G1, C12:G12', 'A1:B11', 'B1:B12, H1:H12'],
          targetRange: 'B1:B11, H1:H11',
          targetChartType: 'bar',
          requireDataLabels: true
        },
        answer: '範圍 B1:B11, H1:H11 + 橫條圖 + 顯示資料標籤',
        hint: 'B1:B11 是姓名、H1:H11 是總分（不含第 12 列平均喔！），記得選「橫條圖」並勾「資料標籤」！',
        explanation: '選取 B1:B11 與 H1:H11 做橫條圖並加上標籤，全班從最高 399 到最低 330 一目了然！'
      },
      {
        id: 'S13-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '不同情境要挑對圖表，簡報才會專業！',
        prompt: '請把左邊的「資料目的」配對到最適合的「圖表類型」：',
        howTo: '步驟：先點左邊卡片 ➔ 再點右邊對應的圖表類型！',
        config: {
          pairs: [
            { item: '比較 5 個科目的平均高低', slot: '直條圖 (Column)' },
            { item: '比較全班 10 位同學的總分高低', slot: '橫條圖 (Bar)' },
            { item: '觀察 100% 預算各項目佔幾趴比例', slot: '圓餅圖 (Pie)' }
          ]
        },
        answer: '5科平均=直條圖 / 全班總分=橫條圖 / 佔比=圓餅圖',
        hint: '少數科目用直的、多人名單用橫的、看百分比佔比用圓餅！',
        explanation: '選對圖表就成功一半：比少數科目用直條、比多人排名用橫條、看佔比用圓餅！'
      }
    ]
  },

  // ==========================================================================
  // [進階 6/12] 第 14 關：前三強五科折線圖
  // ==========================================================================
  {
    stageId: 'S14',
    stageNum: 14,
    tier: 'advanced',
    skillRef: '進階技巧 6：折線圖分析',
    title: '高手對決・前三名折線圖',
    icon: 'fa-chart-line',
    subtitle: '把前 3 名同學的五科分數畫成多條折線，一眼看穿強弱科起伏！',
    questions: [
      {
        id: 'S14-Q1',
        type: 'chart_lab',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '我們已經把總分由高到低排好了，現在要把前 3 名（第 2～4 列：佩蓉、承恩、雅婷）的五科分數畫成折線圖！',
        prompt: '請選好：①範圍「B1:G4」、②圖表選「折線圖」、③勾選「資料標籤」，按套用！',
        howTo: '步驟：① 下拉選 B1:G4 ➔ ② 點「折線圖」➔ ③ 勾選「資料標籤」➔ ④ 按「套用圖表設定並檢驗」。',
        config: {
          rangeChoices: ['B1:G4', 'A1:J4', 'B1:H4', 'C1:G1, C12:G12'],
          targetRange: 'B1:G4',
          targetChartType: 'line',
          requireDataLabels: true
        },
        answer: '範圍 B1:G4 + 折線圖 + 顯示資料標籤',
        hint: 'B 欄是姓名、C~G 是五科，第 1 列標題＋前 3 名（第 2~4 列）就是 B1:G4 喔！',
        explanation: '折線圖把 3 位同學的五科走勢疊在一起，馬上看出大家都在「數學」往下掉！'
      },
      {
        id: 'S14-Q2',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '畫前 3 名五科折線圖時，同學不小心把 H 欄（總分 399）也一起框進去了！',
        prompt: '如果不小心把「總分（約 390 分）」跟「單科（約 80 分）」畫在同一張折線圖，會發生什麼事？',
        howTo: '步驟：想像 Y 軸一口氣拉高到 400，原本 60~95 分的五科線會變成怎樣？',
        config: {
          options: [
            'Y 軸被拉太高到 400，五科分數被壓扁在最底下看不出起伏',
            '圖表會變得更漂亮更清楚',
            '總分會自動除以 5',
            '系統會自動幫你把總分刪掉'
          ],
          correctOption: 'Y 軸被拉太高到 400，五科分數被壓扁在最底下看不出起伏'
        },
        answer: 'Y 軸被拉太高，五科線被壓扁看不出差異',
        hint: '399 分比單科 80 分大 5 倍，放一起會讓單科全都縮在角落喔！',
        explanation: '畫圖重要原則：不同量級的數字（單科滿分 100 vs 總分滿分 500）不要混在同一張圖，所以範圍只選到 G 欄！'
      },
      {
        id: 'S14-Q3',
        type: 'order',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '想做出「前 3 名五科折線圖」，先把 3 個關鍵步驟排好！',
        prompt: '請依先後順序排出製作前 3 名折線圖的 3 個步驟：',
        howTo: '步驟：依第 1 步 ➔ 第 2 步 ➔ 第 3 步點擊卡片，排好後按送出！',
        config: {
          steps: [
            '先把全班依「總分 Z→A」排好，讓前 3 名排在最上面第 2～4 列',
            '框選 B1:G4（姓名與五科分數，不含座號與總分）',
            '點「插入 → 圖表」選折線圖，並勾選「資料標籤」'
          ]
        },
        answer: '先總分排序 ➔ 框選B1:G4 ➔ 插入折線圖加標籤',
        hint: '要先排序，前 3 名才會聚在一起變成連續的第 2～4 列喔！',
        explanation: '先排序再框選 B1:G4，不需要按 Ctrl 跳著選，30 秒就能畫出超清楚的前三強分析折線圖！'
      }
    ]
  },

  // ==========================================================================
  // [進階 7/12] 第 15 關：基礎總複習・公式大集合
  // ==========================================================================
  {
    stageId: 'S15',
    stageNum: 15,
    tier: 'advanced',
    skillRef: '進階技巧 7：核心除錯複習',
    title: '除錯特務・公式總驗收',
    icon: 'fa-shield-halved',
    subtitle: '把 SUM、AVERAGE、RANK 與常見錯誤一次搞懂，準備挑戰 5 大進階分頁！',
    questions: [
      {
        id: 'S15-Q1',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '考考你前面學過的最重要 3 大核心函數，別把它們搞混囉！',
        prompt: '請將左邊的「任務」配對到正確的「試算表函數」：',
        howTo: '步驟：先點左邊任務卡 ➔ 再點右邊對應的函數公式！',
        config: {
          pairs: [
            { item: '算出五科加總「總分」', slot: '=SUM(C2:G2)' },
            { item: '算出五科「平均分數」', slot: '=AVERAGE(C2:G2)' },
            { item: '算出全班「名次排行」', slot: '=RANK(H2, $H$2:$H$11)' }
          ]
        },
        answer: '總分=SUM / 平均=AVERAGE / 名次=RANK',
        hint: 'SUM 是加總、AVERAGE 是平均、RANK 是排名！',
        explanation: '這三個就是國中小試算表最必背的三大黃金公式：SUM、AVERAGE、RANK！'
      },
      {
        id: 'S15-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '總複習實作：我們想在最右下角的 I12 算出「全班 10 位同學的總平均（I2 到 I11 的平均）」。',
        prompt: '請用下方積木按鈕，在 I12 組成 =AVERAGE(I2:I11)！',
        howTo: '步驟：① 依序點「=AVERAGE(」➔「I2:I11」➔「)」➔ ② 按「Enter 套用」。',
        config: {
          targetCell: 'I12',
          accepted: ['=AVERAGE(I2:I11)'],
          expectedValue: '74.1',
          showSums: true,
          showAvgs: true,
          previewRows: 12,
          snippetChips: ['=AVERAGE(', 'I2:I11', 'C2:G2', ')', '=SUM(']
        },
        answer: '=AVERAGE(I2:I11)',
        hint: '個人平均都在 I 欄的第 2～11 列，所以用 =AVERAGE(I2:I11) 就好！',
        explanation: '算出全班總平均約 74.1 分，這就是整張成績單最關鍵的總體指標！'
      },
      {
        id: 'S15-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '小美寫公式 =SUM(C2, G2) 卻算出 135 分（65+70），跟哲宇的真實總分 364 差好多！',
        prompt: '請問公式 =SUM(C2, G2) 哪裡寫錯了？',
        howTo: '步驟：仔細看括號中間的符號是「逗號 ,」還是「冒號 :」！',
        config: {
          options: [
            '把冒號「:」打成逗號「,」，只加了 C2 和 G2 兩格',
            'SUM 函數不能算分數',
            '哲宇的數學分數被刪掉了',
            '公式前面不需要等號'
          ],
          correctOption: '把冒號「:」打成逗號「,」，只加了 C2 和 G2 兩格'
        },
        answer: '冒號「:」打成逗號「,」只算兩格',
        hint: '「C2:G2」是連續 5 格，「C2, G2」只有頭尾 2 格喔！',
        explanation: '冒號「:」代表「從頭到尾全部」，逗號「,」只代表「這格跟那格」，寫範圍一定要用冒號！'
      }
    ]
  },

  // ==========================================================================
  // [進階 8/12] 第 16 關：分頁 1・IFS 等第轉換（優甲乙丙丁）
  // ==========================================================================
  {
    stageId: 'S16',
    stageNum: 16,
    tier: 'advanced',
    skillRef: '進階分頁 1：IFS 等第',
    title: '分頁 1・IFS 等第變身術',
    icon: 'fa-award',
    subtitle: '學會跨分頁讀取分數，並用 IFS 自動把分數轉換成「優、甲、乙、丙、丁」！',
    questions: [
      {
        id: 'S16-Q1',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '我們開了一個新分頁「1_等第轉換」，想跨分頁抓取《學生成績表》裡的 I2 格子。',
        prompt: '跨分頁寫法「\'學生成績表\'[？]I2」中，分頁名稱跟格子中間要加哪個符號？',
        howTo: '步驟：選出試算表用來連接「分頁名稱」和「儲存格」的符號！',
        config: {
          options: ['!（驚嘆號）', ':（冒號）', '+（加號）', '@（小老鼠）'],
          correctOption: '!（驚嘆號）'
        },
        answer: '!（驚嘆號）',
        hint: '想成跨分頁大喊一聲「嘿！抓這格」，所以用驚嘆號「!」喔！',
        explanation: '跨分頁參照的標準格式是「\'分頁名稱\'!格子」，例如 \'學生成績表\'!I2。'
      },
      {
        id: 'S16-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '在新分頁 C2，我們要用 IFS 判斷平均分數（>=80 甲、>=70 乙、>=60 丙、其他丁），已準備好公式積木！',
        prompt: '請依「由高分到低分」的順序，點擊下方積木拼出 C2 的 IFS 等第公式！',
        howTo: '步驟：依序點擊積木「=IFS(」➔「>=90優」➔「>=80甲」➔「>=70乙」➔「>=60丙」➔「TRUE丁」➔「)」再按套用！',
        config: {
          targetCell: 'I2',
          displayCellLabel: '1_等第轉換!C2',
          accepted: [
            '=IFS(\'學生成績表\'!I2>=90,"優",\'學生成績表\'!I2>=80,"甲",\'學生成績表\'!I2>=70,"乙",\'學生成績表\'!I2>=60,"丙",TRUE,"丁")'
          ],
          expectedValue: '乙',
          showSums: true,
          showAvgs: true,
          previewRows: 12,
          snippetChips: [
            '=IFS(',
            '\'學生成績表\'!I2>=90,"優",',
            '\'學生成績表\'!I2>=80,"甲",',
            '\'學生成績表\'!I2>=70,"乙",',
            '\'學生成績表\'!I2>=60,"丙",',
            'TRUE,"丁"',
            ')'
          ]
        },
        answer: '=IFS(\'學生成績表\'!I2>=90,"優",\'學生成績表\'!I2>=80,"甲",\'學生成績表\'!I2>=70,"乙",\'學生成績表\'!I2>=60,"丙",TRUE,"丁")',
        hint: '直接照著 90(優) ➔ 80(甲) ➔ 70(乙) ➔ 60(丙) ➔ TRUE(丁) 依序點積木，最後加右括號「)」！',
        explanation: 'IFS 會從左到右檢查，一符合就停，所以一定要從高分排到低分，最後用 TRUE,"丁" 接住 60 分以下！'
      },
      {
        id: 'S16-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '看看平均分數對應到的等第，幫忙配對確認一下！',
        prompt: '請將分數區間配對到正確的等第名稱：',
        howTo: '步驟：先點左邊分數區間 ➔ 再點右邊對應的等第！',
        config: {
          pairs: [
            { item: '80～89 分', slot: '甲等' },
            { item: '70～79 分', slot: '乙等' },
            { item: '60～69 分', slot: '丙等' }
          ]
        },
        answer: '80~89=甲 / 70~79=乙 / 60~69=丙',
        hint: '90 以上是優，80 以上是甲，70 以上是乙，60 以上是丙！',
        explanation: '用 IFS 設定好一次往下拉，以後全校幾百位學生的等第 1 秒就能自動轉換完成！'
      }
    ]
  },

  // ==========================================================================
  // [進階 9/12] 第 17 關：分頁 2・COUNTIF 統計及格人數
  // ==========================================================================
  {
    stageId: 'S17',
    stageNum: 17,
    tier: 'advanced',
    skillRef: '進階分頁 2：COUNTIF 統計',
    title: '分頁 2・COUNTIF 及格統計',
    icon: 'fa-chart-pie',
    subtitle: '不用一個一個手數！用 COUNTIF 一秒算出幾個人及格、幾個人不及格！',
    questions: [
      {
        id: 'S17-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '我們想自動數出「國文（C2:C11）有幾個人及格（>=60 分）」，請用積木拼出 COUNTIF 公式！',
        prompt: '請點擊下方積木，組成 =COUNTIF(\'學生成績表\'!C2:C11, ">=60")！',
        howTo: '步驟：① 依序點擊「=COUNTIF(」➔「\'學生成績表\'!C2:C11,」➔「">=60"」➔「)」➔ ② 按套用！',
        config: {
          targetCell: 'C12',
          displayCellLabel: '2_及格率統計!B2',
          accepted: ['=COUNTIF(\'學生成績表\'!C2:C11,">=60")'],
          expectedValue: '9',
          showSums: true,
          previewRows: 12,
          snippetChips: ['=COUNTIF(', '\'學生成績表\'!C2:C11,', '">=60"', '"<60"', ')']
        },
        answer: '=COUNTIF(\'學生成績表\'!C2:C11, ">=60")',
        hint: '先選國文範圍 C2:C11，條件是及格 ">=60"（注意條件要包雙引號！），最後加「)」。',
        explanation: 'COUNTIF(範圍, "條件") 專門負責「數數看有幾格符合條件」，國文 10 人中有 9 人及格！'
      },
      {
        id: 'S17-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '接著數數看「數學（E2:E11）有幾個人不及格（<60 分）」！',
        prompt: '請點擊下方積木，組成 =COUNTIF(\'學生成績表\'!E2:E11, "<60")！',
        howTo: '步驟：① 依序點擊「=COUNTIF(」➔「\'學生成績表\'!E2:E11,」➔「"<60"」➔「)」➔ ② 按套用！',
        config: {
          targetCell: 'E12',
          displayCellLabel: '2_及格率統計!C4',
          accepted: ['=COUNTIF(\'學生成績表\'!E2:E11,"<60")'],
          expectedValue: '4',
          showSums: true,
          previewRows: 12,
          snippetChips: ['=COUNTIF(', '\'學生成績表\'!E2:E11,', '"<60"', '">=60"', ')']
        },
        answer: '=COUNTIF(\'學生成績表\'!E2:E11, "<60")',
        hint: '這次數的是數學（E 欄 E2:E11）的「不及格 "<60"」喔！',
        explanation: '一秒就數出數學有 4 人不及格（哲宇 59、俊豪 50、家宏 45、冠宇 49），及格率是 60%！'
      },
      {
        id: 'S17-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '寫 COUNTIF 條件（例如大於等於 60）時，如果忘記幫條件加上雙引號，公式就會報錯！',
        prompt: '下面哪一種 COUNTIF 條件寫法才是「正確」的？',
        howTo: '步驟：檢查條件兩邊有沒有包上英文半形雙引號 ""！',
        config: {
          options: [
            '=COUNTIF(C2:C11, ">=60")',
            '=COUNTIF(C2:C11, >=60)',
            '=COUNTIF(>=60, C2:C11)',
            '=COUNTIF(C2:C11: >=60)'
          ],
          correctOption: '=COUNTIF(C2:C11, ">=60")'
        },
        answer: '=COUNTIF(C2:C11, ">=60")',
        hint: '先寫範圍、逗號隔開、再寫用雙引號包起來的 ">=60"！',
        explanation: 'COUNTIF 語法超固定：=COUNTIF(要數的範圍, "比較條件")，符號條件一定要用雙引號包起來！'
      }
    ]
  },

  // ==========================================================================
  // [進階 10/12] 第 18 關：分頁 3・英文送分加權與 100 分上限
  // ==========================================================================
  {
    stageId: 'S18',
    stageNum: 18,
    tier: 'advanced',
    skillRef: '進階分頁 3：MIN 上限防呆',
    title: '分頁 3・加分不破百防呆',
    icon: 'fa-shield-cat',
    subtitle: '老師決定全班英文加 5 分，學會用 MIN(100, …) 避免有人加完超過 100 分！',
    questions: [
      {
        id: 'S18-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '英文段考有一題送分 5 分！為了怕 98 分的同學加完變成 103 分，我們用 MIN(100, 原分數+5) 來封頂！',
        prompt: '請點擊下方積木，組成 =MIN(100, \'學生成績表\'!D2+5)！',
        howTo: '步驟：① 依序點擊「=MIN(」➔「100,」➔「\'學生成績表\'!D2+5」➔「)」➔ ② 按套用！',
        config: {
          targetCell: 'D2',
          displayCellLabel: '3_送分加權!C2',
          accepted: ['=MIN(100,\'學生成績表\'!D2+5)', '=MIN(\'學生成績表\'!D2+5,100)'],
          expectedValue: '85',
          showSums: true,
          previewRows: 12,
          snippetChips: ['=MIN(', '100,', '\'學生成績表\'!D2+5', ')', '=MAX(']
        },
        answer: '=MIN(100, \'學生成績表\'!D2+5)',
        hint: '要在「100」和「原分數+5」兩個數裡取「較小的那個」，所以要用 MIN 喔！',
        explanation: '這招超神：如果加完變 85，MIN(100, 85) 取 85；如果加完變 103，MIN(100, 103) 會自動卡在 100 分不爆表！'
      },
      {
        id: 'S18-Q2',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '假如今天有一位學霸英文原本考 97 分，套用剛剛的公式 =MIN(100, 97+5)。',
        prompt: '請問公式算出來會顯示幾分？',
        howTo: '步驟：97 + 5 = 102，接著從 100 和 102 中選比較小的數字！',
        config: {
          options: ['100 分（被安全封頂）', '102 分', '97 分', '5 分'],
          correctOption: '100 分（被安全封頂）'
        },
        answer: '100 分',
        hint: 'MIN 的意思是取「最小值」，100 和 102 哪個比較小呢？',
        explanation: 'MIN(100, 102) 會自動取比較小的 100，完美做到「最高不超過 100 分」的上限防呆！'
      },
      {
        id: 'S18-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '生活中調分常會用到「最高不破百」跟「最低不低於 0 分」兩種防呆公式！',
        prompt: '請將防呆需求配對到正確的函數：',
        howTo: '步驟：先點左邊需求 ➔ 再點右邊對應公式！',
        config: {
          pairs: [
            { item: '加分後「最高不能超過 100 分」', slot: '=MIN(100, 原分數+5)' },
            { item: '扣分後「最低不能變成負數（低於 0）」', slot: '=MAX(0, 原分數-10)' },
            { item: '單純幫哲宇英文加 5 分（無上限）', slot: '=D2+5' }
          ]
        },
        answer: '上限100=MIN / 下限0=MAX / 單純加5=D2+5',
        hint: '設「上限」用 MIN（取較小），設「下限」用 MAX（取較大）！',
        explanation: '記住這個反直覺小撇步：限制上限用 MIN、保底下限用 MAX，做遊戲血量或成績系統都超好用！'
      }
    ]
  },

  // ==========================================================================
  // [進階 11/12] 第 19 關：分頁 4・XLOOKUP 成績查詢機
  // ==========================================================================
  {
    stageId: 'S19',
    stageNum: 19,
    tier: 'advanced',
    skillRef: '進階分頁 4：XLOOKUP 查詢',
    title: '分頁 4・XLOOKUP 查詢機',
    icon: 'fa-magnifying-glass-chart',
    subtitle: '做出輸入「姓名」就自動跳出總分與名次的超酷互動成績查詢機！',
    questions: [
      {
        id: 'S19-Q1',
        type: 'order',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: 'XLOOKUP 就像自動販賣機的查詢功能，只要告訴它 3 件事就能查到資料！',
        prompt: '請將 XLOOKUP 函數括號內的「3 個參數順序」由前到後排好：',
        howTo: '步驟：想一想查東西的邏輯：①找誰 ➔ ②去哪找名字 ➔ ③找對應的哪一欄答案！',
        config: {
          steps: [
            '第 1 格：要查誰？（例如輸入姓名的 B2 格）',
            '第 2 格：去哪一欄找他的名字？（姓名欄 B2:B11）',
            '第 3 格：找到後要回傳哪一欄結果？（總分欄 H2:H11）'
          ]
        },
        answer: '找誰 ➔ 去哪找名字 ➔ 回傳哪欄結果',
        hint: '就像查字典：先知道「查哪個字」，再找「目錄」，最後看「對應內容」！',
        explanation: 'XLOOKUP(找誰, 找名字的欄位, 要回傳的欄位) 比傳統 VLOOKUP 好懂 10 倍，也不用數第幾欄！'
      },
      {
        id: 'S19-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '假設我們在查詢機的 B2 輸入「佩蓉」，要用 XLOOKUP 自動查出她的「總分（H2:H11）」！',
        prompt: '請依序點擊下方積木，拼出 =XLOOKUP(B2, \'學生成績表\'!B2:B11, \'學生成績表\'!H2:H11)！',
        howTo: '步驟：① 點「=XLOOKUP(」➔「B2,」➔「姓名欄 B2:B11」➔「總分欄 H2:H11」➔「)」➔ ② 按套用！',
        config: {
          targetCell: 'H9',
          displayCellLabel: '4_成績查詢!B4',
          accepted: [
            '=XLOOKUP(B2,\'學生成績表\'!B2:B11,\'學生成績表\'!H2:H11)',
            '=XLOOKUP(B2,\'學生成績表\'!B2:B11,\'學生成績表\'!H2:H11,"查無此人")'
          ],
          expectedValue: '399',
          showSums: true,
          previewRows: 12,
          snippetChips: ['=XLOOKUP(', 'B2,', '\'學生成績表\'!B2:B11,', '\'學生成績表\'!H2:H11', ')']
        },
        answer: '=XLOOKUP(B2, \'學生成績表\'!B2:B11, \'學生成績表\'!H2:H11)',
        hint: '順序固定是：要查的姓名(B2) ➔ 姓名名單(B2:B11) ➔ 總分名單(H2:H11)！',
        explanation: '設定完成後，以後只要在 B2 打任何同學的名字（例如承恩、雅婷），底下總分就會瞬間自動跳出來！'
      },
      {
        id: 'S19-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '如果有人在查詢機打錯名字（例如打成「王大明」不在班上名單裡），XLOOKUP 預設會出現 #N/A 錯誤。',
        prompt: '如果想在查不到人時，自動顯示友善的「查無此人」文字，要怎麼寫在第 4 個參數？',
        howTo: '步驟：選出在公式最後多加第 4 格「"查無此人"」的正確寫法！',
        config: {
          options: [
            '=XLOOKUP(B2, 姓名欄, 總分欄, "查無此人")',
            '=XLOOKUP("查無此人", B2, 姓名欄)',
            '=SUM(B2, "查無此人")',
            '沒辦法改，只能一直顯示 #N/A'
          ],
          correctOption: '=XLOOKUP(B2, 姓名欄, 總分欄, "查無此人")'
        },
        answer: '=XLOOKUP(B2, 姓名欄, 總分欄, "查無此人")',
        hint: '在原本 3 個參數後面再加一個逗號，放進 "查無此人" 就完成防呆囉！',
        explanation: 'XLOOKUP 內建超貼心的第 4 個參數「找不到時顯示的字」，直接寫 "查無此人" 就能讓畫面美觀又專業！'
      }
    ]
  },

  // ==========================================================================
  // [進階 12/12] 第 20 關：分頁 5・MAX / MIN 偏科王偵測
  // ==========================================================================
  {
    stageId: 'S20',
    stageNum: 20,
    tier: 'advanced',
    skillRef: '進階分頁 5：MAX/MIN 分析',
    title: '分頁 5・偏科王終極偵測',
    icon: 'fa-bolt-lightning',
    subtitle: '用 MAX 找最高分、MIN 找最低分，相減找出全班強弱科落差最大的偏科王！',
    questions: [
      {
        id: 'S20-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '我們想找出 1 號哲宇（國 65、英 80、數 59、社 90、自 70）五科裡「最高」的一科分數！',
        prompt: '請點擊下方積木，拼出找最高分的公式 =MAX(\'學生成績表\'!C2:G2)！',
        howTo: '步驟：① 依序點擊「=MAX(」➔「\'學生成績表\'!C2:G2」➔「)」➔ ② 按套用！',
        config: {
          targetCell: 'F2',
          displayCellLabel: '5_偏科偵測!C2',
          accepted: ['=MAX(\'學生成績表\'!C2:G2)'],
          expectedValue: '90',
          showSums: true,
          previewRows: 12,
          snippetChips: ['=MAX(', '\'學生成績表\'!C2:G2', ')', '=MIN(']
        },
        answer: '=MAX(\'學生成績表\'!C2:G2)',
        hint: 'MAX 代表「最大值（最高分）」，範圍是哲宇的五科 C2:G2！',
        explanation: 'MAX 函數一秒就抓出哲宇的最高分是社會 90 分！'
      },
      {
        id: 'S20-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '接著算出哲宇的「最高分減去最低分」有多大落差（也就是 MAX 減去 MIN）！',
        prompt: '請點擊下方積木，拼出高低分落差公式 =MAX(\'學生成績表\'!C2:G2)-MIN(\'學生成績表\'!C2:G2)！',
        howTo: '步驟：① 點「=MAX(C2:G2)」➔「-」➔「MIN(C2:G2)」➔ ② 按套用！',
        config: {
          targetCell: 'E2',
          displayCellLabel: '5_偏科偵測!E2',
          accepted: ['=MAX(\'學生成績表\'!C2:G2)-MIN(\'學生成績表\'!C2:G2)'],
          expectedValue: '31',
          showSums: true,
          previewRows: 12,
          snippetChips: [
            '=MAX(\'學生成績表\'!C2:G2)',
            '-',
            'MIN(\'學生成績表\'!C2:G2)',
            '+'
          ]
        },
        answer: '=MAX(\'學生成績表\'!C2:G2)-MIN(\'學生成績表\'!C2:G2)',
        hint: '「最高分 減 最低分」，中間用減號「-」把 MAX 和 MIN 接起來喔！',
        explanation: '哲宇最高 90 減最低 59，高低分差了 31 分！往下拉就能比較全班誰最偏科！'
      },
      {
        id: 'S20-Q3',
        type: 'mcq',
        difficulty: 'easy',
        timeLimit: 60,
        scenario: '全班 10 位同學的高低分落差都算出來囉！7 號家宏國文考 90 分、數學卻考 45 分（相差 45 分）！',
        prompt: '請問全班強弱科落差最大（差 45 分）的「偏科王」是哪一位同學？',
        howTo: '步驟：看剛才情境中的線索，選出強弱科差距最大的同學！',
        config: {
          options: ['7 號 家宏（90 - 45 = 差 45 分）', '1 號 哲宇（90 - 59 = 差 31 分）', '3 號 雅婷（85 - 62 = 差 23 分）', '8 號 佩蓉（94 - 65 = 差 29 分）'],
          correctOption: '7 號 家宏（90 - 45 = 差 45 分）'
        },
        answer: '7 號 家宏（差 45 分）',
        hint: '國文 90、數學 45，兩科一來一回差了 45 分，就是他！',
        explanation: '太厲害了！你已經成功打通全部 20 關（初階 8 關＋進階 12 關），正式成為 Google 試算表與圖表大師！'
      }
    ]
  }
];
