const SERVER_URL = 'https://cfchen58.synology.me:3443'; // 老師全班共用多人連線伺服器位址

let viewSize = 36; // 定義控制透視攝影機縮放距離的 viewSize 變數（預設值 36）
let lastTime = 0; // 記錄上一幀的時間戳記以計算幀間時間差
let isDragging = false; // 記錄目前是否正按住滑鼠左鍵拖曳
let prevMouseX = 0; // 記錄上一次滑鼠游標的 X 座標
let prevMouseY = 0; // 記錄上一次滑鼠游標的 Y 座標
let nameInput; // 宣告輸入玩家名字的 p5.js 文字輸入框
let shirtColorPicker; // 宣告調整玩家衣服顏色的 p5.js 選色器
let pantsColorPicker; // 宣告調整玩家褲子顏色的 p5.js 選色器
let stampStatusDiv; // 宣告顯示集章進度的文字區塊
let uiPanel; // 宣告左上角操作與換色介面容器

// 多人連線相關狀態與 UI 元素
const localClientId = 'p_' + Math.random().toString(36).slice(2, 10); // 本地端唯一識別碼，避免渲染重複分身
let mpStatusDiv; // 顯示伺服器連線狀態
let onlinePlayersDiv; // 顯示線上玩家清單
let chatPanel; // 左下角聊天室容器
let chatLogDiv; // 聊天訊息列表
let chatInput; // 聊天輸入框
let lastSyncSentAt = 0; // 上次發送位置同步的時間
let lastSentMoving = false; // 上次同步的移動狀態
let lastSentStampCount = -1; // 上次同步的集章數量
const recentChatKeys = new Set(); // 避免聊天訊息重複顯示
const playerDirectory = new Map(); // 紀錄目前線上玩家資訊（含名字與集章進度）

function setup() { // p5.js 初始化函式，程式啟動時執行一次
  noCanvas(); // 停用 p5.js 預設的 2D 畫布，改由 Three.js 建立 3D WebGL 畫布
  initThreeScene(viewSize); // 呼叫 scene.js 的初始化函式並傳入初始 viewSize
  createPlayerUI(); // 建立玩家操作說明、改名字、換色與集章進度介面
  createChatUI(); // 建立左下角多人聊天室介面
  initMultiplayer(); // 連線至老師的全班共用伺服器並註冊 MP 事件
  lastTime = millis(); // 取得目前經過的毫秒數作為初始時間基準
} // 結束 setup 函式

function createPlayerUI() { // 建立左上角控制玩家名字、外觀顏色與顯示集章進度的 UI 面板
  uiPanel = createDiv(''); // 建立 p5.js 容器區塊
  uiPanel.position(16, 16); // 設定面板固定於視窗左上角
  uiPanel.style('background', 'rgba(255, 255, 255, 0.88)'); // 設定半透明白色背景
  uiPanel.style('padding', '12px 14px'); // 設定內距讓排版整齊
  uiPanel.style('border-radius', '10px'); // 設定圓角外觀
  uiPanel.style('box-shadow', '0 4px 12px rgba(0, 0, 0, 0.15)'); // 加入柔和陰影
  uiPanel.style('font-family', 'sans-serif'); // 設定無襯線字體
  uiPanel.style('font-size', '13px'); // 設定文字大小
  uiPanel.style('color', '#1e293b'); // 設定深藍灰色文字
  uiPanel.style('user-select', 'none'); // 防止拖曳時誤選文字
  uiPanel.style('width', '220px'); // 固定面板寬度方便排版線上玩家清單

  const title = createDiv('玩家外觀設定'); // 建立面板標題文字
  title.parent(uiPanel); // 將標題放入面板容器中
  title.style('font-weight', 'bold'); // 設定粗體標題
  title.style('margin-bottom', '8px'); // 設定標題下方間距

  const nameRow = createDiv(''); // 建立玩家名字輸入列容器
  nameRow.parent(uiPanel); // 放入面板容器
  nameRow.style('display', 'flex'); // 使用彈性排版對齊標籤與輸入框
  nameRow.style('align-items', 'center'); // 垂直置中對齊
  nameRow.style('justify-content', 'space-between'); // 左右分散對齊
  nameRow.style('gap', '10px'); // 設定元素間距
  nameRow.style('margin-bottom', '8px'); // 設定下方間距

  const nameLabel = createSpan('玩家名字：'); // 建立玩家名字標籤
  nameLabel.parent(nameRow); // 放入名字輸入列
  nameInput = createInput('玩家 1'); // 建立預設文字為「玩家 1」的輸入框
  nameInput.parent(nameRow); // 放入名字輸入列
  nameInput.style('width', '104px'); // 設定輸入框寬度
  nameInput.style('padding', '3px 6px'); // 設定輸入框內距
  nameInput.style('border', '1px solid #cbd5e1'); // 設定淺灰邊框
  nameInput.style('border-radius', '5px'); // 設定圓角樣式
  nameInput.style('font-size', '12px'); // 設定輸入文字大小
  nameInput.input(() => { // 監聽輸入框文字即時變動事件
    setPlayerName(nameInput.value()); // 即時更新玩家頭上顯示的名字標籤
    broadcastPlayerState(true); // 立即同步最新名字給其他玩家
  }); // 結束名字輸入監聽

  const shirtRow = createDiv(''); // 建立衣服選色列容器
  shirtRow.parent(uiPanel); // 放入面板容器
  shirtRow.style('display', 'flex'); // 使用彈性排版對齊標籤與選色器
  shirtRow.style('align-items', 'center'); // 垂直置中對齊
  shirtRow.style('justify-content', 'space-between'); // 左右分散對齊
  shirtRow.style('gap', '10px'); // 設定元素間距
  shirtRow.style('margin-bottom', '6px'); // 設定列與列之間的間距

  const shirtLabel = createSpan('衣服顏色：'); // 建立衣服顏色標籤
  shirtLabel.parent(shirtRow); // 放入衣服選色列
  shirtColorPicker = createColorPicker('#ff595e'); // 建立預設紅色的衣服選色器
  shirtColorPicker.parent(shirtRow); // 放入衣服選色列
  shirtColorPicker.input(() => { // 監聽選色器數值即時變動事件
    setPlayerColors(shirtColorPicker.value(), pantsColorPicker.value()); // 即時更新 3D 玩家衣服與褲子顏色
    broadcastPlayerState(true); // 立即同步最新外觀顏色給其他玩家
  }); // 結束衣服選色監聽

  const pantsRow = createDiv(''); // 建立褲子選色列容器
  pantsRow.parent(uiPanel); // 放入面板容器
  pantsRow.style('display', 'flex'); // 使用彈性排版
  pantsRow.style('align-items', 'center'); // 垂直置中對齊
  pantsRow.style('justify-content', 'space-between'); // 左右分散對齊
  pantsRow.style('gap', '10px'); // 設定元素間距
  pantsRow.style('margin-bottom', '8px'); // 設定下方間距

  const pantsLabel = createSpan('褲子顏色：'); // 建立褲子顏色標籤
  pantsLabel.parent(pantsRow); // 放入褲子選色列
  pantsColorPicker = createColorPicker('#1d3557'); // 建立預設深藍色的褲子選色器
  pantsColorPicker.parent(pantsRow); // 放入褲子選色列
  pantsColorPicker.input(() => { // 監聽褲子選色器數值變動事件
    setPlayerColors(shirtColorPicker.value(), pantsColorPicker.value()); // 即時更新 3D 玩家衣服與褲子顏色
    broadcastPlayerState(true); // 立即同步最新外觀顏色給其他玩家
  }); // 結束褲子選色監聽

  stampStatusDiv = createDiv('集章進度：0 / 5'); // 建立顯示目前集章數量的文字區塊
  stampStatusDiv.parent(uiPanel); // 放入面板容器
  stampStatusDiv.style('font-weight', 'bold'); // 設定粗體突顯集章進度
  stampStatusDiv.style('color', '#d97706'); // 設定醒目琥珀橘色文字
  stampStatusDiv.style('margin-bottom', '8px'); // 設定下方間距

  const hint = createDiv('WASD / 方向鍵：移動玩家<br>走進地面黃圈即可蓋章<br>左鍵拖曳：旋轉地圖｜滾輪：縮放'); // 建立操作提示說明
  hint.parent(uiPanel); // 放入面板容器
  hint.style('font-size', '11px'); // 設定較小字體顯示提示
  hint.style('color', '#475569'); // 設定淺灰藍色提示文字
  hint.style('line-height', '1.45'); // 設定行高增加可讀性
  hint.style('margin-bottom', '10px'); // 與下方連線區塊保持間距

  const mpDivider = createDiv(''); // 建立分隔線
  mpDivider.parent(uiPanel);
  mpDivider.style('border-top', '1px solid #e2e8f0');
  mpDivider.style('padding-top', '8px');

  mpStatusDiv = createDiv('連線狀態：連線中...'); // 建立多人連線狀態文字
  mpStatusDiv.parent(mpDivider);
  mpStatusDiv.style('font-size', '12px');
  mpStatusDiv.style('font-weight', 'bold');
  mpStatusDiv.style('color', '#0284c7');
  mpStatusDiv.style('margin-bottom', '4px');

  onlinePlayersDiv = createDiv('線上玩家：讀取中...'); // 建立線上玩家清單容器
  onlinePlayersDiv.parent(mpDivider);
  onlinePlayersDiv.style('font-size', '11px');
  onlinePlayersDiv.style('color', '#334155');
  onlinePlayersDiv.style('max-height', '110px');
  onlinePlayersDiv.style('overflow-y', 'auto');
  onlinePlayersDiv.style('line-height', '1.45');

  uiPanel.elt.addEventListener('mousedown', (e) => e.stopPropagation()); // 點擊面板時阻止事件冒泡避免觸發地圖旋轉
  uiPanel.elt.addEventListener('wheel', (e) => e.stopPropagation()); // 在面板上滾動時阻止事件冒泡
} // 結束 createPlayerUI 函式

function createChatUI() { // 建立左下角多人聊天室介面
  chatPanel = createDiv('');
  chatPanel.position(16, windowHeight - 216);
  chatPanel.style('background', 'rgba(255, 255, 255, 0.88)');
  chatPanel.style('padding', '10px 12px');
  chatPanel.style('border-radius', '10px');
  chatPanel.style('box-shadow', '0 4px 12px rgba(0, 0, 0, 0.15)');
  chatPanel.style('font-family', 'sans-serif');
  chatPanel.style('font-size', '12px');
  chatPanel.style('color', '#1e293b');
  chatPanel.style('width', '260px');

  const chatTitle = createDiv('多人聊天室');
  chatTitle.parent(chatPanel);
  chatTitle.style('font-weight', 'bold');
  chatTitle.style('margin-bottom', '6px');

  chatLogDiv = createDiv('');
  chatLogDiv.parent(chatPanel);
  chatLogDiv.style('height', '115px');
  chatLogDiv.style('overflow-y', 'auto');
  chatLogDiv.style('background', 'rgba(241, 245, 249, 0.85)');
  chatLogDiv.style('border', '1px solid #e2e8f0');
  chatLogDiv.style('border-radius', '6px');
  chatLogDiv.style('padding', '6px 8px');
  chatLogDiv.style('margin-bottom', '8px');
  chatLogDiv.style('font-size', '11px');
  chatLogDiv.style('line-height', '1.45');

  const inputRow = createDiv('');
  inputRow.parent(chatPanel);
  inputRow.style('display', 'flex');
  inputRow.style('gap', '6px');

  chatInput = createInput('');
  chatInput.parent(inputRow);
  chatInput.attribute('placeholder', '輸入聊天訊息...');
  chatInput.style('flex', '1');
  chatInput.style('padding', '4px 8px');
  chatInput.style('border', '1px solid #cbd5e1');
  chatInput.style('border-radius', '5px');
  chatInput.style('font-size', '12px');

  const sendBtn = createButton('傳送');
  sendBtn.parent(inputRow);
  sendBtn.style('padding', '4px 10px');
  sendBtn.style('border', 'none');
  sendBtn.style('border-radius', '5px');
  sendBtn.style('background', '#0284c7');
  sendBtn.style('color', '#ffffff');
  sendBtn.style('font-size', '12px');
  sendBtn.style('cursor', 'pointer');

  const submitChat = () => {
    const text = chatInput.value().trim();
    if (!text) return;
    chatInput.value('');
    const senderName = (nameInput ? nameInput.value().trim() : '') || '玩家 1';
    appendChatMessage(senderName, text);
    if (typeof MP !== 'undefined' && typeof MP.chat === 'function') {
      try {
        MP.chat(text);
      } catch (err) {
        console.warn('MP.chat 呼叫失敗:', err);
      }
    }
  };

  sendBtn.mousePressed(submitChat);
  chatInput.elt.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitChat();
    }
  });

  chatPanel.elt.addEventListener('mousedown', (e) => e.stopPropagation());
  chatPanel.elt.addEventListener('wheel', (e) => e.stopPropagation());
} // 結束 createChatUI 函式

function escapeHtml(str) { // 跳脫 HTML 特殊字元避免聊天訊息注入標籤
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function appendChatMessage(sender, text) { // 將聊天訊息加入左下角聊天紀錄
  if (!chatLogDiv) return;
  const dedupKey = `${sender}|${text}|${Math.floor(Date.now() / 1000)}`;
  if (recentChatKeys.has(dedupKey)) return;
  recentChatKeys.add(dedupKey);
  if (recentChatKeys.size > 60) {
    const firstKey = recentChatKeys.values().next().value;
    recentChatKeys.delete(firstKey);
  }

  const line = document.createElement('div');
  line.style.marginBottom = '3px';
  line.innerHTML = `<span style="font-weight:bold;color:#0f172a;">${escapeHtml(sender)}：</span><span>${escapeHtml(text)}</span>`;
  chatLogDiv.elt.appendChild(line);
  chatLogDiv.elt.scrollTop = chatLogDiv.elt.scrollHeight;
}

function getSelfServerId() { // 取得 MP 分配的自身連線 ID（若可取得）
  if (typeof MP === 'undefined') return null;
  return MP.id || MP.myId || MP.playerId || (MP.socket && MP.socket.id) || null;
}

function initMultiplayer() { // 初始化並連線至老師的全班共用伺服器
  if (typeof MP === 'undefined') {
    if (mpStatusDiv) {
      mpStatusDiv.html('連線狀態：未載入 mp.js（單機模式）');
      mpStatusDiv.style('color', '#dc2626');
    }
    if (onlinePlayersDiv) {
      onlinePlayersDiv.html('線上玩家：僅本地玩家');
    }
    return;
  }

  const initialName = (nameInput ? nameInput.value().trim() : '') || '玩家 1';
  try {
    MP.connect(SERVER_URL, {
      name: initialName,
      shirtColor: shirtColorPicker ? shirtColorPicker.value() : '#ff595e',
      pantsColor: pantsColorPicker ? pantsColorPicker.value() : '#1d3557'
    });
    if (mpStatusDiv) {
      mpStatusDiv.html('連線狀態：已連線至共用伺服器');
      mpStatusDiv.style('color', '#059669');
    }
  } catch (err) {
    console.warn('MP.connect 發生錯誤:', err);
    if (mpStatusDiv) {
      mpStatusDiv.html('連線狀態：連線失敗');
      mpStatusDiv.style('color', '#dc2626');
    }
  }

  // 監聽線上玩家清單更新（MP.on('players')）
  if (typeof MP.on === 'function') {
    MP.on('players', (players) => {
      const list = Array.isArray(players)
        ? players
        : Object.entries(players || {}).map(([id, p]) => ({ id, ...(p || {}) }));

      const selfId = getSelfServerId();
      const activeRemoteIds = [];
      playerDirectory.clear();

      list.forEach((p) => {
        const pid = p.id || p.socketId || p.playerId || p.clientId;
        if (!pid) return;
        const isSelf = (selfId && pid === selfId) || p.clientId === localClientId || p.isSelf === true;
        const pName = p.name || p.nickname || '玩家';
        const pStamps = typeof p.stamps === 'number'
          ? p.stamps
          : (typeof p.progress === 'number' ? p.progress : 0);
        playerDirectory.set(pid, { name: pName, stamps: pStamps, isSelf });

        if (!isSelf) {
          activeRemoteIds.push(pid);
          upsertRemotePlayer(pid, p);
        }
      });

      syncRemotePlayers(activeRemoteIds);
      renderOnlinePlayersList();
    });

    // 若伺服器有透過 'chat' 事件廣播聊天內容也一併接收
    MP.on('chat', (payload) => {
      if (!payload) return;
      if (typeof payload === 'string') {
        appendChatMessage('線上玩家', payload);
      } else {
        const sender = payload.name || payload.sender || payload.from || '線上玩家';
        const msgText = payload.text || payload.message || payload.msg || '';
        if (msgText) appendChatMessage(sender, msgText);
      }
    });
  }

  // 監聽自訂訊息（MP.onMessage），用來同步 3D 座標、外觀換色、走路動畫與聊天
  if (typeof MP.onMessage === 'function') {
    MP.onMessage((msg, fromId) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.clientId && msg.clientId === localClientId) return;

      const senderId = msg.clientId || fromId || msg.id || msg.from;
      if (msg.type === 'sync' && senderId) {
        upsertRemotePlayer(senderId, msg);
        playerDirectory.set(senderId, {
          name: msg.name || '線上玩家',
          stamps: typeof msg.stamps === 'number' ? msg.stamps : 0,
          isSelf: false
        });
        renderOnlinePlayersList();
      } else if (msg.type === 'chat' && msg.text) {
        appendChatMessage(msg.name || '線上玩家', msg.text);
      }
    });
  }

  // 初次連線後廣播一次初始狀態與集章進度
  setTimeout(() => {
    broadcastPlayerState(true);
    syncStampProgress(getCollectedStampCount());
  }, 400);
} // 結束 initMultiplayer 函式

function renderOnlinePlayersList() { // 更新左上角線上玩家清單顯示
  if (!onlinePlayersDiv) return;
  if (playerDirectory.size === 0) {
    const myName = (nameInput ? nameInput.value().trim() : '') || '玩家 1';
    onlinePlayersDiv.html(`線上玩家（1）：<br>• ${escapeHtml(myName)}（你）— ${getCollectedStampCount()}/5 章`);
    return;
  }

  const lines = [];
  playerDirectory.forEach((info) => {
    const tag = info.isSelf ? '（你）' : '';
    lines.push(`• ${escapeHtml(info.name)}${tag} — ${info.stamps || 0}/5 章`);
  });
  onlinePlayersDiv.html(`線上玩家（${playerDirectory.size}）：<br>${lines.join('<br>')}`);
}

function syncStampProgress(count) { // 透過 MP.progress 回報最新集章進度
  if (count === lastSentStampCount) return;
  lastSentStampCount = count;
  if (typeof MP !== 'undefined' && typeof MP.progress === 'function') {
    try {
      MP.progress(count, 5);
    } catch (err) {
      console.warn('MP.progress 呼叫失敗:', err);
    }
  }
  broadcastPlayerState(true);
}

function broadcastPlayerState(force = false) { // 透過 MP.move 與 MP.send 同步玩家位置與外觀
  if (typeof MP === 'undefined') return;
  const state = getLocalPlayerState();
  if (!state) return;

  const now = performance.now();
  const movingChanged = state.walking !== lastSentMoving;
  if (!force && !movingChanged && (!state.walking || now - lastSyncSentAt < 60)) {
    return;
  }
  lastSyncSentAt = now;
  lastSentMoving = state.walking;

  if (typeof MP.move === 'function') {
    try {
      MP.move({ x: state.x, y: state.y, z: state.z, rotY: state.rotY });
    } catch (err) {
      // 忽略單次移動同步錯誤
    }
  }

  if (typeof MP.send === 'function') {
    try {
      MP.send({
        type: 'sync',
        clientId: localClientId,
        ...state
      });
    } catch (err) {
      // 忽略單次狀態廣播錯誤
    }
  }
}

function draw() { // p5.js 主繪圖迴圈，每秒自動執行約 60 次
  const now = millis(); // 取得當前時間（毫秒）
  const deltaTime = (now - lastTime) / 1000.0; // 計算距離上一幀的時間差並換算為秒
  lastTime = now; // 更新上一幀時間戳記

  handlePlayerInput(deltaTime); // 處理鍵盤 WASD 與方向鍵的玩家移動輸入
  updateScene(deltaTime); // 呼叫 scene.js 的更新函式推動水面、客機、集章圈與路人移動
  const count = getCollectedStampCount(); // 取得目前已收集的集章數量
  if (stampStatusDiv) { // 若集章進度區塊已建立則同步更新顯示文字
    stampStatusDiv.html(count === 5 ? '集章進度：5 / 5（已完成！）' : `集章進度：${count} / 5`); // 更新面板上的集章文字
    stampStatusDiv.style('color', count === 5 ? '#059669' : '#d97706'); // 集滿 5 個時改為綠色顯示
  } // 結束集章進度顯示更新
  syncStampProgress(count); // 集章數變動時同步至多人伺服器
  broadcastPlayerState(false); // 移動時節流同步玩家 3D 位置與走路狀態
  renderThreeScene(); // 呼叫 scene.js 的渲染函式繪製最新 3D 畫面
} // 結束 draw 函式

function handlePlayerInput(deltaTime) { // 讀取鍵盤按鍵狀態並驅動 3D 玩家移動
  if (document.activeElement && document.activeElement.tagName === 'INPUT') { // 若目前正在輸入框打字
    movePlayer(0, 0, deltaTime); // 暫停玩家移動避免打字時誤觸 WASD 移動角色
    return; // 直接返回不處理移動按鍵
  } // 結束輸入框焦點檢查

  let moveForward = 0; // 初始化前後移動分量（1 為前進，-1 為後退）
  let moveRight = 0; // 初始化左右移動分量（1 為向右，-1 為向左）

  if (keyIsDown(87) || keyIsDown(UP_ARROW)) moveForward += 1; // 按下 W 鍵或上方向鍵時向前移動
  if (keyIsDown(83) || keyIsDown(DOWN_ARROW)) moveForward -= 1; // 按下 S 鍵或下方向鍵時向後移動
  if (keyIsDown(65) || keyIsDown(LEFT_ARROW)) moveRight -= 1; // 按下 A 鍵或左方向鍵時向左移動
  if (keyIsDown(68) || keyIsDown(RIGHT_ARROW)) moveRight += 1; // 按下 D 鍵或右方向鍵時向右移動

  movePlayer(moveForward, moveRight, deltaTime); // 呼叫 scene.js 的玩家移動函式更新位置與動畫
} // 結束 handlePlayerInput 函式

function mousePressed() { // p5.js 滑鼠按下事件監聽函式
  if (mouseButton === LEFT) { // 判斷是否按下滑鼠左鍵
    isDragging = true; // 標記進入拖曳狀態
    prevMouseX = mouseX; // 記錄按下時的滑鼠 X 座標
    prevMouseY = mouseY; // 記錄按下時的滑鼠 Y 座標
  } // 結束左鍵判斷
} // 結束 mousePressed 函式

function mouseDragged() { // p5.js 滑鼠拖曳事件監聽函式
  if (isDragging && mouseButton === LEFT) { // 確認正在按住滑鼠左鍵並拖曳
    const dx = mouseX - prevMouseX; // 計算滑鼠水平移動距離
    const dy = mouseY - prevMouseY; // 計算滑鼠垂直移動距離
    prevMouseX = mouseX; // 更新紀錄的滑鼠 X 座標
    prevMouseY = mouseY; // 更新紀錄的滑鼠 Y 座標
    rotateCameraBy(dx, dy); // 呼叫 scene.js 函式轉動地圖視角
  } // 結束拖曳判斷
} // 結束 mouseDragged 函式

function mouseReleased() { // p5.js 滑鼠放開事件監聽函式
  isDragging = false; // 結束拖曳狀態
} // 結束 mouseReleased 函式

function mouseWheel(event) { // p5.js 滑鼠滾輪事件監聽函式
  viewSize += event.delta * 0.025; // 根據滾輪滾動量增減 viewSize 數值
  viewSize = constrain(viewSize, 14, 75); // 使用 p5.js 的 constrain 限制 viewSize 縮放範圍
  updateCameraView(viewSize); // 立即更新 Three.js 透視攝影機的位置實現縮放效果
  return false; // 回傳 false 防止瀏覽器頁面跟著上下捲動
} // 結束 mouseWheel 函式

function windowResized() { // p5.js 視窗尺寸變更事件監聽函式
  resizeThreeScene(windowWidth, windowHeight); // 通知 Three.js 同步更新攝影機比例與畫布大小
  if (chatPanel) {
    chatPanel.position(16, windowHeight - 216); // 視窗縮放時保持聊天室貼齊左下角
  }
} // 結束 windowResized 函式