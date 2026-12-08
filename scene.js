let scene; // 宣告 Three.js 場景物件
let camera; // 宣告 Three.js 透視攝影機物件
let renderer; // 宣告 Three.js WebGL 渲染器物件
let waterMesh; // 宣告淡藍色水面網格物件
let airplaneGroup; // 宣告在天空中飛行的民航客機群組物件
let airplaneAngle = 0; // 記錄民航客機繞行天空的飛行角度
let playerObj; // 宣告可操作玩家角色模型與動畫零件參考物件
let playerShirtMat; // 宣告玩家衣服材質（支援即時換色）
let playerPantsMat; // 宣告玩家褲子材質（支援即時換色）
let playerNameSprite; // 宣告懸浮於玩家頭頂的 3D 名字標籤精靈物件
let playerWalkPhase = 0; // 記錄玩家走路時的四肢擺動動畫相位
let isLocalPlayerMoving = false; // 記錄本地玩家目前是否正在移動
let localPlayerName = '玩家 1'; // 記錄本地玩家目前顯示名稱
let localShirtHex = '#ff595e'; // 記錄本地玩家衣服色碼
let localPantsHex = '#1d3557'; // 記錄本地玩家褲子色碼
const remotePlayers = {}; // 存放其他線上玩家 3D 模型與同步狀態
let stampSpots = []; // 宣告存放地圖上 5 個集章標識圈的陣列
let travelers = []; // 宣告存放所有行人與騎腳踏車路人的陣列
const PLATFORM_TOP_Y = 1.0; // 定義方形平台頂面的 Y 軸高度
let cameraAzimuth = Math.PI / 4; // 定義攝影機水平旋轉方位角（預設右上方 45 度）
let cameraPolar = 0.95; // 定義攝影機垂直俯視極角（弧度，控制斜俯視角度）
let currentViewSize = 36; // 記錄目前的攝影機縮放距離 viewSize

// 定義場景中的路徑節點座標（涵蓋四個平台島嶼與橋樑端點）
const WAYPOINTS = [
  new THREE.Vector3(-10, PLATFORM_TOP_Y, 2), // 節點 0：第一塊平台中心
  new THREE.Vector3(-3, PLATFORM_TOP_Y, 2), // 節點 1：第一塊平台往第一座橋入口
  new THREE.Vector3(4, PLATFORM_TOP_Y, 2), // 節點 2：第二塊平台往第一座橋入口
  new THREE.Vector3(11, PLATFORM_TOP_Y, 2), // 節點 3：第二塊平台中心
  new THREE.Vector3(4, PLATFORM_TOP_Y, -5), // 節點 4：第二塊平台往斜橋入口
  new THREE.Vector3(-3, PLATFORM_TOP_Y, -12), // 節點 5：第三塊平台往斜橋入口
  new THREE.Vector3(-10, PLATFORM_TOP_Y, -19), // 節點 6：第三塊平台中心
  new THREE.Vector3(-10, PLATFORM_TOP_Y, -12), // 節點 7：第三塊平台往第二座橋入口
  new THREE.Vector3(-10, PLATFORM_TOP_Y, -5), // 節點 8：第一塊平台往第二座橋入口
  new THREE.Vector3(-14, PLATFORM_TOP_Y, 6), // 節點 9：第一塊平台左下角休憩點
  new THREE.Vector3(14, PLATFORM_TOP_Y, 6), // 節點 10：第二塊平台右下角休憩點
  new THREE.Vector3(-14, PLATFORM_TOP_Y, -23), // 節點 11：第三塊平台左上角休憩點
  new THREE.Vector3(11, PLATFORM_TOP_Y, -5), // 節點 12：第二塊平台往第四座橋入口
  new THREE.Vector3(11, PLATFORM_TOP_Y, -12), // 節點 13：新島嶼（第四塊平台）往第四座橋入口
  new THREE.Vector3(11, PLATFORM_TOP_Y, -19), // 節點 14：新島嶼（第四塊平台）中心廣場
  new THREE.Vector3(4, PLATFORM_TOP_Y, -19), // 節點 15：新島嶼往第五座橋入口
  new THREE.Vector3(-3, PLATFORM_TOP_Y, -19) // 節點 16：第三塊平台往第五座橋入口
]; // 結束路徑節點陣列定義

// 定義每個路徑節點可前往的相鄰節點索引（建立點到點連通圖）
const WAYPOINT_GRAPH = {
  0: [1, 8, 9], // 節點 0 可前往節點 1、8、9
  1: [0, 2], // 節點 1 可前往節點 0、2（經由第一座橋）
  2: [1, 3, 4], // 節點 2 可前往節點 1、3、4
  3: [2, 4, 10, 12], // 節點 3 可前往節點 2、4、10、12
  4: [2, 3, 5], // 節點 4 可前往節點 2、3、5（經由斜橋）
  5: [4, 6, 7], // 節點 5 可前往節點 4、6、7
  6: [5, 7, 11, 16], // 節點 6 可前往節點 5、7、11、16
  7: [5, 6, 8], // 節點 7 可前往節點 5、6、8（經由第二座橋）
  8: [0, 7], // 節點 8 可前往節點 0、7
  9: [0], // 節點 9 可返回節點 0
  10: [3], // 節點 10 可返回節點 3
  11: [6], // 節點 11 可返回節點 6
  12: [3, 13], // 節點 12 可前往節點 3 或跨橋前往節點 13
  13: [12, 14], // 節點 13 可前往節點 12 或新島嶼中心 14
  14: [13, 15], // 節點 14 可前往節點 13 或節點 15
  15: [14, 16], // 節點 15 可前往節點 14 或跨橋前往節點 16
  16: [6, 15] // 節點 16 可前往節點 6 或節點 15
}; // 結束路徑連通圖定義

function initThreeScene(initialViewSize) { // 初始化 Three.js 3D 場景的主函式
  scene = new THREE.Scene(); // 建立新的 Three.js 場景
  scene.background = new THREE.Color(0xdbeeff); // 設定柔和的天空淡藍色背景
  scene.fog = new THREE.Fog(0xdbeeff, 60, 160); // 加入遠景淡藍色霧氣增加空間層次感

  const aspect = window.innerWidth / window.innerHeight; // 計算目前視窗的長寬比
  camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 300); // 建立視角 45 度的透視攝影機
  updateCameraView(initialViewSize); // 依據初始 viewSize 設定右上方斜俯視角度

  renderer = new THREE.WebGLRenderer({ antialias: true }); // 建立開啟反鋸齒的 WebGL 渲染器
  renderer.setSize(window.innerWidth, window.innerHeight); // 設定渲染器畫布尺寸為全視窗
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // 設定像素比並限制上限以兼顧效能
  renderer.shadowMap.enabled = true; // 啟用渲染器的陰影貼圖功能
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 設定為柔和陰影（PCFSoftShadowMap）
  document.body.appendChild(renderer.domElement); // 將 Three.js 畫布加入到網頁 body 中

  setupLights(); // 呼叫函式設定場景光源與陰影
  createWater(); // 呼叫函式建立淡藍色水面
  createPlatforms(); // 呼叫函式建立四塊黃黑斜條紋側面的方形平台（含新島嶼）
  createAllBridges(); // 呼叫函式建立連接各島嶼的黃色欄杆橋樑
  populateSceneProps(); // 呼叫函式在平台上放置低多邊形樹、長椅、路燈與兩棟等高高樓
  createStampCircles(); // 呼叫函式在地圖上標示 5 個集章標識圈
  createAirplane(); // 呼叫函式建立在天空中飛行的民航客機
  createPlayer(); // 呼叫函式建立可由鍵盤操控、改名與換色的玩家角色
  spawnTravelers(); // 呼叫函式生成走路與騎腳踏車的路人
} // 結束 initThreeScene 函式

function updateCameraView(viewSize) { // 根據 viewSize 與球面角度更新攝影機位置
  currentViewSize = viewSize; // 同步儲存最新的 viewSize 縮放距離
  if (!camera) return; // 若攝影機尚未建立則直接返回
  const targetX = 0.5; // 設定攝影機注視目標點的 X 座標（四座島嶼幾何中心）
  const targetY = 0; // 設定攝影機注視目標點的 Y 座標
  const targetZ = -8.5; // 設定攝影機注視目標點的 Z 座標
  const radius = currentViewSize * 1.55; // 依 viewSize 計算攝影機與注視點的球面半徑距離
  const camX = targetX + radius * Math.sin(cameraPolar) * Math.sin(cameraAzimuth); // 計算球面座標的 X 軸位置
  const camY = targetY + radius * Math.cos(cameraPolar); // 計算球面座標的 Y 軸高度位置
  const camZ = targetZ + radius * Math.sin(cameraPolar) * Math.cos(cameraAzimuth); // 計算球面座標的 Z 軸位置
  camera.position.set(camX, camY, camZ); // 更新透視攝影機的三維座標
  camera.lookAt(targetX, targetY, targetZ); // 讓攝影機始終朝向場景中心點
} // 結束 updateCameraView 函式

function rotateCameraBy(dx, dy) { // 根據滑鼠拖曳位移量轉動地圖視角
  cameraAzimuth -= dx * 0.008; // 依據水平拖曳距離增減方位角以水平環繞旋轉地圖
  cameraPolar -= dy * 0.008; // 依據垂直拖曳距離調整俯仰極角
  cameraPolar = Math.max(0.25, Math.min(Math.PI / 2 - 0.08, cameraPolar)); // 限制俯仰角度避免翻轉或掉入水面下
  updateCameraView(currentViewSize); // 立即套用新角度並更新攝影機位置
} // 結束 rotateCameraBy 函式

function setupLights() { // 設定環境光、半球光與主平行光（產生柔和陰影）
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45); // 建立柔和白色環境光避免陰影過黑
  scene.add(ambientLight); // 將環境光加入場景

  const hemiLight = new THREE.HemisphereLight(0xe6f4ff, 0x8ecae6, 0.45); // 建立天空與水面反色的半球光
  hemiLight.position.set(0, 30, 0); // 設定半球光位置於場景正上方
  scene.add(hemiLight); // 將半球光加入場景

  const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.05); // 建立模擬暖陽的主平行光
  dirLight.position.set(34, 48, 28); // 將主平行光置於右上方以投射自然斜向陰影
  dirLight.castShadow = true; // 開啟主平行光的投射陰影功能
  dirLight.shadow.mapSize.width = 2048; // 設定陰影貼圖寬度為 2048 提高柔和度與解析度
  dirLight.shadow.mapSize.height = 2048; // 設定陰影貼圖高度為 2048
  dirLight.shadow.camera.near = 5; // 設定陰影攝影機近裁剪面距離
  dirLight.shadow.camera.far = 135; // 設定陰影攝影機遠裁剪面距離
  dirLight.shadow.camera.left = -42; // 設定陰影投射範圍左邊界
  dirLight.shadow.camera.right = 42; // 設定陰影投射範圍右邊界
  dirLight.shadow.camera.top = 42; // 設定陰影投射範圍上邊界
  dirLight.shadow.camera.bottom = -42; // 設定陰影投射範圍下邊界
  dirLight.shadow.bias = -0.0005; // 微調陰影偏移量防止陰影條紋失真
  dirLight.shadow.radius = 3.5; // 增加陰影邊緣模糊半徑使陰影更柔和
  scene.add(dirLight); // 將主平行光加入場景
} // 結束 setupLights 函式

function createWater() { // 建立淡藍色水面網格
  const waterGeo = new THREE.PlaneGeometry(260, 260, 26, 26); // 建立大面積並帶有細分網格的平面幾何體
  const waterMat = new THREE.MeshStandardMaterial({ // 建立標準物理材質模擬水面
    color: 0x89cff0, // 設定淡藍色水體顏色
    roughness: 0.35, // 設定適中粗糙度呈現微弱水波反光
    metalness: 0.1, // 設定低金屬度保持清澈質感
    flatShading: true // 開啟平面著色呈現低多邊形水面效果
  }); // 結束水面材質設定
  waterMesh = new THREE.Mesh(waterGeo, waterMat); // 結合幾何體與材質建立水面網格
  waterMesh.rotation.x = -Math.PI / 2; // 將平面旋轉負 90 度使其水平攤平於 XZ 平面
  waterMesh.position.y = 0; // 將水面高度設為 Y 軸原點 0
  waterMesh.receiveShadow = true; // 讓水面可以接收平台、橋樑、高樓與客機投下的柔和陰影
  scene.add(waterMesh); // 將水面加入場景
} // 結束 createWater 函式

function createStripeTexture() { // 使用 HTML5 Canvas 繪製黃黑斜條紋貼圖
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas 元素
  canvas.width = 256; // 設定貼圖寬度為 256 像素
  canvas.height = 256; // 設定貼圖高度為 256 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖上下文

  ctx.fillStyle = '#ffd000'; // 設定底色為鮮明工程黃色
  ctx.fillRect(0, 0, canvas.width, canvas.height); // 填滿整個畫布底色

  ctx.fillStyle = '#1e1e1e'; // 設定斜條紋顏色為深炭黑色
  const stripeWidth = 32; // 設定每條黑條紋的寬度
  for (let i = -canvas.height; i < canvas.width + canvas.height; i += stripeWidth * 2) { // 以雙倍寬度為間距迴圈繪製斜條紋
    ctx.beginPath(); // 開始新的路徑
    ctx.moveTo(i, 0); // 移動至上邊界起點
    ctx.lineTo(i + stripeWidth, 0); // 畫線至上邊界條紋寬度終點
    ctx.lineTo(i + stripeWidth - canvas.height, canvas.height); // 斜向延伸至下邊界右側點
    ctx.lineTo(i - canvas.height, canvas.height); // 連接至下邊界左側點
    ctx.closePath(); // 封閉四邊形路徑
    ctx.fill(); // 填滿黑色斜條紋
  } // 結束斜條紋繪製迴圈

  const texture = new THREE.CanvasTexture(canvas); // 將 Canvas 轉換為 Three.js 貼圖物件
  texture.wrapS = THREE.RepeatWrapping; // 設定水平方向貼圖可重複平鋪
  texture.wrapT = THREE.RepeatWrapping; // 設定垂直方向貼圖可重複平鋪
  texture.repeat.set(6, 1); // 設定水平重複 6 次、垂直 1 次讓斜條紋密度均勻
  return texture; // 回傳製作完成的黃黑斜條紋貼圖
} // 結束 createStripeTexture 函式

function createPlatforms() { // 建立浮在水面上的方形平台（包含原本三塊與新增的第四塊島嶼）
  const stripeTex = createStripeTexture(); // 取得黃黑斜條紋貼圖
  const sideMat = new THREE.MeshStandardMaterial({ // 建立平台側面專用的條紋材質
    map: stripeTex, // 套用黃黑斜條紋貼圖
    roughness: 0.7 // 設定側面材質粗糙度
  }); // 結束側面材質設定
  const topMat = new THREE.MeshStandardMaterial({ // 建立平台頂面的淺灰綠色廣場材質
    color: 0xcbd5c0, // 設定柔和的淺灰綠色調突顯樹木與陰影
    roughness: 0.85 // 設定較高粗糙度呈現霧面石板質感
  }); // 結束頂面材質設定
  const bottomMat = new THREE.MeshStandardMaterial({ // 建立平台底面的深色材質
    color: 0x33415c, // 設定水下陰暗深藍灰色
    roughness: 0.9 // 設定高粗糙度
  }); // 結束底面材質設定

  const materials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat]; // 依序指定立方體六個面（+X, -X, +Y, -Y, +Z, -Z）的材質
  const platformPositions = [ // 定義四塊方形平台的中心座標
    { x: -10, z: 2 }, // 第一塊平台座標（左前方主平台）
    { x: 11, z: 2 }, // 第二塊平台座標（右前方平台）
    { x: -10, z: -19 }, // 第三塊平台座標（左後方平台）
    { x: 11, z: -19 } // 第四塊平台座標（右後方新島嶼，放置兩棟高樓）
  ]; // 結束平台座標陣列

  const platformGeo = new THREE.BoxGeometry(14, 1.6, 14); // 建立長寬各 14、高 1.6 的方形平台幾何體
  platformPositions.forEach((pos) => { // 逐一建立四塊平台網格
    const platform = new THREE.Mesh(platformGeo, materials); // 結合幾何體與六面材質陣列
    platform.position.set(pos.x, 0.2, pos.z); // 設定平台中心 Y 為 0.2（底面 -0.6 在水下，頂面 1.0 在水上）
    platform.castShadow = true; // 讓平台對水面投射陰影
    platform.receiveShadow = true; // 讓平台頂面接收樹、長椅、路燈與高樓的柔和陰影
    scene.add(platform); // 將平台加入場景
  }); // 結束平台建立迴圈
} // 結束 createPlatforms 函式

function createAllBridges() { // 建立連接四塊平台的黃色欄杆橋樑
  createBridge(new THREE.Vector3(-3.3, PLATFORM_TOP_Y, 2), new THREE.Vector3(4.3, PLATFORM_TOP_Y, 2), 3.0); // 建立連接平台 1 與平台 2 的水平橋樑
  createBridge(new THREE.Vector3(-10, PLATFORM_TOP_Y, -4.7), new THREE.Vector3(-10, PLATFORM_TOP_Y, -12.3), 3.0); // 建立連接平台 1 與平台 3 的縱向橋樑
  createBridge(new THREE.Vector3(4.4, PLATFORM_TOP_Y, -4.6), new THREE.Vector3(-3.4, PLATFORM_TOP_Y, -12.4), 2.8); // 建立連接平台 2 與平台 3 的斜向橋樑
  createBridge(new THREE.Vector3(11, PLATFORM_TOP_Y, -4.7), new THREE.Vector3(11, PLATFORM_TOP_Y, -12.3), 3.0); // 建立連接平台 2 與新島嶼的縱向橋樑
  createBridge(new THREE.Vector3(-3.3, PLATFORM_TOP_Y, -19), new THREE.Vector3(4.3, PLATFORM_TOP_Y, -19), 3.0); // 建立連接平台 3 與新島嶼的水平橋樑
} // 結束 createAllBridges 函式

function createBridge(startVec, endVec, width) { // 依據起點、終點與寬度建立帶有黃色欄杆的橋樑
  const bridgeGroup = new THREE.Group(); // 建立橋樑群組容器
  const diff = new THREE.Vector3().subVectors(endVec, startVec); // 計算終點減起點的向量差
  const length = diff.length(); // 取得橋樑總長度
  const midPoint = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5); // 計算橋樑中心點座標
  const angle = Math.atan2(diff.x, diff.z); // 計算橋樑在 XZ 平面上的旋轉角度

  bridgeGroup.position.copy(midPoint); // 將橋樑群組定位於中心點
  bridgeGroup.rotation.y = angle; // 依角度旋轉橋樑使其對準兩塊平台

  const deckMat = new THREE.MeshStandardMaterial({ color: 0xa9927d, roughness: 0.85 }); // 建立木質淺棕色橋面材質
  const deckGeo = new THREE.BoxGeometry(width, 0.25, length); // 建立橋面長方體幾何體
  const deckMesh = new THREE.Mesh(deckGeo, deckMat); // 建立橋面網格
  deckMesh.position.y = -0.1; // 微微下移使橋面頂部與平台頂面齊平
  deckMesh.castShadow = true; // 讓橋面投射陰影至水面
  deckMesh.receiveShadow = true; // 讓橋面接收欄杆與行人的陰影
  bridgeGroup.add(deckMesh); // 將橋面加入橋樑群組

  const railMat = new THREE.MeshStandardMaterial({ color: 0xffcc00, roughness: 0.45 }); // 建立亮黃色欄杆材質
  const sideOffsets = [-width / 2 + 0.12, width / 2 - 0.12]; // 計算橋樑左右兩側欄杆的 X 軸偏移位置
  const postCount = Math.max(3, Math.floor(length / 1.8) + 1); // 依橋樑長度計算立柱數量

  sideOffsets.forEach((xOffset) => { // 分別建立左側與右側欄杆
    const topBarGeo = new THREE.CylinderGeometry(0.06, 0.06, length, 8); // 建立上方橫向圓柱扶手
    const topBar = new THREE.Mesh(topBarGeo, railMat); // 建立上方扶手網格
    topBar.rotation.x = Math.PI / 2; // 旋轉圓柱使其沿著橋樑長度方向水平延伸
    topBar.position.set(xOffset, 0.85, 0); // 設定上方扶手高度位置
    topBar.castShadow = true; // 開啟扶手投射陰影
    bridgeGroup.add(topBar); // 將上方扶手加入橋樑群組

    const midBarGeo = new THREE.CylinderGeometry(0.045, 0.045, length, 8); // 建立中層橫向圓柱欄杆
    const midBar = new THREE.Mesh(midBarGeo, railMat); // 建立中層欄杆網格
    midBar.rotation.x = Math.PI / 2; // 旋轉使其水平延伸
    midBar.position.set(xOffset, 0.45, 0); // 設定中層欄杆高度位置
    midBar.castShadow = true; // 開啟中層欄杆陰影
    bridgeGroup.add(midBar); // 將中層欄杆加入橋樑群組

    for (let i = 0; i < postCount; i++) { // 沿橋樑長度迴圈放置垂直欄杆立柱
      const zPos = -length / 2 + 0.3 + (i / (postCount - 1)) * (length - 0.6); // 均勻計算每根立柱的 Z 軸位置
      const postGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8); // 建立垂直圓柱立柱幾何體
      const post = new THREE.Mesh(postGeo, railMat); // 建立立柱網格
      post.position.set(xOffset, 0.45, zPos); // 設定立柱座標位置
      post.castShadow = true; // 開啟立柱投射陰影
      bridgeGroup.add(post); // 將立柱加入橋樑群組
    } // 結束立柱建立迴圈
  }); // 結束左右欄杆迴圈

  scene.add(bridgeGroup); // 將完整橋樑群組加入場景
} // 結束 createBridge 函式

function createTree(x, y, z, isBrown) { // 使用圓柱樹幹與三顆大小不同多面體球建立低多邊形樹
  const treeGroup = new THREE.Group(); // 建立樹木群組容器
  treeGroup.position.set(x, y, z); // 設定樹木於平台上的座標位置

  const trunkHeight = 1.6 + Math.random() * 0.5; // 隨機微調樹幹高度增加自然變化
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, trunkHeight, 6); // 建立 6 邊形低多邊形圓柱樹幹
  const trunkMat = new THREE.MeshStandardMaterial({ // 建立樹幹棕色材質
    color: 0x6f4e37, // 設定深咖啡色樹皮顏色
    roughness: 0.9, // 設定粗糙質感
    flatShading: true // 開啟平面著色強化低多邊形效果
  }); // 結束樹幹材質設定
  const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat); // 建立樹幹網格
  trunkMesh.position.y = trunkHeight / 2; // 將樹幹底部對齊平台頂面
  trunkMesh.castShadow = true; // 讓樹幹投射柔和陰影
  trunkMesh.receiveShadow = true; // 讓樹幹接收陰影
  treeGroup.add(trunkMesh); // 將樹幹加入樹木群組

  const greenPalette = [0x40916c, 0x52b788, 0x2d6a4f]; // 定義三種不同深淺的綠色樹冠色盤
  const brownPalette = [0x8d5524, 0xa47148, 0x6c4627]; // 定義三種不同深淺的棕色樹冠色盤
  const palette = isBrown ? brownPalette : greenPalette; // 依據參數決定採用棕色或綠色多面球體

  const crownSpecs = [ // 定義三顆大小與位置各異的多面體球規格
    { radius: 1.05, ox: 0, oy: trunkHeight + 0.45, oz: 0 }, // 第一顆：主體大尺寸多面體球
    { radius: 0.78, ox: 0.48, oy: trunkHeight + 0.95, oz: 0.3 }, // 第二顆：側邊中尺寸多面體球
    { radius: 0.56, ox: -0.38, oy: trunkHeight + 1.35, oz: -0.25 } // 第三顆：頂部小尺寸多面體球
  ]; // 結束樹冠規格陣列

  crownSpecs.forEach((spec, idx) => { // 逐一建立三顆多面體球樹冠
    const sphereGeo = new THREE.IcosahedronGeometry(spec.radius, 0); // 建立二十面體低多邊形球體幾何體
    const sphereMat = new THREE.MeshStandardMaterial({ // 建立樹冠材質
      color: palette[idx], // 依序套用色盤中的顏色
      roughness: 0.8, // 設定啞光粗糙度
      flatShading: true // 開啟平面著色突顯多面體稜角
    }); // 結束樹冠材質設定
    const crownMesh = new THREE.Mesh(sphereGeo, sphereMat); // 建立樹冠多面體球網格
    crownMesh.position.set(spec.ox, spec.oy, spec.oz); // 設定每顆球體的錯落位置
    crownMesh.rotation.set(idx * 0.6, idx * 1.1, 0); // 稍微旋轉每顆球體讓造型更立體自然
    crownMesh.castShadow = true; // 讓樹冠投射陰影
    crownMesh.receiveShadow = true; // 讓樹冠彼此接收陰影
    treeGroup.add(crownMesh); // 將樹冠加入樹木群組
  }); // 結束樹冠建立迴圈

  scene.add(treeGroup); // 將整棵低多邊形樹加入場景
} // 結束 createTree 函式

function createBench(x, y, z, rotY) { // 使用方塊與圓柱拼出低多邊形長椅
  const benchGroup = new THREE.Group(); // 建立長椅群組容器
  benchGroup.position.set(x, y, z); // 設定長椅於平台上的位置
  benchGroup.rotation.y = rotY; // 設定長椅朝向角度

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.8 }); // 建立木頭椅面材質
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.5 }); // 建立深色金屬椅腳材質

  const seatGeo = new THREE.BoxGeometry(1.8, 0.12, 0.65); // 建立長椅座面方塊幾何體
  const seatMesh = new THREE.Mesh(seatGeo, woodMat); // 建立座面網格
  seatMesh.position.set(0, 0.45, 0); // 設定座面高度為 0.45
  seatMesh.castShadow = true; // 開啟座面陰影投射
  seatMesh.receiveShadow = true; // 開啟座面接收陰影
  benchGroup.add(seatMesh); // 將座面加入長椅群組

  const backGeo = new THREE.BoxGeometry(1.8, 0.55, 0.1); // 建立長椅靠背方塊幾何體
  const backMesh = new THREE.Mesh(backGeo, woodMat); // 建立靠背網格
  backMesh.position.set(0, 0.78, -0.28); // 設定靠背於座面後方
  backMesh.rotation.x = -0.12; // 微幅後傾增加舒適視覺感
  backMesh.castShadow = true; // 開啟靠背陰影投射
  backMesh.receiveShadow = true; // 開啟靠背接收陰影
  benchGroup.add(backMesh); // 將靠背加入長椅群組

  const legGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.45, 6); // 建立 6 邊形圓柱椅腳幾何體
  [-0.75, 0.75].forEach((lx) => { // 在左右兩端建立前後四隻椅腳
    [-0.22, 0.22].forEach((lz) => { // 迴圈處理前後 Z 軸偏移
      const leg = new THREE.Mesh(legGeo, metalMat); // 建立單隻椅腳網格
      leg.position.set(lx, 0.225, lz); // 設定椅腳座標位置
      leg.castShadow = true; // 開啟椅腳陰影投射
      benchGroup.add(leg); // 將椅腳加入長椅群組
    }); // 結束前後椅腳迴圈
  }); // 結束左右椅腳迴圈

  const armGeo = new THREE.BoxGeometry(0.08, 0.08, 0.62); // 建立長椅扶手方塊幾何體
  [-0.85, 0.85].forEach((ax) => { // 在左右兩側建立扶手
    const arm = new THREE.Mesh(armGeo, metalMat); // 建立扶手網格
    arm.position.set(ax, 0.65, 0); // 設定扶手高度於座面之上
    arm.castShadow = true; // 開啟扶手陰影投射
    benchGroup.add(arm); // 將扶手加入長椅群組
  }); // 結束扶手建立迴圈

  scene.add(benchGroup); // 將長椅群組加入場景
} // 結束 createBench 函式

function createStreetLamp(x, y, z, rotY) { // 使用方塊、圓柱與球體拼出低多邊形路燈
  const lampGroup = new THREE.Group(); // 建立路燈群組容器
  lampGroup.position.set(x, y, z); // 設定路燈於平台上的座標
  lampGroup.rotation.y = rotY; // 設定燈臂朝向角度

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x343a40, roughness: 0.4, metalness: 0.4 }); // 建立深鐵灰色燈柱金屬材質
  const bulbMat = new THREE.MeshStandardMaterial({ // 建立暖黃色發光燈泡材質
    color: 0xfff3b0, // 設定淺暖黃色燈泡本體
    emissive: 0xffd166, // 設定自發光暖黃色光暈
    emissiveIntensity: 0.9, // 設定自發光強度
    roughness: 0.2 // 設定低粗糙度呈現玻璃質感
  }); // 結束燈泡材質設定

  const baseGeo = new THREE.BoxGeometry(0.45, 0.25, 0.45); // 建立方形底座幾何體
  const baseMesh = new THREE.Mesh(baseGeo, poleMat); // 建立底座網格
  baseMesh.position.y = 0.125; // 將底座置於平台表面
  baseMesh.castShadow = true; // 開啟底座陰影投射
  baseMesh.receiveShadow = true; // 開啟底座接收陰影
  lampGroup.add(baseMesh); // 將底座加入路燈群組

  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8); // 建立向上漸細的圓柱燈桿
  const poleMesh = new THREE.Mesh(poleGeo, poleMat); // 建立燈桿網格
  poleMesh.position.y = 1.9; // 設定燈桿中心高度
  poleMesh.castShadow = true; // 開啟燈桿陰影投射
  lampGroup.add(poleMesh); // 將燈桿加入路燈群組

  const armGeo = new THREE.BoxGeometry(0.1, 0.1, 0.95); // 建立頂部橫向懸臂方塊
  const armMesh = new THREE.Mesh(armGeo, poleMat); // 建立懸臂網格
  armMesh.position.set(0, 3.65, 0.42); // 將懸臂安裝於燈桿頂端並向前延伸
  armMesh.castShadow = true; // 開啟懸臂陰影投射
  lampGroup.add(armMesh); // 將懸臂加入路燈群組

  const capGeo = new THREE.CylinderGeometry(0.26, 0.34, 0.15, 8); // 建立圓柱形燈罩頂蓋
  const capMesh = new THREE.Mesh(capGeo, poleMat); // 建立燈罩網格
  capMesh.position.set(0, 3.55, 0.82); // 將燈罩置於懸臂末端下方
  capMesh.castShadow = true; // 開啟燈罩陰影投射
  lampGroup.add(capMesh); // 將燈罩加入路燈群組

  const bulbGeo = new THREE.IcosahedronGeometry(0.2, 1); // 建立低多邊形球體燈泡
  const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat); // 建立燈泡網格
  bulbMesh.position.set(0, 3.38, 0.82); // 將燈泡懸掛於燈罩正下方
  lampGroup.add(bulbMesh); // 將燈泡加入路燈群組

  scene.add(lampGroup); // 將完整路燈群組加入場景
} // 結束 createStreetLamp 函式

function createBuilding(x, y, z, width, height, depth, wallColor, hasSpire) { // 使用方塊、圓柱與球體建立低多邊形高樓
  const buildingGroup = new THREE.Group(); // 建立高樓群組容器
  buildingGroup.position.set(x, y, z); // 設定高樓於新島嶼上的基準位置

  const wallMat = new THREE.MeshStandardMaterial({ // 建立高樓外牆材質
    color: wallColor, // 套用傳入的建築外牆主色
    roughness: 0.75 // 設定適中霧面建築質感
  }); // 結束外牆材質設定
  const glassMat = new THREE.MeshStandardMaterial({ // 建立帶微光的玻璃窗帶材質
    color: 0xa8dadc, // 設定淡青藍色玻璃顏色
    emissive: 0xffe699, // 設定微微透出室內暖光的發光色
    emissiveIntensity: 0.25, // 設定低發光強度保持自然日間感
    roughness: 0.25 // 設定低粗糙度呈現玻璃反光
  }); // 結束玻璃材質設定
  const roofMat = new THREE.MeshStandardMaterial({ // 建立屋頂深色結構材質
    color: 0x495057, // 設定深灰鐵色屋頂結構
    roughness: 0.6 // 設定屋頂材質粗糙度
  }); // 結束屋頂材質設定

  const mainGeo = new THREE.BoxGeometry(width, height, depth); // 建立高樓主體長方體幾何體
  const mainMesh = new THREE.Mesh(mainGeo, wallMat); // 建立高樓主體網格
  mainMesh.position.y = height / 2; // 將主體底部對齊島嶼頂面
  mainMesh.castShadow = true; // 開啟高樓主體投射柔和陰影
  mainMesh.receiveShadow = true; // 開啟高樓主體接收陰影
  buildingGroup.add(mainMesh); // 將主體加入高樓群組

  const floorCount = Math.floor(height / 1.4); // 依據樓高計算水平玻璃窗帶的層數
  for (let i = 1; i < floorCount; i++) { // 逐層建立環繞高樓的水平玻璃窗帶
    const bandGeo = new THREE.BoxGeometry(width + 0.08, 0.42, depth + 0.08); // 建立略大於主體的玻璃窗帶方塊
    const bandMesh = new THREE.Mesh(bandGeo, glassMat); // 建立窗帶網格
    bandMesh.position.y = i * 1.4; // 設定該樓層窗帶的高度位置
    buildingGroup.add(bandMesh); // 將窗帶加入高樓群組
  } // 結束玻璃窗帶迴圈

  const crownHeight = 1.4; // 設定頂層退縮機房結構高度
  const crownGeo = new THREE.BoxGeometry(width * 0.65, crownHeight, depth * 0.65); // 建立屋頂退縮方塊幾何體
  const crownMesh = new THREE.Mesh(crownGeo, roofMat); // 建立屋頂結構網格
  crownMesh.position.y = height + crownHeight / 2; // 將屋頂結構置於主體頂端
  crownMesh.castShadow = true; // 開啟屋頂結構陰影投射
  crownMesh.receiveShadow = true; // 開啟屋頂結構接收陰影
  buildingGroup.add(crownMesh); // 將屋頂結構加入高樓群組

  if (hasSpire) { // 依參數決定是否加上圓柱天線尖塔與頂端信號球
    const spireGeo = new THREE.CylinderGeometry(0.05, 0.14, 2.4, 6); // 建立漸細圓柱天線塔
    const spireMesh = new THREE.Mesh(spireGeo, roofMat); // 建立天線塔網格
    spireMesh.position.y = height + crownHeight + 1.2; // 將天線塔立於屋頂結構正中央
    spireMesh.castShadow = true; // 開啟天線塔陰影投射
    buildingGroup.add(spireMesh); // 將天線塔加入高樓群組

    const beaconGeo = new THREE.SphereGeometry(0.16, 8, 8); // 建立頂端球體警示燈
    const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff595e, emissive: 0xff595e, emissiveIntensity: 0.9 }); // 建立紅色發光警示球材質
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat); // 建立警示球網格
    beaconMesh.position.y = height + crownHeight + 2.45; // 將警示球置於天線最頂端
    buildingGroup.add(beaconMesh); // 將警示球加入高樓群組
  } else { // 若無天線尖塔則改建圓柱形屋頂觀景台
    const domeGeo = new THREE.CylinderGeometry(width * 0.28, width * 0.34, 0.9, 8); // 建立八邊形圓柱屋頂觀景台
    const domeMesh = new THREE.Mesh(domeGeo, wallMat); // 建立觀景台網格
    domeMesh.position.y = height + crownHeight + 0.45; // 將觀景台置於屋頂結構上方
    domeMesh.castShadow = true; // 開啟觀景台陰影投射
    buildingGroup.add(domeMesh); // 將觀景台加入高樓群組
  } // 結束屋頂造型分支

  scene.add(buildingGroup); // 將完整高樓群組加入場景
} // 結束 createBuilding 函式

function createStampCircles() { // 在四座島嶼地圖上標示 5 個圓圈作為集章標識點
  const stampLocations = [ // 定義 5 個集章圓圈的地面座標位置
    { x: -10.0, z: -1.5 }, // 集章點 1：第一塊平台北側空地
    { x: 11.0, z: 2.2 }, // 集章點 2：第二塊平台中央廣場
    { x: 7.5, z: 4.2 }, // 集章點 3：第二塊平台西南側角落
    { x: -10.0, z: -19.0 }, // 集章點 4：第三塊平台中央廣場
    { x: 11.2, z: -19.0 } // 集章點 5：第四塊新島嶼雙塔前廣場
  ]; // 結束 5 個集章點座標陣列

  stampLocations.forEach((loc) => { // 逐一建立 5 個集章標識圈與浮動提示標記
    const group = new THREE.Group(); // 建立單一集章點群組
    group.position.set(loc.x, PLATFORM_TOP_Y + 0.03, loc.z); // 貼近平台頂面略高 0.03 避免閃爍

    const ringGeo = new THREE.RingGeometry(0.85, 1.18, 28); // 建立外圈圓環幾何體
    const ringMat = new THREE.MeshStandardMaterial({ // 建立發光金黃色圓環材質
      color: 0xffbe0b, // 設定金黃色外環顏色
      emissive: 0xfb8500, // 設定微弱自發光讓圓圈在地圖上更顯眼
      emissiveIntensity: 0.55, // 設定發光強度
      side: THREE.DoubleSide // 雙面渲染確保從任何角度都能看到
    }); // 結束圓環材質設定
    const ringMesh = new THREE.Mesh(ringGeo, ringMat); // 建立圓環網格
    ringMesh.rotation.x = -Math.PI / 2; // 平放於平台地面上
    group.add(ringMesh); // 將圓環加入集章點群組

    const fillGeo = new THREE.CircleGeometry(0.82, 28); // 建立內圈半透明圓盤幾何體
    const fillMat = new THREE.MeshBasicMaterial({ // 建立半透明基礎材質
      color: 0xffd166, // 設定淺金黃色內圈底色
      transparent: true, // 開啟透明度
      opacity: 0.28, // 設定柔和半透明效果
      side: THREE.DoubleSide // 雙面渲染
    }); // 結束內圈材質設定
    const fillMesh = new THREE.Mesh(fillGeo, fillMat); // 建立內圈網格
    fillMesh.rotation.x = -Math.PI / 2; // 平放於平台地面上
    group.add(fillMesh); // 將內圈加入集章點群組

    const iconGeo = new THREE.OctahedronGeometry(0.28, 0); // 建立懸浮於圈上方的八面體集章寶石標記
    const iconMat = new THREE.MeshStandardMaterial({ // 建立浮動標記材質
      color: 0xffbe0b, // 設定金黃色寶石色調
      emissive: 0xff9f1c, // 設定自發光色
      emissiveIntensity: 0.65, // 設定發光強度
      flatShading: true // 開啟平面著色呈現低多邊形稜角
    }); // 結束浮動標記材質設定
    const iconMesh = new THREE.Mesh(iconGeo, iconMat); // 建立浮動標記網格
    iconMesh.position.y = 0.75; // 懸浮於地面圓圈上方
    iconMesh.castShadow = true; // 開啟投射陰影
    group.add(iconMesh); // 將浮動標記加入集章點群組

    scene.add(group); // 將完整集章標識圈加入場景
    stampSpots.push({ // 將集章點狀態存入全域陣列以便碰撞偵測與動畫
      x: loc.x, // 記錄 X 座標
      z: loc.z, // 記錄 Z 座標
      collected: false, // 初始狀態為尚未蓋章
      ringMat, // 儲存外圈材質以便蓋章後變色
      fillMat, // 儲存內圈材質以便蓋章後變色
      iconMesh // 儲存浮動標記以便旋轉與隱藏
    }); // 結束集章點物件推入
  }); // 結束 5 個集章點建立迴圈
} // 結束 createStampCircles 函式

function getCollectedStampCount() { // 回傳目前已完成的集章數量
  return stampSpots.filter((s) => s.collected).length; // 計算 collected 為 true 的集章點總數
} // 結束 getCollectedStampCount 函式

function createAirplane() { // 使用圓柱、方塊與球體建立在天空中飛行的民航客機
  airplaneGroup = new THREE.Group(); // 建立民航客機群組容器

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.4 }); // 建立白色機身材質
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x0077b6, roughness: 0.45 }); // 建立航空藍尾翼與塗裝材質
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.2 }); // 建立深藍色駕駛艙與客艙窗戶材質
  const engineMat = new THREE.MeshStandardMaterial({ color: 0x6c757d, roughness: 0.35, metalness: 0.4 }); // 建立金屬灰引擎材質

  const fuselageGeo = new THREE.CylinderGeometry(0.55, 0.55, 4.8, 12); // 建立圓柱形客機主機身
  const fuselageMesh = new THREE.Mesh(fuselageGeo, bodyMat); // 建立機身網格
  fuselageMesh.rotation.x = Math.PI / 2; // 旋轉使機身沿著 Z 軸水平前進方向延伸
  fuselageMesh.castShadow = true; // 開啟機身投射陰影
  airplaneGroup.add(fuselageMesh); // 將機身加入客機群組

  const noseGeo = new THREE.SphereGeometry(0.55, 12, 10); // 建立球體作為機頭圓弧鼻錐
  const noseMesh = new THREE.Mesh(noseGeo, bodyMat); // 建立機頭網格
  noseMesh.position.set(0, 0, 2.4); // 置於機身最前端
  noseMesh.scale.set(1, 1, 1.5); // 沿 Z 軸拉長呈現流線機鼻造型
  noseMesh.castShadow = true; // 開啟機頭陰影
  airplaneGroup.add(noseMesh); // 將機頭加入客機群組

  const tailConeGeo = new THREE.CylinderGeometry(0.18, 0.55, 1.4, 12); // 建立向後收窄的圓錐機尾
  const tailConeMesh = new THREE.Mesh(tailConeGeo, bodyMat); // 建立機尾網格
  tailConeMesh.rotation.x = Math.PI / 2; // 旋轉對準機身軸線
  tailConeMesh.position.set(0, 0.05, -3.1); // 置於機身最後端
  tailConeMesh.castShadow = true; // 開啟機尾陰影
  airplaneGroup.add(tailConeMesh); // 將機尾加入客機群組

  const cockpitGeo = new THREE.BoxGeometry(0.66, 0.24, 0.55); // 建立駕駛艙擋風玻璃方塊
  const cockpitMesh = new THREE.Mesh(cockpitGeo, glassMat); // 建立駕駛艙玻璃網格
  cockpitMesh.position.set(0, 0.25, 2.38); // 安裝於機頭上方前緣
  airplaneGroup.add(cockpitMesh); // 將駕駛艙玻璃加入客機群組

  const windowStripGeo = new THREE.BoxGeometry(1.13, 0.14, 3.4); // 建立貫穿兩側機身的客艙窗戶條紋
  const windowStripMesh = new THREE.Mesh(windowStripGeo, glassMat); // 建立客艙窗戶網格
  windowStripMesh.position.set(0, 0.12, 0.1); // 對齊機身兩側腰線位置
  airplaneGroup.add(windowStripMesh); // 將客艙窗戶加入客機群組

  [-1, 1].forEach((side) => { // 迴圈建立左右兩側主機翼與翼下引擎
    const wingGeo = new THREE.BoxGeometry(3.4, 0.1, 1.1); // 建立單側主機翼方塊
    const wingMesh = new THREE.Mesh(wingGeo, bodyMat); // 建立主機翼網格
    wingMesh.position.set(side * 1.85, -0.08, 0.1); // 設定機翼左右伸展位置
    wingMesh.rotation.y = side * -0.26; // 讓機翼向後掠呈現民航機後掠翼造型
    wingMesh.rotation.z = side * 0.05; // 給予輕微上反角增加穩定視覺感
    wingMesh.castShadow = true; // 開啟機翼投射陰影
    airplaneGroup.add(wingMesh); // 將機翼加入客機群組

    const wingletGeo = new THREE.BoxGeometry(0.08, 0.35, 0.45); // 建立翼尖小翼方塊
    const wingletMesh = new THREE.Mesh(wingletGeo, accentMat); // 建立藍色翼尖小翼網格
    wingletMesh.position.set(side * 3.45, 0.15, -0.32); // 安裝於主機翼最外側末端
    wingletMesh.rotation.z = side * -0.15; // 微微向外傾斜
    wingletMesh.castShadow = true; // 開啟翼尖小翼陰影
    airplaneGroup.add(wingletMesh); // 將翼尖小翼加入客機群組

    const engineGeo = new THREE.CylinderGeometry(0.24, 0.21, 1.05, 10); // 建立翼下噴射引擎圓柱
    const engineMesh = new THREE.Mesh(engineGeo, engineMat); // 建立引擎網格
    engineMesh.rotation.x = Math.PI / 2; // 旋轉對齊飛行前進方向
    engineMesh.position.set(side * 1.45, -0.35, 0.35); // 吊掛於主機翼下方
    engineMesh.castShadow = true; // 開啟引擎陰影
    airplaneGroup.add(engineMesh); // 將引擎加入客機群組
  }); // 結束左右機翼與引擎迴圈

  const vTailGeo = new THREE.BoxGeometry(0.1, 1.35, 1.05); // 建立垂直尾翼方塊
  const vTailMesh = new THREE.Mesh(vTailGeo, accentMat); // 建立藍色垂直尾翼網格
  vTailMesh.position.set(0, 0.78, -2.75); // 立於機尾上方
  vTailMesh.rotation.x = -0.28; // 向後傾斜呈現流線尾翼
  vTailMesh.castShadow = true; // 開啟垂直尾翼陰影
  airplaneGroup.add(vTailMesh); // 將垂直尾翼加入客機群組

  const hTailGeo = new THREE.BoxGeometry(2.1, 0.08, 0.65); // 建立水平尾翼方塊
  const hTailMesh = new THREE.Mesh(hTailGeo, accentMat); // 建立水平尾翼網格
  hTailMesh.position.set(0, 0.18, -3.05); // 安裝於機尾左右兩側
  hTailMesh.castShadow = true; // 開啟水平尾翼陰影
  airplaneGroup.add(hTailMesh); // 將水平尾翼加入客機群組

  airplaneGroup.position.set(0.5, 24.5, -8.5); // 設定民航客機初始飛行高度於高空
  scene.add(airplaneGroup); // 將民航客機加入場景
} // 結束 createAirplane 函式

function createNameLabelTexture(nameText) { // 使用 Canvas 繪製玩家頭頂名字標籤貼圖
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas 元素
  canvas.width = 256; // 設定標籤畫布寬度為 256 像素
  canvas.height = 64; // 設定標籤畫布高度為 64 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖上下文

  ctx.clearRect(0, 0, canvas.width, canvas.height); // 清空畫布保持背景透明
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'; // 設定半透明深藍黑色名牌底色
  ctx.beginPath(); // 開始繪製圓角矩形背景
  ctx.roundRect(12, 8, 232, 48, 20); // 繪製圓角膠囊底框
  ctx.fill(); // 填滿背景顏色

  ctx.font = 'bold 26px sans-serif'; // 設定粗體無襯線字型
  ctx.fillStyle = '#ffffff'; // 設定白色文字顏色
  ctx.textAlign = 'center'; // 設定文字水平置中
  ctx.textBaseline = 'middle'; // 設定文字垂直置中
  ctx.fillText(nameText, canvas.width / 2, canvas.height / 2 + 1); // 在膠囊中心繪製玩家名字

  return new THREE.CanvasTexture(canvas); // 將畫布轉為 Three.js 貼圖並回傳
} // 結束 createNameLabelTexture 函式

function createPlayer() { // 建立可由玩家鍵盤操作、改名字與更換衣服、褲子顏色的主角角色
  const group = new THREE.Group(); // 建立玩家群組容器
  group.position.set(-10, PLATFORM_TOP_Y, 2); // 將玩家初始位置設於第一塊平台中央

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcdb2, roughness: 0.8 }); // 建立玩家膚色材質
  playerShirtMat = new THREE.MeshStandardMaterial({ color: 0xff595e, roughness: 0.7 }); // 建立玩家衣服材質（預設紅色）
  playerPantsMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.8 }); // 建立玩家褲子材質（預設深藍色）
  const markerMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffbe0b, emissiveIntensity: 0.7 }); // 建立頭頂金色辨識圓環材質

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), skinMat); // 建立玩家低多邊形球體頭部
  head.position.y = 1.62; // 設定頭部高度（略高於一般路人方便辨識）
  head.castShadow = true; // 開啟頭部陰影
  group.add(head); // 將頭部加入玩家群組

  const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8), markerMat); // 建立玩家頭頂辨識小圓盤
  marker.position.y = 2.05; // 懸浮於玩家頭頂上方
  group.add(marker); // 將辨識圓盤加入玩家群組

  const nameMat = new THREE.SpriteMaterial({ // 建立永遠面向攝影機的精靈材質
    map: createNameLabelTexture('玩家 1'), // 套用預設「玩家 1」的名字貼圖
    transparent: true, // 開啟透明通道顯示圓角外圍
    depthWrite: false // 關閉深度寫入避免遮擋後方透明物體
  }); // 結束精靈材質設定
  playerNameSprite = new THREE.Sprite(nameMat); // 建立頭頂名字標籤精靈
  playerNameSprite.position.y = 2.55; // 將名字標籤懸浮於辨識圓盤上方
  playerNameSprite.scale.set(2.4, 0.6, 1); // 設定標籤寬高比例
  group.add(playerNameSprite); // 將名字標籤加入玩家群組

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), playerShirtMat); // 建立玩家上衣軀幹方塊
  body.position.y = 1.08; // 設定軀幹高度
  body.castShadow = true; // 開啟軀幹陰影
  group.add(body); // 將軀幹加入玩家群組

  const legGeo = new THREE.BoxGeometry(0.18, 0.56, 0.18); // 建立玩家腿部（褲子）方塊幾何體
  const leftLeg = new THREE.Mesh(legGeo, playerPantsMat); // 建立左褲管網格
  leftLeg.position.set(-0.12, 0.38, 0); // 設定左腿初始位置
  leftLeg.castShadow = true; // 開啟左腿陰影
  group.add(leftLeg); // 將左腿加入玩家群組

  const rightLeg = new THREE.Mesh(legGeo, playerPantsMat); // 建立右褲管網格
  rightLeg.position.set(0.12, 0.38, 0); // 設定右腿初始位置
  rightLeg.castShadow = true; // 開啟右腿陰影
  group.add(rightLeg); // 將右腿加入玩家群組

  const armGeo = new THREE.BoxGeometry(0.14, 0.5, 0.14); // 建立玩家手臂（袖子）方塊幾何體
  const leftArm = new THREE.Mesh(armGeo, playerShirtMat); // 建立左手臂網格
  leftArm.position.set(-0.34, 1.08, 0); // 設定左手臂位置
  leftArm.castShadow = true; // 開啟左手臂陰影
  group.add(leftArm); // 將左手臂加入玩家群組

  const rightArm = new THREE.Mesh(armGeo, playerShirtMat); // 建立右手臂網格
  rightArm.position.set(0.34, 1.08, 0); // 設定右手臂位置
  rightArm.castShadow = true; // 開啟右手臂陰影
  group.add(rightArm); // 將右手臂加入玩家群組

  scene.add(group); // 將完整玩家角色加入 Three.js 場景
  playerObj = { group, leftLeg, rightLeg, leftArm, rightArm }; // 儲存玩家物件與四肢參考以便走路動畫
} // 結束 createPlayer 函式

function setPlayerName(newName) { // 即時更新玩家頭頂顯示名字的函式
  if (!playerNameSprite) return; // 若名字標籤尚未建立則直接返回
  const trimmed = newName.trim(); // 去除前後空白字元
  const displayName = trimmed.length > 0 ? trimmed.slice(0, 12) : '玩家'; // 若輸入空白則顯示預設「玩家」，並限制最長 12 字
  if (playerNameSprite.material.map) { // 若已有舊貼圖存在
    playerNameSprite.material.map.dispose(); // 釋放舊貼圖記憶體避免累積
  } // 結束舊貼圖釋放檢查
  playerNameSprite.material.map = createNameLabelTexture(displayName); // 產生並套用新名字貼圖
  playerNameSprite.material.needsUpdate = true; // 通知材質更新渲染內容
} // 結束 setPlayerName 函式

function setPlayerColors(shirtHex, pantsHex) { // 即時變更玩家衣服與褲子顏色的函式
  if (playerShirtMat) { // 確認衣服材質已初始化
    playerShirtMat.color.set(shirtHex); // 套用新的衣服色碼
  } // 結束衣服材質檢查
  if (playerPantsMat) { // 確認褲子材質已初始化
    playerPantsMat.color.set(pantsHex); // 套用新的褲子色碼
  } // 結束褲子材質檢查
} // 結束 setPlayerColors 函式

function isWalkablePosition(x, z) { // 判斷指定座標是否位於四塊平台或五座橋樑的可行走範圍內
  const onP1 = x >= -16.5 && x <= -3.5 && z >= -4.5 && z <= 8.5; // 檢查是否在平台 1 範圍內
  const onP2 = x >= 4.5 && x <= 17.5 && z >= -4.5 && z <= 8.5; // 檢查是否在平台 2 範圍內
  const onP3 = x >= -16.5 && x <= -3.5 && z >= -25.5 && z <= -12.5; // 檢查是否在平台 3 範圍內
  const onP4 = x >= 4.5 && x <= 17.5 && z >= -25.5 && z <= -12.5; // 檢查是否在平台 4（新島嶼）範圍內
  const onB1 = x >= -4.0 && x <= 4.8 && z >= 0.8 && z <= 3.2; // 檢查是否在橋 1 範圍內
  const onB2 = x >= -11.2 && x <= -8.8 && z >= -13.0 && z <= -4.0; // 檢查是否在橋 2 範圍內
  const onB4 = x >= 9.8 && x <= 12.2 && z >= -13.0 && z <= -4.0; // 檢查是否在橋 4 範圍內
  const onB5 = x >= -4.0 && x <= 4.8 && z >= -20.2 && z <= -17.8; // 檢查是否在橋 5 範圍內

  const diagMin = Math.min(-3.4, 4.4); // 計算斜橋（橋 3）X 軸最小邊界
  const diagMax = Math.max(-3.4, 4.4); // 計算斜橋（橋 3）X 軸最大邊界
  const onB3 = x >= diagMin - 0.8 && x <= diagMax + 0.8 && Math.abs((z + 9.0) - (x - 0.5)) <= 1.5; // 檢查是否在斜橋帶狀範圍內

  return onP1 || onP2 || onP3 || onP4 || onB1 || onB2 || onB3 || onB4 || onB5; // 只要符合任一平台或橋樑即回傳可行走
} // 結束 isWalkablePosition 函式

function movePlayer(forwardInput, rightInput, deltaTime) { // 依鍵盤輸入方向與攝影機視角移動玩家
  if (!playerObj) return; // 若玩家尚未建立則直接返回
  const dt = Math.min(deltaTime, 0.05); // 限制最大時間步長避免卡頓暴衝

  if (forwardInput === 0 && rightInput === 0) { // 若沒有任何移動輸入則讓四肢恢復站姿
    playerObj.leftLeg.rotation.x = 0; // 左腿歸零
    playerObj.rightLeg.rotation.x = 0; // 右腿歸零
    playerObj.leftArm.rotation.x = 0; // 左手歸零
    playerObj.rightArm.rotation.x = 0; // 右手歸零
    return; // 結束函式
  } // 結束靜止處理

  const forwardX = -Math.sin(cameraAzimuth); // 計算相對於目前攝影機視角的前方 X 分量
  const forwardZ = -Math.cos(cameraAzimuth); // 計算相對於目前攝影機視角的前方 Z 分量
  const rightX = Math.cos(cameraAzimuth); // 計算相對於目前攝影機視角的右方 X 分量
  const rightZ = -Math.sin(cameraAzimuth); // 計算相對於目前攝影機視角的右方 Z 分量

  let dirX = forwardX * forwardInput + rightX * rightInput; // 合成世界座標 X 軸移動向量
  let dirZ = forwardZ * forwardInput + rightZ * rightInput; // 合成世界座標 Z 軸移動向量
  const len = Math.hypot(dirX, dirZ); // 計算移動向量長度
  if (len === 0) return; // 若長度為 0 則不移動
  dirX /= len; // 將 X 分量單位化
  dirZ /= len; // 將 Z 分量單位化

  const speed = 5.5; // 設定玩家移動速度（每秒 5.5 單位）
  const nextX = playerObj.group.position.x + dirX * speed * dt; // 計算下一步的 X 座標
  const nextZ = playerObj.group.position.z + dirZ * speed * dt; // 計算下一步的 Z 座標

  if (isWalkablePosition(nextX, playerObj.group.position.z)) { // 檢查 X 軸方向是否仍在平台或橋樑上
    playerObj.group.position.x = nextX; // 更新玩家 X 軸位置
  } // 結束 X 軸邊界檢查
  if (isWalkablePosition(playerObj.group.position.x, nextZ)) { // 檢查 Z 軸方向是否仍在平台或橋樑上
    playerObj.group.position.z = nextZ; // 更新玩家 Z 軸位置
  } // 結束 Z 軸邊界檢查

  playerObj.group.rotation.y = Math.atan2(dirX, dirZ); // 讓玩家面向實際移動方向
  playerWalkPhase += dt * 12.0; // 推進玩家走路動畫相位
  const swing = Math.sin(playerWalkPhase) * 0.6; // 計算四肢擺動幅度
  playerObj.leftLeg.rotation.x = swing; // 左腿前後擺動
  playerObj.rightLeg.rotation.x = -swing; // 右腿反向前後擺動
  playerObj.leftArm.rotation.x = -swing * 0.85; // 左手與左腿反向擺動
  playerObj.rightArm.rotation.x = swing * 0.85; // 右手與右腿反向擺動
} // 結束 movePlayer 函式

function populateSceneProps() { // 在四塊方形平台上配置樹、長椅、路燈與新島嶼的兩棟等高高樓
  createTree(-14.5, PLATFORM_TOP_Y, -2.5, false); // 平台 1：放置綠色低多邊形樹
  createTree(-5.5, PLATFORM_TOP_Y, 6.5, true); // 平台 1：放置棕色多面體球樹
  createTree(-14.8, PLATFORM_TOP_Y, 6.2, false); // 平台 1：放置綠色低多邊形樹
  createBench(-10, PLATFORM_TOP_Y, 6.8, Math.PI); // 平台 1：放置長椅
  createStreetLamp(-5.2, PLATFORM_TOP_Y, -2.2, Math.PI * 0.25); // 平台 1：放置路燈
  createStreetLamp(-15.0, PLATFORM_TOP_Y, 1.5, Math.PI * 0.5); // 平台 1：放置路燈

  createTree(15.2, PLATFORM_TOP_Y, -2.2, true); // 平台 2：放置棕色多面體球樹
  createTree(15.0, PLATFORM_TOP_Y, 6.5, false); // 平台 2：放置綠色低多邊形樹
  createTree(6.2, PLATFORM_TOP_Y, 6.8, false); // 平台 2：放置綠色低多邊形樹
  createBench(11, PLATFORM_TOP_Y, 6.8, Math.PI); // 平台 2：放置長椅
  createStreetLamp(6.0, PLATFORM_TOP_Y, -1.0, Math.PI * 0.5); // 平台 2：放置路燈
  createStreetLamp(15.5, PLATFORM_TOP_Y, 2.0, -Math.PI * 0.5); // 平台 2：放置路燈

  createTree(-15.0, PLATFORM_TOP_Y, -23.5, false); // 平台 3：放置綠色低多邊形樹
  createTree(-5.2, PLATFORM_TOP_Y, -23.5, true); // 平台 3：放置棕色多面體球樹
  createTree(-15.0, PLATFORM_TOP_Y, -14.5, true); // 平台 3：放置棕色多面體球樹
  createBench(-5.5, PLATFORM_TOP_Y, -16.5, -Math.PI / 2); // 平台 3：放置長椅
  createStreetLamp(-14.5, PLATFORM_TOP_Y, -19.0, Math.PI * 0.5); // 平台 3：放置路燈
  createStreetLamp(-5.5, PLATFORM_TOP_Y, -14.0, -Math.PI * 0.75); // 平台 3：放置路燈

  createBuilding(8.2, PLATFORM_TOP_Y, -22.2, 4.2, 16.5, 4.2, 0xe5e5e5, true); // 新島嶼（平台 4）：建立第一棟等高且加高的淺灰白色高樓（高度 16.5）
  createBuilding(14.0, PLATFORM_TOP_Y, -16.6, 3.8, 16.5, 3.8, 0xd4a373, false); // 新島嶼（平台 4）：建立第二棟等高且加高的暖砂色高樓（高度 16.5）
  createTree(14.8, PLATFORM_TOP_Y, -23.2, false); // 新島嶼（平台 4）：在高樓旁點綴綠色低多邊形樹
  createBench(7.0, PLATFORM_TOP_Y, -15.5, Math.PI * 0.25); // 新島嶼（平台 4）：放置長椅
  createStreetLamp(15.2, PLATFORM_TOP_Y, -20.5, -Math.PI * 0.5); // 新島嶼（平台 4）：放置路燈
} // 結束 populateSceneProps 函式

function createPedestrian(shirtColor) { // 建立可走路的低多邊形路人角色
  const group = new THREE.Group(); // 建立路人群組容器
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcdb2, roughness: 0.8 }); // 建立膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 }); // 建立上衣材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.85 }); // 建立深色長褲材質

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), skinMat); // 建立低多邊形球體頭部
  head.position.y = 1.45; // 設定頭部高度
  head.castShadow = true; // 開啟頭部陰影
  group.add(head); // 將頭部加入路人群組

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.24), shirtMat); // 建立方塊身體軀幹
  body.position.y = 0.98; // 設定軀幹高度
  body.castShadow = true; // 開啟軀幹陰影
  group.add(body); // 將軀幹加入路人群組

  const legGeo = new THREE.BoxGeometry(0.15, 0.52, 0.16); // 建立方塊腿部幾何體
  const leftLeg = new THREE.Mesh(legGeo, pantsMat); // 建立左腿網格
  leftLeg.position.set(-0.11, 0.35, 0); // 設定左腿初始位置
  leftLeg.castShadow = true; // 開啟左腿陰影
  group.add(leftLeg); // 將左腿加入路人群組

  const rightLeg = new THREE.Mesh(legGeo, pantsMat); // 建立右腿網格
  rightLeg.position.set(0.11, 0.35, 0); // 設定右腿初始位置
  rightLeg.castShadow = true; // 開啟右腿陰影
  group.add(rightLeg); // 將右腿加入路人群組

  const armGeo = new THREE.BoxGeometry(0.12, 0.45, 0.12); // 建立方塊手臂幾何體
  const leftArm = new THREE.Mesh(armGeo, shirtMat); // 建立左手臂網格
  leftArm.position.set(-0.29, 0.98, 0); // 設定左手臂位置
  leftArm.castShadow = true; // 開啟左手臂陰影
  group.add(leftArm); // 將左手臂加入路人群組

  const rightArm = new THREE.Mesh(armGeo, shirtMat); // 建立右手臂網格
  rightArm.position.set(0.29, 0.98, 0); // 設定右手臂位置
  rightArm.castShadow = true; // 開啟右手臂陰影
  group.add(rightArm); // 將右手臂加入路人群組

  return { group, leftLeg, rightLeg, leftArm, rightArm }; // 回傳路人模型與四肢參考以便動畫擺動
} // 結束 createPedestrian 函式

function createCyclist(shirtColor, bikeColor) { // 建立騎腳踏車的低多邊形路人角色
  const group = new THREE.Group(); // 建立騎士與腳踏車群組容器
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 }); // 建立黑色輪胎材質
  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, roughness: 0.4, metalness: 0.3 }); // 建立腳踏車車架材質
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcdb2, roughness: 0.8 }); // 建立騎士膚色材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 }); // 建立騎士上衣材質

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12); // 建立扁平圓柱體作為腳踏車輪胎
  const frontWheel = new THREE.Mesh(wheelGeo, wheelMat); // 建立前輪網格
  frontWheel.rotation.z = Math.PI / 2; // 旋轉輪胎使其垂直立於地面
  frontWheel.position.set(0, 0.32, 0.55); // 設定前輪座標位置
  frontWheel.castShadow = true; // 開啟前輪陰影
  group.add(frontWheel); // 將前輪加入群組

  const backWheel = new THREE.Mesh(wheelGeo, wheelMat); // 建立後輪網格
  backWheel.rotation.z = Math.PI / 2; // 旋轉後輪使其垂直立於地面
  backWheel.position.set(0, 0.32, -0.55); // 設定後輪座標位置
  backWheel.castShadow = true; // 開啟後輪陰影
  group.add(backWheel); // 將後輪加入群組

  const barGeo = new THREE.BoxGeometry(0.08, 0.08, 1.1); // 建立水平車架主樑方塊
  const frameBar = new THREE.Mesh(barGeo, frameMat); // 建立車架主樑網格
  frameBar.position.set(0, 0.58, 0); // 設定車架高度
  frameBar.castShadow = true; // 開啟車架陰影
  group.add(frameBar); // 將車架主樑加入群組

  const forkGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6); // 建立前叉圓柱幾何體
  const frontFork = new THREE.Mesh(forkGeo, frameMat); // 建立前叉網格
  frontFork.position.set(0, 0.62, 0.5); // 設定前叉位置連接前輪與龍頭
  frontFork.rotation.x = -0.15; // 微微後傾符合腳踏車造型
  frontFork.castShadow = true; // 開啟前叉陰影
  group.add(frontFork); // 將前叉加入群組

  const handleGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 6); // 建立橫向車把圓柱幾何體
  const handlebar = new THREE.Mesh(handleGeo, wheelMat); // 建立車把網格
  handlebar.rotation.z = Math.PI / 2; // 橫向放置車把
  handlebar.position.set(0, 0.94, 0.45); // 設定車把高度與位置
  handlebar.castShadow = true; // 開啟車把陰影
  group.add(handlebar); // 將車把加入群組

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.24), shirtMat); // 建立騎士軀幹方塊
  torso.position.set(0, 1.05, -0.05); // 設定騎士坐姿軀幹高度
  torso.rotation.x = 0.25; // 讓騎士身體微微前傾握住車把
  torso.castShadow = true; // 開啟騎士軀幹陰影
  group.add(torso); // 將騎士軀幹加入群組

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), skinMat); // 建立騎士低多邊形球體頭部
  head.position.set(0, 1.46, 0.05); // 設定騎士頭部位置
  head.castShadow = true; // 開啟騎士頭部陰影
  group.add(head); // 將騎士頭部加入群組

  return { group, frontWheel, backWheel }; // 回傳騎士與前後輪參考以便旋轉動畫
} // 結束 createCyclist 函式

function addTraveler(type, startIdx, targetIdx, speed, colorA, colorB) { // 建立並加入單一路人或腳踏車騎士至移動系統
  const model = type === 'cyclist' ? createCyclist(colorA, colorB) : createPedestrian(colorA); // 依類型建立騎士或行人模型
  const startPos = WAYPOINTS[startIdx].clone(); // 複製起點節點座標
  model.group.position.copy(startPos); // 將角色置於起點位置
  scene.add(model.group); // 將角色加入 Three.js 場景

  travelers.push({ // 將角色狀態物件推入全域 travelers 陣列
    type, // 記錄類型（'pedestrian' 或 'cyclist'）
    model, // 儲存模型與子零件參考
    prevIdx: startIdx, // 記錄上一個經過的節點索引
    targetIdx, // 記錄目前正在前往的目標節點索引
    speed, // 記錄移動速度（每秒單位距離）
    phase: Math.random() * Math.PI * 2 // 設定隨機動畫相位避免所有人動作完全同步
  }); // 結束物件推入
} // 結束 addTraveler 函式

function spawnTravelers() { // 生成多名在四個平台與橋樑間點到點移動的行人與騎士
  addTraveler('cyclist', 0, 1, 4.6, 0xe63946, 0x457b9d); // 騎士 1：從平台 1 出發騎往橋 1
  addTraveler('cyclist', 3, 12, 4.2, 0xf4a261, 0x2a9d8f); // 騎士 2：從平台 2 出發騎往新島嶼
  addTraveler('cyclist', 6, 7, 4.8, 0x9b5de5, 0xf15bb5); // 騎士 3：從平台 3 出發騎往橋 2
  addTraveler('pedestrian', 1, 2, 2.0, 0x2a9d8f, 0); // 行人 1：從橋 1 入口步行前往平台 2
  addTraveler('pedestrian', 14, 15, 1.9, 0xe76f51, 0); // 行人 2：從新島嶼廣場步行前往平台 3
  addTraveler('pedestrian', 8, 0, 2.1, 0x3a86ff, 0); // 行人 3：從橋 2 入口步行前往平台 1
} // 結束 spawnTravelers 函式

function updateScene(deltaTime) { // 每幀更新水面波動、高空客機飛行、集章圈互動與路人移動
  const dt = Math.min(deltaTime, 0.05); // 限制最大時間步長避免切換分頁時角色瞬移
  const nowSec = performance.now() * 0.001; // 取得目前經過的秒數用於動畫計算

  if (waterMesh) { // 若水面存在則執行微幅起伏動畫
    waterMesh.position.y = Math.sin(nowSec * 1.5) * 0.04; // 透過正弦波讓水面輕微上下浮動
  } // 結束水面動畫判斷

  stampSpots.forEach((spot) => { // 逐一更新 5 個集章圈動畫並檢查玩家是否踩入蓋章
    if (!spot.collected) { // 若該集章點尚未被收集
      spot.iconMesh.rotation.y += dt * 2.2; // 旋轉懸浮寶石標記吸引注意
      spot.iconMesh.position.y = 0.75 + Math.sin(nowSec * 3.0) * 0.12; // 上下輕微浮動

      if (playerObj) { // 若玩家物件已存在則檢查距離是否進入圓圈內
        const dx = playerObj.group.position.x - spot.x; // 計算玩家與集章點 X 軸距離
        const dz = playerObj.group.position.z - spot.z; // 計算玩家與集章點 Z 軸距離
        if (Math.hypot(dx, dz) < 1.25) { // 當玩家走進半徑 1.25 範圍內即完成蓋章
          spot.collected = true; // 標記此集章點已完成收集
          spot.ringMat.color.set(0x06d6a0); // 將外圈改為亮翠綠色表示已集章
          spot.ringMat.emissive.set(0x059669); // 同步調整發光色為綠色
          spot.fillMat.color.set(0x34d399); // 將內圈底色改為淺翠綠色
          spot.iconMesh.visible = false; // 隱藏上方浮動寶石標記代表已領取
        } // 結束集章觸發判斷
      } // 結束玩家距離檢查
    } // 結束未集章處理
  }); // 結束集章點更新迴圈

  if (airplaneGroup) { // 若民航客機存在則更新高空環繞飛行位置與姿態
    airplaneAngle += dt * 0.28; // 依時間步長推進客機飛行角度
    const orbitRadiusX = 28; // 設定高空橢圓航線 X 軸半徑
    const orbitRadiusZ = 24; // 設定高空橢圓航線 Z 軸半徑
    const centerX = 0.5; // 設定航線中心點 X 座標（對齊四座島嶼中心）
    const centerZ = -8.5; // 設定航線中心點 Z 座標
    const nextX = centerX + Math.cos(airplaneAngle) * orbitRadiusX; // 計算客機目前 X 座標
    const nextZ = centerZ + Math.sin(airplaneAngle) * orbitRadiusZ; // 計算客機目前 Z 座標
    const nextY = 25.0 + Math.sin(airplaneAngle * 2) * 0.8; // 設定高空飛行高度並加入微幅爬升俯衝變化
    const dx = -Math.sin(airplaneAngle) * orbitRadiusX; // 計算航線切線 X 方向分量
    const dz = Math.cos(airplaneAngle) * orbitRadiusZ; // 計算航線切線 Z 方向分量
    airplaneGroup.position.set(nextX, nextY, nextZ); // 更新客機於天空中的三維位置
    airplaneGroup.rotation.y = Math.atan2(dx, dz); // 讓機頭始終朝向飛行切線方向
    airplaneGroup.rotation.z = 0.18; // 讓機身向內側微微壓坡度轉彎增加真實飛行感
  } // 結束客機飛行動畫判斷

  travelers.forEach((t) => { // 逐一更新每位行人或騎士的位置與動作
    const targetPos = WAYPOINTS[t.targetIdx]; // 取得目前目標節點的三維座標
    const currentPos = t.model.group.position; // 取得角色目前的三維座標
    const toTarget = new THREE.Vector3().subVectors(targetPos, currentPos); // 計算指向目標的向量
    const dist = toTarget.length(); // 計算距離目標的剩餘距離

    if (dist < 0.15) { // 若已抵達目標點附近
      const neighbors = WAYPOINT_GRAPH[t.targetIdx]; // 取得目標點相鄰的所有可前往節點
      const candidates = neighbors.filter((n) => n !== t.prevIdx); // 優先過濾掉剛離開的上一個節點避免折返
      const pool = candidates.length > 0 ? candidates : neighbors; // 若為死巷端點則允許原路返回
      const nextIdx = pool[Math.floor(Math.random() * pool.length)]; // 隨機挑選下一個目的地節點
      t.prevIdx = t.targetIdx; // 更新上一個節點為剛抵達的節點
      t.targetIdx = nextIdx; // 設定新的目標節點繼續點到點移動
    } else { // 若尚未抵達目標點則繼續前進
      toTarget.normalize(); // 將方向向量單位化
      currentPos.addScaledVector(toTarget, t.speed * dt); // 依速度與時間步長推進角色位置
      const targetAngle = Math.atan2(toTarget.x, toTarget.z); // 計算角色面向前進方向的 Y 軸角度
      t.model.group.rotation.y = targetAngle; // 讓角色轉向目標方向

      t.phase += dt * t.speed * 4.2; // 推進動畫相位
      if (t.type === 'pedestrian') { // 若為走路的路人則擺動雙腿與雙手
        const swing = Math.sin(t.phase) * 0.55; // 計算擺動角度
        t.model.leftLeg.rotation.x = swing; // 左腿前後擺動
        t.model.rightLeg.rotation.x = -swing; // 右腿反向前後擺動
        t.model.leftArm.rotation.x = -swing * 0.8; // 左手與左腳反向擺動
        t.model.rightArm.rotation.x = swing * 0.8; // 右手與右腳反向擺動
      } else if (t.type === 'cyclist') { // 若為騎腳踏車的路人則旋轉前後輪
        t.model.frontWheel.rotation.x += dt * t.speed * 3.0; // 旋轉前輪模擬前進滾動
        t.model.backWheel.rotation.x += dt * t.speed * 3.0; // 旋轉後輪模擬前進滾動
      } // 結束角色動作分支
    } // 結束移動判斷
  }); // 結束所有角色更新迴圈
} // 結束 updateScene 函式

function renderThreeScene() { // 執行 Three.js 畫面渲染
  if (renderer && scene && camera) { // 確認渲染器、場景與攝影機皆已就緒
    renderer.render(scene, camera); // 透過透視攝影機渲染整個 3D 場景
  } // 結束就緒檢查
} // 結束 renderThreeScene 函式

function resizeThreeScene(w, h) { // 視窗大小改變時同步調整攝影機與渲染器
  if (!camera || !renderer) return; // 若尚未初始化則直接返回
  camera.aspect = w / h; // 更新透視攝影機的長寬比
  camera.updateProjectionMatrix(); // 重新計算攝影機投影矩陣
  renderer.setSize(w, h); // 更新 WebGL 渲染器尺寸
} // 結束 resizeThreeScene 函式
function getLocalPlayerState() { // 取得本地玩家完整狀態供多人連線同步使用
  if (!playerObj) return null;
  return {
    x: Number(playerObj.group.position.x.toFixed(3)),
    y: Number(playerObj.group.position.y.toFixed(3)),
    z: Number(playerObj.group.position.z.toFixed(3)),
    rotY: Number(playerObj.group.rotation.y.toFixed(3)),
    walking: isLocalPlayerMoving,
    name: localPlayerName,
    shirtColor: localShirtHex,
    pantsColor: localPantsHex,
    stamps: getCollectedStampCount()
  };
}

function createRemoteNameSprite(nameText) { // 建立遠端玩家頭頂名字標籤精靈
  const mat = new THREE.SpriteMaterial({
    map: createNameLabelTexture(nameText || '線上玩家'),
    transparent: true,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.y = 2.45;
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

function createRemotePlayer(id, data) { // 建立其他線上玩家的 3D 角色模型
  const group = new THREE.Group();
  const startX = typeof data.x === 'number' ? data.x : -10;
  const startY = typeof data.y === 'number' ? data.y : PLATFORM_TOP_Y;
  const startZ = typeof data.z === 'number' ? data.z : 2;
  group.position.set(startX, startY, startZ);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcdb2, roughness: 0.8 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: data.shirtColor || '#3a86ff', roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: data.pantsColor || '#1d3557', roughness: 0.8 });
  const badgeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 });

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  group.add(head);

  const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 8), badgeMat);
  marker.position.y = 2.02;
  group.add(marker);

  const displayName = (data.name || '線上玩家').toString().trim().slice(0, 12) || '線上玩家';
  const nameSprite = createRemoteNameSprite(displayName);
  group.add(nameSprite);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.28), shirtMat);
  body.position.y = 1.08;
  body.castShadow = true;
  group.add(body);

  const legGeo = new THREE.BoxGeometry(0.18, 0.56, 0.18);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.38, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.12, 0.38, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  const armGeo = new THREE.BoxGeometry(0.14, 0.5, 0.14);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.34, 1.08, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.34, 1.08, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  scene.add(group);

  remotePlayers[id] = {
    id,
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    shirtMat,
    pantsMat,
    nameSprite,
    displayName,
    targetX: startX,
    targetY: startY,
    targetZ: startZ,
    targetRotY: typeof data.rotY === 'number' ? data.rotY : 0,
    walking: Boolean(data.walking),
    walkPhase: 0,
    lastSeen: performance.now()
  };
  return remotePlayers[id];
}

function upsertRemotePlayer(id, data) { // 更新或建立其他線上玩家的位置與外觀
  if (!scene || !id) return;
  let rp = remotePlayers[id];
  if (!rp) {
    rp = createRemotePlayer(id, data || {});
  }
  rp.lastSeen = performance.now();

  if (typeof data.x === 'number') rp.targetX = data.x;
  if (typeof data.y === 'number') rp.targetY = data.y;
  if (typeof data.z === 'number') rp.targetZ = data.z;
  if (typeof data.rotY === 'number') rp.targetRotY = data.rotY;
  if (typeof data.walking === 'boolean') rp.walking = data.walking;

  if (data.shirtColor) {
    try { rp.shirtMat.color.set(data.shirtColor); } catch (e) {}
  }
  if (data.pantsColor) {
    try { rp.pantsMat.color.set(data.pantsColor); } catch (e) {}
  }
  if (data.name) {
    const cleanName = data.name.toString().trim().slice(0, 12) || '線上玩家';
    if (cleanName !== rp.displayName) {
      rp.displayName = cleanName;
      if (rp.nameSprite.material.map) rp.nameSprite.material.map.dispose();
      rp.nameSprite.material.map = createNameLabelTexture(cleanName);
      rp.nameSprite.material.needsUpdate = true;
    }
  }
}

function removeRemotePlayer(id) { // 移除離線的遠端玩家模型
  const rp = remotePlayers[id];
  if (!rp) return;
  if (scene) scene.remove(rp.group);
  if (rp.nameSprite && rp.nameSprite.material && rp.nameSprite.material.map) {
    rp.nameSprite.material.map.dispose();
  }
  delete remotePlayers[id];
}

function syncRemotePlayers(activeIds) { // 依據伺服器玩家清單移除已離線玩家
  const activeSet = new Set(activeIds || []);
  Object.keys(remotePlayers).forEach((id) => {
    if (!activeSet.has(id)) {
      removeRemotePlayer(id);
    }
  });
}

function updateRemotePlayers(dt) { // 平滑插值移動其他線上玩家並播放走路動畫
  const lerpFactor = Math.min(1, dt * 12);
  Object.values(remotePlayers).forEach((rp) => {
    rp.group.position.x += (rp.targetX - rp.group.position.x) * lerpFactor;
    rp.group.position.y += (rp.targetY - rp.group.position.y) * lerpFactor;
    rp.group.position.z += (rp.targetZ - rp.group.position.z) * lerpFactor;

    let diff = rp.targetRotY - rp.group.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    rp.group.rotation.y += diff * lerpFactor;

    if (rp.walking) {
      rp.walkPhase += dt * 12.0;
      const swing = Math.sin(rp.walkPhase) * 0.6;
      rp.leftLeg.rotation.x = swing;
      rp.rightLeg.rotation.x = -swing;
      rp.leftArm.rotation.x = -swing * 0.85;
      rp.rightArm.rotation.x = swing * 0.85;
    } else {
      rp.leftLeg.rotation.x = 0;
      rp.rightLeg.rotation.x = 0;
      rp.leftArm.rotation.x = 0;
      rp.rightArm.rotation.x = 0;
    }
  });
}