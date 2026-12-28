// ============================================================================
// Google Sheets 試算表與圖表實戰闖關：15 關 × 5 題（共 75 題）互動題庫
// 依據《國中生 Google 試算表與圖表入門課程：班級成績單十大必學技巧》
// 與真實班級 1~15 號五科成績單（A1:J17）驗收數據設計
// ============================================================================

const CLASS_GRADEBOOK = {
  headers: ['座號', '姓名', '國文', '英文', '數學', '社會', '自然', '總分', '平均', '名次'],
  colLetters: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'],
  students: [
    { row: 2,  seat: 1,  name: '趙一', scores: [65, 80, 60, 90, 70], sum: 365, avg: 73.0, rank: 8  },
    { row: 3,  seat: 2,  name: '錢二', scores: [70, 75, 70, 95, 75], sum: 385, avg: 77.0, rank: 4  },
    { row: 4,  seat: 3,  name: '孫三', scores: [81, 84, 62, 85, 76], sum: 388, avg: 77.6, rank: 3  },
    { row: 5,  seat: 4,  name: '李四', scores: [59, 76, 64, 91, 74], sum: 364, avg: 72.8, rank: 9  },
    { row: 6,  seat: 5,  name: '周五', scores: [67, 66, 50, 96, 71], sum: 350, avg: 70.0, rank: 12 },
    { row: 7,  seat: 6,  name: '吳六', scores: [83, 69, 51, 76, 67], sum: 346, avg: 69.2, rank: 14 },
    { row: 8,  seat: 7,  name: '鄭七', scores: [90, 70, 45, 85, 65], sum: 355, avg: 71.0, rank: 10 },
    { row: 9,  seat: 8,  name: '王八', scores: [94, 81, 65, 80, 79], sum: 399, avg: 79.8, rank: 1  },
    { row: 10, seat: 9,  name: '林九', scores: [86, 79, 63, 88, 80], sum: 396, avg: 79.2, rank: 2  },
    { row: 11, seat: 10, name: '劉十', scores: [78, 65, 49, 93, 82], sum: 367, avg: 73.4, rank: 7  },
    { row: 12, seat: 11, name: '郭甲', scores: [95, 70, 41, 87, 85], sum: 378, avg: 75.6, rank: 5  },
    { row: 13, seat: 12, name: '陳乙', scores: [47, 75, 53, 84, 60], sum: 319, avg: 63.8, rank: 15 },
    { row: 14, seat: 13, name: '何丙', scores: [65, 68, 73, 76, 69], sum: 351, avg: 70.2, rank: 11 },
    { row: 15, seat: 14, name: '楊丁', scores: [58, 74, 75, 70, 72], sum: 349, avg: 69.8, rank: 13 },
    { row: 16, seat: 15, name: '許戊', scores: [73, 79, 65, 71, 81], sum: 369, avg: 73.8, rank: 6  }
  ],
  subjectAverages: {
    chinese: 74.1, // C17 = 74.07
    english: 74.1, // D17 = 74.07
    math:    59.1, // E17 = 59.07 (唯一不及格科目平均)
    social:  84.5, // F17 = 84.47 (最高科目平均)
    science: 73.7, // G17 = 73.73
    sumAvg:  365.4,// H17 = 365.40
    allAvg:  73.1  // I17 = 73.08
  },
  failingCellsCount: 9, // 國文3格(59,47,58) + 數學6格(50,51,45,49,41,53)
  top3: [
    { rank: 1, name: '王八', sum: 399, avg: 79.8, scores: [94, 81, 65, 80, 79] },
    { rank: 2, name: '林九', sum: 396, avg: 79.2, scores: [86, 79, 63, 88, 80] },
    { rank: 3, name: '孫三', sum: 388, avg: 77.6, scores: [81, 84, 62, 85, 76] }
  ]
};

// 一年甲班 10 人學生成績表（對應《5 個對應分頁練習題與答案參考》，主工作表名稱：學生成績表，範圍 A1:J12）
const CLASS_GRADEBOOK_10 = {
  sheetName: '學生成績表',
  headers: ['座號', '姓名', '國文', '英文', '數學', '社會', '自然', '總分', '平均', '名次'],
  colLetters: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'],
  students: [
    { row: 2,  seat: 1,  name: '哲宇', scores: [65, 80, 60, 90, 70], sum: 365, avg: 73.0, avgInt: 73, rank: 6,  grade: '乙', max: 90, min: 60, diff: 30 },
    { row: 3,  seat: 2,  name: '亭安', scores: [70, 75, 70, 95, 75], sum: 385, avg: 77.0, avgInt: 77, rank: 4,  grade: '乙', max: 95, min: 70, diff: 25 },
    { row: 4,  seat: 3,  name: '雅婷', scores: [81, 84, 62, 85, 76], sum: 388, avg: 77.6, avgInt: 78, rank: 3,  grade: '乙', max: 85, min: 62, diff: 23 },
    { row: 5,  seat: 4,  name: '志偉', scores: [59, 76, 64, 91, 74], sum: 364, avg: 72.8, avgInt: 73, rank: 7,  grade: '乙', max: 91, min: 59, diff: 32 },
    { row: 6,  seat: 5,  name: '俊豪', scores: [67, 66, 50, 96, 71], sum: 350, avg: 70.0, avgInt: 70, rank: 9,  grade: '乙', max: 96, min: 50, diff: 46 },
    { row: 7,  seat: 6,  name: '郁雯', scores: [83, 69, 51, 76, 67], sum: 346, avg: 69.2, avgInt: 69, rank: 10, grade: '乙', max: 83, min: 51, diff: 32 },
    { row: 8,  seat: 7,  name: '家宏', scores: [90, 70, 45, 85, 65], sum: 355, avg: 71.0, avgInt: 71, rank: 8,  grade: '乙', max: 90, min: 45, diff: 45 },
    { row: 9,  seat: 8,  name: '佩蓉', scores: [94, 81, 65, 80, 79], sum: 399, avg: 79.8, avgInt: 80, rank: 1,  grade: '甲', max: 94, min: 65, diff: 29 },
    { row: 10, seat: 9,  name: '承恩', scores: [86, 79, 63, 88, 80], sum: 396, avg: 79.2, avgInt: 79, rank: 2,  grade: '乙', max: 88, min: 63, diff: 25 },
    { row: 11, seat: 10, name: '冠宇', scores: [78, 65, 49, 93, 82], sum: 367, avg: 73.4, avgInt: 73, rank: 5,  grade: '乙', max: 93, min: 49, diff: 44 }
  ],
  subjectAverages: {
    chinese: 77.3,
    english: 74.5,
    math:    57.9,
    social:  87.9,
    science: 73.9,
    sumAvg:  371.5,
    allAvg:  74.3
  }
};

const SHEETS_STAGES = [
  // ==========================================================================
  // 第 1 關：技巧 1（上）座標大師・認識 A1:J17 儲存格
  // ==========================================================================
  {
    stageId: 'S01',
    stageNum: 1,
    skillRef: '技巧 1：建立表格與自動填滿',
    title: '座標大師・認識 A1:J17',
    icon: 'fa-table-cells',
    subtitle: '精準定位欄與列、看懂成績單結構與儲存格範圍表示法',
    questions: [
      {
        id: 'S01-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '老師把全班 15 位同學的成績單建在 Google 試算表的 A1:J17 區域，現在想先確認 1 號同學「趙一」的數學分數。',
        prompt: '請在下方模擬試算表中，直接點擊「趙一（1 號）的數學成績」所在的儲存格！',
        config: { mode: 'cell', targetCell: 'E2', previewRows: 8 },
        answer: 'E2',
        hint: '數學在 E 欄，1 號趙一在第 2 列（第 1 列是標題列）。',
        explanation: '儲存格座標採「先欄（英文字母）後列（數字）」規則：E 欄是數學、第 2 列是 1 號趙一，因此座標是 E2（數值 60）。'
      },
      {
        id: 'S01-Q2',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '班級成績單第 1 列為標題（A1:J1），第 2～16 列是 15 位同學，第 17 列則是「各科平均」。',
        prompt: '若要用試算表的「範圍表示法」代表「整個班級成績單含標題與平均列」，請填入完整範圍座標（例如 X1:Y9）：[BLANK]',
        config: { accepted: ['A1:J17'], placeholder: '例如 A1:J17' },
        answer: 'A1:J17',
        hint: '左上角第一格是 A1，右下角最後一格是 J 欄第 17 列，中間用半形冒號「:」連接。',
        explanation: '連續矩形範圍以「左上角:右下角」表示，本課程完整班級成績單橫跨 A～J 欄（10 欄）與第 1～17 列，即 A1:J17。'
      },
      {
        id: 'S01-Q3',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '我們要在表格底部建立「各科平均」列，先要確認文字標籤「平均」擺在哪一格。',
        prompt: '請在模擬試算表中，點擊用來寫入「平均」文字標籤的儲存格（姓名欄位的最下方第 17 列）！',
        config: { mode: 'cell', targetCell: 'B17', previewRows: 17, compactView: true },
        answer: 'B17',
        hint: '「姓名」在 B 欄，1～15 號同學佔用第 2～16 列，因此底部的「平均」標籤在 B 欄第 17 列。',
        explanation: 'A1:B16 是座號與姓名，第 17 列為全班各科平均列，通常在 B17 標示「平均」，再於 C17:I17 計算平均數。'
      },
      {
        id: 'S01-Q4',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '剛開始接觸 Google 試算表，必須分清楚「欄、列、儲存格、範圍」四種基本名詞。',
        prompt: '請將左側的試算表名詞，拖曳（或點擊）配對到正確的描述槽位中：',
        config: {
          pairs: [
            { item: '欄 (Column)', slot: '直向排列，以英文字母 A、B、C… 標示' },
            { item: '列 (Row)', slot: '橫向排列，以數字 1、2、3… 標示' },
            { item: '儲存格 (Cell)', slot: '欄與列交會的單一格子，例如 H2' },
            { item: '範圍 (Range)', slot: '以冒號連接起訖點的多格區域，例如 C2:G2' }
          ]
        },
        answer: '欄=直向英文 / 列=橫向數字 / 儲存格=H2 / 範圍=C2:G2',
        hint: '想像「欄杆」是直的、「列車」是橫的，範圍一定會有冒號「:」。',
        explanation: '直欄（英文 A~J）與橫列（數字 1~17）交會形成儲存格，多格連續區域則以冒號寫成範圍。'
      },
      {
        id: 'S01-Q5',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '老師請你把「1 號趙一」的五科原始成績（國文到自然）整個框選起來，準備檢查分數。',
        prompt: '請在模擬試算表中，框選「1 號趙一的國文到自然五科成績」範圍（點擊起點再點終點，或直接拖曳）！',
        config: { mode: 'range', targetRange: 'C2:G2', previewRows: 8 },
        answer: 'C2:G2',
        hint: '國文在 C 欄、自然在 G 欄，趙一在第 2 列，不含座號(A2)與姓名(B2)喔！',
        explanation: 'C2:G2 正好涵蓋趙一的國文(65)、英文(80)、數學(60)、社會(90)、自然(70)五個科目成績。'
      }
    ]
  },

  // ==========================================================================
  // 第 2 關：技巧 1（下）閃電填滿・填滿控點與 1～15 號座號
  // ==========================================================================
  {
    stageId: 'S02',
    stageNum: 2,
    skillRef: '技巧 1：建立表格與自動填滿',
    title: '閃電填滿・控點拖曳術',
    icon: 'fa-wand-magic-sparkles',
    subtitle: '學會用填滿控點快速產生 1～15 號等差座號，告別手動硬打',
    questions: [
      {
        id: 'S02-Q1',
        type: 'order',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '你要在 A 欄快速建立 1 號到 15 號的座號，不想一格一格手動打字。',
        prompt: '請將「使用填滿控點產生 1～15 號座號」的操作步驟依正確順序排列：',
        config: {
          steps: [
            '在 A2 輸入「1」，在 A3 輸入「2」建立遞增規律',
            '同時框選 A2:A3 兩個儲存格',
            '將滑鼠移到選取框右下角的「藍色小方點（填滿控點）」',
            '游標變成黑色十字「+」時，按住左鍵一路向下拖曳到 A16'
          ]
        },
        answer: '輸入1與2 ➔ 框選A2:A3 ➔ 移至右下角填滿控點 ➔ 向下拖曳至A16',
        hint: '在 Google 試算表中，先給出 1 和 2 兩個數字，系統才會知道每格要 +1 遞增！',
        explanation: 'Google 試算表若只選 1 格「1」往下拉，預設會重複複製「1」；必須同時框選 A2:A3（1、2）再拉右下角填滿控點，才會自動填滿 1～15！'
      },
      {
        id: 'S02-Q2',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '你已經在 A2 輸入 1、A3 輸入 2 並框選好 A2:A3，現在要拉動藍色填滿控點一口氣填完 15 號！',
        prompt: '請在下方試算表中，拖曳（或點擊）選取框右下角的藍色「填滿控點」一路填滿到 A16！',
        config: { mode: 'autofill', sourceRange: 'A2:A3', targetEndCell: 'A16', fillType: 'seat_numbers', previewRows: 17, compactView: true },
        answer: '從 A2:A3 向下自動填滿至 A16',
        hint: '點擊 A3 右下角的藍色小方點（填滿控點），再點擊目標終點格 A16（或直接往下拖曳到 A16）。',
        explanation: '拖曳填滿控點至 A16 後，A2:A16 會瞬間自動填入 1～15 號，大幅減少輸入錯誤與耗時。'
      },
      {
        id: 'S02-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '小明忘記同時選兩格，他只點了 A2（裡面是數字 1），就直接拉著右下角填滿控點往下拖到 A6。',
        prompt: '請問此時 A6 儲存格裡會出現哪個數字？（請填入阿拉伯數字）：[BLANK]',
        config: { accepted: ['1'], placeholder: '輸入數字' },
        answer: '1',
        hint: '只選單一數字「1」向下拉，試算表不知道要遞增，會變成單純複製喔！',
        explanation: 'Google 試算表單選一格數字向下拖曳只會「複製相同值（都是 1）」，要產生 1、2、3 序列需先選兩格（1、2）建立等差公差。'
      },
      {
        id: 'S02-Q4',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '觀察滑鼠在儲存格不同位置時的「游標形狀」，可以避免拉錯功能！',
        prompt: '請將右側滑鼠游標狀態與對應的正確功能拖曳配對：',
        config: {
          pairs: [
            { item: '右下角細黑十字 (+)', slot: '拖曳填滿控點（自動填滿數列或複製公式）' },
            { item: '框線上的手掌圖示 (✋)', slot: '搬移整個儲存格或範圍的位置' },
            { item: '欄位邊界的雙向箭頭 (↔)', slot: '調整欄寬（雙擊可自動調整最適欄寬）' }
          ]
        },
        answer: '細黑十字=填滿控點 / 手掌=搬移 / 雙向箭頭=調欄寬',
        hint: '右下角小方點出現十字是「填滿」，欄標 A、B 中間的雙箭頭是「調整欄寬」。',
        explanation: '辨識游標形狀是試算表操作不手忙腳亂的關鍵：細黑十字用於填滿複製、手掌用於搬移、雙箭頭用於調欄寬。'
      },
      {
        id: 'S02-Q5',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '如果班上共有 15 位同學，第 1 列放欄位名稱（座號、姓名…），座號從第 2 列開始填入。',
        prompt: '請問第 15 號同學「許戊」的座號會落在 A 欄的第幾列？（例如 A16）：[BLANK]',
        config: { accepted: ['A16', '16'], placeholder: '輸入儲存格如 A16' },
        answer: 'A16',
        hint: '第 1 列是標題，1 號在第 2 列（1+1=2），所以 15 號在第 15+1 列。',
        explanation: '因為第 1 列是標題列，所有座號的列數都是「座號 + 1」，15 號許戊正好位於第 16 列（A16）。'
      }
    ]
  },

  // ==========================================================================
  // 第 3 關：技巧 2（上）門面設計・表格框線、標題美化與欄寬
  // ==========================================================================
  {
    stageId: 'S03',
    stageNum: 3,
    skillRef: '技巧 2：表格美化與凍結窗格',
    title: '門面設計・美化與欄寬',
    icon: 'fa-palette',
    subtitle: '設定所有框線、標題列底色置中與自動調整欄寬，打造專業報表',
    questions: [
      {
        id: 'S03-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '預設的灰色格線列印出來會消失！已先框選好 A1:J17，現在要為整張班級成績單加上黑色實線格線。',
        prompt: '請點擊模擬工具列中的「所有框線」按鈕，為表格加上完整邊框！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J17', targetTool: 'borders_all', previewRows: 8 },
        answer: '點擊「框線 → 所有框線」按鈕',
        hint: '找一下工具列上像「田」字形狀的框線圖示。',
        explanation: 'Google 試算表的預設格線只是輔助線，必須框選 A1:J17 並套用「所有框線」，匯出 PDF 或列印時才會有清楚的表格線。'
      },
      {
        id: 'S03-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '標題列 A1:J1 的文字目前靠左對齊且沒有底色，跟下面的分數資料混在一起看不清楚。',
        prompt: '已為你框選好標題列 A1:J1，請點擊工具列上的「水平對齊 → 置中對齊」按鈕！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J1', targetTool: 'align_center', previewRows: 8 },
        answer: '點擊「水平置中對齊」按鈕',
        hint: '在工具列尋找由多條置中橫線組成的對齊圖示。',
        explanation: '標題列設定「粗體＋柔和底色＋水平置中」，能一眼區分欄位標題與資料內容，大幅提升閱讀舒適度。'
      },
      {
        id: 'S03-Q3',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '接下來要替標題列 A1:J1 加上柔和淺藍底色，讓班級成績單更有層次感。',
        prompt: '請點擊工具列中的「填滿色彩（油漆桶）」按鈕替標題列上色！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J1', targetTool: 'fill_color', previewRows: 8 },
        answer: '點擊「填滿色彩（油漆桶）」按鈕',
        hint: '油漆桶圖示代表儲存格「填滿底色」，不要跟「文字顏色 A」搞混囉！',
        explanation: '油漆桶是調整儲存格背景底色（填滿色彩），而字母 A 底下有色條才是修改文字顏色。'
      },
      {
        id: 'S03-Q4',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '成績單的「座號」欄太寬、「總分」欄又太窄導致出現 ### 符號，你想一次把 A～J 欄自動調成剛好的寬度。',
        prompt: '請排列「一次自動調整 A～J 欄最適欄寬」的標準步驟：',
        config: {
          steps: [
            '按住左鍵從欄標題 A 拖曳選取到欄標題 J',
            '將滑鼠移至任意已選取欄標題的右側邊界線',
            '待滑鼠游標變為左右雙向箭頭「↔」',
            '快速連按滑鼠左鍵兩下（雙擊），所有欄位立即自動貼合內容寬度'
          ]
        },
        answer: '選取 A~J 欄標 ➔ 移至欄邊界 ➔ 出現雙向箭頭 ➔ 雙擊自動調整',
        hint: '先選取整個欄位英文字母標題，移到邊界看到雙向箭頭再雙擊！',
        explanation: '當儲存格出現「###」時不是公式壞掉，而是欄寬不夠顯示完整數字，只要在欄標邊界雙擊即可自動調整欄寬。'
      },
      {
        id: 'S03-Q5',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '排版成績單時，不同工具對應不同的美化效果，請正確區分它們。',
        prompt: '請將美化需求與對應的 Google 試算表工具配對：',
        config: {
          pairs: [
            { item: '讓每個格子都有黑框', slot: '框線 → 所有框線' },
            { item: '幫標題列加上淺綠背景', slot: '填滿色彩（油漆桶）' },
            { item: '讓「國文、英文…」標題居中', slot: '水平對齊 → 置中' },
            { item: '數字太寬變成 ###', slot: '欄標邊界雙擊自動調整欄寬' }
          ]
        },
        answer: '黑框=所有框線 / 背景=填滿色彩 / 居中=置中對齊 / ###=自動調整欄寬',
        hint: '看到 ### 代表寬度不足，背景色看油漆桶。',
        explanation: '掌握這四個基礎美化工具，不到 30 秒就能把雜亂的資料整理成乾淨清楚的成績報表。'
      }
    ]
  },

  // ==========================================================================
  // 第 4 關：技巧 2（下）捲動不迷路・凍結第一列與檢視技巧
  // ==========================================================================
  {
    stageId: 'S04',
    stageNum: 4,
    skillRef: '技巧 2：表格美化與凍結窗格',
    title: '捲動不迷路・凍結第一列',
    icon: 'fa-snowflake',
    subtitle: '學會凍結標題列，往下捲動查看 15 號同學時標題永遠固定在最上方',
    questions: [
      {
        id: 'S04-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '班級人數一多，往下捲動查看 14 號楊丁、15 號許戊的分數時，第 1 列的「國文、英文、數學…」標題就消失不見了！',
        prompt: '請點擊模擬工具列上的「凍結第一列」按鈕，將第 1 列標題鎖定在畫面上方！',
        config: { mode: 'toolbar', targetTool: 'freeze_row1', previewRows: 10 },
        answer: '點擊「檢視 → 凍結 → 1 列」',
        hint: '在上方功能列尋找「凍結第一列」圖示按鈕。',
        explanation: '執行「檢視 → 凍結 → 1 列」後，第 1 列下方會出現一條較粗的灰色分隔線，無論怎麼往下捲動，標題列都不會消失。'
      },
      {
        id: 'S04-Q2',
        type: 'order',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '在真正的 Google 試算表介面中，你需要透過上方選單列來開啟「凍結第一列」。',
        prompt: '請將選單操作路徑由外而內依序排列：',
        config: {
          steps: [
            '點擊上方功能表列的「檢視 (View)」',
            '將滑鼠移到下拉選單中的「凍結 (Freeze)」',
            '選擇子選單中的「1 列」',
            '確認第 1 列與第 2 列之間出現灰色粗分隔線'
          ]
        },
        answer: '檢視 ➔ 凍結 ➔ 1 列 ➔ 出現灰色粗分隔線',
        hint: '凍結窗格屬於畫面顯示方式，所以藏在「檢視」選單裡面。',
        explanation: '所有不改變資料數值、只改變畫面呈現方式的功能（如格線、凍結、縮放）都位在「檢視」選單內。'
      },
      {
        id: 'S04-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '當你把捲軸往下拉，發現第 1 列標題依然乖乖停在最上方，同時下面直接顯示第 10 列以後的資料。',
        prompt: '若想取消凍結恢復原本狀態，應點選「檢視 → 凍結 → [BLANK]」（請填三個字，例如：不凍結 或 無列數）：',
        config: { accepted: ['無列數', '無凍結', '不凍結', '無'], placeholder: '輸入中文名稱' },
        answer: '無列數',
        hint: 'Google 試算表繁體中文選單中，取消列凍結的選項叫做「無列數」（取消欄凍結叫「無欄數」）。',
        explanation: '在「檢視 → 凍結」中選擇「無列數」即可解除第一列的凍結鎖定；也可以直接把灰色粗線往上拖回頂端。'
      },
      {
        id: 'S04-Q4',
        type: 'drag_match',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '除了凍結標題列，當科目或月份很多需要「往右捲動」時，也能凍結左側的座號與姓名欄。',
        prompt: '請將不同捲動情境配對到最適合的凍結設定：',
        config: {
          pairs: [
            { item: '上下捲動看 30 位學生，不想讓科目名稱消失', slot: '檢視 → 凍結 → 1 列' },
            { item: '左右捲動看 12 個月成績，不想讓座號與姓名消失', slot: '檢視 → 凍結 → 2 欄' },
            { item: '不需要任何固定標題，要恢復自由捲動', slot: '檢視 → 凍結 → 無列數／無欄數' }
          ]
        },
        answer: '留標題列=凍結1列 / 留座號姓名=凍結2欄 / 解除=無列數或無欄數',
        hint: '座號在 A 欄、姓名在 B 欄，總共佔 2 欄喔！',
        explanation: '凍結 1 列可保住上方標題，凍結 2 欄則可同時固定 A 欄（座號）與 B 欄（姓名），左右瀏覽超方便。'
      },
      {
        id: 'S04-Q5',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '有一個超快隱藏技巧：不用開「檢視」選單，直接看工作表左上角 A 欄與第 1 列交界的空白灰格。',
        prompt: '將滑鼠移到左上角灰格底部的粗線，游標變「手掌」後向下拖曳 1 列，這項功能稱為「[BLANK] 窗格」（填兩個字）：',
        config: { accepted: ['凍結'], placeholder: '輸入兩個字' },
        answer: '凍結',
        hint: '把標題列「凍」在畫面上方不跟著捲動。',
        explanation: '直接拖曳左上角空白格的水平／垂直灰色凍結線，是進階使用者最愛的快捷凍結操作！'
      }
    ]
  },

  // ==========================================================================
  // 第 5 關：技巧 3 個人總分計算・=SUM(C2:G2) 實戰
  // ==========================================================================
  {
    stageId: 'S05',
    stageNum: 5,
    skillRef: '技巧 3：個人總分計算',
    title: '總分計算機・SUM 實戰',
    icon: 'fa-calculator',
    subtitle: '於 H2 實作 =SUM(C2:G2) 並向下填滿至 H16，一秒算出全班總分',
    questions: [
      {
        id: 'S05-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '現在要計算 1 號同學「趙一」五科（國文 C2 到自然 G2）的個人總分，請直接在模擬試算表的 H2 寫下標準公式！',
        prompt: '請在 H2 的公式列（fx）中輸入計算趙一五科總分的 SUM 公式：',
        config: {
          targetCell: 'H2',
          accepted: ['=SUM(C2:G2)'],
          displayAnswer: '=SUM(C2:G2)',
          expectedValue: '365',
          previewRows: 7
        },
        answer: '=SUM(C2:G2)',
        hint: '公式一定以等號「=」開頭，加總函數名稱是 SUM，括號內放入國文 C2 到自然 G2 的範圍。',
        explanation: '在 H2 輸入 =SUM(C2:G2) 會自動加總 65+80+60+90+70 = 365 分，且未來若修改分數，總分也會即時自動重算！'
      },
      {
        id: 'S05-Q2',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '你已經在 H2 寫好 =SUM(C2:G2) 並算出 365 分，現在要把這條總分公式套用到全班 2～15 號同學（H3:H16）！',
        prompt: '請點擊或拖曳 H2 右下角的「藍色填滿控點」，向下複製公式到 H16！',
        config: { mode: 'autofill', sourceRange: 'H2:H2', targetEndCell: 'H16', fillType: 'sum_formula', previewRows: 17, compactView: true },
        answer: '從 H2 向下拖曳填滿控點至 H16',
        hint: '點擊 H2 右下角的藍色小方點，再點擊目標終點格 H16 即可自動複製公式（小心不要拉到 H17 平均列！）。',
        explanation: '將 H2 的 =SUM(C2:G2) 向下拖曳至 H16 時，相對參照會自動遞增為 =SUM(C3:G3)、=SUM(C4:G4)…一直到 =SUM(C16:G16)。'
      },
      {
        id: 'S05-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '當你把 H2 的公式 =SUM(C2:G2) 向下複製到第 9 列（8 號王八）時，Google 試算會自動調整公式裡的列號。',
        prompt: '請問 H9（8 號王八總分）儲存格內自動變成的公式是什麼？[BLANK]',
        config: { accepted: ['=SUM(C9:G9)'], placeholder: '例如 =SUM(...)' },
        answer: '=SUM(C9:G9)',
        hint: '向下複製公式時，欄（C、G）不變，列號會跟著變成第 9 列。',
        explanation: '這就是「相對參照」的威力：H2 往下複製 7 列到 H9，C2:G2 自動變成 C9:G9，算出王八總分 94+81+65+80+79 = 399 分。'
      },
      {
        id: 'S05-Q4',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '對照班級成績單圖檔驗收數據：1 號趙一的五科分數分別為國文 65、英文 80、數學 60、社會 90、自然 70。',
        prompt: '請問在 H2 輸入 =SUM(C2:G2) 後，算出來的驗收總分是多少分？（填數字）：[BLANK]',
        config: { accepted: ['365'], placeholder: '輸入數字' },
        answer: '365',
        hint: '65 + 80 = 145，再加 60 = 205，再加 90 = 295，最後加 70！',
        explanation: '1 號趙一的五科總分是 365 分，這是講義用來驗收 H2 公式是否正確的第一個關鍵檢查點。'
      },
      {
        id: 'S05-Q5',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '新手寫 SUM 公式時常犯一些小錯，導致出現錯誤訊息或算錯分數！',
        prompt: '請將「錯誤寫法」拖曳配對到「會發生的問題」：',
        config: {
          pairs: [
            { item: 'SUM(C2:G2)（漏打等號）', slot: '被當作普通純文字顯示，不會進行計算' },
            { item: '=SUM(A2:G2)（多算 A、B 欄）', slot: '把座號「1」也加進總分裡，結果多 1 分' },
            { item: '=SUM(C2,G2)（冒號打成逗號）', slot: '只加了國文與自然兩科，漏掉英數社三科' }
          ]
        },
        answer: '漏等號=純文字 / 含A2=座號被加進去 / 打成逗號=只算頭尾兩格',
        hint: '冒號「:」代表連續範圍「到」，逗號「,」只代表「和」。',
        explanation: '寫函數務必記住三鐵律：1) 等號開頭；2) 範圍只框分數欄（C2:G2）；3) 連續範圍用冒號「:」。'
      }
    ]
  },

  // ==========================================================================
  // 第 6 關：技巧 4 個人與各科平均・AVERAGE 橫向與縱向雙修
  // ==========================================================================
  {
    stageId: 'S06',
    stageNum: 6,
    skillRef: '技巧 4：個人與各科平均',
    title: '平均大師・AVERAGE 雙修',
    icon: 'fa-scale-balanced',
    subtitle: '精準運用 =AVERAGE(C2:G2) 算個人平均與 =AVERAGE(C2:C16) 算各科平均',
    questions: [
      {
        id: 'S06-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '算完個人總分後，要在 I2 計算 1 號同學趙一的五科「個人平均分數」。',
        prompt: '請在模擬試算表 I2 的公式列（fx）中輸入計算個人平均的 AVERAGE 公式：',
        config: {
          targetCell: 'I2',
          accepted: ['=AVERAGE(C2:G2)'],
          displayAnswer: '=AVERAGE(C2:G2)',
          expectedValue: '73.0',
          showSums: true,
          previewRows: 7
        },
        answer: '=AVERAGE(C2:G2)',
        hint: '小心不要把 H2（總分）框進去！平均只要算國文 C2 到自然 G2 五科。',
        explanation: 'I2 輸入 =AVERAGE(C2:G2) 算出 73.0 分；若誤框成 C2:H2，會把總分 365 一起算平均而嚴重爆表！'
      },
      {
        id: 'S06-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '接著來到表格最底部的第 17 列，我們要在 C17 計算全班 15 位同學的「國文平均」。',
        prompt: '請在模擬試算表 C17 的公式列（fx）中輸入計算全班國文平均的公式：',
        config: {
          targetCell: 'C17',
          accepted: ['=AVERAGE(C2:C16)'],
          displayAnswer: '=AVERAGE(C2:C16)',
          expectedValue: '74.1',
          showSums: true,
          previewRows: 17,
          compactView: true
        },
        answer: '=AVERAGE(C2:C16)',
        hint: '1 號在 C2、15 號在 C16，切記不能框到自己 C17（否則會產生循環參照錯誤）！',
        explanation: 'C17 輸入 =AVERAGE(C2:C16) 即可算出全班 15 人的國文平均 74.1 分（74.07）。'
      },
      {
        id: 'S06-Q3',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: 'C17 的國文平均算好了！現在想一口氣把英文、數學、社會、自然四科的平均（D17:G17）也算出來。',
        prompt: '請點擊或拖曳 C17 右下角的「藍色填滿控點」，向右複製公式到 G17！',
        config: { mode: 'autofill', sourceRange: 'C17:C17', targetEndCell: 'G17', fillType: 'subject_avg', previewRows: 17, compactView: true },
        answer: '從 C17 向右拖曳填滿控點至 G17',
        hint: '點擊 C17 右下角藍色填滿控點，再點擊自然平均格 G17 即可向右自動複製公式！',
        explanation: '向右拖曳時，公式的欄名會自動變換：D17 變 =AVERAGE(D2:D16)、E17 變 =AVERAGE(E2:E16)…一直到 G17！'
      },
      {
        id: 'S06-Q4',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '向右拖曳公式完成後，查看第 17 列的五科平均：國文 74.1、英文 74.1、數學 59.1、社會 84.5、自然 73.7。',
        prompt: '請問哪一個科目的全班平均分數「最低且不及格」？（填兩個中文字科目名稱）：[BLANK]',
        config: { accepted: ['數學', '數學科'], placeholder: '例如：國文' },
        answer: '數學',
        hint: '看一看五科平均裡哪一科低於 60 分（59.1 分）？',
        explanation: '全班數學平均只有 59.1 分，是五科當中唯一低於 60 分的科目；社會平均 84.5 分則是最高！'
      },
      {
        id: 'S06-Q5',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '分清楚每個平均儲存格對應的公式範圍，才不會算錯方向！',
        prompt: '請將目標儲存格與正確的 AVERAGE 公式配對：',
        config: {
          pairs: [
            { item: 'I2（1 號趙一的個人平均）', slot: '=AVERAGE(C2:G2)' },
            { item: 'C17（全班國文平均）', slot: '=AVERAGE(C2:C16)' },
            { item: 'E17（全班數學平均）', slot: '=AVERAGE(E2:E16)' },
            { item: 'H17（全班總分平均）', slot: '=AVERAGE(H2:H16)' }
          ]
        },
        answer: 'I2=C2:G2 / C17=C2:C16 / E17=E2:E16 / H17=H2:H16',
        hint: '個人平均是「橫向」五科（C 到 G），各科平均是「縱向」15 人（2 到 16 列）。',
        explanation: '個人平均看同一列（橫向 C2:G2），各科平均看同一欄（縱向 第2列到第16列），概念清楚就不易出錯。'
      }
    ]
  },

  // ==========================================================================
  // 第 7 關：技巧 5 數值格式統一・小數點後一位
  // ==========================================================================
  {
    stageId: 'S07',
    stageNum: 7,
    skillRef: '技巧 5：數值格式統一',
    title: '精準小數點・格式統一',
    icon: 'fa-sliders',
    subtitle: '將個人平均與各科平均統一調整為小數點後一位，報表整齊不雜亂',
    questions: [
      {
        id: 'S07-Q1',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '剛算出來的 C17 國文平均顯示成「74.06666667」，長短不一超級難看！我們要統一成小數點後 1 位（74.1）。',
        prompt: '已為你框選平均區 C17:I17，請點擊工具列上的「減少小數位數（.0←）」按鈕！',
        config: { mode: 'toolbar', preSelectedRange: 'C17:I17', targetTool: 'dec_decimal', showSums: true, showAvgs: true, previewRows: 17, compactView: true },
        answer: '點擊工具列「減少小數位數」按鈕',
        hint: '工具列上有兩個相鄰按鈕：「.0←（減少小數位數）」與「.00→（增加小數位數）」。',
        explanation: '使用「減少小數位數」按鈕可將過長的小數（如 74.066667）四捨五入顯示為精簡的 74.1，版面立刻整齊！'
      },
      {
        id: 'S07-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '相反地，1 號趙一的平均 73 和 2 號錢二的平均 77 因為剛好整除，沒顯示小數點，跟 77.6 對不齊！',
        prompt: '已為你框選 I2:I16，若要讓整數「73」統一補出小數點後一位顯示成「73.0」，應點擊工具列哪個按鈕？',
        config: { mode: 'toolbar', preSelectedRange: 'I2:I16', targetTool: 'inc_decimal', showSums: true, showAvgs: true, previewRows: 8 },
        answer: '點擊工具列「增加小數位數」按鈕',
        hint: '要讓「73」多出一位小數變成「73.0」，需要點擊「增加小數位數（.00→）」。',
        explanation: '對齊小數位數時，先調整為相同位數（0.0 格式），像 73 會顯示成 73.0，所有數字的小數點就能排成一直線！'
      },
      {
        id: 'S07-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '社會科 15 人總分為 1267 分，除以 15 得到 84.466666…。',
        prompt: '將 F17（社會平均）設為小數點後一位，畫面會四捨五入顯示成多少？（填一位小數）：[BLANK]',
        config: { accepted: ['84.5'], placeholder: '例如 84.5' },
        answer: '84.5',
        hint: '看小數點第二位是 6，四捨五入要進位喔！',
        explanation: '84.4666… 取到小數點後一位四捨五入為 84.5，是全班五科平均最高分。'
      },
      {
        id: 'S07-Q4',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '在 Google 試算表中，調整「數值格式」只改變「顯示外觀」，底層真實小數仍會保留用於計算。',
        prompt: '請將下列「真實數值」配對到「設定小數點後一位」的顯示結果：',
        config: {
          pairs: [
            { item: '74.066667（國文平均）', slot: '74.1' },
            { item: '59.066667（數學平均）', slot: '59.1' },
            { item: '73.733333（自然平均）', slot: '73.7' },
            { item: '73（趙一平均）', slot: '73.0' }
          ]
        },
        answer: '74.067→74.1 / 59.067→59.1 / 73.733→73.7 / 73→73.0',
        hint: '注意 73.733 的第二位小數是 3，要捨去變成 73.7！',
        explanation: '統一小數位數能讓整欄數字的小數點整齊對齊，這是正式成績報表的基本美學規範。'
      },
      {
        id: 'S07-Q5',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '如果你想透過上方「格式」選單，直接將 I2:I16 與 C17:I17 套用成「0.0」自訂數字格式。',
        prompt: '請將透過選單統一小數格式的正確操作步驟排序：',
        config: {
          steps: [
            '選取需要統一格式的平均值儲存格（如 I2:I16）',
            '點擊上方功能表「格式」→「數字」',
            '點選「自訂數字格式」或工具列的減少/增加小數位數按鈕',
            '輸入「0.0」並套用，確認所有平均皆齊一顯示到小數第一位'
          ]
        },
        answer: '選取平均格 ➔ 格式→數字 ➔ 自訂數字格式 ➔ 輸入0.0套用',
        hint: '先選範圍，再進「格式 → 數字」，最後指定 0.0 格式。',
        explanation: '除了工具列快速按鈕，使用「格式 → 數字 → 自訂數字格式」輸入 0.0 可以一次精準強制對齊一位小數。'
      }
    ]
  },

  // ==========================================================================
  // 第 8 關：技巧 6（上）絕對參照奧義・F4 與 $ 鎖定符號
  // ==========================================================================
  {
    stageId: 'S08',
    stageNum: 8,
    skillRef: '技巧 6：排名公式與絕對參照',
    title: '絕對參照奧義・F4 鎖定術',
    icon: 'fa-lock',
    subtitle: '搞懂相對參照與絕對參照差異，掌握 $ 符號與 F4 快速鎖定範圍',
    questions: [
      {
        id: 'S08-Q1',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '寫排名公式時，如果不把全班總分範圍 H2:H16 鎖定，往下複製到第 2 位同學時，比較範圍就會跑偏成 H3:H17！',
        prompt: '在 Google 試算表公式中，用來「鎖定欄或列」的絕對參照符號是哪一個鍵盤符號？[BLANK]',
        config: { accepted: ['$'], placeholder: '輸入單一符號' },
        answer: '$',
        hint: '長得像美金錢字號的那個符號（Shift + 4）。',
        explanation: '錢字號「$」就像一把鎖頭！寫在欄前面鎖欄（$H），寫在列前面鎖列（$2），兩者都加（$H$2）就是完全鎖定的絕對參照。'
      },
      {
        id: 'S08-Q2',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '在輸入完 H2:H16 之後，不用自己慢慢打四個 $ 符號，鍵盤上有一顆超神功能鍵按一下就能自動幫你加上 $H$2:$H$16！',
        prompt: '請問這顆快速切換絕對參照的鍵盤快捷鍵是哪一顆？（例如 F1）：[BLANK]',
        config: { accepted: ['F4', 'Fn+F4'], placeholder: '輸入功能鍵如 F4' },
        answer: 'F4',
        hint: '在鍵盤最上排 F1～F12 中間靠左（筆電有時需搭配 Fn 鍵）。',
        explanation: '在公式編輯狀態下反白 H2:H16 後按一次 F4，就會瞬間變成 $H$2:$H$16，是試算表必背神鍵！'
      },
      {
        id: 'S08-Q3',
        type: 'fill_blank',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '為了幫全班 15 人排名，全班總分落在 H2 到 H16，我們必須把這個範圍「完全鎖定（欄與列都鎖）」。',
        prompt: '請寫出「H2:H16 完全絕對參照」的正確寫法：[BLANK]',
        config: { accepted: ['$H$2:$H$16'], placeholder: '例如 $A$1:$A$10' },
        answer: '$H$2:$H$16',
        hint: '起點 H2 與終點 H16 的英文字母前面和數字前面都要各加一個 $！',
        explanation: '$H$2:$H$16 確保公式不論向下複製到 J3、J4 還是 J16，永遠都是跟全班 15 人的總分範圍比較，絕不跑偏！'
      },
      {
        id: 'S08-Q4',
        type: 'drag_match',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '把公式從第 2 列往下複製到第 3 列時，有沒有加 $ 結果天差地遠！',
        prompt: '請將下列參照寫法，配對到「向下複製一列後」的變化結果：',
        config: {
          pairs: [
            { item: 'H2（相對參照）', slot: '自動變成 H3（跟著換下一位同學）' },
            { item: '$H$2:$H$16（絕對參照）', slot: '維持 $H$2:$H$16（全班比較範圍鎖死不動）' },
            { item: 'H2:H16（忘記鎖定）', slot: '跑掉變成 H3:H17（漏掉1號又多算平均列！）' }
          ]
        },
        answer: 'H2→H3 / $H$2:$H$16→維持不變 / H2:H16→跑偏成H3:H17',
        hint: '有加 $ 的不會動，沒加 $ 的列號會自動 +1。',
        explanation: '在 =RANK(H2, $H$2:$H$16) 中，第一個參數 H2 不能鎖（每個人要查自己的總分），第二個範圍必須鎖定 $H$2:$H$16！'
      },
      {
        id: 'S08-Q5',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '你在 J2 正在寫排名公式，準備用滑鼠框選範圍並搭配 F4 鍵鎖定。',
        prompt: '請將「輸入範圍並按 F4 鎖定」的流暢操作順序排好：',
        config: {
          steps: [
            '在 J2 輸入 =RANK(H2, ',
            '用滑鼠從 H2 拖曳框選到 H16',
            '立刻按下鍵盤上的 F4 鍵，畫面自動轉為 $H$2:$H$16',
            '補上右括號「)」並按 Enter 完成排名公式'
          ]
        },
        answer: '輸入 =RANK(H2, ➔ 框選H2:H16 ➔ 按F4鎖定 ➔ 補)按Enter',
        hint: '框選完 H2:H16 的瞬間直接按 F4 最順手！',
        explanation: '框選完比較範圍立刻按 F4 是老師最推薦的實作節奏，既快速又不會漏掉任何一個 $ 符號。'
      }
    ]
  },

  // ==========================================================================
  // 第 9 關：技巧 6（下）榮譽排行榜・=RANK(H2, $H$2:$H$16) 實戰
  // ==========================================================================
  {
    stageId: 'S09',
    stageNum: 9,
    skillRef: '技巧 6：排名公式與絕對參照',
    title: '榮譽排行榜・RANK 實戰',
    icon: 'fa-trophy',
    subtitle: '實作 =RANK(H2, $H$2:$H$16) 排出全班名次並驗收前三強',
    questions: [
      {
        id: 'S09-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '來到 J2（1 號趙一的名次欄位），請寫出包含絕對參照的完整 RANK 排名公式！',
        prompt: '請在 J2 的公式列（fx）輸入排名公式（支援點擊下方 F4 快速鎖定鈕）：',
        config: {
          targetCell: 'J2',
          accepted: ['=RANK(H2,$H$2:$H$16)', '=RANK(H2,$H$2:$H$16,0)'],
          displayAnswer: '=RANK(H2, $H$2:$H$16)',
          expectedValue: '8',
          f4Helper: true,
          showSums: true,
          showAvgs: true,
          previewRows: 9
        },
        answer: '=RANK(H2, $H$2:$H$16)',
        hint: '語法為 =RANK(個人總分, 鎖定的全班總分範圍)，也就是 H2 與 $H$2:$H$16，中間用逗號隔開！',
        explanation: '輸入 =RANK(H2, $H$2:$H$16) 後，1 號趙一（總分 365）在全班 15 人中排名第 8 名。'
      },
      {
        id: 'S09-Q2',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: 'J2 的排名公式已經寫好（=RANK(H2, $H$2:$H$16)），現在要把它複製給全班 15 位同學！',
        prompt: '請拖曳（或點擊）J2 右下角的藍色填滿控點，向下複製公式至 J16！',
        config: { mode: 'autofill', sourceRange: 'J2:J2', targetEndCell: 'J16', fillType: 'rank_formula', showSums: true, showAvgs: true, previewRows: 17, compactView: true },
        answer: '從 J2 向下拖曳填滿控點至 J16',
        hint: '點擊 J2 右下角藍色小方點，再點擊 15 號的名次格 J16（不要拉到平均列 J17 喔）。',
        explanation: '因為範圍已用 $H$2:$H$16 鎖定，下拉至 J16 後全班 1～15 號的名次都會精準無誤地算出來！'
      },
      {
        id: 'S09-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '排名計算完成！對照班級成績單，請找出全班總分最高（第 1 名）的同學。',
        prompt: '請問全班第 1 名是哪一位同學？（填兩字姓名，例如 趙一）：[BLANK]',
        config: { accepted: ['王八'], placeholder: '輸入同學姓名' },
        answer: '王八',
        hint: '可以打開右上角「參考成績單」查看誰的總分高達 399 分（8 號）！',
        explanation: '8 號王八五科總分 399 分（平均 79.8），勇奪全班第 1 名！第 2 名是林九（396 分）、第 3 名是孫三（388 分）。'
      },
      {
        id: 'S09-Q4',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '核對講義中的關鍵驗收數據，確認你算出的班級名次完全吻合！',
        prompt: '請將同學與他們在班級成績單中的正確總分與名次配對：',
        config: {
          pairs: [
            { item: '8 號 王八', slot: '總分 399 分・第 1 名' },
            { item: '9 號 林九', slot: '總分 396 分・第 2 名' },
            { item: '3 號 孫三', slot: '總分 388 分・第 3 名' },
            { item: '12 號 陳乙', slot: '總分 319 分・第 15 名' }
          ]
        },
        answer: '王八=399(第1) / 林九=396(第2) / 孫三=388(第3) / 陳乙=319(第15)',
        hint: '總分越高名次數字越小（第 1 名最高），319 分墊底為第 15 名。',
        explanation: 'RANK 預設由高到低排名（分數最高為第 1 名），核對這四位關鍵同學即可快速確認整欄公式無誤！'
      },
      {
        id: 'S09-Q5',
        type: 'fill_blank',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '阿明寫排名時不小心少鎖了範圍，寫成 =RANK(H2, H2:H16) 就往下拉，結果 15 號許戊（369 分）竟然變成「第 1 名」！',
        prompt: '請問當公式複製到 J16 時，原本的 H2:H16 跑掉變成了哪個錯誤範圍？（例如 H10:H24）：[BLANK]',
        config: { accepted: ['H16:H30'], placeholder: '例如 H16:H30' },
        answer: 'H16:H30',
        hint: '從第 2 列往下拉了 14 列到第 16 列，起點 2+14=16，終點 16+14=30！',
        explanation: '沒加 $ 鎖定時，J16 的比較範圍跑成 H16:H30（下面都是空白格），等於許戊只跟自己比，當然變成假的第 1 名！'
      }
    ]
  },

  // ==========================================================================
  // 第 10 關：技巧 7 紅牌預警雷達・條件式格式設定
  // ==========================================================================
  {
    stageId: 'S10',
    stageNum: 10,
    skillRef: '技巧 7：條件式格式設定',
    title: '紅牌預警雷達・不及格標記',
    icon: 'fa-triangle-exclamation',
    subtitle: '針對 C2:G16 設定「小於 60」紅字紅底，一秒揪出全班不及格科目',
    questions: [
      {
        id: 'S10-Q1',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '老師要你使用「條件式格式」自動把所有不及格的單科成績標成紅字紅底，第一步要先框選正確的「套用範圍」！',
        prompt: '請在模擬試算表中，框選「全班 15 位同學的五科原始成績範圍」（切勿框到座號、總分或第 17 列平均）！',
        config: { mode: 'range', targetRange: 'C2:G16', showSums: true, showAvgs: true, showRanks: true, previewRows: 17, compactView: true },
        answer: 'C2:G16',
        hint: '起點是 1 號趙一的國文（C2），終點是 15 號許戊的自然（G16）。',
        explanation: '套用範圍一定要精準選在 C2:G16！如果誤框到 A 欄座號（1~15 都小於 60）或 J 欄名次（1~15 也都小於 60），整個表格都會亮紅燈！'
      },
      {
        id: 'S10-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '已經幫你框選好五科成績區 C2:G16，現在要打開條件式格式設定面板來建立「小於 60 變紅」規則。',
        prompt: '請點擊模擬工具列中的「條件式格式（小於 60 紅字紅底）」按鈕立即套用預警規則！',
        config: { mode: 'toolbar', preSelectedRange: 'C2:G16', targetTool: 'cond_format', showSums: true, showAvgs: true, showRanks: true, previewRows: 17, compactView: true },
        answer: '套用「格式 → 條件式格式：小於 60 → 紅字紅底」',
        hint: '點擊上方工具列上的「條件式格式」按鈕，觀察哪些儲存格瞬間亮起紅色警報！',
        explanation: '套用「小於 60」條件式格式後，所有不及格分數會自動變紅底紅字，且未來補考及格改成 60 分時，紅底還會自動消失！'
      },
      {
        id: 'S10-Q3',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '在 Google 試算表中建立不及格預警規則時，步驟順序非常重要。',
        prompt: '請將「設定不及格紅字紅底條件式格式」的步驟依序排列：',
        config: {
          steps: [
            '框選五科原始成績範圍 C2:G16',
            '點擊上方功能表「格式」→「條件式格式」',
            '格式規則選「小於」，並在數值框輸入「60」',
            '設定格式樣式為「淺紅底色＋深紅粗體字」並按完成'
          ]
        },
        answer: '框選C2:G16 ➔ 格式→條件式格式 ➔ 小於 60 ➔ 紅底紅字按完成',
        hint: '先框選目標範圍，再進「格式 → 條件式格式」，設條件為「小於」而非「小於或等於」喔！',
        explanation: '特別注意 60 分算及格！所以條件一定要選「小於 (Less than)」60，如果誤選「小於或等於」，趙一數學 60 分和陳乙自然 60 分就會被冤枉標紅！'
      },
      {
        id: 'S10-Q4',
        type: 'fill_blank',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '條件式格式設定完成！現在來驗收這份 15 人班級成績單（C2:G16）總共揪出了幾個不及格（小於 60）的紅底儲存格。',
        prompt: '請查看參考成績單計算，C2:G16 中小於 60 分的儲存格共有幾格？（填阿拉伯數字）：[BLANK]',
        config: { accepted: ['9'], placeholder: '輸入格數' },
        answer: '9',
        hint: '國文不及格有 3 人（李四59、陳乙47、楊丁58），數學不及格有 6 人（50、51、45、49、41、53），合起來共幾格？',
        explanation: 'C2:G16 共有 9 個不及格儲存格（國文 3 格＋數學 6 格）；英、社、自三科全班無人不及格，趙一數學 60 與陳乙自然 60 剛好及格不亮紅！'
      },
      {
        id: 'S10-Q5',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '條件式格式一旦設錯條件或範圍，就會出現搞笑的誤判狀況！',
        prompt: '請將「錯誤設定」配對到「會發生的慘劇」：',
        config: {
          pairs: [
            { item: '條件誤選「小於或等於 60」', slot: '剛好及格的 60 分（如趙一數學、陳乙自然）也被標紅' },
            { item: '範圍誤框成 A2:J16', slot: '座號 1～15 與名次 1～15 因為小於 60 全部變紅' },
            { item: '用手動油漆桶一格格塗紅', slot: '補考改成 75 分後不會自動恢復白底，還要手動改' }
          ]
        },
        answer: '小於等於60=誤標及格 / 框到A與J欄=座號名次全紅 / 手動塗色=不會自動更新',
        hint: '條件式格式最大的優勢就是「動態自動偵測數值變化」。',
        explanation: '用條件式格式取代手動塗色，不僅一秒完成全班篩檢，成績更新時顏色也會即時自動聯動！'
      }
    ]
  },

  // ==========================================================================
  // 第 11 關：技巧 8 秩序特攻隊・篩選器與總分排序
  // ==========================================================================
  {
    stageId: 'S11',
    stageNum: 11,
    skillRef: '技巧 8：資料排序與篩選',
    title: '秩序特攻隊・篩選與排序',
    icon: 'fa-arrow-down-wide-short',
    subtitle: '避開第 17 列平均列框選 A1:J16 建立篩選器，依總分由高到低排序',
    questions: [
      {
        id: 'S11-Q1',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '準備建立篩選器來依總分高低排序！最關鍵的一步是「絕不能把第 17 列的各科平均列框進來」，否則平均列會被當成學生一起排到中間！',
        prompt: '請在模擬試算表中，精準框選建立篩選器的正確資料範圍（含標題列與 15 位學生，避開第 17 列）！',
        config: { mode: 'range', targetRange: 'A1:J16', showSums: true, showAvgs: true, showRanks: true, previewRows: 17, compactView: true },
        answer: 'A1:J16',
        hint: '起點是左上角標題 A1，終點是 15 號許戊的名次 J16，千萬別拉到第 17 列！',
        explanation: '建立篩選器前務必先框選 A1:J16（含標題列與 15 位學生），刻意排除第 17 列的「平均」，平均列才會乖乖留在最底端！'
      },
      {
        id: 'S11-Q2',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '已經框選好 A1:J16 了，現在要為這個範圍套用篩選器（標題列會出現倒三角形漏斗圖示）。',
        prompt: '請點擊工具列上的「建立篩選器（漏斗圖示）」按鈕！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J16', targetTool: 'create_filter', showSums: true, showAvgs: true, showRanks: true, previewRows: 10 },
        answer: '點擊工具列「建立篩選器」按鈕',
        hint: '找一下工具列上像「漏斗」形狀的圖示。',
        explanation: '建立篩選器後，A1:J1 每個標題格右側都會出現小漏斗（三條遞減橫線），點擊就能進行單欄排序或條件篩選！'
      },
      {
        id: 'S11-Q3',
        type: 'sheet_click',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '篩選器已開啟！現在要讓全班同學依照「總分（H 欄）」由最高分排到最低分（讓第 1 名王八排在最上面）。',
        prompt: '請點擊工具列上的「依總分由高到低排序（Z → A）」按鈕，觀察全班名次瞬間重排！',
        config: { mode: 'toolbar', preSelectedRange: 'A1:J16', targetTool: 'sort_desc', showSums: true, showAvgs: true, showRanks: true, previewRows: 10 },
        answer: '點擊 H 欄漏斗 → 排序 Z → A（由高到低）',
        hint: '在 Google 試算表中，數字「由高到低（遞減）」對應的是「排序 Z → A」！',
        explanation: 'A → Z 代表由小到大（遞增），Z → A 代表由大到小（遞減）；依總分 Z → A 排序後，第 1 名王八(399)、第 2 名林九(396)、第 3 名孫三(388)會立刻排在前三列！'
      },
      {
        id: 'S11-Q4',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '老師請你完整示範一次「安全排序班級總分」的標準流程，確保學生姓名跟分數不會錯位、平均列也不會亂跑。',
        prompt: '請將正確的排序與篩選步驟由先到後排列：',
        config: {
          steps: [
            '框選包含標題與全班學生的 A1:J16（刻意避開第 17 列平均列）',
            '點擊工具列「建立篩選器」圖示（或資料 → 建立篩選器）',
            '點擊 H1「總分」標題旁的綠色篩選漏斗圖示',
            '點選「排序 Z → A」，確認第 1 名王八排到最上方且第 17 列平均仍在最底端'
          ]
        },
        answer: '框選A1:J16 ➔ 建立篩選器 ➔ 點H1漏斗 ➔ 排序 Z → A',
        hint: '先框選安全範圍 → 開篩選器 → 點總分漏斗 → 選 Z → A。',
        explanation: '透過 A1:J16 整表建立篩選器排序，Google 試算表會讓每一列的座號、姓名、五科分數、總分、平均、名次整列同步移動，絕不會張冠李戴！'
      },
      {
        id: 'S11-Q5',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '完成依「總分由高到低（Z → A）」排序後，全班前 3 名依序浮現在第 2、3、4 列。',
        prompt: '請問排序後排在第 4 列（全班第 3 名，總分 388 分）的是哪一位同學？（填兩字姓名）：[BLANK]',
        config: { accepted: ['孫三'], placeholder: '輸入兩字姓名' },
        answer: '孫三',
        hint: '第 1 名王八(399)在第 2 列、第 2 名林九(396)在第 3 列，那第 3 名(388)是幾號同學？',
        explanation: '依總分由高到低排序後，第 2 列是王八(399)、第 3 列是林九(396)、第 4 列是 3 號孫三(388)，一眼就能頒發前三名獎狀！'
      }
    ]
  },

  // ==========================================================================
  // 第 12 關：技巧 9 基本圖表（一）・各科平均直條圖
  // ==========================================================================
  {
    stageId: 'S12',
    stageNum: 12,
    skillRef: '技巧 9：各科平均直條圖',
    title: '圖表基礎（一）・各科直條圖',
    icon: 'fa-chart-column',
    subtitle: '按住 Ctrl 跨區選取 C1:G1 與 C17:G17，插入直條圖＋資料標籤呈現五科強弱',
    questions: [
      {
        id: 'S12-Q1',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '想畫「五科平均直條圖」，但科目名稱在第 1 列（C1:G1），五科平均卻在第 17 列（C17:G17），中間隔了 15 列學生資料！',
        prompt: '請在模擬試算表中，使用「跨區多選（按住 Ctrl 或開啟 Ctrl 多選鈕）」同時選取 C1:G1 與 C17:G17！',
        config: { mode: 'multi_range', targetRanges: ['C1:G1', 'C17:G17'], showSums: true, showAvgs: true, previewRows: 17, compactView: true },
        answer: '同時選取 C1:G1 與 C17:G17',
        hint: '先選 C1:G1（國文～自然標題），再開啟「Ctrl 跨區多選」選取 C17:G17（五科平均）！',
        explanation: '在 Google 試算表中，按住鍵盤 Ctrl 鍵（Mac 為 Cmd）即可同時選取不相連的兩個區塊，讓圖表同時抓到橫軸科目名稱與縱軸平均分數！'
      },
      {
        id: 'S12-Q2',
        type: 'chart_lab',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '現在進入「圖表實戰實驗室」！我們要完成一張能一眼看出「社會最強(84.5)、數學最弱(59.1)」的各科平均圖表。',
        prompt: '請在下方圖表實驗室選擇正確的「資料範圍」、將圖表類型設為「直條圖」，並勾選「顯示資料標籤」後套用！',
        config: {
          datasetType: 'subject_avg',
          rangeChoices: ['C1:G1, C17:G17', 'A1:G17', 'C2:G16', 'B1:B16, H1:H16'],
          targetRange: 'C1:G1, C17:G17',
          targetChartType: 'column',
          requireDataLabels: true
        },
        answer: '範圍 C1:G1, C17:G17 + 直條圖 + 顯示資料標籤',
        hint: '比較不同「類別（五科）」的數值高低，最適合用直條圖，且加上「資料標籤」能直接在柱子頂端秀出 74.1、59.1、84.5！',
        explanation: '直條圖搭配資料標籤能讓老師與同學不用對著左邊刻度猜數字，一秒看見數學平均 59.1 明顯凹陷、社會 84.5 遙遙領先！'
      },
      {
        id: 'S12-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '在 Windows 電腦的 Google 試算表中，要先選完 C1:G1，再同時加選不相鄰的 C17:G17。',
        prompt: '選取第二塊不相連的儲存格範圍時，左手必須按住鍵盤上的哪一顆鍵不放？（填英文鍵名）：[BLANK]',
        config: { accepted: ['Ctrl', 'Control', 'Cmd', 'Command'], placeholder: '例如 Ctrl' },
        answer: 'Ctrl',
        hint: '鍵盤最左下角，常用來搭配 C/V 複製貼上的那顆鍵！',
        explanation: '按住 Ctrl 鍵（Mac 為 Command 鍵）可進行「不連續多重選取」，是製作精準統計圖表的必備神技。'
      },
      {
        id: 'S12-Q4',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '圖表插入完成後，柱子上方原本沒有數字，我們要在圖表編輯器中幫它加上「資料標籤」。',
        prompt: '請將「製作各科平均直條圖並加上資料標籤」的完整步驟排序：',
        config: {
          steps: [
            '先框選 C1:G1，按住 Ctrl 鍵再框選 C17:G17',
            '點擊上方功能表「插入」→「圖表」',
            '在右側圖表編輯器「設定」分頁，將圖表類型設為「直條圖」',
            '切換到「自訂」→「數列」，勾選「資料標籤」顯示精確分數'
          ]
        },
        answer: 'Ctrl選C1:G1與C17:G17 ➔ 插入圖表 ➔ 選直條圖 ➔ 自訂→數列→勾選資料標籤',
        hint: '「資料標籤」藏在圖表編輯器的「自訂 → 數列」裡面！',
        explanation: '插入圖表後，右側編輯器分「設定（選圖表類型與範圍）」與「自訂（調標題、數列資料標籤、顏色）」兩大分頁。'
      },
      {
        id: 'S12-Q5',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '看著剛畫好的各科平均直條圖：國文 74.1、英文 74.1、數學 59.1、社會 84.5、自然 73.7。',
        prompt: '請問最高柱（社會 84.5）與最低柱（數學 59.1）兩科平均相差幾分？（填一位小數）：[BLANK]',
        config: { accepted: ['25.4'], placeholder: '例如 25.4' },
        answer: '25.4',
        hint: '算算看 84.5 - 59.1 等於多少！',
        explanation: '84.5 - 59.1 = 25.4 分！透過直條圖視覺化，原本藏在 75 個數字裡的 25.4 分巨大科別落差瞬間一目了然。'
      }
    ]
  },

  // ==========================================================================
  // 第 13 關：技巧 10（上）基本圖表（二）・全班總分橫條圖
  // ==========================================================================
  {
    stageId: 'S13',
    stageNum: 13,
    skillRef: '技巧 10：全班總分橫條圖／折線圖',
    title: '圖表基礎（二）・總分橫條圖',
    icon: 'fa-chart-bar',
    subtitle: '跨區選取姓名與總分製作橫條圖，優雅呈現 15 位同學的總分排行榜',
    questions: [
      {
        id: 'S13-Q1',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '現在要製作「全班 15 位同學總分橫條圖」，姓名在 B 欄、總分在 H 欄，同樣要避開第 17 列平均列！',
        prompt: '請在模擬試算表中，使用「Ctrl 跨區多選」同時選取 B1:B16（姓名）與 H1:H16（總分）！',
        config: { mode: 'multi_range', targetRanges: ['B1:B16', 'H1:H16'], showSums: true, showAvgs: true, previewRows: 17, compactView: true },
        answer: '同時選取 B1:B16 與 H1:H16',
        hint: '先選 B1:B16，開啟「Ctrl 跨區多選」後再選 H1:H16（切記不要選到第 17 列平均列喔）。',
        explanation: '選取 B1:B16 與 H1:H16（兩個區塊列數要完全一樣都是第 1～16 列），Google 試算表就能精準配對每位同學的姓名與總分！'
      },
      {
        id: 'S13-Q2',
        type: 'chart_lab',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '全班共有 15 位同學，若用直條圖橫著排 15 個姓名會全部擠在一起變斜字！改用「橫條圖」讓姓名直向排列會清楚超級多！',
        prompt: '請在圖表實驗室選擇正確的「全班姓名與總分範圍」、切換為「橫條圖」，並開啟「資料標籤」！',
        config: {
          datasetType: 'student_sums',
          rangeChoices: ['B1:B16, H1:H16', 'C1:G1, C17:G17', 'B1:B17, H1:H17', 'A1:B16'],
          targetRange: 'B1:B16, H1:H16',
          targetChartType: 'bar',
          requireDataLabels: true
        },
        answer: '範圍 B1:B16, H1:H16 + 橫條圖 + 資料標籤',
        hint: '橫條圖（長條向右延伸）最適合人數或類別很多、名稱需要清楚顯示的排行榜！',
        explanation: '當項目超過 8～10 個（如全班 15 位學生）時，改用橫條圖能讓每個名字水平完整呈現，搭配已排序的資料就像電競戰力排行榜！'
      },
      {
        id: 'S13-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '在資料視覺化中，選對圖表類型比把圖表調得花俏更重要！',
        prompt: '請將不同分析目的配對到最適合的圖表類型：',
        config: {
          pairs: [
            { item: '比較五個科目（數量少）的平均高低', slot: '直條圖 (Column Chart)' },
            { item: '比較全班 15 位學生（人數多）的總分排名', slot: '橫條圖 (Bar Chart)' },
            { item: '比較前 3 名同學在五科之間的起伏趨勢', slot: '折線圖 (Line Chart)' },
            { item: '呈現各類開銷佔總預算的「百分比結構」', slot: '圓餅圖 (Pie Chart)' }
          ]
        },
        answer: '五科平均=直條圖 / 15人總分=橫條圖 / 前3名起伏=折線圖 / 比例=圓餅圖',
        hint: '人數多用橫條圖不擠字、看連續起伏用折線圖、看比例佔比用圓餅圖。',
        explanation: '四大基本圖表各有專長：直條看少量類別比較、橫條看多項目排名、折線看趨勢起伏、圓餅看整體佔比。'
      },
      {
        id: 'S13-Q4',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '如果在選取全班總分橫條圖範圍時，不小心把 B17（平均）與 H17（365.4）也一起框進去了，雖然不會報錯，但視覺上會多出一條什麼？',
        prompt: '若只看全班 15 位學生的總分（王八 399 到陳乙 319），最高分與最低分相差幾分？（填整數）：[BLANK]',
        config: { accepted: ['80'], placeholder: '輸入數字' },
        answer: '80',
        hint: '第 1 名王八 399 分，第 15 名陳乙 319 分，399 - 319 = ？',
        explanation: '399 - 319 = 80 分！透過全班總分橫條圖，能直覺看出班上頭尾總分差距為 80 分，多數同學集中在 346～388 分之間。'
      },
      {
        id: 'S13-Q5',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '想讓全班總分橫條圖呈現「由上而下、從第 1 名排到第 15 名」的階梯美感！',
        prompt: '請將製作「階梯式全班總分橫條圖」的黃金流程排列正確：',
        config: {
          steps: [
            '先用篩選器將 A1:J16 依總分「Z → A（由高到低）」排序',
            '選取姓名 B1:B16，按住 Ctrl 再選取總分 H1:H16',
            '點擊「插入 → 圖表」，將圖表類型切換為「橫條圖」',
            '於「自訂 → 圖表與軸標題」輸入標題「全班總分排行榜」並開啟資料標籤'
          ]
        },
        answer: '先排序總分 ➔ Ctrl選B1:B16與H1:H16 ➔ 插入橫條圖 ➔ 加標題與資料標籤',
        hint: '先排好表格順序再畫橫條圖，圖表條柱就會自然由長到短整齊排列！',
        explanation: '未排序的橫條圖長短交錯不易比較；先將原始表格依總分排序再作圖，瞬間就能呈現專業階梯式排行！'
      }
    ]
  },

  // ==========================================================================
  // 第 14 關：技巧 10（下）進階視覺化・前 3 名五科折線圖與圖表判讀
  // ==========================================================================
  {
    stageId: 'S14',
    stageNum: 14,
    skillRef: '技巧 10：前 3 名五科折線圖延伸',
    title: '進階視覺化・前三強折線圖',
    icon: 'fa-chart-line',
    subtitle: '繪製王八、林九、孫三前 3 名五科折線圖，洞察學霸各科優勢與弱點',
    questions: [
      {
        id: 'S14-Q1',
        type: 'chart_lab',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '已經依總分排好序，第 2～4 列正好是全班前 3 名（王八、林九、孫三）！現在要畫一張圖同時比較這 3 位學霸在五科上的強弱曲線。',
        prompt: '請在圖表實驗室選擇「前 3 名姓名與五科成績範圍（B1:G4）」並切換為「折線圖」！',
        config: {
          datasetType: 'top3_line',
          rangeChoices: ['B1:G4', 'A1:J17', 'C1:G1, C17:G17', 'B1:B16, H1:H16'],
          targetRange: 'B1:G4',
          targetChartType: 'line',
          requireDataLabels: false
        },
        answer: '範圍 B1:G4 + 折線圖',
        hint: '排序後第 1 列是標題、第 2～4 列是前 3 名，涵蓋姓名(B)到自然(G)就是 B1:G4！',
        explanation: '使用折線圖對比 B1:G4，會出現三條不同顏色的折線，一眼就能發現三位學霸的「共同罩門」全都在數學（62～65 分）！'
      },
      {
        id: 'S14-Q2',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '觀察前 3 名五科折線圖的數據：王八(94,81,65,80,79)、林九(86,79,63,88,80)、孫三(81,84,62,85,76)。',
        prompt: '三位前 3 名同學的折線都不約而同在「哪一個科目」出現明顯深谷？（填兩字科目名）：[BLANK]',
        config: { accepted: ['數學', '數學科'], placeholder: '例如：英文' },
        answer: '數學',
        hint: '看看三個人的五科分數中，哪一科都掉到 62～65 分？',
        explanation: '就連全班前 3 名在數學也只拿到 65、63、62 分，由此可驗證這次數學段考整體難度偏高，這就是圖表數據分析的價值！'
      },
      {
        id: 'S14-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '畫好前 3 名五科折線圖時，如果發現 X 軸變成了「人名」、三條線變成「五個科目」，只要按一個關鍵核取方塊就能翻轉過來！',
        prompt: '請將「圖表編輯器自訂項目」配對到正確用途：',
        config: {
          pairs: [
            { item: '切換列／欄 (Switch rows/columns)', slot: '把 X 軸與圖例互換（讓五科在橫軸、三位同學各一條線）' },
            { item: '圖表與軸標題', slot: '修改圖表主標題、水平軸標題與垂直軸標題' },
            { item: '圖例 (Legend)', slot: '顯示不同顏色線條分別代表王八、林九或孫三' },
            { item: '垂直軸最小值／最大值', slot: '調整 Y 軸刻度範圍（例如設為 40～100 讓差異更明顯）' }
          ]
        },
        answer: '切換列欄=互換軸與線條 / 標題=命名 / 圖例=辨識顏色 / 垂直軸=調刻度',
        hint: '「圖例」就是告訴觀眾哪種顏色代表誰的小標籤！',
        explanation: '畫多數列折線圖時，「切換列／欄」是最常救場的選項，能立刻決定要以「科目」還是「人名」作為 X 軸。'
      },
      {
        id: 'S14-Q4',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '從前 3 名折線圖比較「英文科」：王八 81 分、林九 79 分、孫三 84 分。',
        prompt: '請問在前 3 名之中，英文單科表現最突出（84 分）的是哪一位同學？（填兩字姓名）：[BLANK]',
        config: { accepted: ['孫三'], placeholder: '輸入兩字姓名' },
        answer: '孫三',
        hint: '雖然孫三總分排第 3，但他的英文拿到 84 分超越王八與林九！',
        explanation: '透過折線圖交叉點能發現「單科亮點」：王八強在國文(94)、林九強在社會(88)與自然(80)、孫三強在英文(84)！'
      },
      {
        id: 'S14-Q5',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '想讓前 3 名折線圖更精美、直接貼進 Google 簡報做課堂報告。',
        prompt: '請將「製作並優化前 3 名五科折線圖」的操作步驟依序排列：',
        config: {
          steps: [
            '確認表格已依總分排序，框選前 3 名區域 B1:G4',
            '點選「插入 → 圖表」並將類型改為「折線圖」',
            '若橫軸不是科目，勾選「切換列／欄」讓三條線分別代表三位同學',
            '在「自訂 → 數列」加上資料點標記，並將圖表移至表格右側空白處避免遮擋數字'
          ]
        },
        answer: '框選B1:G4 ➔ 插入折線圖 ➔ 視需要切換列欄 ➔ 加資料點並移至空白處',
        hint: '畫好的圖表預設會蓋住成績單，最後記得拖移到空白處排版！',
        explanation: '把完成後的直條圖、橫條圖、折線圖整齊排在資料表右側或下方（或移至獨立圖表工作表），整份成品就具備簡報級水準！'
      }
    ]
  },

  // ==========================================================================
  // 第 15 關：終極神盾總驗收・班級成績單全方位除錯大師
  // ==========================================================================
  {
    stageId: 'S15',
    stageNum: 15,
    skillRef: '十大技巧綜合總驗收與除錯',
    title: '終極神盾・全能除錯總驗收',
    icon: 'fa-crown',
    subtitle: '挑戰真實課堂最常踩雷的 5 大除錯任務，贏取 Google 試算表大師徽章！',
    questions: [
      {
        id: 'S15-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '【終極除錯 1】同學在 I17（全班總平均的平均值）忘記填公式了，請幫他把這張班級成績單的最後一塊拼圖補上！',
        prompt: '請在模擬試算表 I17 的公式列（fx）輸入計算全班 15 位同學「個人平均之總平均」的公式：',
        config: {
          targetCell: 'I17',
          accepted: ['=AVERAGE(I2:I16)', '=AVERAGE(C17:G17)'],
          displayAnswer: '=AVERAGE(I2:I16)',
          expectedValue: '73.1',
          showSums: true,
          showAvgs: true,
          showRanks: true,
          previewRows: 17,
          compactView: true
        },
        answer: '=AVERAGE(I2:I16)',
        hint: '個人平均落在 I2 到 I16，用 AVERAGE 算出全班總平均 73.1 分！',
        explanation: '無論是 =AVERAGE(I2:I16) 還是 =AVERAGE(C17:G17)，精準驗收值都是 73.1 分（73.08），兩者互相驗算一致代表整張成績單零誤差！'
      },
      {
        id: 'S15-Q2',
        type: 'drag_match',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '【終極除錯 2】班上四位同學舉手求救，請你化身為資訊科技小老師，一秒診斷他們的報錯或異常！',
        prompt: '請將「異常現象」配對到「真正的除錯對策」：',
        config: {
          pairs: [
            { item: '第 15 名拉完排名竟變第 1 名', slot: 'RANK 第二參數忘記按 F4 鎖成 $H$2:$H$16' },
            { item: '總分排序完，第 17 列「平均」跑去第 8 列', slot: '建立篩選器時誤框成 A1:J17，應改框 A1:J16' },
            { item: '座號 1～15 號全部亮起紅底紅字', slot: '條件式格式套用範圍框到 A 欄，應只設 C2:G16' },
            { item: '分數格變成滿滿的 #######', slot: '欄寬太窄顯示不下，在欄標邊界雙擊自動調整欄寬' }
          ]
        },
        answer: '假第1名=忘按F4 / 平均亂跑=框到17列 / 座號變紅=條件範圍框太大 / ###=調欄寬',
        hint: '這四題就是國中試算表實作課最常發生的四大經典地雷！',
        explanation: '能精準排查「絕對參照、排序排除總計列、條件範圍、欄寬不足」四大問題，代表你已經真正融會貫通十大技巧！'
      },
      {
        id: 'S15-Q3',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '【終極除錯 3】老師要檢查哪一位同學的「單科分數是全班最低分（41 分）」，好安排數學補救教學！',
        prompt: '請在下方完整班級成績單中，直接點擊全班單科最低分「41 分（11 號郭甲的數學）」所在的儲存格！',
        config: { mode: 'cell', targetCell: 'E12', showSums: true, showAvgs: true, showRanks: true, showCondFormat: true, previewRows: 17, compactView: true },
        answer: 'E12',
        hint: '數學在 E 欄，11 號郭甲在第 12 列（11+1=12），看看哪一格紅底數字是 41！',
        explanation: '11 號郭甲國文高達 95 分（全班最高），但數學 E12 只有 41 分（全班最低），透過條件式格式與表格分析馬上就能精準診斷學習落差！'
      },
      {
        id: 'S15-Q4',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '【終極除錯 4】從空白工作表到產出完整班級成績單與圖表，請回顧整套《十大必學技巧》的標準建置流程！',
        prompt: '請將這 5 大階段由最先做到最後做依序排列：',
        config: {
          steps: [
            '建立 A1:J17 表格、填滿 1～15 號座號並完成美化與凍結第一列',
            '撰寫 SUM 個人總分、AVERAGE 平均並統一小數點後一位',
            '使用 =RANK(H2, $H$2:$H$16) 完成排名，並對 C2:G16 設定小於 60 紅字紅底',
            '框選 A1:J16 建立篩選器，依總分由高到低排序（避開第 17 列平均）',
            '使用 Ctrl 跨區選取插入各科平均直條圖、全班總分橫條圖與前三名折線圖'
          ]
        },
        answer: '建表美化 ➔ 總分平均與小數 ➔ 排名與條件格式 ➔ 篩選排序 ➔ 視覺化圖表',
        hint: '資料整理流程永遠是：建資料與排版 → 算統計公式 → 視覺預警與排序 → 繪製圖表！',
        explanation: '這正是資料處理專案的黃金 SOP：輸入整理 → 運算分析 → 條件標記與排序 → 圖表視覺化呈現！'
      },
      {
        id: 'S15-Q5',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '【終極總驗收 5】最後一題！請核對全班 15 位同學的「總分平均值（H17）」驗收數值。',
        prompt: '請問 H17 的 =AVERAGE(H2:H16) 統一到小數點後一位，顯示的驗收數值是多少？（填一位小數）：[BLANK]',
        config: { accepted: ['365.4'], placeholder: '例如 365.4' },
        answer: '365.4',
        hint: '可以打開右上角「📊 成績單驗收對照板」，查看第 17 列 H17 的總分平均！',
        explanation: '全班 15 人總分合計 5481 分，5481 ÷ 15 = 365.4 分（同時 73.08 × 5 = 365.4），恭喜你完成基礎 15 關 Google 試算表與圖表挑戰！'
      }
    ]
  },

  // ==========================================================================
  // 第 16 關：跨分頁 1（1_等第轉換）・條件邏輯 IFS 與跨工作表參照
  // ==========================================================================
  {
    stageId: 'S16',
    stageNum: 16,
    skillRef: '進階分頁 1：1_等第轉換 (IFS)',
    title: '分頁 1・IFS 等第轉換術',
    icon: 'fa-award',
    subtitle: '跨工作表參照 \'學生成績表\'! 使用 IFS 自動將平均分數轉換為優甲乙丙丁等第',
    questions: [
      {
        id: 'S16-Q1',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '我們在《長億高中國中部一年甲班學生成績表》下方新增分頁「1_等第轉換」，要跨分頁抓取主工作表「學生成績表」的 I2 平均分數。',
        prompt: '在 Google 試算表中，跨工作表參照「工作表名稱」與「儲存格座標」中間必須加上哪一個半形標點符號？（例如 \'學生成績表\'[？]I2）：[BLANK]',
        config: { accepted: ['!', '！'], placeholder: '輸入單一符號' },
        answer: '!',
        hint: '長得像驚訝的「驚嘆號」，緊接在工作表名稱後面！',
        explanation: '跨工作表參照語法為 \'工作表名稱\'!儲存格（例如 \'學生成績表\'!I2），驚嘆號「!」負責分隔分頁名稱與座標。'
      },
      {
        id: 'S16-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '在「1_等第轉換」分頁的 C2，依平均分數（\'學生成績表\'!I2）轉換：90↑為"優"、80↑為"甲"、70↑為"乙"、60↑為"丙"、其餘(TRUE)為"丁"。',
        prompt: '請在下方公式列（fx）完成 C2 的 IFS 等第轉換公式（可使用下方一鍵片段鈕輔助輸入）：',
        config: {
          sheetDataset: 'ten',
          targetCell: 'I2',
          displayCellLabel: '1_等第轉換!C2',
          snippetChips: [
            "=IFS('學生成績表'!I2>=90,\"優\",",
            "'學生成績表'!I2>=80,\"甲\",",
            "'學生成績表'!I2>=70,\"乙\",",
            "'學生成績表'!I2>=60,\"丙\",",
            "TRUE,\"丁\")"
          ],
          accepted: [
            "=IFS('學生成績表'!I2>=90,\"優\",'學生成績表'!I2>=80,\"甲\",'學生成績表'!I2>=70,\"乙\",'學生成績表'!I2>=60,\"丙\",TRUE,\"丁\")",
            "=IFS(學生成績表!I2>=90,\"優\",學生成績表!I2>=80,\"甲\",學生成績表!I2>=70,\"乙\",學生成績表!I2>=60,\"丙\",TRUE,\"丁\")"
          ],
          displayAnswer: '=IFS(\'學生成績表\'!I2>=90, "優", \'學生成績表\'!I2>=80, "甲", \'學生成績表\'!I2>=70, "乙", \'學生成績表\'!I2>=60, "丙", TRUE, "丁")',
          expectedValue: '乙',
          showSums: true,
          showAvgs: true,
          previewRows: 12
        },
        answer: '=IFS(\'學生成績表\'!I2>=90, "優", \'學生成績表\'!I2>=80, "甲", \'學生成績表\'!I2>=70, "乙", \'學生成績表\'!I2>=60, "丙", TRUE, "丁")',
        hint: '依序點擊公式列下方 5 顆片段按鈕就能組合完整 IFS 公式，別忘了最後用 TRUE 接住 60 分以下的「丁」！',
        explanation: 'IFS 會「由左到右」依序檢查條件，只要第一個符合就立刻回傳結果；最後補上 TRUE, "丁" 可當作預設防呆條件，避免出現 #N/A 錯誤。'
      },
      {
        id: 'S16-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '在「1_等第轉換」分頁的 IFS 條件中，不同的平均分數區間會對應到不同的等第文字。',
        prompt: '請將分數條件拖曳配對到正確的等第結果：',
        config: {
          pairs: [
            { item: '平均 >= 90 分', slot: '等第「優」' },
            { item: '平均 80 ～ 89 分（如 8 號佩蓉）', slot: '等第「甲」（條件格式標綠底）' },
            { item: '平均 70 ～ 79 分（如 1 號哲宇）', slot: '等第「乙」' },
            { item: '未滿 60 分（最後 TRUE 條件）', slot: '等第「丁」' }
          ]
        },
        answer: '>=90 優 / 80~89 甲 / 70~79 乙 / <60 丁',
        hint: '對照教務處五等第標準：優(90↑)、甲(80~89)、乙(70~79)、丙(60~69)、丁(60↓)。',
        explanation: '把分數轉換成等第能保護隱私並直覺呈現學習等級，搭配條件式格式將「甲」設為綠底更能一眼看出班級模範！'
      },
      {
        id: 'S16-Q4',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '依據《一年甲班學生成績表》1～10 號驗收答案（平均取整數）：全班 10 人中只有 1 位同學拿到「甲」等第（平均 80 分）。',
        prompt: '請問全班 1～10 號中，唯一獲得「甲」等第（8 號）的是哪一位同學？（填兩字姓名）：[BLANK]',
        config: { accepted: ['佩蓉'], placeholder: '輸入兩字姓名' },
        answer: '佩蓉',
        hint: '點右上角「參考成績單 → 一年甲班主表」查看 8 號同學的名字！',
        explanation: '8 號佩蓉五科總分 399 分（平均四捨五入 80 分），是全班唯一達到「甲」等第的同學！'
      },
      {
        id: 'S16-Q5',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '小華在寫 IFS 公式時不小心把「>=60 丙」寫在「>=90 優」前面，結果 95 分竟然也變成「丙」！',
        prompt: '請將完成「1_等第轉換」分頁的正確操作流程依序排列：',
        config: {
          steps: [
            '在主工作表下方點「+」新增分頁並命名為「1_等第轉換」',
            '在 C2 輸入跨表 IFS 公式，條件由高分（>=90）一路寫到低分（TRUE, "丁"）',
            '拖曳 C2 右下角填滿控點向下複製公式至 C11（避開第 12 列平均列）',
            '框選 C2:C11 設定條件式格式「文字完全相符：甲」並套用綠色底色'
          ]
        },
        answer: '新增分頁 ➔ 由高到低寫IFS ➔ 下拉至C11 ➔ 設「甲」綠底條件格式',
        hint: 'IFS 條件一定要「由大到小」排，否則 95 分會先符合 >=60 而提早結束判斷！',
        explanation: 'IFS 是「先中先贏」的順序判斷機制，門檻必須嚴格由高往低排（90 → 80 → 70 → 60 → TRUE），才不會被低門檻攔截。'
      }
    ]
  },

  // ==========================================================================
  // 第 17 關：跨分頁 2（2_不及格與及格率）・COUNTIF 與混合鎖定
  // ==========================================================================
  {
    stageId: 'S17',
    stageNum: 17,
    skillRef: '進階分頁 2：2_不及格與及格率 (COUNTIF)',
    title: '分頁 2・COUNTIF 及格率戰報',
    icon: 'fa-percent',
    subtitle: '運用 COUNTIF 跨表統計五科不及格人數與及格率，精準鎖定補救教學科目',
    questions: [
      {
        id: 'S17-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '在「2_不及格與及格率」分頁中（B1:F1 為國英數社自），請於 B2 統計「國文科（\'學生成績表\'!C$2:C$11）」共有幾人不及格（小於 60），且要方便向右拖曳到其他四科！',
        prompt: '請在公式列（fx）輸入 B2 的 COUNTIF 不及格人數公式（注意列號 2 與 11 鎖定，條件 "<60" 需加雙引號）：',
        config: {
          sheetDataset: 'ten',
          targetCell: 'C12',
          displayCellLabel: '2_不及格與及格率!B2',
          snippetChips: [
            "=COUNTIF(",
            "'學生成績表'!C$2:C$11",
            ", \"<60\")"
          ],
          accepted: [
            "=COUNTIF('學生成績表'!C$2:C$11,\"<60\")",
            "=COUNTIF(學生成績表!C$2:C$11,\"<60\")",
            "=COUNTIF('學生成績表'!C2:C11,\"<60\")",
            "=COUNTIF(學生成績表!C2:C11,\"<60\")"
          ],
          displayAnswer: '=COUNTIF(\'學生成績表\'!C$2:C$11, "<60")',
          expectedValue: '1 人',
          showSums: true,
          showAvgs: true,
          previewRows: 12
        },
        answer: '=COUNTIF(\'學生成績表\'!C$2:C$11, "<60")',
        hint: 'COUNTIF 語法為 =COUNTIF(範圍, "<60")，記得比較條件 "<60" 一定要用英文雙引號包起來！',
        explanation: '在 COUNTIF 中，只要條件包含大於/小於符號（如 "<60"、">=60"），都必須加上雙引號；使用 C$2:C$11 鎖列不鎖欄，向右拖曳時就會自動變 D$2:D$11、E$2:E$11！'
      },
      {
        id: 'S17-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '算出不及格人數後，要在「2_不及格與及格率」的 B3 計算全班 10 人的「國文及格率（>=60 分人數除以 10）」！',
        prompt: '請輸入 B3 計算國文及格率的 COUNTIF 公式（向右拖曳即可算五科及格率）：',
        config: {
          sheetDataset: 'ten',
          targetCell: 'C12',
          displayCellLabel: '2_不及格與及格率!B3',
          snippetChips: [
            "=COUNTIF(",
            "'學生成績表'!C$2:C$11",
            ", \">=60\")/10"
          ],
          accepted: [
            "=COUNTIF('學生成績表'!C$2:C$11,\">=60\")/10",
            "=COUNTIF(學生成績表!C$2:C$11,\">=60\")/10",
            "=COUNTIF('學生成績表'!C2:C11,\">=60\")/10",
            "=COUNTIF(學生成績表!C2:C11,\">=60\")/10"
          ],
          displayAnswer: '=COUNTIF(\'學生成績表\'!C$2:C$11, ">=60") / 10',
          expectedValue: '90%',
          showSums: true,
          showAvgs: true,
          previewRows: 12
        },
        answer: '=COUNTIF(\'學生成績表\'!C$2:C$11, ">=60") / 10',
        hint: '及格包含 60 分本身，所以條件是 ">=60"，再除以全班人數 10，最後套用「% 百分比格式」！',
        explanation: '國文 10 人中有 9 人 >=60 分，9 / 10 = 0.9，點擊工具列「%」格式化為百分比即顯示 90%。'
      },
      {
        id: 'S17-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '對照《一年甲班學生成績表》（1～10 號，數學平均僅 57.9 分），有 4 位同學數學不及格（俊豪 50、郁雯 51、家宏 45、冠宇 49）。',
        prompt: '請問一年甲班「數學科」的及格率是多少百分比？（例如 80%）：[BLANK]',
        config: { accepted: ['60%', '60'], placeholder: '例如 60%' },
        answer: '60%',
        hint: '全班 10 人有 4 人不及格，代表有 6 人及格（6 ÷ 10 = ？%）。',
        explanation: '數學 10 人中 6 人及格、4 人不及格，及格率僅 60%，遠低於國文 90% 與英/社/自 100%，是最急需課後補救的科目！'
      },
      {
        id: 'S17-Q4',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '核對「2_不及格與及格率」分頁的五科關鍵驗收數據，確認向右拖曳後的結果完全正確！',
        prompt: '請將科目與一年甲班（1～10 號）正確的不及格人數／及格率配對：',
        config: {
          pairs: [
            { item: '國文科（平均 77.3）', slot: '不及格 1 人（志偉 59）／ 及格率 90%' },
            { item: '數學科（平均 57.9）', slot: '不及格 4 人（俊豪/郁雯/家宏/冠宇）／ 及格率 60%' },
            { item: '英文、社會、自然', slot: '不及格 0 人 ／ 及格率 100%' }
          ]
        },
        answer: '國文=1人(90%) / 數學=4人(60%) / 英社自=0人(100%)',
        hint: '全班 10 人裡，只有國文 1 人、數學 4 人低於 60 分，其餘三科全數過關！',
        explanation: '透過 COUNTIF 統計表，老師一眼就能量化每科的及格率，精準掌握補救教學資源分配。'
      },
      {
        id: 'S17-Q5',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '在「學生成績表」(A1:J12) 中，第 12 列是平均列，做 COUNTIF 統計時絕對不能框到第 12 列（否則數學平均 57.9 會被誤算成第 5 個不及格學生！）。',
        prompt: '請在下方「學生成績表」中，點擊「國文科唯一不及格（59 分，4 號志偉）」所在的儲存格！',
        config: { sheetDataset: 'ten', mode: 'cell', targetCell: 'C5', showSums: true, showAvgs: true, showCondFormat: true, previewRows: 12 },
        answer: 'C5',
        hint: '國文在 C 欄，4 號志偉在第 5 列（4+1=5），數值為紅底 59！',
        explanation: 'C5 是 4 號志偉的國文分數 59 分，是國文科唯一小於 60 分的儲存格；若 COUNTIF 誤框到第 12 列，數學平均 57.9 也會被重複算入導致數據失真！'
      }
    ]
  },

  // ==========================================================================
  // 第 18 關：跨分頁 3（3_英文送分2分）・批次加分與 MIN 上限防呆
  // ==========================================================================
  {
    stageId: 'S18',
    stageNum: 18,
    skillRef: '進階分頁 3：3_英文送分2分 (MIN防呆)',
    title: '分頁 3・英文送分與上限防呆',
    icon: 'fa-shield-halved',
    subtitle: '使用 =MIN(100, \'學生成績表\'!D2+2) 實作批次送分且嚴守滿分 100 上限',
    questions: [
      {
        id: 'S18-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '英文段考第 12 題送分！英文老師宣布全班英文（主表 D 欄）統一加 2 分，但滿分上限為 100 分，絕不能加到 102 分！',
        prompt: '請在公式列（fx）寫出「3_英文送分2分」分頁 C2 的新英文成績公式（含 MIN 上限 100 防呆）：',
        config: {
          sheetDataset: 'ten',
          targetCell: 'D2',
          displayCellLabel: '3_英文送分2分!C2',
          snippetChips: [
            "=MIN(100, ",
            "'學生成績表'!D2+2",
            ")"
          ],
          accepted: [
            "=MIN(100,'學生成績表'!D2+2)",
            "=MIN(100,學生成績表!D2+2)",
            "=MIN('學生成績表'!D2+2,100)",
            "=MIN(學生成績表!D2+2,100)"
          ],
          displayAnswer: '=MIN(100, \'學生成績表\'!D2 + 2)',
          expectedValue: '82',
          showSums: true,
          showAvgs: true,
          previewRows: 12
        },
        answer: '=MIN(100, \'學生成績表\'!D2 + 2)',
        hint: '用 MIN(100, 原分數+2) 取較小值：如果原分數是 99，99+2=101 會被自動壓回 100！',
        explanation: 'MIN(100, \'學生成績表\'!D2+2) 是超實用的「封頂防呆技巧」：1 號哲宇原本 80 分變成 82 分，即使遇到 99 分同學也不會爆表成 101 分！'
      },
      {
        id: 'S18-Q2',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '假設隔壁班的小明原本英文考了 99 分，套用同樣的送分上限防呆公式 =MIN(100, D2+2)。',
        prompt: '請問套用公式後，小明的新英文成績會顯示幾分？（填整數）：[BLANK]',
        config: { accepted: ['100'], placeholder: '輸入分數' },
        answer: '100',
        hint: 'MIN 會從 100 與 99+2 (=101) 之中選出較小的那一個數字！',
        explanation: 'MIN(100, 101) 回傳較小值 100，完美守住段考滿分 100 分的防呆上限。'
      },
      {
        id: 'S18-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '一年甲班（1～10 號）原本英文平均為 74.5 分（哲宇 80、亭安 75、雅婷 84…無人超過 98 分），現在全班 10 人統一送分 +2 分！',
        prompt: '請問在 C12 輸入 =AVERAGE(C2:C11) 後，新的英文全班平均分數是多少？（填一位小數）：[BLANK]',
        config: { accepted: ['76.5'], placeholder: '例如 76.5' },
        answer: '76.5',
        hint: '原本平均 74.5 分，全班每個人都精準 +2 分且無人撞到 100 分天花板！',
        explanation: '全班 10 位同學都未達 99 分，每人加 2 分後，新英文平均由 74.5 分同步提升 2 分變成 76.5 分！'
      },
      {
        id: 'S18-Q4',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '檢核「3_英文送分2分」分頁中幾位關鍵同學加分後的新英文成績：',
        prompt: '請將同學與送分 +2 分後的「新英文成績」配對：',
        config: {
          pairs: [
            { item: '1 號 哲宇（原 80 分）', slot: '新成績 82 分' },
            { item: '3 號 雅婷（原 84 分，英文最高）', slot: '新成績 86 分' },
            { item: '8 號 佩蓉（原 81 分）', slot: '新成績 83 分' },
            { item: '10 號 冠宇（原 65 分）', slot: '新成績 67 分' }
          ]
        },
        answer: '哲宇82 / 雅婷86 / 佩蓉83 / 冠宇67',
        hint: '把每位同學原本的英文分數各自加上 2 分即可核對！',
        explanation: '批次調分切忌直接覆蓋原始分數，開新分頁用跨表公式參照主表，才能完整保留原始紀錄方便稽核。'
      },
      {
        id: 'S18-Q5',
        type: 'order',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '教務處需要一份「英文送分調分紀錄表」，不能破壞主工作表的原始成績。',
        prompt: '請將建立「3_英文送分2分」分頁的標準實作順序排列：',
        config: {
          steps: [
            '新增分頁「3_英文送分2分」並帶入 1～10 號座號與姓名',
            '在 C2 輸入防呆公式 =MIN(100, \'學生成績表\'!D2+2)',
            '將 C2 向下填滿至 C11，批次算出全班 10 位同學的新英文成績',
            '在 C12 輸入 =AVERAGE(C2:C11)，驗收新英文平均為 76.5 分'
          ]
        },
        answer: '建新分頁 ➔ C2寫MIN上限公式 ➔ 下拉至C11 ➔ C12算新平均76.5',
        hint: '先寫 C2 公式 → 向下複製到 C11 → 最後在 C12 驗收新平均！',
        explanation: '這套「開新分頁＋跨表參照＋MIN 上限防呆＋平均驗收」是實務上最安全專業的批次調分 SOP。'
      }
    ]
  },

  // ==========================================================================
  // 第 19 關：跨分頁 4（4_個人成績查詢器）・下拉式選單 ＋ XLOOKUP
  // ==========================================================================
  {
    stageId: 'S19',
    stageNum: 19,
    skillRef: '進階分頁 4：4_個人成績查詢器 (XLOOKUP)',
    title: '分頁 4・XLOOKUP 成績查詢機',
    icon: 'fa-magnifying-glass-chart',
    subtitle: '結合「下拉式選單」與 XLOOKUP，切換座號一秒查出姓名、數學與總分',
    questions: [
      {
        id: 'S19-Q1',
        type: 'order',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '在「4_個人成績查詢器」分頁，第一步要在 B2 製作「1～10 號座號下拉式選單」，讓老師點一下就能選座號不打錯字！',
        prompt: '請將「在 B2 建立跨分頁來源下拉式選單」的步驟依序排列：',
        config: {
          steps: [
            '點選「4_個人成績查詢器」分頁中的查詢格 B2',
            '在 B2 按滑鼠右鍵，點選「下拉式選單」（或資料 → 資料驗證）',
            '將條件改為「下拉式選單 (來自某個範圍)」',
            '將來源範圍設為 =\'學生成績表\'!A2:A11 並按完成'
          ]
        },
        answer: '選B2 ➔ 右鍵下拉式選單 ➔ 來自某個範圍 ➔ 來源=\'學生成績表\'!A2:A11',
        hint: '來源範圍只選 1～10 號座號（A2:A11），不要把 A1 標題「座號」放進去！',
        explanation: '用「來自某個範圍 =\'學生成績表\'!A2:A11」做下拉選單，未來主表就算新增 11 號同學也能自動連動更新選項。'
      },
      {
        id: 'S19-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: 'B2 的座號下拉選單做好了！現在要在 C2 用 XLOOKUP 根據 B2 選到的座號，去 \'學生成績表\'!$A$2:$A$11 比對並帶出對應姓名（\'學生成績表\'!$B$2:$B$11），找不到時顯示 "請選座號"。',
        prompt: '請在公式列（fx）完成 C2 抓姓名的 XLOOKUP 公式：',
        config: {
          sheetDataset: 'ten',
          targetCell: 'B9',
          displayCellLabel: '4_個人成績查詢器!C2',
          snippetChips: [
            "=XLOOKUP(B2,",
            "'學生成績表'!$A$2:$A$11,",
            "'學生成績表'!$B$2:$B$11,",
            "\"請選座號\")"
          ],
          accepted: [
            "=XLOOKUP(B2,'學生成績表'!$A$2:$A$11,'學生成績表'!$B$2:$B$11,\"請選座號\")",
            "=XLOOKUP(B2,學生成績表!$A$2:$A$11,學生成績表!$B$2:$B$11,\"請選座號\")",
            "=XLOOKUP(B2,'學生成績表'!$A$2:$A$11,'學生成績表'!$B$2:$B$11)",
            "=XLOOKUP(B2,'學生成績表'!A2:A11,'學生成績表'!B2:B11,\"請選座號\")"
          ],
          displayAnswer: '=XLOOKUP(B2, \'學生成績表\'!$A$2:$A$11, \'學生成績表\'!$B$2:$B$11, "請選座號")',
          expectedValue: '佩蓉',
          showSums: true,
          showAvgs: true,
          previewRows: 12
        },
        answer: '=XLOOKUP(B2, \'學生成績表\'!$A$2:$A$11, \'學生成績表\'!$B$2:$B$11, "請選座號")',
        hint: 'XLOOKUP 四個參數順序：1) 找誰(B2) → 2) 去哪找(座號欄 A2:A11) → 3) 回傳哪欄(姓名欄 B2:B11) → 4) 找不到顯示("請選座號")！',
        explanation: 'XLOOKUP 比傳統 VLOOKUP 更直覺強大，只要指定「搜尋值、搜尋欄、回傳欄、找不到提示」，就能打造個人成績即時查詢系統！'
      },
      {
        id: 'S19-Q3',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '拆解公式 =XLOOKUP(B2, \'學生成績表\'!$A$2:$A$11, \'學生成績表\'!$H$2:$H$11, "請選座號") 的四個參數各自代表什麼意思？',
        prompt: '請將 XLOOKUP 的四個參數拖曳配對到正確角色：',
        config: {
          pairs: [
            { item: 'B2', slot: '搜尋鍵（目前下拉選單選中的座號）' },
            { item: '\'學生成績表\'!$A$2:$A$11', slot: '查詢範圍（去主表座號欄比對）' },
            { item: '\'學生成績表\'!$H$2:$H$11', slot: '結果範圍（抓出該生的個人總分）' },
            { item: '"請選座號"', slot: '找不到資料或空白時顯示的友善提示文字' }
          ]
        },
        answer: 'B2=搜尋鍵 / A2:A11=查詢座號 / H2:H11=回傳總分 / "請選座號"=防呆提示',
        hint: '第 1 個是要查的值，第 2 個是比對欄位，第 3 個是要抓出來的欄位，第 4 個是找不到時的替代字！',
        explanation: '懂了這 4 個參數結構，想抓「數學」就把第 3 個參數換成 $E$2:$E$11、想抓「總分」就換成 $H$2:$H$11，舉一反三超簡單！'
      },
      {
        id: 'S19-Q4',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '測試「4_個人成績查詢器」驗收點：當老師把 B2 下拉選單切換成座號「8」時，C2 顯示「佩蓉」、D2 顯示數學「65」。',
        prompt: '請問此時 E2（總分欄位）會自動查詢顯示出多少分？（填整數）：[BLANK]',
        config: { accepted: ['399'], placeholder: '輸入總分' },
        answer: '399',
        hint: '8 號佩蓉是全班最高分，打開參考成績單查看她的總分！',
        explanation: '當 B2=8 時，查詢器會自動同步顯示：姓名「佩蓉」、數學「65」、總分「399」（全班第一名）。'
      },
      {
        id: 'S19-Q5',
        type: 'fill_blank',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '再測第二個驗收點：老師把 B2 下拉選單切換成座號「7」，E2 顯示總分 355，D2 顯示數學 45 分。',
        prompt: '請問座號「7」號被 XLOOKUP 查詢出來的同學姓名是誰？（填兩字姓名）：[BLANK]',
        config: { accepted: ['家宏'], placeholder: '輸入兩字姓名' },
        answer: '家宏',
        hint: '點右上角「參考成績單 → 一年甲班主表」查看 7 號同學的名字！',
        explanation: 'B2 切換為 7 時，XLOOKUP 精準帶出：姓名「家宏」、數學「45」、總分「355」，兩個測試點皆吻合即完成查詢器驗收！'
      }
    ]
  },

  // ==========================================================================
  // 第 20 關：跨分頁 5（5_進步獎與偏科王偵測）・MAX、MIN 與全距
  // ==========================================================================
  {
    stageId: 'S20',
    stageNum: 20,
    skillRef: '進階分頁 5：5_進步獎與偏科王偵測 (MAX/MIN)',
    title: '分頁 5・MAX/MIN 偏科王偵測',
    icon: 'fa-bolt',
    subtitle: '運用 MAX、MIN 與全距 (=C2-D2) 計算五科落差，精準找出全班偏科王！',
    questions: [
      {
        id: 'S20-Q1',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '在「5_進步獎與偏科王偵測」分頁，老師要先找出 1 號哲宇五科（\'學生成績表\'!C2:G2）當中考得「最高分」的那一科成績。',
        prompt: '請在公式列（fx）輸入 C2 抓取 1 號哲宇五科最高分的 MAX 跨表公式：',
        config: {
          sheetDataset: 'ten',
          targetCell: 'F2',
          displayCellLabel: '5_偏科王偵測!C2',
          snippetChips: [
            "=MAX(",
            "'學生成績表'!C2:G2",
            ")"
          ],
          accepted: [
            "=MAX('學生成績表'!C2:G2)",
            "=MAX(學生成績表!C2:G2)"
          ],
          displayAnswer: '=MAX(\'學生成績表\'!C2:G2)',
          expectedValue: '90',
          showSums: true,
          showAvgs: true,
          previewRows: 12
        },
        answer: '=MAX(\'學生成績表\'!C2:G2)',
        hint: '最大值函數是 MAX，範圍是主表 1 號哲宇的五科成績 C2:G2！',
        explanation: '1 號哲宇五科分數為 65, 80, 60, 90, 70，=MAX(\'學生成績表\'!C2:G2) 會立刻抓出最高分 90 分（社會科）。'
      },
      {
        id: 'S20-Q2',
        type: 'sheet_formula',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '抓出最高分（C2）後，接著要在 D2 抓出 1 號哲宇五科當中的「最低分」，再相減就能算出強弱科落差（全距）！',
        prompt: '請在公式列（fx）輸入 D2 抓取 1 號哲宇五科最低分的 MIN 跨表公式：',
        config: {
          sheetDataset: 'ten',
          targetCell: 'E2',
          displayCellLabel: '5_偏科王偵測!D2',
          snippetChips: [
            "=MIN(",
            "'學生成績表'!C2:G2",
            ")"
          ],
          accepted: [
            "=MIN('學生成績表'!C2:G2)",
            "=MIN(學生成績表!C2:G2)"
          ],
          displayAnswer: '=MIN(\'學生成績表\'!C2:G2)',
          expectedValue: '60',
          showSums: true,
          showAvgs: true,
          previewRows: 12
        },
        answer: '=MIN(\'學生成績表\'!C2:G2)',
        hint: '最小值函數是 MIN，範圍同樣是 \'學生成績表\'!C2:G2！',
        explanation: '哲宇最低分是數學 60 分，算出 C2=90 與 D2=60 後，在 E2 寫 =C2-D2 即可得出他的強弱科落差為 30 分！'
      },
      {
        id: 'S20-Q3',
        type: 'fill_blank',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '算出全班 10 人的強弱科落差（全距 = 最高分 - 最低分）後，5 號俊豪社會高達 96 分、數學卻只有 50 分！',
        prompt: '請問全班偏科王「5 號俊豪」的最高分與最低分落差高達幾分？（填整數）：[BLANK]',
        config: { accepted: ['46'], placeholder: '輸入分數差' },
        answer: '46',
        hint: '算算看最高 96 減去最低 50 等於多少分！',
        explanation: '96 - 50 = 46 分！5 號俊豪奪下一年甲班「偏科王」，緊追在後的是 7 號家宏（國文 90、數學 45，落差 45 分）。'
      },
      {
        id: 'S20-Q4',
        type: 'drag_match',
        difficulty: 'easy',
        timeLimit: 40,
        scenario: '透過 MAX、MIN 與全距分析，能把學生的「學習體質」分成高偏科型與均衡型，幫助老師因材施教！',
        prompt: '請將一年甲班同學配對到對應的「強弱科落差分析結果」：',
        config: {
          pairs: [
            { item: '5 號 俊豪（社會 96 / 數學 50）', slot: '全班偏科王！強弱落差高達 46 分' },
            { item: '7 號 家宏（國文 90 / 數學 45）', slot: '偏科第二名！強弱落差高達 45 分' },
            { item: '10 號 冠宇（社會 93 / 數學 49）', slot: '偏科第三名！強弱落差 44 分' },
            { item: '2 號 亭安（社會 95 / 國數 70）', slot: '五科均衡模範生！落差僅 25 分' }
          ]
        },
        answer: '俊豪46分 / 家宏45分 / 冠宇44分 / 亭安25分',
        hint: '最高分減最低分越大代表偏科越嚴重，越小代表各科越均衡！',
        explanation: '這就是「統計全距 (Range = MAX - MIN)」在真實教學上的威力：平均 70 分的人可能是五科都 70，也可能是 96 與 50 的極端偏科！'
      },
      {
        id: 'S20-Q5',
        type: 'sheet_click',
        difficulty: 'hard',
        timeLimit: 60,
        scenario: '【全 20 關終極大魔王】為了確認 5 號俊豪偏科最嚴重的原因，請直接在「一年甲班學生成績表」中點出他考得最高分的那一科（社會 96 分）！',
        prompt: '請在下方「學生成績表」中，直接點擊「5 號俊豪的社會成績（96 分）」所在的儲存格！',
        config: { sheetDataset: 'ten', mode: 'cell', targetCell: 'F6', showSums: true, showAvgs: true, showCondFormat: true, previewRows: 12 },
        answer: 'F6',
        hint: '社會在 F 欄，5 號俊豪在第 6 列（5+1=6），數值為全班單科最高 96 分！',
        explanation: 'F6 正是 5 號俊豪的社會科 96 分（全班單科最高分！），恭喜你完成全套 20 關・100 題 Google 試算表與跨分頁進階實戰挑戰！'
      }
    ]
  }
];
