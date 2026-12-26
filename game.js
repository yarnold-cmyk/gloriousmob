

(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 1920, H = 1080, GROUND_Y = 1030;
  // Logical stage resolution is invariant. Phone rendering uses a smaller
  // backing buffer, while the 60 Hz simulation, coordinates and sprite art remain unchanged.
  const WEB_TOUCH=!!(navigator.maxTouchPoints>0 && (window.matchMedia?.('(pointer: coarse)').matches||/iPhone|iPad|Android/i.test(navigator.userAgent||'')));
  const WEB_PHONE=WEB_TOUCH&&Math.min(window.screen?.width||9999,window.screen?.height||9999)<600;
  const RENDER_SCALE=WEB_PHONE?2/3:1;
  canvas.width=Math.round(W*RENDER_SCALE);canvas.height=Math.round(H*RENDER_SCALE);
  ctx.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);
  document.documentElement.classList.toggle('touch-device',WEB_TOUCH);
  document.documentElement.classList.toggle('phone-device',WEB_PHONE);
  let webStarted=false;

  const MIN_FIGHTER_DIST = 190;
  const ROUND_SECONDS = 60;
  const GRAVITY = 2400;
  const JUMP_VEL = -920;

  // ==================== 21 PLAYABLE FIGHTERS + 4 LOCKED BOSSES ====================
  const PLAYABLE_ROSTER = [
    { id: 'BAEKHO',      name: 'BAEKHO',      color: '#e2e8f0', pwr: 86, spd: 84, special: 'WHITE TIGER RUSH',       homeStage: 'TEMPLE' },
    { id: 'CHAOS',       name: 'CHAOS',       color: '#ff4d6d', pwr: 91, spd: 90, special: 'DYNAMITE DETONATION',    homeStage: 'CHAOS' },
    { id: 'CHEONGRYONG', name: 'CHEONGRYONG', color: '#38bdf8', pwr: 88, spd: 86, special: 'AZURE DRAGON SURGE',     homeStage: 'SEOUL WATERSIDE' },
    { id: 'DOKKAEBI',    name: 'DOKKAEBI',    color: '#a855f7', pwr: 84, spd: 82, special: 'GOBLIN THUNDER SLAM',    homeStage: 'FUTURE CITY' },
    { id: 'DUMANGAN',    name: 'DUMANGAN',    color: '#facc15', pwr: 89, spd: 85, special: 'GOLDEN HARVEST SCYTHE',  homeStage: 'THAI COUNTRYSIDE' },
    { id: 'ERAWAN',      name: 'ERAWAN',      color: '#fbbf24', pwr: 95, spd: 68, special: 'TRIPLE-TUSK QUAKE',      homeStage: 'ERAWAN' },
    { id: 'HACHIMAN',    name: 'HACHIMAN',    color: '#ef4444', pwr: 90, spd: 80, special: 'DIVINE BANNER STRIKE',   homeStage: 'HACHIMAN' },
    { id: 'HAETAE',      name: 'HAETAE',      color: '#2dd4bf', pwr: 85, spd: 81, special: 'JUDGMENT FLAME',         homeStage: 'GLORY CLOUDS' },
    { id: 'HANUMAN',     name: 'HANUMAN',     color: '#fb923c', pwr: 87, spd: 92, special: 'MONKEY KING METEOR',     homeStage: 'HANUMAN' },
    { id: 'HOTEI',       name: 'HOTEI',       color: '#facc15', pwr: 92, spd: 65, special: 'GOLDEN BELLY BOUNCE',    homeStage: 'HOTEI' },
    { id: 'HYEONMU',     name: 'HYEONMU',     color: '#10b981', pwr: 91, spd: 72, special: 'BLACK TORTOISE BASTION', homeStage: 'FOREST' },
    { id: 'JUJAK',       name: 'JUJAK',       color: '#f97316', pwr: 83, spd: 94, special: 'VERMILION PHOENIX',      homeStage: 'JUJAK' },
    { id: 'KRATING',     name: 'KRATING',     color: '#b45309', pwr: 94, spd: 74, special: 'GAUR HORN CHARGE',       homeStage: 'KRATING' },
    { id: 'MALINGEE',    name: 'MALINGEE',    color: '#c084fc', pwr: 79, spd: 91, special: 'SPIRIT WHIP BARRAGE',    homeStage: 'AUSSIE BUSH' },
    { id: 'OGUN',        name: 'OGUN',        color: '#94a3b8', pwr: 93, spd: 76, special: 'IRON FORGE CLEAVER',     homeStage: 'DESERT OASIS' },
    { id: 'PAYAK',       name: 'PAYAK',       color: '#eab308', pwr: 88, spd: 89, special: 'MUAY TIGER KNEE',        homeStage: 'BANGKOK STREET' },
    { id: 'SILA',        name: 'SILA',        color: '#78716c', pwr: 96, spd: 64, special: 'STONE MONOLITH CRUSH',   homeStage: 'SILA' },
    { id: 'TALAGAN',     name: 'TALAGAN',     color: '#0ea5e9', pwr: 88, spd: 87, special: 'RISING TIDE TRIDENT',    homeStage: 'TALAGAN' },
    { id: 'VAYU',        name: 'VAYU',        color: '#67e8f9', pwr: 80, spd: 96, special: 'CYCLONE TEMPEST',        homeStage: 'VAYU' },
    { id: 'VENUS',       name: 'VENUS',       color: '#f472b6', pwr: 84, spd: 90, special: 'STARLIGHT NOVA',         homeStage: 'VENUS' },
    { id: 'YAKSHA',      name: 'YAKSHA',      color: '#f43f5e', pwr: 92, spd: 78, special: 'DEMON GUARDIAN ROAR',    homeStage: 'YAKSHA' }
  ];

  const BOSSES = [
    { id: 'WHIRO',           name: 'WHIRO',           isBoss: true, color: '#dc2626', pwr: 94, spd: 82, special: 'ECLIPSE CRUSH',      homeStage: 'WHIRO' },
    { id: 'RAHU',            name: 'RAHU',            isBoss: true, color: '#f59e0b', pwr: 96, spd: 78, special: 'SWALLOWING MAW',     homeStage: 'RAHU' },
    { id: 'FALAK',           name: 'FALAK',           isBoss: true, color: '#9333ea', pwr: 97, spd: 84, special: 'VOID SLAM',          homeStage: 'FALAK' },
    { id: 'MICTLANTECUHTLI', name: 'MICTLANTECUHTLI', isBoss: true, color: '#10b981', pwr: 100, spd: 80, special: 'UNDERWORLD PILLARS', homeStage: 'MICTLANTECUHTLI' }
  ];

  const ALL_FIGHTERS = [...PLAYABLE_ROSTER, ...BOSSES];
  let unlockedBosses = {};
  try { unlockedBosses = JSON.parse(localStorage.getItem('glorious_unlocked_bosses_v1') || '{}'); } catch (e) {}
  function unlockBoss(id) {
    unlockedBosses[id] = true;
    try { localStorage.setItem('glorious_unlocked_bosses_v1', JSON.stringify(unlockedBosses)); } catch (e) {}
  }

  // ==================== 5 UI BACKGROUNDS + 30 STAGES ====================
  const UI_BACKGROUNDS = [
    { key: 'UI:TITLE_SCREEN',    label: 'TITLE SCREEN' },
    { key: 'UI:PLAYER_SELECT',   label: 'PLAYER SELECT (LION UNICORN)' },
    { key: 'UI:OPTIONS_BG',      label: 'OPTIONS (PHOENIX TORTOISE)' },
    { key: 'UI:CONFIG_BG',       label: 'CONFIG (TIGER BULL)' },
    { key: 'UI:CHAMPION_SCREEN', label: 'CHAMPION SCREEN (HARD)' }
  ];

  const STAGES = [
    { id: 'SILA',             name: 'SILA THAI FORTRESS' },
    { id: 'YAKSHA',           name: 'YAKSHA SACRED TEMPLE' },
    { id: 'VAYU',             name: 'VAYU GORGE BRIDGE' },
    { id: 'KRATING',          name: 'KRATING PALACE COURTYARD' },
    { id: 'HOTEI',            name: 'HOTEI PRISMATIC TEMPLE' },
    { id: 'HACHIMAN',         name: 'HACHIMAN CAVERN SHRINE' },
    { id: 'HANUMAN',          name: 'HANUMAN JUNGLE CANOPY' },
    { id: 'ERAWAN',           name: 'ERAWAN BRIDGE STORM' },
    { id: 'JUJAK',            name: 'JUJAK PHOENIX REBIRTH' },
    { id: 'TALAGAN',          name: 'TALAGAN CITADEL' },
    { id: 'CHAOS',            name: 'CHAOS RUINS' },
    { id: 'DESERT OASIS',     name: 'DESERT OASIS' },
    { id: 'FUTURE CITY',      name: 'FUTURE CITY' },
    { id: 'TEMPLE',           name: 'KOREAN TEMPLE' },
    { id: 'THAI COUNTRYSIDE', name: 'THAI COUNTRYSIDE' },
    { id: 'SEOUL WATERSIDE',  name: 'SEOUL WATERSIDE' },
    { id: 'BANGKOK STREET',   name: 'BANGKOK STREET' },
    { id: 'FOREST',           name: 'FOREST' },
    { id: 'AUSSIE BUSH',      name: 'AUSSIE BUSH' },
    { id: 'BLUE MOUNTAINS',   name: 'BLUE MOUNTAINS' },
    { id: 'SPACE SHIP',       name: 'TARDIS CONSOLE ROOM' },
    { id: 'ORBIT',            name: 'ORBIT' },
    { id: 'VENUS',            name: 'VENUS' },
    { id: 'HEAVEN',           name: 'HEAVEN' },
    { id: 'GLORY CLOUDS',     name: 'GLORY CLOUDS' },
    { id: 'GLORIOUS ARENA',   name: 'GLORIOUS ARENA' },
    { id: 'WHIRO',            name: 'WHIRO ABYSS',      bossId: 'WHIRO' },
    { id: 'RAHU',             name: 'RAHU ECLIPSE',     bossId: 'RAHU' },
    { id: 'FALAK',            name: 'FALAK VOID',       bossId: 'FALAK' },
    { id: 'MICTLANTECUHTLI',  name: 'MICTLAN',          bossId: 'MICTLANTECUHTLI' }
  ];

  // ==================== OPTIONS & DEFAULT CONTROL CONFIGS ====================
  const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
  const DIFF_CFG = {
    EASY:   { reaction:.52, speed:.76, block:.24, evade:.08, special:.12, dmg:.80 },
    MEDIUM: { reaction:.29, speed:.94, block:.55, evade:.20, special:.22, dmg:1.0 },
    HARD:   { reaction:.17, speed:1.06, block:.77, evade:.32, special:.35, dmg:1.12 }
  };
  const CONTROL_INTERFACES = ['KEYBOARD', 'CONTROLLER', 'IPHONE', 'IPHONE CONTROLLER'];
  const MAP_ACTIONS = ['left', 'right', 'jump', 'crouch', 'punch', 'kick', 'block', 'special1', 'special2', 'special3'];
  const ACTION_LABELS = {
    left: 'MOVE LEFT', right: 'MOVE RIGHT', jump: 'JUMP', crouch: 'CROUCH',
    punch: 'PUNCH', kick: 'KICK', block: 'BLOCK / GUARD',
    special1: 'SPECIAL 1 (R1)', special2: 'SPECIAL 2 (L2)', special3: 'SPECIAL 3 (R2)'
  };
  const PAD_LABELS = {
    0: 'CROSS / A', 1: 'CIRCLE / B', 2: 'SQUARE / X', 3: 'TRIANGLE / Y',
    4: 'L1 / LB', 5: 'R1 / RB', 6: 'L2 / LT', 7: 'R2 / RT',
    8: 'SHARE', 9: 'OPTIONS', 10: 'L3', 11: 'R3',
    12: 'D-UP', 13: 'D-DOWN', 14: 'D-LEFT', 15: 'D-RIGHT'
  };

  const DEFAULT_CONTROLS = {
    keyMap:       { left:'KeyA', right:'KeyD', jump:'KeyW', crouch:'KeyS', punch:'KeyJ', kick:'KeyK', block:'KeyL', special1:'KeyU', special2:'KeyI', special3:'KeyO' },
    padMap:       { left:14, right:15, jump:12, crouch:13, punch:2, kick:3, block:4, special1:5, special2:6, special3:7 },
    touchLabels:  { left:'◀', right:'▶', jump:'▲', crouch:'▼', punch:'P', kick:'K', block:'B', special1:'SP1', special2:'SP2', special3:'SP3' },
    iphonePadMap: { left:14, right:15, jump:12, crouch:13, punch:0, kick:1, block:4, special1:5, special2:6, special3:7 }
  };

  let settings = {
    difficulty: 'MEDIUM',
    musicEnabled: true,
    musicVolume: 0.85,
    voiceVolume: 0.88,
    sfxVolume: 0.82,
    crtEffect: false,
    screenShake:true, flashEffects:true, reducedMotion:false, arenaAnimation:true, graphicsQuality:WEB_PHONE?"CLASSIC":"ENHANCED", vibration:true, gameSpeed:1, attractMode:!WEB_TOUCH,
    controlInterface: WEB_TOUCH?'IPHONE':'KEYBOARD',
    keyMap:       { ...DEFAULT_CONTROLS.keyMap },
    padMap:       { ...DEFAULT_CONTROLS.padMap },
    touchLabels:  { ...DEFAULT_CONTROLS.touchLabels },
    iphonePadMap: { ...DEFAULT_CONTROLS.iphonePadMap }
  };
  try {
    const saved = JSON.parse(localStorage.getItem('glorious_settings_v3') || 'null');
    if (saved) {
      Object.assign(settings, saved);
      settings.keyMap = { ...DEFAULT_CONTROLS.keyMap, ...(saved.keyMap || {}) };
      settings.padMap = { ...DEFAULT_CONTROLS.padMap, ...(saved.padMap || {}) };
      settings.touchLabels = { ...DEFAULT_CONTROLS.touchLabels, ...(saved.touchLabels || {}) };
      settings.iphonePadMap = { ...DEFAULT_CONTROLS.iphonePadMap, ...(saved.iphonePadMap || {}) };
    }
  } catch (e) {}

  if(![.75,1,1.25].includes(settings.gameSpeed))settings.gameSpeed=1;
  if(!['CLASSIC','ENHANCED','CINEMATIC'].includes(settings.graphicsQuality))settings.graphicsQuality='ENHANCED';
  let audioCtx = null, masterGain = null, musicTimer = null, currentMusic = null;
  function saveSettings() {
    try { localStorage.setItem('glorious_settings_v3', JSON.stringify(settings)); } catch (e) {}
    syncDifficultyBadge();
    syncTouchOverlay();
    syncMusic();
    if(typeof activeClips!=='undefined'){for(const entry of activeClips){entry.gain.gain.value=Math.min(1,volumeFor(entry.category)*entry.multiplier);}if(settings.voiceVolume<=0&&announcementActive)stopAudioSequence();}
  }
  function syncDifficultyBadge() {
    const b = document.getElementById('diff-badge');if(!b)return;
    b.textContent = `CPU: ${settings.difficulty}`;
    b.className = 'hud-pill ' + settings.difficulty.toLowerCase();
  }
  function syncTouchOverlay() {
    const el = document.getElementById('touch-overlay');
    const active = screen === 'fight' && !attractActive && settings.controlInterface === 'IPHONE' && !(WEB_TOUCH&&padSlots[0]!==null);
    el.className = active&&!paused ? 'active' : '';
    if(!active||paused)clearWebTouch();
    document.querySelectorAll('.touch-btn').forEach(btn => {
      const act = btn.getAttribute('data-tact');
      if (settings.touchLabels[act]) btn.textContent = settings.touchLabels[act];
    });
  }

  // ==================== ASSET STORAGE + MAGENTA CHROMA-KEYER ====================
  const DB_NAME = 'GloriousAssetsDB_v4', STORE_NAME = 'assets';
  const assetData = {}, imgCache = {}, chromaCache = {};
  // RELEASE ASSET BANKS.  Classic scripts deliberately carry original
  // data URLs: local-file canvases remain readable for colour and FX masks.
  // The stand-alone packer supplies the same keys as embedded data URLs.
  const PACKED_ASSET_INDEX=(()=>{try{return JSON.parse(document.getElementById('packed-asset-index-data')?.textContent||'{}');}catch(e){return {};}})();
  const BANK_MARK='@bank:',bankImports=new Map(),bankCache=new Map(),bankFailures=new Set(),imageLRU=new Map();
  const BANK_LIMIT=40*1024*1024;let bankBytes=0,packedStartup=null;
  const isBankEntry=v=>typeof v==='string'&&v.startsWith(BANK_MARK);
  function readPackedStartup(){
    if(packedStartup)return packedStartup;
    const node=document.getElementById('packed-assets-data');
    return packedStartup=JSON.parse(node?.textContent||'{}');
  }
  function assetSigMatches(key,sig){
    if(!sig)return false;
    const v=assetData[key],meta=PACKED_ASSET_INDEX[key];
    return isBankEntry(v)?!!(meta&&v===BANK_MARK+meta.bank&&meta.sig[0]===sig[0]&&meta.sig[1]===sig[1]):
      typeof v==='string'&&v.length===sig[0]&&v.slice(-80)===sig[1];
  }
  function decodeDataBytes(uri){
    const base64=uri.slice(uri.indexOf(',')+1);
    if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(base64);
    const binary=atob(base64),bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    return bytes;
  }
  const imageFailures=new Set();
  function reportBankFailure(key){
    if(imageFailures.has(key))return;imageFailures.add(key);
    console.warn('GLORIOUS: could not load',key);
    window.GloriousLaunch?.error('An artwork file could not load. Check your connection, then retry.');
  }
  function loadBankImage(key,entry,im){
    const meta=PACKED_ASSET_INDEX[key];
    if(!meta||entry!==BANK_MARK+meta.bank||!meta.url){reportBankFailure(key);return;}
    im.onerror=()=>reportBankFailure(key);
    im.src=meta.url;
  }
  // Web runtime does not download or decode entire JS image banks.
  // Avoid retaining every full-resolution card and arena thumbnail viewed.
  // A page displays 18 arenas, so retain 24; portraits need at most two at once.
  function touchImageCache(key){
    const group=/^(FRONT|CLEAN_FRONT|BACK):/.test(key)?'portraits':key.startsWith('STAGE:')?'stages':null;
    if(!group)return;
    let lru=imageLRU.get(group);if(!lru){lru=new Map();imageLRU.set(group,lru);}
    lru.delete(key);lru.set(key,true);
    const max=group==='stages'?(WEB_TOUCH?2:24):(WEB_TOUCH?4:10);
    while(lru.size>max){const old=lru.keys().next().value;lru.delete(old);delete imgCache[old];delete chromaCache[old];}
  }
  function releaseInactiveCombat(){
    for(const k of Object.keys(imgCache))if(k.startsWith('SPRITE_')||k.startsWith('STAGE:')){delete imgCache[k];delete chromaCache[k];}
    imageLRU.delete('stages');
    for(const [key,bank] of bankCache)if(key.startsWith('combat-')||key.startsWith('arena-')){bankBytes-=bank.bytes;bankCache.delete(key);}
    tintCache.clear();tintPixels=0;directionalCanvas=null;directionalSweepCanvas=null;directionalCrouchCache.clear();pruneFighterAudio();releaseArenaMedia();
    safeArenaCache.stage=null;materialArenaCache.stage=null;summonCache.clear();
  }

  // Precomputed frame bounds and a payload signature. A substituted sprite
  // automatically falls back to runtime matting and geometry discovery.
  const PACKED_FRAME_DATA={"SPRITE_SPORT_PILOT:BAEKHO":{"sig":[365639,"Ci8zpDy+0ha+eEuuyaFTIUInsAfAjD0o6lN3eNCj0AAI9LvRwzQZasAHhIoK8UPDdFmrrAQdAP6BAAAA"],"geometry":{"rows":[[{"sx":70,"sy":10,"sw":186,"sh":294,"coreHeight":291,"coreAnchor":163.5,"softBottom":1,"anchor":163,"footAnchor":161,"cellAnchor":156.5},{"sx":390,"sy":10,"sw":134,"sh":294,"coreHeight":291,"coreAnchor":457.5,"softBottom":1,"anchor":457,"footAnchor":455,"cellAnchor":470},{"sx":686,"sy":10,"sw":192,"sh":294,"coreHeight":291,"coreAnchor":782.5,"softBottom":1,"anchor":782,"footAnchor":779.5,"cellAnchor":783.5},{"sx":1030,"sy":10,"sw":111,"sh":293,"coreHeight":290,"coreAnchor":1085,"softBottom":1,"anchor":1085.5,"footAnchor":1085.5,"cellAnchor":1097}],[{"sx":59,"sy":328,"sw":183,"sh":284,"coreHeight":280,"coreAnchor":150.5,"softBottom":2,"anchor":150.5,"footAnchor":150,"cellAnchor":156.5},{"sx":376,"sy":330,"sw":181,"sh":282,"coreHeight":278,"coreAnchor":466.5,"softBottom":2,"anchor":466.5,"footAnchor":466,"cellAnchor":470},{"sx":680,"sy":330,"sw":222,"sh":281,"coreHeight":278,"coreAnchor":791.5,"softBottom":1,"anchor":791,"footAnchor":772.5,"cellAnchor":783.5},{"sx":1002,"sy":330,"sw":182,"sh":282,"coreHeight":279,"coreAnchor":1093,"softBottom":2,"anchor":1093,"footAnchor":1092.5,"cellAnchor":1097}],[{"sx":85,"sy":638,"sw":133,"sh":292,"coreHeight":289,"coreAnchor":150.5,"softBottom":1,"anchor":151.5,"footAnchor":119.5,"cellAnchor":156.5},{"sx":348,"sy":645,"sw":237,"sh":285,"coreHeight":282,"coreAnchor":466.5,"softBottom":1,"anchor":466.5,"footAnchor":408.5,"cellAnchor":470},{"sx":695,"sy":641,"sw":141,"sh":289,"coreHeight":286,"coreAnchor":765,"softBottom":1,"anchor":765.5,"footAnchor":743.5,"cellAnchor":783.5},{"sx":1028,"sy":637,"sw":116,"sh":203,"coreHeight":200,"coreAnchor":1086,"softBottom":2,"anchor":1086,"footAnchor":1073,"cellAnchor":1097}],[{"sx":62,"sy":966,"sw":190,"sh":270,"coreHeight":268,"coreAnchor":157.5,"softBottom":1,"anchor":157,"footAnchor":170.5,"cellAnchor":156.5},{"sx":334,"sy":982,"sw":269,"sh":206,"coreHeight":204,"coreAnchor":468.5,"softBottom":1,"anchor":468.5,"footAnchor":540.5,"cellAnchor":470},{"sx":636,"sy":1130,"sw":293,"sh":60,"coreHeight":58,"coreAnchor":782.5,"softBottom":1,"anchor":782.5,"footAnchor":746.5,"cellAnchor":783.5},{"sx":1007,"sy":946,"sw":175,"sh":297,"coreHeight":295,"coreAnchor":1094.5,"softBottom":1,"anchor":1094.5,"footAnchor":1094.5,"cellAnchor":1097}]],"refHeight":280}},"SPRITE_SPECIAL_PILOT:BAEKHO":{"sig":[874767,"Ho24W8l05Nm9j63+/r/vXJfPEWPzx89AAAQs4yLYBCvc84edAvmAAEkgCny+FMi+V1gAG3XSr9AAAA=="],"geometry":{"rows":[[{"sx":43,"sy":36,"sw":218,"sh":262,"coreHeight":259,"coreAnchor":149.5,"softBottom":1,"anchor":152,"footAnchor":149,"cellAnchor":156.5},{"sx":324,"sy":38,"sw":254,"sh":262,"coreHeight":260,"coreAnchor":450,"softBottom":1,"anchor":451,"footAnchor":460.5,"cellAnchor":470},{"sx":630,"sy":5,"sw":308,"sh":295,"coreHeight":277,"coreAnchor":782.5,"softBottom":2,"anchor":784,"footAnchor":746.5,"cellAnchor":783.5},{"sx":979,"sy":34,"sw":229,"sh":265,"coreHeight":262,"coreAnchor":1091.5,"softBottom":1,"anchor":1093.5,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":28,"sy":343,"sw":242,"sh":262,"coreHeight":259,"coreAnchor":149.5,"softBottom":1,"anchor":149,"footAnchor":147.5,"cellAnchor":156.5},{"sx":313,"sy":351,"sw":314,"sh":252,"coreHeight":250,"coreAnchor":468,"softBottom":1,"anchor":470,"footAnchor":418,"cellAnchor":470},{"sx":627,"sy":354,"sw":313,"sh":273,"coreHeight":246,"coreAnchor":784.5,"softBottom":25,"anchor":783.5,"footAnchor":764.5,"cellAnchor":783.5},{"sx":940,"sy":355,"sw":306,"sh":241,"coreHeight":237,"coreAnchor":1104.5,"softBottom":2,"anchor":1093,"footAnchor":1099,"cellAnchor":1097}],[{"sx":19,"sy":666,"sw":254,"sh":255,"coreHeight":248,"coreAnchor":140,"softBottom":1,"anchor":146,"footAnchor":138,"cellAnchor":156.5},{"sx":313,"sy":627,"sw":276,"sh":294,"coreHeight":285,"coreAnchor":447.5,"softBottom":1,"anchor":451,"footAnchor":426.5,"cellAnchor":469},{"sx":625,"sy":627,"sw":315,"sh":313,"coreHeight":294,"coreAnchor":781.5,"softBottom":19,"anchor":782.5,"footAnchor":721,"cellAnchor":782.5},{"sx":951,"sy":632,"sw":283,"sh":291,"coreHeight":288,"coreAnchor":1094,"softBottom":1,"anchor":1092.5,"footAnchor":1079.5,"cellAnchor":1097}],[{"sx":74,"sy":962,"sw":172,"sh":280,"coreHeight":276,"coreAnchor":160.5,"softBottom":1,"anchor":160,"footAnchor":160,"cellAnchor":156.5},{"sx":339,"sy":971,"sw":245,"sh":270,"coreHeight":267,"coreAnchor":462.5,"softBottom":1,"anchor":461.5,"footAnchor":466.5,"cellAnchor":470},{"sx":634,"sy":940,"sw":298,"sh":303,"coreHeight":301,"coreAnchor":783.5,"softBottom":1,"anchor":783,"footAnchor":780,"cellAnchor":783.5},{"sx":977,"sy":963,"sw":243,"sh":282,"coreHeight":279,"coreAnchor":1098.5,"softBottom":1,"anchor":1098.5,"footAnchor":1098,"cellAnchor":1097}]],"refHeight":276}},"SPRITE_ARMOUR_PILOT:BAEKHO":{"sig":[454519,"v1gOQguKrLQGo+///+I9+iiN8vkNBSo3/Y/cO5jM8Rd9t3hIoLICWQdRueHfV4HBrPkDRppAAIwIAAAA"],"geometry":{"rows":[[{"sx":72,"sy":12,"sw":188,"sh":288,"coreHeight":285,"coreAnchor":165.5,"softBottom":1,"anchor":166,"footAnchor":165,"cellAnchor":157.5},{"sx":401,"sy":12,"sw":137,"sh":290,"coreHeight":287,"coreAnchor":469,"softBottom":2,"anchor":469.5,"footAnchor":467,"cellAnchor":472.5},{"sx":704,"sy":12,"sw":193,"sh":289,"coreHeight":285,"coreAnchor":801,"softBottom":2,"anchor":800.5,"footAnchor":798,"cellAnchor":788},{"sx":1046,"sy":12,"sw":143,"sh":288,"coreHeight":285,"coreAnchor":1117.5,"softBottom":1,"anchor":1117.5,"footAnchor":1111.5,"cellAnchor":1103.5}],[{"sx":67,"sy":328,"sw":175,"sh":276,"coreHeight":273,"coreAnchor":154.5,"softBottom":1,"anchor":154.5,"footAnchor":154,"cellAnchor":157.5},{"sx":376,"sy":330,"sw":192,"sh":274,"coreHeight":271,"coreAnchor":472,"softBottom":2,"anchor":472,"footAnchor":463.5,"cellAnchor":472.5},{"sx":686,"sy":328,"sw":228,"sh":276,"coreHeight":272,"coreAnchor":800,"softBottom":2,"anchor":800,"footAnchor":776.5,"cellAnchor":788},{"sx":1012,"sy":329,"sw":176,"sh":275,"coreHeight":271,"coreAnchor":1099.5,"softBottom":2,"anchor":1100,"footAnchor":1099,"cellAnchor":1103.5}],[{"sx":80,"sy":631,"sw":136,"sh":287,"coreHeight":285,"coreAnchor":148.5,"softBottom":1,"anchor":148,"footAnchor":142.5,"cellAnchor":157.5},{"sx":359,"sy":632,"sw":233,"sh":286,"coreHeight":284,"coreAnchor":476,"softBottom":1,"anchor":475.5,"footAnchor":438,"cellAnchor":472.5},{"sx":712,"sy":628,"sw":134,"sh":290,"coreHeight":287,"coreAnchor":780,"softBottom":1,"anchor":779,"footAnchor":767.5,"cellAnchor":788},{"sx":1004,"sy":625,"sw":168,"sh":193,"coreHeight":190,"coreAnchor":1087.5,"softBottom":2,"anchor":1088,"footAnchor":1102.5,"cellAnchor":1103.5}],[{"sx":68,"sy":954,"sw":186,"sh":281,"coreHeight":277,"coreAnchor":161,"softBottom":1,"anchor":161,"footAnchor":175.5,"cellAnchor":157.5},{"sx":334,"sy":980,"sw":274,"sh":198,"coreHeight":195,"coreAnchor":471.5,"softBottom":2,"anchor":471,"footAnchor":499,"cellAnchor":472.5},{"sx":639,"sy":1068,"sw":289,"sh":76,"coreHeight":71,"coreAnchor":783,"softBottom":3,"anchor":783.5,"footAnchor":766,"cellAnchor":788},{"sx":1004,"sy":941,"sw":219,"sh":293,"coreHeight":290,"coreAnchor":1113.5,"softBottom":1,"anchor":1113.5,"footAnchor":1118.5,"cellAnchor":1103.5}]],"refHeight":273.59999999999997}},"SPRITE_ARMOUR_SPECIAL_PILOT:BAEKHO":{"sig":[1005255,"F7+9AwmaNAGsdHkdOsIvekUfE3AC4J+X7k5yZMz0p3UQYmAAAHaAAAS0BVAAAAIeQUb0AAAAlPNOAAAA"],"geometry":{"rows":[[{"sx":55,"sy":33,"sw":205,"sh":265,"coreHeight":262,"coreAnchor":157.5,"softBottom":2,"anchor":157.5,"footAnchor":160,"cellAnchor":157.5},{"sx":338,"sy":33,"sw":233,"sh":265,"coreHeight":261,"coreAnchor":454,"softBottom":2,"anchor":454.5,"footAnchor":464,"cellAnchor":472.5},{"sx":644,"sy":19,"sw":291,"sh":279,"coreHeight":271,"coreAnchor":789,"softBottom":1,"anchor":789.5,"footAnchor":764,"cellAnchor":788},{"sx":992,"sy":32,"sw":210,"sh":266,"coreHeight":263,"coreAnchor":1097,"softBottom":1,"anchor":1097,"footAnchor":1094.5,"cellAnchor":1103.5}],[{"sx":28,"sy":342,"sw":264,"sh":263,"coreHeight":261,"coreAnchor":160.5,"softBottom":1,"anchor":160,"footAnchor":157,"cellAnchor":157.5},{"sx":341,"sy":335,"sw":289,"sh":269,"coreHeight":262,"coreAnchor":470.5,"softBottom":1,"anchor":485.5,"footAnchor":467,"cellAnchor":472.5},{"sx":630,"sy":330,"sw":314,"sh":292,"coreHeight":264,"coreAnchor":783.5,"softBottom":21,"anchor":787,"footAnchor":776.5,"cellAnchor":788},{"sx":965,"sy":347,"sw":271,"sh":256,"coreHeight":254,"coreAnchor":1102,"softBottom":1,"anchor":1100.5,"footAnchor":1104,"cellAnchor":1103.5}],[{"sx":38,"sy":656,"sw":191,"sh":262,"coreHeight":252,"coreAnchor":133.5,"softBottom":1,"anchor":133.5,"footAnchor":146,"cellAnchor":157.5},{"sx":318,"sy":627,"sw":311,"sh":290,"coreHeight":285,"coreAnchor":460,"softBottom":1,"anchor":473.5,"footAnchor":444,"cellAnchor":472},{"sx":629,"sy":622,"sw":317,"sh":313,"coreHeight":296,"coreAnchor":786,"softBottom":16,"anchor":787.5,"footAnchor":776.5,"cellAnchor":787.5},{"sx":971,"sy":622,"sw":250,"sh":294,"coreHeight":291,"coreAnchor":1098,"softBottom":1,"anchor":1096,"footAnchor":1095.5,"cellAnchor":1103.5}],[{"sx":70,"sy":960,"sw":186,"sh":271,"coreHeight":268,"coreAnchor":163,"softBottom":1,"anchor":163,"footAnchor":169.5,"cellAnchor":157.5},{"sx":350,"sy":961,"sw":214,"sh":270,"coreHeight":266,"coreAnchor":457,"softBottom":2,"anchor":457,"footAnchor":472.5,"cellAnchor":472.5},{"sx":640,"sy":935,"sw":282,"sh":301,"coreHeight":293,"coreAnchor":780,"softBottom":4,"anchor":781,"footAnchor":776,"cellAnchor":788},{"sx":967,"sy":950,"sw":258,"sh":283,"coreHeight":277,"coreAnchor":1094.5,"softBottom":5,"anchor":1096,"footAnchor":1105,"cellAnchor":1103.5}]],"refHeight":268}},"SPRITE_SPORT_PILOT:CHAOS":{"sig":[405383,"y0Hq4MmX7np5qzlAnlYtUEMs5jTJWG4C6qnj9o98SxPKbL86AkAHzDzX2kv/3TOdASADoBi4zI0CW0AA"],"geometry":{"rows":[[{"sx":78,"sy":20,"sw":172,"sh":286,"coreHeight":282,"coreAnchor":164,"softBottom":2,"anchor":164,"footAnchor":163.5,"cellAnchor":156.5},{"sx":409,"sy":20,"sw":114,"sh":283,"coreHeight":280,"coreAnchor":466,"softBottom":1,"anchor":466,"footAnchor":465,"cellAnchor":470},{"sx":697,"sy":20,"sw":186,"sh":284,"coreHeight":280,"coreAnchor":790,"softBottom":2,"anchor":790,"footAnchor":787.5,"cellAnchor":783.5},{"sx":1038,"sy":20,"sw":109,"sh":284,"coreHeight":281,"coreAnchor":1092,"softBottom":2,"anchor":1092.5,"footAnchor":1089,"cellAnchor":1097}],[{"sx":66,"sy":332,"sw":181,"sh":290,"coreHeight":288,"coreAnchor":156.5,"softBottom":1,"anchor":156.5,"footAnchor":156,"cellAnchor":156.5},{"sx":374,"sy":332,"sw":187,"sh":290,"coreHeight":287,"coreAnchor":468,"softBottom":1,"anchor":467.5,"footAnchor":467.5,"cellAnchor":470},{"sx":676,"sy":335,"sw":238,"sh":287,"coreHeight":283,"coreAnchor":795,"softBottom":2,"anchor":795,"footAnchor":773.5,"cellAnchor":783.5},{"sx":1005,"sy":333,"sw":178,"sh":289,"coreHeight":286,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1093.5,"cellAnchor":1097}],[{"sx":66,"sy":644,"sw":161,"sh":293,"coreHeight":290,"coreAnchor":147.5,"softBottom":1,"anchor":146.5,"footAnchor":119,"cellAnchor":156.5},{"sx":352,"sy":644,"sw":244,"sh":292,"coreHeight":289,"coreAnchor":475.5,"softBottom":1,"anchor":474,"footAnchor":406.5,"cellAnchor":470},{"sx":694,"sy":644,"sw":134,"sh":290,"coreHeight":286,"coreAnchor":763.5,"softBottom":2,"anchor":761,"footAnchor":746.5,"cellAnchor":783.5},{"sx":1036,"sy":638,"sw":126,"sh":221,"coreHeight":216,"coreAnchor":1101.5,"softBottom":1,"anchor":1099,"footAnchor":1083,"cellAnchor":1097}],[{"sx":34,"sy":970,"sw":247,"sh":270,"coreHeight":266,"coreAnchor":158,"softBottom":2,"anchor":157.5,"footAnchor":181,"cellAnchor":156.5},{"sx":322,"sy":1004,"sw":293,"sh":148,"coreHeight":142,"coreAnchor":470,"softBottom":1,"anchor":468.5,"footAnchor":516,"cellAnchor":470},{"sx":627,"sy":1166,"sw":307,"sh":62,"coreHeight":59,"coreAnchor":781,"softBottom":1,"anchor":780.5,"footAnchor":723,"cellAnchor":783.5},{"sx":993,"sy":940,"sw":217,"sh":308,"coreHeight":303,"coreAnchor":1101,"softBottom":1,"anchor":1101.5,"footAnchor":1104.5,"cellAnchor":1097}]],"refHeight":288}},"SPRITE_SPECIAL_PILOT:CHAOS":{"sig":[766159,"Li0wTET103ie9UAHDxtVbQPTCVX3g/D2woQwIS6ABRSAAgegUsmci2lFOPMsXTjt0yJUQPBZ4P3QAAAA"],"geometry":{"rows":[[{"sx":61,"sy":14,"sw":189,"sh":287,"coreHeight":283,"coreAnchor":155.5,"softBottom":1,"anchor":155.5,"footAnchor":155,"cellAnchor":156.5},{"sx":335,"sy":15,"sw":240,"sh":286,"coreHeight":283,"coreAnchor":454,"softBottom":1,"anchor":455,"footAnchor":466.5,"cellAnchor":470},{"sx":641,"sy":21,"sw":293,"sh":280,"coreHeight":272,"coreAnchor":789.5,"softBottom":1,"anchor":787.5,"footAnchor":757.5,"cellAnchor":783.5},{"sx":977,"sy":17,"sw":235,"sh":284,"coreHeight":281,"coreAnchor":1094.5,"softBottom":1,"anchor":1094.5,"footAnchor":1093.5,"cellAnchor":1097}],[{"sx":35,"sy":338,"sw":218,"sh":274,"coreHeight":270,"coreAnchor":145,"softBottom":1,"anchor":144,"footAnchor":150.5,"cellAnchor":156.5},{"sx":342,"sy":322,"sw":246,"sh":292,"coreHeight":287,"coreAnchor":464,"softBottom":2,"anchor":465,"footAnchor":431,"cellAnchor":470},{"sx":632,"sy":322,"sw":302,"sh":291,"coreHeight":286,"coreAnchor":785.5,"softBottom":1,"anchor":783,"footAnchor":723,"cellAnchor":783.5},{"sx":986,"sy":324,"sw":196,"sh":292,"coreHeight":288,"coreAnchor":1080,"softBottom":2,"anchor":1084,"footAnchor":1057.5,"cellAnchor":1097}],[{"sx":42,"sy":687,"sw":212,"sh":243,"coreHeight":238,"coreAnchor":150,"softBottom":2,"anchor":148,"footAnchor":153,"cellAnchor":156.5},{"sx":340,"sy":627,"sw":252,"sh":303,"coreHeight":299,"coreAnchor":463,"softBottom":1,"anchor":466,"footAnchor":470,"cellAnchor":470},{"sx":630,"sy":627,"sw":304,"sh":304,"coreHeight":300,"coreAnchor":781.5,"softBottom":2,"anchor":782,"footAnchor":782.5,"cellAnchor":783.5},{"sx":967,"sy":628,"sw":255,"sh":301,"coreHeight":294,"coreAnchor":1089,"softBottom":1,"anchor":1094.5,"footAnchor":1098.5,"cellAnchor":1097}],[{"sx":74,"sy":951,"sw":177,"sh":290,"coreHeight":287,"coreAnchor":162.5,"softBottom":1,"anchor":162.5,"footAnchor":162,"cellAnchor":156.5},{"sx":361,"sy":956,"sw":212,"sh":285,"coreHeight":281,"coreAnchor":467.5,"softBottom":1,"anchor":467,"footAnchor":475,"cellAnchor":470},{"sx":697,"sy":952,"sw":181,"sh":289,"coreHeight":287,"coreAnchor":787.5,"softBottom":1,"anchor":787.5,"footAnchor":787,"cellAnchor":783.5},{"sx":990,"sy":948,"sw":203,"sh":293,"coreHeight":290,"coreAnchor":1092,"softBottom":1,"anchor":1091.5,"footAnchor":1100.5,"cellAnchor":1097}]],"refHeight":287}},"SPRITE_ARMOUR_PILOT:CHAOS":{"sig":[429443,"DnDAfGTUXwz5qxEYb7rZh8BXnpUL229CvLNx8Gluj0LAIgFO+jjSl6O0D5iDC6pOpKqOSnkAlPQAAAA="],"geometry":{"rows":[[{"sx":81,"sy":16,"sw":170,"sh":288,"coreHeight":285,"coreAnchor":165.5,"softBottom":1,"anchor":166,"footAnchor":165.5,"cellAnchor":158},{"sx":417,"sy":15,"sw":114,"sh":288,"coreHeight":285,"coreAnchor":476.5,"softBottom":1,"anchor":474,"footAnchor":472,"cellAnchor":473.5},{"sx":710,"sy":14,"sw":188,"sh":288,"coreHeight":285,"coreAnchor":804,"softBottom":1,"anchor":804,"footAnchor":801,"cellAnchor":789},{"sx":1048,"sy":14,"sw":113,"sh":289,"coreHeight":286,"coreAnchor":1106.5,"softBottom":1,"anchor":1104.5,"footAnchor":1105.5,"cellAnchor":1105}],[{"sx":70,"sy":330,"sw":190,"sh":281,"coreHeight":279,"coreAnchor":164.5,"softBottom":1,"anchor":165,"footAnchor":164,"cellAnchor":158},{"sx":382,"sy":330,"sw":195,"sh":282,"coreHeight":279,"coreAnchor":479.5,"softBottom":1,"anchor":479.5,"footAnchor":479,"cellAnchor":473.5},{"sx":670,"sy":331,"sw":237,"sh":281,"coreHeight":278,"coreAnchor":788.5,"softBottom":1,"anchor":788.5,"footAnchor":774.5,"cellAnchor":789},{"sx":1016,"sy":330,"sw":192,"sh":282,"coreHeight":280,"coreAnchor":1112,"softBottom":1,"anchor":1112,"footAnchor":1111.5,"cellAnchor":1105}],[{"sx":75,"sy":632,"sw":166,"sh":296,"coreHeight":292,"coreAnchor":162.5,"softBottom":2,"anchor":158,"footAnchor":134,"cellAnchor":158},{"sx":367,"sy":633,"sw":244,"sh":293,"coreHeight":289,"coreAnchor":489,"softBottom":2,"anchor":489,"footAnchor":439.5,"cellAnchor":473.5},{"sx":698,"sy":632,"sw":154,"sh":292,"coreHeight":288,"coreAnchor":778,"softBottom":2,"anchor":775,"footAnchor":782.5,"cellAnchor":789},{"sx":1026,"sy":630,"sw":152,"sh":216,"coreHeight":212,"coreAnchor":1103.5,"softBottom":1,"anchor":1102,"footAnchor":1087.5,"cellAnchor":1105}],[{"sx":48,"sy":947,"sw":240,"sh":286,"coreHeight":282,"coreAnchor":168.5,"softBottom":1,"anchor":168,"footAnchor":189.5,"cellAnchor":158},{"sx":322,"sy":984,"sw":292,"sh":203,"coreHeight":198,"coreAnchor":471,"softBottom":1,"anchor":468,"footAnchor":581.5,"cellAnchor":473.5},{"sx":631,"sy":1160,"sw":315,"sh":70,"coreHeight":68,"coreAnchor":788.5,"softBottom":1,"anchor":788.5,"footAnchor":767,"cellAnchor":789},{"sx":1014,"sy":934,"sw":211,"sh":301,"coreHeight":298,"coreAnchor":1119.5,"softBottom":1,"anchor":1119.5,"footAnchor":1121,"cellAnchor":1105}]],"refHeight":279}},"SPRITE_ARMOUR_SPECIAL_PILOT:CHAOS":{"sig":[1011263,"KrlVVATFqc5CZIzdx38GcZIkHTJ+d7VBcu7f8vKAXaCf2+I+WgCFtA0DK1ALj8A+Xe2gAA4lACUzzIAA"],"geometry":{"rows":[[{"sx":80,"sy":12,"sw":168,"sh":284,"coreHeight":281,"coreAnchor":164,"softBottom":1,"anchor":164,"footAnchor":163.5,"cellAnchor":156.5},{"sx":339,"sy":20,"sw":288,"sh":292,"coreHeight":273,"coreAnchor":487,"softBottom":17,"anchor":483,"footAnchor":464.5,"cellAnchor":470},{"sx":627,"sy":27,"sw":307,"sh":269,"coreHeight":264,"coreAnchor":787,"softBottom":1,"anchor":780.5,"footAnchor":772.5,"cellAnchor":783.5},{"sx":966,"sy":20,"sw":274,"sh":276,"coreHeight":266,"coreAnchor":1102.5,"softBottom":1,"anchor":1103,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":33,"sy":334,"sw":235,"sh":274,"coreHeight":270,"coreAnchor":152.5,"softBottom":2,"anchor":150.5,"footAnchor":153,"cellAnchor":156.5},{"sx":328,"sy":312,"sw":295,"sh":295,"coreHeight":294,"coreAnchor":464.5,"softBottom":1,"anchor":475.5,"footAnchor":457,"cellAnchor":468},{"sx":623,"sy":322,"sw":335,"sh":305,"coreHeight":260,"coreAnchor":790.5,"softBottom":23,"anchor":790.5,"footAnchor":778,"cellAnchor":790.5},{"sx":958,"sy":344,"sw":275,"sh":261,"coreHeight":257,"coreAnchor":1099,"softBottom":2,"anchor":1095.5,"footAnchor":1104.5,"cellAnchor":1106}],[{"sx":20,"sy":658,"sw":276,"sh":265,"coreHeight":254,"coreAnchor":157.5,"softBottom":2,"anchor":158,"footAnchor":157,"cellAnchor":156.5},{"sx":324,"sy":627,"sw":288,"sh":296,"coreHeight":293,"coreAnchor":467,"softBottom":1,"anchor":468,"footAnchor":468,"cellAnchor":470},{"sx":627,"sy":627,"sw":308,"sh":299,"coreHeight":295,"coreAnchor":779,"softBottom":3,"anchor":781,"footAnchor":778.5,"cellAnchor":783.5},{"sx":955,"sy":627,"sw":277,"sh":296,"coreHeight":265,"coreAnchor":1092,"softBottom":2,"anchor":1093.5,"footAnchor":1089,"cellAnchor":1097}],[{"sx":87,"sy":951,"sw":160,"sh":289,"coreHeight":285,"coreAnchor":167,"softBottom":2,"anchor":167,"footAnchor":166.5,"cellAnchor":156.5},{"sx":338,"sy":960,"sw":238,"sh":279,"coreHeight":276,"coreAnchor":455.5,"softBottom":1,"anchor":457,"footAnchor":464,"cellAnchor":470},{"sx":655,"sy":960,"sw":241,"sh":279,"coreHeight":276,"coreAnchor":778.5,"softBottom":1,"anchor":775.5,"footAnchor":780,"cellAnchor":783.5},{"sx":980,"sy":951,"sw":221,"sh":289,"coreHeight":286,"coreAnchor":1091,"softBottom":1,"anchor":1090.5,"footAnchor":1098.5,"cellAnchor":1097}]],"refHeight":285}},"SPRITE_SPORT_PILOT:CHEONGRYONG":{"sig":[374435,"BZXjnmlCuM1VGutkGtlqBQgQSW9HgAD/QheCcozSzEAP/QfMpTuWLViiz85STg3nijwdBzxc7ifgAAA="],"geometry":{"rows":[[{"sx":67,"sy":20,"sw":181,"sh":288,"coreHeight":285,"coreAnchor":158,"softBottom":1,"anchor":157.5,"footAnchor":157.5,"cellAnchor":156.5},{"sx":390,"sy":20,"sw":148,"sh":288,"coreHeight":286,"coreAnchor":463.5,"softBottom":1,"anchor":464,"footAnchor":456,"cellAnchor":470},{"sx":693,"sy":20,"sw":175,"sh":288,"coreHeight":285,"coreAnchor":780.5,"softBottom":1,"anchor":780.5,"footAnchor":781.5,"cellAnchor":783.5},{"sx":1040,"sy":19,"sw":111,"sh":289,"coreHeight":286,"coreAnchor":1096.5,"softBottom":1,"anchor":1095.5,"footAnchor":1067.5,"cellAnchor":1097}],[{"sx":67,"sy":334,"sw":173,"sh":284,"coreHeight":281,"coreAnchor":154,"softBottom":1,"anchor":153.5,"footAnchor":153.5,"cellAnchor":156.5},{"sx":365,"sy":337,"sw":188,"sh":282,"coreHeight":279,"coreAnchor":458.5,"softBottom":1,"anchor":459,"footAnchor":458,"cellAnchor":470},{"sx":673,"sy":339,"sw":237,"sh":279,"coreHeight":276,"coreAnchor":791.5,"softBottom":1,"anchor":791.5,"footAnchor":765.5,"cellAnchor":783.5},{"sx":1011,"sy":335,"sw":169,"sh":284,"coreHeight":282,"coreAnchor":1095,"softBottom":1,"anchor":1095.5,"footAnchor":1094.5,"cellAnchor":1097}],[{"sx":83,"sy":642,"sw":124,"sh":290,"coreHeight":286,"coreAnchor":145,"softBottom":1,"anchor":145,"footAnchor":128,"cellAnchor":156.5},{"sx":362,"sy":645,"sw":232,"sh":287,"coreHeight":284,"coreAnchor":478,"softBottom":1,"anchor":478,"footAnchor":421,"cellAnchor":470},{"sx":706,"sy":643,"sw":126,"sh":289,"coreHeight":286,"coreAnchor":769.5,"softBottom":2,"anchor":769,"footAnchor":742,"cellAnchor":783.5},{"sx":1033,"sy":640,"sw":129,"sh":205,"coreHeight":202,"coreAnchor":1097.5,"softBottom":1,"anchor":1097.5,"footAnchor":1081,"cellAnchor":1097}],[{"sx":63,"sy":974,"sw":175,"sh":270,"coreHeight":267,"coreAnchor":151.5,"softBottom":1,"anchor":150.5,"footAnchor":158.5,"cellAnchor":156.5},{"sx":342,"sy":1010,"sw":266,"sh":175,"coreHeight":171,"coreAnchor":475,"softBottom":2,"anchor":475,"footAnchor":560,"cellAnchor":470},{"sx":628,"sy":1157,"sw":309,"sh":65,"coreHeight":62,"coreAnchor":782.5,"softBottom":2,"anchor":782.5,"footAnchor":751,"cellAnchor":783.5},{"sx":1019,"sy":942,"sw":161,"sh":304,"coreHeight":302,"coreAnchor":1100,"softBottom":1,"anchor":1099.5,"footAnchor":1099.5,"cellAnchor":1097}]],"refHeight":281}},"SPRITE_SPECIAL_PILOT:CHEONGRYONG":{"sig":[846719,"3eNpHBn9cXkJkQrW7GbxEOE2PNKanBlByipDIAAPogahpqAAAWpH+AEKDkSABVkIH8OmoH79R5DqAAAA"],"geometry":{"rows":[[{"sx":63,"sy":18,"sw":181,"sh":287,"coreHeight":282,"coreAnchor":153.5,"softBottom":1,"anchor":153.5,"footAnchor":153,"cellAnchor":156.5},{"sx":344,"sy":40,"sw":204,"sh":264,"coreHeight":260,"coreAnchor":444,"softBottom":1,"anchor":446,"footAnchor":447.5,"cellAnchor":470},{"sx":630,"sy":6,"sw":306,"sh":298,"coreHeight":281,"coreAnchor":781.5,"softBottom":2,"anchor":783,"footAnchor":753,"cellAnchor":783.5},{"sx":960,"sy":35,"sw":247,"sh":269,"coreHeight":266,"coreAnchor":1086,"softBottom":1,"anchor":1083.5,"footAnchor":1079,"cellAnchor":1097}],[{"sx":77,"sy":330,"sw":136,"sh":287,"coreHeight":283,"coreAnchor":145,"softBottom":1,"anchor":145,"footAnchor":117.5,"cellAnchor":156.5},{"sx":314,"sy":336,"sw":287,"sh":280,"coreHeight":275,"coreAnchor":458.5,"softBottom":2,"anchor":457.5,"footAnchor":434,"cellAnchor":469.5},{"sx":626,"sy":316,"sw":307,"sh":300,"coreHeight":294,"coreAnchor":779,"softBottom":2,"anchor":779.5,"footAnchor":709,"cellAnchor":783},{"sx":978,"sy":334,"sw":246,"sh":283,"coreHeight":280,"coreAnchor":1102,"softBottom":1,"anchor":1101,"footAnchor":1031,"cellAnchor":1097}],[{"sx":21,"sy":660,"sw":269,"sh":262,"coreHeight":255,"coreAnchor":155.5,"softBottom":2,"anchor":155.5,"footAnchor":164.5,"cellAnchor":156.5},{"sx":325,"sy":632,"sw":302,"sh":291,"coreHeight":285,"coreAnchor":465,"softBottom":3,"anchor":476,"footAnchor":471,"cellAnchor":470},{"sx":627,"sy":626,"sw":309,"sh":298,"coreHeight":294,"coreAnchor":780.5,"softBottom":3,"anchor":781.5,"footAnchor":783,"cellAnchor":783.5},{"sx":957,"sy":643,"sw":271,"sh":274,"coreHeight":259,"coreAnchor":1093.5,"softBottom":4,"anchor":1092.5,"footAnchor":1089,"cellAnchor":1097}],[{"sx":88,"sy":959,"sw":149,"sh":286,"coreHeight":282,"coreAnchor":163,"softBottom":1,"anchor":162.5,"footAnchor":162.5,"cellAnchor":156.5},{"sx":390,"sy":951,"sw":159,"sh":294,"coreHeight":292,"coreAnchor":469.5,"softBottom":1,"anchor":469.5,"footAnchor":475.5,"cellAnchor":470},{"sx":694,"sy":963,"sw":184,"sh":282,"coreHeight":280,"coreAnchor":786.5,"softBottom":1,"anchor":786,"footAnchor":787.5,"cellAnchor":783.5},{"sx":1017,"sy":941,"sw":163,"sh":305,"coreHeight":302,"coreAnchor":1098.5,"softBottom":2,"anchor":1098.5,"footAnchor":1098,"cellAnchor":1097}]],"refHeight":289.92}},"SPRITE_ARMOUR_PILOT:CHEONGRYONG":{"sig":[480103,"1TQ8V6KV95er/3d2t+FV2lAtFEbWhsAK6lE6uVE00i0FMetaA9V22GAD8yNTl/FUwFpaO5TNdgAAAA=="],"geometry":{"rows":[[{"sx":58,"sy":15,"sw":196,"sh":289,"coreHeight":286,"coreAnchor":156,"softBottom":1,"anchor":156,"footAnchor":158.5,"cellAnchor":156.5},{"sx":410,"sy":15,"sw":130,"sh":291,"coreHeight":289,"coreAnchor":474.5,"softBottom":1,"anchor":475,"footAnchor":472,"cellAnchor":470},{"sx":691,"sy":20,"sw":197,"sh":285,"coreHeight":282,"coreAnchor":790,"softBottom":1,"anchor":789.5,"footAnchor":789,"cellAnchor":783.5},{"sx":1044,"sy":15,"sw":118,"sh":292,"coreHeight":289,"coreAnchor":1103,"softBottom":1,"anchor":1103,"footAnchor":1093,"cellAnchor":1097}],[{"sx":42,"sy":331,"sw":219,"sh":285,"coreHeight":282,"coreAnchor":152,"softBottom":2,"anchor":151.5,"footAnchor":154,"cellAnchor":156.5},{"sx":349,"sy":332,"sw":229,"sh":281,"coreHeight":279,"coreAnchor":464,"softBottom":1,"anchor":463.5,"footAnchor":463.5,"cellAnchor":470},{"sx":660,"sy":337,"sw":261,"sh":276,"coreHeight":274,"coreAnchor":790,"softBottom":1,"anchor":790.5,"footAnchor":777,"cellAnchor":783.5},{"sx":986,"sy":332,"sw":216,"sh":283,"coreHeight":281,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1094.5,"cellAnchor":1097}],[{"sx":61,"sy":636,"sw":152,"sh":297,"coreHeight":294,"coreAnchor":137.5,"softBottom":1,"anchor":137,"footAnchor":138.5,"cellAnchor":156.5},{"sx":347,"sy":638,"sw":252,"sh":295,"coreHeight":293,"coreAnchor":473,"softBottom":1,"anchor":473,"footAnchor":421.5,"cellAnchor":470},{"sx":693,"sy":639,"sw":156,"sh":294,"coreHeight":291,"coreAnchor":770.5,"softBottom":1,"anchor":771,"footAnchor":753.5,"cellAnchor":783.5},{"sx":992,"sy":634,"sw":180,"sh":198,"coreHeight":195,"coreAnchor":1082.5,"softBottom":2,"anchor":1082,"footAnchor":1106.5,"cellAnchor":1097}],[{"sx":58,"sy":959,"sw":240,"sh":282,"coreHeight":280,"coreAnchor":178.5,"softBottom":1,"anchor":178,"footAnchor":193.5,"cellAnchor":156.5},{"sx":331,"sy":993,"sw":285,"sh":185,"coreHeight":182,"coreAnchor":474.5,"softBottom":1,"anchor":473.5,"footAnchor":563.5,"cellAnchor":470},{"sx":631,"sy":1169,"sw":307,"sh":73,"coreHeight":70,"coreAnchor":784.5,"softBottom":2,"anchor":784.5,"footAnchor":755,"cellAnchor":783.5},{"sx":976,"sy":941,"sw":236,"sh":304,"coreHeight":295,"coreAnchor":1094.5,"softBottom":1,"anchor":1094,"footAnchor":1110.5,"cellAnchor":1097}]],"refHeight":282}},"SPRITE_ARMOUR_SPECIAL_PILOT:CHEONGRYONG":{"sig":[1004519,"uawa6lXPD1FW0zEV3S0i7QoTEhUQAAj/VeBAYABCZgAAjreeAA1sECDB5wAAAAG5AAAAQiAsQAAAAA=="],"geometry":{"rows":[[{"sx":52,"sy":16,"sw":198,"sh":286,"coreHeight":282,"coreAnchor":151.5,"softBottom":2,"anchor":151,"footAnchor":155,"cellAnchor":156.5},{"sx":340,"sy":37,"sw":238,"sh":263,"coreHeight":257,"coreAnchor":457.5,"softBottom":1,"anchor":459,"footAnchor":458.5,"cellAnchor":470},{"sx":636,"sy":25,"sw":304,"sh":274,"coreHeight":271,"coreAnchor":762,"softBottom":1,"anchor":788,"footAnchor":761.5,"cellAnchor":783.5},{"sx":940,"sy":14,"sw":314,"sh":286,"coreHeight":269,"coreAnchor":1094.5,"softBottom":2,"anchor":1097,"footAnchor":1067,"cellAnchor":1097}],[{"sx":45,"sy":332,"sw":225,"sh":281,"coreHeight":278,"coreAnchor":157.5,"softBottom":1,"anchor":157.5,"footAnchor":159.5,"cellAnchor":156.5},{"sx":335,"sy":334,"sw":263,"sh":279,"coreHeight":270,"coreAnchor":467,"softBottom":1,"anchor":466.5,"footAnchor":471.5,"cellAnchor":470},{"sx":632,"sy":353,"sw":304,"sh":259,"coreHeight":250,"coreAnchor":784,"softBottom":1,"anchor":784,"footAnchor":770.5,"cellAnchor":783.5},{"sx":959,"sy":354,"sw":276,"sh":259,"coreHeight":257,"coreAnchor":1097.5,"softBottom":1,"anchor":1097,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":20,"sy":645,"sw":274,"sh":292,"coreHeight":262,"coreAnchor":155.5,"softBottom":1,"anchor":157,"footAnchor":155.5,"cellAnchor":156.5},{"sx":321,"sy":627,"sw":290,"sh":309,"coreHeight":306,"coreAnchor":466.5,"softBottom":1,"anchor":466,"footAnchor":467.5,"cellAnchor":470},{"sx":628,"sy":627,"sw":308,"sh":310,"coreHeight":308,"coreAnchor":782,"softBottom":2,"anchor":782,"footAnchor":780,"cellAnchor":783.5},{"sx":947,"sy":640,"sw":292,"sh":297,"coreHeight":292,"coreAnchor":1093.5,"softBottom":1,"anchor":1093,"footAnchor":1083,"cellAnchor":1097}],[{"sx":60,"sy":956,"sw":186,"sh":291,"coreHeight":287,"coreAnchor":153,"softBottom":1,"anchor":153,"footAnchor":164,"cellAnchor":156.5},{"sx":360,"sy":959,"sw":210,"sh":288,"coreHeight":284,"coreAnchor":466,"softBottom":1,"anchor":465,"footAnchor":472,"cellAnchor":470},{"sx":672,"sy":958,"sw":218,"sh":289,"coreHeight":285,"coreAnchor":782,"softBottom":1,"anchor":781,"footAnchor":788.5,"cellAnchor":783.5},{"sx":971,"sy":954,"sw":233,"sh":293,"coreHeight":291,"coreAnchor":1088,"softBottom":1,"anchor":1087.5,"footAnchor":1105,"cellAnchor":1097}]],"refHeight":287}},"SPRITE_SPORT_PILOT:DOKKAEBI":{"sig":[369863,"uGGZWT699O9IGj840VxL0TwI8cwU5fNATmcJawnX+5NwAAHMqmKWMaYeGImYEbthN+YjCKtNgAm9SgAA"],"geometry":{"rows":[[{"sx":70,"sy":26,"sw":187,"sh":286,"coreHeight":283,"coreAnchor":164,"softBottom":1,"anchor":163.5,"footAnchor":162,"cellAnchor":156.5},{"sx":409,"sy":26,"sw":130,"sh":286,"coreHeight":283,"coreAnchor":474.5,"softBottom":1,"anchor":474,"footAnchor":466,"cellAnchor":470},{"sx":695,"sy":26,"sw":183,"sh":286,"coreHeight":283,"coreAnchor":787,"softBottom":1,"anchor":786.5,"footAnchor":790,"cellAnchor":783.5},{"sx":1049,"sy":26,"sw":106,"sh":286,"coreHeight":284,"coreAnchor":1102,"softBottom":1,"anchor":1102,"footAnchor":1101.5,"cellAnchor":1097}],[{"sx":57,"sy":343,"sw":195,"sh":279,"coreHeight":275,"coreAnchor":154,"softBottom":2,"anchor":154.5,"footAnchor":153.5,"cellAnchor":156.5},{"sx":367,"sy":344,"sw":198,"sh":278,"coreHeight":275,"coreAnchor":466,"softBottom":2,"anchor":466,"footAnchor":465.5,"cellAnchor":470},{"sx":680,"sy":344,"sw":226,"sh":278,"coreHeight":274,"coreAnchor":793.5,"softBottom":2,"anchor":793,"footAnchor":780,"cellAnchor":783.5},{"sx":1000,"sy":343,"sw":194,"sh":279,"coreHeight":276,"coreAnchor":1097,"softBottom":1,"anchor":1097,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":98,"sy":644,"sw":133,"sh":292,"coreHeight":288,"coreAnchor":165,"softBottom":2,"anchor":164.5,"footAnchor":127,"cellAnchor":156.5},{"sx":354,"sy":644,"sw":244,"sh":291,"coreHeight":288,"coreAnchor":475.5,"softBottom":1,"anchor":476,"footAnchor":409,"cellAnchor":470},{"sx":718,"sy":646,"sw":112,"sh":290,"coreHeight":286,"coreAnchor":774,"softBottom":2,"anchor":774,"footAnchor":747.5,"cellAnchor":783.5},{"sx":1034,"sy":644,"sw":124,"sh":296,"coreHeight":197,"coreAnchor":1095.5,"softBottom":97,"anchor":1096,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":56,"sy":972,"sw":218,"sh":276,"coreHeight":271,"coreAnchor":165.5,"softBottom":2,"anchor":165,"footAnchor":182,"cellAnchor":156.5},{"sx":331,"sy":994,"sw":281,"sh":180,"coreHeight":176,"coreAnchor":472,"softBottom":2,"anchor":471.5,"footAnchor":575.5,"cellAnchor":470},{"sx":630,"sy":1162,"sw":308,"sh":78,"coreHeight":74,"coreAnchor":784,"softBottom":1,"anchor":784,"footAnchor":775.5,"cellAnchor":783.5},{"sx":1000,"sy":940,"sw":207,"sh":309,"coreHeight":307,"coreAnchor":1104,"softBottom":1,"anchor":1103.5,"footAnchor":1103.5,"cellAnchor":1097}]],"refHeight":275}},"SPRITE_SPECIAL_PILOT:DOKKAEBI":{"sig":[819443,"Ab4OupMKRyi4b/Pi41nG7PoA98G12wqURe5nHDAgADIi9gqSB2AFiTFgZ/D3AYAoPuSQQAADoMpgAAA="],"geometry":{"rows":[[{"sx":67,"sy":25,"sw":185,"sh":281,"coreHeight":277,"coreAnchor":159.5,"softBottom":2,"anchor":159.5,"footAnchor":159,"cellAnchor":156.5},{"sx":356,"sy":7,"sw":231,"sh":299,"coreHeight":294,"coreAnchor":472,"softBottom":2,"anchor":471.5,"footAnchor":470.5,"cellAnchor":470},{"sx":636,"sy":14,"sw":304,"sh":293,"coreHeight":290,"coreAnchor":795.5,"softBottom":1,"anchor":788,"footAnchor":766.5,"cellAnchor":783.5},{"sx":989,"sy":25,"sw":200,"sh":281,"coreHeight":277,"coreAnchor":1089.5,"softBottom":1,"anchor":1089,"footAnchor":1092,"cellAnchor":1097}],[{"sx":39,"sy":325,"sw":231,"sh":289,"coreHeight":284,"coreAnchor":154.5,"softBottom":2,"anchor":154.5,"footAnchor":163.5,"cellAnchor":156.5},{"sx":319,"sy":346,"sw":301,"sh":266,"coreHeight":262,"coreAnchor":469.5,"softBottom":1,"anchor":469.5,"footAnchor":469.5,"cellAnchor":470},{"sx":632,"sy":361,"sw":308,"sh":256,"coreHeight":251,"coreAnchor":784.5,"softBottom":3,"anchor":786,"footAnchor":788.5,"cellAnchor":783.5},{"sx":993,"sy":340,"sw":238,"sh":276,"coreHeight":272,"coreAnchor":1112,"softBottom":1,"anchor":1112,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":40,"sy":649,"sw":240,"sh":279,"coreHeight":271,"coreAnchor":160,"softBottom":1,"anchor":160,"footAnchor":158,"cellAnchor":156.5},{"sx":334,"sy":627,"sw":266,"sh":302,"coreHeight":295,"coreAnchor":464.5,"softBottom":2,"anchor":467,"footAnchor":469.5,"cellAnchor":470},{"sx":636,"sy":628,"sw":296,"sh":300,"coreHeight":294,"coreAnchor":784.5,"softBottom":2,"anchor":784,"footAnchor":788,"cellAnchor":783.5},{"sx":965,"sy":634,"sw":266,"sh":294,"coreHeight":256,"coreAnchor":1096.5,"softBottom":1,"anchor":1098,"footAnchor":1088,"cellAnchor":1097}],[{"sx":87,"sy":949,"sw":143,"sh":299,"coreHeight":295,"coreAnchor":158.5,"softBottom":2,"anchor":158.5,"footAnchor":158,"cellAnchor":156.5},{"sx":371,"sy":954,"sw":191,"sh":292,"coreHeight":288,"coreAnchor":466.5,"softBottom":1,"anchor":466.5,"footAnchor":468.5,"cellAnchor":470},{"sx":687,"sy":941,"sw":189,"sh":305,"coreHeight":303,"coreAnchor":782,"softBottom":1,"anchor":781.5,"footAnchor":781.5,"cellAnchor":783.5},{"sx":1012,"sy":942,"sw":180,"sh":303,"coreHeight":301,"coreAnchor":1102,"softBottom":1,"anchor":1102,"footAnchor":1101.5,"cellAnchor":1097}]],"refHeight":295}},"SPRITE_ARMOUR_PILOT:DOKKAEBI":{"sig":[499495,"X8G4pwo0YBpY9bkpX6ubfv4YCi7wMbU1gQTgAmAu4RnuyQ+TNv7tRibu0HAS+lJIG0MWUq2NRAAAAA=="],"geometry":{"rows":[[{"sx":61,"sy":24,"sw":210,"sh":275,"coreHeight":272,"coreAnchor":166,"softBottom":1,"anchor":166,"footAnchor":168,"cellAnchor":156.5},{"sx":408,"sy":16,"sw":143,"sh":281,"coreHeight":278,"coreAnchor":479,"softBottom":1,"anchor":479.5,"footAnchor":480.5,"cellAnchor":470},{"sx":707,"sy":20,"sw":185,"sh":281,"coreHeight":278,"coreAnchor":799,"softBottom":1,"anchor":799.5,"footAnchor":799,"cellAnchor":783.5},{"sx":1038,"sy":20,"sw":116,"sh":278,"coreHeight":275,"coreAnchor":1096,"softBottom":1,"anchor":1096,"footAnchor":1097,"cellAnchor":1097}],[{"sx":59,"sy":336,"sw":202,"sh":276,"coreHeight":272,"coreAnchor":160,"softBottom":2,"anchor":160,"footAnchor":159.5,"cellAnchor":156.5},{"sx":365,"sy":337,"sw":203,"sh":274,"coreHeight":271,"coreAnchor":466,"softBottom":1,"anchor":466.5,"footAnchor":465.5,"cellAnchor":470},{"sx":667,"sy":338,"sw":258,"sh":275,"coreHeight":272,"coreAnchor":796,"softBottom":1,"anchor":796,"footAnchor":774.5,"cellAnchor":783.5},{"sx":1000,"sy":336,"sw":201,"sh":276,"coreHeight":272,"coreAnchor":1100.5,"softBottom":2,"anchor":1100.5,"footAnchor":1100,"cellAnchor":1097}],[{"sx":56,"sy":635,"sw":192,"sh":295,"coreHeight":292,"coreAnchor":151.5,"softBottom":1,"anchor":152,"footAnchor":125,"cellAnchor":156.5},{"sx":336,"sy":642,"sw":260,"sh":286,"coreHeight":282,"coreAnchor":466,"softBottom":1,"anchor":466,"footAnchor":430,"cellAnchor":470},{"sx":680,"sy":633,"sw":165,"sh":291,"coreHeight":289,"coreAnchor":763,"softBottom":1,"anchor":762.5,"footAnchor":772.5,"cellAnchor":783.5},{"sx":988,"sy":640,"sw":180,"sh":199,"coreHeight":195,"coreAnchor":1077.5,"softBottom":2,"anchor":1078,"footAnchor":1067.5,"cellAnchor":1097}],[{"sx":45,"sy":975,"sw":206,"sh":269,"coreHeight":266,"coreAnchor":147.5,"softBottom":1,"anchor":148,"footAnchor":178.5,"cellAnchor":156.5},{"sx":331,"sy":1010,"sw":265,"sh":180,"coreHeight":177,"coreAnchor":463.5,"softBottom":1,"anchor":463.5,"footAnchor":560.5,"cellAnchor":470},{"sx":630,"sy":1143,"sw":308,"sh":93,"coreHeight":89,"coreAnchor":784.5,"softBottom":2,"anchor":784,"footAnchor":769.5,"cellAnchor":783.5},{"sx":989,"sy":940,"sw":207,"sh":307,"coreHeight":303,"coreAnchor":1092.5,"softBottom":1,"anchor":1092.5,"footAnchor":1100,"cellAnchor":1097}]],"refHeight":272}},"SPRITE_ARMOUR_SPECIAL_PILOT:DOKKAEBI":{"sig":[978643,"ipgjW2Ea9YFaGFerj8u6+rO+y0E3lem1QMJlPFaBPMmiapxWL1VwGxfpo0DoXHwAAAAC+AAlwQAAAAA="],"geometry":{"rows":[[{"sx":34,"sy":23,"sw":243,"sh":283,"coreHeight":280,"coreAnchor":156,"softBottom":2,"anchor":155.5,"footAnchor":168,"cellAnchor":156.5},{"sx":324,"sy":4,"sw":263,"sh":302,"coreHeight":298,"coreAnchor":455.5,"softBottom":2,"anchor":455.5,"footAnchor":480.5,"cellAnchor":469},{"sx":625,"sy":9,"sw":316,"sh":297,"coreHeight":285,"coreAnchor":783,"softBottom":1,"anchor":783,"footAnchor":749.5,"cellAnchor":783},{"sx":941,"sy":23,"sw":294,"sh":283,"coreHeight":279,"coreAnchor":1109.5,"softBottom":2,"anchor":1088,"footAnchor":1100,"cellAnchor":1097.5}],[{"sx":52,"sy":336,"sw":213,"sh":278,"coreHeight":275,"coreAnchor":158.5,"softBottom":1,"anchor":158.5,"footAnchor":158,"cellAnchor":156.5},{"sx":318,"sy":344,"sw":292,"sh":270,"coreHeight":268,"coreAnchor":464,"softBottom":1,"anchor":464,"footAnchor":470.5,"cellAnchor":469.5},{"sx":626,"sy":337,"sw":316,"sh":277,"coreHeight":263,"coreAnchor":784,"softBottom":1,"anchor":784,"footAnchor":777,"cellAnchor":784},{"sx":942,"sy":336,"sw":280,"sh":276,"coreHeight":273,"coreAnchor":1088.5,"softBottom":1,"anchor":1082,"footAnchor":1103,"cellAnchor":1098}],[{"sx":30,"sy":723,"sw":271,"sh":196,"coreHeight":187,"coreAnchor":155.5,"softBottom":7,"anchor":165.5,"footAnchor":155.5,"cellAnchor":156.5},{"sx":325,"sy":631,"sw":284,"sh":296,"coreHeight":289,"coreAnchor":464.5,"softBottom":4,"anchor":467,"footAnchor":466,"cellAnchor":469},{"sx":625,"sy":625,"sw":316,"sh":308,"coreHeight":306,"coreAnchor":783,"softBottom":2,"anchor":783,"footAnchor":785,"cellAnchor":783},{"sx":941,"sy":639,"sw":280,"sh":292,"coreHeight":289,"coreAnchor":1093.5,"softBottom":1,"anchor":1081,"footAnchor":1079.5,"cellAnchor":1097.5}],[{"sx":60,"sy":994,"sw":189,"sh":247,"coreHeight":244,"coreAnchor":156,"softBottom":1,"anchor":154.5,"footAnchor":155.5,"cellAnchor":156.5},{"sx":362,"sy":938,"sw":203,"sh":303,"coreHeight":301,"coreAnchor":463.5,"softBottom":1,"anchor":463.5,"footAnchor":469.5,"cellAnchor":470},{"sx":629,"sy":938,"sw":300,"sh":316,"coreHeight":310,"coreAnchor":780.5,"softBottom":6,"anchor":779,"footAnchor":778,"cellAnchor":783.5},{"sx":967,"sy":964,"sw":256,"sh":280,"coreHeight":276,"coreAnchor":1085,"softBottom":1,"anchor":1095,"footAnchor":1095,"cellAnchor":1097}]],"refHeight":264.96}},"SPRITE_SPORT_PILOT:DUMANGAN":{"sig":[354063,"lBYEgEOkGrsf6r/QcdCNH2mXGFTABGU+OKcALVmxHniJw76BNXRIvq5nRKVmnIupUScIL/LVXiAAAA=="],"geometry":{"rows":[[{"sx":71,"sy":16,"sw":168,"sh":294,"coreHeight":291,"coreAnchor":155,"softBottom":2,"anchor":155,"footAnchor":157.5,"cellAnchor":156.5},{"sx":429,"sy":15,"sw":91,"sh":295,"coreHeight":292,"coreAnchor":474,"softBottom":1,"anchor":474.5,"footAnchor":477.5,"cellAnchor":470},{"sx":719,"sy":17,"sw":124,"sh":293,"coreHeight":290,"coreAnchor":781,"softBottom":1,"anchor":781,"footAnchor":786,"cellAnchor":783.5},{"sx":1046,"sy":18,"sw":100,"sh":294,"coreHeight":291,"coreAnchor":1095.5,"softBottom":2,"anchor":1096,"footAnchor":1086.5,"cellAnchor":1097}],[{"sx":64,"sy":332,"sw":178,"sh":287,"coreHeight":284,"coreAnchor":153,"softBottom":1,"anchor":153,"footAnchor":152.5,"cellAnchor":156.5},{"sx":374,"sy":332,"sw":184,"sh":286,"coreHeight":283,"coreAnchor":465.5,"softBottom":1,"anchor":466,"footAnchor":465,"cellAnchor":470},{"sx":661,"sy":332,"sw":241,"sh":288,"coreHeight":284,"coreAnchor":781.5,"softBottom":2,"anchor":781.5,"footAnchor":760,"cellAnchor":783.5},{"sx":1001,"sy":332,"sw":177,"sh":287,"coreHeight":284,"coreAnchor":1089.5,"softBottom":1,"anchor":1089.5,"footAnchor":1089,"cellAnchor":1097}],[{"sx":98,"sy":640,"sw":112,"sh":292,"coreHeight":288,"coreAnchor":154,"softBottom":2,"anchor":154,"footAnchor":142,"cellAnchor":156.5},{"sx":380,"sy":640,"sw":208,"sh":292,"coreHeight":289,"coreAnchor":484,"softBottom":2,"anchor":484,"footAnchor":449.5,"cellAnchor":470},{"sx":714,"sy":641,"sw":104,"sh":291,"coreHeight":288,"coreAnchor":766,"softBottom":2,"anchor":766,"footAnchor":769,"cellAnchor":783.5},{"sx":1013,"sy":632,"sw":175,"sh":234,"coreHeight":231,"coreAnchor":1100,"softBottom":1,"anchor":1100.5,"footAnchor":1075.5,"cellAnchor":1097}],[{"sx":74,"sy":963,"sw":171,"sh":264,"coreHeight":261,"coreAnchor":159.5,"softBottom":1,"anchor":159.5,"footAnchor":169.5,"cellAnchor":156.5},{"sx":351,"sy":1015,"sw":245,"sh":177,"coreHeight":175,"coreAnchor":473.5,"softBottom":1,"anchor":473.5,"footAnchor":555,"cellAnchor":470},{"sx":635,"sy":1146,"sw":290,"sh":77,"coreHeight":74,"coreAnchor":780,"softBottom":1,"anchor":780,"footAnchor":903,"cellAnchor":783.5},{"sx":1018,"sy":950,"sw":156,"sh":296,"coreHeight":293,"coreAnchor":1095.5,"softBottom":2,"anchor":1096,"footAnchor":1100.5,"cellAnchor":1097}]],"refHeight":284}},"SPRITE_SPECIAL_PILOT:DUMANGAN":{"sig":[724583,"RQtWZv3hccN3951HCTd75+mkXS2siyopIAA24BxAAEmPcABA7pGJoZ1qAABi3KloCBzCkjUZVT4AAAAA"],"geometry":{"rows":[[{"sx":56,"sy":24,"sw":205,"sh":276,"coreHeight":272,"coreAnchor":159,"softBottom":2,"anchor":158.5,"footAnchor":150,"cellAnchor":156.5},{"sx":335,"sy":11,"sw":237,"sh":288,"coreHeight":284,"coreAnchor":457,"softBottom":1,"anchor":453.5,"footAnchor":465.5,"cellAnchor":470},{"sx":640,"sy":3,"sw":300,"sh":297,"coreHeight":266,"coreAnchor":789.5,"softBottom":2,"anchor":790,"footAnchor":740.5,"cellAnchor":783.5},{"sx":980,"sy":30,"sw":262,"sh":270,"coreHeight":266,"coreAnchor":1111.5,"softBottom":1,"anchor":1111,"footAnchor":1078,"cellAnchor":1097}],[{"sx":51,"sy":320,"sw":208,"sh":292,"coreHeight":288,"coreAnchor":155,"softBottom":1,"anchor":155,"footAnchor":154.5,"cellAnchor":156.5},{"sx":318,"sy":328,"sw":268,"sh":284,"coreHeight":273,"coreAnchor":454,"softBottom":2,"anchor":452,"footAnchor":429.5,"cellAnchor":467.5},{"sx":622,"sy":365,"sw":318,"sh":262,"coreHeight":238,"coreAnchor":779,"softBottom":21,"anchor":781,"footAnchor":777.5,"cellAnchor":781},{"sx":950,"sy":351,"sw":298,"sh":255,"coreHeight":252,"coreAnchor":1097.5,"softBottom":1,"anchor":1099,"footAnchor":1051.5,"cellAnchor":1097}],[{"sx":57,"sy":660,"sw":204,"sh":268,"coreHeight":265,"coreAnchor":159,"softBottom":1,"anchor":159,"footAnchor":154,"cellAnchor":156.5},{"sx":328,"sy":627,"sw":271,"sh":299,"coreHeight":294,"coreAnchor":465.5,"softBottom":2,"anchor":463.5,"footAnchor":455,"cellAnchor":470},{"sx":631,"sy":627,"sw":307,"sh":299,"coreHeight":298,"coreAnchor":783,"softBottom":1,"anchor":784.5,"footAnchor":764,"cellAnchor":783.5},{"sx":963,"sy":627,"sw":271,"sh":299,"coreHeight":266,"coreAnchor":1091,"softBottom":1,"anchor":1098.5,"footAnchor":1076.5,"cellAnchor":1097}],[{"sx":88,"sy":954,"sw":148,"sh":292,"coreHeight":290,"coreAnchor":162.5,"softBottom":1,"anchor":162,"footAnchor":162,"cellAnchor":156.5},{"sx":393,"sy":958,"sw":156,"sh":288,"coreHeight":285,"coreAnchor":471,"softBottom":1,"anchor":471,"footAnchor":474.5,"cellAnchor":470},{"sx":702,"sy":964,"sw":166,"sh":282,"coreHeight":279,"coreAnchor":785.5,"softBottom":1,"anchor":785,"footAnchor":785,"cellAnchor":783.5},{"sx":1022,"sy":948,"sw":154,"sh":298,"coreHeight":296,"coreAnchor":1098.5,"softBottom":1,"anchor":1099,"footAnchor":1101,"cellAnchor":1097}]],"refHeight":290}},"SPRITE_ARMOUR_PILOT:DUMANGAN":{"sig":[539591,"dPQzfi/IjkZbfOn0spOpEJhw763HW8tT+SsBjaXg+xoeXCqO3bEmwewXvojXYLwgAAO1gACpMAAAAA=="],"geometry":{"rows":[[{"sx":67,"sy":8,"sw":190,"sh":302,"coreHeight":298,"coreAnchor":162.5,"softBottom":2,"anchor":162,"footAnchor":155.5,"cellAnchor":156.5},{"sx":399,"sy":8,"sw":167,"sh":302,"coreHeight":298,"coreAnchor":484,"softBottom":2,"anchor":482.5,"footAnchor":463,"cellAnchor":470},{"sx":696,"sy":10,"sw":188,"sh":300,"coreHeight":297,"coreAnchor":790,"softBottom":2,"anchor":790,"footAnchor":778,"cellAnchor":783.5},{"sx":1023,"sy":10,"sw":177,"sh":300,"coreHeight":298,"coreAnchor":1111,"softBottom":1,"anchor":1111.5,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":52,"sy":323,"sw":201,"sh":300,"coreHeight":296,"coreAnchor":153,"softBottom":1,"anchor":152.5,"footAnchor":158,"cellAnchor":156.5},{"sx":350,"sy":330,"sw":198,"sh":294,"coreHeight":291,"coreAnchor":448.5,"softBottom":2,"anchor":449,"footAnchor":463,"cellAnchor":470},{"sx":668,"sy":326,"sw":234,"sh":298,"coreHeight":294,"coreAnchor":785,"softBottom":1,"anchor":785,"footAnchor":786,"cellAnchor":783.5},{"sx":988,"sy":325,"sw":209,"sh":299,"coreHeight":296,"coreAnchor":1092,"softBottom":2,"anchor":1092.5,"footAnchor":1102.5,"cellAnchor":1097}],[{"sx":45,"sy":634,"sw":196,"sh":303,"coreHeight":300,"coreAnchor":143.5,"softBottom":1,"anchor":143,"footAnchor":132.5,"cellAnchor":156.5},{"sx":341,"sy":633,"sw":261,"sh":304,"coreHeight":301,"coreAnchor":471.5,"softBottom":1,"anchor":471.5,"footAnchor":438.5,"cellAnchor":470},{"sx":672,"sy":636,"sw":184,"sh":301,"coreHeight":298,"coreAnchor":764.5,"softBottom":1,"anchor":764,"footAnchor":762,"cellAnchor":783.5},{"sx":983,"sy":625,"sw":194,"sh":308,"coreHeight":234,"coreAnchor":1080.5,"softBottom":72,"anchor":1080,"footAnchor":1072,"cellAnchor":1097}],[{"sx":16,"sy":954,"sw":250,"sh":293,"coreHeight":291,"coreAnchor":140.5,"softBottom":1,"anchor":141,"footAnchor":180,"cellAnchor":156.5},{"sx":316,"sy":968,"sw":306,"sh":270,"coreHeight":233,"coreAnchor":469,"softBottom":35,"anchor":469,"footAnchor":492.5,"cellAnchor":470},{"sx":628,"sy":1158,"sw":312,"sh":82,"coreHeight":80,"coreAnchor":780.5,"softBottom":1,"anchor":784,"footAnchor":676,"cellAnchor":783.5},{"sx":964,"sy":942,"sw":219,"sh":312,"coreHeight":304,"coreAnchor":1073.5,"softBottom":6,"anchor":1073.5,"footAnchor":1100.5,"cellAnchor":1097}]],"refHeight":296}},"SPRITE_ARMOUR_SPECIAL_PILOT:DUMANGAN":{"sig":[970831,"YNlb9XKZK0ZwgOb8AE+gADVgAAEoAHsAJBAACsHAAAPQACX9R6HhAK2ETAAEFgAAAhoSwAAAAAAAAA=="],"geometry":{"rows":[[{"sx":62,"sy":10,"sw":251,"sh":297,"coreHeight":295,"coreAnchor":158,"softBottom":1,"anchor":187.5,"footAnchor":146.5,"cellAnchor":156.5},{"sx":313,"sy":5,"sw":312,"sh":298,"coreHeight":295,"coreAnchor":436,"softBottom":1,"anchor":469,"footAnchor":444.5,"cellAnchor":469},{"sx":625,"sy":0,"sw":270,"sh":304,"coreHeight":292,"coreAnchor":760,"softBottom":2,"anchor":760,"footAnchor":737.5,"cellAnchor":760},{"sx":895,"sy":29,"sw":359,"sh":272,"coreHeight":258,"coreAnchor":1073,"softBottom":2,"anchor":1074.5,"footAnchor":1072,"cellAnchor":1074.5}],[{"sx":47,"sy":322,"sw":266,"sh":292,"coreHeight":288,"coreAnchor":138,"softBottom":1,"anchor":180,"footAnchor":152,"cellAnchor":156.5},{"sx":313,"sy":336,"sw":273,"sh":288,"coreHeight":271,"coreAnchor":440.5,"softBottom":15,"anchor":449.5,"footAnchor":437.5,"cellAnchor":449.5},{"sx":586,"sy":355,"sw":361,"sh":269,"coreHeight":243,"coreAnchor":766.5,"softBottom":17,"anchor":766.5,"footAnchor":754.5,"cellAnchor":766.5},{"sx":947,"sy":332,"sw":288,"sh":292,"coreHeight":278,"coreAnchor":1097,"softBottom":12,"anchor":1091,"footAnchor":1094,"cellAnchor":1100.5}],[{"sx":26,"sy":640,"sw":251,"sh":289,"coreHeight":284,"coreAnchor":152.5,"softBottom":3,"anchor":151.5,"footAnchor":153,"cellAnchor":156.5},{"sx":321,"sy":624,"sw":274,"sh":304,"coreHeight":302,"coreAnchor":455,"softBottom":2,"anchor":458,"footAnchor":452.5,"cellAnchor":468.5},{"sx":624,"sy":624,"sw":306,"sh":306,"coreHeight":303,"coreAnchor":776,"softBottom":3,"anchor":777,"footAnchor":781.5,"cellAnchor":782},{"sx":961,"sy":624,"sw":265,"sh":300,"coreHeight":296,"coreAnchor":1093.5,"softBottom":3,"anchor":1093.5,"footAnchor":1094,"cellAnchor":1097}],[{"sx":63,"sy":954,"sw":164,"sh":292,"coreHeight":289,"coreAnchor":151,"softBottom":1,"anchor":145,"footAnchor":150.5,"cellAnchor":156.5},{"sx":358,"sy":956,"sw":166,"sh":290,"coreHeight":287,"coreAnchor":447.5,"softBottom":1,"anchor":441,"footAnchor":447,"cellAnchor":470},{"sx":659,"sy":966,"sw":274,"sh":280,"coreHeight":276,"coreAnchor":756.5,"softBottom":2,"anchor":796,"footAnchor":756,"cellAnchor":780},{"sx":933,"sy":940,"sw":279,"sh":306,"coreHeight":297,"coreAnchor":1071.5,"softBottom":2,"anchor":1072.5,"footAnchor":1066.5,"cellAnchor":1093.5}]],"refHeight":289}},"SPRITE_SPORT_PILOT:ERAWAN":{"sig":[417411,"U2UI9QM3pqbGkwvBV5gdz90h+AypPlJHyMIrPdAAAbIRpREjdXUKZtPIGZp+n7sTOg2gjhNSaszgAAA="],"geometry":{"rows":[[{"sx":64,"sy":20,"sw":202,"sh":286,"coreHeight":284,"coreAnchor":165,"softBottom":1,"anchor":165,"footAnchor":163.5,"cellAnchor":156.5},{"sx":402,"sy":19,"sw":152,"sh":288,"coreHeight":286,"coreAnchor":478,"softBottom":1,"anchor":478,"footAnchor":466,"cellAnchor":470},{"sx":676,"sy":22,"sw":211,"sh":284,"coreHeight":282,"coreAnchor":782,"softBottom":1,"anchor":781.5,"footAnchor":781.5,"cellAnchor":783.5},{"sx":1009,"sy":23,"sw":173,"sh":281,"coreHeight":278,"coreAnchor":1095.5,"softBottom":2,"anchor":1095.5,"footAnchor":1091,"cellAnchor":1097}],[{"sx":60,"sy":336,"sw":204,"sh":282,"coreHeight":278,"coreAnchor":162,"softBottom":2,"anchor":162,"footAnchor":161.5,"cellAnchor":156.5},{"sx":354,"sy":338,"sw":219,"sh":278,"coreHeight":276,"coreAnchor":464,"softBottom":1,"anchor":463.5,"footAnchor":463.5,"cellAnchor":470},{"sx":652,"sy":342,"sw":266,"sh":274,"coreHeight":272,"coreAnchor":785,"softBottom":1,"anchor":785,"footAnchor":767.5,"cellAnchor":783.5},{"sx":986,"sy":337,"sw":212,"sh":281,"coreHeight":279,"coreAnchor":1092.5,"softBottom":1,"anchor":1092,"footAnchor":1092,"cellAnchor":1097}],[{"sx":84,"sy":642,"sw":147,"sh":289,"coreHeight":287,"coreAnchor":157.5,"softBottom":1,"anchor":157.5,"footAnchor":129,"cellAnchor":156.5},{"sx":332,"sy":644,"sw":264,"sh":286,"coreHeight":283,"coreAnchor":464,"softBottom":2,"anchor":464,"footAnchor":410.5,"cellAnchor":470},{"sx":700,"sy":642,"sw":136,"sh":287,"coreHeight":285,"coreAnchor":768,"softBottom":1,"anchor":768,"footAnchor":746.5,"cellAnchor":783.5},{"sx":1020,"sy":637,"sw":148,"sh":222,"coreHeight":220,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1080,"cellAnchor":1097}],[{"sx":78,"sy":968,"sw":198,"sh":274,"coreHeight":271,"coreAnchor":177,"softBottom":2,"anchor":177,"footAnchor":176.5,"cellAnchor":156.5},{"sx":353,"sy":990,"sw":265,"sh":205,"coreHeight":203,"coreAnchor":485.5,"softBottom":1,"anchor":485.5,"footAnchor":562,"cellAnchor":470},{"sx":632,"sy":1139,"sw":308,"sh":93,"coreHeight":91,"coreAnchor":785.5,"softBottom":1,"anchor":786,"footAnchor":753.5,"cellAnchor":783.5},{"sx":990,"sy":944,"sw":212,"sh":300,"coreHeight":298,"coreAnchor":1096,"softBottom":1,"anchor":1096,"footAnchor":1095.5,"cellAnchor":1097}]],"refHeight":278}},"SPRITE_SPECIAL_PILOT:ERAWAN":{"sig":[934983,"ZaVxezeOA2052DbPuCKMmakZGk+OVGzbDOvV6IAAjOlYQJvkAAAAEVyTXIAACvgAEiEPgGqggaAAAA=="],"geometry":{"rows":[[{"sx":52,"sy":20,"sw":199,"sh":284,"coreHeight":281,"coreAnchor":151.5,"softBottom":1,"anchor":151.5,"footAnchor":151,"cellAnchor":156.5},{"sx":314,"sy":8,"sw":308,"sh":296,"coreHeight":291,"coreAnchor":447.5,"softBottom":1,"anchor":468,"footAnchor":458.5,"cellAnchor":467.5},{"sx":622,"sy":2,"sw":318,"sh":302,"coreHeight":293,"coreAnchor":780.5,"softBottom":2,"anchor":781,"footAnchor":764.5,"cellAnchor":781},{"sx":953,"sy":24,"sw":286,"sh":279,"coreHeight":277,"coreAnchor":1090.5,"softBottom":1,"anchor":1096,"footAnchor":1092,"cellAnchor":1097}],[{"sx":26,"sy":337,"sw":287,"sh":268,"coreHeight":265,"coreAnchor":151,"softBottom":1,"anchor":169.5,"footAnchor":147,"cellAnchor":156.5},{"sx":313,"sy":356,"sw":308,"sh":268,"coreHeight":240,"coreAnchor":467.5,"softBottom":26,"anchor":467,"footAnchor":436.5,"cellAnchor":467},{"sx":621,"sy":347,"sw":319,"sh":277,"coreHeight":242,"coreAnchor":779.5,"softBottom":19,"anchor":780.5,"footAnchor":769.5,"cellAnchor":780.5},{"sx":976,"sy":361,"sw":278,"sh":243,"coreHeight":240,"coreAnchor":1109,"softBottom":2,"anchor":1115,"footAnchor":1104.5,"cellAnchor":1097}],[{"sx":22,"sy":661,"sw":261,"sh":261,"coreHeight":256,"coreAnchor":151.5,"softBottom":1,"anchor":152.5,"footAnchor":152.5,"cellAnchor":156.5},{"sx":320,"sy":624,"sw":307,"sh":298,"coreHeight":297,"coreAnchor":465.5,"softBottom":1,"anchor":473.5,"footAnchor":461,"cellAnchor":470},{"sx":627,"sy":624,"sw":313,"sh":301,"coreHeight":299,"coreAnchor":781.5,"softBottom":2,"anchor":783.5,"footAnchor":782,"cellAnchor":783.5},{"sx":957,"sy":624,"sw":272,"sh":296,"coreHeight":290,"coreAnchor":1091,"softBottom":2,"anchor":1093,"footAnchor":1094.5,"cellAnchor":1097}],[{"sx":89,"sy":945,"sw":148,"sh":299,"coreHeight":297,"coreAnchor":163.5,"softBottom":1,"anchor":163,"footAnchor":163,"cellAnchor":156.5},{"sx":390,"sy":953,"sw":172,"sh":291,"coreHeight":289,"coreAnchor":476,"softBottom":1,"anchor":476,"footAnchor":475.5,"cellAnchor":470},{"sx":692,"sy":960,"sw":194,"sh":284,"coreHeight":281,"coreAnchor":789,"softBottom":2,"anchor":789,"footAnchor":788.5,"cellAnchor":783.5},{"sx":1004,"sy":944,"sw":198,"sh":300,"coreHeight":298,"coreAnchor":1103.5,"softBottom":1,"anchor":1103,"footAnchor":1103,"cellAnchor":1097}]],"refHeight":297}},"SPRITE_ARMOUR_PILOT:ERAWAN":{"sig":[418751,"CIJmtxEFPcjifrAZomuZJ1a8uWZ0YF+2qRHkA7gAgaBQcLJ7+JDm4q+QrQyi7oHIvCW+rc7cAJPG/AAA"],"geometry":{"rows":[[{"sx":66,"sy":9,"sw":202,"sh":298,"coreHeight":296,"coreAnchor":166.5,"softBottom":1,"anchor":167,"footAnchor":166,"cellAnchor":156.5},{"sx":412,"sy":8,"sw":140,"sh":296,"coreHeight":293,"coreAnchor":481.5,"softBottom":1,"anchor":482,"footAnchor":457.5,"cellAnchor":470},{"sx":695,"sy":12,"sw":205,"sh":295,"coreHeight":293,"coreAnchor":797.5,"softBottom":1,"anchor":797.5,"footAnchor":797,"cellAnchor":783.5},{"sx":1031,"sy":12,"sw":166,"sh":296,"coreHeight":293,"coreAnchor":1113.5,"softBottom":2,"anchor":1114,"footAnchor":1106.5,"cellAnchor":1097}],[{"sx":46,"sy":326,"sw":210,"sh":296,"coreHeight":294,"coreAnchor":152,"softBottom":1,"anchor":151,"footAnchor":151.5,"cellAnchor":156.5},{"sx":355,"sy":326,"sw":229,"sh":296,"coreHeight":294,"coreAnchor":470,"softBottom":1,"anchor":469.5,"footAnchor":469.5,"cellAnchor":470},{"sx":663,"sy":326,"sw":253,"sh":296,"coreHeight":294,"coreAnchor":789.5,"softBottom":1,"anchor":789.5,"footAnchor":775.5,"cellAnchor":783.5},{"sx":984,"sy":326,"sw":221,"sh":296,"coreHeight":294,"coreAnchor":1095.5,"softBottom":1,"anchor":1094.5,"footAnchor":1095,"cellAnchor":1097}],[{"sx":72,"sy":636,"sw":142,"sh":301,"coreHeight":298,"coreAnchor":143.5,"softBottom":1,"anchor":143,"footAnchor":116.5,"cellAnchor":156.5},{"sx":340,"sy":637,"sw":264,"sh":301,"coreHeight":299,"coreAnchor":472,"softBottom":1,"anchor":472,"footAnchor":412,"cellAnchor":470},{"sx":688,"sy":635,"sw":155,"sh":303,"coreHeight":300,"coreAnchor":766,"softBottom":1,"anchor":765.5,"footAnchor":748.5,"cellAnchor":783.5},{"sx":1001,"sy":624,"sw":183,"sh":244,"coreHeight":243,"coreAnchor":1092,"softBottom":1,"anchor":1092.5,"footAnchor":1081,"cellAnchor":1097}],[{"sx":49,"sy":964,"sw":201,"sh":280,"coreHeight":278,"coreAnchor":149.5,"softBottom":1,"anchor":149.5,"footAnchor":158.5,"cellAnchor":156.5},{"sx":318,"sy":1008,"sw":268,"sh":187,"coreHeight":185,"coreAnchor":451.5,"softBottom":1,"anchor":452,"footAnchor":555.5,"cellAnchor":470},{"sx":628,"sy":1150,"sw":299,"sh":91,"coreHeight":87,"coreAnchor":777.5,"softBottom":2,"anchor":777.5,"footAnchor":815.5,"cellAnchor":783.5},{"sx":1001,"sy":944,"sw":193,"sh":304,"coreHeight":301,"coreAnchor":1097,"softBottom":1,"anchor":1097.5,"footAnchor":1096.5,"cellAnchor":1097}]],"refHeight":294}},"SPRITE_ARMOUR_SPECIAL_PILOT:ERAWAN":{"sig":[935263,"Q5ywABIgAAazRa4AAAYkGS0WvdGEgAAAAAAr4BTgAAW0ACk9gjDV+ragRZyV2TtUDhxg7Gkyu24AAA=="],"geometry":{"rows":[[{"sx":51,"sy":12,"sw":213,"sh":293,"coreHeight":291,"coreAnchor":158.5,"softBottom":1,"anchor":157.5,"footAnchor":158,"cellAnchor":156.5},{"sx":330,"sy":24,"sw":250,"sh":278,"coreHeight":276,"coreAnchor":462.5,"softBottom":1,"anchor":455,"footAnchor":462,"cellAnchor":470},{"sx":627,"sy":9,"sw":313,"sh":293,"coreHeight":286,"coreAnchor":790,"softBottom":1,"anchor":783.5,"footAnchor":769,"cellAnchor":783.5},{"sx":940,"sy":18,"sw":265,"sh":283,"coreHeight":280,"coreAnchor":1089.5,"softBottom":1,"anchor":1072.5,"footAnchor":1089,"cellAnchor":1097}],[{"sx":41,"sy":336,"sw":220,"sh":267,"coreHeight":264,"coreAnchor":151.5,"softBottom":1,"anchor":151,"footAnchor":151,"cellAnchor":156.5},{"sx":331,"sy":316,"sw":295,"sh":284,"coreHeight":275,"coreAnchor":472.5,"softBottom":2,"anchor":478.5,"footAnchor":459.5,"cellAnchor":469.5},{"sx":626,"sy":332,"sw":314,"sh":292,"coreHeight":257,"coreAnchor":776,"softBottom":18,"anchor":783,"footAnchor":774.5,"cellAnchor":783},{"sx":940,"sy":348,"sw":301,"sh":257,"coreHeight":254,"coreAnchor":1090,"softBottom":2,"anchor":1090.5,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":23,"sy":661,"sw":267,"sh":271,"coreHeight":254,"coreAnchor":157.5,"softBottom":2,"anchor":156.5,"footAnchor":153.5,"cellAnchor":156.5},{"sx":322,"sy":629,"sw":302,"sh":303,"coreHeight":297,"coreAnchor":468.5,"softBottom":2,"anchor":473,"footAnchor":469.5,"cellAnchor":468.5},{"sx":624,"sy":624,"sw":316,"sh":311,"coreHeight":309,"coreAnchor":781.5,"softBottom":2,"anchor":782,"footAnchor":786,"cellAnchor":782},{"sx":954,"sy":627,"sw":276,"sh":307,"coreHeight":298,"coreAnchor":1091.5,"softBottom":1,"anchor":1092,"footAnchor":1093.5,"cellAnchor":1097}],[{"sx":81,"sy":951,"sw":179,"sh":296,"coreHeight":294,"coreAnchor":171.5,"softBottom":1,"anchor":170.5,"footAnchor":171,"cellAnchor":156.5},{"sx":375,"sy":956,"sw":187,"sh":292,"coreHeight":289,"coreAnchor":469,"softBottom":2,"anchor":468.5,"footAnchor":468.5,"cellAnchor":470},{"sx":683,"sy":958,"sw":257,"sh":289,"coreHeight":287,"coreAnchor":778,"softBottom":1,"anchor":811.5,"footAnchor":777.5,"cellAnchor":783.5},{"sx":940,"sy":947,"sw":293,"sh":301,"coreHeight":297,"coreAnchor":1090,"softBottom":2,"anchor":1086.5,"footAnchor":1092,"cellAnchor":1097}]],"refHeight":294}},"SPRITE_SPORT_PILOT:HACHIMAN":{"sig":[428655,"W5qI4rap6Lq6GidXU1yCLNifa5PAc1mTQ0e3NgkOgABEtGIp/dluqInfY7oimi41NAcO7BqVgos0AAAA"],"geometry":{"rows":[[{"sx":44,"sy":25,"sw":209,"sh":283,"coreHeight":281,"coreAnchor":149,"softBottom":1,"anchor":148.5,"footAnchor":148.5,"cellAnchor":152},{"sx":374,"sy":19,"sw":146,"sh":291,"coreHeight":288,"coreAnchor":447,"softBottom":2,"anchor":447,"footAnchor":454,"cellAnchor":456.5},{"sx":672,"sy":21,"sw":180,"sh":288,"coreHeight":286,"coreAnchor":762,"softBottom":1,"anchor":762,"footAnchor":765,"cellAnchor":761},{"sx":967,"sy":23,"sw":179,"sh":285,"coreHeight":282,"coreAnchor":1056.5,"softBottom":2,"anchor":1056.5,"footAnchor":1057.5,"cellAnchor":1065.5}],[{"sx":58,"sy":346,"sw":194,"sh":286,"coreHeight":283,"coreAnchor":155.5,"softBottom":1,"anchor":155,"footAnchor":155,"cellAnchor":152},{"sx":350,"sy":349,"sw":208,"sh":283,"coreHeight":280,"coreAnchor":454,"softBottom":2,"anchor":454,"footAnchor":453.5,"cellAnchor":456.5},{"sx":646,"sy":349,"sw":247,"sh":283,"coreHeight":281,"coreAnchor":769.5,"softBottom":1,"anchor":769.5,"footAnchor":753,"cellAnchor":761},{"sx":966,"sy":347,"sw":201,"sh":285,"coreHeight":283,"coreAnchor":1066.5,"softBottom":1,"anchor":1066.5,"footAnchor":1066,"cellAnchor":1065.5}],[{"sx":68,"sy":660,"sw":162,"sh":295,"coreHeight":292,"coreAnchor":149,"softBottom":1,"anchor":149,"footAnchor":126,"cellAnchor":152},{"sx":333,"sy":661,"sw":252,"sh":296,"coreHeight":294,"coreAnchor":459,"softBottom":1,"anchor":459,"footAnchor":384.5,"cellAnchor":456.5},{"sx":671,"sy":668,"sw":132,"sh":286,"coreHeight":282,"coreAnchor":737,"softBottom":2,"anchor":737,"footAnchor":734.5,"cellAnchor":761},{"sx":980,"sy":655,"sw":152,"sh":191,"coreHeight":189,"coreAnchor":1056,"softBottom":1,"anchor":1056,"footAnchor":1055,"cellAnchor":1065.5}],[{"sx":64,"sy":999,"sw":205,"sh":279,"coreHeight":277,"coreAnchor":167,"softBottom":1,"anchor":166.5,"footAnchor":187.5,"cellAnchor":152},{"sx":320,"sy":1038,"sw":262,"sh":185,"coreHeight":182,"coreAnchor":451,"softBottom":1,"anchor":451,"footAnchor":535.5,"cellAnchor":456.5},{"sx":612,"sy":1188,"sw":292,"sh":70,"coreHeight":66,"coreAnchor":757.5,"softBottom":1,"anchor":758,"footAnchor":711,"cellAnchor":761},{"sx":976,"sy":972,"sw":194,"sh":308,"coreHeight":304,"coreAnchor":1073,"softBottom":2,"anchor":1073,"footAnchor":1072.5,"cellAnchor":1065.5}]],"refHeight":283}},"SPRITE_SPECIAL_PILOT:HACHIMAN":{"sig":[872095,"JcToBk9VP+31+xwmnOUiS6sN5iKJVPYZwW8AvUQbiYAAH8AAAABxAAIwADC2ALiYnElT4ThxtAAAAA=="],"geometry":{"rows":[[{"sx":42,"sy":27,"sw":206,"sh":282,"coreHeight":280,"coreAnchor":149,"softBottom":1,"anchor":145,"footAnchor":148.5,"cellAnchor":152},{"sx":330,"sy":24,"sw":279,"sh":284,"coreHeight":281,"coreAnchor":442.5,"softBottom":2,"anchor":469.5,"footAnchor":451,"cellAnchor":456.5},{"sx":609,"sy":16,"sw":294,"sh":290,"coreHeight":277,"coreAnchor":766,"softBottom":1,"anchor":756,"footAnchor":735.5,"cellAnchor":761},{"sx":949,"sy":22,"sw":204,"sh":284,"coreHeight":282,"coreAnchor":1057.5,"softBottom":1,"anchor":1051,"footAnchor":1059.5,"cellAnchor":1065.5}],[{"sx":28,"sy":350,"sw":253,"sh":284,"coreHeight":282,"coreAnchor":154.5,"softBottom":1,"anchor":154.5,"footAnchor":152,"cellAnchor":152},{"sx":309,"sy":336,"sw":292,"sh":299,"coreHeight":292,"coreAnchor":446.5,"softBottom":1,"anchor":455,"footAnchor":444,"cellAnchor":452.5},{"sx":601,"sy":348,"sw":304,"sh":298,"coreHeight":284,"coreAnchor":750.5,"softBottom":13,"anchor":753,"footAnchor":731,"cellAnchor":757},{"sx":926,"sy":356,"sw":264,"sh":278,"coreHeight":274,"coreAnchor":1058.5,"softBottom":2,"anchor":1058,"footAnchor":1038,"cellAnchor":1065.5}],[{"sx":42,"sy":673,"sw":260,"sh":259,"coreHeight":257,"coreAnchor":152.5,"softBottom":1,"anchor":172,"footAnchor":152.5,"cellAnchor":151},{"sx":302,"sy":672,"sw":306,"sh":260,"coreHeight":256,"coreAnchor":452.5,"softBottom":2,"anchor":455,"footAnchor":432,"cellAnchor":455},{"sx":608,"sy":646,"sw":296,"sh":288,"coreHeight":282,"coreAnchor":755,"softBottom":2,"anchor":756,"footAnchor":728.5,"cellAnchor":760.5},{"sx":922,"sy":661,"sw":249,"sh":272,"coreHeight":262,"coreAnchor":1050,"softBottom":1,"anchor":1046.5,"footAnchor":1054,"cellAnchor":1065.5}],[{"sx":42,"sy":1016,"sw":193,"sh":256,"coreHeight":253,"coreAnchor":138.5,"softBottom":2,"anchor":138.5,"footAnchor":149.5,"cellAnchor":152},{"sx":348,"sy":985,"sw":258,"sh":289,"coreHeight":287,"coreAnchor":455,"softBottom":1,"anchor":477,"footAnchor":454.5,"cellAnchor":455},{"sx":606,"sy":941,"sw":294,"sh":340,"coreHeight":333,"coreAnchor":745.5,"softBottom":6,"anchor":753,"footAnchor":746,"cellAnchor":759.5},{"sx":950,"sy":971,"sw":213,"sh":306,"coreHeight":304,"coreAnchor":1057,"softBottom":1,"anchor":1056.5,"footAnchor":1068.5,"cellAnchor":1065.5}]],"refHeight":291.84}},"SPRITE_ARMOUR_PILOT:HACHIMAN":{"sig":[546639,"BJ+pSOuJZDeBrUUC9NM+HPJQ42UYGAiBtVBAAAph8bcLbb4vPBrobrGLAfNaEsx8Jh76AAbhxB4n4AAA"],"geometry":{"rows":[[{"sx":70,"sy":19,"sw":200,"sh":292,"coreHeight":290,"coreAnchor":169.5,"softBottom":1,"anchor":170,"footAnchor":162,"cellAnchor":156.5},{"sx":386,"sy":16,"sw":194,"sh":291,"coreHeight":288,"coreAnchor":483,"softBottom":1,"anchor":483,"footAnchor":462,"cellAnchor":470},{"sx":688,"sy":19,"sw":203,"sh":291,"coreHeight":286,"coreAnchor":789.5,"softBottom":2,"anchor":789.5,"footAnchor":785,"cellAnchor":783.5},{"sx":1036,"sy":17,"sw":170,"sh":292,"coreHeight":288,"coreAnchor":1121,"softBottom":1,"anchor":1121,"footAnchor":1094.5,"cellAnchor":1097}],[{"sx":52,"sy":321,"sw":221,"sh":300,"coreHeight":295,"coreAnchor":162.5,"softBottom":1,"anchor":162.5,"footAnchor":165,"cellAnchor":156.5},{"sx":352,"sy":320,"sw":226,"sh":301,"coreHeight":296,"coreAnchor":465,"softBottom":1,"anchor":465,"footAnchor":469.5,"cellAnchor":470},{"sx":658,"sy":323,"sw":258,"sh":298,"coreHeight":293,"coreAnchor":787,"softBottom":1,"anchor":787,"footAnchor":783,"cellAnchor":783.5},{"sx":989,"sy":321,"sw":224,"sh":300,"coreHeight":296,"coreAnchor":1101.5,"softBottom":1,"anchor":1101,"footAnchor":1101,"cellAnchor":1097}],[{"sx":48,"sy":633,"sw":169,"sh":305,"coreHeight":301,"coreAnchor":133,"softBottom":1,"anchor":132.5,"footAnchor":119.5,"cellAnchor":156.5},{"sx":330,"sy":636,"sw":265,"sh":302,"coreHeight":298,"coreAnchor":462.5,"softBottom":1,"anchor":462.5,"footAnchor":400.5,"cellAnchor":470},{"sx":670,"sy":634,"sw":176,"sh":305,"coreHeight":302,"coreAnchor":757.5,"softBottom":1,"anchor":758,"footAnchor":767.5,"cellAnchor":783.5},{"sx":966,"sy":631,"sw":258,"sh":218,"coreHeight":216,"coreAnchor":1095.5,"softBottom":1,"anchor":1095,"footAnchor":1086.5,"cellAnchor":1097}],[{"sx":36,"sy":966,"sw":218,"sh":282,"coreHeight":277,"coreAnchor":145,"softBottom":1,"anchor":145,"footAnchor":183,"cellAnchor":156.5},{"sx":326,"sy":997,"sw":301,"sh":211,"coreHeight":209,"coreAnchor":464.5,"softBottom":1,"anchor":476.5,"footAnchor":557,"cellAnchor":470},{"sx":627,"sy":1143,"sw":318,"sh":85,"coreHeight":82,"coreAnchor":786,"softBottom":2,"anchor":786,"footAnchor":755,"cellAnchor":786},{"sx":945,"sy":943,"sw":273,"sh":303,"coreHeight":299,"coreAnchor":1097.5,"softBottom":1,"anchor":1081.5,"footAnchor":1110.5,"cellAnchor":1099.5}]],"refHeight":295}},"SPRITE_ARMOUR_SPECIAL_PILOT:HACHIMAN":{"sig":[960947,"4IqK7jkmxRo8clqhhbPibpE/G64pIjEgAGnE2omcABIYAAAAAHyAAAABtAAAAEaMiI2AhsBH4AAAAAA="],"geometry":{"rows":[[{"sx":39,"sy":10,"sw":273,"sh":294,"coreHeight":288,"coreAnchor":155,"softBottom":2,"anchor":175.5,"footAnchor":165,"cellAnchor":156},{"sx":312,"sy":13,"sw":305,"sh":291,"coreHeight":287,"coreAnchor":464.5,"softBottom":2,"anchor":464.5,"footAnchor":453,"cellAnchor":464.5},{"sx":617,"sy":16,"sw":323,"sh":288,"coreHeight":277,"coreAnchor":777.5,"softBottom":2,"anchor":778.5,"footAnchor":723,"cellAnchor":778.5},{"sx":940,"sy":50,"sw":311,"sh":254,"coreHeight":244,"coreAnchor":1100.5,"softBottom":2,"anchor":1095.5,"footAnchor":1053,"cellAnchor":1097}],[{"sx":23,"sy":320,"sw":263,"sh":274,"coreHeight":269,"coreAnchor":142,"softBottom":1,"anchor":154.5,"footAnchor":152,"cellAnchor":143},{"sx":286,"sy":358,"sw":330,"sh":235,"coreHeight":233,"coreAnchor":451,"softBottom":1,"anchor":451,"footAnchor":458,"cellAnchor":451},{"sx":616,"sy":314,"sw":317,"sh":285,"coreHeight":280,"coreAnchor":770.5,"softBottom":3,"anchor":774.5,"footAnchor":806.5,"cellAnchor":778},{"sx":946,"sy":339,"sw":297,"sh":259,"coreHeight":233,"coreAnchor":1090,"softBottom":3,"anchor":1094.5,"footAnchor":1086.5,"cellAnchor":1097}],[{"sx":7,"sy":621,"sw":284,"sh":302,"coreHeight":296,"coreAnchor":134.5,"softBottom":1,"anchor":149,"footAnchor":147,"cellAnchor":145.5},{"sx":291,"sy":617,"sw":296,"sh":310,"coreHeight":298,"coreAnchor":428.5,"softBottom":7,"anchor":439,"footAnchor":431,"cellAnchor":439},{"sx":587,"sy":617,"sw":353,"sh":310,"coreHeight":310,"coreAnchor":763.5,"softBottom":0,"anchor":763.5,"footAnchor":750,"cellAnchor":763.5},{"sx":940,"sy":617,"sw":301,"sh":307,"coreHeight":291,"coreAnchor":1097,"softBottom":2,"anchor":1090.5,"footAnchor":1066.5,"cellAnchor":1097}],[{"sx":71,"sy":940,"sw":199,"sh":308,"coreHeight":302,"coreAnchor":171,"softBottom":1,"anchor":170.5,"footAnchor":173.5,"cellAnchor":156.5},{"sx":316,"sy":927,"sw":242,"sh":321,"coreHeight":319,"coreAnchor":437,"softBottom":2,"anchor":437,"footAnchor":456,"cellAnchor":470},{"sx":660,"sy":952,"sw":220,"sh":295,"coreHeight":293,"coreAnchor":770.5,"softBottom":1,"anchor":770,"footAnchor":770,"cellAnchor":783.5},{"sx":966,"sy":949,"sw":226,"sh":299,"coreHeight":296,"coreAnchor":1079.5,"softBottom":2,"anchor":1079,"footAnchor":1079,"cellAnchor":1097}]],"refHeight":302}},"SPRITE_SPORT_PILOT:HAETAE":{"sig":[381311,"e1cUR08KpiC+3cg3Zu0kTei/MvrgAZGwp6wYneoAAVsZ5cxydwrcaJU90xVJXC4PqPBFeDB5Qzn1KAAA"],"geometry":{"rows":[[{"sx":84,"sy":21,"sw":166,"sh":291,"coreHeight":288,"coreAnchor":166.5,"softBottom":1,"anchor":167,"footAnchor":166,"cellAnchor":156.5},{"sx":400,"sy":21,"sw":140,"sh":292,"coreHeight":288,"coreAnchor":470,"softBottom":2,"anchor":470,"footAnchor":470,"cellAnchor":470},{"sx":702,"sy":22,"sw":154,"sh":289,"coreHeight":287,"coreAnchor":778.5,"softBottom":1,"anchor":779,"footAnchor":778.5,"cellAnchor":783.5},{"sx":1002,"sy":22,"sw":205,"sh":290,"coreHeight":286,"coreAnchor":1104.5,"softBottom":1,"anchor":1104.5,"footAnchor":1106,"cellAnchor":1097}],[{"sx":66,"sy":337,"sw":184,"sh":288,"coreHeight":285,"coreAnchor":158,"softBottom":1,"anchor":158,"footAnchor":157.5,"cellAnchor":156.5},{"sx":362,"sy":337,"sw":194,"sh":287,"coreHeight":284,"coreAnchor":459.5,"softBottom":1,"anchor":459,"footAnchor":459,"cellAnchor":470},{"sx":661,"sy":338,"sw":239,"sh":287,"coreHeight":284,"coreAnchor":780.5,"softBottom":1,"anchor":780.5,"footAnchor":768.5,"cellAnchor":783.5},{"sx":989,"sy":337,"sw":202,"sh":288,"coreHeight":284,"coreAnchor":1090,"softBottom":1,"anchor":1090,"footAnchor":1089.5,"cellAnchor":1097}],[{"sx":93,"sy":642,"sw":128,"sh":298,"coreHeight":295,"coreAnchor":157,"softBottom":0,"anchor":157,"footAnchor":127,"cellAnchor":156.5},{"sx":371,"sy":644,"sw":223,"sh":296,"coreHeight":294,"coreAnchor":482,"softBottom":0,"anchor":482.5,"footAnchor":399.5,"cellAnchor":470},{"sx":719,"sy":642,"sw":125,"sh":298,"coreHeight":295,"coreAnchor":781,"softBottom":2,"anchor":781.5,"footAnchor":780.5,"cellAnchor":783.5},{"sx":1023,"sy":640,"sw":129,"sh":220,"coreHeight":214,"coreAnchor":1087.5,"softBottom":2,"anchor":1087.5,"footAnchor":1074,"cellAnchor":1097}],[{"sx":58,"sy":973,"sw":206,"sh":271,"coreHeight":268,"coreAnchor":160.5,"softBottom":1,"anchor":161,"footAnchor":166.5,"cellAnchor":156.5},{"sx":338,"sy":994,"sw":264,"sh":198,"coreHeight":193,"coreAnchor":470.5,"softBottom":2,"anchor":470,"footAnchor":535.5,"cellAnchor":470},{"sx":636,"sy":1163,"sw":293,"sh":71,"coreHeight":68,"coreAnchor":783,"softBottom":2,"anchor":782.5,"footAnchor":763.5,"cellAnchor":783.5},{"sx":1009,"sy":940,"sw":197,"sh":306,"coreHeight":302,"coreAnchor":1107.5,"softBottom":2,"anchor":1107.5,"footAnchor":1107,"cellAnchor":1097}]],"refHeight":285}},"SPRITE_SPECIAL_PILOT:HAETAE":{"sig":[705735,"xhdHr8AgXtMoPAAujALI5L+4ACKeAFJnfigPZsBEjOqrH2K4wWmqT6POl9/y3BqLoy1jMRn9oK8xVGAA"],"geometry":{"rows":[[{"sx":54,"sy":15,"sw":196,"sh":275,"coreHeight":272,"coreAnchor":153,"softBottom":1,"anchor":152,"footAnchor":152.5,"cellAnchor":156.5},{"sx":367,"sy":15,"sw":201,"sh":275,"coreHeight":272,"coreAnchor":469,"softBottom":1,"anchor":467.5,"footAnchor":468.5,"cellAnchor":470},{"sx":652,"sy":22,"sw":245,"sh":268,"coreHeight":265,"coreAnchor":771.5,"softBottom":1,"anchor":774.5,"footAnchor":761.5,"cellAnchor":783.5},{"sx":955,"sy":2,"sw":292,"sh":288,"coreHeight":280,"coreAnchor":1098,"softBottom":1,"anchor":1101,"footAnchor":1064,"cellAnchor":1097}],[{"sx":42,"sy":334,"sw":208,"sh":269,"coreHeight":266,"coreAnchor":147.5,"softBottom":1,"anchor":146,"footAnchor":147,"cellAnchor":156.5},{"sx":335,"sy":313,"sw":288,"sh":288,"coreHeight":277,"coreAnchor":476,"softBottom":1,"anchor":479,"footAnchor":444.5,"cellAnchor":470},{"sx":677,"sy":334,"sw":212,"sh":268,"coreHeight":266,"coreAnchor":784,"softBottom":1,"anchor":783,"footAnchor":786,"cellAnchor":783.5},{"sx":998,"sy":332,"sw":196,"sh":275,"coreHeight":269,"coreAnchor":1097,"softBottom":5,"anchor":1096,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":33,"sy":658,"sw":240,"sh":263,"coreHeight":255,"coreAnchor":153.5,"softBottom":5,"anchor":153,"footAnchor":150.5,"cellAnchor":156.5},{"sx":342,"sy":634,"sw":253,"sh":280,"coreHeight":275,"coreAnchor":468,"softBottom":1,"anchor":468.5,"footAnchor":467.5,"cellAnchor":470},{"sx":643,"sy":608,"sw":297,"sh":306,"coreHeight":299,"coreAnchor":781.5,"softBottom":1,"anchor":791.5,"footAnchor":780,"cellAnchor":783.5},{"sx":940,"sy":607,"sw":313,"sh":307,"coreHeight":304,"coreAnchor":1095,"softBottom":3,"anchor":1096.5,"footAnchor":1094.5,"cellAnchor":1097}],[{"sx":79,"sy":963,"sw":172,"sh":269,"coreHeight":265,"coreAnchor":165.5,"softBottom":2,"anchor":165,"footAnchor":165,"cellAnchor":156.5},{"sx":387,"sy":963,"sw":175,"sh":269,"coreHeight":266,"coreAnchor":475,"softBottom":2,"anchor":474.5,"footAnchor":474.5,"cellAnchor":470},{"sx":701,"sy":968,"sw":175,"sh":264,"coreHeight":260,"coreAnchor":788.5,"softBottom":2,"anchor":788.5,"footAnchor":788,"cellAnchor":783.5},{"sx":1014,"sy":933,"sw":174,"sh":299,"coreHeight":297,"coreAnchor":1101.5,"softBottom":2,"anchor":1101,"footAnchor":1101,"cellAnchor":1097}]],"refHeight":285.12}},"SPRITE_ARMOUR_PILOT:HAETAE":{"sig":[500271,"M+T49IQ4GI+Tacuoa8DoB04meR58twKCAAQOjIDYamfqD0CK8f5tRxsLfD4QQKOtagFXapAPvoAAAA=="],"geometry":{"rows":[[{"sx":34,"sy":27,"sw":195,"sh":269,"coreHeight":267,"coreAnchor":131,"softBottom":1,"anchor":131.5,"footAnchor":155,"cellAnchor":157.5},{"sx":343,"sy":26,"sw":208,"sh":268,"coreHeight":265,"coreAnchor":447,"softBottom":1,"anchor":447,"footAnchor":472.5,"cellAnchor":472.5},{"sx":665,"sy":25,"sw":214,"sh":267,"coreHeight":265,"coreAnchor":772,"softBottom":1,"anchor":772,"footAnchor":800,"cellAnchor":788},{"sx":980,"sy":26,"sw":218,"sh":268,"coreHeight":265,"coreAnchor":1089.5,"softBottom":1,"anchor":1089,"footAnchor":1112,"cellAnchor":1103.5}],[{"sx":38,"sy":339,"sw":206,"sh":261,"coreHeight":258,"coreAnchor":141,"softBottom":2,"anchor":141,"footAnchor":168.5,"cellAnchor":157.5},{"sx":329,"sy":344,"sw":249,"sh":255,"coreHeight":253,"coreAnchor":453,"softBottom":1,"anchor":453.5,"footAnchor":476,"cellAnchor":472.5},{"sx":645,"sy":343,"sw":290,"sh":256,"coreHeight":248,"coreAnchor":787,"softBottom":2,"anchor":790,"footAnchor":795,"cellAnchor":788},{"sx":988,"sy":339,"sw":202,"sh":260,"coreHeight":258,"coreAnchor":1089.5,"softBottom":1,"anchor":1089,"footAnchor":1110.5,"cellAnchor":1103.5}],[{"sx":38,"sy":643,"sw":194,"sh":265,"coreHeight":263,"coreAnchor":134.5,"softBottom":1,"anchor":135,"footAnchor":145.5,"cellAnchor":157.5},{"sx":333,"sy":648,"sw":277,"sh":261,"coreHeight":259,"coreAnchor":469,"softBottom":1,"anchor":471.5,"footAnchor":431.5,"cellAnchor":472.5},{"sx":662,"sy":648,"sw":190,"sh":260,"coreHeight":257,"coreAnchor":757,"softBottom":2,"anchor":757,"footAnchor":775,"cellAnchor":788},{"sx":969,"sy":638,"sw":219,"sh":292,"coreHeight":193,"coreAnchor":1078.5,"softBottom":97,"anchor":1078.5,"footAnchor":1039,"cellAnchor":1103.5}],[{"sx":41,"sy":980,"sw":227,"sh":241,"coreHeight":238,"coreAnchor":154.5,"softBottom":1,"anchor":154.5,"footAnchor":186.5,"cellAnchor":157.5},{"sx":346,"sy":1017,"sw":249,"sh":149,"coreHeight":147,"coreAnchor":470.5,"softBottom":1,"anchor":470.5,"footAnchor":498.5,"cellAnchor":472.5},{"sx":650,"sy":1086,"sw":278,"sh":115,"coreHeight":111,"coreAnchor":788.5,"softBottom":3,"anchor":789,"footAnchor":859,"cellAnchor":788},{"sx":997,"sy":930,"sw":194,"sh":303,"coreHeight":301,"coreAnchor":1094,"softBottom":2,"anchor":1094,"footAnchor":1112.5,"cellAnchor":1103.5}]],"refHeight":258}},"SPRITE_ARMOUR_SPECIAL_PILOT:HAETAE":{"sig":[914031,"xiyBDL/S/B/CzrtyR0KthgBRBHysGftthiR6S2sqS00AC1ZO770ADvVA74AAEpqWAAAFj+AAIPUAAAAA"],"geometry":{"rows":[[{"sx":26,"sy":14,"sw":200,"sh":281,"coreHeight":270,"coreAnchor":126,"softBottom":1,"anchor":126,"footAnchor":157.5,"cellAnchor":156.5},{"sx":316,"sy":9,"sw":230,"sh":283,"coreHeight":276,"coreAnchor":429.5,"softBottom":2,"anchor":431,"footAnchor":448.5,"cellAnchor":469.5},{"sx":626,"sy":13,"sw":289,"sh":277,"coreHeight":271,"coreAnchor":768,"softBottom":1,"anchor":770.5,"footAnchor":748,"cellAnchor":773.5},{"sx":921,"sy":12,"sw":333,"sh":278,"coreHeight":275,"coreAnchor":1087.5,"softBottom":1,"anchor":1087.5,"footAnchor":1050.5,"cellAnchor":1087.5}],[{"sx":17,"sy":351,"sw":253,"sh":240,"coreHeight":238,"coreAnchor":143,"softBottom":1,"anchor":143.5,"footAnchor":159.5,"cellAnchor":156.5},{"sx":315,"sy":322,"sw":292,"sh":268,"coreHeight":264,"coreAnchor":459,"softBottom":1,"anchor":461,"footAnchor":441,"cellAnchor":465},{"sx":617,"sy":354,"sw":353,"sh":266,"coreHeight":240,"coreAnchor":793.5,"softBottom":18,"anchor":793.5,"footAnchor":798.5,"cellAnchor":793.5},{"sx":970,"sy":317,"sw":248,"sh":276,"coreHeight":270,"coreAnchor":1092.5,"softBottom":1,"anchor":1094,"footAnchor":1120.5,"cellAnchor":1112}],[{"sx":22,"sy":636,"sw":251,"sh":286,"coreHeight":279,"coreAnchor":147.5,"softBottom":2,"anchor":147.5,"footAnchor":147.5,"cellAnchor":155},{"sx":310,"sy":632,"sw":280,"sh":290,"coreHeight":287,"coreAnchor":440,"softBottom":2,"anchor":450,"footAnchor":421.5,"cellAnchor":450},{"sx":590,"sy":620,"sw":344,"sh":310,"coreHeight":305,"coreAnchor":755.5,"softBottom":5,"anchor":762,"footAnchor":753,"cellAnchor":765},{"sx":952,"sy":622,"sw":251,"sh":298,"coreHeight":295,"coreAnchor":1078.5,"softBottom":2,"anchor":1077.5,"footAnchor":1065,"cellAnchor":1097}],[{"sx":42,"sy":965,"sw":189,"sh":275,"coreHeight":272,"coreAnchor":136,"softBottom":1,"anchor":136.5,"footAnchor":165,"cellAnchor":156.5},{"sx":323,"sy":967,"sw":216,"sh":273,"coreHeight":270,"coreAnchor":430.5,"softBottom":2,"anchor":431,"footAnchor":464.5,"cellAnchor":470},{"sx":638,"sy":971,"sw":248,"sh":267,"coreHeight":264,"coreAnchor":761.5,"softBottom":1,"anchor":762,"footAnchor":784.5,"cellAnchor":783.5},{"sx":944,"sy":935,"sw":232,"sh":305,"coreHeight":303,"coreAnchor":1059.5,"softBottom":2,"anchor":1060,"footAnchor":1093,"cellAnchor":1097}]],"refHeight":290.88}},"SPRITE_SPORT_PILOT:HANUMAN":{"sig":[415655,"7uo28YSCPIaKgkL/ZY6EGepeRHtGyTFfsb3Lq4BO8R51uc1QS9FY+xJwF3txz5IG3RN9E0gC9sc/4AAA"],"geometry":{"rows":[[{"sx":58,"sy":25,"sw":192,"sh":277,"coreHeight":275,"coreAnchor":153.5,"softBottom":1,"anchor":154,"footAnchor":153,"cellAnchor":158},{"sx":383,"sy":20,"sw":164,"sh":284,"coreHeight":281,"coreAnchor":465,"softBottom":1,"anchor":465,"footAnchor":463.5,"cellAnchor":473.5},{"sx":705,"sy":20,"sw":153,"sh":286,"coreHeight":283,"coreAnchor":782,"softBottom":2,"anchor":781.5,"footAnchor":784,"cellAnchor":789},{"sx":1005,"sy":20,"sw":189,"sh":286,"coreHeight":283,"coreAnchor":1099,"softBottom":2,"anchor":1099.5,"footAnchor":1098.5,"cellAnchor":1105}],[{"sx":66,"sy":331,"sw":192,"sh":275,"coreHeight":271,"coreAnchor":161.5,"softBottom":2,"anchor":162,"footAnchor":161,"cellAnchor":158},{"sx":350,"sy":334,"sw":227,"sh":272,"coreHeight":268,"coreAnchor":463.5,"softBottom":2,"anchor":463.5,"footAnchor":463,"cellAnchor":473.5},{"sx":653,"sy":334,"sw":263,"sh":272,"coreHeight":269,"coreAnchor":781.5,"softBottom":2,"anchor":784.5,"footAnchor":764.5,"cellAnchor":789},{"sx":1006,"sy":332,"sw":201,"sh":274,"coreHeight":270,"coreAnchor":1106,"softBottom":2,"anchor":1106.5,"footAnchor":1105.5,"cellAnchor":1105}],[{"sx":84,"sy":634,"sw":142,"sh":282,"coreHeight":280,"coreAnchor":155,"softBottom":1,"anchor":155,"footAnchor":129.5,"cellAnchor":158},{"sx":367,"sy":634,"sw":225,"sh":281,"coreHeight":279,"coreAnchor":480,"softBottom":1,"anchor":479.5,"footAnchor":437,"cellAnchor":473.5},{"sx":709,"sy":634,"sw":143,"sh":282,"coreHeight":280,"coreAnchor":780,"softBottom":1,"anchor":780.5,"footAnchor":773.5,"cellAnchor":789},{"sx":1046,"sy":630,"sw":127,"sh":212,"coreHeight":208,"coreAnchor":1109.5,"softBottom":2,"anchor":1109.5,"footAnchor":1092.5,"cellAnchor":1105}],[{"sx":64,"sy":952,"sw":214,"sh":271,"coreHeight":268,"coreAnchor":171,"softBottom":1,"anchor":171,"footAnchor":178,"cellAnchor":158},{"sx":355,"sy":969,"sw":250,"sh":205,"coreHeight":201,"coreAnchor":480,"softBottom":2,"anchor":480,"footAnchor":564.5,"cellAnchor":473.5},{"sx":636,"sy":1137,"sw":301,"sh":71,"coreHeight":69,"coreAnchor":787.5,"softBottom":1,"anchor":786.5,"footAnchor":745,"cellAnchor":789},{"sx":1020,"sy":937,"sw":176,"sh":293,"coreHeight":290,"coreAnchor":1108,"softBottom":2,"anchor":1108,"footAnchor":1107.5,"cellAnchor":1105}]],"refHeight":271.68}},"SPRITE_SPECIAL_PILOT:HANUMAN":{"sig":[827807,"TQQ1pfNIKepHVJV3GFKwjkGqGYsCPadMX4AGpochdT4H9puSJfXDFFtoXWr8qCOE+aPm0DtxYAAAAA=="],"geometry":{"rows":[[{"sx":50,"sy":25,"sw":206,"sh":259,"coreHeight":256,"coreAnchor":153,"softBottom":1,"anchor":153,"footAnchor":152.5,"cellAnchor":156.5},{"sx":344,"sy":28,"sw":263,"sh":256,"coreHeight":254,"coreAnchor":473,"softBottom":1,"anchor":475.5,"footAnchor":449.5,"cellAnchor":470},{"sx":643,"sy":26,"sw":278,"sh":287,"coreHeight":256,"coreAnchor":779.5,"softBottom":30,"anchor":782,"footAnchor":765.5,"cellAnchor":783.5},{"sx":945,"sy":0,"sw":299,"sh":285,"coreHeight":282,"coreAnchor":1102,"softBottom":1,"anchor":1094.5,"footAnchor":988.5,"cellAnchor":1097}],[{"sx":19,"sy":320,"sw":209,"sh":208,"coreHeight":201,"coreAnchor":126.5,"softBottom":2,"anchor":123.5,"footAnchor":120,"cellAnchor":148},{"sx":296,"sy":335,"sw":331,"sh":264,"coreHeight":241,"coreAnchor":454.5,"softBottom":2,"anchor":461.5,"footAnchor":445.5,"cellAnchor":461.5},{"sx":627,"sy":313,"sw":313,"sh":314,"coreHeight":292,"coreAnchor":785,"softBottom":21,"anchor":783.5,"footAnchor":790,"cellAnchor":783.5},{"sx":943,"sy":321,"sw":309,"sh":287,"coreHeight":263,"coreAnchor":1104.5,"softBottom":3,"anchor":1097.5,"footAnchor":1104,"cellAnchor":1097}],[{"sx":39,"sy":675,"sw":233,"sh":247,"coreHeight":244,"coreAnchor":146.5,"softBottom":2,"anchor":155.5,"footAnchor":152.5,"cellAnchor":156.5},{"sx":313,"sy":627,"sw":313,"sh":296,"coreHeight":290,"coreAnchor":451,"softBottom":1,"anchor":469.5,"footAnchor":455.5,"cellAnchor":469.5},{"sx":626,"sy":627,"sw":312,"sh":300,"coreHeight":294,"coreAnchor":780.5,"softBottom":5,"anchor":782,"footAnchor":780,"cellAnchor":783},{"sx":961,"sy":674,"sw":271,"sh":248,"coreHeight":239,"coreAnchor":1098,"softBottom":4,"anchor":1096.5,"footAnchor":1085.5,"cellAnchor":1097}],[{"sx":82,"sy":961,"sw":156,"sh":278,"coreHeight":274,"coreAnchor":159.5,"softBottom":1,"anchor":160,"footAnchor":159,"cellAnchor":156.5},{"sx":376,"sy":968,"sw":181,"sh":271,"coreHeight":268,"coreAnchor":466.5,"softBottom":1,"anchor":466.5,"footAnchor":466,"cellAnchor":470},{"sx":690,"sy":966,"sw":188,"sh":274,"coreHeight":271,"coreAnchor":784,"softBottom":1,"anchor":784,"footAnchor":788.5,"cellAnchor":783.5},{"sx":1012,"sy":951,"sw":176,"sh":289,"coreHeight":287,"coreAnchor":1100,"softBottom":1,"anchor":1100,"footAnchor":1099.5,"cellAnchor":1097}]],"refHeight":275.52}},"SPRITE_ARMOUR_PILOT:HANUMAN":{"sig":[523183,"JJL1O6obPVAPYh1iC5noFnG9JPcbQZQBLoqoiWyn1lU6s130mT+xEN0heGce0CJ0j55A/MNslMWgAAAA"],"geometry":{"rows":[[{"sx":50,"sy":23,"sw":202,"sh":285,"coreHeight":283,"coreAnchor":151.5,"softBottom":1,"anchor":151,"footAnchor":158.5,"cellAnchor":150},{"sx":344,"sy":23,"sw":218,"sh":284,"coreHeight":282,"coreAnchor":453,"softBottom":1,"anchor":453,"footAnchor":449,"cellAnchor":449.5},{"sx":644,"sy":23,"sw":208,"sh":283,"coreHeight":281,"coreAnchor":748,"softBottom":1,"anchor":748,"footAnchor":734.5,"cellAnchor":749},{"sx":943,"sy":22,"sw":205,"sh":283,"coreHeight":280,"coreAnchor":1045,"softBottom":1,"anchor":1045.5,"footAnchor":1036.5,"cellAnchor":1049}],[{"sx":44,"sy":354,"sw":209,"sh":268,"coreHeight":266,"coreAnchor":148.5,"softBottom":1,"anchor":148.5,"footAnchor":155.5,"cellAnchor":150},{"sx":330,"sy":354,"sw":218,"sh":268,"coreHeight":265,"coreAnchor":439,"softBottom":1,"anchor":439,"footAnchor":449,"cellAnchor":449.5},{"sx":615,"sy":356,"sw":240,"sh":265,"coreHeight":263,"coreAnchor":734.5,"softBottom":1,"anchor":735,"footAnchor":728.5,"cellAnchor":749},{"sx":932,"sy":354,"sw":207,"sh":267,"coreHeight":265,"coreAnchor":1035.5,"softBottom":1,"anchor":1035.5,"footAnchor":1040.5,"cellAnchor":1049}],[{"sx":38,"sy":660,"sw":180,"sh":287,"coreHeight":285,"coreAnchor":128,"softBottom":1,"anchor":128,"footAnchor":137,"cellAnchor":150},{"sx":307,"sy":665,"sw":262,"sh":282,"coreHeight":280,"coreAnchor":438,"softBottom":1,"anchor":438,"footAnchor":408,"cellAnchor":449.5},{"sx":650,"sy":666,"sw":166,"sh":281,"coreHeight":279,"coreAnchor":733,"softBottom":1,"anchor":733,"footAnchor":748,"cellAnchor":749},{"sx":938,"sy":654,"sw":176,"sh":313,"coreHeight":313,"coreAnchor":1025.5,"softBottom":0,"anchor":1026,"footAnchor":1064.5,"cellAnchor":1049}],[{"sx":32,"sy":1003,"sw":237,"sh":263,"coreHeight":261,"coreAnchor":149.5,"softBottom":1,"anchor":150.5,"footAnchor":177,"cellAnchor":148},{"sx":296,"sy":1029,"sw":284,"sh":192,"coreHeight":189,"coreAnchor":425.5,"softBottom":1,"anchor":438,"footAnchor":488,"cellAnchor":438},{"sx":580,"sy":1162,"sw":316,"sh":83,"coreHeight":81,"coreAnchor":737.5,"softBottom":1,"anchor":738,"footAnchor":694,"cellAnchor":739.5},{"sx":918,"sy":967,"sw":228,"sh":309,"coreHeight":308,"coreAnchor":1031.5,"softBottom":1,"anchor":1032,"footAnchor":1050.5,"cellAnchor":1049}]],"refHeight":270.71999999999997}},"SPRITE_ARMOUR_SPECIAL_PILOT:HANUMAN":{"sig":[870463,"VMTh2tNAUHbhmBq5NyuM90rZbjJWp6zq7B1AACI6hgu1zMB2neI0xzoi4AniC0gD4FAohTADiXhgAAAA"],"geometry":{"rows":[[{"sx":17,"sy":18,"sw":240,"sh":284,"coreHeight":280,"coreAnchor":137,"softBottom":1,"anchor":137,"footAnchor":162.5,"cellAnchor":156.5},{"sx":318,"sy":56,"sw":303,"sh":236,"coreHeight":231,"coreAnchor":466.5,"softBottom":1,"anchor":469.5,"footAnchor":466,"cellAnchor":470},{"sx":628,"sy":10,"sw":311,"sh":284,"coreHeight":278,"coreAnchor":780,"softBottom":1,"anchor":783.5,"footAnchor":773,"cellAnchor":783.5},{"sx":950,"sy":50,"sw":304,"sh":239,"coreHeight":232,"coreAnchor":1101,"softBottom":3,"anchor":1102,"footAnchor":1068,"cellAnchor":1097}],[{"sx":6,"sy":379,"sw":263,"sh":219,"coreHeight":214,"coreAnchor":132.5,"softBottom":2,"anchor":137.5,"footAnchor":145.5,"cellAnchor":156.5},{"sx":329,"sy":318,"sw":290,"sh":285,"coreHeight":246,"coreAnchor":472,"softBottom":35,"anchor":474,"footAnchor":364,"cellAnchor":470},{"sx":627,"sy":343,"sw":313,"sh":258,"coreHeight":239,"coreAnchor":783.5,"softBottom":2,"anchor":783.5,"footAnchor":786,"cellAnchor":783.5},{"sx":949,"sy":406,"sw":298,"sh":188,"coreHeight":185,"coreAnchor":1095,"softBottom":1,"anchor":1098,"footAnchor":1086,"cellAnchor":1097}],[{"sx":18,"sy":660,"sw":274,"sh":267,"coreHeight":263,"coreAnchor":153.5,"softBottom":1,"anchor":155,"footAnchor":164.5,"cellAnchor":156.5},{"sx":319,"sy":625,"sw":284,"sh":301,"coreHeight":297,"coreAnchor":461.5,"softBottom":1,"anchor":461,"footAnchor":476.5,"cellAnchor":470},{"sx":629,"sy":625,"sw":311,"sh":303,"coreHeight":301,"coreAnchor":784,"softBottom":1,"anchor":784.5,"footAnchor":775.5,"cellAnchor":783.5},{"sx":960,"sy":647,"sw":275,"sh":279,"coreHeight":262,"coreAnchor":1093.5,"softBottom":1,"anchor":1097.5,"footAnchor":1100,"cellAnchor":1097}],[{"sx":43,"sy":963,"sw":210,"sh":282,"coreHeight":276,"coreAnchor":148,"softBottom":2,"anchor":148,"footAnchor":165.5,"cellAnchor":156.5},{"sx":356,"sy":964,"sw":204,"sh":280,"coreHeight":277,"coreAnchor":459,"softBottom":1,"anchor":458,"footAnchor":471.5,"cellAnchor":470},{"sx":670,"sy":966,"sw":201,"sh":278,"coreHeight":275,"coreAnchor":770.5,"softBottom":1,"anchor":770.5,"footAnchor":783,"cellAnchor":783.5},{"sx":970,"sy":940,"sw":220,"sh":306,"coreHeight":304,"coreAnchor":1080.5,"softBottom":2,"anchor":1080,"footAnchor":1102.5,"cellAnchor":1097}]],"refHeight":291.84}},"SPRITE_SPORT_PILOT:HOTEI":{"sig":[435291,"p9+ysgAg07t6STABtN9KDFiNL+HAEeZ6hu+N9nTFmwAA+hEZ+uNXOfUELsM3mxYiXj0c9QABZfiAAAA="],"geometry":{"rows":[[{"sx":71,"sy":8,"sw":186,"sh":306,"coreHeight":302,"coreAnchor":163.5,"softBottom":2,"anchor":164,"footAnchor":166.5,"cellAnchor":156.5},{"sx":425,"sy":8,"sw":97,"sh":306,"coreHeight":302,"coreAnchor":473,"softBottom":2,"anchor":473.5,"footAnchor":468.5,"cellAnchor":470},{"sx":702,"sy":8,"sw":193,"sh":306,"coreHeight":303,"coreAnchor":798.5,"softBottom":1,"anchor":798.5,"footAnchor":798,"cellAnchor":783.5},{"sx":996,"sy":8,"sw":188,"sh":306,"coreHeight":304,"coreAnchor":1090.5,"softBottom":0,"anchor":1090,"footAnchor":1093,"cellAnchor":1097}],[{"sx":51,"sy":324,"sw":197,"sh":298,"coreHeight":296,"coreAnchor":149,"softBottom":1,"anchor":149.5,"footAnchor":148.5,"cellAnchor":156.5},{"sx":358,"sy":326,"sw":204,"sh":296,"coreHeight":293,"coreAnchor":460,"softBottom":1,"anchor":460,"footAnchor":459.5,"cellAnchor":470},{"sx":663,"sy":330,"sw":258,"sh":294,"coreHeight":291,"coreAnchor":791.5,"softBottom":1,"anchor":792,"footAnchor":766.5,"cellAnchor":783.5},{"sx":995,"sy":314,"sw":199,"sh":308,"coreHeight":296,"coreAnchor":1095,"softBottom":1,"anchor":1094.5,"footAnchor":1094.5,"cellAnchor":1097}],[{"sx":85,"sy":633,"sw":156,"sh":307,"coreHeight":303,"coreAnchor":163,"softBottom":2,"anchor":163,"footAnchor":133,"cellAnchor":156.5},{"sx":344,"sy":637,"sw":258,"sh":299,"coreHeight":295,"coreAnchor":473,"softBottom":2,"anchor":473,"footAnchor":441,"cellAnchor":470},{"sx":704,"sy":632,"sw":136,"sh":305,"coreHeight":302,"coreAnchor":772,"softBottom":1,"anchor":772,"footAnchor":759.5,"cellAnchor":783.5},{"sx":986,"sy":630,"sw":229,"sh":237,"coreHeight":233,"coreAnchor":1100.5,"softBottom":3,"anchor":1100.5,"footAnchor":1081,"cellAnchor":1097}],[{"sx":50,"sy":965,"sw":234,"sh":281,"coreHeight":277,"coreAnchor":167.5,"softBottom":2,"anchor":167,"footAnchor":183,"cellAnchor":156.5},{"sx":321,"sy":975,"sw":286,"sh":200,"coreHeight":198,"coreAnchor":464,"softBottom":1,"anchor":464,"footAnchor":540,"cellAnchor":470},{"sx":637,"sy":1102,"sw":299,"sh":80,"coreHeight":77,"coreAnchor":786.5,"softBottom":1,"anchor":786.5,"footAnchor":758,"cellAnchor":783.5},{"sx":1005,"sy":942,"sw":201,"sh":306,"coreHeight":303,"coreAnchor":1105.5,"softBottom":1,"anchor":1105.5,"footAnchor":1105,"cellAnchor":1097}]],"refHeight":296}},"SPRITE_SPECIAL_PILOT:HOTEI":{"sig":[806499,"Md6zzXwu4QvgO22ECKBIwKG/ZI+8FPfgAAvAADss3AAHEoAnZgt4oagLoAAUlQAvQ7rgg4VAFfUAAAA="],"geometry":{"rows":[[{"sx":53,"sy":26,"sw":204,"sh":279,"coreHeight":276,"coreAnchor":154.5,"softBottom":1,"anchor":155,"footAnchor":155,"cellAnchor":156.5},{"sx":343,"sy":13,"sw":262,"sh":300,"coreHeight":296,"coreAnchor":471,"softBottom":0,"anchor":474,"footAnchor":455,"cellAnchor":470},{"sx":631,"sy":12,"sw":309,"sh":292,"coreHeight":281,"coreAnchor":787,"softBottom":1,"anchor":785.5,"footAnchor":751.5,"cellAnchor":783.5},{"sx":940,"sy":25,"sw":263,"sh":279,"coreHeight":276,"coreAnchor":1093.5,"softBottom":1,"anchor":1071.5,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":40,"sy":332,"sw":218,"sh":287,"coreHeight":284,"coreAnchor":153,"softBottom":1,"anchor":149,"footAnchor":151.5,"cellAnchor":156.5},{"sx":329,"sy":313,"sw":289,"sh":306,"coreHeight":304,"coreAnchor":454.5,"softBottom":2,"anchor":473.5,"footAnchor":465,"cellAnchor":465.5},{"sx":618,"sy":381,"sw":323,"sh":244,"coreHeight":242,"coreAnchor":779.5,"softBottom":0,"anchor":779.5,"footAnchor":775.5,"cellAnchor":779.5},{"sx":941,"sy":336,"sw":267,"sh":283,"coreHeight":280,"coreAnchor":1090.5,"softBottom":1,"anchor":1074.5,"footAnchor":1089.5,"cellAnchor":1097.5}],[{"sx":27,"sy":643,"sw":257,"sh":289,"coreHeight":287,"coreAnchor":153.5,"softBottom":1,"anchor":155.5,"footAnchor":153.5,"cellAnchor":156.5},{"sx":327,"sy":629,"sw":301,"sh":303,"coreHeight":295,"coreAnchor":478,"softBottom":1,"anchor":477.5,"footAnchor":450,"cellAnchor":470.5},{"sx":628,"sy":625,"sw":313,"sh":308,"coreHeight":306,"coreAnchor":786,"softBottom":2,"anchor":784.5,"footAnchor":767.5,"cellAnchor":784.5},{"sx":941,"sy":634,"sw":281,"sh":298,"coreHeight":237,"coreAnchor":1094.5,"softBottom":1,"anchor":1081.5,"footAnchor":1079.5,"cellAnchor":1097.5}],[{"sx":55,"sy":967,"sw":203,"sh":278,"coreHeight":275,"coreAnchor":157.5,"softBottom":1,"anchor":156.5,"footAnchor":157,"cellAnchor":156.5},{"sx":359,"sy":961,"sw":221,"sh":285,"coreHeight":281,"coreAnchor":470,"softBottom":2,"anchor":469.5,"footAnchor":469.5,"cellAnchor":470},{"sx":672,"sy":963,"sw":223,"sh":283,"coreHeight":279,"coreAnchor":786.5,"softBottom":2,"anchor":783.5,"footAnchor":786,"cellAnchor":783.5},{"sx":990,"sy":941,"sw":215,"sh":307,"coreHeight":304,"coreAnchor":1100,"softBottom":2,"anchor":1097.5,"footAnchor":1099.5,"cellAnchor":1097}]],"refHeight":291.84}},"SPRITE_ARMOUR_PILOT:HOTEI":{"sig":[548695,"LCIs3cFQzMSWvrbFVbjxDGxNnj/QzBZi9hZjBX5fWiMq2J92v1pcXu4h1s7oJiBFLgAxetEAxogAAA=="],"geometry":{"rows":[[{"sx":61,"sy":7,"sw":206,"sh":301,"coreHeight":298,"coreAnchor":164,"softBottom":1,"anchor":164,"footAnchor":146.5,"cellAnchor":156.5},{"sx":373,"sy":8,"sw":211,"sh":297,"coreHeight":294,"coreAnchor":478,"softBottom":1,"anchor":478.5,"footAnchor":462.5,"cellAnchor":470},{"sx":690,"sy":9,"sw":203,"sh":299,"coreHeight":296,"coreAnchor":791.5,"softBottom":2,"anchor":791.5,"footAnchor":787,"cellAnchor":783.5},{"sx":1006,"sy":8,"sw":200,"sh":300,"coreHeight":297,"coreAnchor":1105.5,"softBottom":1,"anchor":1106,"footAnchor":1092.5,"cellAnchor":1097}],[{"sx":45,"sy":326,"sw":224,"sh":295,"coreHeight":292,"coreAnchor":157,"softBottom":2,"anchor":157,"footAnchor":156.5,"cellAnchor":156.5},{"sx":341,"sy":316,"sw":255,"sh":304,"coreHeight":302,"coreAnchor":468,"softBottom":1,"anchor":468.5,"footAnchor":475,"cellAnchor":470},{"sx":636,"sy":329,"sw":282,"sh":293,"coreHeight":291,"coreAnchor":777,"softBottom":1,"anchor":777,"footAnchor":769.5,"cellAnchor":783.5},{"sx":978,"sy":326,"sw":234,"sh":294,"coreHeight":292,"coreAnchor":1095.5,"softBottom":1,"anchor":1095,"footAnchor":1095,"cellAnchor":1097}],[{"sx":64,"sy":628,"sw":169,"sh":306,"coreHeight":304,"coreAnchor":149,"softBottom":1,"anchor":148.5,"footAnchor":117.5,"cellAnchor":156.5},{"sx":322,"sy":628,"sw":274,"sh":301,"coreHeight":298,"coreAnchor":458.5,"softBottom":1,"anchor":459,"footAnchor":377,"cellAnchor":470},{"sx":678,"sy":627,"sw":163,"sh":307,"coreHeight":303,"coreAnchor":760,"softBottom":2,"anchor":759.5,"footAnchor":753.5,"cellAnchor":783.5},{"sx":984,"sy":627,"sw":186,"sh":217,"coreHeight":215,"coreAnchor":1077.5,"softBottom":1,"anchor":1077,"footAnchor":1085.5,"cellAnchor":1097}],[{"sx":8,"sy":964,"sw":284,"sh":286,"coreHeight":283,"coreAnchor":136.5,"softBottom":1,"anchor":150,"footAnchor":174.5,"cellAnchor":146},{"sx":292,"sy":974,"sw":312,"sh":216,"coreHeight":213,"coreAnchor":447,"softBottom":1,"anchor":448,"footAnchor":521,"cellAnchor":453},{"sx":614,"sy":1092,"sw":322,"sh":116,"coreHeight":113,"coreAnchor":774,"softBottom":1,"anchor":775,"footAnchor":670.5,"cellAnchor":777},{"sx":992,"sy":939,"sw":212,"sh":309,"coreHeight":308,"coreAnchor":1098,"softBottom":1,"anchor":1098,"footAnchor":1105,"cellAnchor":1097}]],"refHeight":292}},"SPRITE_ARMOUR_SPECIAL_PILOT:HOTEI":{"sig":[963783,"KaBQU7htHDqKBwO6fM9YB3PJFmlk+Qp8DK0kt+I1baPcfNXAJJAAE8AAiRgAU8AAAAPqAAAAAAvYgAAA"],"geometry":{"rows":[[{"sx":35,"sy":28,"sw":241,"sh":278,"coreHeight":273,"coreAnchor":156,"softBottom":3,"anchor":155.5,"footAnchor":144,"cellAnchor":156.5},{"sx":324,"sy":16,"sw":264,"sh":290,"coreHeight":281,"coreAnchor":458,"softBottom":3,"anchor":456,"footAnchor":451.5,"cellAnchor":470},{"sx":632,"sy":20,"sw":310,"sh":283,"coreHeight":274,"coreAnchor":787.5,"softBottom":1,"anchor":787,"footAnchor":743.5,"cellAnchor":784.5},{"sx":942,"sy":28,"sw":251,"sh":275,"coreHeight":273,"coreAnchor":1080.5,"softBottom":1,"anchor":1067.5,"footAnchor":1087,"cellAnchor":1098}],[{"sx":51,"sy":328,"sw":217,"sh":288,"coreHeight":284,"coreAnchor":159.5,"softBottom":1,"anchor":159.5,"footAnchor":159,"cellAnchor":156.5},{"sx":326,"sy":314,"sw":275,"sh":313,"coreHeight":293,"coreAnchor":463,"softBottom":13,"anchor":463.5,"footAnchor":464.5,"cellAnchor":470},{"sx":631,"sy":360,"sw":309,"sh":267,"coreHeight":227,"coreAnchor":786,"softBottom":14,"anchor":785.5,"footAnchor":776.5,"cellAnchor":783.5},{"sx":940,"sy":356,"sw":279,"sh":258,"coreHeight":256,"coreAnchor":1094,"softBottom":1,"anchor":1079.5,"footAnchor":1089.5,"cellAnchor":1097}],[{"sx":39,"sy":650,"sw":225,"sh":276,"coreHeight":269,"coreAnchor":151.5,"softBottom":2,"anchor":151.5,"footAnchor":150,"cellAnchor":156.5},{"sx":314,"sy":627,"sw":301,"sh":301,"coreHeight":298,"coreAnchor":464.5,"softBottom":2,"anchor":464.5,"footAnchor":463,"cellAnchor":470},{"sx":627,"sy":627,"sw":315,"sh":299,"coreHeight":295,"coreAnchor":784.5,"softBottom":2,"anchor":784.5,"footAnchor":741,"cellAnchor":784.5},{"sx":942,"sy":651,"sw":290,"sh":275,"coreHeight":266,"coreAnchor":1098,"softBottom":1,"anchor":1087,"footAnchor":1103.5,"cellAnchor":1098}],[{"sx":80,"sy":959,"sw":163,"sh":286,"coreHeight":284,"coreAnchor":162,"softBottom":1,"anchor":161.5,"footAnchor":161.5,"cellAnchor":156.5},{"sx":364,"sy":958,"sw":200,"sh":286,"coreHeight":284,"coreAnchor":464,"softBottom":1,"anchor":464,"footAnchor":470,"cellAnchor":470},{"sx":647,"sy":935,"sw":264,"sh":309,"coreHeight":308,"coreAnchor":779,"softBottom":1,"anchor":779,"footAnchor":787,"cellAnchor":783.5},{"sx":976,"sy":956,"sw":236,"sh":289,"coreHeight":287,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1110,"cellAnchor":1097}]],"refHeight":284}},"SPRITE_SPORT_PILOT:HYEONMU":{"sig":[395295,"5kSUZPtuzohsiGjmepTgP8ZfuAJUmU9FcDuUDSJ/1/Q/zGLAIIi8xBGCtXQ0Juku47wqm+/0VAAAAA=="],"geometry":{"rows":[[{"sx":62,"sy":15,"sw":199,"sh":292,"coreHeight":290,"coreAnchor":161.5,"softBottom":1,"anchor":161.5,"footAnchor":161,"cellAnchor":157.5},{"sx":407,"sy":15,"sw":131,"sh":293,"coreHeight":290,"coreAnchor":472,"softBottom":2,"anchor":472.5,"footAnchor":465.5,"cellAnchor":472.5},{"sx":698,"sy":15,"sw":159,"sh":291,"coreHeight":289,"coreAnchor":777.5,"softBottom":1,"anchor":777.5,"footAnchor":777.5,"cellAnchor":788},{"sx":1007,"sy":15,"sw":203,"sh":294,"coreHeight":292,"coreAnchor":1108.5,"softBottom":1,"anchor":1108.5,"footAnchor":1108.5,"cellAnchor":1103.5}],[{"sx":50,"sy":330,"sw":211,"sh":286,"coreHeight":284,"coreAnchor":156,"softBottom":1,"anchor":155.5,"footAnchor":155.5,"cellAnchor":157.5},{"sx":362,"sy":330,"sw":212,"sh":286,"coreHeight":283,"coreAnchor":468.5,"softBottom":1,"anchor":468,"footAnchor":468,"cellAnchor":472.5},{"sx":675,"sy":330,"sw":253,"sh":286,"coreHeight":283,"coreAnchor":801,"softBottom":1,"anchor":801.5,"footAnchor":780.5,"cellAnchor":788},{"sx":996,"sy":330,"sw":211,"sh":286,"coreHeight":284,"coreAnchor":1102,"softBottom":1,"anchor":1101.5,"footAnchor":1101.5,"cellAnchor":1103.5}],[{"sx":89,"sy":638,"sw":140,"sh":293,"coreHeight":290,"coreAnchor":159,"softBottom":1,"anchor":159,"footAnchor":113.5,"cellAnchor":157.5},{"sx":374,"sy":637,"sw":235,"sh":293,"coreHeight":291,"coreAnchor":492,"softBottom":1,"anchor":491.5,"footAnchor":415.5,"cellAnchor":472.5},{"sx":710,"sy":637,"sw":142,"sh":294,"coreHeight":292,"coreAnchor":781,"softBottom":1,"anchor":781,"footAnchor":749.5,"cellAnchor":788},{"sx":1009,"sy":639,"sw":173,"sh":205,"coreHeight":203,"coreAnchor":1095.5,"softBottom":1,"anchor":1095.5,"footAnchor":1089.5,"cellAnchor":1103.5}],[{"sx":0,"sy":958,"sw":274,"sh":289,"coreHeight":278,"coreAnchor":173.5,"softBottom":9,"anchor":137,"footAnchor":174,"cellAnchor":157.5},{"sx":333,"sy":982,"sw":277,"sh":180,"coreHeight":176,"coreAnchor":471.5,"softBottom":2,"anchor":471.5,"footAnchor":577.5,"cellAnchor":472.5},{"sx":643,"sy":1140,"sw":286,"sh":86,"coreHeight":84,"coreAnchor":786,"softBottom":1,"anchor":786,"footAnchor":813,"cellAnchor":788},{"sx":1020,"sy":938,"sw":178,"sh":304,"coreHeight":301,"coreAnchor":1109.5,"softBottom":1,"anchor":1109,"footAnchor":1109,"cellAnchor":1103.5}]],"refHeight":284}},"SPRITE_SPECIAL_PILOT:HYEONMU":{"sig":[822539,"OuPz/h+qTEfnuriSJQ9pgeMCM49NAADAWBgMoMEvHOABxUblDHcWzAAANFYCYwgx3fAQY4AFHvg4AAA="],"geometry":{"rows":[[{"sx":50,"sy":12,"sw":206,"sh":291,"coreHeight":288,"coreAnchor":153.5,"softBottom":1,"anchor":153,"footAnchor":153,"cellAnchor":156.5},{"sx":333,"sy":26,"sw":293,"sh":276,"coreHeight":273,"coreAnchor":456,"softBottom":2,"anchor":479.5,"footAnchor":457,"cellAnchor":469.5},{"sx":626,"sy":7,"sw":314,"sh":298,"coreHeight":289,"coreAnchor":782.5,"softBottom":2,"anchor":783,"footAnchor":775.5,"cellAnchor":783},{"sx":962,"sy":15,"sw":239,"sh":288,"coreHeight":286,"coreAnchor":1082,"softBottom":1,"anchor":1081.5,"footAnchor":1093,"cellAnchor":1097}],[{"sx":40,"sy":329,"sw":249,"sh":274,"coreHeight":269,"coreAnchor":163.5,"softBottom":2,"anchor":164.5,"footAnchor":149,"cellAnchor":156.5},{"sx":317,"sy":348,"sw":301,"sh":250,"coreHeight":242,"coreAnchor":452.5,"softBottom":1,"anchor":467.5,"footAnchor":446.5,"cellAnchor":465.5},{"sx":618,"sy":354,"sw":321,"sh":259,"coreHeight":245,"coreAnchor":777,"softBottom":12,"anchor":778.5,"footAnchor":776,"cellAnchor":779},{"sx":963,"sy":328,"sw":261,"sh":274,"coreHeight":272,"coreAnchor":1093,"softBottom":1,"anchor":1093.5,"footAnchor":1108,"cellAnchor":1097}],[{"sx":12,"sy":645,"sw":285,"sh":279,"coreHeight":277,"coreAnchor":154.5,"softBottom":1,"anchor":154.5,"footAnchor":154,"cellAnchor":156.5},{"sx":315,"sy":621,"sw":281,"sh":301,"coreHeight":297,"coreAnchor":454.5,"softBottom":2,"anchor":455.5,"footAnchor":459.5,"cellAnchor":458.5},{"sx":604,"sy":613,"sw":336,"sh":308,"coreHeight":306,"coreAnchor":771.5,"softBottom":2,"anchor":772,"footAnchor":776.5,"cellAnchor":772},{"sx":960,"sy":628,"sw":265,"sh":307,"coreHeight":285,"coreAnchor":1088,"softBottom":20,"anchor":1092.5,"footAnchor":1096,"cellAnchor":1097}],[{"sx":89,"sy":950,"sw":144,"sh":297,"coreHeight":295,"coreAnchor":161.5,"softBottom":1,"anchor":161,"footAnchor":161,"cellAnchor":156.5},{"sx":398,"sy":954,"sw":155,"sh":293,"coreHeight":290,"coreAnchor":475.5,"softBottom":1,"anchor":475.5,"footAnchor":475,"cellAnchor":470},{"sx":698,"sy":955,"sw":176,"sh":292,"coreHeight":290,"coreAnchor":786.5,"softBottom":1,"anchor":786,"footAnchor":784.5,"cellAnchor":783.5},{"sx":1006,"sy":935,"sw":177,"sh":312,"coreHeight":311,"coreAnchor":1095,"softBottom":1,"anchor":1094.5,"footAnchor":1094.5,"cellAnchor":1097}]],"refHeight":298.56}},"SPRITE_ARMOUR_PILOT:HYEONMU":{"sig":[448603,"zHQweX2kXvcmTuHplQGdingKpYLRd+Y36/uoACheCI54GnXmdN7UDes6qr4b3naznNSw33sMiM62gAA="],"geometry":{"rows":[[{"sx":70,"sy":24,"sw":168,"sh":276,"coreHeight":273,"coreAnchor":154,"softBottom":2,"anchor":154,"footAnchor":153.5,"cellAnchor":150},{"sx":370,"sy":25,"sw":151,"sh":275,"coreHeight":273,"coreAnchor":445.5,"softBottom":1,"anchor":445.5,"footAnchor":436.5,"cellAnchor":449.5},{"sx":675,"sy":26,"sw":154,"sh":272,"coreHeight":268,"coreAnchor":752,"softBottom":2,"anchor":752,"footAnchor":753,"cellAnchor":749},{"sx":945,"sy":25,"sw":211,"sh":275,"coreHeight":272,"coreAnchor":1050,"softBottom":2,"anchor":1050.5,"footAnchor":1049.5,"cellAnchor":1049}],[{"sx":58,"sy":352,"sw":191,"sh":262,"coreHeight":259,"coreAnchor":153.5,"softBottom":2,"anchor":153.5,"footAnchor":153,"cellAnchor":150},{"sx":351,"sy":353,"sw":196,"sh":258,"coreHeight":256,"coreAnchor":449,"softBottom":1,"anchor":449,"footAnchor":448.5,"cellAnchor":449.5},{"sx":641,"sy":353,"sw":233,"sh":258,"coreHeight":256,"coreAnchor":757.5,"softBottom":1,"anchor":757.5,"footAnchor":743,"cellAnchor":749},{"sx":954,"sy":351,"sw":193,"sh":262,"coreHeight":260,"coreAnchor":1050.5,"softBottom":1,"anchor":1050.5,"footAnchor":1050,"cellAnchor":1049}],[{"sx":58,"sy":669,"sw":160,"sh":266,"coreHeight":264,"coreAnchor":137.5,"softBottom":1,"anchor":138,"footAnchor":127,"cellAnchor":150},{"sx":340,"sy":664,"sw":228,"sh":271,"coreHeight":268,"coreAnchor":454,"softBottom":1,"anchor":454,"footAnchor":408.5,"cellAnchor":449.5},{"sx":658,"sy":669,"sw":139,"sh":266,"coreHeight":264,"coreAnchor":727.5,"softBottom":1,"anchor":727.5,"footAnchor":722,"cellAnchor":749},{"sx":950,"sy":660,"sw":161,"sh":294,"coreHeight":187,"coreAnchor":1030,"softBottom":105,"anchor":1030.5,"footAnchor":1016,"cellAnchor":1049}],[{"sx":48,"sy":997,"sw":223,"sh":258,"coreHeight":256,"coreAnchor":159.5,"softBottom":1,"anchor":159.5,"footAnchor":175,"cellAnchor":150},{"sx":323,"sy":1010,"sw":247,"sh":196,"coreHeight":192,"coreAnchor":446.5,"softBottom":2,"anchor":446.5,"footAnchor":392.5,"cellAnchor":449.5},{"sx":601,"sy":1146,"sw":288,"sh":88,"coreHeight":84,"coreAnchor":745,"softBottom":2,"anchor":745,"footAnchor":818,"cellAnchor":749},{"sx":962,"sy":954,"sw":186,"sh":318,"coreHeight":316,"coreAnchor":1055,"softBottom":2,"anchor":1055,"footAnchor":1045,"cellAnchor":1049}]],"refHeight":262.08}},"SPRITE_ARMOUR_SPECIAL_PILOT:HYEONMU":{"sig":[927391,"zF4SqbmIcESBJ/3/Tdd0UXPVjyEHs+mI8hDj/cooAAABbiAp8gBL/mqD/AAAwUwcUAnhwCF8TeF2AAAA"],"geometry":{"rows":[[{"sx":78,"sy":31,"sw":170,"sh":258,"coreHeight":256,"coreAnchor":163,"softBottom":1,"anchor":163,"footAnchor":162.5,"cellAnchor":156.5},{"sx":352,"sy":34,"sw":220,"sh":248,"coreHeight":233,"coreAnchor":462.5,"softBottom":2,"anchor":462,"footAnchor":467,"cellAnchor":470},{"sx":652,"sy":2,"sw":277,"sh":279,"coreHeight":276,"coreAnchor":790.5,"softBottom":1,"anchor":790.5,"footAnchor":775.5,"cellAnchor":783.5},{"sx":950,"sy":19,"sw":298,"sh":263,"coreHeight":256,"coreAnchor":1098.5,"softBottom":2,"anchor":1099,"footAnchor":1070.5,"cellAnchor":1097}],[{"sx":45,"sy":344,"sw":228,"sh":252,"coreHeight":241,"coreAnchor":161,"softBottom":2,"anchor":159,"footAnchor":167.5,"cellAnchor":156.5},{"sx":320,"sy":349,"sw":298,"sh":245,"coreHeight":242,"coreAnchor":468,"softBottom":2,"anchor":469,"footAnchor":465,"cellAnchor":465.5},{"sx":618,"sy":326,"sw":322,"sh":295,"coreHeight":262,"coreAnchor":779,"softBottom":25,"anchor":779,"footAnchor":774,"cellAnchor":779},{"sx":940,"sy":340,"sw":267,"sh":257,"coreHeight":255,"coreAnchor":1092.5,"softBottom":1,"anchor":1073.5,"footAnchor":1089.5,"cellAnchor":1097}],[{"sx":29,"sy":648,"sw":252,"sh":282,"coreHeight":265,"coreAnchor":153.5,"softBottom":2,"anchor":155,"footAnchor":156,"cellAnchor":156.5},{"sx":319,"sy":624,"sw":305,"sh":306,"coreHeight":303,"coreAnchor":459,"softBottom":1,"anchor":471.5,"footAnchor":455.5,"cellAnchor":468.5},{"sx":624,"sy":621,"sw":315,"sh":309,"coreHeight":307,"coreAnchor":779,"softBottom":2,"anchor":781.5,"footAnchor":781.5,"cellAnchor":782},{"sx":958,"sy":629,"sw":268,"sh":301,"coreHeight":269,"coreAnchor":1093,"softBottom":2,"anchor":1092,"footAnchor":1089,"cellAnchor":1097}],[{"sx":82,"sy":967,"sw":157,"sh":271,"coreHeight":269,"coreAnchor":160.5,"softBottom":1,"anchor":160.5,"footAnchor":160,"cellAnchor":156.5},{"sx":388,"sy":973,"sw":185,"sh":263,"coreHeight":261,"coreAnchor":480.5,"softBottom":1,"anchor":480.5,"footAnchor":480,"cellAnchor":470},{"sx":641,"sy":974,"sw":264,"sh":264,"coreHeight":262,"coreAnchor":773,"softBottom":1,"anchor":773,"footAnchor":795,"cellAnchor":783.5},{"sx":970,"sy":937,"sw":233,"sh":301,"coreHeight":300,"coreAnchor":1088.5,"softBottom":1,"anchor":1086.5,"footAnchor":1093.5,"cellAnchor":1097}]],"refHeight":288}},"SPRITE_SPORT_PILOT:JUJAK":{"sig":[392759,"Y/KAiiN6Byfq9e1ZmkEFC6mP7V563yi92CimgaMcuYKswFLaD/Kcj4jCMJwio9rtUCGsSSkyAexIAAAA"],"geometry":{"rows":[[{"sx":63,"sy":17,"sw":199,"sh":293,"coreHeight":290,"coreAnchor":162.5,"softBottom":1,"anchor":162.5,"footAnchor":162,"cellAnchor":155.5},{"sx":392,"sy":16,"sw":136,"sh":294,"coreHeight":291,"coreAnchor":459.5,"softBottom":1,"anchor":460,"footAnchor":459.5,"cellAnchor":467},{"sx":673,"sy":19,"sw":203,"sh":291,"coreHeight":288,"coreAnchor":774,"softBottom":1,"anchor":774.5,"footAnchor":774,"cellAnchor":778.5},{"sx":1009,"sy":20,"sw":140,"sh":289,"coreHeight":286,"coreAnchor":1078.5,"softBottom":1,"anchor":1079,"footAnchor":1078.5,"cellAnchor":1090}],[{"sx":70,"sy":334,"sw":179,"sh":288,"coreHeight":285,"coreAnchor":159.5,"softBottom":2,"anchor":159.5,"footAnchor":159,"cellAnchor":155.5},{"sx":361,"sy":338,"sw":189,"sh":283,"coreHeight":281,"coreAnchor":455.5,"softBottom":1,"anchor":455.5,"footAnchor":455,"cellAnchor":467},{"sx":652,"sy":340,"sw":248,"sh":282,"coreHeight":280,"coreAnchor":776,"softBottom":1,"anchor":776,"footAnchor":758,"cellAnchor":778.5},{"sx":987,"sy":334,"sw":187,"sh":288,"coreHeight":285,"coreAnchor":1081,"softBottom":2,"anchor":1080.5,"footAnchor":1080.5,"cellAnchor":1090}],[{"sx":82,"sy":645,"sw":146,"sh":294,"coreHeight":292,"coreAnchor":155,"softBottom":1,"anchor":155,"footAnchor":126.5,"cellAnchor":155.5},{"sx":357,"sy":648,"sw":236,"sh":290,"coreHeight":287,"coreAnchor":475,"softBottom":1,"anchor":475,"footAnchor":429.5,"cellAnchor":467},{"sx":696,"sy":644,"sw":140,"sh":294,"coreHeight":291,"coreAnchor":765.5,"softBottom":1,"anchor":766,"footAnchor":753,"cellAnchor":778.5},{"sx":1007,"sy":640,"sw":139,"sh":217,"coreHeight":214,"coreAnchor":1076.5,"softBottom":1,"anchor":1076.5,"footAnchor":1070.5,"cellAnchor":1090}],[{"sx":54,"sy":964,"sw":200,"sh":280,"coreHeight":275,"coreAnchor":154,"softBottom":1,"anchor":154,"footAnchor":169.5,"cellAnchor":155.5},{"sx":330,"sy":1016,"sw":271,"sh":166,"coreHeight":162,"coreAnchor":466,"softBottom":1,"anchor":465.5,"footAnchor":563.5,"cellAnchor":467},{"sx":633,"sy":1149,"sw":301,"sh":81,"coreHeight":79,"coreAnchor":783.5,"softBottom":1,"anchor":783.5,"footAnchor":765,"cellAnchor":778.5},{"sx":1000,"sy":948,"sw":187,"sh":304,"coreHeight":300,"coreAnchor":1093.5,"softBottom":2,"anchor":1093.5,"footAnchor":1093,"cellAnchor":1090}]],"refHeight":285}},"SPRITE_SPECIAL_PILOT:JUJAK":{"sig":[837111,"vhK2HfIsABEX1E6ide9H5daX1hb45Y4MNrlPmt7+UAAjT+u3HQAZqedDUshZXXYIy9YqdLsgBO2g6AAA"],"geometry":{"rows":[[{"sx":65,"sy":16,"sw":185,"sh":282,"coreHeight":279,"coreAnchor":157.5,"softBottom":1,"anchor":157.5,"footAnchor":157,"cellAnchor":156.5},{"sx":349,"sy":28,"sw":222,"sh":269,"coreHeight":265,"coreAnchor":461,"softBottom":1,"anchor":460,"footAnchor":459.5,"cellAnchor":470},{"sx":628,"sy":21,"sw":326,"sh":288,"coreHeight":270,"coreAnchor":793,"softBottom":13,"anchor":791,"footAnchor":771.5,"cellAnchor":790.5},{"sx":954,"sy":31,"sw":258,"sh":266,"coreHeight":263,"coreAnchor":1103,"softBottom":1,"anchor":1083,"footAnchor":1095,"cellAnchor":1104}],[{"sx":82,"sy":332,"sw":164,"sh":280,"coreHeight":277,"coreAnchor":162,"softBottom":1,"anchor":164,"footAnchor":114.5,"cellAnchor":156.5},{"sx":372,"sy":316,"sw":190,"sh":290,"coreHeight":286,"coreAnchor":466.5,"softBottom":2,"anchor":467,"footAnchor":438.5,"cellAnchor":470},{"sx":648,"sy":309,"sw":284,"sh":311,"coreHeight":300,"coreAnchor":791,"softBottom":11,"anchor":790,"footAnchor":727.5,"cellAnchor":783.5},{"sx":1000,"sy":346,"sw":203,"sh":268,"coreHeight":264,"coreAnchor":1099.5,"softBottom":2,"anchor":1101.5,"footAnchor":1024.5,"cellAnchor":1097}],[{"sx":35,"sy":682,"sw":253,"sh":240,"coreHeight":234,"coreAnchor":159,"softBottom":1,"anchor":161.5,"footAnchor":163,"cellAnchor":156.5},{"sx":315,"sy":628,"sw":306,"sh":294,"coreHeight":287,"coreAnchor":468,"softBottom":1,"anchor":468,"footAnchor":461.5,"cellAnchor":470},{"sx":627,"sy":620,"sw":313,"sh":307,"coreHeight":303,"coreAnchor":786,"softBottom":4,"anchor":783.5,"footAnchor":785.5,"cellAnchor":783.5},{"sx":940,"sy":631,"sw":301,"sh":294,"coreHeight":289,"coreAnchor":1094,"softBottom":1,"anchor":1090.5,"footAnchor":1085.5,"cellAnchor":1097}],[{"sx":91,"sy":959,"sw":149,"sh":279,"coreHeight":276,"coreAnchor":165.5,"softBottom":1,"anchor":165.5,"footAnchor":165,"cellAnchor":156.5},{"sx":397,"sy":959,"sw":155,"sh":280,"coreHeight":276,"coreAnchor":475.5,"softBottom":2,"anchor":474.5,"footAnchor":476.5,"cellAnchor":470},{"sx":702,"sy":959,"sw":165,"sh":279,"coreHeight":275,"coreAnchor":784.5,"softBottom":1,"anchor":784.5,"footAnchor":789.5,"cellAnchor":783.5},{"sx":1023,"sy":937,"sw":159,"sh":302,"coreHeight":300,"coreAnchor":1102,"softBottom":2,"anchor":1102.5,"footAnchor":1101.5,"cellAnchor":1097}]],"refHeight":288}},"SPRITE_ARMOUR_PILOT:JUJAK":{"sig":[460955,"ffx1f44jDmsvi98uqhWYwxCXy/vpj/7v8AeX4RpYABifXhH/S+H6qYP1gY8ROFFSCOw6AqlAxQAAAAA="],"geometry":{"rows":[[{"sx":65,"sy":18,"sw":178,"sh":275,"coreHeight":273,"coreAnchor":154,"softBottom":1,"anchor":154,"footAnchor":164.5,"cellAnchor":156.5},{"sx":388,"sy":14,"sw":122,"sh":278,"coreHeight":275,"coreAnchor":448.5,"softBottom":1,"anchor":449,"footAnchor":468.5,"cellAnchor":470},{"sx":697,"sy":16,"sw":177,"sh":275,"coreHeight":272,"coreAnchor":785,"softBottom":1,"anchor":785.5,"footAnchor":788.5,"cellAnchor":783.5},{"sx":1012,"sy":16,"sw":140,"sh":274,"coreHeight":272,"coreAnchor":1082,"softBottom":1,"anchor":1082,"footAnchor":1098,"cellAnchor":1097}],[{"sx":64,"sy":342,"sw":186,"sh":270,"coreHeight":268,"coreAnchor":156.5,"softBottom":1,"anchor":157,"footAnchor":157,"cellAnchor":156.5},{"sx":369,"sy":346,"sw":195,"sh":266,"coreHeight":263,"coreAnchor":466.5,"softBottom":1,"anchor":466.5,"footAnchor":471,"cellAnchor":470},{"sx":680,"sy":346,"sw":228,"sh":266,"coreHeight":263,"coreAnchor":794,"softBottom":1,"anchor":794,"footAnchor":785.5,"cellAnchor":783.5},{"sx":996,"sy":340,"sw":200,"sh":272,"coreHeight":269,"coreAnchor":1095,"softBottom":1,"anchor":1096,"footAnchor":1099,"cellAnchor":1097}],[{"sx":66,"sy":645,"sw":152,"sh":275,"coreHeight":272,"coreAnchor":142,"softBottom":1,"anchor":142,"footAnchor":116,"cellAnchor":156.5},{"sx":360,"sy":650,"sw":249,"sh":270,"coreHeight":267,"coreAnchor":485,"softBottom":1,"anchor":484.5,"footAnchor":434.5,"cellAnchor":470},{"sx":686,"sy":645,"sw":162,"sh":276,"coreHeight":274,"coreAnchor":767.5,"softBottom":1,"anchor":767,"footAnchor":760.5,"cellAnchor":783.5},{"sx":1002,"sy":627,"sw":166,"sh":208,"coreHeight":206,"coreAnchor":1085.5,"softBottom":1,"anchor":1085,"footAnchor":1071,"cellAnchor":1097}],[{"sx":60,"sy":974,"sw":181,"sh":258,"coreHeight":255,"coreAnchor":150,"softBottom":1,"anchor":150.5,"footAnchor":158.5,"cellAnchor":156.5},{"sx":343,"sy":985,"sw":257,"sh":190,"coreHeight":186,"coreAnchor":471.5,"softBottom":1,"anchor":471.5,"footAnchor":515.5,"cellAnchor":470},{"sx":628,"sy":1156,"sw":298,"sh":76,"coreHeight":72,"coreAnchor":777.5,"softBottom":2,"anchor":777,"footAnchor":723.5,"cellAnchor":783.5},{"sx":986,"sy":947,"sw":216,"sh":292,"coreHeight":288,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1106.5,"cellAnchor":1097}]],"refHeight":268}},"SPRITE_ARMOUR_SPECIAL_PILOT:JUJAK":{"sig":[1012115,"guS8+QXLVddIU/rFAHiWKkXAACkg0gQt4AKDcFfFBuBJQAEviNeFvuH9AAe5ZpgNEDVC33l91mAAAAA="],"geometry":{"rows":[[{"sx":65,"sy":16,"sw":178,"sh":278,"coreHeight":273,"coreAnchor":154.5,"softBottom":2,"anchor":154,"footAnchor":165,"cellAnchor":156.5},{"sx":333,"sy":31,"sw":272,"sh":259,"coreHeight":256,"coreAnchor":464,"softBottom":2,"anchor":469,"footAnchor":455,"cellAnchor":470},{"sx":637,"sy":6,"sw":303,"sh":284,"coreHeight":280,"coreAnchor":789.5,"softBottom":2,"anchor":788.5,"footAnchor":754,"cellAnchor":783.5},{"sx":940,"sy":23,"sw":283,"sh":265,"coreHeight":261,"coreAnchor":1108,"softBottom":1,"anchor":1081.5,"footAnchor":1102.5,"cellAnchor":1097}],[{"sx":64,"sy":341,"sw":186,"sh":271,"coreHeight":267,"coreAnchor":156.5,"softBottom":1,"anchor":157,"footAnchor":157,"cellAnchor":156.5},{"sx":318,"sy":336,"sw":290,"sh":275,"coreHeight":269,"coreAnchor":463,"softBottom":1,"anchor":463,"footAnchor":469,"cellAnchor":469},{"sx":625,"sy":323,"sw":315,"sh":301,"coreHeight":275,"coreAnchor":782.5,"softBottom":21,"anchor":782.5,"footAnchor":782,"cellAnchor":782.5},{"sx":940,"sy":346,"sw":285,"sh":266,"coreHeight":262,"coreAnchor":1094.5,"softBottom":2,"anchor":1082.5,"footAnchor":1099,"cellAnchor":1097}],[{"sx":26,"sy":654,"sw":252,"sh":269,"coreHeight":265,"coreAnchor":146,"softBottom":1,"anchor":152,"footAnchor":170,"cellAnchor":156.5},{"sx":315,"sy":631,"sw":311,"sh":292,"coreHeight":285,"coreAnchor":465,"softBottom":2,"anchor":470.5,"footAnchor":464.5,"cellAnchor":469.5},{"sx":626,"sy":624,"sw":314,"sh":301,"coreHeight":298,"coreAnchor":783,"softBottom":3,"anchor":783,"footAnchor":784.5,"cellAnchor":783},{"sx":940,"sy":644,"sw":292,"sh":280,"coreHeight":266,"coreAnchor":1092.5,"softBottom":2,"anchor":1086,"footAnchor":1105,"cellAnchor":1097}],[{"sx":74,"sy":954,"sw":166,"sh":288,"coreHeight":285,"coreAnchor":157.5,"softBottom":1,"anchor":157,"footAnchor":171.5,"cellAnchor":156.5},{"sx":363,"sy":956,"sw":195,"sh":286,"coreHeight":283,"coreAnchor":460.5,"softBottom":1,"anchor":460.5,"footAnchor":480,"cellAnchor":470},{"sx":667,"sy":958,"sw":225,"sh":284,"coreHeight":280,"coreAnchor":779.5,"softBottom":1,"anchor":779.5,"footAnchor":778.5,"cellAnchor":783.5},{"sx":969,"sy":947,"sw":251,"sh":295,"coreHeight":290,"coreAnchor":1094,"softBottom":1,"anchor":1094.5,"footAnchor":1095,"cellAnchor":1097}]],"refHeight":285}},"SPRITE_SPORT_PILOT:KRATING":{"sig":[429755,"+AN+mrkzzdUOAmO80IBmUQCbAPcAUTICL9AAC/9Pox/ptiUSAs6/JCyeSVBvizr4DcKBknOPR/oAAAA="],"geometry":{"rows":[[{"sx":63,"sy":24,"sw":195,"sh":288,"coreHeight":286,"coreAnchor":160.5,"softBottom":1,"anchor":160.5,"footAnchor":160,"cellAnchor":156},{"sx":388,"sy":24,"sw":174,"sh":289,"coreHeight":287,"coreAnchor":475,"softBottom":1,"anchor":475,"footAnchor":461.5,"cellAnchor":467.5},{"sx":682,"sy":24,"sw":206,"sh":288,"coreHeight":285,"coreAnchor":785.5,"softBottom":2,"anchor":785,"footAnchor":781.5,"cellAnchor":779},{"sx":1017,"sy":24,"sw":144,"sh":289,"coreHeight":287,"coreAnchor":1089,"softBottom":1,"anchor":1089,"footAnchor":1070,"cellAnchor":1091}],[{"sx":57,"sy":340,"sw":200,"sh":281,"coreHeight":279,"coreAnchor":157,"softBottom":1,"anchor":157,"footAnchor":156.5,"cellAnchor":156},{"sx":355,"sy":340,"sw":207,"sh":281,"coreHeight":279,"coreAnchor":458.5,"softBottom":1,"anchor":458.5,"footAnchor":458,"cellAnchor":467.5},{"sx":646,"sy":342,"sw":277,"sh":279,"coreHeight":276,"coreAnchor":782.5,"softBottom":1,"anchor":784.5,"footAnchor":754,"cellAnchor":779},{"sx":985,"sy":340,"sw":194,"sh":281,"coreHeight":278,"coreAnchor":1082,"softBottom":1,"anchor":1082,"footAnchor":1081.5,"cellAnchor":1091}],[{"sx":81,"sy":644,"sw":155,"sh":292,"coreHeight":290,"coreAnchor":158,"softBottom":1,"anchor":158.5,"footAnchor":123,"cellAnchor":156},{"sx":359,"sy":645,"sw":234,"sh":289,"coreHeight":286,"coreAnchor":476.5,"softBottom":2,"anchor":476,"footAnchor":423.5,"cellAnchor":467.5},{"sx":690,"sy":644,"sw":132,"sh":291,"coreHeight":289,"coreAnchor":756.5,"softBottom":1,"anchor":756,"footAnchor":741,"cellAnchor":779},{"sx":1000,"sy":644,"sw":162,"sh":209,"coreHeight":207,"coreAnchor":1081,"softBottom":1,"anchor":1081,"footAnchor":1056.5,"cellAnchor":1091}],[{"sx":38,"sy":980,"sw":238,"sh":256,"coreHeight":252,"coreAnchor":157.5,"softBottom":2,"anchor":157,"footAnchor":181.5,"cellAnchor":156},{"sx":330,"sy":1012,"sw":262,"sh":171,"coreHeight":168,"coreAnchor":461,"softBottom":1,"anchor":461,"footAnchor":546.5,"cellAnchor":467},{"sx":622,"sy":1145,"sw":304,"sh":89,"coreHeight":86,"coreAnchor":773.5,"softBottom":2,"anchor":774,"footAnchor":717,"cellAnchor":778.5},{"sx":999,"sy":946,"sw":205,"sh":296,"coreHeight":294,"coreAnchor":1101.5,"softBottom":1,"anchor":1101.5,"footAnchor":1101,"cellAnchor":1091}]],"refHeight":279}},"SPRITE_SPECIAL_PILOT:KRATING":{"sig":[871439,"MP0vdbqU4HkWnECXUlyaoYxXQGrNAKy0AAEuiVANt/NwAAAJnkAJlAgdZDRiAATKAQWHEDLPAAAAAA=="],"geometry":{"rows":[[{"sx":55,"sy":26,"sw":200,"sh":272,"coreHeight":268,"coreAnchor":155,"softBottom":2,"anchor":155,"footAnchor":154.5,"cellAnchor":156.5},{"sx":330,"sy":30,"sw":269,"sh":271,"coreHeight":267,"coreAnchor":460.5,"softBottom":3,"anchor":464.5,"footAnchor":445.5,"cellAnchor":456},{"sx":599,"sy":35,"sw":351,"sh":263,"coreHeight":255,"coreAnchor":774.5,"softBottom":1,"anchor":774.5,"footAnchor":709.5,"cellAnchor":774.5},{"sx":950,"sy":29,"sw":256,"sh":271,"coreHeight":268,"coreAnchor":1093.5,"softBottom":2,"anchor":1078,"footAnchor":1079,"cellAnchor":1102}],[{"sx":23,"sy":311,"sw":257,"sh":295,"coreHeight":293,"coreAnchor":151.5,"softBottom":2,"anchor":151.5,"footAnchor":166.5,"cellAnchor":149.5},{"sx":299,"sy":347,"sw":319,"sh":256,"coreHeight":243,"coreAnchor":458.5,"softBottom":2,"anchor":458.5,"footAnchor":472.5,"cellAnchor":458.5},{"sx":618,"sy":344,"sw":332,"sh":276,"coreHeight":242,"coreAnchor":784,"softBottom":11,"anchor":784,"footAnchor":779,"cellAnchor":784},{"sx":950,"sy":353,"sw":277,"sh":251,"coreHeight":249,"coreAnchor":1097.5,"softBottom":1,"anchor":1088.5,"footAnchor":1089.5,"cellAnchor":1102}],[{"sx":14,"sy":637,"sw":290,"sh":281,"coreHeight":266,"coreAnchor":158.5,"softBottom":1,"anchor":159,"footAnchor":157.5,"cellAnchor":156.5},{"sx":318,"sy":628,"sw":298,"sh":291,"coreHeight":289,"coreAnchor":457.5,"softBottom":1,"anchor":467,"footAnchor":447,"cellAnchor":464.5},{"sx":616,"sy":620,"sw":356,"sh":301,"coreHeight":300,"coreAnchor":794,"softBottom":1,"anchor":794,"footAnchor":776,"cellAnchor":794},{"sx":972,"sy":625,"sw":268,"sh":311,"coreHeight":290,"coreAnchor":1111,"softBottom":18,"anchor":1106,"footAnchor":1103.5,"cellAnchor":1113}],[{"sx":82,"sy":960,"sw":166,"sh":284,"coreHeight":282,"coreAnchor":165,"softBottom":1,"anchor":165,"footAnchor":164.5,"cellAnchor":156.5},{"sx":373,"sy":967,"sw":183,"sh":277,"coreHeight":275,"coreAnchor":464,"softBottom":1,"anchor":464.5,"footAnchor":465,"cellAnchor":470},{"sx":679,"sy":969,"sw":196,"sh":275,"coreHeight":273,"coreAnchor":777,"softBottom":1,"anchor":777,"footAnchor":779.5,"cellAnchor":783.5},{"sx":1006,"sy":936,"sw":187,"sh":308,"coreHeight":307,"coreAnchor":1100,"softBottom":1,"anchor":1099.5,"footAnchor":1101,"cellAnchor":1097}]],"refHeight":294.71999999999997}},"SPRITE_ARMOUR_PILOT:KRATING":{"sig":[424831,"xSnd1TU5764vNyZjzG2sqzBXYweM8dfR+b9wF/fbvCch3/kEMrP7Lm31EgQIKsGk8gpA8gVBIRAAAAAA"],"geometry":{"rows":[[{"sx":48,"sy":8,"sw":200,"sh":305,"coreHeight":304,"coreAnchor":148,"softBottom":0,"anchor":148,"footAnchor":147,"cellAnchor":156.5},{"sx":402,"sy":7,"sw":113,"sh":306,"coreHeight":305,"coreAnchor":458.5,"softBottom":0,"anchor":458.5,"footAnchor":453,"cellAnchor":470},{"sx":669,"sy":8,"sw":212,"sh":305,"coreHeight":303,"coreAnchor":775.5,"softBottom":0,"anchor":775,"footAnchor":775,"cellAnchor":783.5},{"sx":1022,"sy":7,"sw":125,"sh":306,"coreHeight":305,"coreAnchor":1085,"softBottom":0,"anchor":1084.5,"footAnchor":1086.5,"cellAnchor":1097}],[{"sx":55,"sy":322,"sw":192,"sh":303,"coreHeight":300,"coreAnchor":152,"softBottom":1,"anchor":151,"footAnchor":151.5,"cellAnchor":156.5},{"sx":367,"sy":313,"sw":194,"sh":312,"coreHeight":300,"coreAnchor":464.5,"softBottom":1,"anchor":464,"footAnchor":464,"cellAnchor":470},{"sx":678,"sy":329,"sw":247,"sh":296,"coreHeight":294,"coreAnchor":802,"softBottom":1,"anchor":801.5,"footAnchor":778.5,"cellAnchor":783.5},{"sx":1006,"sy":320,"sw":180,"sh":305,"coreHeight":303,"coreAnchor":1097,"softBottom":1,"anchor":1096,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":81,"sy":636,"sw":139,"sh":304,"coreHeight":302,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":125.5,"cellAnchor":156.5},{"sx":332,"sy":636,"sw":267,"sh":304,"coreHeight":300,"coreAnchor":466,"softBottom":2,"anchor":465.5,"footAnchor":412.5,"cellAnchor":470},{"sx":668,"sy":634,"sw":156,"sh":306,"coreHeight":303,"coreAnchor":746,"softBottom":1,"anchor":746,"footAnchor":727,"cellAnchor":783.5},{"sx":1020,"sy":629,"sw":152,"sh":249,"coreHeight":247,"coreAnchor":1096,"softBottom":1,"anchor":1096,"footAnchor":1072.5,"cellAnchor":1097}],[{"sx":0,"sy":967,"sw":225,"sh":287,"coreHeight":283,"coreAnchor":145,"softBottom":3,"anchor":112.5,"footAnchor":150.5,"cellAnchor":156.5},{"sx":331,"sy":1022,"sw":281,"sh":139,"coreHeight":137,"coreAnchor":471,"softBottom":1,"anchor":471.5,"footAnchor":490.5,"cellAnchor":470},{"sx":631,"sy":1173,"sw":315,"sh":81,"coreHeight":77,"coreAnchor":789,"softBottom":3,"anchor":788.5,"footAnchor":724.5,"cellAnchor":786.5},{"sx":946,"sy":940,"sw":244,"sh":314,"coreHeight":308,"coreAnchor":1100.5,"softBottom":4,"anchor":1068,"footAnchor":1109,"cellAnchor":1100}]],"refHeight":300}},"SPRITE_ARMOUR_SPECIAL_PILOT:KRATING":{"sig":[964727,"BXXO1ppcB0va0ud8Gk07H4Xstr9RelxyXl4cukZPf+gMlor59tkN/oKc03QHVz2KlcAO+AAb0b4AAA=="],"geometry":{"rows":[[{"sx":48,"sy":8,"sw":200,"sh":304,"coreHeight":303,"coreAnchor":148.5,"softBottom":0,"anchor":148,"footAnchor":148,"cellAnchor":156.5},{"sx":340,"sy":24,"sw":238,"sh":288,"coreHeight":283,"coreAnchor":460.5,"softBottom":4,"anchor":459,"footAnchor":456,"cellAnchor":470},{"sx":631,"sy":3,"sw":290,"sh":305,"coreHeight":300,"coreAnchor":775,"softBottom":2,"anchor":776,"footAnchor":759,"cellAnchor":783.5},{"sx":940,"sy":0,"sw":314,"sh":306,"coreHeight":297,"coreAnchor":1095,"softBottom":1,"anchor":1097,"footAnchor":1073,"cellAnchor":1097}],[{"sx":40,"sy":312,"sw":201,"sh":306,"coreHeight":280,"coreAnchor":141,"softBottom":2,"anchor":140.5,"footAnchor":140.5,"cellAnchor":156.5},{"sx":321,"sy":312,"sw":281,"sh":306,"coreHeight":304,"coreAnchor":465.5,"softBottom":2,"anchor":461.5,"footAnchor":456,"cellAnchor":470},{"sx":627,"sy":358,"sw":310,"sh":262,"coreHeight":246,"coreAnchor":784,"softBottom":3,"anchor":782,"footAnchor":787.5,"cellAnchor":783.5},{"sx":960,"sy":350,"sw":275,"sh":263,"coreHeight":261,"coreAnchor":1097.5,"softBottom":1,"anchor":1097.5,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":7,"sy":629,"sw":285,"sh":306,"coreHeight":294,"coreAnchor":152,"softBottom":1,"anchor":149.5,"footAnchor":151.5,"cellAnchor":156.5},{"sx":314,"sy":626,"sw":296,"sh":308,"coreHeight":306,"coreAnchor":465,"softBottom":2,"anchor":462,"footAnchor":445.5,"cellAnchor":461.5},{"sx":610,"sy":626,"sw":337,"sh":308,"coreHeight":302,"coreAnchor":778.5,"softBottom":2,"anchor":778.5,"footAnchor":760.5,"cellAnchor":778.5},{"sx":947,"sy":636,"sw":302,"sh":295,"coreHeight":292,"coreAnchor":1096.5,"softBottom":1,"anchor":1098,"footAnchor":1074,"cellAnchor":1100.5}],[{"sx":0,"sy":947,"sw":231,"sh":307,"coreHeight":303,"coreAnchor":159.5,"softBottom":2,"anchor":115.5,"footAnchor":157,"cellAnchor":156.5},{"sx":380,"sy":950,"sw":169,"sh":304,"coreHeight":299,"coreAnchor":465.5,"softBottom":3,"anchor":464.5,"footAnchor":465,"cellAnchor":470},{"sx":692,"sy":938,"sw":170,"sh":316,"coreHeight":311,"coreAnchor":777.5,"softBottom":4,"anchor":777,"footAnchor":778,"cellAnchor":783.5},{"sx":955,"sy":944,"sw":299,"sh":310,"coreHeight":306,"coreAnchor":1091,"softBottom":2,"anchor":1104.5,"footAnchor":1096,"cellAnchor":1097}]],"refHeight":303}},"SPRITE_SPORT_PILOT:MALINGEE":{"sig":[373819,"QYj0+fSUCBYuTM9MtFYagx+xFGBtaQEOjQAV0EhcQ+bfvzJ4NxJ2jaYqT0MhHGFMO5j/7jzjWQ9AAAA="],"geometry":{"rows":[[{"sx":68,"sy":18,"sw":184,"sh":291,"coreHeight":289,"coreAnchor":160,"softBottom":1,"anchor":160,"footAnchor":159,"cellAnchor":156.5},{"sx":413,"sy":15,"sw":123,"sh":293,"coreHeight":291,"coreAnchor":474,"softBottom":1,"anchor":474.5,"footAnchor":467,"cellAnchor":470},{"sx":696,"sy":16,"sw":192,"sh":292,"coreHeight":289,"coreAnchor":792,"softBottom":1,"anchor":792,"footAnchor":791.5,"cellAnchor":783.5},{"sx":1033,"sy":15,"sw":115,"sh":291,"coreHeight":288,"coreAnchor":1090.5,"softBottom":1,"anchor":1090.5,"footAnchor":1094,"cellAnchor":1097}],[{"sx":70,"sy":331,"sw":184,"sh":283,"coreHeight":280,"coreAnchor":162,"softBottom":2,"anchor":162,"footAnchor":161.5,"cellAnchor":156.5},{"sx":376,"sy":332,"sw":191,"sh":281,"coreHeight":278,"coreAnchor":472,"softBottom":1,"anchor":471.5,"footAnchor":471.5,"cellAnchor":470},{"sx":689,"sy":332,"sw":219,"sh":282,"coreHeight":279,"coreAnchor":798,"softBottom":2,"anchor":798.5,"footAnchor":783.5,"cellAnchor":783.5},{"sx":1010,"sy":331,"sw":184,"sh":282,"coreHeight":279,"coreAnchor":1102,"softBottom":1,"anchor":1102,"footAnchor":1101.5,"cellAnchor":1097}],[{"sx":90,"sy":640,"sw":139,"sh":294,"coreHeight":291,"coreAnchor":160,"softBottom":2,"anchor":159.5,"footAnchor":130.5,"cellAnchor":156.5},{"sx":347,"sy":646,"sw":239,"sh":289,"coreHeight":287,"coreAnchor":466.5,"softBottom":1,"anchor":466.5,"footAnchor":418.5,"cellAnchor":470},{"sx":708,"sy":640,"sw":133,"sh":294,"coreHeight":291,"coreAnchor":775,"softBottom":1,"anchor":774.5,"footAnchor":759,"cellAnchor":783.5},{"sx":1022,"sy":636,"sw":137,"sh":199,"coreHeight":195,"coreAnchor":1090.5,"softBottom":1,"anchor":1090.5,"footAnchor":1084.5,"cellAnchor":1097}],[{"sx":68,"sy":968,"sw":196,"sh":272,"coreHeight":269,"coreAnchor":165.5,"softBottom":2,"anchor":166,"footAnchor":179.5,"cellAnchor":156.5},{"sx":336,"sy":1019,"sw":262,"sh":189,"coreHeight":187,"coreAnchor":467.5,"softBottom":1,"anchor":467,"footAnchor":542,"cellAnchor":470},{"sx":629,"sy":1169,"sw":314,"sh":72,"coreHeight":68,"coreAnchor":786.5,"softBottom":1,"anchor":786,"footAnchor":747,"cellAnchor":785},{"sx":1010,"sy":946,"sw":190,"sh":299,"coreHeight":296,"coreAnchor":1105,"softBottom":1,"anchor":1105,"footAnchor":1104.5,"cellAnchor":1098.5}]],"refHeight":280}},"SPRITE_SPECIAL_PILOT:MALINGEE":{"sig":[642911,"eHNf/2565ti+iAAGMhf0tvz94LCg6wS1hhtd0Q8/zGH/6qgK4FHJA62mERjtkteKbs+crw6vAyZIYAAA"],"geometry":{"rows":[[{"sx":54,"sy":22,"sw":190,"sh":283,"coreHeight":280,"coreAnchor":149,"softBottom":1,"anchor":149,"footAnchor":148.5,"cellAnchor":156.5},{"sx":339,"sy":34,"sw":223,"sh":271,"coreHeight":267,"coreAnchor":450,"softBottom":1,"anchor":450.5,"footAnchor":432,"cellAnchor":459.5},{"sx":606,"sy":49,"sw":332,"sh":256,"coreHeight":253,"coreAnchor":769.5,"softBottom":1,"anchor":772,"footAnchor":711.5,"cellAnchor":773},{"sx":960,"sy":40,"sw":238,"sh":264,"coreHeight":261,"coreAnchor":1078,"softBottom":1,"anchor":1079,"footAnchor":1064.5,"cellAnchor":1097}],[{"sx":55,"sy":340,"sw":207,"sh":273,"coreHeight":270,"coreAnchor":158,"softBottom":1,"anchor":158.5,"footAnchor":154.5,"cellAnchor":156.5},{"sx":342,"sy":341,"sw":280,"sh":274,"coreHeight":271,"coreAnchor":462.5,"softBottom":1,"anchor":482,"footAnchor":446.5,"cellAnchor":467.5},{"sx":622,"sy":336,"sw":316,"sh":280,"coreHeight":272,"coreAnchor":778.5,"softBottom":2,"anchor":780,"footAnchor":762,"cellAnchor":781},{"sx":972,"sy":338,"sw":220,"sh":274,"coreHeight":271,"coreAnchor":1081.5,"softBottom":1,"anchor":1082,"footAnchor":1080,"cellAnchor":1097}],[{"sx":54,"sy":704,"sw":215,"sh":216,"coreHeight":212,"coreAnchor":160,"softBottom":1,"anchor":161.5,"footAnchor":158.5,"cellAnchor":156.5},{"sx":365,"sy":658,"sw":262,"sh":270,"coreHeight":267,"coreAnchor":466,"softBottom":1,"anchor":496,"footAnchor":465.5,"cellAnchor":470},{"sx":627,"sy":627,"sw":309,"sh":313,"coreHeight":303,"coreAnchor":778,"softBottom":10,"anchor":781.5,"footAnchor":783,"cellAnchor":783.5},{"sx":992,"sy":660,"sw":191,"sh":268,"coreHeight":264,"coreAnchor":1089,"softBottom":2,"anchor":1087.5,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":92,"sy":960,"sw":142,"sh":290,"coreHeight":287,"coreAnchor":163,"softBottom":1,"anchor":163,"footAnchor":162.5,"cellAnchor":156.5},{"sx":383,"sy":967,"sw":162,"sh":283,"coreHeight":279,"coreAnchor":464,"softBottom":2,"anchor":464,"footAnchor":463.5,"cellAnchor":470},{"sx":657,"sy":940,"sw":231,"sh":311,"coreHeight":303,"coreAnchor":775,"softBottom":1,"anchor":772.5,"footAnchor":777.5,"cellAnchor":783.5},{"sx":1011,"sy":944,"sw":172,"sh":306,"coreHeight":302,"coreAnchor":1097,"softBottom":2,"anchor":1097,"footAnchor":1096.5,"cellAnchor":1097}]],"refHeight":289.92}},"SPRITE_ARMOUR_PILOT:MALINGEE":{"sig":[471023,"+ttnlELMPiTQHcxBKxeEkjtq9vqAdYBYAAACK+ja70Xv0bJfn68zyqW01kQbDuY3klkAAEiLdgAAAA=="],"geometry":{"rows":[[{"sx":54,"sy":14,"sw":210,"sh":292,"coreHeight":289,"coreAnchor":159,"softBottom":2,"anchor":159,"footAnchor":161,"cellAnchor":156.5},{"sx":378,"sy":14,"sw":196,"sh":292,"coreHeight":290,"coreAnchor":476,"softBottom":1,"anchor":476,"footAnchor":465,"cellAnchor":470},{"sx":690,"sy":14,"sw":197,"sh":292,"coreHeight":289,"coreAnchor":788.5,"softBottom":2,"anchor":788.5,"footAnchor":790.5,"cellAnchor":783.5},{"sx":1011,"sy":16,"sw":189,"sh":290,"coreHeight":286,"coreAnchor":1105.5,"softBottom":2,"anchor":1105.5,"footAnchor":1105,"cellAnchor":1097}],[{"sx":57,"sy":335,"sw":205,"sh":280,"coreHeight":278,"coreAnchor":159,"softBottom":1,"anchor":159.5,"footAnchor":163,"cellAnchor":156.5},{"sx":362,"sy":339,"sw":211,"sh":275,"coreHeight":273,"coreAnchor":468,"softBottom":1,"anchor":467.5,"footAnchor":471.5,"cellAnchor":470},{"sx":672,"sy":341,"sw":230,"sh":272,"coreHeight":270,"coreAnchor":787,"softBottom":1,"anchor":787,"footAnchor":783.5,"cellAnchor":783.5},{"sx":1000,"sy":338,"sw":200,"sh":275,"coreHeight":273,"coreAnchor":1099.5,"softBottom":1,"anchor":1100,"footAnchor":1099,"cellAnchor":1097}],[{"sx":61,"sy":646,"sw":179,"sh":284,"coreHeight":282,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":150.5,"cellAnchor":156.5},{"sx":350,"sy":644,"sw":246,"sh":288,"coreHeight":284,"coreAnchor":472.5,"softBottom":2,"anchor":473,"footAnchor":451.5,"cellAnchor":470},{"sx":672,"sy":648,"sw":180,"sh":284,"coreHeight":280,"coreAnchor":762,"softBottom":2,"anchor":762,"footAnchor":761.5,"cellAnchor":783.5},{"sx":968,"sy":648,"sw":202,"sh":190,"coreHeight":188,"coreAnchor":1068.5,"softBottom":1,"anchor":1069,"footAnchor":1059.5,"cellAnchor":1097}],[{"sx":38,"sy":968,"sw":252,"sh":276,"coreHeight":273,"coreAnchor":164,"softBottom":1,"anchor":164,"footAnchor":193,"cellAnchor":156.5},{"sx":316,"sy":990,"sw":293,"sh":205,"coreHeight":203,"coreAnchor":462.5,"softBottom":1,"anchor":462.5,"footAnchor":492,"cellAnchor":470},{"sx":639,"sy":1112,"sw":291,"sh":97,"coreHeight":92,"coreAnchor":784.5,"softBottom":3,"anchor":784.5,"footAnchor":720,"cellAnchor":783.5},{"sx":1004,"sy":941,"sw":176,"sh":308,"coreHeight":306,"coreAnchor":1092,"softBottom":1,"anchor":1092,"footAnchor":1103.5,"cellAnchor":1097}]],"refHeight":278}},"SPRITE_ARMOUR_SPECIAL_PILOT:MALINGEE":{"sig":[959399,"mfLEHoCD0HAu3ayRankBNi6445hZfYwQkQ0sAABc7nC7eAKQgAAACR2BDRAAAKt6RjIAAAHy2ngAAA=="],"geometry":{"rows":[[{"sx":28,"sy":38,"sw":241,"sh":264,"coreHeight":262,"coreAnchor":148.5,"softBottom":1,"anchor":148.5,"footAnchor":137.5,"cellAnchor":156.5},{"sx":330,"sy":17,"sw":296,"sh":285,"coreHeight":281,"coreAnchor":463,"softBottom":1,"anchor":478,"footAnchor":464.5,"cellAnchor":469.5},{"sx":626,"sy":9,"sw":314,"sh":293,"coreHeight":285,"coreAnchor":783,"softBottom":3,"anchor":783,"footAnchor":767.5,"cellAnchor":783},{"sx":940,"sy":39,"sw":289,"sh":263,"coreHeight":261,"coreAnchor":1098.5,"softBottom":1,"anchor":1084.5,"footAnchor":1081.5,"cellAnchor":1097}],[{"sx":23,"sy":352,"sw":239,"sh":252,"coreHeight":249,"coreAnchor":142,"softBottom":1,"anchor":142.5,"footAnchor":136,"cellAnchor":156.5},{"sx":313,"sy":356,"sw":311,"sh":247,"coreHeight":244,"coreAnchor":466,"softBottom":1,"anchor":468.5,"footAnchor":459,"cellAnchor":470},{"sx":627,"sy":348,"sw":313,"sh":279,"coreHeight":253,"coreAnchor":784,"softBottom":24,"anchor":783.5,"footAnchor":770.5,"cellAnchor":783.5},{"sx":960,"sy":356,"sw":284,"sh":249,"coreHeight":246,"coreAnchor":1102.5,"softBottom":1,"anchor":1102,"footAnchor":1069.5,"cellAnchor":1097}],[{"sx":9,"sy":710,"sw":283,"sh":219,"coreHeight":214,"coreAnchor":150,"softBottom":3,"anchor":150.5,"footAnchor":145.5,"cellAnchor":156.5},{"sx":324,"sy":633,"sw":285,"sh":296,"coreHeight":283,"coreAnchor":465.5,"softBottom":3,"anchor":466.5,"footAnchor":470,"cellAnchor":470},{"sx":627,"sy":627,"sw":313,"sh":309,"coreHeight":301,"coreAnchor":783,"softBottom":5,"anchor":783.5,"footAnchor":782,"cellAnchor":783.5},{"sx":940,"sy":641,"sw":301,"sh":291,"coreHeight":276,"coreAnchor":1100,"softBottom":2,"anchor":1090.5,"footAnchor":1097,"cellAnchor":1097}],[{"sx":54,"sy":963,"sw":193,"sh":284,"coreHeight":281,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":162.5,"cellAnchor":156.5},{"sx":358,"sy":942,"sw":216,"sh":305,"coreHeight":298,"coreAnchor":465.5,"softBottom":1,"anchor":466,"footAnchor":458,"cellAnchor":470},{"sx":636,"sy":941,"sw":287,"sh":306,"coreHeight":297,"coreAnchor":778,"softBottom":1,"anchor":779.5,"footAnchor":781.5,"cellAnchor":783.5},{"sx":981,"sy":941,"sw":219,"sh":307,"coreHeight":297,"coreAnchor":1087.5,"softBottom":2,"anchor":1090.5,"footAnchor":1105.5,"cellAnchor":1097}]],"refHeight":285.12}},"SPRITE_SPORT_PILOT:OGUN":{"sig":[370275,"9wtJ8XSgBnPz0OPG5kcx99EY3yhY8L6anztMDkuZAAABD7hEKsos9Y68LWYW3wJRKI23dZeio1KAAAA="],"geometry":{"rows":[[{"sx":74,"sy":7,"sw":160,"sh":293,"coreHeight":290,"coreAnchor":154,"softBottom":2,"anchor":154,"footAnchor":153.5,"cellAnchor":156.5},{"sx":400,"sy":7,"sw":131,"sh":294,"coreHeight":292,"coreAnchor":465,"softBottom":1,"anchor":465.5,"footAnchor":460,"cellAnchor":470},{"sx":713,"sy":7,"sw":157,"sh":291,"coreHeight":289,"coreAnchor":791,"softBottom":1,"anchor":791.5,"footAnchor":790.5,"cellAnchor":783.5},{"sx":1034,"sy":7,"sw":101,"sh":291,"coreHeight":288,"coreAnchor":1085,"softBottom":1,"anchor":1084.5,"footAnchor":1086.5,"cellAnchor":1097}],[{"sx":63,"sy":324,"sw":175,"sh":288,"coreHeight":286,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":150,"cellAnchor":156.5},{"sx":369,"sy":324,"sw":189,"sh":289,"coreHeight":287,"coreAnchor":463,"softBottom":1,"anchor":463.5,"footAnchor":462.5,"cellAnchor":470},{"sx":682,"sy":330,"sw":224,"sh":283,"coreHeight":280,"coreAnchor":794,"softBottom":1,"anchor":794,"footAnchor":778.5,"cellAnchor":783.5},{"sx":1013,"sy":324,"sw":168,"sh":289,"coreHeight":286,"coreAnchor":1097,"softBottom":1,"anchor":1097,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":84,"sy":636,"sw":137,"sh":292,"coreHeight":288,"coreAnchor":152.5,"softBottom":2,"anchor":152.5,"footAnchor":124,"cellAnchor":156.5},{"sx":358,"sy":636,"sw":245,"sh":293,"coreHeight":290,"coreAnchor":480.5,"softBottom":1,"anchor":480.5,"footAnchor":417,"cellAnchor":470},{"sx":708,"sy":636,"sw":136,"sh":294,"coreHeight":291,"coreAnchor":776,"softBottom":1,"anchor":776,"footAnchor":743,"cellAnchor":783.5},{"sx":1025,"sy":629,"sw":129,"sh":213,"coreHeight":210,"coreAnchor":1089,"softBottom":1,"anchor":1089.5,"footAnchor":1077.5,"cellAnchor":1097}],[{"sx":48,"sy":958,"sw":203,"sh":289,"coreHeight":287,"coreAnchor":150,"softBottom":1,"anchor":149.5,"footAnchor":168.5,"cellAnchor":156.5},{"sx":316,"sy":988,"sw":295,"sh":209,"coreHeight":207,"coreAnchor":463,"softBottom":1,"anchor":463.5,"footAnchor":531,"cellAnchor":468.5},{"sx":624,"sy":1144,"sw":320,"sh":78,"coreHeight":76,"coreAnchor":784,"softBottom":1,"anchor":784,"footAnchor":747,"cellAnchor":784},{"sx":944,"sy":944,"sw":238,"sh":302,"coreHeight":300,"coreAnchor":1096.5,"softBottom":1,"anchor":1063,"footAnchor":1098,"cellAnchor":1099}]],"refHeight":286}},"SPRITE_SPECIAL_PILOT:OGUN":{"sig":[705823,"0qxoCY0gW5w8E+Vs/+sxg9gAAAcwAWgeCzPrwAAADqAAGJngAAEEsAAANszWBpcWsAAAANgJSmP1AAAA"],"geometry":{"rows":[[{"sx":70,"sy":10,"sw":172,"sh":288,"coreHeight":285,"coreAnchor":156,"softBottom":1,"anchor":156,"footAnchor":155.5,"cellAnchor":156.5},{"sx":324,"sy":10,"sw":300,"sh":288,"coreHeight":285,"coreAnchor":439.5,"softBottom":1,"anchor":474,"footAnchor":461,"cellAnchor":468.5},{"sx":624,"sy":34,"sw":316,"sh":262,"coreHeight":260,"coreAnchor":781,"softBottom":1,"anchor":782,"footAnchor":737,"cellAnchor":782},{"sx":987,"sy":11,"sw":198,"sh":287,"coreHeight":284,"coreAnchor":1088.5,"softBottom":2,"anchor":1086,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":47,"sy":328,"sw":210,"sh":285,"coreHeight":282,"coreAnchor":149,"softBottom":1,"anchor":152,"footAnchor":148.5,"cellAnchor":156.5},{"sx":351,"sy":315,"sw":270,"sh":297,"coreHeight":293,"coreAnchor":469.5,"softBottom":1,"anchor":486,"footAnchor":458.5,"cellAnchor":467},{"sx":621,"sy":383,"sw":318,"sh":244,"coreHeight":232,"coreAnchor":772,"softBottom":10,"anchor":780,"footAnchor":767,"cellAnchor":780.5},{"sx":951,"sy":368,"sw":271,"sh":240,"coreHeight":237,"coreAnchor":1086.5,"softBottom":2,"anchor":1086.5,"footAnchor":1066.5,"cellAnchor":1097}],[{"sx":50,"sy":662,"sw":202,"sh":270,"coreHeight":267,"coreAnchor":151,"softBottom":1,"anchor":151,"footAnchor":156,"cellAnchor":156.5},{"sx":318,"sy":628,"sw":309,"sh":305,"coreHeight":299,"coreAnchor":450.5,"softBottom":1,"anchor":472.5,"footAnchor":449.5,"cellAnchor":470},{"sx":627,"sy":627,"sw":310,"sh":309,"coreHeight":303,"coreAnchor":780,"softBottom":5,"anchor":782,"footAnchor":779.5,"cellAnchor":783.5},{"sx":953,"sy":658,"sw":265,"sh":274,"coreHeight":266,"coreAnchor":1084.5,"softBottom":1,"anchor":1085.5,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":79,"sy":960,"sw":181,"sh":286,"coreHeight":283,"coreAnchor":170,"softBottom":1,"anchor":169.5,"footAnchor":166.5,"cellAnchor":156.5},{"sx":381,"sy":963,"sw":171,"sh":284,"coreHeight":282,"coreAnchor":466.5,"softBottom":1,"anchor":466.5,"footAnchor":466,"cellAnchor":470},{"sx":691,"sy":967,"sw":177,"sh":280,"coreHeight":277,"coreAnchor":780,"softBottom":1,"anchor":779.5,"footAnchor":779.5,"cellAnchor":783.5},{"sx":1004,"sy":947,"sw":182,"sh":300,"coreHeight":297,"coreAnchor":1095,"softBottom":1,"anchor":1095,"footAnchor":1094.5,"cellAnchor":1097}]],"refHeight":285.12}},"SPRITE_ARMOUR_PILOT:OGUN":{"sig":[544303,"M/NP0YrS90T1f/Qd94iQtCeiVf7DV1/z+DRuKWrP+adSFCplzCxx6c+9qa1LiJGP+lr0AcEHwAAAAA=="],"geometry":{"rows":[[{"sx":43,"sy":16,"sw":209,"sh":286,"coreHeight":282,"coreAnchor":146,"softBottom":1,"anchor":147.5,"footAnchor":156.5,"cellAnchor":156.5},{"sx":359,"sy":17,"sw":207,"sh":285,"coreHeight":279,"coreAnchor":460,"softBottom":1,"anchor":462.5,"footAnchor":484.5,"cellAnchor":470},{"sx":672,"sy":18,"sw":210,"sh":284,"coreHeight":277,"coreAnchor":774,"softBottom":1,"anchor":777,"footAnchor":797,"cellAnchor":783.5},{"sx":978,"sy":17,"sw":234,"sh":283,"coreHeight":276,"coreAnchor":1094.5,"softBottom":1,"anchor":1095,"footAnchor":1124.5,"cellAnchor":1097}],[{"sx":42,"sy":317,"sw":209,"sh":299,"coreHeight":289,"coreAnchor":146.5,"softBottom":2,"anchor":146.5,"footAnchor":158,"cellAnchor":156.5},{"sx":326,"sy":319,"sw":238,"sh":296,"coreHeight":290,"coreAnchor":445.5,"softBottom":1,"anchor":445,"footAnchor":472,"cellAnchor":469.5},{"sx":626,"sy":317,"sw":276,"sh":297,"coreHeight":289,"coreAnchor":763.5,"softBottom":1,"anchor":764,"footAnchor":792.5,"cellAnchor":783},{"sx":967,"sy":318,"sw":221,"sh":297,"coreHeight":288,"coreAnchor":1077.5,"softBottom":1,"anchor":1077.5,"footAnchor":1100,"cellAnchor":1097}],[{"sx":42,"sy":631,"sw":173,"sh":300,"coreHeight":288,"coreAnchor":128.5,"softBottom":1,"anchor":128.5,"footAnchor":145,"cellAnchor":156.5},{"sx":332,"sy":633,"sw":288,"sh":299,"coreHeight":292,"coreAnchor":476.5,"softBottom":2,"anchor":476,"footAnchor":428.5,"cellAnchor":470},{"sx":671,"sy":632,"sw":182,"sh":300,"coreHeight":294,"coreAnchor":762.5,"softBottom":2,"anchor":762,"footAnchor":774,"cellAnchor":783.5},{"sx":961,"sy":627,"sw":234,"sh":215,"coreHeight":209,"coreAnchor":1078,"softBottom":2,"anchor":1078,"footAnchor":1063.5,"cellAnchor":1097}],[{"sx":29,"sy":977,"sw":233,"sh":265,"coreHeight":259,"coreAnchor":145.5,"softBottom":1,"anchor":145.5,"footAnchor":187,"cellAnchor":156.5},{"sx":321,"sy":980,"sw":290,"sh":224,"coreHeight":213,"coreAnchor":466.5,"softBottom":2,"anchor":466,"footAnchor":484,"cellAnchor":470},{"sx":628,"sy":1151,"sw":297,"sh":83,"coreHeight":79,"coreAnchor":775.5,"softBottom":3,"anchor":776.5,"footAnchor":661.5,"cellAnchor":783.5},{"sx":974,"sy":940,"sw":214,"sh":310,"coreHeight":305,"coreAnchor":1081.5,"softBottom":2,"anchor":1081,"footAnchor":1114.5,"cellAnchor":1097}]],"refHeight":289}},"SPRITE_ARMOUR_SPECIAL_PILOT:OGUN":{"sig":[889847,"eT3Iuc5EhK/b4ddmPliQHRS/djAAAAAAABZsCNrAeAAAAAACVt5IvDI2AAAAA1+e451iwAo9AAAGA0AA"],"geometry":{"rows":[[{"sx":28,"sy":15,"sw":222,"sh":271,"coreHeight":262,"coreAnchor":138.5,"softBottom":1,"anchor":139,"footAnchor":166.5,"cellAnchor":156.5},{"sx":322,"sy":46,"sw":297,"sh":238,"coreHeight":234,"coreAnchor":471,"softBottom":2,"anchor":470.5,"footAnchor":460.5,"cellAnchor":470},{"sx":627,"sy":42,"sw":314,"sh":238,"coreHeight":235,"coreAnchor":785.5,"softBottom":1,"anchor":784,"footAnchor":752,"cellAnchor":784},{"sx":941,"sy":15,"sw":258,"sh":268,"coreHeight":262,"coreAnchor":1087.5,"softBottom":1,"anchor":1070,"footAnchor":1109.5,"cellAnchor":1097.5}],[{"sx":38,"sy":329,"sw":237,"sh":267,"coreHeight":262,"coreAnchor":156,"softBottom":2,"anchor":156.5,"footAnchor":166.5,"cellAnchor":156.5},{"sx":320,"sy":313,"sw":266,"sh":314,"coreHeight":279,"coreAnchor":448.5,"softBottom":32,"anchor":453,"footAnchor":470,"cellAnchor":469},{"sx":625,"sy":333,"sw":315,"sh":294,"coreHeight":230,"coreAnchor":781.5,"softBottom":16,"anchor":782.5,"footAnchor":784,"cellAnchor":782.5},{"sx":940,"sy":322,"sw":249,"sh":272,"coreHeight":263,"coreAnchor":1080.5,"softBottom":1,"anchor":1064.5,"footAnchor":1105.5,"cellAnchor":1097}],[{"sx":31,"sy":631,"sw":282,"sh":291,"coreHeight":286,"coreAnchor":153.5,"softBottom":2,"anchor":172,"footAnchor":170.5,"cellAnchor":156.5},{"sx":313,"sy":627,"sw":283,"sh":295,"coreHeight":294,"coreAnchor":449.5,"softBottom":1,"anchor":454.5,"footAnchor":457,"cellAnchor":469},{"sx":625,"sy":627,"sw":316,"sh":292,"coreHeight":287,"coreAnchor":783,"softBottom":3,"anchor":783,"footAnchor":776,"cellAnchor":783},{"sx":941,"sy":631,"sw":287,"sh":288,"coreHeight":282,"coreAnchor":1081,"softBottom":1,"anchor":1084.5,"footAnchor":1079.5,"cellAnchor":1097.5}],[{"sx":47,"sy":969,"sw":196,"sh":280,"coreHeight":273,"coreAnchor":145,"softBottom":1,"anchor":145,"footAnchor":176.5,"cellAnchor":156.5},{"sx":344,"sy":941,"sw":204,"sh":307,"coreHeight":298,"coreAnchor":445.5,"softBottom":2,"anchor":446,"footAnchor":466,"cellAnchor":470},{"sx":657,"sy":936,"sw":251,"sh":312,"coreHeight":309,"coreAnchor":781,"softBottom":2,"anchor":782.5,"footAnchor":812,"cellAnchor":783.5},{"sx":978,"sy":936,"sw":216,"sh":312,"coreHeight":310,"coreAnchor":1086,"softBottom":1,"anchor":1086,"footAnchor":1121,"cellAnchor":1097}]],"refHeight":297.59999999999997}},"SPRITE_SPORT_PILOT:PAYAK":{"sig":[382507,"c2OmZY7XjrdlsLj9qTjBh2F1TmN7rQlwERVIWwAAovD6zGpPQccfse6NhYu4YpfANDGMAqR5HAAAAAA="],"geometry":{"rows":[[{"sx":77,"sy":22,"sw":176,"sh":282,"coreHeight":278,"coreAnchor":165,"softBottom":2,"anchor":165,"footAnchor":164.5,"cellAnchor":155.5},{"sx":401,"sy":21,"sw":131,"sh":283,"coreHeight":281,"coreAnchor":466,"softBottom":1,"anchor":466.5,"footAnchor":458.5,"cellAnchor":467},{"sx":690,"sy":21,"sw":174,"sh":280,"coreHeight":277,"coreAnchor":776.5,"softBottom":1,"anchor":777,"footAnchor":776,"cellAnchor":778.5},{"sx":994,"sy":23,"sw":159,"sh":280,"coreHeight":277,"coreAnchor":1074,"softBottom":1,"anchor":1073.5,"footAnchor":1069.5,"cellAnchor":1090}],[{"sx":73,"sy":334,"sw":169,"sh":282,"coreHeight":278,"coreAnchor":157.5,"softBottom":2,"anchor":157.5,"footAnchor":157,"cellAnchor":155.5},{"sx":368,"sy":337,"sw":189,"sh":279,"coreHeight":275,"coreAnchor":463,"softBottom":2,"anchor":462.5,"footAnchor":462.5,"cellAnchor":467},{"sx":660,"sy":337,"sw":232,"sh":279,"coreHeight":275,"coreAnchor":776,"softBottom":2,"anchor":776,"footAnchor":756.5,"cellAnchor":778.5},{"sx":992,"sy":334,"sw":177,"sh":281,"coreHeight":278,"coreAnchor":1080.5,"softBottom":1,"anchor":1080.5,"footAnchor":1080,"cellAnchor":1090}],[{"sx":81,"sy":637,"sw":143,"sh":293,"coreHeight":290,"coreAnchor":152.5,"softBottom":1,"anchor":152.5,"footAnchor":140.5,"cellAnchor":155.5},{"sx":342,"sy":642,"sw":248,"sh":286,"coreHeight":283,"coreAnchor":466.5,"softBottom":2,"anchor":466,"footAnchor":417.5,"cellAnchor":467},{"sx":676,"sy":640,"sw":150,"sh":288,"coreHeight":285,"coreAnchor":751.5,"softBottom":1,"anchor":751,"footAnchor":724.5,"cellAnchor":778.5},{"sx":1002,"sy":636,"sw":146,"sh":308,"coreHeight":194,"coreAnchor":1075,"softBottom":112,"anchor":1075,"footAnchor":1063.5,"cellAnchor":1090}],[{"sx":64,"sy":980,"sw":190,"sh":258,"coreHeight":255,"coreAnchor":160.5,"softBottom":1,"anchor":159,"footAnchor":172.5,"cellAnchor":155.5},{"sx":333,"sy":1012,"sw":261,"sh":160,"coreHeight":157,"coreAnchor":463,"softBottom":1,"anchor":463.5,"footAnchor":563,"cellAnchor":467},{"sx":623,"sy":1131,"sw":298,"sh":67,"coreHeight":64,"coreAnchor":772,"softBottom":1,"anchor":772,"footAnchor":790,"cellAnchor":778.5},{"sx":988,"sy":944,"sw":185,"sh":304,"coreHeight":302,"coreAnchor":1080.5,"softBottom":2,"anchor":1080.5,"footAnchor":1080,"cellAnchor":1090}]],"refHeight":278}},"SPRITE_SPECIAL_PILOT:PAYAK":{"sig":[708579,"L0tHSrQW8msG3Y2+ghnttpuOldzRaUyJx4C1iPEEKoC0E7pqb6ggATVSliAHdUph9UAOJ66ubWAAAAA="],"geometry":{"rows":[[{"sx":58,"sy":20,"sw":196,"sh":276,"coreHeight":273,"coreAnchor":156.5,"softBottom":1,"anchor":156,"footAnchor":156,"cellAnchor":156.5},{"sx":347,"sy":24,"sw":225,"sh":274,"coreHeight":270,"coreAnchor":465.5,"softBottom":2,"anchor":459.5,"footAnchor":465.5,"cellAnchor":470},{"sx":643,"sy":17,"sw":262,"sh":283,"coreHeight":279,"coreAnchor":782.5,"softBottom":2,"anchor":774,"footAnchor":740,"cellAnchor":783.5},{"sx":971,"sy":25,"sw":219,"sh":273,"coreHeight":268,"coreAnchor":1093.5,"softBottom":2,"anchor":1080.5,"footAnchor":1093,"cellAnchor":1097}],[{"sx":61,"sy":334,"sw":193,"sh":275,"coreHeight":272,"coreAnchor":157.5,"softBottom":1,"anchor":157.5,"footAnchor":157,"cellAnchor":156.5},{"sx":347,"sy":335,"sw":252,"sh":274,"coreHeight":271,"coreAnchor":471.5,"softBottom":1,"anchor":473,"footAnchor":436,"cellAnchor":470},{"sx":646,"sy":335,"sw":290,"sh":273,"coreHeight":264,"coreAnchor":804.5,"softBottom":2,"anchor":791,"footAnchor":734.5,"cellAnchor":783.5},{"sx":986,"sy":337,"sw":207,"sh":274,"coreHeight":270,"coreAnchor":1090,"softBottom":2,"anchor":1089.5,"footAnchor":1089.5,"cellAnchor":1097}],[{"sx":48,"sy":668,"sw":228,"sh":246,"coreHeight":243,"coreAnchor":162,"softBottom":1,"anchor":162,"footAnchor":161.5,"cellAnchor":156.5},{"sx":335,"sy":644,"sw":261,"sh":268,"coreHeight":263,"coreAnchor":467,"softBottom":2,"anchor":465.5,"footAnchor":461.5,"cellAnchor":470},{"sx":627,"sy":627,"sw":308,"sh":287,"coreHeight":283,"coreAnchor":781,"softBottom":2,"anchor":781,"footAnchor":781.5,"cellAnchor":783.5},{"sx":960,"sy":644,"sw":250,"sh":268,"coreHeight":229,"coreAnchor":1087,"softBottom":1,"anchor":1085,"footAnchor":1087,"cellAnchor":1097}],[{"sx":84,"sy":954,"sw":154,"sh":286,"coreHeight":283,"coreAnchor":161.5,"softBottom":2,"anchor":161,"footAnchor":161,"cellAnchor":156.5},{"sx":388,"sy":959,"sw":162,"sh":281,"coreHeight":276,"coreAnchor":469,"softBottom":2,"anchor":469,"footAnchor":468.5,"cellAnchor":470},{"sx":697,"sy":963,"sw":174,"sh":277,"coreHeight":274,"coreAnchor":784,"softBottom":1,"anchor":784,"footAnchor":783.5,"cellAnchor":783.5},{"sx":1010,"sy":943,"sw":183,"sh":299,"coreHeight":297,"coreAnchor":1102,"softBottom":1,"anchor":1101.5,"footAnchor":1101.5,"cellAnchor":1097}]],"refHeight":285.12}},"SPRITE_ARMOUR_PILOT:PAYAK":{"sig":[397703,"0IkEvJ+ifv0mQmFmqkPyo1cvABUpMoLZYYAAoTfdPFrMKZBImQMzhUnJYiPOU+GdBtA3Rl9khgAAAA=="],"geometry":{"rows":[[{"sx":69,"sy":16,"sw":183,"sh":290,"coreHeight":287,"coreAnchor":160.5,"softBottom":1,"anchor":160.5,"footAnchor":160,"cellAnchor":156.5},{"sx":405,"sy":15,"sw":109,"sh":289,"coreHeight":287,"coreAnchor":459.5,"softBottom":1,"anchor":459.5,"footAnchor":457.5,"cellAnchor":470},{"sx":688,"sy":17,"sw":198,"sh":289,"coreHeight":287,"coreAnchor":787,"softBottom":1,"anchor":787,"footAnchor":786.5,"cellAnchor":783.5},{"sx":1042,"sy":16,"sw":96,"sh":288,"coreHeight":285,"coreAnchor":1090,"softBottom":1,"anchor":1090,"footAnchor":1086,"cellAnchor":1097}],[{"sx":49,"sy":334,"sw":203,"sh":278,"coreHeight":276,"coreAnchor":150,"softBottom":1,"anchor":150.5,"footAnchor":149.5,"cellAnchor":156.5},{"sx":360,"sy":334,"sw":207,"sh":278,"coreHeight":276,"coreAnchor":463.5,"softBottom":1,"anchor":463.5,"footAnchor":463,"cellAnchor":470},{"sx":668,"sy":334,"sw":258,"sh":278,"coreHeight":276,"coreAnchor":796.5,"softBottom":1,"anchor":797,"footAnchor":777.5,"cellAnchor":783.5},{"sx":989,"sy":334,"sw":209,"sh":278,"coreHeight":276,"coreAnchor":1093.5,"softBottom":1,"anchor":1093.5,"footAnchor":1093,"cellAnchor":1097}],[{"sx":77,"sy":642,"sw":143,"sh":290,"coreHeight":288,"coreAnchor":148,"softBottom":1,"anchor":148.5,"footAnchor":118.5,"cellAnchor":156.5},{"sx":367,"sy":642,"sw":253,"sh":290,"coreHeight":287,"coreAnchor":493,"softBottom":1,"anchor":493.5,"footAnchor":427.5,"cellAnchor":470},{"sx":698,"sy":641,"sw":151,"sh":291,"coreHeight":289,"coreAnchor":773.5,"softBottom":1,"anchor":773.5,"footAnchor":757,"cellAnchor":783.5},{"sx":1009,"sy":633,"sw":141,"sh":227,"coreHeight":223,"coreAnchor":1079,"softBottom":2,"anchor":1079.5,"footAnchor":1074,"cellAnchor":1097}],[{"sx":49,"sy":978,"sw":196,"sh":258,"coreHeight":255,"coreAnchor":147.5,"softBottom":1,"anchor":147,"footAnchor":155,"cellAnchor":156.5},{"sx":313,"sy":1002,"sw":273,"sh":176,"coreHeight":173,"coreAnchor":449.5,"softBottom":1,"anchor":449.5,"footAnchor":552,"cellAnchor":465.5},{"sx":618,"sy":1153,"sw":333,"sh":80,"coreHeight":78,"coreAnchor":784.5,"softBottom":1,"anchor":784.5,"footAnchor":747,"cellAnchor":784.5},{"sx":951,"sy":940,"sw":238,"sh":296,"coreHeight":294,"coreAnchor":1098,"softBottom":1,"anchor":1070,"footAnchor":1095.5,"cellAnchor":1102.5}]],"refHeight":276}},"SPRITE_ARMOUR_SPECIAL_PILOT:PAYAK":{"sig":[856603,"WvX5qBjekoTfbDtnOUSpDiOHm6Vz5EnCsxgALy6Wbgtit73RXWT4hcgJQYHd7e5pd1NAAtbosOV1gAA="],"geometry":{"rows":[[{"sx":68,"sy":32,"sw":194,"sh":264,"coreHeight":260,"coreAnchor":165,"softBottom":2,"anchor":165,"footAnchor":164.5,"cellAnchor":156.5},{"sx":357,"sy":32,"sw":216,"sh":264,"coreHeight":260,"coreAnchor":465,"softBottom":2,"anchor":465,"footAnchor":473,"cellAnchor":470},{"sx":638,"sy":10,"sw":293,"sh":286,"coreHeight":279,"coreAnchor":784.5,"softBottom":1,"anchor":784.5,"footAnchor":776.5,"cellAnchor":783.5},{"sx":993,"sy":30,"sw":235,"sh":266,"coreHeight":263,"coreAnchor":1109.5,"softBottom":1,"anchor":1110.5,"footAnchor":1087.5,"cellAnchor":1097}],[{"sx":39,"sy":352,"sw":234,"sh":253,"coreHeight":250,"coreAnchor":152,"softBottom":1,"anchor":156,"footAnchor":149,"cellAnchor":156.5},{"sx":323,"sy":338,"sw":289,"sh":264,"coreHeight":261,"coreAnchor":465,"softBottom":1,"anchor":467.5,"footAnchor":494.5,"cellAnchor":470},{"sx":627,"sy":332,"sw":313,"sh":292,"coreHeight":263,"coreAnchor":784.5,"softBottom":21,"anchor":783.5,"footAnchor":751.5,"cellAnchor":783.5},{"sx":1015,"sy":341,"sw":216,"sh":264,"coreHeight":261,"coreAnchor":1121,"softBottom":1,"anchor":1123,"footAnchor":1111,"cellAnchor":1097}],[{"sx":38,"sy":649,"sw":243,"sh":274,"coreHeight":271,"coreAnchor":156.5,"softBottom":2,"anchor":159.5,"footAnchor":159,"cellAnchor":156.5},{"sx":317,"sy":632,"sw":284,"sh":290,"coreHeight":284,"coreAnchor":458,"softBottom":2,"anchor":459,"footAnchor":453,"cellAnchor":470},{"sx":627,"sy":624,"sw":313,"sh":308,"coreHeight":303,"coreAnchor":782.5,"softBottom":5,"anchor":783.5,"footAnchor":782.5,"cellAnchor":783.5},{"sx":954,"sy":635,"sw":270,"sh":285,"coreHeight":280,"coreAnchor":1090.5,"softBottom":2,"anchor":1089,"footAnchor":1096,"cellAnchor":1097}],[{"sx":90,"sy":964,"sw":154,"sh":279,"coreHeight":276,"coreAnchor":167,"softBottom":1,"anchor":167,"footAnchor":167,"cellAnchor":156.5},{"sx":389,"sy":964,"sw":170,"sh":280,"coreHeight":275,"coreAnchor":474,"softBottom":2,"anchor":474,"footAnchor":473.5,"cellAnchor":470},{"sx":684,"sy":962,"sw":196,"sh":281,"coreHeight":278,"coreAnchor":782,"softBottom":1,"anchor":782,"footAnchor":789.5,"cellAnchor":783.5},{"sx":1013,"sy":946,"sw":183,"sh":298,"coreHeight":293,"coreAnchor":1104.5,"softBottom":2,"anchor":1104.5,"footAnchor":1104,"cellAnchor":1097}]],"refHeight":281.28}},"SPRITE_SPORT_PILOT:SILA":{"sig":[368111,"PBcyYFyzD3TiAm30qIgdLJN89l1IvUFkhXA9bFj6AXgAEPkmq1CGU6pTLj2/bX+uORf1g8KUZd5zP4AA"],"geometry":{"rows":[[{"sx":79,"sy":8,"sw":150,"sh":301,"coreHeight":298,"coreAnchor":154,"softBottom":1,"anchor":154,"footAnchor":153.5,"cellAnchor":156.5},{"sx":404,"sy":8,"sw":123,"sh":297,"coreHeight":294,"coreAnchor":465.5,"softBottom":1,"anchor":465.5,"footAnchor":455,"cellAnchor":470},{"sx":693,"sy":8,"sw":141,"sh":297,"coreHeight":294,"coreAnchor":763.5,"softBottom":1,"anchor":763.5,"footAnchor":764.5,"cellAnchor":783.5},{"sx":1000,"sy":8,"sw":188,"sh":297,"coreHeight":294,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1092,"cellAnchor":1097}],[{"sx":55,"sy":323,"sw":186,"sh":290,"coreHeight":287,"coreAnchor":148,"softBottom":1,"anchor":148,"footAnchor":147.5,"cellAnchor":156.5},{"sx":359,"sy":323,"sw":195,"sh":291,"coreHeight":289,"coreAnchor":457,"softBottom":1,"anchor":456.5,"footAnchor":456.5,"cellAnchor":470},{"sx":676,"sy":323,"sw":234,"sh":291,"coreHeight":289,"coreAnchor":793,"softBottom":1,"anchor":793,"footAnchor":773.5,"cellAnchor":783.5},{"sx":993,"sy":322,"sw":191,"sh":292,"coreHeight":288,"coreAnchor":1089,"softBottom":2,"anchor":1088.5,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":80,"sy":635,"sw":138,"sh":297,"coreHeight":294,"coreAnchor":148.5,"softBottom":1,"anchor":149,"footAnchor":101,"cellAnchor":156.5},{"sx":345,"sy":638,"sw":248,"sh":294,"coreHeight":292,"coreAnchor":469,"softBottom":1,"anchor":469,"footAnchor":403.5,"cellAnchor":470},{"sx":700,"sy":634,"sw":122,"sh":299,"coreHeight":297,"coreAnchor":761.5,"softBottom":1,"anchor":761,"footAnchor":748.5,"cellAnchor":783.5},{"sx":988,"sy":637,"sw":196,"sh":195,"coreHeight":192,"coreAnchor":1086,"softBottom":2,"anchor":1086,"footAnchor":1076,"cellAnchor":1097}],[{"sx":70,"sy":955,"sw":173,"sh":289,"coreHeight":287,"coreAnchor":157,"softBottom":1,"anchor":156.5,"footAnchor":164.5,"cellAnchor":156.5},{"sx":331,"sy":1003,"sw":255,"sh":187,"coreHeight":183,"coreAnchor":458.5,"softBottom":1,"anchor":458.5,"footAnchor":518.5,"cellAnchor":462.5},{"sx":612,"sy":1173,"sw":321,"sh":62,"coreHeight":60,"coreAnchor":772,"softBottom":1,"anchor":772.5,"footAnchor":830.5,"cellAnchor":776},{"sx":1006,"sy":940,"sw":181,"sh":305,"coreHeight":302,"coreAnchor":1096.5,"softBottom":1,"anchor":1096.5,"footAnchor":1096,"cellAnchor":1097}]],"refHeight":287}},"SPRITE_SPECIAL_PILOT:SILA":{"sig":[657563,"N29mL1uW/0WUFvP6xs6XTq96YOYAB5k4exNAAYynEqFCnBArx0Ks/DAJGAtV4whV6GEsbiJXZ3AAAAA="],"geometry":{"rows":[[{"sx":45,"sy":36,"sw":234,"sh":266,"coreHeight":262,"coreAnchor":162,"softBottom":1,"anchor":162,"footAnchor":151.5,"cellAnchor":156.5},{"sx":313,"sy":38,"sw":261,"sh":263,"coreHeight":259,"coreAnchor":443.5,"softBottom":1,"anchor":443.5,"footAnchor":463.5,"cellAnchor":470},{"sx":632,"sy":16,"sw":308,"sh":286,"coreHeight":267,"coreAnchor":787,"softBottom":1,"anchor":786,"footAnchor":742.5,"cellAnchor":783.5},{"sx":972,"sy":42,"sw":265,"sh":260,"coreHeight":257,"coreAnchor":1104,"softBottom":1,"anchor":1104.5,"footAnchor":1083,"cellAnchor":1097}],[{"sx":43,"sy":362,"sw":221,"sh":252,"coreHeight":249,"coreAnchor":153.5,"softBottom":1,"anchor":153.5,"footAnchor":153,"cellAnchor":156.5},{"sx":347,"sy":318,"sw":255,"sh":296,"coreHeight":293,"coreAnchor":473.5,"softBottom":1,"anchor":474.5,"footAnchor":459.5,"cellAnchor":470},{"sx":632,"sy":361,"sw":308,"sh":266,"coreHeight":226,"coreAnchor":783.5,"softBottom":10,"anchor":786,"footAnchor":781.5,"cellAnchor":783.5},{"sx":973,"sy":364,"sw":275,"sh":246,"coreHeight":242,"coreAnchor":1108,"softBottom":1,"anchor":1110.5,"footAnchor":1103,"cellAnchor":1097}],[{"sx":49,"sy":667,"sw":224,"sh":260,"coreHeight":257,"coreAnchor":163,"softBottom":1,"anchor":161,"footAnchor":157.5,"cellAnchor":156.5},{"sx":331,"sy":640,"sw":251,"sh":288,"coreHeight":275,"coreAnchor":455.5,"softBottom":2,"anchor":456.5,"footAnchor":449.5,"cellAnchor":469.5},{"sx":626,"sy":627,"sw":314,"sh":302,"coreHeight":298,"coreAnchor":782.5,"softBottom":1,"anchor":783,"footAnchor":763.5,"cellAnchor":783},{"sx":977,"sy":649,"sw":256,"sh":279,"coreHeight":270,"coreAnchor":1096,"softBottom":2,"anchor":1105,"footAnchor":1095,"cellAnchor":1097}],[{"sx":91,"sy":958,"sw":138,"sh":283,"coreHeight":280,"coreAnchor":160,"softBottom":1,"anchor":160,"footAnchor":159.5,"cellAnchor":156.5},{"sx":384,"sy":955,"sw":168,"sh":288,"coreHeight":285,"coreAnchor":468,"softBottom":1,"anchor":468,"footAnchor":467.5,"cellAnchor":470},{"sx":698,"sy":966,"sw":184,"sh":277,"coreHeight":274,"coreAnchor":790.5,"softBottom":1,"anchor":790,"footAnchor":790,"cellAnchor":783.5},{"sx":1027,"sy":942,"sw":165,"sh":301,"coreHeight":298,"coreAnchor":1109.5,"softBottom":1,"anchor":1109.5,"footAnchor":1109,"cellAnchor":1097}]],"refHeight":286.08}},"SPRITE_ARMOUR_PILOT:SILA":{"sig":[455623,"G7Ny+FSyT2lBkdqDJHeOKEAsVENwu7ft+1ovfrN/fx9HQWuVJt+5ozqEdo2t///uIEdFaX3imHfE/AAA"],"geometry":{"rows":[[{"sx":74,"sy":12,"sw":150,"sh":293,"coreHeight":290,"coreAnchor":149.5,"softBottom":2,"anchor":149,"footAnchor":155,"cellAnchor":156.5},{"sx":389,"sy":12,"sw":164,"sh":291,"coreHeight":288,"coreAnchor":471,"softBottom":1,"anchor":471,"footAnchor":470,"cellAnchor":470},{"sx":698,"sy":13,"sw":179,"sh":289,"coreHeight":287,"coreAnchor":787.5,"softBottom":1,"anchor":787.5,"footAnchor":783.5,"cellAnchor":783.5},{"sx":1013,"sy":13,"sw":151,"sh":287,"coreHeight":285,"coreAnchor":1088,"softBottom":1,"anchor":1088.5,"footAnchor":1087.5,"cellAnchor":1097}],[{"sx":39,"sy":329,"sw":223,"sh":284,"coreHeight":282,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":159.5,"cellAnchor":156.5},{"sx":356,"sy":332,"sw":230,"sh":282,"coreHeight":279,"coreAnchor":471.5,"softBottom":2,"anchor":471,"footAnchor":470.5,"cellAnchor":470},{"sx":656,"sy":332,"sw":268,"sh":282,"coreHeight":280,"coreAnchor":790,"softBottom":1,"anchor":790,"footAnchor":762.5,"cellAnchor":783.5},{"sx":976,"sy":330,"sw":228,"sh":282,"coreHeight":279,"coreAnchor":1090,"softBottom":1,"anchor":1090,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":62,"sy":632,"sw":162,"sh":292,"coreHeight":290,"coreAnchor":143,"softBottom":1,"anchor":143,"footAnchor":115,"cellAnchor":156.5},{"sx":346,"sy":636,"sw":254,"sh":290,"coreHeight":287,"coreAnchor":472.5,"softBottom":2,"anchor":473,"footAnchor":424.5,"cellAnchor":470},{"sx":684,"sy":632,"sw":157,"sh":297,"coreHeight":294,"coreAnchor":762.5,"softBottom":1,"anchor":762.5,"footAnchor":748,"cellAnchor":783.5},{"sx":992,"sy":632,"sw":179,"sh":193,"coreHeight":191,"coreAnchor":1081,"softBottom":1,"anchor":1081.5,"footAnchor":1087,"cellAnchor":1097}],[{"sx":57,"sy":968,"sw":206,"sh":273,"coreHeight":271,"coreAnchor":160,"softBottom":1,"anchor":160,"footAnchor":177,"cellAnchor":156.5},{"sx":318,"sy":990,"sw":279,"sh":190,"coreHeight":187,"coreAnchor":457.5,"softBottom":1,"anchor":457.5,"footAnchor":498,"cellAnchor":470},{"sx":639,"sy":1086,"sw":294,"sh":113,"coreHeight":109,"coreAnchor":785.5,"softBottom":2,"anchor":786,"footAnchor":709.5,"cellAnchor":783.5},{"sx":1006,"sy":935,"sw":248,"sh":319,"coreHeight":312,"coreAnchor":1102.5,"softBottom":7,"anchor":1130,"footAnchor":1102,"cellAnchor":1097}]],"refHeight":282}},"SPRITE_ARMOUR_SPECIAL_PILOT:SILA":{"sig":[762663,"AKkV1JYa2d4DeqSn6vu5Uh7m65/wC6Un5t4WADET5+nDNNPyBGnAfjj8cyjzYtwN66dWXKXWnp+QxwAA"],"geometry":{"rows":[[{"sx":35,"sy":38,"sw":225,"sh":258,"coreHeight":254,"coreAnchor":147.5,"softBottom":1,"anchor":147.5,"footAnchor":158.5,"cellAnchor":156.5},{"sx":320,"sy":38,"sw":255,"sh":258,"coreHeight":255,"coreAnchor":447.5,"softBottom":2,"anchor":447.5,"footAnchor":466.5,"cellAnchor":470},{"sx":627,"sy":26,"sw":313,"sh":270,"coreHeight":265,"coreAnchor":783,"softBottom":1,"anchor":783.5,"footAnchor":729,"cellAnchor":783.5},{"sx":968,"sy":44,"sw":222,"sh":252,"coreHeight":250,"coreAnchor":1079,"softBottom":1,"anchor":1079,"footAnchor":1107,"cellAnchor":1097}],[{"sx":45,"sy":340,"sw":214,"sh":261,"coreHeight":259,"coreAnchor":152,"softBottom":1,"anchor":152,"footAnchor":151.5,"cellAnchor":156.5},{"sx":338,"sy":315,"sw":248,"sh":287,"coreHeight":284,"coreAnchor":467,"softBottom":2,"anchor":462,"footAnchor":465,"cellAnchor":470},{"sx":634,"sy":365,"sw":305,"sh":261,"coreHeight":219,"coreAnchor":784,"softBottom":25,"anchor":786.5,"footAnchor":782,"cellAnchor":783.5},{"sx":973,"sy":356,"sw":249,"sh":245,"coreHeight":242,"coreAnchor":1092,"softBottom":1,"anchor":1097.5,"footAnchor":1098.5,"cellAnchor":1097}],[{"sx":24,"sy":656,"sw":271,"sh":265,"coreHeight":262,"coreAnchor":157.5,"softBottom":1,"anchor":159.5,"footAnchor":149.5,"cellAnchor":156.5},{"sx":323,"sy":626,"sw":304,"sh":295,"coreHeight":289,"coreAnchor":464.5,"softBottom":1,"anchor":475,"footAnchor":486.5,"cellAnchor":470},{"sx":627,"sy":626,"sw":312,"sh":296,"coreHeight":294,"coreAnchor":781.5,"softBottom":1,"anchor":783,"footAnchor":778,"cellAnchor":783.5},{"sx":948,"sy":634,"sw":294,"sh":288,"coreHeight":237,"coreAnchor":1095,"softBottom":1,"anchor":1095,"footAnchor":1107,"cellAnchor":1097}],[{"sx":86,"sy":968,"sw":163,"sh":273,"coreHeight":271,"coreAnchor":167.5,"softBottom":1,"anchor":167.5,"footAnchor":171.5,"cellAnchor":156.5},{"sx":382,"sy":978,"sw":182,"sh":263,"coreHeight":260,"coreAnchor":473,"softBottom":1,"anchor":473,"footAnchor":482,"cellAnchor":470},{"sx":680,"sy":964,"sw":203,"sh":277,"coreHeight":275,"coreAnchor":781.5,"softBottom":1,"anchor":781.5,"footAnchor":793,"cellAnchor":783.5},{"sx":1007,"sy":937,"sw":181,"sh":304,"coreHeight":303,"coreAnchor":1097.5,"softBottom":1,"anchor":1097.5,"footAnchor":1098,"cellAnchor":1097}]],"refHeight":290.88}},"SPRITE_SPORT_PILOT:TALAGAN":{"sig":[362491,"GovxA1i/UC13KenCJQcL+lLUkWz2JXdAJkUYZCyYs8MgUG5Epp1xcVpntYv4faXMKb4DWGvgFpOAAAA="],"geometry":{"rows":[[{"sx":76,"sy":12,"sw":164,"sh":290,"coreHeight":281,"coreAnchor":157.5,"softBottom":2,"anchor":158,"footAnchor":157,"cellAnchor":157.5},{"sx":426,"sy":13,"sw":105,"sh":289,"coreHeight":281,"coreAnchor":479.5,"softBottom":2,"anchor":478.5,"footAnchor":461,"cellAnchor":472.5},{"sx":726,"sy":12,"sw":148,"sh":288,"coreHeight":279,"coreAnchor":800,"softBottom":1,"anchor":800,"footAnchor":799.5,"cellAnchor":788},{"sx":1048,"sy":14,"sw":119,"sh":287,"coreHeight":280,"coreAnchor":1108,"softBottom":2,"anchor":1107.5,"footAnchor":1101,"cellAnchor":1103.5}],[{"sx":64,"sy":331,"sw":181,"sh":272,"coreHeight":266,"coreAnchor":154.5,"softBottom":1,"anchor":154.5,"footAnchor":154,"cellAnchor":157.5},{"sx":380,"sy":333,"sw":181,"sh":270,"coreHeight":262,"coreAnchor":470.5,"softBottom":1,"anchor":470.5,"footAnchor":470,"cellAnchor":472.5},{"sx":694,"sy":332,"sw":213,"sh":271,"coreHeight":265,"coreAnchor":800,"softBottom":1,"anchor":800.5,"footAnchor":784,"cellAnchor":788},{"sx":1010,"sy":332,"sw":181,"sh":271,"coreHeight":263,"coreAnchor":1100.5,"softBottom":1,"anchor":1100.5,"footAnchor":1100,"cellAnchor":1103.5}],[{"sx":90,"sy":632,"sw":128,"sh":284,"coreHeight":278,"coreAnchor":154,"softBottom":1,"anchor":154,"footAnchor":134,"cellAnchor":157.5},{"sx":372,"sy":632,"sw":220,"sh":284,"coreHeight":279,"coreAnchor":482,"softBottom":1,"anchor":482,"footAnchor":425.5,"cellAnchor":472.5},{"sx":712,"sy":633,"sw":123,"sh":283,"coreHeight":278,"coreAnchor":774,"softBottom":1,"anchor":773.5,"footAnchor":765,"cellAnchor":788},{"sx":1040,"sy":632,"sw":116,"sh":214,"coreHeight":208,"coreAnchor":1097.5,"softBottom":2,"anchor":1098,"footAnchor":1075.5,"cellAnchor":1103.5}],[{"sx":47,"sy":965,"sw":208,"sh":261,"coreHeight":259,"coreAnchor":153,"softBottom":1,"anchor":151,"footAnchor":179.5,"cellAnchor":157.5},{"sx":333,"sy":1001,"sw":268,"sh":156,"coreHeight":152,"coreAnchor":468,"softBottom":1,"anchor":467,"footAnchor":568.5,"cellAnchor":472.5},{"sx":637,"sy":1091,"sw":290,"sh":59,"coreHeight":56,"coreAnchor":783.5,"softBottom":2,"anchor":782,"footAnchor":769.5,"cellAnchor":788},{"sx":1016,"sy":942,"sw":192,"sh":290,"coreHeight":288,"coreAnchor":1112,"softBottom":1,"anchor":1112,"footAnchor":1111.5,"cellAnchor":1103.5}]],"refHeight":269.76}},"SPRITE_SPECIAL_PILOT:TALAGAN":{"sig":[907235,"kTrY4XnmHwMZ+SmkC+zr4q6HwQkAAAQ6AACBEDvx+IAxnyQGYGTG9iduCLQo1Wjt37oAAAANCKAAAAA="],"geometry":{"rows":[[{"sx":26,"sy":26,"sw":226,"sh":265,"coreHeight":262,"coreAnchor":138,"softBottom":1,"anchor":139,"footAnchor":149.5,"cellAnchor":157.5},{"sx":330,"sy":29,"sw":250,"sh":262,"coreHeight":260,"coreAnchor":455,"softBottom":1,"anchor":455,"footAnchor":453,"cellAnchor":470},{"sx":625,"sy":46,"sw":321,"sh":244,"coreHeight":242,"coreAnchor":784.5,"softBottom":1,"anchor":785.5,"footAnchor":741.5,"cellAnchor":785.5},{"sx":946,"sy":29,"sw":259,"sh":263,"coreHeight":259,"coreAnchor":1090.5,"softBottom":2,"anchor":1075.5,"footAnchor":1093,"cellAnchor":1103.5}],[{"sx":24,"sy":334,"sw":238,"sh":247,"coreHeight":245,"coreAnchor":144.5,"softBottom":1,"anchor":143,"footAnchor":146.5,"cellAnchor":157.5},{"sx":315,"sy":337,"sw":309,"sh":245,"coreHeight":241,"coreAnchor":454.5,"softBottom":2,"anchor":469.5,"footAnchor":462,"cellAnchor":469.5},{"sx":624,"sy":333,"sw":322,"sh":272,"coreHeight":239,"coreAnchor":785,"softBottom":24,"anchor":785,"footAnchor":772,"cellAnchor":785},{"sx":946,"sy":334,"sw":270,"sh":249,"coreHeight":245,"coreAnchor":1087.5,"softBottom":1,"anchor":1081,"footAnchor":1097.5,"cellAnchor":1103.5}],[{"sx":42,"sy":640,"sw":274,"sh":255,"coreHeight":251,"coreAnchor":179.5,"softBottom":1,"anchor":179,"footAnchor":149.5,"cellAnchor":158},{"sx":316,"sy":615,"sw":277,"sh":280,"coreHeight":278,"coreAnchor":455,"softBottom":1,"anchor":454.5,"footAnchor":443,"cellAnchor":467},{"sx":618,"sy":605,"sw":329,"sh":308,"coreHeight":288,"coreAnchor":782.5,"softBottom":20,"anchor":782.5,"footAnchor":784.5,"cellAnchor":782.5},{"sx":947,"sy":618,"sw":269,"sh":276,"coreHeight":268,"coreAnchor":1092.5,"softBottom":1,"anchor":1081.5,"footAnchor":1091,"cellAnchor":1104}],[{"sx":84,"sy":929,"sw":156,"sh":291,"coreHeight":287,"coreAnchor":162,"softBottom":2,"anchor":162,"footAnchor":161.5,"cellAnchor":157.5},{"sx":371,"sy":939,"sw":250,"sh":280,"coreHeight":277,"coreAnchor":496.5,"softBottom":1,"anchor":496,"footAnchor":463.5,"cellAnchor":468},{"sx":621,"sy":913,"sw":317,"sh":313,"coreHeight":312,"coreAnchor":779,"softBottom":1,"anchor":779.5,"footAnchor":779,"cellAnchor":783.5},{"sx":1015,"sy":929,"sw":175,"sh":293,"coreHeight":290,"coreAnchor":1102,"softBottom":1,"anchor":1102.5,"footAnchor":1101.5,"cellAnchor":1103.5}]],"refHeight":287}},"SPRITE_ARMOUR_PILOT:TALAGAN":{"sig":[524263,"AfADkOGUZJQxzIcH3C/bEkRV3Q+f1O1ZfZ8SgDIoG8MKzUFLMS7dYsV4mTdPovM0zQKcAXon/PAViQAA"],"geometry":{"rows":[[{"sx":47,"sy":5,"sw":207,"sh":297,"coreHeight":295,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":147.5,"cellAnchor":156.5},{"sx":361,"sy":5,"sw":207,"sh":297,"coreHeight":295,"coreAnchor":464,"softBottom":1,"anchor":464.5,"footAnchor":452,"cellAnchor":470},{"sx":676,"sy":6,"sw":206,"sh":296,"coreHeight":294,"coreAnchor":779,"softBottom":1,"anchor":779,"footAnchor":777.5,"cellAnchor":783.5},{"sx":990,"sy":6,"sw":205,"sh":297,"coreHeight":295,"coreAnchor":1093,"softBottom":1,"anchor":1092.5,"footAnchor":1070.5,"cellAnchor":1097}],[{"sx":12,"sy":326,"sw":253,"sh":291,"coreHeight":289,"coreAnchor":139,"softBottom":1,"anchor":138.5,"footAnchor":149,"cellAnchor":156.5},{"sx":325,"sy":326,"sw":250,"sh":291,"coreHeight":288,"coreAnchor":450,"softBottom":1,"anchor":450,"footAnchor":466,"cellAnchor":470},{"sx":639,"sy":330,"sw":279,"sh":288,"coreHeight":285,"coreAnchor":778,"softBottom":2,"anchor":778.5,"footAnchor":770,"cellAnchor":783.5},{"sx":974,"sy":326,"sw":242,"sh":288,"coreHeight":284,"coreAnchor":1095.5,"softBottom":2,"anchor":1095,"footAnchor":1100.5,"cellAnchor":1097}],[{"sx":56,"sy":637,"sw":171,"sh":295,"coreHeight":294,"coreAnchor":141.5,"softBottom":0,"anchor":141.5,"footAnchor":125.5,"cellAnchor":156.5},{"sx":342,"sy":638,"sw":260,"sh":294,"coreHeight":291,"coreAnchor":472,"softBottom":1,"anchor":472,"footAnchor":438.5,"cellAnchor":470},{"sx":668,"sy":635,"sw":184,"sh":295,"coreHeight":291,"coreAnchor":760.5,"softBottom":2,"anchor":760,"footAnchor":775.5,"cellAnchor":783.5},{"sx":982,"sy":627,"sw":228,"sh":228,"coreHeight":226,"coreAnchor":1096,"softBottom":1,"anchor":1096,"footAnchor":1087,"cellAnchor":1097}],[{"sx":11,"sy":932,"sw":277,"sh":301,"coreHeight":246,"coreAnchor":149.5,"softBottom":1,"anchor":149.5,"footAnchor":179,"cellAnchor":154.5},{"sx":309,"sy":996,"sw":282,"sh":191,"coreHeight":187,"coreAnchor":449.5,"softBottom":1,"anchor":450,"footAnchor":541,"cellAnchor":462.5},{"sx":616,"sy":1139,"sw":324,"sh":92,"coreHeight":88,"coreAnchor":778,"softBottom":2,"anchor":778,"footAnchor":819.5,"cellAnchor":778},{"sx":940,"sy":932,"sw":252,"sh":313,"coreHeight":312,"coreAnchor":1084.5,"softBottom":1,"anchor":1066,"footAnchor":1100.5,"cellAnchor":1097}]],"refHeight":289}},"SPRITE_ARMOUR_SPECIAL_PILOT:TALAGAN":{"sig":[1006027,"aRb7yo1QCzhq1lRkOxScbVzgbPwZcQuuJiikA74AAkAMwPQABpAAeMARPaQgDQcDTezPAAJZAAAAAAA="],"geometry":{"rows":[[{"sx":29,"sy":14,"sw":283,"sh":288,"coreHeight":285,"coreAnchor":149.5,"softBottom":1,"anchor":170.5,"footAnchor":144,"cellAnchor":156},{"sx":312,"sy":21,"sw":266,"sh":276,"coreHeight":268,"coreAnchor":444,"softBottom":1,"anchor":445,"footAnchor":453.5,"cellAnchor":469},{"sx":626,"sy":37,"sw":314,"sh":260,"coreHeight":258,"coreAnchor":783,"softBottom":1,"anchor":783,"footAnchor":739.5,"cellAnchor":783},{"sx":940,"sy":29,"sw":305,"sh":269,"coreHeight":267,"coreAnchor":1100.5,"softBottom":1,"anchor":1092.5,"footAnchor":1063,"cellAnchor":1097}],[{"sx":33,"sy":326,"sw":246,"sh":283,"coreHeight":280,"coreAnchor":156.5,"softBottom":1,"anchor":156,"footAnchor":155.5,"cellAnchor":156.5},{"sx":325,"sy":361,"sw":302,"sh":245,"coreHeight":243,"coreAnchor":476.5,"softBottom":1,"anchor":476,"footAnchor":481,"cellAnchor":470},{"sx":627,"sy":331,"sw":313,"sh":271,"coreHeight":269,"coreAnchor":783.5,"softBottom":1,"anchor":783.5,"footAnchor":790.5,"cellAnchor":783.5},{"sx":940,"sy":360,"sw":296,"sh":246,"coreHeight":244,"coreAnchor":1097.5,"softBottom":1,"anchor":1088,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":13,"sy":633,"sw":279,"sh":297,"coreHeight":291,"coreAnchor":153.5,"softBottom":2,"anchor":152.5,"footAnchor":153,"cellAnchor":156.5},{"sx":313,"sy":638,"sw":288,"sh":291,"coreHeight":287,"coreAnchor":457.5,"softBottom":2,"anchor":457,"footAnchor":457,"cellAnchor":468.5},{"sx":624,"sy":623,"sw":316,"sh":307,"coreHeight":304,"coreAnchor":781,"softBottom":3,"anchor":782,"footAnchor":776.5,"cellAnchor":782},{"sx":953,"sy":633,"sw":287,"sh":291,"coreHeight":285,"coreAnchor":1096.5,"softBottom":2,"anchor":1096.5,"footAnchor":1094,"cellAnchor":1097}],[{"sx":47,"sy":955,"sw":203,"sh":283,"coreHeight":280,"coreAnchor":148.5,"softBottom":1,"anchor":148.5,"footAnchor":165,"cellAnchor":156.5},{"sx":321,"sy":942,"sw":255,"sh":297,"coreHeight":293,"coreAnchor":448.5,"softBottom":1,"anchor":448.5,"footAnchor":474.5,"cellAnchor":470},{"sx":666,"sy":953,"sw":223,"sh":286,"coreHeight":283,"coreAnchor":777.5,"softBottom":1,"anchor":777.5,"footAnchor":787.5,"cellAnchor":783.5},{"sx":998,"sy":949,"sw":204,"sh":290,"coreHeight":287,"coreAnchor":1100,"softBottom":2,"anchor":1100,"footAnchor":1099.5,"cellAnchor":1097}]],"refHeight":280}},"SPRITE_SPORT_PILOT:VAYU":{"sig":[408015,"x7OzqadmF3JHRwtQXAqKwmHrBtlRbix3Z1HJWVif7AX70kx4AkVUA1fpRwUC0Ie01oXymfMaKAAAAA=="],"geometry":{"rows":[[{"sx":68,"sy":11,"sw":193,"sh":294,"coreHeight":292,"coreAnchor":164.5,"softBottom":1,"anchor":164.5,"footAnchor":163,"cellAnchor":157.5},{"sx":413,"sy":10,"sw":125,"sh":298,"coreHeight":295,"coreAnchor":475,"softBottom":1,"anchor":475.5,"footAnchor":462.5,"cellAnchor":473},{"sx":689,"sy":10,"sw":203,"sh":298,"coreHeight":294,"coreAnchor":790.5,"softBottom":2,"anchor":790.5,"footAnchor":792,"cellAnchor":788.5},{"sx":1012,"sy":10,"sw":188,"sh":296,"coreHeight":293,"coreAnchor":1105.5,"softBottom":2,"anchor":1106,"footAnchor":1108.5,"cellAnchor":1104}],[{"sx":58,"sy":326,"sw":190,"sh":280,"coreHeight":276,"coreAnchor":153,"softBottom":2,"anchor":153,"footAnchor":152.5,"cellAnchor":157.5},{"sx":345,"sy":329,"sw":206,"sh":277,"coreHeight":274,"coreAnchor":447.5,"softBottom":2,"anchor":448,"footAnchor":447,"cellAnchor":473},{"sx":636,"sy":332,"sw":294,"sh":274,"coreHeight":270,"coreAnchor":781.5,"softBottom":2,"anchor":783,"footAnchor":749.5,"cellAnchor":788.5},{"sx":1000,"sy":327,"sw":204,"sh":279,"coreHeight":276,"coreAnchor":1101.5,"softBottom":2,"anchor":1102,"footAnchor":1101,"cellAnchor":1104}],[{"sx":97,"sy":629,"sw":135,"sh":293,"coreHeight":290,"coreAnchor":164,"softBottom":2,"anchor":164.5,"footAnchor":131.5,"cellAnchor":157.5},{"sx":350,"sy":635,"sw":265,"sh":285,"coreHeight":282,"coreAnchor":481.5,"softBottom":1,"anchor":482.5,"footAnchor":411.5,"cellAnchor":473},{"sx":710,"sy":631,"sw":124,"sh":289,"coreHeight":286,"coreAnchor":771.5,"softBottom":1,"anchor":772,"footAnchor":743.5,"cellAnchor":788.5},{"sx":1021,"sy":629,"sw":149,"sh":256,"coreHeight":203,"coreAnchor":1105.5,"softBottom":52,"anchor":1095.5,"footAnchor":1106.5,"cellAnchor":1104}],[{"sx":65,"sy":954,"sw":209,"sh":276,"coreHeight":274,"coreAnchor":169,"softBottom":1,"anchor":169.5,"footAnchor":170,"cellAnchor":157.5},{"sx":343,"sy":981,"sw":248,"sh":196,"coreHeight":194,"coreAnchor":466,"softBottom":1,"anchor":467,"footAnchor":545,"cellAnchor":473},{"sx":632,"sy":1108,"sw":303,"sh":74,"coreHeight":72,"coreAnchor":784,"softBottom":1,"anchor":783.5,"footAnchor":807.5,"cellAnchor":788.5},{"sx":1032,"sy":931,"sw":168,"sh":306,"coreHeight":304,"coreAnchor":1115.5,"softBottom":1,"anchor":1116,"footAnchor":1115,"cellAnchor":1104}]],"refHeight":282.24}},"SPRITE_SPECIAL_PILOT:VAYU":{"sig":[902847,"+0igS9IXH9zHxFmEn7If1UOqAmO66NBP/PBTcAAAIKjOQkAOjAiClEH5kicAj8O9wByuAHb8Y74oYAAA"],"geometry":{"rows":[[{"sx":44,"sy":18,"sw":220,"sh":289,"coreHeight":285,"coreAnchor":153.5,"softBottom":1,"anchor":154,"footAnchor":153,"cellAnchor":156.5},{"sx":331,"sy":32,"sw":293,"sh":275,"coreHeight":271,"coreAnchor":460.5,"softBottom":1,"anchor":477.5,"footAnchor":460,"cellAnchor":468.5},{"sx":624,"sy":3,"sw":313,"sh":304,"coreHeight":294,"coreAnchor":778,"softBottom":1,"anchor":780.5,"footAnchor":759.5,"cellAnchor":782},{"sx":959,"sy":26,"sw":269,"sh":281,"coreHeight":277,"coreAnchor":1091.5,"softBottom":2,"anchor":1093.5,"footAnchor":1091.5,"cellAnchor":1097}],[{"sx":67,"sy":327,"sw":182,"sh":291,"coreHeight":287,"coreAnchor":160,"softBottom":2,"anchor":158,"footAnchor":112,"cellAnchor":156.5},{"sx":319,"sy":337,"sw":301,"sh":289,"coreHeight":275,"coreAnchor":468.5,"softBottom":12,"anchor":469.5,"footAnchor":400,"cellAnchor":470},{"sx":636,"sy":319,"sw":304,"sh":307,"coreHeight":274,"coreAnchor":790.5,"softBottom":10,"anchor":788,"footAnchor":787,"cellAnchor":783.5},{"sx":985,"sy":328,"sw":230,"sh":287,"coreHeight":284,"coreAnchor":1097.5,"softBottom":1,"anchor":1100,"footAnchor":1120.5,"cellAnchor":1097}],[{"sx":24,"sy":674,"sw":247,"sh":258,"coreHeight":255,"coreAnchor":148,"softBottom":1,"anchor":147.5,"footAnchor":149.5,"cellAnchor":156.5},{"sx":313,"sy":626,"sw":292,"sh":307,"coreHeight":305,"coreAnchor":459.5,"softBottom":2,"anchor":459,"footAnchor":462.5,"cellAnchor":470},{"sx":627,"sy":626,"sw":312,"sh":306,"coreHeight":305,"coreAnchor":782.5,"softBottom":1,"anchor":783,"footAnchor":777.5,"cellAnchor":783.5},{"sx":947,"sy":628,"sw":294,"sh":304,"coreHeight":267,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":80,"sy":949,"sw":173,"sh":295,"coreHeight":292,"coreAnchor":166,"softBottom":1,"anchor":166.5,"footAnchor":165.5,"cellAnchor":156.5},{"sx":334,"sy":941,"sw":235,"sh":304,"coreHeight":301,"coreAnchor":454.5,"softBottom":2,"anchor":451.5,"footAnchor":461,"cellAnchor":470},{"sx":641,"sy":965,"sw":253,"sh":279,"coreHeight":277,"coreAnchor":772.5,"softBottom":1,"anchor":767.5,"footAnchor":777,"cellAnchor":783.5},{"sx":950,"sy":948,"sw":287,"sh":296,"coreHeight":294,"coreAnchor":1091.5,"softBottom":1,"anchor":1093.5,"footAnchor":1091,"cellAnchor":1097}]],"refHeight":292}},"SPRITE_ARMOUR_PILOT:VAYU":{"sig":[605039,"YFI295BX0oCVdkynf9GI9Oy4guiYhE7Ec27MmwjiUN/B9KQCa5D5oopv23j+ZFyxBoi+OAv1kAAAAA=="],"geometry":{"rows":[[{"sx":36,"sy":25,"sw":237,"sh":275,"coreHeight":273,"coreAnchor":152,"softBottom":1,"anchor":154.5,"footAnchor":168,"cellAnchor":157.5},{"sx":358,"sy":25,"sw":224,"sh":275,"coreHeight":272,"coreAnchor":468.5,"softBottom":2,"anchor":470,"footAnchor":477,"cellAnchor":472.5},{"sx":665,"sy":25,"sw":238,"sh":273,"coreHeight":271,"coreAnchor":783,"softBottom":1,"anchor":784,"footAnchor":797.5,"cellAnchor":788},{"sx":983,"sy":25,"sw":234,"sh":275,"coreHeight":272,"coreAnchor":1098.5,"softBottom":2,"anchor":1100,"footAnchor":1107.5,"cellAnchor":1103.5}],[{"sx":36,"sy":338,"sw":228,"sh":261,"coreHeight":259,"coreAnchor":150,"softBottom":1,"anchor":150,"footAnchor":167,"cellAnchor":157.5},{"sx":345,"sy":345,"sw":229,"sh":254,"coreHeight":252,"coreAnchor":459,"softBottom":1,"anchor":459.5,"footAnchor":465.5,"cellAnchor":472.5},{"sx":644,"sy":346,"sw":290,"sh":254,"coreHeight":242,"coreAnchor":785.5,"softBottom":2,"anchor":789,"footAnchor":764.5,"cellAnchor":788},{"sx":977,"sy":338,"sw":229,"sh":260,"coreHeight":258,"coreAnchor":1091,"softBottom":1,"anchor":1091.5,"footAnchor":1107.5,"cellAnchor":1103.5}],[{"sx":36,"sy":644,"sw":193,"sh":269,"coreHeight":266,"coreAnchor":132.5,"softBottom":1,"anchor":132.5,"footAnchor":150,"cellAnchor":157.5},{"sx":335,"sy":648,"sw":266,"sh":265,"coreHeight":262,"coreAnchor":468,"softBottom":1,"anchor":468,"footAnchor":433,"cellAnchor":472.5},{"sx":668,"sy":645,"sw":183,"sh":267,"coreHeight":265,"coreAnchor":759,"softBottom":1,"anchor":759.5,"footAnchor":781.5,"cellAnchor":788},{"sx":976,"sy":631,"sw":219,"sh":291,"coreHeight":194,"coreAnchor":1079,"softBottom":95,"anchor":1085.5,"footAnchor":1086.5,"cellAnchor":1103.5}],[{"sx":32,"sy":966,"sw":249,"sh":259,"coreHeight":255,"coreAnchor":156,"softBottom":1,"anchor":156.5,"footAnchor":190,"cellAnchor":157.5},{"sx":323,"sy":991,"sw":279,"sh":175,"coreHeight":166,"coreAnchor":462,"softBottom":5,"anchor":462.5,"footAnchor":495,"cellAnchor":472.5},{"sx":639,"sy":1116,"sw":292,"sh":91,"coreHeight":85,"coreAnchor":785,"softBottom":4,"anchor":785,"footAnchor":853.5,"cellAnchor":788},{"sx":970,"sy":922,"sw":247,"sh":318,"coreHeight":316,"coreAnchor":1091,"softBottom":2,"anchor":1093.5,"footAnchor":1112,"cellAnchor":1103.5}]],"refHeight":261.12}},"SPRITE_ARMOUR_SPECIAL_PILOT:VAYU":{"sig":[1045931,"10eAE6ZvKjzY7BvemKUFh3pdPnCC60aDhvRuQGncfYdhXJb+sgAXjYACXyAAAawoeqAAAAHTfZgAAAA="],"geometry":{"rows":[[{"sx":30,"sy":23,"sw":247,"sh":275,"coreHeight":271,"coreAnchor":151.5,"softBottom":1,"anchor":153.5,"footAnchor":159,"cellAnchor":156.5},{"sx":324,"sy":55,"sw":264,"sh":233,"coreHeight":231,"coreAnchor":455,"softBottom":1,"anchor":456,"footAnchor":455.5,"cellAnchor":470},{"sx":627,"sy":48,"sw":313,"sh":240,"coreHeight":226,"coreAnchor":783.5,"softBottom":2,"anchor":783.5,"footAnchor":740,"cellAnchor":783.5},{"sx":940,"sy":47,"sw":290,"sh":237,"coreHeight":233,"coreAnchor":1091,"softBottom":2,"anchor":1085,"footAnchor":1095,"cellAnchor":1097}],[{"sx":37,"sy":313,"sw":242,"sh":287,"coreHeight":280,"coreAnchor":158,"softBottom":2,"anchor":158,"footAnchor":170.5,"cellAnchor":155.5},{"sx":311,"sy":386,"sw":301,"sh":208,"coreHeight":204,"coreAnchor":456.5,"softBottom":1,"anchor":461.5,"footAnchor":451,"cellAnchor":467},{"sx":623,"sy":327,"sw":317,"sh":265,"coreHeight":259,"coreAnchor":779.5,"softBottom":1,"anchor":781.5,"footAnchor":773.5,"cellAnchor":781.5},{"sx":966,"sy":386,"sw":277,"sh":205,"coreHeight":202,"coreAnchor":1101.5,"softBottom":1,"anchor":1104.5,"footAnchor":1093.5,"cellAnchor":1097}],[{"sx":20,"sy":689,"sw":262,"sh":229,"coreHeight":225,"coreAnchor":151.5,"softBottom":2,"anchor":151,"footAnchor":147.5,"cellAnchor":156.5},{"sx":313,"sy":621,"sw":296,"sh":297,"coreHeight":291,"coreAnchor":461,"softBottom":2,"anchor":461,"footAnchor":457,"cellAnchor":468},{"sx":623,"sy":620,"sw":312,"sh":300,"coreHeight":296,"coreAnchor":777.5,"softBottom":3,"anchor":779,"footAnchor":778,"cellAnchor":781.5},{"sx":948,"sy":625,"sw":287,"sh":289,"coreHeight":284,"coreAnchor":1091.5,"softBottom":1,"anchor":1091.5,"footAnchor":1102.5,"cellAnchor":1097}],[{"sx":31,"sy":964,"sw":208,"sh":275,"coreHeight":271,"coreAnchor":135,"softBottom":1,"anchor":135,"footAnchor":167,"cellAnchor":156.5},{"sx":327,"sy":968,"sw":250,"sh":270,"coreHeight":266,"coreAnchor":452,"softBottom":1,"anchor":452,"footAnchor":474.5,"cellAnchor":470},{"sx":639,"sy":970,"sw":239,"sh":268,"coreHeight":266,"coreAnchor":758,"softBottom":1,"anchor":758.5,"footAnchor":790,"cellAnchor":783.5},{"sx":957,"sy":935,"sw":237,"sh":305,"coreHeight":303,"coreAnchor":1075.5,"softBottom":2,"anchor":1075.5,"footAnchor":1102.5,"cellAnchor":1097}]],"refHeight":290.88}},"SPRITE_SPORT_PILOT:VENUS":{"sig":[329399,"xFMTOyza9RDixnHYlKl+vWO81wz7y7qeAAAK+r+QmokyRMLFSxQrGc4AhL8oap0diixw+PKXAlAAAA=="],"geometry":{"rows":[[{"sx":82,"sy":10,"sw":206,"sh":332,"coreHeight":328,"coreAnchor":185.5,"softBottom":2,"anchor":185,"footAnchor":184,"cellAnchor":181},{"sx":460,"sy":10,"sw":141,"sh":335,"coreHeight":333,"coreAnchor":531,"softBottom":1,"anchor":530.5,"footAnchor":527.5,"cellAnchor":543},{"sx":808,"sy":11,"sw":216,"sh":333,"coreHeight":329,"coreAnchor":916,"softBottom":2,"anchor":916,"footAnchor":915.5,"cellAnchor":905},{"sx":1195,"sy":10,"sw":135,"sh":335,"coreHeight":332,"coreAnchor":1262.5,"softBottom":1,"anchor":1262.5,"footAnchor":1257.5,"cellAnchor":1267}],[{"sx":84,"sy":372,"sw":200,"sh":332,"coreHeight":330,"coreAnchor":184.5,"softBottom":1,"anchor":184,"footAnchor":184,"cellAnchor":181},{"sx":425,"sy":377,"sw":221,"sh":327,"coreHeight":325,"coreAnchor":535,"softBottom":1,"anchor":535.5,"footAnchor":534.5,"cellAnchor":543},{"sx":780,"sy":376,"sw":272,"sh":328,"coreHeight":325,"coreAnchor":916,"softBottom":1,"anchor":916,"footAnchor":893.5,"cellAnchor":905},{"sx":1170,"sy":373,"sw":192,"sh":349,"coreHeight":328,"coreAnchor":1266,"softBottom":19,"anchor":1266,"footAnchor":1265.5,"cellAnchor":1267}],[{"sx":95,"sy":729,"sw":157,"sh":342,"coreHeight":339,"coreAnchor":173.5,"softBottom":1,"anchor":173.5,"footAnchor":121.5,"cellAnchor":181},{"sx":406,"sy":737,"sw":298,"sh":331,"coreHeight":329,"coreAnchor":556,"softBottom":1,"anchor":555,"footAnchor":458.5,"cellAnchor":543},{"sx":819,"sy":729,"sw":163,"sh":343,"coreHeight":340,"coreAnchor":901,"softBottom":2,"anchor":900.5,"footAnchor":868.5,"cellAnchor":905},{"sx":1179,"sy":722,"sw":154,"sh":268,"coreHeight":266,"coreAnchor":1256,"softBottom":2,"anchor":1256,"footAnchor":1192.5,"cellAnchor":1267}]],"refHeight":330}},"SPRITE_SPECIAL_PILOT:VENUS":{"sig":[669543,"A6uaPO9/QY7zOMEeYJAI/6NxhVgAr5klSyMooplbVKHTGAAAAAAAF08bkoG3XYwSEA4+rD14TiLeAAAA"],"geometry":{"rows":[[{"sx":58,"sy":4,"sw":219,"sh":340,"coreHeight":331,"coreAnchor":165.5,"softBottom":2,"anchor":167.5,"footAnchor":149.5,"cellAnchor":181},{"sx":368,"sy":57,"sw":336,"sh":283,"coreHeight":280,"coreAnchor":534.5,"softBottom":2,"anchor":536,"footAnchor":481.5,"cellAnchor":543},{"sx":724,"sy":31,"sw":362,"sh":306,"coreHeight":281,"coreAnchor":905.5,"softBottom":1,"anchor":905,"footAnchor":838,"cellAnchor":905},{"sx":1086,"sy":39,"sw":347,"sh":301,"coreHeight":297,"coreAnchor":1277,"softBottom":2,"anchor":1259.5,"footAnchor":1229.5,"cellAnchor":1267}],[{"sx":44,"sy":417,"sw":275,"sh":265,"coreHeight":262,"coreAnchor":178,"softBottom":1,"anchor":181.5,"footAnchor":158.5,"cellAnchor":181},{"sx":375,"sy":400,"sw":346,"sh":281,"coreHeight":278,"coreAnchor":544.5,"softBottom":1,"anchor":548,"footAnchor":507,"cellAnchor":543},{"sx":730,"sy":381,"sw":356,"sh":301,"coreHeight":287,"coreAnchor":909,"softBottom":1,"anchor":908,"footAnchor":887.5,"cellAnchor":905},{"sx":1086,"sy":392,"sw":330,"sh":290,"coreHeight":288,"coreAnchor":1277,"softBottom":1,"anchor":1251,"footAnchor":1249,"cellAnchor":1267}],[{"sx":86,"sy":722,"sw":208,"sh":348,"coreHeight":343,"coreAnchor":190,"softBottom":1,"anchor":190,"footAnchor":189.5,"cellAnchor":181},{"sx":395,"sy":722,"sw":295,"sh":348,"coreHeight":347,"coreAnchor":540,"softBottom":1,"anchor":542.5,"footAnchor":540.5,"cellAnchor":543},{"sx":724,"sy":722,"sw":361,"sh":353,"coreHeight":349,"coreAnchor":902,"softBottom":4,"anchor":904.5,"footAnchor":905.5,"cellAnchor":905},{"sx":1139,"sy":723,"sw":228,"sh":349,"coreHeight":345,"coreAnchor":1253,"softBottom":2,"anchor":1253,"footAnchor":1279,"cellAnchor":1267}]],"refHeight":331}},"SPRITE_SPORT_RESULT_PILOT:VENUS":{"sig":[301279,"hGdJ2hqTMMmDMJcKWrx4AAA+O4Nhhx0HWeTo23+gVYpGqeKeFQWAc/B8V7Eh/BSQflgFUnxb6AAAAA=="],"geometry":{"rows":[[{"sx":80,"sy":21,"sw":284,"sh":391,"coreHeight":389,"coreAnchor":222,"softBottom":1,"anchor":222,"footAnchor":253.5,"cellAnchor":221.5},{"sx":451,"sy":79,"sw":412,"sh":261,"coreHeight":259,"coreAnchor":656.5,"softBottom":1,"anchor":657,"footAnchor":766,"cellAnchor":665},{"sx":895,"sy":297,"sw":425,"sh":103,"coreHeight":100,"coreAnchor":1107,"softBottom":1,"anchor":1107.5,"footAnchor":1051,"cellAnchor":1108.5},{"sx":1339,"sy":301,"sw":426,"sh":94,"coreHeight":91,"coreAnchor":1552.5,"softBottom":1,"anchor":1552,"footAnchor":1514.5,"cellAnchor":1552}],[{"sx":132,"sy":459,"sw":192,"sh":414,"coreHeight":412,"coreAnchor":228,"softBottom":1,"anchor":228,"footAnchor":227.5,"cellAnchor":221.5},{"sx":568,"sy":450,"sw":198,"sh":422,"coreHeight":419,"coreAnchor":666.5,"softBottom":1,"anchor":667,"footAnchor":669,"cellAnchor":665},{"sx":980,"sy":445,"sw":229,"sh":427,"coreHeight":420,"coreAnchor":1097,"softBottom":1,"anchor":1094.5,"footAnchor":1111.5,"cellAnchor":1108.5},{"sx":1461,"sy":458,"sw":192,"sh":414,"coreHeight":412,"coreAnchor":1557,"softBottom":1,"anchor":1557,"footAnchor":1556.5,"cellAnchor":1552}]],"refHeight":412}},"SPRITE_ARMOUR_PILOT:VENUS":{"sig":[489535,"7+ei9AGNX+KNomVd8Ud66NizoAAAOx7S6AWD2jRYMvYDhtldf7SCIALRldlvSZ0PrfrxoXznmXLZAAAA"],"geometry":{"rows":[[{"sx":49,"sy":7,"sw":245,"sh":335,"coreHeight":331,"coreAnchor":171.5,"softBottom":1,"anchor":171.5,"footAnchor":184,"cellAnchor":181},{"sx":426,"sy":8,"sw":217,"sh":337,"coreHeight":334,"coreAnchor":534.5,"softBottom":1,"anchor":534.5,"footAnchor":527.5,"cellAnchor":543},{"sx":768,"sy":10,"sw":258,"sh":334,"coreHeight":331,"coreAnchor":897,"softBottom":1,"anchor":897,"footAnchor":909.5,"cellAnchor":905},{"sx":1137,"sy":9,"sw":237,"sh":335,"coreHeight":332,"coreAnchor":1255.5,"softBottom":1,"anchor":1255.5,"footAnchor":1233.5,"cellAnchor":1267}],[{"sx":58,"sy":362,"sw":226,"sh":342,"coreHeight":336,"coreAnchor":171.5,"softBottom":1,"anchor":171,"footAnchor":180.5,"cellAnchor":181},{"sx":409,"sy":364,"sw":237,"sh":340,"coreHeight":333,"coreAnchor":527.5,"softBottom":1,"anchor":527.5,"footAnchor":537,"cellAnchor":543},{"sx":760,"sy":370,"sw":290,"sh":334,"coreHeight":329,"coreAnchor":905.5,"softBottom":1,"anchor":905,"footAnchor":892.5,"cellAnchor":905},{"sx":1151,"sy":369,"sw":211,"sh":335,"coreHeight":330,"coreAnchor":1256,"softBottom":1,"anchor":1256.5,"footAnchor":1258,"cellAnchor":1267}],[{"sx":57,"sy":725,"sw":195,"sh":347,"coreHeight":342,"coreAnchor":154,"softBottom":1,"anchor":154.5,"footAnchor":111.5,"cellAnchor":181},{"sx":388,"sy":731,"sw":315,"sh":339,"coreHeight":334,"coreAnchor":546.5,"softBottom":1,"anchor":545.5,"footAnchor":456,"cellAnchor":543},{"sx":787,"sy":726,"sw":195,"sh":346,"coreHeight":341,"coreAnchor":884.5,"softBottom":1,"anchor":884.5,"footAnchor":852.5,"cellAnchor":905},{"sx":1132,"sy":723,"sw":200,"sh":268,"coreHeight":267,"coreAnchor":1232.5,"softBottom":1,"anchor":1232,"footAnchor":1173,"cellAnchor":1267}]],"refHeight":336}},"SPRITE_ARMOUR_SPECIAL_PILOT:VENUS":{"sig":[1004819,"Ba/E+W+sQ4sDwFScBbSebM/3rIbkFLk9MJ6fTUFc0OOtTPcxdApEXAA22WIACWgAOGAE6YAAAAAAAAA="],"geometry":{"rows":[[{"sx":22,"sy":11,"sw":272,"sh":331,"coreHeight":324,"coreAnchor":157.5,"softBottom":2,"anchor":158,"footAnchor":176.5,"cellAnchor":181},{"sx":366,"sy":41,"sw":346,"sh":301,"coreHeight":298,"coreAnchor":538.5,"softBottom":2,"anchor":539,"footAnchor":493,"cellAnchor":542},{"sx":722,"sy":3,"sw":365,"sh":339,"coreHeight":318,"coreAnchor":904.5,"softBottom":2,"anchor":904.5,"footAnchor":830,"cellAnchor":904.5},{"sx":1087,"sy":26,"sw":359,"sh":315,"coreHeight":298,"coreAnchor":1266,"softBottom":1,"anchor":1266.5,"footAnchor":1221.5,"cellAnchor":1267.5}],[{"sx":11,"sy":399,"sw":300,"sh":283,"coreHeight":280,"coreAnchor":162,"softBottom":2,"anchor":161,"footAnchor":183,"cellAnchor":181},{"sx":375,"sy":376,"sw":349,"sh":305,"coreHeight":301,"coreAnchor":547.5,"softBottom":2,"anchor":549.5,"footAnchor":539.5,"cellAnchor":543},{"sx":724,"sy":369,"sw":362,"sh":329,"coreHeight":310,"coreAnchor":905.5,"softBottom":18,"anchor":905,"footAnchor":918.5,"cellAnchor":905},{"sx":1112,"sy":395,"sw":289,"sh":287,"coreHeight":284,"coreAnchor":1257,"softBottom":2,"anchor":1256.5,"footAnchor":1270.5,"cellAnchor":1267}],[{"sx":50,"sy":698,"sw":246,"sh":374,"coreHeight":372,"coreAnchor":171.5,"softBottom":2,"anchor":173,"footAnchor":178,"cellAnchor":181},{"sx":377,"sy":698,"sw":326,"sh":374,"coreHeight":372,"coreAnchor":539,"softBottom":1,"anchor":540,"footAnchor":537,"cellAnchor":543},{"sx":724,"sy":698,"sw":363,"sh":376,"coreHeight":372,"coreAnchor":906.5,"softBottom":4,"anchor":905.5,"footAnchor":913,"cellAnchor":905.5},{"sx":1092,"sy":742,"sw":295,"sh":330,"coreHeight":321,"coreAnchor":1239.5,"softBottom":2,"anchor":1239.5,"footAnchor":1280.5,"cellAnchor":1267.5}]],"refHeight":324}},"SPRITE_ARMOUR_RESULT_PILOT:VENUS":{"sig":[422103,"HcdOkAAEwW8MYnMtORyMoeshJNWKT0OFYp1ERKIO+uD6RKCUQlJomwjuO2McwlwWgcFy1J6C9MgAAAAA"],"geometry":{"rows":[[{"sx":42,"sy":20,"sw":347,"sh":396,"coreHeight":391,"coreAnchor":216,"softBottom":1,"anchor":215.5,"footAnchor":194,"cellAnchor":221.5},{"sx":454,"sy":83,"sw":400,"sh":310,"coreHeight":307,"coreAnchor":653.5,"softBottom":2,"anchor":654,"footAnchor":661.5,"cellAnchor":665},{"sx":906,"sy":271,"sw":402,"sh":163,"coreHeight":123,"coreAnchor":1107.5,"softBottom":39,"anchor":1107,"footAnchor":980.5,"cellAnchor":1108.5},{"sx":1348,"sy":277,"sw":410,"sh":121,"coreHeight":118,"coreAnchor":1553,"softBottom":2,"anchor":1553,"footAnchor":1428,"cellAnchor":1552}],[{"sx":104,"sy":454,"sw":225,"sh":417,"coreHeight":414,"coreAnchor":217,"softBottom":1,"anchor":216.5,"footAnchor":227.5,"cellAnchor":221.5},{"sx":541,"sy":442,"sw":231,"sh":429,"coreHeight":427,"coreAnchor":656.5,"softBottom":1,"anchor":656.5,"footAnchor":666,"cellAnchor":665},{"sx":951,"sy":434,"sw":294,"sh":437,"coreHeight":436,"coreAnchor":1099,"softBottom":1,"anchor":1098,"footAnchor":1110.5,"cellAnchor":1108.5},{"sx":1427,"sy":439,"sw":235,"sh":432,"coreHeight":426,"coreAnchor":1544.5,"softBottom":1,"anchor":1544.5,"footAnchor":1554.5,"cellAnchor":1552}]],"refHeight":414}},"SPRITE_SPORT_PILOT:YAKSHA":{"sig":[449407,"Kc8ti57ws44/x74CsUqwD2wVARR4VzSMJ6hXlALKuGZaphVt6jOB/geF14nhCOrKCrHFgB3PAAAAAA=="],"geometry":{"rows":[[{"sx":58,"sy":21,"sw":190,"sh":288,"coreHeight":286,"coreAnchor":152.5,"softBottom":1,"anchor":153,"footAnchor":153,"cellAnchor":158},{"sx":389,"sy":19,"sw":158,"sh":291,"coreHeight":289,"coreAnchor":467.5,"softBottom":1,"anchor":468,"footAnchor":471,"cellAnchor":473.5},{"sx":718,"sy":18,"sw":138,"sh":291,"coreHeight":288,"coreAnchor":787,"softBottom":1,"anchor":787,"footAnchor":791,"cellAnchor":789},{"sx":1034,"sy":19,"sw":158,"sh":289,"coreHeight":287,"coreAnchor":1113,"softBottom":1,"anchor":1113,"footAnchor":1086,"cellAnchor":1105}],[{"sx":56,"sy":337,"sw":198,"sh":276,"coreHeight":274,"coreAnchor":154.5,"softBottom":1,"anchor":155,"footAnchor":154,"cellAnchor":158},{"sx":350,"sy":339,"sw":218,"sh":273,"coreHeight":271,"coreAnchor":458.5,"softBottom":1,"anchor":459,"footAnchor":458,"cellAnchor":473.5},{"sx":661,"sy":339,"sw":284,"sh":273,"coreHeight":271,"coreAnchor":800,"softBottom":1,"anchor":803,"footAnchor":769.5,"cellAnchor":789},{"sx":1008,"sy":337,"sw":194,"sh":276,"coreHeight":274,"coreAnchor":1104.5,"softBottom":1,"anchor":1105,"footAnchor":1104,"cellAnchor":1105}],[{"sx":79,"sy":638,"sw":166,"sh":290,"coreHeight":287,"coreAnchor":162,"softBottom":1,"anchor":162,"footAnchor":143,"cellAnchor":158},{"sx":345,"sy":638,"sw":253,"sh":290,"coreHeight":287,"coreAnchor":468.5,"softBottom":1,"anchor":471.5,"footAnchor":431,"cellAnchor":473.5},{"sx":697,"sy":638,"sw":140,"sh":290,"coreHeight":287,"coreAnchor":767,"softBottom":1,"anchor":767,"footAnchor":752.5,"cellAnchor":789},{"sx":988,"sy":630,"sw":214,"sh":210,"coreHeight":207,"coreAnchor":1094.5,"softBottom":1,"anchor":1095,"footAnchor":1076.5,"cellAnchor":1105}],[{"sx":59,"sy":963,"sw":216,"sh":270,"coreHeight":267,"coreAnchor":167,"softBottom":1,"anchor":167,"footAnchor":172,"cellAnchor":158},{"sx":326,"sy":976,"sw":274,"sh":212,"coreHeight":209,"coreAnchor":463.5,"softBottom":1,"anchor":463,"footAnchor":555.5,"cellAnchor":473.5},{"sx":633,"sy":1127,"sw":307,"sh":86,"coreHeight":84,"coreAnchor":786.5,"softBottom":1,"anchor":786.5,"footAnchor":738.5,"cellAnchor":789},{"sx":1015,"sy":936,"sw":196,"sh":304,"coreHeight":300,"coreAnchor":1113,"softBottom":2,"anchor":1113,"footAnchor":1112.5,"cellAnchor":1105}]],"refHeight":276.48}},"SPRITE_SPECIAL_PILOT:YAKSHA":{"sig":[924799,"AZvwfG2eh2Kx10sRRyAGwkTts/k378oCcMTIs4XF0q4IFGUQAApsB9rgDYgEBt2LhrFAAAAAAYBQAAAA"],"geometry":{"rows":[[{"sx":47,"sy":12,"sw":225,"sh":286,"coreHeight":284,"coreAnchor":159,"softBottom":1,"anchor":159.5,"footAnchor":158.5,"cellAnchor":156.5},{"sx":334,"sy":12,"sw":246,"sh":286,"coreHeight":280,"coreAnchor":458,"softBottom":1,"anchor":457,"footAnchor":457.5,"cellAnchor":470},{"sx":638,"sy":42,"sw":299,"sh":265,"coreHeight":232,"coreAnchor":786.5,"softBottom":4,"anchor":787.5,"footAnchor":772,"cellAnchor":783.5},{"sx":958,"sy":42,"sw":280,"sh":260,"coreHeight":253,"coreAnchor":1095.5,"softBottom":6,"anchor":1098,"footAnchor":1095,"cellAnchor":1097}],[{"sx":31,"sy":329,"sw":282,"sh":277,"coreHeight":274,"coreAnchor":147.5,"softBottom":2,"anchor":172,"footAnchor":147,"cellAnchor":156.5},{"sx":313,"sy":355,"sw":312,"sh":247,"coreHeight":240,"coreAnchor":449,"softBottom":1,"anchor":469,"footAnchor":409.5,"cellAnchor":469},{"sx":625,"sy":313,"sw":315,"sh":293,"coreHeight":282,"coreAnchor":781.5,"softBottom":0,"anchor":782.5,"footAnchor":775,"cellAnchor":782.5},{"sx":950,"sy":371,"sw":296,"sh":233,"coreHeight":231,"coreAnchor":1095.5,"softBottom":1,"anchor":1098,"footAnchor":1092.5,"cellAnchor":1097}],[{"sx":7,"sy":685,"sw":293,"sh":249,"coreHeight":217,"coreAnchor":157.5,"softBottom":3,"anchor":153.5,"footAnchor":153,"cellAnchor":156.5},{"sx":319,"sy":623,"sw":299,"sh":309,"coreHeight":300,"coreAnchor":463.5,"softBottom":2,"anchor":468.5,"footAnchor":466.5,"cellAnchor":470},{"sx":627,"sy":606,"sw":313,"sh":331,"coreHeight":328,"coreAnchor":786,"softBottom":3,"anchor":783.5,"footAnchor":785.5,"cellAnchor":783.5},{"sx":940,"sy":622,"sw":298,"sh":318,"coreHeight":291,"coreAnchor":1098,"softBottom":12,"anchor":1089,"footAnchor":1094.5,"cellAnchor":1097}],[{"sx":83,"sy":946,"sw":157,"sh":300,"coreHeight":297,"coreAnchor":161.5,"softBottom":1,"anchor":161.5,"footAnchor":161,"cellAnchor":156.5},{"sx":376,"sy":951,"sw":184,"sh":293,"coreHeight":291,"coreAnchor":468,"softBottom":1,"anchor":468,"footAnchor":467.5,"cellAnchor":470},{"sx":676,"sy":955,"sw":207,"sh":290,"coreHeight":287,"coreAnchor":779.5,"softBottom":2,"anchor":779.5,"footAnchor":788,"cellAnchor":783.5},{"sx":1006,"sy":940,"sw":198,"sh":304,"coreHeight":303,"coreAnchor":1104.5,"softBottom":1,"anchor":1105,"footAnchor":1104,"cellAnchor":1097}]],"refHeight":297}},"SPRITE_ARMOUR_PILOT:YAKSHA":{"sig":[440247,"gk/G+TAvpSzWrURdOIJope6JyJFOeYL4NaAACRc6BCPdH34pcbPIkPSRiVYCQcAWbyQQIN72OAAAAA=="],"geometry":{"rows":[[{"sx":50,"sy":18,"sw":202,"sh":294,"coreHeight":292,"coreAnchor":150.5,"softBottom":1,"anchor":151,"footAnchor":150,"cellAnchor":156.5},{"sx":409,"sy":14,"sw":114,"sh":299,"coreHeight":296,"coreAnchor":466,"softBottom":1,"anchor":466,"footAnchor":459,"cellAnchor":470},{"sx":679,"sy":19,"sw":201,"sh":294,"coreHeight":292,"coreAnchor":779.5,"softBottom":1,"anchor":779.5,"footAnchor":780,"cellAnchor":783.5},{"sx":1044,"sy":14,"sw":122,"sh":298,"coreHeight":295,"coreAnchor":1104.5,"softBottom":1,"anchor":1105,"footAnchor":1081.5,"cellAnchor":1097}],[{"sx":50,"sy":324,"sw":192,"sh":299,"coreHeight":297,"coreAnchor":146,"softBottom":1,"anchor":146,"footAnchor":145.5,"cellAnchor":156.5},{"sx":366,"sy":331,"sw":199,"sh":292,"coreHeight":290,"coreAnchor":465,"softBottom":1,"anchor":465.5,"footAnchor":464.5,"cellAnchor":470},{"sx":685,"sy":333,"sw":242,"sh":290,"coreHeight":288,"coreAnchor":805.5,"softBottom":1,"anchor":806,"footAnchor":785,"cellAnchor":783.5},{"sx":999,"sy":328,"sw":206,"sh":295,"coreHeight":293,"coreAnchor":1102,"softBottom":1,"anchor":1102,"footAnchor":1101.5,"cellAnchor":1097}],[{"sx":74,"sy":634,"sw":144,"sh":301,"coreHeight":297,"coreAnchor":146.5,"softBottom":2,"anchor":146,"footAnchor":118.5,"cellAnchor":156.5},{"sx":347,"sy":642,"sw":263,"sh":292,"coreHeight":288,"coreAnchor":478.5,"softBottom":2,"anchor":478.5,"footAnchor":413.5,"cellAnchor":470},{"sx":709,"sy":636,"sw":139,"sh":298,"coreHeight":295,"coreAnchor":778.5,"softBottom":2,"anchor":778.5,"footAnchor":743.5,"cellAnchor":783.5},{"sx":1024,"sy":624,"sw":142,"sh":229,"coreHeight":227,"coreAnchor":1095,"softBottom":2,"anchor":1095,"footAnchor":1076,"cellAnchor":1097}],[{"sx":48,"sy":960,"sw":185,"sh":282,"coreHeight":280,"coreAnchor":141,"softBottom":1,"anchor":140.5,"footAnchor":155.5,"cellAnchor":156.5},{"sx":330,"sy":988,"sw":274,"sh":203,"coreHeight":199,"coreAnchor":466.5,"softBottom":1,"anchor":467,"footAnchor":551.5,"cellAnchor":470},{"sx":638,"sy":1152,"sw":294,"sh":92,"coreHeight":90,"coreAnchor":785,"softBottom":1,"anchor":785,"footAnchor":748.5,"cellAnchor":783.5},{"sx":998,"sy":939,"sw":207,"sh":308,"coreHeight":307,"coreAnchor":1101.5,"softBottom":1,"anchor":1101.5,"footAnchor":1102.5,"cellAnchor":1097}]],"refHeight":297}},"SPRITE_ARMOUR_SPECIAL_PILOT:YAKSHA":{"sig":[1075607,"kPBMLtzZGgOGgkUOr9/f1OiBnuvB1A1WAQiAAcMAAYQU54AApwADmqGa4ZrrQAAAAAsjygEAAAAAAA=="],"geometry":{"rows":[[{"sx":24,"sy":30,"sw":219,"sh":274,"coreHeight":271,"coreAnchor":137.5,"softBottom":2,"anchor":133.5,"footAnchor":149,"cellAnchor":156.5},{"sx":335,"sy":44,"sw":231,"sh":260,"coreHeight":257,"coreAnchor":454.5,"softBottom":2,"anchor":450.5,"footAnchor":462,"cellAnchor":470},{"sx":632,"sy":14,"sw":282,"sh":291,"coreHeight":276,"coreAnchor":781.5,"softBottom":2,"anchor":773,"footAnchor":779,"cellAnchor":783.5},{"sx":941,"sy":17,"sw":306,"sh":287,"coreHeight":279,"coreAnchor":1094.5,"softBottom":1,"anchor":1094,"footAnchor":1077.5,"cellAnchor":1097}],[{"sx":12,"sy":341,"sw":292,"sh":271,"coreHeight":257,"coreAnchor":160,"softBottom":2,"anchor":158,"footAnchor":137.5,"cellAnchor":156.5},{"sx":313,"sy":340,"sw":313,"sh":272,"coreHeight":268,"coreAnchor":467,"softBottom":2,"anchor":469.5,"footAnchor":455,"cellAnchor":469.5},{"sx":626,"sy":334,"sw":314,"sh":280,"coreHeight":276,"coreAnchor":782,"softBottom":2,"anchor":783,"footAnchor":779,"cellAnchor":783},{"sx":972,"sy":364,"sw":280,"sh":251,"coreHeight":246,"coreAnchor":1105.5,"softBottom":3,"anchor":1112,"footAnchor":1103.5,"cellAnchor":1097}],[{"sx":23,"sy":672,"sw":238,"sh":254,"coreHeight":250,"coreAnchor":143,"softBottom":2,"anchor":142,"footAnchor":147,"cellAnchor":156.5},{"sx":326,"sy":632,"sw":278,"sh":292,"coreHeight":281,"coreAnchor":464,"softBottom":2,"anchor":465,"footAnchor":466.5,"cellAnchor":469},{"sx":625,"sy":625,"sw":315,"sh":305,"coreHeight":303,"coreAnchor":782.5,"softBottom":2,"anchor":782.5,"footAnchor":780.5,"cellAnchor":782.5},{"sx":940,"sy":644,"sw":283,"sh":280,"coreHeight":263,"coreAnchor":1084.5,"softBottom":1,"anchor":1081.5,"footAnchor":1072.5,"cellAnchor":1097}],[{"sx":78,"sy":962,"sw":158,"sh":281,"coreHeight":279,"coreAnchor":157,"softBottom":1,"anchor":157,"footAnchor":156.5,"cellAnchor":156.5},{"sx":329,"sy":978,"sw":282,"sh":264,"coreHeight":261,"coreAnchor":469.5,"softBottom":1,"anchor":470,"footAnchor":478.5,"cellAnchor":470},{"sx":646,"sy":983,"sw":271,"sh":259,"coreHeight":252,"coreAnchor":780,"softBottom":1,"anchor":781.5,"footAnchor":787.5,"cellAnchor":783.5},{"sx":944,"sy":936,"sw":302,"sh":308,"coreHeight":303,"coreAnchor":1092.5,"softBottom":4,"anchor":1095,"footAnchor":1090.5,"cellAnchor":1097}]],"refHeight":290.88}},"SPRITE_SPORT_PILOT:WHIRO":{"sig":[455543,"JASRiPrR5cmsM9E0rl6cybe7CCUoUpg8J8I44AAAZWwKOXwTbD/xwA5ZD4htNTV3OwAIWRuXAAAAAA=="],"geometry":{"rows":[[{"sx":53,"sy":6,"sw":203,"sh":304,"coreHeight":301,"coreAnchor":155,"softBottom":1,"anchor":154.5,"footAnchor":152.5,"cellAnchor":158},{"sx":403,"sy":6,"sw":141,"sh":305,"coreHeight":304,"coreAnchor":473.5,"softBottom":0,"anchor":473.5,"footAnchor":466,"cellAnchor":473.5},{"sx":682,"sy":7,"sw":214,"sh":304,"coreHeight":303,"coreAnchor":789,"softBottom":0,"anchor":789,"footAnchor":787,"cellAnchor":789},{"sx":1036,"sy":6,"sw":134,"sh":305,"coreHeight":303,"coreAnchor":1103,"softBottom":0,"anchor":1103,"footAnchor":1094.5,"cellAnchor":1105}],[{"sx":49,"sy":324,"sw":212,"sh":292,"coreHeight":289,"coreAnchor":155,"softBottom":2,"anchor":155,"footAnchor":154.5,"cellAnchor":158},{"sx":357,"sy":324,"sw":219,"sh":292,"coreHeight":288,"coreAnchor":466,"softBottom":2,"anchor":466.5,"footAnchor":465.5,"cellAnchor":473.5},{"sx":665,"sy":325,"sw":261,"sh":291,"coreHeight":288,"coreAnchor":795.5,"softBottom":2,"anchor":795.5,"footAnchor":772.5,"cellAnchor":789},{"sx":997,"sy":324,"sw":212,"sh":292,"coreHeight":289,"coreAnchor":1103,"softBottom":2,"anchor":1103,"footAnchor":1102.5,"cellAnchor":1105}],[{"sx":71,"sy":626,"sw":178,"sh":296,"coreHeight":292,"coreAnchor":162.5,"softBottom":2,"anchor":160,"footAnchor":115.5,"cellAnchor":158},{"sx":368,"sy":628,"sw":232,"sh":294,"coreHeight":291,"coreAnchor":484,"softBottom":2,"anchor":484,"footAnchor":413,"cellAnchor":473.5},{"sx":708,"sy":628,"sw":143,"sh":294,"coreHeight":291,"coreAnchor":783,"softBottom":2,"anchor":779.5,"footAnchor":766,"cellAnchor":789},{"sx":1026,"sy":624,"sw":156,"sh":208,"coreHeight":205,"coreAnchor":1104,"softBottom":2,"anchor":1104,"footAnchor":1118.5,"cellAnchor":1105}],[{"sx":22,"sy":948,"sw":294,"sh":284,"coreHeight":282,"coreAnchor":158,"softBottom":1,"anchor":169,"footAnchor":126,"cellAnchor":158},{"sx":316,"sy":989,"sw":294,"sh":170,"coreHeight":167,"coreAnchor":463,"softBottom":1,"anchor":463,"footAnchor":503,"cellAnchor":470},{"sx":624,"sy":1142,"sw":323,"sh":77,"coreHeight":75,"coreAnchor":784.5,"softBottom":1,"anchor":785.5,"footAnchor":760,"cellAnchor":785.5},{"sx":987,"sy":934,"sw":253,"sh":299,"coreHeight":297,"coreAnchor":1113.5,"softBottom":1,"anchor":1113.5,"footAnchor":1124,"cellAnchor":1105}]],"refHeight":290.88}},"SPRITE_SPECIAL_PILOT:WHIRO":{"sig":[1049743,"8AHp/YyTmkS54ZvcIk0AAAAToAABWyCwCRAAAAAABChRwAAAADwAAFkAAmoAAH0IeABaQAAv/NOAAAAA"],"geometry":{"rows":[[{"sx":42,"sy":12,"sw":223,"sh":284,"coreHeight":281,"coreAnchor":155,"softBottom":1,"anchor":153.5,"footAnchor":150,"cellAnchor":158},{"sx":332,"sy":6,"sw":288,"sh":290,"coreHeight":282,"coreAnchor":463,"softBottom":2,"anchor":476,"footAnchor":465,"cellAnchor":468},{"sx":620,"sy":17,"sw":327,"sh":281,"coreHeight":266,"coreAnchor":783.5,"softBottom":2,"anchor":783.5,"footAnchor":762,"cellAnchor":783.5},{"sx":947,"sy":9,"sw":280,"sh":287,"coreHeight":284,"coreAnchor":1117,"softBottom":2,"anchor":1087,"footAnchor":1105.5,"cellAnchor":1105}],[{"sx":15,"sy":342,"sw":257,"sh":260,"coreHeight":257,"coreAnchor":141,"softBottom":2,"anchor":143.5,"footAnchor":153.5,"cellAnchor":158},{"sx":321,"sy":321,"sw":288,"sh":285,"coreHeight":282,"coreAnchor":451,"softBottom":2,"anchor":465,"footAnchor":467,"cellAnchor":462.5},{"sx":609,"sy":316,"sw":340,"sh":307,"coreHeight":286,"coreAnchor":779,"softBottom":17,"anchor":779,"footAnchor":770,"cellAnchor":779},{"sx":949,"sy":342,"sw":298,"sh":259,"coreHeight":256,"coreAnchor":1107.5,"softBottom":1,"anchor":1098,"footAnchor":1107,"cellAnchor":1106}],[{"sx":16,"sy":696,"sw":300,"sh":212,"coreHeight":210,"coreAnchor":177.5,"softBottom":1,"anchor":166,"footAnchor":149.5,"cellAnchor":158},{"sx":316,"sy":637,"sw":283,"sh":273,"coreHeight":255,"coreAnchor":450.5,"softBottom":1,"anchor":457.5,"footAnchor":443.5,"cellAnchor":457.5},{"sx":599,"sy":623,"sw":349,"sh":309,"coreHeight":291,"coreAnchor":773.5,"softBottom":17,"anchor":773.5,"footAnchor":773.5,"cellAnchor":773.5},{"sx":948,"sy":664,"sw":295,"sh":245,"coreHeight":212,"coreAnchor":1106.5,"softBottom":1,"anchor":1095.5,"footAnchor":1108,"cellAnchor":1105.5}],[{"sx":47,"sy":936,"sw":215,"sh":295,"coreHeight":283,"coreAnchor":161.5,"softBottom":1,"anchor":154.5,"footAnchor":164.5,"cellAnchor":158},{"sx":341,"sy":938,"sw":269,"sh":294,"coreHeight":291,"coreAnchor":455.5,"softBottom":2,"anchor":475.5,"footAnchor":461,"cellAnchor":463},{"sx":610,"sy":932,"sw":331,"sh":299,"coreHeight":298,"coreAnchor":774,"softBottom":1,"anchor":775.5,"footAnchor":759.5,"cellAnchor":778.5},{"sx":1009,"sy":937,"sw":181,"sh":295,"coreHeight":292,"coreAnchor":1103,"softBottom":2,"anchor":1099.5,"footAnchor":1109.5,"cellAnchor":1105}]],"refHeight":283}},"SPRITE_ARMOUR_PILOT:WHIRO":{"sig":[528135,"LS11d/mVLpo3SmOPjeDrF7Gwv7yTUiUXxFtxTUpapf7fgQFD1G+IaEvGN6ZI0xhZnkpn1B5GD8kAAAAA"],"geometry":{"rows":[[{"sx":56,"sy":11,"sw":208,"sh":292,"coreHeight":290,"coreAnchor":159.5,"softBottom":1,"anchor":160,"footAnchor":159,"cellAnchor":156},{"sx":389,"sy":12,"sw":165,"sh":290,"coreHeight":286,"coreAnchor":472,"softBottom":2,"anchor":471.5,"footAnchor":447,"cellAnchor":467.5},{"sx":688,"sy":12,"sw":197,"sh":291,"coreHeight":289,"coreAnchor":786.5,"softBottom":1,"anchor":786.5,"footAnchor":775.5,"cellAnchor":779},{"sx":1027,"sy":12,"sw":162,"sh":290,"coreHeight":288,"coreAnchor":1108,"softBottom":1,"anchor":1108,"footAnchor":1078.5,"cellAnchor":1091}],[{"sx":42,"sy":324,"sw":216,"sh":292,"coreHeight":290,"coreAnchor":149.5,"softBottom":1,"anchor":150,"footAnchor":154.5,"cellAnchor":156},{"sx":352,"sy":322,"sw":210,"sh":294,"coreHeight":290,"coreAnchor":457,"softBottom":1,"anchor":457,"footAnchor":460.5,"cellAnchor":467.5},{"sx":653,"sy":328,"sw":259,"sh":288,"coreHeight":286,"coreAnchor":782,"softBottom":1,"anchor":782.5,"footAnchor":766.5,"cellAnchor":779},{"sx":979,"sy":324,"sw":209,"sh":292,"coreHeight":290,"coreAnchor":1083.5,"softBottom":1,"anchor":1083.5,"footAnchor":1085.5,"cellAnchor":1091}],[{"sx":45,"sy":638,"sw":173,"sh":296,"coreHeight":293,"coreAnchor":131,"softBottom":1,"anchor":131.5,"footAnchor":128,"cellAnchor":156},{"sx":338,"sy":640,"sw":276,"sh":294,"coreHeight":291,"coreAnchor":476,"softBottom":2,"anchor":476,"footAnchor":427,"cellAnchor":467.5},{"sx":663,"sy":636,"sw":177,"sh":295,"coreHeight":292,"coreAnchor":751,"softBottom":1,"anchor":751.5,"footAnchor":761,"cellAnchor":779},{"sx":976,"sy":631,"sw":200,"sh":307,"coreHeight":224,"coreAnchor":1076,"softBottom":81,"anchor":1076,"footAnchor":1082,"cellAnchor":1091}],[{"sx":37,"sy":986,"sw":240,"sh":259,"coreHeight":256,"coreAnchor":158,"softBottom":1,"anchor":157,"footAnchor":195.5,"cellAnchor":156},{"sx":316,"sy":967,"sw":283,"sh":257,"coreHeight":254,"coreAnchor":457,"softBottom":1,"anchor":457.5,"footAnchor":435.5,"cellAnchor":455.5},{"sx":599,"sy":1151,"sw":325,"sh":87,"coreHeight":84,"coreAnchor":761,"softBottom":1,"anchor":761.5,"footAnchor":719.5,"cellAnchor":767},{"sx":984,"sy":938,"sw":263,"sh":323,"coreHeight":315,"coreAnchor":1097,"softBottom":7,"anchor":1115.5,"footAnchor":1096.5,"cellAnchor":1091}]],"refHeight":290}},"SPRITE_ARMOUR_SPECIAL_PILOT:WHIRO":{"sig":[1112651,"Y+AAAE7NY4AEGOAAGrsKV/0gAAAAOsQABq+igAAAAloARAA4oABCRSPneI9IAAAb4AAAAD6PUjAAAAA="],"geometry":{"rows":[[{"sx":53,"sy":16,"sw":259,"sh":279,"coreHeight":275,"coreAnchor":143,"softBottom":2,"anchor":182.5,"footAnchor":142.5,"cellAnchor":156},{"sx":312,"sy":20,"sw":249,"sh":274,"coreHeight":271,"coreAnchor":436,"softBottom":1,"anchor":436.5,"footAnchor":446,"cellAnchor":460.5},{"sx":609,"sy":50,"sw":356,"sh":242,"coreHeight":237,"coreAnchor":787,"softBottom":2,"anchor":787,"footAnchor":726,"cellAnchor":787},{"sx":965,"sy":18,"sw":249,"sh":276,"coreHeight":273,"coreAnchor":1096,"softBottom":1,"anchor":1089.5,"footAnchor":1072.5,"cellAnchor":1106}],[{"sx":12,"sy":330,"sw":297,"sh":271,"coreHeight":268,"coreAnchor":143,"softBottom":1,"anchor":160.5,"footAnchor":138.5,"cellAnchor":154.5},{"sx":309,"sy":307,"sw":271,"sh":309,"coreHeight":291,"coreAnchor":444.5,"softBottom":16,"anchor":444.5,"footAnchor":442,"cellAnchor":444.5},{"sx":580,"sy":307,"sw":363,"sh":309,"coreHeight":291,"coreAnchor":761.5,"softBottom":18,"anchor":761.5,"footAnchor":744,"cellAnchor":761.5},{"sx":943,"sy":332,"sw":281,"sh":269,"coreHeight":266,"coreAnchor":1074.5,"softBottom":1,"anchor":1083.5,"footAnchor":1094,"cellAnchor":1095}],[{"sx":22,"sy":628,"sw":269,"sh":282,"coreHeight":278,"coreAnchor":137.5,"softBottom":2,"anchor":156.5,"footAnchor":123,"cellAnchor":145.5},{"sx":291,"sy":616,"sw":293,"sh":294,"coreHeight":293,"coreAnchor":437.5,"softBottom":1,"anchor":437.5,"footAnchor":438.5,"cellAnchor":437.5},{"sx":584,"sy":616,"sw":353,"sh":308,"coreHeight":291,"coreAnchor":760.5,"softBottom":17,"anchor":760.5,"footAnchor":754,"cellAnchor":760.5},{"sx":937,"sy":626,"sw":281,"sh":284,"coreHeight":268,"coreAnchor":1088,"softBottom":1,"anchor":1077.5,"footAnchor":1086,"cellAnchor":1092}],[{"sx":60,"sy":926,"sw":248,"sh":322,"coreHeight":299,"coreAnchor":150,"softBottom":1,"anchor":184,"footAnchor":153,"cellAnchor":154},{"sx":308,"sy":926,"sw":292,"sh":322,"coreHeight":319,"coreAnchor":432,"softBottom":1,"anchor":454,"footAnchor":429,"cellAnchor":454},{"sx":600,"sy":924,"sw":313,"sh":322,"coreHeight":321,"coreAnchor":754,"softBottom":1,"anchor":756.5,"footAnchor":751,"cellAnchor":767.5},{"sx":956,"sy":961,"sw":244,"sh":287,"coreHeight":284,"coreAnchor":1073.5,"softBottom":1,"anchor":1078,"footAnchor":1078,"cellAnchor":1091}]],"refHeight":299}},"SPRITE_SPORT_PILOT:RAHU":{"sig":[429167,"tCEqrwB9CWAU2/cyXL2vfwP+N31x9FMclfo0QAeS5gt4THgOnjIeKIpiSpXn+mLSFwrmgARg8AAAAA=="],"geometry":{"rows":[[{"sx":72,"sy":20,"sw":182,"sh":282,"coreHeight":278,"coreAnchor":162.5,"softBottom":2,"anchor":163,"footAnchor":161.5,"cellAnchor":157.5},{"sx":388,"sy":21,"sw":139,"sh":281,"coreHeight":278,"coreAnchor":458,"softBottom":1,"anchor":457.5,"footAnchor":459.5,"cellAnchor":472.5},{"sx":697,"sy":20,"sw":200,"sh":282,"coreHeight":277,"coreAnchor":797,"softBottom":2,"anchor":797,"footAnchor":794.5,"cellAnchor":788},{"sx":1042,"sy":20,"sw":116,"sh":280,"coreHeight":277,"coreAnchor":1100,"softBottom":1,"anchor":1100,"footAnchor":1105,"cellAnchor":1103.5}],[{"sx":53,"sy":333,"sw":191,"sh":273,"coreHeight":270,"coreAnchor":148.5,"softBottom":1,"anchor":148.5,"footAnchor":148,"cellAnchor":157.5},{"sx":365,"sy":333,"sw":207,"sh":273,"coreHeight":269,"coreAnchor":468,"softBottom":1,"anchor":468.5,"footAnchor":467.5,"cellAnchor":472.5},{"sx":669,"sy":333,"sw":255,"sh":273,"coreHeight":269,"coreAnchor":796.5,"softBottom":1,"anchor":796.5,"footAnchor":775.5,"cellAnchor":788},{"sx":1004,"sy":334,"sw":198,"sh":272,"coreHeight":269,"coreAnchor":1102.5,"softBottom":1,"anchor":1103,"footAnchor":1102,"cellAnchor":1103.5}],[{"sx":77,"sy":639,"sw":161,"sh":285,"coreHeight":280,"coreAnchor":157.5,"softBottom":2,"anchor":157.5,"footAnchor":128.5,"cellAnchor":157.5},{"sx":355,"sy":640,"sw":254,"sh":282,"coreHeight":277,"coreAnchor":482,"softBottom":2,"anchor":482,"footAnchor":432.5,"cellAnchor":472.5},{"sx":712,"sy":638,"sw":146,"sh":284,"coreHeight":281,"coreAnchor":785,"softBottom":1,"anchor":785,"footAnchor":776.5,"cellAnchor":788},{"sx":1022,"sy":630,"sw":158,"sh":229,"coreHeight":226,"coreAnchor":1100.5,"softBottom":1,"anchor":1101,"footAnchor":1080,"cellAnchor":1103.5}],[{"sx":32,"sy":958,"sw":253,"sh":272,"coreHeight":270,"coreAnchor":158.5,"softBottom":1,"anchor":158.5,"footAnchor":179,"cellAnchor":157.5},{"sx":322,"sy":990,"sw":290,"sh":167,"coreHeight":164,"coreAnchor":467,"softBottom":1,"anchor":467,"footAnchor":527.5,"cellAnchor":472.5},{"sx":637,"sy":1108,"sw":303,"sh":81,"coreHeight":79,"coreAnchor":789.5,"softBottom":1,"anchor":788.5,"footAnchor":741,"cellAnchor":788},{"sx":1010,"sy":944,"sw":212,"sh":292,"coreHeight":289,"coreAnchor":1116.5,"softBottom":1,"anchor":1116,"footAnchor":1116,"cellAnchor":1103.5}]],"refHeight":270}},"SPRITE_SPECIAL_PILOT:RAHU":{"sig":[936631,"E0RmCHrJZwWbRstdEYUAcE1BlXz8TBiow9qM6CEO2XtAg985XszbajCHoA8gQILkBQAABUeacAAAAA=="],"geometry":{"rows":[[{"sx":47,"sy":34,"sw":210,"sh":266,"coreHeight":261,"coreAnchor":160.5,"softBottom":2,"anchor":152,"footAnchor":160,"cellAnchor":157.5},{"sx":326,"sy":14,"sw":254,"sh":285,"coreHeight":272,"coreAnchor":458,"softBottom":1,"anchor":453,"footAnchor":461,"cellAnchor":472.5},{"sx":632,"sy":33,"sw":314,"sh":262,"coreHeight":244,"coreAnchor":789.5,"softBottom":1,"anchor":789,"footAnchor":741.5,"cellAnchor":788},{"sx":946,"sy":25,"sw":259,"sh":275,"coreHeight":262,"coreAnchor":1106,"softBottom":2,"anchor":1075.5,"footAnchor":1106,"cellAnchor":1103.5}],[{"sx":47,"sy":351,"sw":217,"sh":255,"coreHeight":252,"coreAnchor":158.5,"softBottom":1,"anchor":155.5,"footAnchor":158,"cellAnchor":157.5},{"sx":332,"sy":332,"sw":297,"sh":274,"coreHeight":270,"coreAnchor":468.5,"softBottom":1,"anchor":480.5,"footAnchor":478,"cellAnchor":472},{"sx":629,"sy":312,"sw":317,"sh":310,"coreHeight":283,"coreAnchor":786.5,"softBottom":18,"anchor":787.5,"footAnchor":775,"cellAnchor":787.5},{"sx":946,"sy":351,"sw":287,"sh":255,"coreHeight":251,"coreAnchor":1097,"softBottom":1,"anchor":1089.5,"footAnchor":1101.5,"cellAnchor":1103.5}],[{"sx":39,"sy":658,"sw":238,"sh":266,"coreHeight":260,"coreAnchor":165,"softBottom":2,"anchor":158,"footAnchor":160,"cellAnchor":157.5},{"sx":317,"sy":636,"sw":302,"sh":288,"coreHeight":281,"coreAnchor":467.5,"softBottom":2,"anchor":468,"footAnchor":470.5,"cellAnchor":469},{"sx":623,"sy":622,"sw":325,"sh":300,"coreHeight":299,"coreAnchor":785.5,"softBottom":1,"anchor":785.5,"footAnchor":787,"cellAnchor":785.5},{"sx":948,"sy":653,"sw":279,"sh":270,"coreHeight":253,"coreAnchor":1108.5,"softBottom":1,"anchor":1087.5,"footAnchor":1118,"cellAnchor":1104.5}],[{"sx":64,"sy":949,"sw":196,"sh":284,"coreHeight":269,"coreAnchor":161.5,"softBottom":1,"anchor":162,"footAnchor":165,"cellAnchor":157.5},{"sx":363,"sy":940,"sw":220,"sh":294,"coreHeight":291,"coreAnchor":474,"softBottom":2,"anchor":473,"footAnchor":479.5,"cellAnchor":472.5},{"sx":630,"sy":935,"sw":309,"sh":299,"coreHeight":297,"coreAnchor":784.5,"softBottom":2,"anchor":784.5,"footAnchor":786.5,"cellAnchor":788},{"sx":1017,"sy":949,"sw":196,"sh":288,"coreHeight":284,"coreAnchor":1116.5,"softBottom":1,"anchor":1115,"footAnchor":1116,"cellAnchor":1103.5}]],"refHeight":272.64}},"SPRITE_ARMOUR_PILOT:RAHU":{"sig":[515095,"DMVYdNTCFv9Ou+qDER8LjrcRnK/RT+uKdsgFDXI8f5CTQuXhZMFfavlh4Wi8K0o0zldkHoEMqAAAAA=="],"geometry":{"rows":[[{"sx":54,"sy":15,"sw":202,"sh":285,"coreHeight":282,"coreAnchor":155,"softBottom":1,"anchor":155,"footAnchor":154,"cellAnchor":157.5},{"sx":384,"sy":14,"sw":163,"sh":286,"coreHeight":282,"coreAnchor":465.5,"softBottom":1,"anchor":465.5,"footAnchor":462.5,"cellAnchor":472.5},{"sx":692,"sy":19,"sw":203,"sh":281,"coreHeight":277,"coreAnchor":793.5,"softBottom":2,"anchor":793.5,"footAnchor":792,"cellAnchor":788},{"sx":1016,"sy":20,"sw":167,"sh":279,"coreHeight":277,"coreAnchor":1100,"softBottom":1,"anchor":1099.5,"footAnchor":1100.5,"cellAnchor":1103.5}],[{"sx":51,"sy":325,"sw":209,"sh":281,"coreHeight":277,"coreAnchor":155,"softBottom":2,"anchor":155.5,"footAnchor":163,"cellAnchor":157.5},{"sx":368,"sy":334,"sw":209,"sh":272,"coreHeight":269,"coreAnchor":472.5,"softBottom":2,"anchor":472.5,"footAnchor":472,"cellAnchor":472.5},{"sx":664,"sy":334,"sw":258,"sh":272,"coreHeight":268,"coreAnchor":793.5,"softBottom":2,"anchor":793,"footAnchor":781.5,"cellAnchor":788},{"sx":993,"sy":326,"sw":213,"sh":280,"coreHeight":277,"coreAnchor":1099.5,"softBottom":2,"anchor":1099.5,"footAnchor":1104.5,"cellAnchor":1103.5}],[{"sx":48,"sy":635,"sw":198,"sh":285,"coreHeight":283,"coreAnchor":147.5,"softBottom":1,"anchor":147,"footAnchor":118,"cellAnchor":157.5},{"sx":340,"sy":634,"sw":262,"sh":285,"coreHeight":282,"coreAnchor":471.5,"softBottom":1,"anchor":471,"footAnchor":428,"cellAnchor":472.5},{"sx":691,"sy":635,"sw":178,"sh":285,"coreHeight":283,"coreAnchor":780,"softBottom":1,"anchor":780,"footAnchor":740.5,"cellAnchor":788},{"sx":988,"sy":633,"sw":212,"sh":215,"coreHeight":212,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1086,"cellAnchor":1103.5}],[{"sx":54,"sy":963,"sw":235,"sh":267,"coreHeight":264,"coreAnchor":172,"softBottom":1,"anchor":171.5,"footAnchor":194.5,"cellAnchor":157.5},{"sx":344,"sy":980,"sw":271,"sh":207,"coreHeight":204,"coreAnchor":480,"softBottom":1,"anchor":479.5,"footAnchor":551,"cellAnchor":472.5},{"sx":633,"sy":1080,"sw":307,"sh":112,"coreHeight":109,"coreAnchor":786.5,"softBottom":1,"anchor":786.5,"footAnchor":862.5,"cellAnchor":788},{"sx":972,"sy":933,"sw":289,"sh":314,"coreHeight":305,"coreAnchor":1098,"softBottom":7,"anchor":1116.5,"footAnchor":1112,"cellAnchor":1103.5}]],"refHeight":277}},"SPRITE_ARMOUR_SPECIAL_PILOT:RAHU":{"sig":[969263,"9b8TgmRfhhm0O9Mv0/0Xt5GAsSa7aE2pNbwAergYQ9acJYa4bImDe1PmPvb6jO20nmFpMREM7mnAAAAA"],"geometry":{"rows":[[{"sx":39,"sy":15,"sw":223,"sh":277,"coreHeight":274,"coreAnchor":153.5,"softBottom":1,"anchor":150.5,"footAnchor":153,"cellAnchor":157.5},{"sx":316,"sy":26,"sw":280,"sh":266,"coreHeight":263,"coreAnchor":458,"softBottom":1,"anchor":456,"footAnchor":481.5,"cellAnchor":472.5},{"sx":652,"sy":4,"sw":294,"sh":308,"coreHeight":274,"coreAnchor":799.5,"softBottom":20,"anchor":799,"footAnchor":768,"cellAnchor":788},{"sx":946,"sy":16,"sw":269,"sh":278,"coreHeight":275,"coreAnchor":1099,"softBottom":1,"anchor":1080.5,"footAnchor":1108.5,"cellAnchor":1103.5}],[{"sx":30,"sy":360,"sw":238,"sh":232,"coreHeight":227,"coreAnchor":148.5,"softBottom":3,"anchor":149,"footAnchor":159.5,"cellAnchor":157.5},{"sx":318,"sy":317,"sw":271,"sh":274,"coreHeight":259,"coreAnchor":456.5,"softBottom":1,"anchor":453.5,"footAnchor":477.5,"cellAnchor":472.5},{"sx":630,"sy":312,"sw":316,"sh":297,"coreHeight":277,"coreAnchor":788,"softBottom":20,"anchor":788,"footAnchor":794.5,"cellAnchor":788},{"sx":981,"sy":338,"sw":243,"sh":253,"coreHeight":250,"coreAnchor":1100,"softBottom":1,"anchor":1102.5,"footAnchor":1111.5,"cellAnchor":1103.5}],[{"sx":34,"sy":654,"sw":220,"sh":248,"coreHeight":245,"coreAnchor":149.5,"softBottom":1,"anchor":144,"footAnchor":162,"cellAnchor":157.5},{"sx":332,"sy":624,"sw":298,"sh":280,"coreHeight":267,"coreAnchor":473.5,"softBottom":2,"anchor":481,"footAnchor":479,"cellAnchor":472.5},{"sx":630,"sy":609,"sw":316,"sh":303,"coreHeight":291,"coreAnchor":787,"softBottom":12,"anchor":788,"footAnchor":789.5,"cellAnchor":788},{"sx":973,"sy":619,"sw":258,"sh":282,"coreHeight":241,"coreAnchor":1094.5,"softBottom":1,"anchor":1102,"footAnchor":1113.5,"cellAnchor":1103.5}],[{"sx":52,"sy":927,"sw":216,"sh":310,"coreHeight":292,"coreAnchor":160,"softBottom":1,"anchor":160,"footAnchor":163.5,"cellAnchor":157.5},{"sx":356,"sy":916,"sw":226,"sh":321,"coreHeight":313,"coreAnchor":470.5,"softBottom":1,"anchor":469,"footAnchor":478.5,"cellAnchor":472.5},{"sx":637,"sy":912,"sw":303,"sh":335,"coreHeight":326,"coreAnchor":789.5,"softBottom":8,"anchor":788.5,"footAnchor":789.5,"cellAnchor":788},{"sx":996,"sy":948,"sw":207,"sh":289,"coreHeight":285,"coreAnchor":1100,"softBottom":1,"anchor":1099.5,"footAnchor":1113,"cellAnchor":1103.5}]],"refHeight":292}},"SPRITE_SPORT_PILOT:FALAK":{"sig":[406315,"+cbdIDvH0oP90HC34crYkN6mcbmGG4QyjApt8E6QAbUyRsRAPUQIQmRDUDLWLrb9wqZBRfqqFIkAAAA="],"geometry":{"rows":[[{"sx":57,"sy":14,"sw":197,"sh":290,"coreHeight":285,"coreAnchor":155.5,"softBottom":2,"anchor":155.5,"footAnchor":154.5,"cellAnchor":157.5},{"sx":397,"sy":14,"sw":141,"sh":291,"coreHeight":288,"coreAnchor":468,"softBottom":1,"anchor":467.5,"footAnchor":466,"cellAnchor":473},{"sx":725,"sy":14,"sw":128,"sh":285,"coreHeight":282,"coreAnchor":789,"softBottom":1,"anchor":789,"footAnchor":780.5,"cellAnchor":788.5},{"sx":1021,"sy":14,"sw":151,"sh":288,"coreHeight":283,"coreAnchor":1096.5,"softBottom":1,"anchor":1096.5,"footAnchor":1102.5,"cellAnchor":1104}],[{"sx":58,"sy":332,"sw":196,"sh":276,"coreHeight":271,"coreAnchor":156,"softBottom":2,"anchor":156,"footAnchor":155.5,"cellAnchor":157.5},{"sx":361,"sy":334,"sw":208,"sh":274,"coreHeight":271,"coreAnchor":465,"softBottom":2,"anchor":465,"footAnchor":464.5,"cellAnchor":473},{"sx":667,"sy":333,"sw":257,"sh":274,"coreHeight":271,"coreAnchor":795.5,"softBottom":1,"anchor":795.5,"footAnchor":780.5,"cellAnchor":788.5},{"sx":1000,"sy":333,"sw":208,"sh":274,"coreHeight":270,"coreAnchor":1104.5,"softBottom":1,"anchor":1104,"footAnchor":1104,"cellAnchor":1104}],[{"sx":94,"sy":631,"sw":134,"sh":292,"coreHeight":289,"coreAnchor":161.5,"softBottom":1,"anchor":161,"footAnchor":135,"cellAnchor":157.5},{"sx":338,"sy":636,"sw":268,"sh":285,"coreHeight":281,"coreAnchor":471.5,"softBottom":1,"anchor":472,"footAnchor":416.5,"cellAnchor":473},{"sx":723,"sy":632,"sw":121,"sh":290,"coreHeight":287,"coreAnchor":783,"softBottom":1,"anchor":783.5,"footAnchor":758,"cellAnchor":788.5},{"sx":1023,"sy":629,"sw":140,"sh":207,"coreHeight":203,"coreAnchor":1093,"softBottom":1,"anchor":1093,"footAnchor":1085.5,"cellAnchor":1104}],[{"sx":58,"sy":974,"sw":200,"sh":256,"coreHeight":250,"coreAnchor":158.5,"softBottom":1,"anchor":158,"footAnchor":165.5,"cellAnchor":157.5},{"sx":334,"sy":1008,"sw":278,"sh":178,"coreHeight":175,"coreAnchor":473.5,"softBottom":1,"anchor":473,"footAnchor":539.5,"cellAnchor":473},{"sx":638,"sy":1146,"sw":295,"sh":72,"coreHeight":70,"coreAnchor":787,"softBottom":1,"anchor":785.5,"footAnchor":720,"cellAnchor":788.5},{"sx":1024,"sy":937,"sw":176,"sh":299,"coreHeight":295,"coreAnchor":1112.5,"softBottom":1,"anchor":1112,"footAnchor":1112,"cellAnchor":1104}]],"refHeight":273.59999999999997}},"SPRITE_SPECIAL_PILOT:FALAK":{"sig":[909083,"ibXkQZJXqo4Q5waRCWw5hLbYFrkjNPYadzfAAmsG25QRqg27z1cV3Y4s3DtYAjFM5U9YA42uP2AAAAA="],"geometry":{"rows":[[{"sx":81,"sy":13,"sw":155,"sh":287,"coreHeight":284,"coreAnchor":158.5,"softBottom":1,"anchor":158.5,"footAnchor":158,"cellAnchor":156.5},{"sx":348,"sy":24,"sw":228,"sh":274,"coreHeight":270,"coreAnchor":462,"softBottom":1,"anchor":462,"footAnchor":460.5,"cellAnchor":470},{"sx":642,"sy":29,"sw":278,"sh":267,"coreHeight":260,"coreAnchor":777.5,"softBottom":2,"anchor":781,"footAnchor":757,"cellAnchor":783.5},{"sx":954,"sy":13,"sw":297,"sh":283,"coreHeight":266,"coreAnchor":1098.5,"softBottom":1,"anchor":1102.5,"footAnchor":1061.5,"cellAnchor":1097}],[{"sx":52,"sy":338,"sw":198,"sh":265,"coreHeight":262,"coreAnchor":151,"softBottom":1,"anchor":151,"footAnchor":150.5,"cellAnchor":156.5},{"sx":327,"sy":331,"sw":259,"sh":295,"coreHeight":265,"coreAnchor":458.5,"softBottom":28,"anchor":456.5,"footAnchor":451,"cellAnchor":449.5},{"sx":586,"sy":342,"sw":350,"sh":284,"coreHeight":257,"coreAnchor":760,"softBottom":25,"anchor":761,"footAnchor":758.5,"cellAnchor":763},{"sx":963,"sy":339,"sw":255,"sh":265,"coreHeight":261,"coreAnchor":1091,"softBottom":2,"anchor":1090.5,"footAnchor":1096.5,"cellAnchor":1097}],[{"sx":10,"sy":668,"sw":286,"sh":257,"coreHeight":240,"coreAnchor":153,"softBottom":1,"anchor":153,"footAnchor":154,"cellAnchor":156.5},{"sx":334,"sy":626,"sw":293,"sh":299,"coreHeight":291,"coreAnchor":471,"softBottom":1,"anchor":480.5,"footAnchor":464,"cellAnchor":470},{"sx":627,"sy":626,"sw":309,"sh":299,"coreHeight":298,"coreAnchor":782,"softBottom":1,"anchor":781.5,"footAnchor":785,"cellAnchor":783.5},{"sx":961,"sy":653,"sw":271,"sh":267,"coreHeight":265,"coreAnchor":1096.5,"softBottom":1,"anchor":1096.5,"footAnchor":1091.5,"cellAnchor":1097}],[{"sx":88,"sy":955,"sw":142,"sh":285,"coreHeight":282,"coreAnchor":158.5,"softBottom":1,"anchor":159,"footAnchor":158,"cellAnchor":156.5},{"sx":368,"sy":961,"sw":194,"sh":279,"coreHeight":276,"coreAnchor":465,"softBottom":1,"anchor":465,"footAnchor":471.5,"cellAnchor":470},{"sx":693,"sy":962,"sw":175,"sh":278,"coreHeight":274,"coreAnchor":781,"softBottom":1,"anchor":780.5,"footAnchor":781.5,"cellAnchor":783.5},{"sx":1002,"sy":940,"sw":172,"sh":300,"coreHeight":296,"coreAnchor":1088,"softBottom":2,"anchor":1088,"footAnchor":1087.5,"cellAnchor":1097}]],"refHeight":284.15999999999997}},"SPRITE_ARMOUR_PILOT:FALAK":{"sig":[578355,"1Y+voi6y1x2sajR41CiLzpBIZG4gASKIaMyggNcIGs7ZH0zZDXu8V9jvs6Q8GSmOANYAB4AK2UAAAAA="],"geometry":{"rows":[[{"sx":34,"sy":20,"sw":242,"sh":286,"coreHeight":281,"coreAnchor":159.5,"softBottom":2,"anchor":155,"footAnchor":162,"cellAnchor":156},{"sx":357,"sy":19,"sw":210,"sh":287,"coreHeight":282,"coreAnchor":467.5,"softBottom":2,"anchor":462,"footAnchor":467,"cellAnchor":467.5},{"sx":686,"sy":19,"sw":172,"sh":287,"coreHeight":282,"coreAnchor":774.5,"softBottom":1,"anchor":772,"footAnchor":788,"cellAnchor":779},{"sx":1011,"sy":19,"sw":161,"sh":287,"coreHeight":284,"coreAnchor":1093.5,"softBottom":1,"anchor":1091.5,"footAnchor":1098,"cellAnchor":1091}],[{"sx":51,"sy":341,"sw":219,"sh":279,"coreHeight":274,"coreAnchor":161,"softBottom":2,"anchor":160.5,"footAnchor":160.5,"cellAnchor":156},{"sx":354,"sy":343,"sw":229,"sh":277,"coreHeight":272,"coreAnchor":468,"softBottom":2,"anchor":468.5,"footAnchor":471,"cellAnchor":467.5},{"sx":649,"sy":357,"sw":276,"sh":263,"coreHeight":258,"coreAnchor":782.5,"softBottom":2,"anchor":787,"footAnchor":758.5,"cellAnchor":779},{"sx":985,"sy":344,"sw":207,"sh":276,"coreHeight":271,"coreAnchor":1088.5,"softBottom":2,"anchor":1088.5,"footAnchor":1088,"cellAnchor":1091}],[{"sx":58,"sy":640,"sw":170,"sh":288,"coreHeight":284,"coreAnchor":143,"softBottom":1,"anchor":143,"footAnchor":141,"cellAnchor":156},{"sx":330,"sy":650,"sw":272,"sh":278,"coreHeight":274,"coreAnchor":466,"softBottom":1,"anchor":466,"footAnchor":414.5,"cellAnchor":467.5},{"sx":681,"sy":644,"sw":157,"sh":284,"coreHeight":280,"coreAnchor":760,"softBottom":1,"anchor":759.5,"footAnchor":754.5,"cellAnchor":779},{"sx":998,"sy":641,"sw":174,"sh":295,"coreHeight":189,"coreAnchor":1089.5,"softBottom":103,"anchor":1085,"footAnchor":1099.5,"cellAnchor":1091}],[{"sx":57,"sy":980,"sw":226,"sh":257,"coreHeight":253,"coreAnchor":170,"softBottom":2,"anchor":170,"footAnchor":195.5,"cellAnchor":156},{"sx":331,"sy":995,"sw":265,"sh":222,"coreHeight":217,"coreAnchor":464,"softBottom":1,"anchor":463.5,"footAnchor":403,"cellAnchor":467.5},{"sx":631,"sy":1088,"sw":289,"sh":99,"coreHeight":94,"coreAnchor":777.5,"softBottom":2,"anchor":775.5,"footAnchor":860.5,"cellAnchor":779},{"sx":1006,"sy":936,"sw":192,"sh":313,"coreHeight":311,"coreAnchor":1101.5,"softBottom":1,"anchor":1102,"footAnchor":1108,"cellAnchor":1091}]],"refHeight":274}},"SPRITE_ARMOUR_SPECIAL_PILOT:FALAK":{"sig":[1178895,"uPPFjSsbICpiD5+o674uACtF/cWML+uD8jCYTQH8ItjEFtqLAfcAAAAAADeI5GBAohVXAABKPgkLfCAA"],"geometry":{"rows":[[{"sx":38,"sy":26,"sw":232,"sh":275,"coreHeight":271,"coreAnchor":153.5,"softBottom":1,"anchor":154,"footAnchor":162.5,"cellAnchor":156.5},{"sx":314,"sy":9,"sw":290,"sh":292,"coreHeight":288,"coreAnchor":449.5,"softBottom":1,"anchor":459,"footAnchor":460,"cellAnchor":458.5},{"sx":604,"sy":15,"sw":335,"sh":281,"coreHeight":267,"coreAnchor":771,"softBottom":1,"anchor":771.5,"footAnchor":728.5,"cellAnchor":772},{"sx":956,"sy":29,"sw":291,"sh":272,"coreHeight":269,"coreAnchor":1099.5,"softBottom":1,"anchor":1101.5,"footAnchor":1100,"cellAnchor":1097}],[{"sx":34,"sy":326,"sw":278,"sh":274,"coreHeight":269,"coreAnchor":144,"softBottom":2,"anchor":173,"footAnchor":153.5,"cellAnchor":156},{"sx":312,"sy":340,"sw":301,"sh":260,"coreHeight":255,"coreAnchor":461.5,"softBottom":1,"anchor":462.5,"footAnchor":438.5,"cellAnchor":462.5},{"sx":613,"sy":348,"sw":325,"sh":269,"coreHeight":235,"coreAnchor":774.5,"softBottom":19,"anchor":775.5,"footAnchor":774,"cellAnchor":776.5},{"sx":961,"sy":346,"sw":281,"sh":251,"coreHeight":245,"coreAnchor":1101.5,"softBottom":3,"anchor":1101.5,"footAnchor":1102.5,"cellAnchor":1097}],[{"sx":14,"sy":656,"sw":297,"sh":248,"coreHeight":240,"coreAnchor":149.5,"softBottom":1,"anchor":162.5,"footAnchor":152,"cellAnchor":155.5},{"sx":311,"sy":618,"sw":299,"sh":286,"coreHeight":278,"coreAnchor":449.5,"softBottom":1,"anchor":460.5,"footAnchor":451.5,"cellAnchor":460.5},{"sx":610,"sy":617,"sw":326,"sh":291,"coreHeight":288,"coreAnchor":771.5,"softBottom":3,"anchor":773,"footAnchor":763,"cellAnchor":775},{"sx":946,"sy":617,"sw":294,"sh":289,"coreHeight":279,"coreAnchor":1086,"softBottom":2,"anchor":1093,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":54,"sy":960,"sw":184,"sh":276,"coreHeight":273,"coreAnchor":146,"softBottom":1,"anchor":146,"footAnchor":158,"cellAnchor":156.5},{"sx":347,"sy":966,"sw":215,"sh":272,"coreHeight":268,"coreAnchor":455,"softBottom":2,"anchor":454.5,"footAnchor":462,"cellAnchor":469.5},{"sx":626,"sy":964,"sw":280,"sh":274,"coreHeight":270,"coreAnchor":765,"softBottom":1,"anchor":766,"footAnchor":779,"cellAnchor":783},{"sx":963,"sy":931,"sw":259,"sh":307,"coreHeight":305,"coreAnchor":1092.5,"softBottom":1,"anchor":1092.5,"footAnchor":1106.5,"cellAnchor":1097}]],"refHeight":292.8}},"SPRITE_SPORT_PILOT:MICTLANTECUHTLI":{"sig":[474071,"zCWA0vA2qUP/dFK64U3O1nAEjEUjhSGFWGFkGA4AwcpVrjC+ox1Mi78iUoBLBUuBiCWIXT2WGAAAAA=="],"geometry":{"rows":[[{"sx":67,"sy":18,"sw":179,"sh":288,"coreHeight":284,"coreAnchor":156.5,"softBottom":2,"anchor":156.5,"footAnchor":156,"cellAnchor":156.5},{"sx":397,"sy":20,"sw":162,"sh":284,"coreHeight":280,"coreAnchor":477.5,"softBottom":2,"anchor":478,"footAnchor":466,"cellAnchor":470},{"sx":725,"sy":18,"sw":125,"sh":288,"coreHeight":285,"coreAnchor":787.5,"softBottom":2,"anchor":787.5,"footAnchor":779.5,"cellAnchor":783.5},{"sx":1024,"sy":18,"sw":150,"sh":286,"coreHeight":282,"coreAnchor":1099,"softBottom":2,"anchor":1099,"footAnchor":1085.5,"cellAnchor":1097}],[{"sx":62,"sy":334,"sw":179,"sh":277,"coreHeight":275,"coreAnchor":151,"softBottom":1,"anchor":151.5,"footAnchor":150.5,"cellAnchor":156.5},{"sx":369,"sy":338,"sw":194,"sh":273,"coreHeight":270,"coreAnchor":466,"softBottom":1,"anchor":466,"footAnchor":465,"cellAnchor":470},{"sx":665,"sy":350,"sw":261,"sh":261,"coreHeight":259,"coreAnchor":795,"softBottom":1,"anchor":795.5,"footAnchor":779,"cellAnchor":783.5},{"sx":1008,"sy":335,"sw":172,"sh":275,"coreHeight":273,"coreAnchor":1094,"softBottom":1,"anchor":1094,"footAnchor":1093.5,"cellAnchor":1097}],[{"sx":73,"sy":643,"sw":160,"sh":285,"coreHeight":283,"coreAnchor":153,"softBottom":1,"anchor":153,"footAnchor":140,"cellAnchor":156.5},{"sx":350,"sy":646,"sw":250,"sh":282,"coreHeight":279,"coreAnchor":475,"softBottom":1,"anchor":475,"footAnchor":420.5,"cellAnchor":470},{"sx":692,"sy":646,"sw":160,"sh":282,"coreHeight":279,"coreAnchor":771.5,"softBottom":1,"anchor":772,"footAnchor":771.5,"cellAnchor":783.5},{"sx":1010,"sy":637,"sw":175,"sh":316,"coreHeight":313,"coreAnchor":1097.5,"softBottom":0,"anchor":1097.5,"footAnchor":1047,"cellAnchor":1097}],[{"sx":33,"sy":973,"sw":248,"sh":267,"coreHeight":265,"coreAnchor":156.5,"softBottom":1,"anchor":157,"footAnchor":190.5,"cellAnchor":156.5},{"sx":313,"sy":980,"sw":293,"sh":212,"coreHeight":208,"coreAnchor":459.5,"softBottom":1,"anchor":459.5,"footAnchor":518.5,"cellAnchor":470},{"sx":627,"sy":1118,"sw":312,"sh":83,"coreHeight":80,"coreAnchor":782.5,"softBottom":1,"anchor":783,"footAnchor":763.5,"cellAnchor":783.5},{"sx":976,"sy":953,"sw":216,"sh":290,"coreHeight":289,"coreAnchor":1084,"softBottom":1,"anchor":1084,"footAnchor":1102.5,"cellAnchor":1097}]],"refHeight":275}},"SPRITE_SPECIAL_PILOT:MICTLANTECUHTLI":{"sig":[862927,"RSiBZoL84pMwhTe1t18RJCptU7WCyi0SwGAAejyZLI+DlyWXFV1ZxmlUFEYHjkJKIFmO+r1In2/xyAAA"],"geometry":{"rows":[[{"sx":68,"sy":14,"sw":239,"sh":281,"coreHeight":278,"coreAnchor":144,"softBottom":1,"anchor":187.5,"footAnchor":149,"cellAnchor":153.5},{"sx":307,"sy":42,"sw":304,"sh":269,"coreHeight":247,"coreAnchor":440,"softBottom":19,"anchor":459,"footAnchor":436.5,"cellAnchor":459},{"sx":611,"sy":27,"sw":323,"sh":265,"coreHeight":246,"coreAnchor":770,"softBottom":2,"anchor":772.5,"footAnchor":757,"cellAnchor":775.5},{"sx":955,"sy":64,"sw":281,"sh":226,"coreHeight":223,"coreAnchor":1098.5,"softBottom":1,"anchor":1095.5,"footAnchor":1085.5,"cellAnchor":1097}],[{"sx":38,"sy":356,"sw":227,"sh":242,"coreHeight":239,"coreAnchor":153,"softBottom":1,"anchor":151.5,"footAnchor":136,"cellAnchor":156.5},{"sx":328,"sy":311,"sw":276,"sh":290,"coreHeight":286,"coreAnchor":445,"softBottom":4,"anchor":466,"footAnchor":443.5,"cellAnchor":458.5},{"sx":604,"sy":394,"sw":336,"sh":216,"coreHeight":205,"coreAnchor":772,"softBottom":9,"anchor":772,"footAnchor":776,"cellAnchor":772},{"sx":940,"sy":364,"sw":289,"sh":234,"coreHeight":232,"coreAnchor":1099.5,"softBottom":1,"anchor":1084.5,"footAnchor":1101,"cellAnchor":1097}],[{"sx":23,"sy":680,"sw":250,"sh":235,"coreHeight":231,"coreAnchor":151,"softBottom":2,"anchor":148,"footAnchor":148,"cellAnchor":156.5},{"sx":313,"sy":615,"sw":288,"sh":301,"coreHeight":295,"coreAnchor":457,"softBottom":2,"anchor":457,"footAnchor":448.5,"cellAnchor":470},{"sx":630,"sy":610,"sw":337,"sh":308,"coreHeight":304,"coreAnchor":799.5,"softBottom":3,"anchor":798.5,"footAnchor":788.5,"cellAnchor":797},{"sx":967,"sy":619,"sw":267,"sh":298,"coreHeight":265,"coreAnchor":1107.5,"softBottom":2,"anchor":1100.5,"footAnchor":1102,"cellAnchor":1110.5}],[{"sx":94,"sy":963,"sw":137,"sh":275,"coreHeight":271,"coreAnchor":162.5,"softBottom":2,"anchor":162.5,"footAnchor":165.5,"cellAnchor":156.5},{"sx":388,"sy":972,"sw":138,"sh":266,"coreHeight":263,"coreAnchor":457.5,"softBottom":2,"anchor":457,"footAnchor":460,"cellAnchor":470},{"sx":663,"sy":977,"sw":215,"sh":260,"coreHeight":257,"coreAnchor":768,"softBottom":1,"anchor":770.5,"footAnchor":775.5,"cellAnchor":783.5},{"sx":959,"sy":944,"sw":262,"sh":294,"coreHeight":290,"coreAnchor":1090,"softBottom":2,"anchor":1090,"footAnchor":1091,"cellAnchor":1097}]],"refHeight":278.4}},"SPRITE_ARMOUR_PILOT:MICTLANTECUHTLI":{"sig":[608175,"Gcho7ssIb28gMBtRCeZDcKTJUfGQIiuzTBbqJBUcEgXHuGAACvWvMLeiSThfAJGpY+Br+fGOeR5kAAAA"],"geometry":{"rows":[[{"sx":47,"sy":4,"sw":197,"sh":296,"coreHeight":293,"coreAnchor":145.5,"softBottom":2,"anchor":145.5,"footAnchor":161,"cellAnchor":157.5},{"sx":374,"sy":6,"sw":184,"sh":290,"coreHeight":288,"coreAnchor":466,"softBottom":1,"anchor":466,"footAnchor":469,"cellAnchor":472.5},{"sx":705,"sy":7,"sw":160,"sh":289,"coreHeight":286,"coreAnchor":785,"softBottom":2,"anchor":785,"footAnchor":776,"cellAnchor":788},{"sx":1024,"sy":7,"sw":192,"sh":290,"coreHeight":288,"coreAnchor":1120,"softBottom":1,"anchor":1120,"footAnchor":1119.5,"cellAnchor":1103.5}],[{"sx":62,"sy":318,"sw":186,"sh":285,"coreHeight":282,"coreAnchor":155,"softBottom":1,"anchor":155,"footAnchor":163,"cellAnchor":157.5},{"sx":353,"sy":330,"sw":232,"sh":274,"coreHeight":271,"coreAnchor":469,"softBottom":2,"anchor":469,"footAnchor":474,"cellAnchor":472.5},{"sx":655,"sy":329,"sw":282,"sh":276,"coreHeight":270,"coreAnchor":794.5,"softBottom":1,"anchor":796,"footAnchor":780.5,"cellAnchor":788},{"sx":1012,"sy":320,"sw":202,"sh":303,"coreHeight":281,"coreAnchor":1113,"softBottom":20,"anchor":1113,"footAnchor":1115,"cellAnchor":1103.5}],[{"sx":57,"sy":630,"sw":187,"sh":275,"coreHeight":272,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":140.5,"cellAnchor":157.5},{"sx":341,"sy":635,"sw":261,"sh":266,"coreHeight":263,"coreAnchor":471,"softBottom":1,"anchor":471.5,"footAnchor":423.5,"cellAnchor":472.5},{"sx":674,"sy":627,"sw":179,"sh":271,"coreHeight":267,"coreAnchor":763.5,"softBottom":1,"anchor":763.5,"footAnchor":783,"cellAnchor":788},{"sx":999,"sy":623,"sw":185,"sh":197,"coreHeight":194,"coreAnchor":1091,"softBottom":2,"anchor":1091.5,"footAnchor":1094.5,"cellAnchor":1103.5}],[{"sx":30,"sy":943,"sw":220,"sh":284,"coreHeight":282,"coreAnchor":140,"softBottom":1,"anchor":140,"footAnchor":159,"cellAnchor":157.5},{"sx":320,"sy":973,"sw":284,"sh":198,"coreHeight":194,"coreAnchor":463,"softBottom":2,"anchor":462,"footAnchor":408.5,"cellAnchor":472.5},{"sx":632,"sy":1058,"sw":311,"sh":145,"coreHeight":141,"coreAnchor":787,"softBottom":3,"anchor":787.5,"footAnchor":791,"cellAnchor":788},{"sx":990,"sy":910,"sw":223,"sh":332,"coreHeight":330,"coreAnchor":1102.5,"softBottom":2,"anchor":1101.5,"footAnchor":1116.5,"cellAnchor":1103.5}]],"refHeight":282}},"SPRITE_ARMOUR_SPECIAL_PILOT:MICTLANTECUHTLI":{"sig":[1004435,"iFEGGE302nmQlNrkCoDuCDhymybVWut9aI32KjZOC7Wl0roAAAj3gK6JgFMHyDdWDABOc0nmnAAAAAA="],"geometry":{"rows":[[{"sx":46,"sy":11,"sw":241,"sh":287,"coreHeight":284,"coreAnchor":156.5,"softBottom":1,"anchor":166.5,"footAnchor":148.5,"cellAnchor":157.5},{"sx":343,"sy":28,"sw":252,"sh":268,"coreHeight":265,"coreAnchor":469.5,"softBottom":2,"anchor":469,"footAnchor":473.5,"cellAnchor":472.5},{"sx":633,"sy":31,"sw":313,"sh":266,"coreHeight":262,"coreAnchor":789.5,"softBottom":1,"anchor":789.5,"footAnchor":745,"cellAnchor":788},{"sx":946,"sy":12,"sw":267,"sh":286,"coreHeight":283,"coreAnchor":1096.5,"softBottom":1,"anchor":1079.5,"footAnchor":1084.5,"cellAnchor":1103.5}],[{"sx":53,"sy":322,"sw":231,"sh":282,"coreHeight":279,"coreAnchor":163.5,"softBottom":1,"anchor":168.5,"footAnchor":153,"cellAnchor":157.5},{"sx":327,"sy":313,"sw":269,"sh":292,"coreHeight":289,"coreAnchor":464,"softBottom":1,"anchor":461.5,"footAnchor":486,"cellAnchor":472.5},{"sx":635,"sy":336,"sw":311,"sh":281,"coreHeight":262,"coreAnchor":789.5,"softBottom":14,"anchor":790.5,"footAnchor":768.5,"cellAnchor":788},{"sx":989,"sy":326,"sw":220,"sh":278,"coreHeight":273,"coreAnchor":1098.5,"softBottom":1,"anchor":1099,"footAnchor":1091.5,"cellAnchor":1103.5}],[{"sx":14,"sy":659,"sw":301,"sh":251,"coreHeight":248,"coreAnchor":160,"softBottom":1,"anchor":164.5,"footAnchor":156.5,"cellAnchor":157.5},{"sx":315,"sy":617,"sw":314,"sh":293,"coreHeight":293,"coreAnchor":469.5,"softBottom":0,"anchor":472,"footAnchor":470.5,"cellAnchor":472},{"sx":629,"sy":617,"sw":317,"sh":293,"coreHeight":293,"coreAnchor":786.5,"softBottom":0,"anchor":787.5,"footAnchor":787.5,"cellAnchor":787.5},{"sx":952,"sy":642,"sw":294,"sh":268,"coreHeight":265,"coreAnchor":1105.5,"softBottom":2,"anchor":1099,"footAnchor":1102,"cellAnchor":1103.5}],[{"sx":61,"sy":957,"sw":182,"sh":275,"coreHeight":271,"coreAnchor":152,"softBottom":1,"anchor":152,"footAnchor":153.5,"cellAnchor":157.5},{"sx":351,"sy":910,"sw":223,"sh":324,"coreHeight":307,"coreAnchor":464,"softBottom":2,"anchor":462.5,"footAnchor":481,"cellAnchor":472.5},{"sx":630,"sy":910,"sw":313,"sh":330,"coreHeight":327,"coreAnchor":783.5,"softBottom":3,"anchor":786.5,"footAnchor":784,"cellAnchor":788},{"sx":986,"sy":944,"sw":206,"sh":294,"coreHeight":290,"coreAnchor":1089,"softBottom":1,"anchor":1089,"footAnchor":1104,"cellAnchor":1103.5}]],"refHeight":278.4}},"SPRITE_SPORT_FLUID_LOCO:MALINGEE":{"sig":[337079,"WpeZjFrTtFRgl7uwRJTd4ZODY6lDoptalwek8vaOC6AAFlzCIJKbvDyK56YwvJAkVqXg5OTOO6lAAAAA"],"geometry":{"rows":[[{"sx":68,"sy":17,"sw":184,"sh":292,"coreHeight":290,"coreAnchor":160,"softBottom":1,"anchor":160,"footAnchor":159,"cellAnchor":156.5},{"sx":414,"sy":15,"sw":121,"sh":294,"coreHeight":292,"coreAnchor":474.5,"softBottom":1,"anchor":474.5,"footAnchor":465.5,"cellAnchor":470},{"sx":706,"sy":15,"sw":147,"sh":292,"coreHeight":290,"coreAnchor":779.5,"softBottom":1,"anchor":779.5,"footAnchor":782,"cellAnchor":783.5},{"sx":1044,"sy":15,"sw":105,"sh":293,"coreHeight":291,"coreAnchor":1096.5,"softBottom":1,"anchor":1096.5,"footAnchor":1093,"cellAnchor":1097}],[{"sx":83,"sy":330,"sw":161,"sh":287,"coreHeight":285,"coreAnchor":163.5,"softBottom":1,"anchor":163.5,"footAnchor":166,"cellAnchor":156.5},{"sx":388,"sy":330,"sw":165,"sh":286,"coreHeight":284,"coreAnchor":470.5,"softBottom":1,"anchor":470.5,"footAnchor":470,"cellAnchor":470},{"sx":695,"sy":332,"sw":177,"sh":283,"coreHeight":281,"coreAnchor":783.5,"softBottom":1,"anchor":783.5,"footAnchor":780,"cellAnchor":783.5},{"sx":1043,"sy":332,"sw":118,"sh":285,"coreHeight":283,"coreAnchor":1102,"softBottom":1,"anchor":1102,"footAnchor":1082.5,"cellAnchor":1097}],[{"sx":95,"sy":639,"sw":127,"sh":294,"coreHeight":292,"coreAnchor":158.5,"softBottom":1,"anchor":158.5,"footAnchor":149,"cellAnchor":156.5},{"sx":360,"sy":645,"sw":148,"sh":288,"coreHeight":286,"coreAnchor":434,"softBottom":1,"anchor":434,"footAnchor":405,"cellAnchor":470},{"sx":710,"sy":642,"sw":159,"sh":291,"coreHeight":289,"coreAnchor":789.5,"softBottom":1,"anchor":789.5,"footAnchor":776.5,"cellAnchor":783.5},{"sx":1035,"sy":640,"sw":116,"sh":286,"coreHeight":284,"coreAnchor":1093,"softBottom":1,"anchor":1093,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":0,"sy":957,"sw":251,"sh":297,"coreHeight":283,"coreAnchor":159,"softBottom":13,"anchor":125.5,"footAnchor":158.5,"cellAnchor":156.5},{"sx":378,"sy":954,"sw":180,"sh":288,"coreHeight":286,"coreAnchor":468,"softBottom":1,"anchor":468,"footAnchor":467.5,"cellAnchor":470},{"sx":692,"sy":957,"sw":175,"sh":297,"coreHeight":282,"coreAnchor":779.5,"softBottom":14,"anchor":779.5,"footAnchor":779,"cellAnchor":783.5},{"sx":1006,"sy":958,"sw":179,"sh":283,"coreHeight":281,"coreAnchor":1095.5,"softBottom":1,"anchor":1095.5,"footAnchor":1095,"cellAnchor":1097}]],"refHeight":283}},"SPRITE_ARMOUR_FLUID_LOCO:MALINGEE":{"sig":[452399,"BzqDBYgzLSY/KLiLiLiLiLg9ceVE+ihslFHVxuMONkifNw1DR1iH/IOnN6g7uQC0c3s0P4oLZ8ONQAAA"],"geometry":{"rows":[[{"sx":51,"sy":13,"sw":212,"sh":292,"coreHeight":290,"coreAnchor":157,"softBottom":1,"anchor":157,"footAnchor":160.5,"cellAnchor":156.5},{"sx":373,"sy":13,"sw":201,"sh":292,"coreHeight":290,"coreAnchor":473.5,"softBottom":1,"anchor":473.5,"footAnchor":469,"cellAnchor":470},{"sx":692,"sy":14,"sw":195,"sh":288,"coreHeight":286,"coreAnchor":790,"softBottom":1,"anchor":789.5,"footAnchor":779,"cellAnchor":783.5},{"sx":1006,"sy":16,"sw":194,"sh":289,"coreHeight":287,"coreAnchor":1103,"softBottom":1,"anchor":1103,"footAnchor":1089,"cellAnchor":1097}],[{"sx":52,"sy":334,"sw":223,"sh":282,"coreHeight":280,"coreAnchor":163.5,"softBottom":1,"anchor":163.5,"footAnchor":165.5,"cellAnchor":156.5},{"sx":359,"sy":337,"sw":210,"sh":279,"coreHeight":277,"coreAnchor":464,"softBottom":1,"anchor":464,"footAnchor":469,"cellAnchor":470},{"sx":680,"sy":335,"sw":202,"sh":279,"coreHeight":277,"coreAnchor":781,"softBottom":1,"anchor":781,"footAnchor":774,"cellAnchor":783.5},{"sx":998,"sy":334,"sw":200,"sh":281,"coreHeight":279,"coreAnchor":1098,"softBottom":1,"anchor":1098,"footAnchor":1090,"cellAnchor":1097}],[{"sx":60,"sy":643,"sw":188,"sh":286,"coreHeight":284,"coreAnchor":154,"softBottom":1,"anchor":154,"footAnchor":138,"cellAnchor":156.5},{"sx":347,"sy":643,"sw":191,"sh":286,"coreHeight":284,"coreAnchor":442.5,"softBottom":1,"anchor":442.5,"footAnchor":414,"cellAnchor":470},{"sx":661,"sy":643,"sw":203,"sh":286,"coreHeight":284,"coreAnchor":762.5,"softBottom":1,"anchor":762.5,"footAnchor":764.5,"cellAnchor":783.5},{"sx":988,"sy":643,"sw":183,"sh":284,"coreHeight":282,"coreAnchor":1079.5,"softBottom":1,"anchor":1079.5,"footAnchor":1071,"cellAnchor":1097}],[{"sx":0,"sy":957,"sw":249,"sh":297,"coreHeight":283,"coreAnchor":151,"softBottom":13,"anchor":124.5,"footAnchor":159.5,"cellAnchor":156.5},{"sx":368,"sy":961,"sw":194,"sh":293,"coreHeight":279,"coreAnchor":465,"softBottom":13,"anchor":465,"footAnchor":472.5,"cellAnchor":470},{"sx":675,"sy":959,"sw":199,"sh":295,"coreHeight":281,"coreAnchor":774.5,"softBottom":13,"anchor":774.5,"footAnchor":780.5,"cellAnchor":783.5},{"sx":989,"sy":962,"sw":265,"sh":292,"coreHeight":278,"coreAnchor":1088,"softBottom":13,"anchor":1121.5,"footAnchor":1097,"cellAnchor":1097}]],"refHeight":283}},"SPRITE_SPORT_FLUID_ACTION:MALINGEE":{"sig":[394735,"sy7gxeWV7GiKgOh541UPsCZSTaqEr4w0ueeEzExZo8iEQoWeRTwAiGHI7484MBhPnaQsUl9WY/YAAA=="],"geometry":{"rows":[[{"sx":52,"sy":14,"sw":196,"sh":295,"coreHeight":293,"coreAnchor":150,"softBottom":1,"anchor":150,"footAnchor":149.5,"cellAnchor":156.5},{"sx":362,"sy":17,"sw":199,"sh":292,"coreHeight":290,"coreAnchor":461.5,"softBottom":1,"anchor":461.5,"footAnchor":461,"cellAnchor":470},{"sx":677,"sy":19,"sw":198,"sh":290,"coreHeight":288,"coreAnchor":776,"softBottom":1,"anchor":776,"footAnchor":775.5,"cellAnchor":783.5},{"sx":990,"sy":19,"sw":246,"sh":290,"coreHeight":288,"coreAnchor":1113,"softBottom":1,"anchor":1113,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":50,"sy":331,"sw":241,"sh":291,"coreHeight":289,"coreAnchor":170.5,"softBottom":1,"anchor":170.5,"footAnchor":148.5,"cellAnchor":156.5},{"sx":363,"sy":327,"sw":198,"sh":295,"coreHeight":293,"coreAnchor":462,"softBottom":1,"anchor":462,"footAnchor":461.5,"cellAnchor":470},{"sx":678,"sy":326,"sw":197,"sh":296,"coreHeight":293,"coreAnchor":776.5,"softBottom":1,"anchor":776.5,"footAnchor":776,"cellAnchor":783.5},{"sx":990,"sy":327,"sw":198,"sh":295,"coreHeight":292,"coreAnchor":1089,"softBottom":1,"anchor":1089,"footAnchor":1088.5,"cellAnchor":1097}],[{"sx":52,"sy":641,"sw":196,"sh":295,"coreHeight":293,"coreAnchor":150,"softBottom":1,"anchor":150,"footAnchor":149.5,"cellAnchor":156.5},{"sx":388,"sy":641,"sw":150,"sh":297,"coreHeight":295,"coreAnchor":463,"softBottom":1,"anchor":463,"footAnchor":411.5,"cellAnchor":470},{"sx":692,"sy":637,"sw":146,"sh":301,"coreHeight":299,"coreAnchor":765,"softBottom":1,"anchor":765,"footAnchor":735.5,"cellAnchor":783.5},{"sx":974,"sy":638,"sw":253,"sh":300,"coreHeight":297,"coreAnchor":1100.5,"softBottom":1,"anchor":1100.5,"footAnchor":1035.5,"cellAnchor":1097}],[{"sx":0,"sy":953,"sw":290,"sh":301,"coreHeight":296,"coreAnchor":164,"softBottom":4,"anchor":145,"footAnchor":94.5,"cellAnchor":156.5},{"sx":367,"sy":953,"sw":148,"sh":301,"coreHeight":296,"coreAnchor":441,"softBottom":4,"anchor":441,"footAnchor":410,"cellAnchor":470},{"sx":690,"sy":954,"sw":146,"sh":300,"coreHeight":295,"coreAnchor":763,"softBottom":4,"anchor":763,"footAnchor":764.5,"cellAnchor":783.5},{"sx":993,"sy":954,"sw":261,"sh":300,"coreHeight":295,"coreAnchor":1090.5,"softBottom":4,"anchor":1123.5,"footAnchor":1090,"cellAnchor":1097}]],"refHeight":293}},"SPRITE_ARMOUR_FLUID_ACTION:MALINGEE":{"sig":[480347,"5+wLZpM8r0XTW3VLGhMusM3Mov/vQD+T/BXMhaPlhykVFPGaV4r/mN9pTQTmUvGQikLyGOTRvPgOgAA="],"geometry":{"rows":[[{"sx":49,"sy":12,"sw":206,"sh":294,"coreHeight":292,"coreAnchor":152,"softBottom":1,"anchor":152,"footAnchor":157,"cellAnchor":156.5},{"sx":360,"sy":14,"sw":209,"sh":292,"coreHeight":290,"coreAnchor":464.5,"softBottom":1,"anchor":464.5,"footAnchor":469.5,"cellAnchor":470},{"sx":660,"sy":13,"sw":222,"sh":293,"coreHeight":291,"coreAnchor":771,"softBottom":1,"anchor":771,"footAnchor":783.5,"cellAnchor":783.5},{"sx":969,"sy":15,"sw":261,"sh":291,"coreHeight":289,"coreAnchor":1099,"softBottom":1,"anchor":1099.5,"footAnchor":1095,"cellAnchor":1097}],[{"sx":22,"sy":328,"sw":255,"sh":292,"coreHeight":290,"coreAnchor":149.5,"softBottom":1,"anchor":149.5,"footAnchor":154.5,"cellAnchor":156.5},{"sx":354,"sy":327,"sw":217,"sh":293,"coreHeight":291,"coreAnchor":462.5,"softBottom":1,"anchor":462.5,"footAnchor":469.5,"cellAnchor":470},{"sx":674,"sy":325,"sw":209,"sh":295,"coreHeight":293,"coreAnchor":778.5,"softBottom":1,"anchor":778.5,"footAnchor":783.5,"cellAnchor":783.5},{"sx":992,"sy":325,"sw":203,"sh":295,"coreHeight":293,"coreAnchor":1093.5,"softBottom":1,"anchor":1093.5,"footAnchor":1097,"cellAnchor":1097}],[{"sx":57,"sy":637,"sw":192,"sh":297,"coreHeight":295,"coreAnchor":153,"softBottom":1,"anchor":153,"footAnchor":164,"cellAnchor":156.5},{"sx":365,"sy":637,"sw":179,"sh":297,"coreHeight":295,"coreAnchor":454.5,"softBottom":1,"anchor":454.5,"footAnchor":430.5,"cellAnchor":470},{"sx":679,"sy":637,"sw":180,"sh":297,"coreHeight":295,"coreAnchor":769,"softBottom":1,"anchor":769,"footAnchor":753,"cellAnchor":783.5},{"sx":983,"sy":638,"sw":257,"sh":297,"coreHeight":295,"coreAnchor":1111.5,"softBottom":1,"anchor":1111.5,"footAnchor":1077,"cellAnchor":1097}],[{"sx":0,"sy":951,"sw":298,"sh":303,"coreHeight":295,"coreAnchor":169.5,"softBottom":7,"anchor":149,"footAnchor":135,"cellAnchor":156.5},{"sx":357,"sy":950,"sw":188,"sh":304,"coreHeight":297,"coreAnchor":451,"softBottom":6,"anchor":451,"footAnchor":446.5,"cellAnchor":470},{"sx":671,"sy":951,"sw":174,"sh":303,"coreHeight":296,"coreAnchor":758,"softBottom":6,"anchor":758,"footAnchor":784.5,"cellAnchor":783.5},{"sx":987,"sy":951,"sw":267,"sh":303,"coreHeight":296,"coreAnchor":1088.5,"softBottom":6,"anchor":1120.5,"footAnchor":1103,"cellAnchor":1097}]],"refHeight":292}},"SPRITE_SPORT_FLUID_LOCO:DUMANGAN":{"sig":[317351,"Mgrb7+F3yD9hBl7/dvx/fSck1aMel5RLUj96VGKxVk9bAcZtd53XmYmY+abJQZ1ttMnu0nIvifgAAA=="],"geometry":{"rows":[[{"sx":69,"sy":16,"sw":173,"sh":293,"coreHeight":291,"coreAnchor":155.5,"softBottom":1,"anchor":155.5,"footAnchor":154.5,"cellAnchor":156.5},{"sx":413,"sy":15,"sw":123,"sh":295,"coreHeight":293,"coreAnchor":474.5,"softBottom":1,"anchor":474.5,"footAnchor":473,"cellAnchor":470},{"sx":715,"sy":16,"sw":129,"sh":294,"coreHeight":292,"coreAnchor":779.5,"softBottom":1,"anchor":779.5,"footAnchor":773.5,"cellAnchor":783.5},{"sx":1043,"sy":15,"sw":103,"sh":297,"coreHeight":295,"coreAnchor":1094.5,"softBottom":1,"anchor":1094.5,"footAnchor":1073,"cellAnchor":1097}],[{"sx":74,"sy":329,"sw":186,"sh":292,"coreHeight":290,"coreAnchor":167,"softBottom":1,"anchor":167,"footAnchor":165.5,"cellAnchor":156.5},{"sx":389,"sy":329,"sw":145,"sh":291,"coreHeight":289,"coreAnchor":461.5,"softBottom":1,"anchor":461.5,"footAnchor":463,"cellAnchor":470},{"sx":690,"sy":330,"sw":161,"sh":289,"coreHeight":287,"coreAnchor":770.5,"softBottom":1,"anchor":770.5,"footAnchor":770.5,"cellAnchor":783.5},{"sx":1017,"sy":330,"sw":137,"sh":288,"coreHeight":286,"coreAnchor":1085.5,"softBottom":1,"anchor":1085.5,"footAnchor":1085,"cellAnchor":1097}],[{"sx":78,"sy":643,"sw":170,"sh":289,"coreHeight":287,"coreAnchor":163,"softBottom":1,"anchor":163,"footAnchor":159.5,"cellAnchor":156.5},{"sx":402,"sy":643,"sw":134,"sh":291,"coreHeight":289,"coreAnchor":469,"softBottom":1,"anchor":469,"footAnchor":468.5,"cellAnchor":470},{"sx":735,"sy":643,"sw":89,"sh":289,"coreHeight":287,"coreAnchor":779.5,"softBottom":1,"anchor":779.5,"footAnchor":770,"cellAnchor":783.5},{"sx":1029,"sy":643,"sw":140,"sh":289,"coreHeight":287,"coreAnchor":1099,"softBottom":1,"anchor":1099,"footAnchor":1073,"cellAnchor":1097}],[{"sx":0,"sy":956,"sw":240,"sh":298,"coreHeight":288,"coreAnchor":162.5,"softBottom":9,"anchor":120,"footAnchor":162,"cellAnchor":156.5},{"sx":398,"sy":961,"sw":156,"sh":293,"coreHeight":283,"coreAnchor":476,"softBottom":9,"anchor":476,"footAnchor":475.5,"cellAnchor":470},{"sx":710,"sy":957,"sw":154,"sh":297,"coreHeight":287,"coreAnchor":787,"softBottom":9,"anchor":787,"footAnchor":786.5,"cellAnchor":783.5},{"sx":1024,"sy":956,"sw":230,"sh":298,"coreHeight":288,"coreAnchor":1099.5,"softBottom":9,"anchor":1139,"footAnchor":1099,"cellAnchor":1097}]],"refHeight":288}},"SPRITE_ARMOUR_FLUID_LOCO:DUMANGAN":{"sig":[493459,"VUU7WaD2JbxChyeNcyGnGAyVycchm0jRWtcQ3Zk3zMegGvYug5TNZfv3zRy7/qKh//Y6VpABGjEGwAA="],"geometry":{"rows":[[{"sx":68,"sy":9,"sw":183,"sh":300,"coreHeight":298,"coreAnchor":159.5,"softBottom":1,"anchor":159.5,"footAnchor":159,"cellAnchor":156.5},{"sx":410,"sy":7,"sw":155,"sh":302,"coreHeight":300,"coreAnchor":487.5,"softBottom":1,"anchor":487.5,"footAnchor":464,"cellAnchor":470},{"sx":712,"sy":10,"sw":166,"sh":300,"coreHeight":298,"coreAnchor":795,"softBottom":1,"anchor":795,"footAnchor":780,"cellAnchor":783.5},{"sx":1020,"sy":10,"sw":172,"sh":299,"coreHeight":297,"coreAnchor":1106,"softBottom":1,"anchor":1106,"footAnchor":1086,"cellAnchor":1097}],[{"sx":51,"sy":321,"sw":190,"sh":298,"coreHeight":296,"coreAnchor":146,"softBottom":1,"anchor":146,"footAnchor":138,"cellAnchor":156.5},{"sx":352,"sy":325,"sw":190,"sh":296,"coreHeight":294,"coreAnchor":447,"softBottom":1,"anchor":447,"footAnchor":459.5,"cellAnchor":470},{"sx":666,"sy":324,"sw":169,"sh":298,"coreHeight":296,"coreAnchor":750.5,"softBottom":1,"anchor":750.5,"footAnchor":779,"cellAnchor":783.5},{"sx":984,"sy":323,"sw":179,"sh":299,"coreHeight":297,"coreAnchor":1073.5,"softBottom":1,"anchor":1073.5,"footAnchor":1097.5,"cellAnchor":1097}],[{"sx":44,"sy":632,"sw":192,"sh":302,"coreHeight":300,"coreAnchor":140,"softBottom":1,"anchor":140,"footAnchor":124.5,"cellAnchor":156.5},{"sx":356,"sy":633,"sw":217,"sh":299,"coreHeight":297,"coreAnchor":464.5,"softBottom":1,"anchor":464.5,"footAnchor":481,"cellAnchor":470},{"sx":670,"sy":634,"sw":166,"sh":299,"coreHeight":297,"coreAnchor":753,"softBottom":1,"anchor":753,"footAnchor":783,"cellAnchor":783.5},{"sx":981,"sy":627,"sw":168,"sh":306,"coreHeight":304,"coreAnchor":1065,"softBottom":1,"anchor":1065,"footAnchor":1097,"cellAnchor":1097}],[{"sx":0,"sy":945,"sw":240,"sh":309,"coreHeight":302,"coreAnchor":141.5,"softBottom":6,"anchor":120,"footAnchor":160,"cellAnchor":156.5},{"sx":352,"sy":944,"sw":201,"sh":310,"coreHeight":303,"coreAnchor":452.5,"softBottom":6,"anchor":452.5,"footAnchor":472.5,"cellAnchor":470},{"sx":662,"sy":945,"sw":204,"sh":309,"coreHeight":302,"coreAnchor":764,"softBottom":6,"anchor":764,"footAnchor":786,"cellAnchor":783.5},{"sx":977,"sy":947,"sw":202,"sh":302,"coreHeight":300,"coreAnchor":1078,"softBottom":1,"anchor":1078,"footAnchor":1097,"cellAnchor":1097}]],"refHeight":302}},"SPRITE_SPORT_FLUID_LOCO:YAKSHA":{"sig":[417303,"DzCTyggKooBFwBfU+GF0PE5a65HKo8QmHkATsdIx78qSr/YJIOni9KMGmPzl9oTliWP5I026fNuQmugA"],"geometry":{"rows":[[{"sx":55,"sy":20,"sw":196,"sh":289,"coreHeight":287,"coreAnchor":153,"softBottom":1,"anchor":153,"footAnchor":153,"cellAnchor":158},{"sx":387,"sy":19,"sw":159,"sh":291,"coreHeight":289,"coreAnchor":466.5,"softBottom":1,"anchor":466.5,"footAnchor":470.5,"cellAnchor":473.5},{"sx":711,"sy":19,"sw":148,"sh":291,"coreHeight":289,"coreAnchor":785,"softBottom":1,"anchor":785,"footAnchor":785,"cellAnchor":789},{"sx":1037,"sy":19,"sw":153,"sh":292,"coreHeight":290,"coreAnchor":1113.5,"softBottom":1,"anchor":1113.5,"footAnchor":1085.5,"cellAnchor":1105}],[{"sx":63,"sy":336,"sw":165,"sh":282,"coreHeight":280,"coreAnchor":145.5,"softBottom":1,"anchor":145.5,"footAnchor":133,"cellAnchor":158},{"sx":359,"sy":336,"sw":204,"sh":281,"coreHeight":279,"coreAnchor":461,"softBottom":1,"anchor":461,"footAnchor":461,"cellAnchor":473.5},{"sx":672,"sy":336,"sw":199,"sh":280,"coreHeight":278,"coreAnchor":771.5,"softBottom":1,"anchor":771.5,"footAnchor":770,"cellAnchor":789},{"sx":995,"sy":336,"sw":185,"sh":280,"coreHeight":278,"coreAnchor":1087.5,"softBottom":1,"anchor":1087.5,"footAnchor":1087.5,"cellAnchor":1105}],[{"sx":77,"sy":637,"sw":147,"sh":290,"coreHeight":288,"coreAnchor":150.5,"softBottom":1,"anchor":150.5,"footAnchor":125.5,"cellAnchor":158},{"sx":356,"sy":636,"sw":203,"sh":291,"coreHeight":289,"coreAnchor":457.5,"softBottom":1,"anchor":457.5,"footAnchor":416.5,"cellAnchor":473.5},{"sx":684,"sy":637,"sw":186,"sh":290,"coreHeight":288,"coreAnchor":777,"softBottom":1,"anchor":777,"footAnchor":728,"cellAnchor":789},{"sx":986,"sy":636,"sw":202,"sh":289,"coreHeight":287,"coreAnchor":1087,"softBottom":1,"anchor":1087,"footAnchor":1092.5,"cellAnchor":1105}],[{"sx":0,"sy":946,"sw":255,"sh":300,"coreHeight":288,"coreAnchor":156,"softBottom":11,"anchor":127.5,"footAnchor":155.5,"cellAnchor":158},{"sx":372,"sy":949,"sw":195,"sh":297,"coreHeight":285,"coreAnchor":469,"softBottom":11,"anchor":469.5,"footAnchor":468.5,"cellAnchor":473.5},{"sx":685,"sy":956,"sw":197,"sh":290,"coreHeight":278,"coreAnchor":783,"softBottom":11,"anchor":783.5,"footAnchor":782.5,"cellAnchor":789},{"sx":1005,"sy":949,"sw":258,"sh":297,"coreHeight":286,"coreAnchor":1101.5,"softBottom":10,"anchor":1134,"footAnchor":1101,"cellAnchor":1105}]],"refHeight":288}},"SPRITE_ARMOUR_FLUID_LOCO:YAKSHA":{"sig":[407363,"VgAEVVuxnPau+vIjYeim/fVQevjvRwaV0DOVXA///+uLtzgAhKaOOm4AYhY/VQ9kkDB91ucZpDb4QAA="],"geometry":{"rows":[[{"sx":49,"sy":17,"sw":205,"sh":296,"coreHeight":294,"coreAnchor":151.5,"softBottom":1,"anchor":151.5,"footAnchor":153.5,"cellAnchor":156.5},{"sx":395,"sy":14,"sw":135,"sh":299,"coreHeight":298,"coreAnchor":462.5,"softBottom":0,"anchor":462.5,"footAnchor":455.5,"cellAnchor":470},{"sx":675,"sy":18,"sw":196,"sh":295,"coreHeight":294,"coreAnchor":773,"softBottom":0,"anchor":773,"footAnchor":774,"cellAnchor":783.5},{"sx":1041,"sy":14,"sw":136,"sh":299,"coreHeight":297,"coreAnchor":1109,"softBottom":1,"anchor":1109,"footAnchor":1089,"cellAnchor":1097}],[{"sx":72,"sy":322,"sw":156,"sh":302,"coreHeight":300,"coreAnchor":150,"softBottom":1,"anchor":150,"footAnchor":133,"cellAnchor":156.5},{"sx":366,"sy":328,"sw":193,"sh":295,"coreHeight":293,"coreAnchor":462.5,"softBottom":1,"anchor":462.5,"footAnchor":457.5,"cellAnchor":470},{"sx":677,"sy":329,"sw":203,"sh":294,"coreHeight":292,"coreAnchor":778.5,"softBottom":1,"anchor":778.5,"footAnchor":778,"cellAnchor":783.5},{"sx":1005,"sy":326,"sw":170,"sh":298,"coreHeight":296,"coreAnchor":1090,"softBottom":1,"anchor":1090,"footAnchor":1087.5,"cellAnchor":1097}],[{"sx":80,"sy":633,"sw":140,"sh":300,"coreHeight":298,"coreAnchor":150,"softBottom":1,"anchor":150,"footAnchor":111.5,"cellAnchor":156.5},{"sx":380,"sy":636,"sw":149,"sh":296,"coreHeight":294,"coreAnchor":454.5,"softBottom":1,"anchor":454.5,"footAnchor":409.5,"cellAnchor":470},{"sx":691,"sy":636,"sw":196,"sh":295,"coreHeight":293,"coreAnchor":789,"softBottom":1,"anchor":789,"footAnchor":769.5,"cellAnchor":783.5},{"sx":1016,"sy":635,"sw":162,"sh":295,"coreHeight":293,"coreAnchor":1097,"softBottom":1,"anchor":1097,"footAnchor":1098,"cellAnchor":1097}],[{"sx":66,"sy":947,"sw":183,"sh":298,"coreHeight":296,"coreAnchor":157.5,"softBottom":1,"anchor":157.5,"footAnchor":157,"cellAnchor":156.5},{"sx":376,"sy":947,"sw":184,"sh":298,"coreHeight":296,"coreAnchor":468,"softBottom":1,"anchor":468,"footAnchor":467.5,"cellAnchor":470},{"sx":688,"sy":951,"sw":187,"sh":295,"coreHeight":293,"coreAnchor":781.5,"softBottom":1,"anchor":781.5,"footAnchor":781,"cellAnchor":783.5},{"sx":1003,"sy":951,"sw":251,"sh":303,"coreHeight":295,"coreAnchor":1097.5,"softBottom":7,"anchor":1128.5,"footAnchor":1097,"cellAnchor":1097}]],"refHeight":296}},"SPRITE_ARMOUR_FLUID_LOCO:PAYAK":{"sig":[382191,"N8l93pLA1YfMPOGfpX//+V9iCoOLGLvEMZpTDYmHqHaW9jCkbUfUWAcmIgfJ+ddrjDv4qejEVngAAA=="],"geometry":{"rows":[[{"sx":66,"sy":15,"sw":188,"sh":291,"coreHeight":289,"coreAnchor":160,"softBottom":1,"anchor":160,"footAnchor":158,"cellAnchor":156.5},{"sx":406,"sy":15,"sw":116,"sh":291,"coreHeight":289,"coreAnchor":463.5,"softBottom":1,"anchor":464,"footAnchor":457.5,"cellAnchor":470},{"sx":689,"sy":15,"sw":173,"sh":292,"coreHeight":290,"coreAnchor":775.5,"softBottom":1,"anchor":775.5,"footAnchor":778,"cellAnchor":783.5},{"sx":1038,"sy":14,"sw":102,"sh":293,"coreHeight":291,"coreAnchor":1089,"softBottom":1,"anchor":1089,"footAnchor":1098.5,"cellAnchor":1097}],[{"sx":63,"sy":327,"sw":203,"sh":292,"coreHeight":290,"coreAnchor":164.5,"softBottom":1,"anchor":164.5,"footAnchor":159.5,"cellAnchor":156.5},{"sx":368,"sy":329,"sw":191,"sh":289,"coreHeight":287,"coreAnchor":463.5,"softBottom":1,"anchor":463.5,"footAnchor":465,"cellAnchor":470},{"sx":688,"sy":329,"sw":184,"sh":289,"coreHeight":287,"coreAnchor":780,"softBottom":1,"anchor":780,"footAnchor":782,"cellAnchor":783.5},{"sx":1022,"sy":329,"sw":146,"sh":291,"coreHeight":289,"coreAnchor":1095,"softBottom":1,"anchor":1095,"footAnchor":1090.5,"cellAnchor":1097}],[{"sx":67,"sy":639,"sw":148,"sh":295,"coreHeight":293,"coreAnchor":141,"softBottom":1,"anchor":141,"footAnchor":111,"cellAnchor":156.5},{"sx":382,"sy":641,"sw":211,"sh":293,"coreHeight":291,"coreAnchor":487.5,"softBottom":1,"anchor":487.5,"footAnchor":413.5,"cellAnchor":470},{"sx":689,"sy":639,"sw":153,"sh":295,"coreHeight":293,"coreAnchor":765.5,"softBottom":1,"anchor":765.5,"footAnchor":771.5,"cellAnchor":783.5},{"sx":1010,"sy":638,"sw":130,"sh":293,"coreHeight":291,"coreAnchor":1075,"softBottom":1,"anchor":1075,"footAnchor":1097.5,"cellAnchor":1097}],[{"sx":0,"sy":958,"sw":248,"sh":296,"coreHeight":283,"coreAnchor":154.5,"softBottom":12,"anchor":124,"footAnchor":154,"cellAnchor":156.5},{"sx":377,"sy":954,"sw":186,"sh":289,"coreHeight":287,"coreAnchor":470,"softBottom":1,"anchor":470,"footAnchor":469.5,"cellAnchor":470},{"sx":690,"sy":953,"sw":185,"sh":301,"coreHeight":288,"coreAnchor":782.5,"softBottom":12,"anchor":782.5,"footAnchor":782,"cellAnchor":783.5},{"sx":1004,"sy":954,"sw":186,"sh":289,"coreHeight":287,"coreAnchor":1096.5,"softBottom":1,"anchor":1097,"footAnchor":1096,"cellAnchor":1097}]],"refHeight":283}},"SPRITE_SPORT_FLUID_RESULT:MALINGEE":{"sig":[335151,"TB2DS+gc9bxU/ujEwdh4EjAACvllvyMbqQCM5l2sFcHOsYhfUNxSygHandMDSZc5GdlUZBdeiAAAAA=="],"geometry":{"rows":[[{"sx":100,"sy":24,"sw":157,"sh":288,"coreHeight":286,"coreAnchor":178.5,"softBottom":1,"anchor":178.5,"footAnchor":167,"cellAnchor":156.5},{"sx":396,"sy":43,"sw":162,"sh":270,"coreHeight":269,"coreAnchor":477,"softBottom":0,"anchor":477,"footAnchor":475,"cellAnchor":470},{"sx":690,"sy":58,"sw":172,"sh":255,"coreHeight":254,"coreAnchor":776,"softBottom":0,"anchor":776,"footAnchor":787.5,"cellAnchor":783.5},{"sx":971,"sy":88,"sw":259,"sh":198,"coreHeight":196,"coreAnchor":1100.5,"softBottom":1,"anchor":1100.5,"footAnchor":1155,"cellAnchor":1097}],[{"sx":35,"sy":417,"sw":270,"sh":178,"coreHeight":176,"coreAnchor":170,"softBottom":1,"anchor":170,"footAnchor":237.5,"cellAnchor":156.5},{"sx":335,"sy":462,"sw":279,"sh":128,"coreHeight":126,"coreAnchor":474.5,"softBottom":1,"anchor":474.5,"footAnchor":473.5,"cellAnchor":470},{"sx":636,"sy":505,"sw":291,"sh":87,"coreHeight":85,"coreAnchor":781.5,"softBottom":1,"anchor":781.5,"footAnchor":810,"cellAnchor":783.5},{"sx":949,"sy":520,"sw":297,"sh":69,"coreHeight":67,"coreAnchor":1097.5,"softBottom":1,"anchor":1097.5,"footAnchor":1056.5,"cellAnchor":1097}],[{"sx":93,"sy":655,"sw":135,"sh":275,"coreHeight":273,"coreAnchor":160.5,"softBottom":1,"anchor":160.5,"footAnchor":160,"cellAnchor":156.5},{"sx":407,"sy":640,"sw":135,"sh":289,"coreHeight":287,"coreAnchor":474.5,"softBottom":1,"anchor":474.5,"footAnchor":474,"cellAnchor":470},{"sx":722,"sy":640,"sw":132,"sh":290,"coreHeight":288,"coreAnchor":788,"softBottom":1,"anchor":788,"footAnchor":787.5,"cellAnchor":783.5},{"sx":1018,"sy":641,"sw":160,"sh":289,"coreHeight":287,"coreAnchor":1098,"softBottom":1,"anchor":1098,"footAnchor":1100,"cellAnchor":1097}],[{"sx":0,"sy":959,"sw":267,"sh":295,"coreHeight":286,"coreAnchor":170,"softBottom":8,"anchor":133.5,"footAnchor":165,"cellAnchor":156.5},{"sx":390,"sy":959,"sw":162,"sh":295,"coreHeight":286,"coreAnchor":471,"softBottom":8,"anchor":471,"footAnchor":479.5,"cellAnchor":470},{"sx":696,"sy":959,"sw":165,"sh":295,"coreHeight":286,"coreAnchor":778.5,"softBottom":8,"anchor":778.5,"footAnchor":791,"cellAnchor":783.5},{"sx":1015,"sy":940,"sw":239,"sh":314,"coreHeight":306,"coreAnchor":1096.5,"softBottom":7,"anchor":1134.5,"footAnchor":1104.5,"cellAnchor":1097}]],"refHeight":275.52}},"SPRITE_ARMOUR_FLUID_RESULT:MALINGEE":{"sig":[431763,"HZaoHgXTFu71s+idQKCgsR2Dpv0ZprQT2gAW+XllAfAVkCPn16EBcSWZ8cBDQr3JxTZLqNNT2/GDAAA="],"geometry":{"rows":[[{"sx":69,"sy":32,"sw":174,"sh":275,"coreHeight":273,"coreAnchor":156,"softBottom":1,"anchor":156,"footAnchor":167,"cellAnchor":156.5},{"sx":362,"sy":40,"sw":174,"sh":267,"coreHeight":265,"coreAnchor":449,"softBottom":1,"anchor":449,"footAnchor":466,"cellAnchor":470},{"sx":665,"sy":46,"sw":185,"sh":260,"coreHeight":258,"coreAnchor":757.5,"softBottom":1,"anchor":757.5,"footAnchor":780,"cellAnchor":783.5},{"sx":969,"sy":69,"sw":269,"sh":221,"coreHeight":219,"coreAnchor":1103.5,"softBottom":1,"anchor":1103.5,"footAnchor":1132.5,"cellAnchor":1097}],[{"sx":26,"sy":386,"sw":272,"sh":190,"coreHeight":188,"coreAnchor":162,"softBottom":1,"anchor":162,"footAnchor":159,"cellAnchor":156.5},{"sx":325,"sy":436,"sw":282,"sh":149,"coreHeight":147,"coreAnchor":466,"softBottom":1,"anchor":466,"footAnchor":382.5,"cellAnchor":470},{"sx":632,"sy":482,"sw":293,"sh":96,"coreHeight":94,"coreAnchor":778.5,"softBottom":1,"anchor":778.5,"footAnchor":734,"cellAnchor":783.5},{"sx":945,"sy":492,"sw":300,"sh":86,"coreHeight":84,"coreAnchor":1095,"softBottom":1,"anchor":1095,"footAnchor":1035.5,"cellAnchor":1097}],[{"sx":68,"sy":675,"sw":163,"sh":258,"coreHeight":256,"coreAnchor":149.5,"softBottom":1,"anchor":149.5,"footAnchor":157,"cellAnchor":156.5},{"sx":373,"sy":656,"sw":168,"sh":277,"coreHeight":275,"coreAnchor":457,"softBottom":1,"anchor":457,"footAnchor":469.5,"cellAnchor":470},{"sx":684,"sy":642,"sw":171,"sh":291,"coreHeight":289,"coreAnchor":769.5,"softBottom":1,"anchor":769.5,"footAnchor":783.5,"cellAnchor":783.5},{"sx":999,"sy":637,"sw":174,"sh":297,"coreHeight":295,"coreAnchor":1086,"softBottom":1,"anchor":1086,"footAnchor":1100,"cellAnchor":1097}],[{"sx":0,"sy":964,"sw":241,"sh":290,"coreHeight":285,"coreAnchor":146.5,"softBottom":4,"anchor":120.5,"footAnchor":164.5,"cellAnchor":156.5},{"sx":348,"sy":966,"sw":202,"sh":288,"coreHeight":283,"coreAnchor":449,"softBottom":4,"anchor":449,"footAnchor":475,"cellAnchor":470},{"sx":658,"sy":960,"sw":214,"sh":294,"coreHeight":289,"coreAnchor":765,"softBottom":4,"anchor":765,"footAnchor":793.5,"cellAnchor":783.5},{"sx":963,"sy":940,"sw":291,"sh":314,"coreHeight":310,"coreAnchor":1074.5,"softBottom":4,"anchor":1108.5,"footAnchor":1106,"cellAnchor":1097}]],"refHeight":277.44}},"SPRITE_ARMOUR_MOTION_LOCO:CHAOS":{"sig":[267259,"45kHg6EhhhLpOyQA0HAtbA5TIAZqlbx3Vu6o1qiBBgeugJpQde1e5tHIDpAuiPRqd3jeSd4M0HQAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:BAEKHO":{"sig":[315087,"dZ0IQNsktLy01DnAUL6BhrIAeZxuAHPp+ID15F2id0pWiUNP+Aryi3ARMcN6ukxivilmuDhxRokAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:BAEKHO":{"sig":[241259,"veA2AFEL44igSze5eVMw59ZB0R3cu4WKwAMzY+viD5OU7yjwmqpertlpPLRVEBc76V8pOXVMtHsAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":19,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":19,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":16,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:DOKKAEBI":{"sig":[256343,"noQYWNlzaNINsYhu6J4IElMyOmzG8U/NRGZNgPHQAAALqsOwW1Ypfd0OgTzd7j/oGr/V0x5wodAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":15,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":16,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:CHAOS":{"sig":[252819,"y05FAPWTxdXwAoNiK+LYpcjeb1iCHZNrQUy/2OVlEZgAAD8ppmB8qYRZcOnTJCj4AuaxVOm8B0bHgAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":15,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:CHEONGRYONG":{"sig":[267971,"ZTYHG3Ya1O7dRUV5fQimYHCYKMpxspjmBpZ6JogAfS1xy4A00awRa3lWW2v4cESeJko0mVBmHfAAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:CHEONGRYONG":{"sig":[300259,"QPCAivMoQp/PDoEi3Wob84IFJ9ouiXVskfZ8Md6fBKYAAQkm9f0ZyHwBX7q8ipyqce3YE7uEcJJoAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:ERAWAN":{"sig":[281455,"Vg6rF4X+AxAIP0o2iwemErho9vR88BH0x05t4AJJQAB49FKAD6r4kMwWkhXfwEnFBBltBu4jogAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:DOKKAEBI":{"sig":[319999,"kWAjXB6MmYNFId+3nt6Ik7ZBJAghtKNYB+2Swde4gAAADjyPgQpc/Ld0eORqfCCv0LCNKxWcT1QAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:ERAWAN":{"sig":[238655,"+Q3NxB2p06cr6G/i4Jz4TDfAr/twVUsG1WomaAR3vsz0iMyn3AAEdygLKP4ATX1k5amc7Uv3+MyAAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":19,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:HACHIMAN":{"sig":[288463,"rTndIXutA83KHMIZLVOwGvIRSBX8JAT5kg+s+gjh1qAZlk2vJANAAHEf8xaXz/VokfV0Tk3goaVDqAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:HAETAE":{"sig":[357647,"ebAygRhSNOqLgxXpsAaxbU/J2Ljf+/q1t/7BBgBpAfdewVSuOO30jZQWUChIA6xxqbEU2INcZPAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":20,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":20,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":20,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":20,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":20,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:HAETAE":{"sig":[279727,"jY8SVpNT2YyThBk4AEc9p6w4ZaIkn3bmgDUXrsfp9OABaBKd+OxBlb53YZuLyQRGN/dsbb+GzC/AAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:HACHIMAN":{"sig":[345607,"5G7//GOdydEReD4KMFfaAdtK1S0r307tryPvZNpIhQAjboCYiqT6oDx9tFF+TIJnEaKcgEx9FAAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":16,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:HANUMAN":{"sig":[384499,"T05KkuYab2BVhH5RNhJnB4Q3anTQsc/Uh6l52Vc8txhh7gBR08XcdS1gzviBGmI5BS1XRFL3oAKSIAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:HOTEI":{"sig":[353991,"BSPLTGWk8XkszY32SLvb+XhtkQhccCBWOr6Yh3SV4gbEzVmOlI9/lAIdsScJsGhGHx1Ohen4BqHvQAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:HANUMAN":{"sig":[316567,"y5YcHjugn99KcFXlMp6ExdVNnReIqfuUFYGM05AAAz5AADUAf6PosCgxygNAx3P0haX7EoFg5YAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:HOTEI":{"sig":[261807,"rH9ubktqwsEAAnYQap86gW5+BikJk3YekqoRO5wAAA8FY5OByWGvoYx+yw+aamGRbzsjLsIeAMgwyAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:HYEONMU":{"sig":[266759,"D5LqOU7tnJ2cQXKWgTIEotI2ISdxIMSP7QBKL7wds4Fxd7Cd8AAYZPJ/HsgDpEQMO7YpI8H+9ACmjvAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":19,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:HYEONMU":{"sig":[314963,"JeYDX2UViKCmoyD7+uNdeH9URut6q/WcyvuqGD1TELxi2vfGkc04CTeT+EzjgS8Yty8dEMhrrsJGwAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:JUJAK":{"sig":[263327,"A+T1DeXdF5+xqxyGTYA5vejx6MM0C1l0JWQTbJLdAgAAAIvFxYGKA3WjSOU2N+mglcWdHtAPhNtegAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:KRATING":{"sig":[248727,"sSyS8WnpHBXpM55BW+ARrT4fcnx1/KU/A+IMBbSHypcFs0RMQCG5Nw+ejsHhgeIAPR4zbNzU+CIB4gAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":16,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:KRATING":{"sig":[297787,"Qodob8PU/0AhYghvBoc3aldMZnRdVT+ACzRW3dJcn8tsmgVuACAEPIW3ILtET0V/dZKUpsKwUcALAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":19,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:JUJAK":{"sig":[301255,"Maktf19hqqFFevMZ6QgAFaIFIrnZg9QUm9sBnfiIB7uyAAEXF0JvPzzPEFvJNWj4EyevwX5QVXZAAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":16,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:OGUN":{"sig":[346431,"CeyEvhY/0IIOBMCY72CQbCFX9zNDIwkaOUna6TgjHoENY0aAf3t7YigcGRbjGbIOWkoEVoC4ONAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":20,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":20,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:PAYAK":{"sig":[274931,"39zQ8AGzXetbjMNY57udBEfob+GSJDJxTvix24dQh4Q2i4nyKwEeXGDXPG/PgfKwz4j3WCuWU9nwAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":19,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:OGUN":{"sig":[246087,"Y0+K9tUqilOoaDl6mjezAn1n1FXCDiQGE5jzJcMlYvjFZFLTNQAtVrhLuKAyAhERyPtHAOV4sqQAAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":19,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":19,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:SILA":{"sig":[232467,"jJKhNZk0RIHfmcg6MKjHGMGVqdc1k/fDmR5GuQHlEJHdETkGjwG7EeaHW4xcMNUfKInH84lC95QSQAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":19,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":19,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:TALAGAN":{"sig":[262927,"PjdAxS9p1Z0zs9De1d/xvdRsQ58Hd3CTE+e6AZF9UZcSQAABRuFpb50VkgAmkbvAYAAgV2Z2AAIVdkAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":16,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":15,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:VAYU":{"sig":[450375,"pa6nBzu99MMmgP4AGwJFBVQPQHgUHh+0/bwW6DmAKP+mSHYjbet6aAt63reqm6nMPUwvBHn9OEjbpwAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:TALAGAN":{"sig":[330491,"1kOKwfKrFyh+4ADWOiHAA9i8uRYlS+Exhkl/nBjC4AA95Zo1pvHYuO4JcEutPkVwG8q6mdOtctMAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:VAYU":{"sig":[263843,"wSXqJA6ybqEvjUr84DEFree+sDfU8cneaPIMXSwAAluDFEYUBQQ8CzWKubx0EBPirmMvQbpAQLwAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:VENUS":{"sig":[245863,"yf1gXTfqB71PV/fR8xANfZ5oNDpUm6rMxNwhE2IYvRTUKwAFg+4KGZPYnlOuX+VON23hIAa5QAAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":15,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":15,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:SILA":{"sig":[290407,"UlvIgt9hRMAEKNGmUIXlTSpxM1u7FosPNprCpO9UHCzZikBxQTzgJiVHLBAhVmtYRE0PITUNhnLCIAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":19,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":19,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":20,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:VENUS":{"sig":[345111,"OvEC1AiagoqMl5o4+/ehgf2hC1kFKsqN9GugnLdoABnswuP7GLDtPifzsO0KkowbI6x004vvcACZkAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":20,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":20,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":20,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":20,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":20,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":20,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":19,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:WHIRO":{"sig":[299323,"S+eoHXlHHEmVbJTcVMKzUPDW8kugpnuADzrGmkAB7JTwAHhEqFwmTWBCiJca14kRFJREqbwALl4AAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:RAHU":{"sig":[306559,"avcEr9+CTnMPrR0kYdojqzvLY8VgCq3ON+59MKakpqf2s5fAAAED43PSCXKAhIRV5SVP4wdBZdyAAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":19,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:WHIRO":{"sig":[299607,"pAkuDYKqz88LukqDToCA7oAcbHrptVARruKOZO3ZdzbaeAAAAB1k5RmM75oSMR50UoaAtblMKAAT4AAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":19,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:FALAK":{"sig":[287207,"Ec6xeh4VhfTV4KwNZoViauA3BmrMomDdgYAAo/7AfjMd3GFJ4GxczwNhvcNREqyB8LuVoxyAWoosAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":21,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":20,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":20,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":20,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:RAHU":{"sig":[292695,"Od/h/4QexUd1Gs/eLZ936di0BvPiMAzt8vTR8AAALSGiK3urQQPylkWe8ZeAR88os3dMv3iPmAAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":19,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":19,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":16,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:FALAK":{"sig":[374871,"MhL7BwSyabt2BggNxiRXRGA3ACnyR4SXwZ7rwSTFCSMXQIVdnea7wWQCzPdBqArAu5sXsUGFr8tpAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_LOCO:MICTLANTECUHTLI":{"sig":[320063,"mMFtmoGIAHU/2Qhi9ELy/WzKC5cDQu/T4VaU6VABfwK4jgk6QG70yIAWElbq3CWmT/39t+AiqAAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":18,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":17,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:MICTLANTECUHTLI":{"sig":[384935,"tVXhLflIt2oYAdbRoJaCGQFjDJZQpxc0VnRY6aJ8jSQ0gAgISIiO3pgZAgIAAhYCC42QAG8w1AAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":0,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":17,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":296,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":18,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}],[{"sx":0,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":144.0,"softBottom":17,"anchor":144.0,"footAnchor":144.0,"cellAnchor":144.0},{"sx":288,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":432.0,"softBottom":18,"anchor":432.0,"footAnchor":432.0,"cellAnchor":432.0},{"sx":576,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":720.0,"softBottom":18,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":864,"sy":592,"sw":288,"sh":296,"coreHeight":244,"coreAnchor":1008.0,"softBottom":17,"anchor":1008.0,"footAnchor":1008.0,"cellAnchor":1008.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:BAEKHO":{"sig":[348059,"8dnyIWwOMBWVpe3vIkVY7LPlO+0EGTYBjMfi0Qz6g/zAA3OTI/pinfFAAONgShvdcxwSHeEnPPDmAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:CHEONGRYONG":{"sig":[463867,"XLSwtA2yIi6FKe+LVhYmfBN8pqlJgGdx5Vue/NCXWIQVHBiJtlOyj/+zHEVyddffmabhAcNFHDTWAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:DOKKAEBI":{"sig":[356851,"5DRBiopZRy6P71F/wQNOgnlSR2GEmBpP3XYuROyw4QFqmi5gTpJ3spbvjwp+kjiA4BqLMu2GCjSLUAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:CHAOS":{"sig":[399603,"LFYuntKw6dMJUnOxuuxN2jf3cjNxIvMTtoEiUeOCQgC+GyKq/WV/AqQYnnAn8hZrMpZYaOIDofycAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:CHAOS":{"sig":[358287,"6HzBczEhhQoN3Liqo1yn/Asqp9IDECtjqoX5qY9Bq3tfdvjnhr7mIAeo+AD1ndaZE9cF2kgFQa8Ir8AA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:CHEONGRYONG":{"sig":[354803,"Gz3oZiTPEezcb6KW0TCWwhds8Q42TQLKYTz35jVay6uzFfAh1CJC6psAPXcBHOYh+LY+ohNR5igAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:BAEKHO":{"sig":[418627,"ygyhIM/dXnY2xWQUAM1iMkZEL2p6FHWIMOEv8MYD+TFuV+7rKxiGe+YLjlx3k7riAGzljc0OAiRgAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:DUMANGAN":{"sig":[335287,"dcvLUCRNt1Um7tqnWsCj8AHd4iYB3eQ63BDW9C7hkyBbYihygFTQi1yH7ufASKMsSFCouQtwk5+IOMAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:DUMANGAN":{"sig":[469495,"rHCL6iCz1rtDZ3PopcVGw4qsCqL5t1N8xSB54qMUCATekr7S+Yg3A69cYUZpKkHGzFrgB4Q8IAAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:DOKKAEBI":{"sig":[513955,"R3rcb/AD8KZ/YG0MgLR5fGXSxHV4vKzPr9kW8zjuS6AEq9n2aeUtEe5sGdFEPkwMG6dSRjwy/Vs5YAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:ERAWAN":{"sig":[373591,"RMRh89lWpgprzlcPZ1RdrcZwNpZbTOf5aH7oAD7Aiy9LiapALL2o0GWPQtpsp2tBC1vibHoq5WxXAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:ERAWAN":{"sig":[394143,"zxtzwM6tgBVjg0RAqMk7koPnfNUYAI46JRQXk/yrefODj+P2VGelDQeX9CuKoXgAGwfCAD4okiyAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:HACHIMAN":{"sig":[396983,"S/lFueBEr3sQg9hhtHWmSDNycNNhKhJ/TKmmMkqJH0HTndXHuAEzuGxp1vlp9lyC3UEVA6Aa1wAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:HACHIMAN":{"sig":[478819,"6e5hJ3Tp2EmrfBmkxtoBfj4glN09BvdYnDwjHbKwHeFm3TPUoJqWFzAoWs9BvVTq/AqAEVpcxeBAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:HAETAE":{"sig":[361275,"kSgNHFmydrfgbZvkpVPx2Rtu18L6FzhGkmIT+agigEQmHzf+5le0VtmFAi1KkDBMFSgvZ2M/c84AAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:HAETAE":{"sig":[563467,"qinW/kE5mrCYP8q3FPmD2EImlpihdOgBN0oPVUxqRY+l36FHAvOzQRF2Rpi0wUZhho9wgG+wnX+AAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":19,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":21,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:HANUMAN":{"sig":[415523,"//y76KqPPrTgAJ0EC6Hku7dQAREeNuXOu0vG4UsZmU46buZbTyvDCoYA//wQ/hFSaweB552ouAQnAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:HANUMAN":{"sig":[511479,"GqHHSk4+Ut7Z5CEO40UL+/1CAm6zxL6GEfSgARxwbPONPRfQdkZGd3BciWwAfKvCd5smqcZAC8JaiDAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:HOTEI":{"sig":[380863,"HwmeMFP///8u9AGUBu30vhalPZcvUYodo63/6tVeXhgIdmR9P0T6pPamLT+m8XIGGikGDopihED7gAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:HOTEI":{"sig":[471675,"kQ/Xh+LAAS8uWkjfIXIVVlWCUyvepdvsmTzJM0XHPrL5eGdpHbPZfcfgkMIMeqHXRmVEwHvYTBvvAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:HYEONMU":{"sig":[367067,"tKFWawziESq3FMxZpzb1hLBghqQNhOJLK3+zgIM0W+4jOc2hbRLFZ1dztpN4+FeTsym+K6HyYjtQAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:JUJAK":{"sig":[477351,"JQVG+0myE/gfUqHPRPDthQxyVHtFSyTj7xpPw24psuSWWHpHTWpLVjrJB1RAEbfMuvqAZSK6uM4OAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:HYEONMU":{"sig":[461927,"NP43pQy+4voRyCSrJwGCf0pyoScRABdhOcmCdkfpRghFEOmER1YhQMrxxUUgs4wifwJpRF/6SAAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:JUJAK":{"sig":[372551,"AhxfhFs3r4GIQGfJDQ96fVSYBolJtjt/iS6l/xS7qAJZkXRnY86WuG99FvlR2P57eY5BGxwadAD0haAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:KRATING":{"sig":[404387,"QoCNwg4RfiseeMhAjeABJO/CZHNZBccC8nx2iaLKtyQXQfI7CDuV4ABpwad0sKZ1sIREvs+BnQkpkAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:OGUN":{"sig":[470695,"FKM6x1VcXnL7T+j+hu+5JhmiwjAH+Dtbt8bS1Oplaa9g9MLYEfBcwCFnkzygBUc7ObjAbavn5QAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:KRATING":{"sig":[372319,"iHnx37aDNN7nYSu5ffqqbqhnVjn0HfIkCQUoO0FuT6APKEr9b/u07uI0bX/2XYyQe7sPIhTDs2AAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:OGUN":{"sig":[347855,"f8Kf8lfVCpXFmbsxrdR9h3Le0Lsnh+745fyf0CFLjS07zS2uDuArixUtgAFg+Qm1c8viGYB7uqcAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:SILA":{"sig":[357207,"1PDK7DuI/2tbFej5XR/d2P7BNzwNr6ex5rNm4wANf6VK8mSSXGOsvN2AlesQ8XnceHIJwIuB/BKX3AAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:PAYAK":{"sig":[379983,"S4f0Y99dWDfNbGk0EC19gMNmFqOTrrcFxGDoHjBz4bqkXUQQFeLXrUNJShabPg0kfntSujJE3WHETUAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:SILA":{"sig":[438147,"CdGfEFZv+ne6U0tKNFfMHgAq7hCzfAGNIMD7TDWtJpBlA2AFO9UTXqEOppKlifJvl+xO4eTcdsx4AAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:TALAGAN":{"sig":[361599,"UjA2A9yrhUsCid8NcDifPMyl//d2tT/URPLbQi9Yv9Y4FDLK2AVQUlA4dANTKv2pJJ6jWyFwpC1AAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:PAYAK":{"sig":[380251,"MWLlw3SAgFthU8A/OF10FeSrnpNsTbXnLOTGZJUkmq9zt0ONZrHyjVwH7Vkz8xkQ0JxbYVZuQY8wAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:TALAGAN":{"sig":[477255,"+j+O0KC8MO8BsgsiUiyiBzpFtENmfVo5eAkQUHsdRjuq7EqUcvOuWCdNyNmdxF1Cyjx2BEHGtSAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:VAYU":{"sig":[436371,"HplSlqD2Qb7i9qUCda4ENwDgmiZmUSzI2gn8tcxH8IjscrkXh+wbDA7jdbzYL4z+M5hFgdIANCOTAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":16,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:VENUS":{"sig":[342471,"Dttj3YWSpg1bGkusOaN2bNU4LBx679lHnLQn7h4/dXwL/UPZvTGQbui37Jj5GV0bNA0BROjh2OwAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:VAYU":{"sig":[619447,"syweItmjClhSALunGe1mAX6p6K8GrzZ8EmPIiXm4x4uXVflHPd+0KIYlCYnl3SKDQAE/wAGfuXgAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":19,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":21,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":20,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:VENUS":{"sig":[463279,"peVEnk5zjJxnN5Un8ADPr1W8emo7CMhfOo32pGZFsgBQkIKmRa9Pri17ao9W1V4fXK6A4XuSFAAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":19,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":21,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":19,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:YAKSHA":{"sig":[372251,"gkzv0V9e2iMwz1wNUDPUpzV/5qnU88e1gUWhoFUzVoyjQ7MwTrfTxKpi8EhQs8oZsl0zkRkA/06pAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:YAKSHA":{"sig":[458331,"q8xDlko6IFUH4UkpNmKP/jHo20gD7QcsaTvvAZSATOtnhMPB2xPMytENNvgNgAwAEqmnJUDNoSuSAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":19,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:WHIRO":{"sig":[393783,"8dsszLmxR+RckMDNIDTs2D+jrSvCeSjwAKXQPsRZ2V2s2hccVa94qre0QcMQQxzL9N0mI7qI4AAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:WHIRO":{"sig":[470899,"0sVT1s7j6L+qeY6w1fh0vOi4tPJHqWfbpXtU1AAEYed308vaT///5d+3+i3srsE///uiQFIrI5iAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:RAHU":{"sig":[435291,"BGwNjY5jBowl2uiqUbDbkRxa2boO4JThMN4Urkfnk6hxHuDWXIJCoJihIKPO6hjQXngEgSrvV0AAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:RAHU":{"sig":[478943,"Wq+Y/10McAmhKvMvbhVs6bxDvXUrA6qef6yd3i+WFGmAznGEX0BoQTBaUYKEhKS2I//9sRAAmCAAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:FALAK":{"sig":[576775,"bn6GD2VxvFmjSJ+nlPsy4M3OWsGAslTHLK0/OPPAEjMXEaDovqfSy6ZPZ8Llw8LWVrNB0JA1ng+ZUAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":17,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":17,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":17,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:FALAK":{"sig":[404183,"Psxxj1WdioExoDKMaAzgRABMy92A+u8XSRW5mOY6SgAxO4+r9diHKTb/DxIoAqwbGhrBbXFKlcYAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_SPORT_MOTION_ACTION:MICTLANTECUHTLI":{"sig":[449671,"rYp5NZuCV4z21rr32ImviDPpqci7uZMYuUX//gP9UrBFgJrVvOTuKVdbGwdU+Wn6egCPFpWLSsWUAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":0,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":17,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":16,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":19,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":296,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":592,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}],[{"sx":0,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":200.0,"softBottom":18,"anchor":200.0,"footAnchor":200.0,"cellAnchor":200.0},{"sx":400,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":600.0,"softBottom":18,"anchor":600.0,"footAnchor":600.0,"cellAnchor":600.0},{"sx":800,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1000.0,"softBottom":18,"anchor":1000.0,"footAnchor":1000.0,"cellAnchor":1000.0},{"sx":1200,"sy":888,"sw":400,"sh":296,"coreHeight":244,"coreAnchor":1400.0,"softBottom":18,"anchor":1400.0,"footAnchor":1400.0,"cellAnchor":1400.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_ACTION:MICTLANTECUHTLI":{"sig":[581047,"5NnUHJlJwREEU+e3YEaJo1tsUsALa41PFH8kv0W85Z0bR1Mv3XmlawxjuvmHteft4Hd1vx5q+4ZsAAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":240.0,"softBottom":41,"anchor":240.0,"footAnchor":240.0,"cellAnchor":240.0},{"sx":480,"sy":0,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":720.0,"softBottom":41,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":960,"sy":0,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1200.0,"softBottom":42,"anchor":1200.0,"footAnchor":1200.0,"cellAnchor":1200.0},{"sx":1440,"sy":0,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1680.0,"softBottom":42,"anchor":1680.0,"footAnchor":1680.0,"cellAnchor":1680.0}],[{"sx":0,"sy":360,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":240.0,"softBottom":42,"anchor":240.0,"footAnchor":240.0,"cellAnchor":240.0},{"sx":480,"sy":360,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":720.0,"softBottom":41,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":960,"sy":360,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1200.0,"softBottom":42,"anchor":1200.0,"footAnchor":1200.0,"cellAnchor":1200.0},{"sx":1440,"sy":360,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1680.0,"softBottom":42,"anchor":1680.0,"footAnchor":1680.0,"cellAnchor":1680.0}],[{"sx":0,"sy":720,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":240.0,"softBottom":42,"anchor":240.0,"footAnchor":240.0,"cellAnchor":240.0},{"sx":480,"sy":720,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":720.0,"softBottom":42,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":960,"sy":720,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1200.0,"softBottom":42,"anchor":1200.0,"footAnchor":1200.0,"cellAnchor":1200.0},{"sx":1440,"sy":720,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1680.0,"softBottom":42,"anchor":1680.0,"footAnchor":1680.0,"cellAnchor":1680.0}],[{"sx":0,"sy":1080,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":240.0,"softBottom":42,"anchor":240.0,"footAnchor":240.0,"cellAnchor":240.0},{"sx":480,"sy":1080,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":720.0,"softBottom":42,"anchor":720.0,"footAnchor":720.0,"cellAnchor":720.0},{"sx":960,"sy":1080,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1200.0,"softBottom":42,"anchor":1200.0,"footAnchor":1200.0,"cellAnchor":1200.0},{"sx":1440,"sy":1080,"sw":480,"sh":360,"coreHeight":244,"coreAnchor":1680.0,"softBottom":42,"anchor":1680.0,"footAnchor":1680.0,"cellAnchor":1680.0}]],"refHeight":244}},"SPRITE_ARMOUR_MOTION_LOCO:YAKSHA":{"sig":[396895,"hhBveckFrPZxhbVrpQmZ0KnXph0Tqmh2jHFiEJc77qmGTEPR1JDMp1dBQ/cpVm+gIlZfmXwSgMVh+AAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":27,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":27,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}]],"refHeight":260}},"SPRITE_SPORT_MOTION_LOCO:YAKSHA":{"sig":[410975,"TyHGuyJ7ACUkjm7fZw9uX+RSVtvPNAADfo1+3ewiO+AiWPwHno9zOxg0ZtYENejBsstMkhX08a08oAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":31,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}]],"refHeight":260}},"SPRITE_ARMOUR_MOTION_LOCO:PAYAK":{"sig":[396675,"ONG1XjPj5eminAcZvPYAarzFaQCxc8KAqWDPT33Q6JOYSbocF45bUvJLhtZu+PQJgP+yj6LAMBYAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":27,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":27,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":29,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":27,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":27,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}]],"refHeight":260}},"SPRITE_SPORT_MOTION_LOCO:DUMANGAN":{"sig":[337783,"rMF3bHABHWNajUyvhAM7uLtnSWOWM/B8xkLraqzQqAAF5HCybTR8ktPJMHbLwHPOsM35ixCR/YwAAA=="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":27,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":29,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}]],"refHeight":260}},"SPRITE_SPORT_MOTION_LOCO:MALINGEE":{"sig":[359467,"DXzLvLeZvftAjtJptgo/AAciHoELxqXWvIVx4lvAUHvMUR40fEAOTBzFvtCW/QrfoYlOz5IStRgAAAA="],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}]],"refHeight":260}},"SPRITE_ARMOUR_MOTION_LOCO:MALINGEE":{"sig":[466207,"3YMh2vu6Kx5o2OpE8xXnboACM5YEw6gPE2tEk6zAOqTDqtAbgQbK8c3iMBORwNzRqmdFZuajtAb6BhAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":30,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":30,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":27,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}]],"refHeight":260}},"SPRITE_ARMOUR_MOTION_LOCO:DUMANGAN":{"sig":[457687,"w2rz6IqByzWLbu/S8WrcduYCpURo02CTKCk7ryjn5YvfEAVg0f8UgxrG/m0llk80ZnCrvQxoQrFCIAAA"],"geometry":{"rows":[[{"sx":0,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":0,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":28,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":27,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":328,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":27,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":27,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":27,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":27,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":656,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":26,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}],[{"sx":0,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":160.0,"softBottom":28,"anchor":160.0,"footAnchor":160.0,"cellAnchor":160.0},{"sx":320,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":480.0,"softBottom":28,"anchor":480.0,"footAnchor":480.0,"cellAnchor":480.0},{"sx":640,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":800.0,"softBottom":28,"anchor":800.0,"footAnchor":800.0,"cellAnchor":800.0},{"sx":960,"sy":984,"sw":320,"sh":328,"coreHeight":260,"coreAnchor":1120.0,"softBottom":29,"anchor":1120.0,"footAnchor":1120.0,"cellAnchor":1120.0}]],"refHeight":260}}};
  const customKeys=new Set();

  function isImgReady(im) { return !!(im && im.complete && im.naturalWidth > 0); }
  function getImg(key) {
    if (imgCache[key]){touchImageCache(key);return imgCache[key];}
    if (assetData[key]) {
      const im = new Image();imgCache[key]=im;
      const entry=assetData[key];
      if(isBankEntry(entry)){loadBankImage(key,entry,im);}else im.src=entry;
      touchImageCache(key);
      return im;
    }
    return null;
  }

  function getCleanSprite(key) {
    if(chromaCache[key])return chromaCache[key];
    const im=getImg(key);if(!isImgReady(im))return null;
    if(!key.startsWith('SPRITE_'))return im; // card art must remain untouched
    const prepared=PACKED_FRAME_DATA[key],uri=assetData[key];
    if(prepared&&assetSigMatches(key,prepared.sig)){frameGeometry.set(im,prepared.geometry);chromaCache[key]=im;return im;}
    try{
      const off=document.createElement('canvas');off.width=im.naturalWidth;off.height=im.naturalHeight;
      const octx=off.getContext('2d',{willReadFrequently:true});octx.drawImage(im,0,0);
      const idata=octx.getImageData(0,0,off.width,off.height);
      // Already-matted RGBA sheets are authoritative; custom magenta-backed
      // imports use the same high-quality keyer on demand.
      const original=key.includes('SPECIAL')?idata.data.slice():null;
      const result=despillSpriteEdges(idata.data,off.width,off.height,key);
      if(result.applied){if(original)restoreEffectTranslucency(original,idata.data,off.width,off.height,key,result.key);octx.putImageData(idata,0,0);}
      chromaCache[key]=off;return off;
    }catch(e){return im;}
  }
// Secondary recovery for color-key mixtures inside a luminous FX shape.
// Input is the same original straight RGBA and the first-pass alpha matte.
// A physically bounded color-line projection estimates residual opacity;
// preserve the fighter/opaque details and legitimate purple/rainbow hues.
function restoreEffectTranslucency(raw,d,w,h,key,K){
 const id=key.split(':').pop(),clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const warm=[[255,28,5],[240,58,8],[255,116,20],[255,175,35],[255,219,90],[255,245,190],[255,252,238],[125,20,8],[190,90,25],[135,78,24],[78,24,8]];
 const blue=[[10,55,220],[20,120,255],[40,185,255],[85,230,255],[158,234,255],[212,248,255],[248,252,255],[30,48,110],[40,95,160],[115,155,250],[100,80,220]];
 const green=[[10,95,30],[40,175,65],[30,230,90],[125,255,140],[190,255,190],[230,255,229],[255,252,230],[110,160,30],[5,70,35],[50,110,73]];
 const violet=[[65,20,155],[92,30,210],[135,54,240],[145,110,255],[180,122,255],[205,181,255],[110,80,220],[226,205,255],[245,229,255],[80,18,120],[50,70,235]];
 const rose=[[155,26,75],[230,45,115],[250,90,155],[255,155,190],[255,205,230],[255,238,223],[255,213,135],[130,32,80]];
 const warmIds=['CHAOS','DUMANGAN','ERAWAN','HACHIMAN','HANUMAN','JUJAK','KRATING','OGUN','PAYAK','WHIRO','RAHU'];
 const blueIds=['BAEKHO','CHEONGRYONG','TALAGAN','VAYU','MALINGEE'];
 const greenIds=['HYEONMU','SILA','MICTLANTECUHTLI','DOKKAEBI'];
 const redOnly=id==='CHAOS'||id==='WHIRO';
 const multi= id==='HOTEI'||id==='VENUS'||id==='FALAK'||id==='DOKKAEBI'||id==='MALINGEE';
 const pal=id==='HOTEI'?[...warm,...blue,...green,...rose,...violet]:id==='VENUS'?[...rose,...warm]:id==='FALAK'?[...violet,...blue]:id==='DOKKAEBI'?[...green,...violet]:id==='MALINGEE'?[...blue,...violet]:warmIds.includes(id)?warm:blueIds.includes(id)?blue:greenIds.includes(id)?green:[...blue,...warm,...green];
 const out=new Uint8ClampedArray(d);let corrected=0,alphaRemoved=0,pinkBefore=0,pinkAfter=0;
 const matBound=(r,g,b)=>Math.max(r<K[0]?(K[0]-r)/Math.max(1,K[0]):Math.max(0,r-K[0]-8)/255,g>K[1]?(g-K[1])/Math.max(1,255-K[1]):Math.max(0,K[1]-g-8)/255,b<K[2]?(K[2]-b)/Math.max(1,K[2]):Math.max(0,b-K[2]-8)/255);
 for(let p=0;p<w*h;p++){
   const k=p*4,oldA=d[k+3]/255;if(oldA<.04)continue;
   const R=raw[k],G=raw[k+1],B=raw[k+2],r=d[k],g=d[k+1],b=d[k+2],ex=Math.min(r,b)-g,rawEx=Math.min(R,B)-G,m=matBound(R,G,B);
   // The previous pass left some bright key-coloured vapour within closed
   // energy contours. These are not solid foreground pixels.
   const redSpill=redOnly&&r>125&&b>65&&ex>24&&R>150&&B>75&&rawEx>27;
   const strongPink=redSpill||Math.min(r,b)>82&&ex>26&&Math.min(R,B)>112&&rawEx>32;
   if(strongPink)pinkBefore++;
   const brightKey=Math.min(R,B)>158&&rawEx>48&&m<.73;
   const nearKey=Math.min(R,B)>162&&rawEx>65&&Math.abs(R-B)<67&&m<.52;
   const bodyProtected=oldA>.88&&Math.min(R,B)<160&&!redSpill;
   // Legitimate pink/violet costumes and special moves are only changed where
   // the raw pixel is clearly close to the magenta backing AND the surviving
   // effect is a bright key-like mixture, rather than darker opaque fabric.
   if(!strongPink||m>.88||bodyProtected||multi&&(!nearKey||Math.abs(r-b)>72&&oldA>.74)){if(strongPink)pinkAfter++;continue;}
   if(!brightKey&&!redSpill&&oldA>.82){pinkAfter++;continue;}
   const u=[R-K[0],G-K[1],B-K[2]];
   let best=Infinity,aa=oldA,fg=null;
   for(const c of pal){
     const v=[c[0]-K[0],c[1]-K[1],c[2]-K[2]],den=v[0]**2+v[1]**2+v[2]**2;
     if(den<600)continue;
     const a=clamp((u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/den,m,Math.max(m,oldA));
     const er=(u[0]-a*v[0])**2+(u[1]-a*v[1])**2+(u[2]-a*v[2])**2;
     // Prefer the actual nearby effect palette while avoiding gratuitous
     // opacity. Do not make any pixel more opaque than the first pass.
     const score=er+(a-m)*45;
     if(score<best){best=score;aa=a;fg=c;}
   }
   if(!fg){pinkAfter++;continue;}
   aa=Math.min(oldA,aa);if(aa<.045){out[k]=out[k+1]=out[k+2]=out[k+3]=0;corrected++;alphaRemoved+=oldA;continue;}
   // Use a gentle projection toward the expected luminous chroma. For a
   // multi-color character favor the recovered original hue over the palette.
   const rec=u.map((v,c)=>clamp(K[c]+v/Math.max(.04,aa),0,255));
   const spill=Math.min(rec[0],rec[2])-rec[1];
   const blend=multi?clamp(.30+Math.max(0,spill)/180,.30,.72):clamp(.38+Math.max(0,spill)/130,.38,.90);
   for(let c=0;c<3;c++)out[k+c]=Math.round(rec[c]*(1-blend)+fg[c]*blend);
   out[k+3]=Math.round(aa*255);corrected++;alphaRemoved+=oldA-aa;
   if(Math.min(out[k],out[k+2])>82&&Math.min(out[k],out[k+2])-out[k+1]>26)pinkAfter++;
 }
 d.set(out);return {corrected,alphaRemoved:Math.round(alphaRemoved),pinkBefore,pinkAfter};
}

  // Recover an alpha matte from the actual magenta backing colour. The
  // sprites retain original RGB in solid areas; only likely matte mixtures
  // are unmixed. The normalized colour-to-alpha lower bound is important for
  // soft glows and dark shadows that are several pixels from transparent sky.
  function sampleSpriteKey(d,w,h){
    const edges=[[],[],[]];let count=0,clear=0;
    const add=(x,y)=>{const k=(y*w+x)*4;count++;if(d[k+3]<35){clear++;return;}for(let c=0;c<3;c++)edges[c].push(d[k+c]);};
    for(let x=0;x<w;x+=Math.max(1,Math.floor(w/120))){add(x,0);add(x,h-1);}
    for(let y=0;y<h;y+=Math.max(1,Math.floor(h/120))){add(0,y);add(w-1,y);}
    if(clear>count*.48||!edges[0].length)return null;
    const key=edges.map(a=>a.sort((a,b)=>a-b)[a.length>>1]);
    return key[0]>165&&key[2]>165&&key[1]<112&&Math.min(key[0],key[2])-key[1]>95?key:null;
  }
  function despillSpriteEdges(d,w,h,key){
    const K=sampleSpriteKey(d,w,h);if(!K)return {applied:false};
    const n=w*h,lo=new Float32Array(n),matte=new Uint16Array(n),coreDistance=new Uint16Array(n),nearCore=new Int32Array(n),nearMatte=new Int32Array(n);
    const INF=30000,fx=key.includes('SPECIAL')||key.includes('DIVINE')||key.includes('FLARE');
    const fxId=key.split(':').pop().toUpperCase();
    const nonPurpleFX=fx&&['BAEKHO','CHEONGRYONG','DUMANGAN','ERAWAN','HACHIMAN','HAETAE','HANUMAN','HYEONMU','JUJAK','KRATING','OGUN','PAYAK','SILA','TALAGAN','VAYU','YAKSHA','RAHU','MICTLANTECUHTLI'].includes(fxId);
    const cellRows=key.includes('_RESULT_PILOT:')?2:key.includes('_PILOT:')?(key.endsWith(':VENUS')?3:4):4;
    const limit=(v,k)=>v<k?(k-v)/Math.max(1,k):(v-k)/Math.max(1,255-k);
    // Pure background (including tiny WebP variations) and conservative
    // foreground seeds. A distance transform searches across broad shadows
    // and halos, not just the first two edge pixels.
    for(let p=0;p<n;p++){
      const k=4*p,r=d[k],g=d[k+1],b=d[k+2],a=d[k+3],v=Math.max(limit(r,K[0]),limit(g,K[1]),limit(b,K[2]));
      // Channels already close to the clipping end of magenta vary a few
      // levels during compression. Ignore that outward noise in the bound.
      const dr=r<K[0]?(K[0]-r)/K[0]:Math.max(0,r-K[0]-8)/255;
      const dg=g>K[1]?(g-K[1])/(255-K[1]):Math.max(0,K[1]-g-8)/255;
      const db=b<K[2]?(K[2]-b)/K[2]:Math.max(0,b-K[2]-8)/255;
      const m=Math.max(dr,dg,db);
      lo[p]=m;
      const flat=a<12||(Math.max(Math.abs(r-K[0]),Math.abs(g-K[1]),Math.abs(b-K[2]))<=13&&m<.052);
      matte[p]=flat?0:INF;nearMatte[p]=flat?p:-1;
      const excess=Math.min(r,b)-g;
      const solid=!flat&&a>230&&(m>=.86||(!fx&&m>=.73&&excess<8));
      coreDistance[p]=solid?0:INF;nearCore[p]=solid?p:-1;
    }
    function relax(p,q,wgt){const m=matte[q]+wgt;if(m<matte[p]){matte[p]=m;nearMatte[p]=nearMatte[q];}const v=coreDistance[q]+wgt;if(v<coreDistance[p]){coreDistance[p]=v;nearCore[p]=nearCore[q];}}
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(x)relax(p,p-1,3);if(y){relax(p,p-w,3);if(x)relax(p,p-w-1,4);if(x+1<w)relax(p,p-w+1,4);}}
    for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const p=y*w+x;if(x+1<w)relax(p,p+1,3);if(y+1<h){relax(p,p+w,3);if(x)relax(p,p+w-1,4);if(x+1<w)relax(p,p+w+1,4);}}
    const out=new Uint8ClampedArray(d),scale=Math.max(.8,Math.min(1.6,h/1200)),channel=(v)=>Math.max(0,Math.min(255,v));
    let transparent=0,soft=0,protectedCount=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const p=y*w+x,k=p*4,r=d[k],g=d[k+1],b=d[k+2],a0=d[k+3],m=lo[p];
      if(!matte[p]){out[k]=out[k+1]=out[k+2]=out[k+3]=0;transparent++;continue;}
      if(a0<12){out[k+3]=0;continue;}
      const excess=Math.min(r,b)-g,dist=matte[p]/3,cd=coreDistance[p]/3;
      const rowFract=((y/h)*cellRows)%1,nearFoot=rowFract>.74;
      const shadow=nearFoot&&excess>25&&Math.abs((r-K[0])-(b-K[2]))<32&&g<K[1]+36;
      // A large non-magenta core should retain its original color, even if
      // it belongs to a pink costume. Floor shadows and FX are more likely
      // to be matte mixtures and have much wider search regions.
      const edge=dist<=(fx?28:8)*scale;
      const qm=nearMatte[p],mx=qm>=0?qm%w:x,my=qm>=0?Math.floor(qm/w):y;
      const middle=lo[Math.round((y+my)/2)*w+Math.round((x+mx)/2)],quarter=lo[Math.round(y*.25+my*.75)*w+Math.round(x*.25+mx*.75)],gradient=dist<4*scale||middle<m*.83&&quarter<m*.63;
      const bareKey=r>K[0]-62&&b>K[2]-62&&g<K[1]+112&&Math.abs(r-b)<45&&m<.48;
      // These fighters have no dominant purple magic signature. The intense
      // magenta found INSIDE their luminous shapes is spill, not a real aura.
      // Apply the physical lower-bound matte even in disconnected interiors.
      const paletteSpill=nonPurpleFX&&r>115&&b>112&&g<Math.min(r,b)*.76&&excess>50&&m<.91;
      const obviousBacking=paletteSpill||bareKey&&(fx||m<.24||dist<9*scale);
      const fringe=excess>18&&(obviousBacking||shadow||edge&&gradient||fx&&gradient&&dist<65*scale||m<.23);
      const softEdge=m<.92&&(fx?gradient&&dist<=40*scale&&cd<=56*scale:edge&&dist<=4*scale);
      if(!obviousBacking&&!shadow&&!gradient&&dist>4*scale){protectedCount++;continue;}
      if(m>=.95||(!fringe&&!softEdge)){protectedCount++;continue;}
      if(m>=.91&&excess<13&&dist>2.5*scale){protectedCount++;continue;}
      // Infer opacity along a line toward a nearby solid foreground color.
      // Color-to-alpha m is the physically feasible lower bound.
      let bestA=-1,bestErr=1e9,bestQ=-1;
      const v0=r-K[0],v1=g-K[1],v2=b-K[2];
      function consider(q,penalty){
        if(q<0||q>=n||coreDistance[q]!==0)return;
        const j=q*4,u0=d[j]-K[0],u1=d[j+1]-K[1],u2=d[j+2]-K[2],den=u0*u0+u1*u1+u2*u2;
        if(den<500)return;
        let t=(v0*u0+v1*u1+v2*u2)/den;
        if(t<.035||t>.985)return;
        t=Math.max(m,t);
        const er=Math.sqrt((v0-t*u0)**2+(v1-t*u1)**2+(v2-t*u2)**2);
        const score=er+penalty;
        if(score<bestErr){bestErr=score;bestA=t;bestQ=q;}
      }
      const q=nearCore[p];
      if(q>=0&&cd<Math.max(15,fx?60:shadow?38:24)*scale){
        consider(q,cd*.20);
        const qx=q%w,qy=Math.floor(q/w);
        for(const dy of [-3,0,3])for(const dx of [-3,0,3]){if(!dx&&!dy)continue;const xx=qx+dx,yy=qy+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)consider(yy*w+xx,cd*.20+Math.hypot(dx,dy)*.34);}
      }
      const fit=bestA>=0&&bestErr<(fx?32:25)+Math.min(6,cd*.17);
      let alpha;
      if(paletteSpill)alpha=m+.006*(1-m);
      else if(obviousBacking&&(!fit||bestA>m+.22))alpha=m+.012*(1-m);
      else if(shadow&&(!fit||bestA>m+.11))alpha=m;
      else if(fit)alpha=bestA;
      else if(fringe){
        // No solid foreground exists in a diffuse shadow/aura. Recover the
        // minimum feasible matte rather than leaving a solid purple halo.
        // Slight headroom for non-neutral magic retains luminous hue.
        alpha=m+(shadow?0:fx?.035:.022)*(1-m);
      }else{
        // A near-edge non-pink pixel with no coherent fit is likely a solid
        // foreground (jewellery, skin highlight etc). Do not indiscriminately
        // make it transparent.
        protectedCount++;continue;
      }
      if(!fringe&&alpha>.96)continue;
      if(alpha>.975)continue;
      if(alpha<.048){out[k]=out[k+1]=out[k+2]=out[k+3]=0;transparent++;continue;}
      // Formula C=aF+(1-a)K. The same recovered RGB is used for sprites,
      // floor shadows and the enlarged divine summon overlay.
      // RGB interpolation is limited to low-alpha uncertain pixels: it
      // suppresses WebP noise amplification without filtering the silhouette.
      const mix=fit&&!paletteSpill?Math.min(.48,.12+Math.max(0,.45-alpha)*.8):0;
      for(let c=0;c<3;c++){
        const f=channel(K[c]+(d[k+c]-K[c])/alpha);
        out[k+c]=Math.round(f*(1-mix)+(bestQ>=0?d[bestQ*4+c]:f)*mix);
      }
      // Neutral matte shadows should stay neutral even if the compression
      // introduced a small magenta or green bias.
      if(shadow&&!fit){const gray=Math.min(80,Math.round((out[k]+out[k+1]+out[k+2])/3));out[k]=out[k+1]=out[k+2]=gray;}
      out[k+3]=Math.max(0,Math.min(a0,Math.round(a0*alpha)));soft++;
    }
    d.set(out);return {applied:true,transparent,soft,protected:protectedCount,key:K};
  }

  function getFrontCard(id) {
    return getCleanSprite(`CLEAN_FRONT:${id}`) || getCleanSprite(`FRONT:${id}`) || getCleanSprite(`FACE:${id}`);
  }

  function openDB() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = e => { if (!e.target.result.objectStoreNames.contains(STORE_NAME)) e.target.result.createObjectStore(STORE_NAME); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function saveAsset(key, url) {
    assetData[key] = url;customKeys.add(key);
    delete chromaCache[key];
    const im = new Image(); im.src = url; imgCache[key] = im;
    try {
      const db = await openDB();
      await new Promise((res, rej) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(url, key);
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
    } catch (e) {}
  }
  async function loadAllAssets(){
    Object.assign(assetData,readPackedStartup());
    for(const [k,entry] of Object.entries(PACKED_ASSET_INDEX))if(!(k in assetData))assetData[k]=BANK_MARK+entry.bank;
    renderAssetStatus();
  }

  function matchAssetKey(filename) {
    let raw = filename.toUpperCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    raw = raw.replace(/\bHAICHIMAN\b/g, 'HACHIMAN')
             .replace(/\bBAEKO\b/g, 'BAEKHO')
             .replace(/\bCOLLISION\b/g, 'COILLISION')
             .replace(/RĀHU/g, 'RAHU');

    if (raw.includes('LION UNICORN')) return 'UI:PLAYER_SELECT';
    if (raw.includes('PHOENIX TORTOISE')) return 'UI:OPTIONS_BG';
    if (raw.includes('TIGER BULL')) return 'UI:CONFIG_BG';
    if (raw.includes('CHAMPION SCREEN') || raw.includes('CHAMPION')) return 'UI:CHAMPION_SCREEN';
    if (raw.includes('TITLE SCREEN') || raw.includes('TITLESCREEN')) return 'UI:TITLE_SCREEN';
    if (raw.includes('TARDIS') || raw.includes('CONSOLE')) return 'STAGE:SPACE SHIP';

    const hasFighterTag = /\b(FRONT|CLEAN|FACE|SPORT|ARMOUR|ARMOR|SP|AR|CARD|BACK|REAR)\b/.test(raw);
    const hasBgTag = /\b(BACKGROUND|BG|CENTRE|CENTER|STAGE|FORTRESS|TEMPLE|BRIDGE|PALACE|COURTYARD|CAVE|CAVERN|JUNGLE|STORM|PHOENIX|REBIRTH)\b/.test(raw);

    if (hasFighterTag || !hasBgTag) {
      for (const f of ALL_FIGHTERS) {
        if (raw.includes(f.id)) {
          if (raw.includes('FACE')) return `FACE:${f.id}`;
          if (raw.includes('BACK') || raw.includes('REAR')) return `BACK:${f.id}`;
          if (raw.includes('CLEAN')) return `CLEAN_FRONT:${f.id}`;
          if (raw.includes('FRONT')) return `FRONT:${f.id}`;
          if(raw.includes('PILOT')&&raw.includes('RESULT'))return (raw.includes('ARMOUR')?'SPRITE_ARMOUR_RESULT_PILOT:':'SPRITE_SPORT_RESULT_PILOT:')+f.id;
          if(raw.includes('PILOT')&&raw.includes('ARMOUR'))return (raw.includes('SPECIAL')?'SPRITE_ARMOUR_SPECIAL_PILOT:':'SPRITE_ARMOUR_PILOT:')+f.id;
          if(raw.includes('PILOT'))return (raw.includes('SPECIAL')?'SPRITE_SPECIAL_PILOT:':'SPRITE_SPORT_PILOT:')+f.id;
          if (raw.includes('ARMOUR') || raw.includes('ARMOR') || /\bAR\b/.test(raw)) return `SPRITE_ARMOUR:${f.id}`;
          if (raw.includes('SPORT') || /\bSP\b/.test(raw)) return `SPRITE_SPORT:${f.id}`;
        }
      }
    }
    for (const st of STAGES) {
      if (raw.includes(st.id)) return `STAGE:${st.id}`;
    }
    return null;
  }

  // ==================== EMBEDDED ORIGINAL SYNTH-POP RECORDINGS ====================

  const SOUNDTRACK=(()=>{try{return JSON.parse(document.getElementById('packed-music-data')?.textContent||'{}');}catch(e){return {};}})();
  let musicPlayer=null,musicDuck=1,cinematicDuck=1,speechToken=0,studioGain=0;
  // Gold Master: bounded playback-only trims, measured from the approved
  // battle recordings. Preserve the title/menu/champion music and user sliders.
  const BATTLE_PLAYBACK_GAINS={"arena_a":1.4125,"arena_b":1.4125,"boss":1.205,"arena_neon":0.8091,"arena_prism":1.0221,"arena_steel":0.8204,"arena_celestial":0.86,"arena_storm":0.8995,"arena_wild":1.0012,"boss_phantasm":0.9441};
  let webMusicGain=null;
  function createWebMusic(){
    try{musicPlayer=new Audio();musicPlayer.loop=true;musicPlayer.preload='auto';
      if(audioCtx&&typeof audioCtx.createMediaElementSource==='function'){
        try{const gain=audioCtx.createGain();gain.gain.value=0;
          const mediaSource=audioCtx.createMediaElementSource(musicPlayer);
          mediaSource.connect(gain);gain.connect(audioCtx.destination);musicPlayer.volume=1;webMusicGain=gain;
        }catch(e){}
      }
    }catch(e){return false;}return true;
  }
  function applyMusicVolume(){if(musicPlayer){const v=Math.max(0,Math.min(1,settings.musicVolume*.82*(BATTLE_PLAYBACK_GAINS[currentMusic]||1)*musicDuck*cinematicDuck*studioGain));
    if(webMusicGain)webMusicGain.gain.value=v;else musicPlayer.volume=v;
  }}
  function syncMusic(){
    if(!musicPlayer)return;
    applyMusicVolume();
    if(!webStarted||document.hidden||!settings.musicEnabled||paused||(screen==='hall'&&hallTab===2&&jukePaused)){musicPlayer.pause();return;}
    if(musicPlayer.paused&&musicPlayer.src)musicPlayer.play().catch(()=>{});
  }
  function ensureAudio(){
    try{
      if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();masterGain=audioCtx.createGain();masterGain.gain.value=1;
        // Gently contain simultaneous impact/voice peaks; single recordings
        // stay below the threshold. Optional Web Audio compressor.
        try{if(typeof audioCtx.createDynamicsCompressor==='function'){
          const peakControl=audioCtx.createDynamicsCompressor();peakControl.threshold.value=-3;peakControl.knee.value=2;peakControl.ratio.value=12;peakControl.attack.value=.003;peakControl.release.value=.09;
          masterGain.connect(peakControl);peakControl.connect(audioCtx.destination);
        }else masterGain.connect(audioCtx.destination);}catch(e){masterGain.connect(audioCtx.destination);}}
      if(audioCtx.state!=='running'&&audioCtx.state!=='closed')audioCtx.resume().catch(()=>{});
    }catch(e){}
    syncMusic();
    if(!audioUnlocked && audioCtx){audioUnlocked=true;warmCommonAudio();if(screen==="title")announceScreen("title");}
    return audioCtx;
  }
  // Every battle cue appears once in a shuffled bag before the bag refills.
  // A stage's mood guides the first choice from the remaining tracks.
  const BATTLE_MUSIC = ['arena_neon','arena_prism','arena_steel','arena_celestial','arena_storm','arena_wild','arena_a','arena_b'];
  const BOSS_MUSIC = ['boss_phantasm','boss'];
  const STAGE_MUSIC = {
    'HOTEI':['arena_prism'],
    'BANGKOK STREET':['arena_neon','arena_wild'],
    'FUTURE CITY':['arena_neon','arena_steel'],
    'SEOUL WATERSIDE':['arena_neon','arena_celestial'],
    'GLORIOUS ARENA':['arena_steel','arena_a','arena_b'],
    'SPACE SHIP':['arena_celestial','arena_steel'],
    'ORBIT':['arena_celestial'],
    'VENUS':['arena_celestial','arena_prism'],
    'HEAVEN':['arena_celestial','arena_prism'],
    'GLORY CLOUDS':['arena_celestial','arena_prism'],
    'HACHIMAN':['arena_storm','arena_steel'],
    'CHAOS':['arena_storm','arena_steel'],
    'ERAWAN':['arena_storm','arena_steel'],
    'JUJAK':['arena_storm','arena_steel'],
    'TALAGAN':['arena_storm','arena_celestial'],
    'AUSSIE BUSH':['arena_wild','arena_a'],
    'FOREST':['arena_wild','arena_storm'],
    'HANUMAN':['arena_wild','arena_prism'],
    'DESERT OASIS':['arena_wild','arena_storm'],
    'THAI COUNTRYSIDE':['arena_wild','arena_prism'],
    'BLUE MOUNTAINS':['arena_celestial','arena_wild'],
    'SILA':['arena_steel','arena_wild'],
    'YAKSHA':['arena_storm','arena_steel'],
    'VAYU':['arena_celestial','arena_wild'],
    'KRATING':['arena_steel','arena_prism'],
    'TEMPLE':['arena_prism','arena_wild']
  };
  const musicBags={battle:{remaining:[],last:null},boss:{remaining:[],last:null}};
  let lastBattleTrack=null;
  function pickBattleMusic(stage){
    const kind=stage.bossId?'boss':'battle', bag=musicBags[kind];
    const available=(kind==='boss'?BOSS_MUSIC:BATTLE_MUSIC).filter(k=>!!SOUNDTRACK[k]);
    if(!available.length)return SOUNDTRACK.menu?'menu':null;
    bag.remaining=bag.remaining.filter(k=>available.includes(k));
    if(!bag.remaining.length)bag.remaining=available.slice();
    const nonrepeat=bag.remaining.filter(k=>k!==bag.last&&k!==lastBattleTrack);
    const candidates=nonrepeat.length?nonrepeat:bag.remaining;
    const preferred=(stage.bossId?(stage.bossId==='WHIRO'||stage.bossId==='FALAK'?['boss_phantasm']:['boss']):(STAGE_MUSIC[stage.id]||[])).filter(k=>candidates.includes(k));
    const pool=preferred.length?preferred:candidates;
    const track=pool[Math.floor(Math.random()*pool.length)];
    bag.remaining.splice(bag.remaining.indexOf(track),1);
    bag.last=track;lastBattleTrack=track;
    return track;
  }
  function startMusic(id){
    const stage=STAGES.find(s=>s.id===id);
    const track=stage?pickBattleMusic(stage):
      id==='title'?(SOUNDTRACK.title_overdrive?'title_overdrive':SOUNDTRACK.title_glorious?'title_glorious':'menu'):
      id==='ending'?(SOUNDTRACK.champion?'champion':'menu'):'menu';
    if(!track||!SOUNDTRACK[track])return;
    if(!musicPlayer&&!createWebMusic())return;
    if(currentMusic!==track){currentMusic=track;musicPlayer.pause();musicPlayer.src=SOUNDTRACK[track];musicPlayer.currentTime=0;}
    syncMusic();
    if(screen!=='studio_intro'&&["title","select","options","config","ending"].includes(id))announceScreen(id);
  }

  // ==================== RECORDED CHARACTER VOICES, ANNOUNCER AND IMPACTS ====================
  // Each asset is a real generated audio recording. No browser synthesis or procedural music.
  const RECORDINGS=(()=>{try{return JSON.parse(document.getElementById('packed-sfx-data')?.textContent||'{}');}catch(e){return {};}})();
  const clipBuffers=new Map(), activeClips=new Set(), activeVoices=new Map();
  let audioUnlocked=false,lastAnnouncedScreen=null,announcementSource=null,announcementActive=false,titleIntroComplete=false;
  const volumeFor=category=>Math.max(0,Math.min(1,Number(category==='voice'?settings.voiceVolume:settings.sfxVolume)||0));
  const assetDuration=key=>RECORDINGS[key]?.duration||0;
  function decodeClip(key){
    if(!RECORDINGS[key]||!audioCtx)return Promise.resolve(null);
    if(!clipBuffers.has(key)){
      const data=RECORDINGS[key].data;
      const promise=(data.startsWith('data:')?Promise.resolve(decodeDataBytes(data).buffer):fetch(data).then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer();}))
        .then(buffer=>audioCtx.decodeAudioData(buffer)).catch(()=>{clipBuffers.delete(key);return null;});
      clipBuffers.set(key,promise);
    }
    return clipBuffers.get(key);
  }
  function warmCommonAudio(){
    const useful=['ann:glorious','ann:select','ann:versus','ann:fight','ann:round_one_call','ann:round_two_call','ann:tiebreaker_call'];
    for(const key of Object.keys(RECORDINGS))if(key.startsWith('sfx:')||useful.includes(key))decodeClip(key);
  }
  function pruneFighterAudio(active=[]){
    for(const k of clipBuffers.keys()){
      if(k.startsWith('v:')||k.startsWith('divine:')){
        const fighter=k.split(':')[1];if(!active.includes(fighter))clipBuffers.delete(k);
      }
    }
  }
  function warmFighterAudio(id){
    for(const key of Object.keys(RECORDINGS))if(key.startsWith('v:'+id+':')||key==='divine:'+id)decodeClip(key);
  }
  function stopClip(entry){
    if(!entry)return;
    try{entry.node.stop();}catch(e){}
    activeClips.delete(entry);
  }
  async function playClip(key,category='sfx',multiplier=1,valid=()=>true,channel=null,priority=0){
    if(!audioUnlocked||!audioCtx||!RECORDINGS[key]||volumeFor(category)<=0)return null;
    const buffer=await decodeClip(key);
    if(!buffer||!valid()||audioCtx.state!=='running'||volumeFor(category)<=0)return null;
    if(channel){
      const prior=activeVoices.get(channel);
      if(prior&&prior.priority>priority)return null;
      if(prior)stopClip(prior);
    }
    if(activeClips.size>=18){
      const old=[...activeClips].find(x=>x.category==='sfx');
      if(old)stopClip(old);else if(category==='sfx')return null;
    }
    try{
      const node=audioCtx.createBufferSource(),gain=audioCtx.createGain();
      node.buffer=buffer;gain.gain.value=Math.min(1,volumeFor(category)*multiplier);
      node.connect(gain);gain.connect(masterGain);
      let finish;const finished=new Promise(resolve=>{finish=resolve;});
      const entry={node,gain,category,channel,priority,finished,multiplier};
      activeClips.add(entry);if(channel)activeVoices.set(channel,entry);
      node.onended=()=>{activeClips.delete(entry);if(channel&&activeVoices.get(channel)===entry)activeVoices.delete(channel);node.disconnect();gain.disconnect();finish();};
      node.start();return entry;
    }catch(e){return null;}
  }
  function stopAudioSequence(){
    speechToken++;announcementActive=false;stopClip(announcementSource);announcementSource=null;
    musicDuck=1;syncMusic();
  }
  function clearFightAudio(){
    for(const entry of [...activeClips])if(entry!==announcementSource)stopClip(entry);
    activeVoices.clear();
  }
  function announceSequence(keys,{impact=false,append=false}={}){
    if(!audioUnlocked)return;
    const sequence=keys.filter(key=>RECORDINGS[key]);
    if(!sequence.length||volumeFor('voice')<=0){stopAudioSequence();return;}
    stopAudioSequence();
    const token=speechToken;announcementActive=true;musicDuck=.43;syncMusic();
    if(impact)playSFX('announcer',.65);
    (async()=>{
      try{
        for(const key of sequence){
          if(token!==speechToken)break;
          const entry=await playClip(key,'voice',.95,()=>token===speechToken,'announcer',5);
          if(!entry)continue;
          if(token!==speechToken){stopClip(entry);break;}
          announcementSource=entry;
          await entry.finished;
          if(token===speechToken&&key==='ann:glorious')titleIntroComplete=true;
        }
      }finally{
        if(token===speechToken){announcementSource=null;announcementActive=false;musicDuck=1;syncMusic();}
      }
    })();
  }
  function announceScreen(id){
    if(!audioUnlocked||lastAnnouncedScreen===id)return;
    lastAnnouncedScreen=id;
    const key={title:'glorious',select:'select',options:'options',config:'config',ending:'champion',map_screen:'config'}[id];
    if(key){const keys=id!=='title'&&!titleIntroComplete&&lastAnnouncedScreen!=='ending'?['ann:glorious','ann:'+key]:['ann:'+key];announceSequence(keys,{impact:id==='title'||id==='ending'});}
  }
  let lastMenuDing=-1e9;
  function playSFX(type,level=1){
    if(type==='whoosh')return null; // long repetitive attack swish disabled; actual impacts remain
    if(type==='tick'||type==='confirm'){const now=performance.now();if(now-lastMenuDing<105)return;lastMenuDing=now;return playClip('sfx:menu_ding','sfx',.55*level,()=>audioUnlocked,'menu-ding',2);}
    const preferred='sfx:'+type;
    const key=RECORDINGS[preferred]?preferred:type==='ko'?'sfx:kick':preferred;
    const scene=screen,token=matchToken;return playClip(key,'sfx',level,()=>screen===scene&&matchToken===token);
  }
  const voiceLast=new WeakMap(),voiceCounter=new WeakMap();
  function playVoice(f, reaction='ouch'){
    if(!f||!f.def)return;
    const id=f.def.id, now=performance.now(), last=voiceLast.get(f)||0;
    const attack=reaction==='attack1'||reaction==='attack2';
    if(attack&&now-last<260)return;
    voiceLast.set(f,now);
    let counter=(voiceCounter.get(f)||0)+1;voiceCounter.set(f,counter);
    let choices=reaction==='ouch'?['hit1','hit2','hit3']:reaction==='groan'?['hit3','hit2','hit1']:
      reaction==='attack1'?['attack1','attack2']:reaction==='attack2'?['attack2','attack1']:
      reaction==='battlecry'?['special']:reaction==='ko'?['ko','hit3']: [reaction];
    if(reaction==='ouch')choices=[choices[counter%3],choices[(counter+1)%3],choices[(counter+2)%3]];
    const key=choices.map(c=>'v:'+id+':'+c).find(k=>RECORDINGS[k]);
    if(!key)return;
    const token=matchToken,priority=reaction==='ko'?4:attack?1:reaction==='battlecry'?2:3;
    return playClip(key,'voice',attack?.60:reaction==='battlecry'?.82:.80,()=>screen==='fight'&&matchToken===token,f,priority);
  }
  function playSpecialSound(f,name){
    const n=Number(name.slice(-1)),token=matchToken;
    // The first two rows are arcs / waves; the third is the pictured creature or god.
    const pattern=n===1?'slash':n===2?'wave':'summon';
    playClip('divine:'+pattern,'sfx',n===3?.65:.84,()=>screen==='fight'&&matchToken===token);
    if(n===3)playClip('divine:'+f.def.id,'sfx',.95,()=>screen==='fight'&&matchToken===token);
  }

  // ==================== ASSET MANAGER MODAL ====================
  const modal = document.getElementById('asset-modal');
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const importLog = document.getElementById('import-log');
  function logImport(m) { importLog.textContent = m + '\n' + importLog.textContent.slice(0, 600); }
  function renderAssetStatus() {
    const fg = document.getElementById('fighter-grid'), sg = document.getElementById('stage-grid');
    if (!fg || !sg) return;
    let fOk = 0;
    fg.innerHTML = ALL_FIGHTERS.map(f => {
      const okF = !!(assetData[`CLEAN_FRONT:${f.id}`] || assetData[`FRONT:${f.id}`]);
      const okFa = !!assetData[`FACE:${f.id}`], okS = !!(assetData[`SPRITE_SPORT_PILOT:${f.id}`]||assetData[`SPRITE_SPORT:${f.id}`]), okA = !!(assetData[`SPRITE_ARMOUR_PILOT:${f.id}`]||assetData[`SPRITE_ARMOUR:${f.id}`]);
      fOk += (okF?1:0)+(okFa?1:0)+(okS?1:0)+(okA?1:0);
      return `<div class="status-card"><div class="name">${f.name}${f.isBoss?' ★':''}</div><div class="tags">
        <span class="tag ${okF?'ok':''}">FRONT</span><span class="tag ${okFa?'ok':''}">FACE</span>
        <span class="tag ${okS?'ok':''}">SP</span><span class="tag ${okA?'ok':''}">AR</span></div></div>`;
    }).join('');
    document.getElementById('fighter-count').textContent = `${fOk} / ${ALL_FIGHTERS.length * 4}`;
    let sOk = 0;
    const allBgs = [...UI_BACKGROUNDS.map(u => ({ key: u.key, label: u.label })), ...STAGES.map(s => ({ key: `STAGE:${s.id}`, label: s.name }))];
    sg.innerHTML = allBgs.map(b => {
      const ok = !!assetData[b.key]; if (ok) sOk++;
      return `<div class="status-card"><div class="name">${b.label}</div><div class="tags"><span class="tag ${ok?'ok':''}">${ok?'LOADED':'MISSING'}</span></div></div>`;
    }).join('');
    document.getElementById('stage-count').textContent = `${sOk} / ${allBgs.length}`;
  }
  async function handleFiles(files) {
    let ok = 0, miss = 0;
    for (const file of files) {
      const k = matchAssetKey(file.name);
      if (!k) { miss++; logImport(`UNMATCHED: ${file.name}`); continue; }
      const url = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(file); });
      await saveAsset(k, url); ok++; logImport(`OK → ${k}`);
    }
    logImport(`Done: ${ok} matched, ${miss} unmatched.`); renderAssetStatus();
  }
  document.getElementById('btn-assets')?.addEventListener('click', () => { renderAssetStatus(); modal.classList.add('open'); });
  document.getElementById('btn-close-assets').addEventListener('click', () => modal.classList.remove('open'));
  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => handleFiles(e.target.files));
  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag'));
  dropZone.addEventListener('drop', e => { e.preventDefault(); dropZone.classList.remove('drag'); handleFiles(e.dataTransfer.files); });
  document.getElementById('btn-clear-assets').addEventListener('click', async () => {
    if (!confirm('Remove custom imports and restore the built-in artwork?')) return;
    Object.keys(assetData).forEach(k => delete assetData[k]);customKeys.clear();
    Object.keys(imgCache).forEach(k => delete imgCache[k]);
    Object.keys(chromaCache).forEach(k => delete chromaCache[k]);
    try { const db = await openDB(); await new Promise((res, rej) => { const tx = db.transaction(STORE_NAME, 'readwrite'); tx.objectStore(STORE_NAME).clear(); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch (e) {}
    await loadAllAssets();renderAssetStatus();
  });
  document.getElementById('btn-export-packed').addEventListener('click', () => {
    const safeJson = JSON.stringify(assetData).replace(/<\/script>/gi, '<\\/script>');
    const copy=document.documentElement.cloneNode(true);copy.querySelector('#asset-modal')?.classList.remove('open');copy.querySelector('#touch-overlay')?.classList.remove('active');for(const node of copy.querySelectorAll('script[src^="Assets/banks/"]'))node.remove();copy.querySelector('#release-asset-error')?.remove();
    const docHtml = '<!DOCTYPE html>\n' + copy.outerHTML.replace(
      /<script id="packed-assets-data" type="application\/json">[\s\S]*?<\/script>/,
      `<script id="packed-assets-data" type="application/json">${safeJson}<\/script>`
    );
    const blob = new Blob([docHtml], { type: 'text/html' }), url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'GLORIOUS-CUSTOM.html'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });

  // ==================== GAME STATE & SCREENS ====================
  let screen = 'studio_intro', titleIdx = 0, selectIdx = 0, stageIdx = 0, ladderIdx = 0;
  let gameMode='cpu',selectionPlayer=1,p1SelectIdx=0,resultIdx=0,matchWinner=null,matchToken=0,tournamentOpponents=[];
  let activeMapMode = 'KEYBOARD', mapRowIdx = 0, waitingBind = false, draggingSlider = false;
  let p1Def = PLAYABLE_ROSTER[0], p2Def = PLAYABLE_ROSTER[1];
  let roundIntroRemaining=0,roundIntroTotal=0,roundFightTail=0;
  let roundNum = 1, p1Wins = 0, p2Wins = 0, timer = ROUND_SECONDS, roundEnded = false, roundResultText = '', vsTimer = 0;
  let vsFlash = 0, vsBurst = [], specialFX = [];
  let lastTime = performance.now();
  let lastTapDir = 0, lastTapTime = 0;

  // ==================== CHAMPIONSHIP PROGRESSION ====================
  const MODES=[
    {id:'tournament',label:'INTERNATIONAL TOURNAMENT',desc:'Best of three · full roster and boss ladder'},
    {id:'versus',label:'LOCAL VERSUS',desc:'Two players · choose your fighters and arena'},
    {id:'quick',label:'QUICK BATTLE',desc:'Choose your CPU opponent and arena'},
    {id:'survival',label:'SURVIVAL',desc:'One round per opponent · health carries over'},
    {id:'time',label:'TIME ATTACK',desc:'Full tournament · race the combat clock'},
    {id:'training',label:'TRAINING',desc:'Unlimited time and energy · practise your moves'},
    {id:'bossrush',label:'BOSS RUSH',desc:'Face every boss you have unlocked'},
    {id:'custom',label:'CUSTOM CUP',desc:'Build your own unranked tournament'}
  ];
  const SECRET_STAGES=[
    {id:'BACKSTAGE',name:'BACKSTAGE',require:'first_win'},
    {id:'CAR PARK',name:'CAR PARK',require:'first_win'},
    {id:'COILLISION',name:'COLLISION',require:'combo_three'},
    {id:'DANGER ZONE',name:'DANGER ZONE',require:'combo_three'},
    {id:'LOCKER ROOM',name:'LOCKER ROOM',require:'perfect'},
    {id:'MERCH',name:'MERCHANDISE HALL',require:'perfect'},
    {id:'PENDULUM',name:'PENDULUM',require:'survivor'},
    {id:'SKYTRAK',name:'SKYTRAK',require:'survivor'},
    {id:'THE WALL',name:'THE WALL',require:'champion'},
    {id:'TUNNEL',name:'TUNNEL',require:'champion'}
  ];
  const ACHIEVEMENTS=[
    {id:'first_win',name:'FIRST BLOOD',desc:'Win a single-player match',reward:'Backstage and car park'},
    {id:'combo_three',name:'CHAIN REACTION',desc:'Land a three-hit combo in single player',reward:'Collision and Danger Zone'},
    {id:'perfect',name:'UNTOUCHABLE',desc:'Win a round at full health in single player',reward:'Locker room and merchandise hall'},
    {id:'survivor',name:'LAST ONE STANDING',desc:'Win five Survival rounds in one run',reward:'Pendulum and Skytrak'},
    {id:'champion',name:'GLORIOUS CHAMPION',desc:'Complete the tournament or Time Attack',reward:'The Wall, Tunnel and fighter armour exhibition'},
    {id:'boss_master',name:'TITAN TAMER',desc:'Unlock all four bosses',reward:'All boss arenas'},
    {id:'rush',name:'BOSS RUSH',desc:'Finish an unlocked Boss Rush',reward:'Boss Rush record'},
    {id:'time_record',name:'AGAINST THE CLOCK',desc:'Complete Time Attack',reward:'Time Attack record'}
  ];
  const defaultProfile=()=>({matches:0,wins:0,winStreak:0,longestStreak:0,localMatches:0,localFighters:{},rounds:0,perfects:0,bestCombo:0,survival:0,rush:0,champions:{},hardChampions:{},achievement:{},timeRecords:{},fighters:{}});
  let profile=defaultProfile();try{const x=JSON.parse(localStorage.getItem('glorious_championship_v1')||'null');if(x&&typeof x==='object'){profile={...profile,...x};for(const k of ['champions','hardChampions','achievement','timeRecords','fighters','localFighters'])if(!profile[k]||typeof profile[k]!=='object')profile[k]={};}}catch(e){}
  for(const st of SECRET_STAGES)STAGES.push(st);
  if(BOSSES.every(b=>unlockedBosses[b.id])){profile.achievement.boss_master=true;saveProfile();}
  let gameType='tournament',modeIdx=0,stageCursor=0,paused=false,pauseIdx=0,pauseFrom='fight',trainingDummy='PASSIVE',cosmeticP1=false,cosmeticP2=false;
  // Colourways are cosmetic and paired across SPORT / ARMOUR. Never change
  // the fighter's stats, face, alpha matte, attack timing or divine effects.
  const PALETTE_NAMES=['ORIGINAL','COLOUR 2','COLOUR 3'];
  let palette1=0,palette2=0;
  function changeColourway(player=selectionPlayer,dir=1){
    if(screen!=='select')return;
    if(player===2)palette2=(palette2+dir+PALETTE_NAMES.length)%PALETTE_NAMES.length;
    else palette1=(palette1+dir+PALETTE_NAMES.length)%PALETTE_NAMES.length;
    playSFX('tick');
  }
  function cosmeticColour(f){return f.palette||0;}
  let tintPixels=0;
  const tintCache=new Map(),TINT_PIXEL_BUDGET=12e6;
  // Hue remapping of saturated costume material, with protected warm skin,
  // head area and transparent luminous effects. Neutral fabric gets a soft
  // fabric dye, rather than altering the photograph's exposure.
  function applyGarmentColour(data,w,h,variant,kind,center,ref,ground,character='',isArmour=false){
    const shift=variant===1?112:232,neutralHue=variant===1?210:340;
    const eased=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
    // Pose-specific head protection: estimate the opaque body top in the
    // central region (ignoring transparent trails), then locate facial skin
    // near that top. No rectangular exclusion or global chest height.
    let top=h,headX=center,headY=0,headRX=1,headRY=1,headEnabled=false;
    if(kind!=='special'&&kind!=='ko'){
      const r=Math.max(18,ref),xmin=Math.max(0,Math.floor(center-r*.24)),xmax=Math.min(w,Math.ceil(center+r*.24));
      for(let y=0;y<h;y++){
        let n=0;for(let x=xmin;x<xmax;x++)if(data[(y*w+x)*4+3]>218)n++;
        if(n>=Math.max(3,r*.046)){top=y;break;}
      }
      if(top<h){
        const bodyH=Math.max(1,ground-top),u=Math.min(r,Math.max(r*.7,bodyH));
        // Hairline to upper neck, rescaled to the actual pose.
        let sx=0,sy=0,n=0;
        const y0=Math.max(0,Math.floor(top+u*.025)),y1=Math.min(h,Math.ceil(top+u*.185));
        for(let y=y0;y<y1;y++)for(let x=xmin;x<xmax;x++){
          const k=(y*w+x)*4,R=data[k],G=data[k+1],B=data[k+2];
          if(data[k+3]<224||R<45||R-B<13||R<G*.99||G<B*.97||R-G>65)continue;
          const weight=(1-.62*Math.min(1,Math.abs(x-center)/(u*.25)));
          sx+=x*weight;sy+=y*weight;n+=weight;
        }
        headX=n>u*u*.001?sx/n:center;headY=n>u*u*.001?Math.max(top+u*.075,Math.min(top+u*.116,sy/n-u*.016)):top+u*.095;
        headRX=u*.105;headRY=u*.109;headEnabled=true;
      }
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const k=(y*w+x)*4,a=data[k+3]/255;if(a<.55)continue;
      const r=data[k]/255,g=data[k+1]/255,b=data[k+2]/255,hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
      if(hi<.075)continue;
      let h0=d<1e-6?0:hi===r?60*((g-b)/d+6)%360:hi===g?60*((b-r)/d+2):60*((r-g)/d+4);
      const sat=d/Math.max(.001,hi);
      // Preserve warm skin, including shadow, high-light, and darker tones.
      // Saturated crimson fabric is separable; gold/bronze is left intact.
      const fy=(ground-y)/ref,dx=Math.abs(x-center)/ref;
      const headDistance=headEnabled?Math.hypot((x-headX)/headRX,(y-headY)/headRY):2;
      const headProtect=headEnabled?1-eased((headDistance-.70)/.42):0;
      const chestWeight=headEnabled?eased((y-headY-headRY*.47)/(headRY*.75)):eased((.90-fy)/.16);
      const clothCore=eased((fy-.13)/.12)*chestWeight*eased((.30-dx)/.16);
      const shirtless=character==='WHIRO'&&!isArmour;
      const zone=clothCore*(shirtless?eased((.55-fy)/.10):1);
      const brightNeutral=hi>.69&&sat<.23;
      const warmSkin=d>.035&&r-b>.025&&r>=g*.99&&g>=b*.96&&(h0<=54||h0>=350)&&!((h0<15||h0>350)&&sat>.77&&r>g*1.8);
      if(warmSkin&&!brightNeutral)continue;
      let mask=eased((a-.55)/.36)*(1-headProtect);if(shirtless&&kind!=='ko')mask*=eased((.59-fy)/.15);
      if(kind==='special'){
        // An opaque central lower body only. The creature, light trails,
        // translucent gradients and other special-move artwork retain hue.
        const fy=(ground-y)/ref,dx=Math.abs(x-center)/ref;
        mask*=eased((fy-.045)/.08)*eased((.88-fy)/.18)*eased((.40-dx)/.14)*eased((a-.90)/.095);
        if(hi>.91&&sat>.55)mask*=.18;
      }
      let target,ts,value=hi;
      if(sat>.12&&d>.027&&!warmSkin){
        // Preserve natural gold trim and skin. More vivid cloth colours are
        // applied even to muted green/blue material, with original shading.
        mask*=Math.max(.38,eased((sat-.09)/.18))*eased((d-.022)/.035);
        target=(h0+shift)%360;ts=Math.max(sat,.49);value=Math.min(1,hi+.095*(1-hi)*zone);
      }else if(sat<.25&&hi>.48){
        mask*=.90*eased((hi-.48)/.23)*eased((.25-sat)/.15);
        target=neutralHue;ts=Math.max(sat,.40)*(1-.43*eased((hi-.89)/.11));
      }else if(kind!=='special'&&sat<.23&&hi>.095&&zone>.10&&!warmSkin){
        // Dark neutral textile in central clothing zones; preserve faces,
        // peripheral bare skin, tattoo highlights, and dark hair.
        mask*=zone*.76*eased((hi-.095)/.13)*eased((.23-sat)/.11);
        target=neutralHue;ts=.72;value=Math.min(.83,hi*1.27+.064);
      }else continue;
      if(mask<.01)continue;
      const c=value*ts,z=c*(1-Math.abs((target/60)%2-1)),m=value-c;
      let rr=0,gg=0,bb=0;
      if(target<60){rr=c;gg=z;}else if(target<120){rr=z;gg=c;}else if(target<180){gg=c;bb=z;}else if(target<240){gg=z;bb=c;}else if(target<300){rr=z;bb=c;}else{rr=c;bb=z;}
      data[k]=Math.round(255*(r+(rr+m-r)*mask));
      data[k+1]=Math.round(255*(g+(gg+m-g)*mask));
      data[k+2]=Math.round(255*(b+(bb+m-b)*mask));
    }
  }
  function tintedFrame(sheet,key,fr,variant,kind,ref,ground){
    if(!variant)return null;
    const id=key+'|'+fr.sx+','+fr.sy+','+fr.sw+','+fr.sh+'|'+variant+'|'+kind;
    const old=tintCache.get(id);
    if(old?.sheet===sheet){tintCache.delete(id);tintCache.set(id,old);return old.canvas;}
    if(old){tintPixels-=old.pixels;tintCache.delete(id);}
    try{
      const canvas=document.createElement('canvas');canvas.width=fr.sw;canvas.height=fr.sh;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      g.drawImage(sheet,fr.sx,fr.sy,fr.sw,fr.sh,0,0,fr.sw,fr.sh);
      const d=g.getImageData(0,0,fr.sw,fr.sh);
      applyGarmentColour(d.data,fr.sw,fr.sh,variant,kind,(fr.coreAnchor??fr.sx+fr.sw/2)-fr.sx,ref,ground,key.split(':').pop(),key.startsWith('SPRITE_ARMOUR'));
      g.putImageData(d,0,0);
      const pixels=fr.sw*fr.sh;
      while(tintCache.size&&tintPixels+pixels>TINT_PIXEL_BUDGET){const first=tintCache.keys().next().value;tintPixels-=tintCache.get(first).pixels;tintCache.delete(first);}
      tintCache.set(id,{sheet,canvas,pixels});tintPixels+=pixels;return canvas;
    }catch(e){return null;}
  }
  function renderCostumeFrame(sheet,key,fr,variant,kind,ref,ground,x,y,w,h){
    const tint=tintedFrame(sheet,key,fr,variant,kind,ref,ground);
    if(tint)ctx.drawImage(tint,x,y,w,h);
    else ctx.drawImage(sheet,fr.sx,fr.sy,fr.sw,fr.sh,x,y,w,h);
  }
  // 6.4: articulated in-between poses built from existing approved art.
  // Keep head & shoulders rigid; bend at hips/knees and retain foot anchors.
  // No new raster asset downloads, no new visual identities, no chroma keys.
  let directionalCanvas=null,directionalSweepCanvas=null;
  const directionalCrouchCache=new Map();
  function isolatedCrouchLegs(source,sx,sy,w,h,key){
    const cached=directionalCrouchCache.get(key);
    if(cached?.source===source)return cached.canvas;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(source,sx,sy,w,h,0,0,w,h);
    try{
      // A raised or trailing hand can hang below the belt on the compact
      // jump art. Remove isolated upper-edge fragments from this specific
      // lower-body layer (not skin, colour or the original sheet).
      const im=g.getImageData(0,0,w,h),d=im.data,label=new Int32Array(w*h),queue=new Int32Array(w*h),parts=[null];
      for(let i=0;i<w*h;i++){
        if(label[i]||d[i*4+3]<8)continue;
        const id=parts.length;let a=0,b=1,bottom=0;queue[0]=i;label[i]=id;
        while(a<b){
          const q=queue[a++],x=q%w,y=(q/w)|0;bottom=Math.max(bottom,y);
          for(const next of [x>0?q-1:-1,x<w-1?q+1:-1,y>0?q-w:-1,y<h-1?q+w:-1]){
            if(next>=0&&!label[next]&&d[next*4+3]>=8){label[next]=id;queue[b++]=next;}
          }
        }
        parts.push({count:b,bottom});
      }
      const largest=Math.max(1,...parts.slice(1).map(p=>p.count));
      for(let i=0;i<w*h;i++){const part=parts[label[i]];if(part&&part.count<largest*.20&&part.bottom<h*.78)d[i*4+3]=0;}
      g.putImageData(im,0,0);
    }catch(e){}
    if(directionalCrouchCache.size>=8)directionalCrouchCache.delete(directionalCrouchCache.keys().next().value);
    directionalCrouchCache.set(key,{source,canvas});return canvas;
  }
  function renderDirectionalFrame(sheet,key,fr,variant,kind,ref,ground,x,y,w,h,f,direction,height,age){
    if(!['lowPunch','sweep','airPunch','airKick','uppercut','crouch','lowGuard','airGuard'].includes(direction))
      return renderCostumeFrame(sheet,key,fr,variant,kind,ref,ground,x,y,w,h);
    const tint=tintedFrame(sheet,key,fr,variant,kind,ref,ground),source=tint||sheet,sx=tint?0:fr.sx,sy=tint?0:fr.sy;
    const sw=fr.sw,sh=fr.sh;
    const elapsed=f.attack?.elapsed??age,move=f.attack?.move,progress=move?Math.min(1,elapsed/move.duration):0;
    const contact=move?Math.max(0,1-Math.abs(elapsed-move.impact)/Math.max(.085,move.impact*.8)):0;
    // Compact authentic jumping pose doubles as a crouched stance, grounded
    // at the lower of the bent legs. This avoids squashing the head/body.
    if(direction==='crouch'||direction==='lowGuard'||direction==='airGuard'){
      ctx.save();
      const settle=direction==='airGuard'?0:Math.max(0,height*.67-h);
      ctx.translate(0,(direction==='airGuard'?-height*.035:0));
      if(direction==='airGuard')ctx.rotate(-.07);
      const ready=direction==='lowGuard'?1:0;
      ctx.translate(ready*-height*.025,settings.reducedMotion?0:Math.sin(age*5)*1.25);
      ctx.drawImage(source,sx,sy,sw,sh,x,y+settle*.08,w,h);ctx.restore();return;
    }
    // The real bent-knee jump artwork supplies the crouched lower body
    // for punches. Join at the hips, retaining the original face, torso,
    // leg proportions and costume details rather than shrinking the legs.
    if(direction==='lowPunch'||direction==='airPunch'){
      const base=(f.armored||f.cosmeticArmour?'SPRITE_ARMOUR_PILOT:':'SPRITE_SPORT_PILOT:')+f.def.id;
      const bs=getCleanSprite(base);
      if(bs&&!customKeys.has(base)){
        const bp=profileFor(base),bg=geometryFor(bs,bp),jf=bg.rows[bp.jump[0]]?.[bp.jump[1]];
        if(jf&&jf.coreHeight/bg.refHeight<.87){
          const jscale=height/(bp.referenceHeight||bg.refHeight),jw=jf.sw*jscale,jh=jf.sh*jscale;
          const jfoot=(jf.sh-jf.softBottom)*jscale,ja=(jf.coreAnchor-jf.sx)*jscale;
          const jt=tintedFrame(bs,base,jf,variant,'jump',bp.referenceHeight||bg.refHeight,jf.sh-jf.softBottom);
          const lower=jt||bs,jsx=jt?0:jf.sx,jsy=jt?0:jf.sy;
          const jc=Math.round(jf.sh*.49),cut=Math.round(Math.min(sh*.60,Math.max(sh*.48,ref*.54)));
          const waist=-jfoot+jc*jscale,upperH=cut*h/sh,upperCenter=(fr.coreAnchor??fr.sx+sw*.5)-fr.sx;
          const upperX=-ja+(jf.sw*.50)*jscale-upperCenter*w/sw;
          ctx.save();
          // The two source pieces overlap at the belt, preventing transparent
          // seams; no stretching of either source piece.
          const legs=isolatedCrouchLegs(lower,jsx,jsy+jc-2,jf.sw,jf.sh-jc+2,base+'|'+variant);ctx.drawImage(legs,-ja,waist-2*jscale,jw,(jf.sh-jc+2)*jscale);
          ctx.drawImage(source,sx,sy,sw,cut,upperX+height*.018*contact,waist-upperH+height*.018,w,upperH);
          ctx.restore();return;
        }
      }
    }
    const low=direction==='lowPunch'||direction==='sweep',sweep=direction==='sweep',rise=direction==='uppercut';
    const crouch=low?(sweep?.22+.065*contact:.20+.025*contact):rise?.22*(1-Math.sin(Math.PI*Math.min(1,progress))):0;
    const tuck=direction==='airPunch'?.16+.035*contact:direction==='airKick'?.085:0;
    const dip=height*(crouch+tuck),lean=height*(sweep?-.055:low?.023*contact:rise?.035*contact:direction==='airKick'?-.025:.03);
    const hip=y+h*.56,bottom=y+h;
    // Pixel-space strip mesh: rigid translation of the upper body;
    // articulated lower body with a smooth bend and a fixed lower anchor.
    if(!directionalCanvas)directionalCanvas=document.createElement('canvas');
    const c=directionalCanvas,pad=Math.ceil(sw*.20),cpad=Math.ceil(sh*(rise?.29:.15));
    if(c.width!==sw+pad*2||c.height!==sh+cpad){c.width=sw+pad*2;c.height=sh+cpad;}
    const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.imageSmoothingEnabled=true;
    const d=Math.min(sh*.38,dip/h*sh),dx=lean/w*sw;
    const knee=t=>Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.53)/.47)));
    const map=t=>t<=.54?t*sh+d:(t*sh+d*(1-(t-.54)/.46));
    const step=Math.max(2,Math.ceil(sh/38));
    for(let i=0;i<sh;i+=step){
      const j=Math.min(sh,i+step),t=i/sh,u=j/sh,shift=dx*(1-Math.max(0,(t-.54)/.46))+knee(t)*sw*(sweep?.045:.032);
      const a=map(t),b=map(u);
      if(b>a)g.drawImage(source,sx,sy+i,sw,j-i,pad+shift,a,sw,b-a+.32);
    }
    let output=c;
    if((sweep||rise)&&contact>0){
      // Lower the extended forward limb through a smooth column warp. The
      // head and torso stay in their original pixels; only the area beyond
      // the torso's centreline is displaced toward the floor.
      if(!directionalSweepCanvas)directionalSweepCanvas=document.createElement('canvas');
      const o=directionalSweepCanvas;if(o.width!==c.width||o.height!==c.height){o.width=c.width;o.height=c.height;}
      const og=o.getContext('2d');og.clearRect(0,0,o.width,o.height);
      const center=fr.coreAnchor!=null?(fr.coreAnchor-fr.sx):sw*.43;
      const start=pad+center+sw*(rise?.09:.14),span=Math.max(1,sw*(rise?.35:.44));
      const cols=Math.max(2,Math.ceil(c.width/42));
      for(let i=0;i<c.width;i+=cols){
        const j=Math.min(c.width,i+cols),t=Math.max(0,Math.min(1,((i+j)*.5-start)/span)),drop=sh*(rise?-.25:.30)*contact*t*t*(3-2*t);
        // The shift tapers into the planted foot area so the floor is stable.
        const split=Math.floor(sh*.72);
        if(rise){
          const yOffset=cpad;
          // For the arm rising above the original top we preserve the full
          // pixels by using the top padding and re-anchor the final image.
          const armEnd=Math.round(sh*.45),hips=Math.round(sh*.63);
          og.drawImage(c,i,0,j-i,armEnd,i,yOffset+drop,j-i,armEnd);
          og.drawImage(c,i,armEnd,j-i,hips-armEnd,i,armEnd+yOffset+drop,j-i,hips-armEnd-drop+.15);
          og.drawImage(c,i,hips,j-i,sh-hips,i,hips+yOffset,j-i,sh-hips);
        }else{
          og.drawImage(c,i,0,j-i,split,i,drop,j-i,split);
          if(sh-split>drop)og.drawImage(c,i,split,j-i,sh-split,i,split+drop,j-i,sh-split-drop+.3);
        }
      }
      output=o;
    }
    ctx.save();
    if(rise)ctx.rotate(-.065*contact);
    if(direction==='airKick')ctx.rotate(-.06*contact);
    if(direction==='airPunch')ctx.rotate(.035*contact);
    ctx.drawImage(output,x-pad*w/sw,y-(rise&&output!==c?cpad*h/sh:0),(sw+pad*2)*w/sw,(sh+cpad)*h/sh);ctx.restore();
  }
  function costumePreview(def,armour,variant,x,y,w,h){
    const pref=armour?'SPRITE_ARMOUR':'SPRITE_SPORT',id=def.id;
    const keys=[pref+'_FLUID_LOCO:'+id,pref+'_PILOT:'+id,pref+':'+id];
    let key,sheet;for(const k of keys){if(assetData[k]&&(sheet=getCleanSprite(k))){key=k;break;}}
    if(!sheet){const art=getFrontCard(id);if(art)drawCoverRect(art,x,y,w,h);return false;}
    const pr=profileFor(key),geo=geometryFor(sheet,pr),pose=pr.idle,fr=geo.rows[pose[0]]?.[pose[1]];
    if(!fr)return false;
    const scale=Math.min(w/fr.sw,h/fr.sh),dw=fr.sw*scale,dh=fr.sh*scale;
    renderCostumeFrame(sheet,key,fr,variant,'idle',pr.referenceHeight||geo.refHeight,fr.sh-fr.softBottom,x+(w-dw)/2,y+h-dh,dw,dh);
    return true;
  }

  let attractActive=false,titleIdle=0,attractTime=0,demoState=null,entranceRemaining=0,entranceTotal=0,pauseGuide=false;
  let ceremonyStart=0;
  let resultCountdown=0,lastRoundWinner=null,resultHeading='',resultDetail='',runCompleted=false,runSummary=false;
  let hallTab=0,hallCursor=0,hallFace='front',hallRecordPage=0,jukeCursor=0,jukePaused=false;
  const TRACK_NAMES={"title_overdrive":"Glorious Overdrive","title_glorious": "Glorious Rise", "arena_neon": "Neon Tiger", "arena_prism": "Prismatic Rush", "arena_steel": "Chromium Clash", "arena_celestial": "Celestial Circuit", "arena_storm": "Thunder Temple", "arena_wild": "Wildfire Groove", "boss_phantasm": "Phantasm Protocol", "champion": "Crown of Glory", "menu": "Tournament Menu", "arena_a": "Arena A", "arena_b": "Arena B", "boss": "Final Boss"};
  let run=emptyRun();
  // GLORIOUS 6.0: exhibition rules, practice coaching and per-match telemetry.
  const cup={firstTo:2,seconds:60,count:5,pool:'CONTENDERS',arena:'HOME ARENAS'};
  const CUP_RULES=[['firstTo','ROUNDS TO WIN',[1,2,3]],['seconds','ROUND SECONDS',[30,60,90]],['count','OPPONENTS',[3,5,10]],['pool','OPPONENT POOL',['CONTENDERS','ALL UNLOCKED']],['arena','ARENA RULE',['HOME ARENAS','RANDOM UNLOCKED','CHOOSE ONE']]];
  let customIdx=0,cupFixedStage=null,continueTime=0,continueIdx=0;
  function cupChange(i,dir=1){if(i===5){openSelect('custom');return;}const rule=CUP_RULES[i];if(!rule)return;const [key,,values]=rule;cup[key]=values[(values.indexOf(cup[key])+dir+values.length)%values.length];playSFX('tick');}
  function cupStage(){return cup.arena==='CHOOSE ONE'&&cupFixedStage!==null?cupFixedStage:cup.arena==='RANDOM UNLOCKED'?randomize(unlockedStages())[0].i:findStageIdxForFighter(p2Def);}
  function roundTarget(){return gameType==='survival'?1:gameType==='custom'?cup.firstTo:2;}
  function roundLabel(){return roundNum===3&&(gameType!=='custom'||cup.firstTo===2)?'TIEBREAKER':roundNum===5?'FINAL ROUND':'ROUND '+roundNum;}
  const emptyMatchStats=()=>({attempts:0,hits:0,damage:0,blocks:0,parries:0,specials:0,combo:0});
  let matchStats=[emptyMatchStats(),emptyMatchStats()],practiceHistory=[],practiceHeld={},guideStep=-1,guideStartX=0,guideBaseline=null,guideFlash=0,parryClock=0;
  const LESSONS=[
    ['MOVE','Walk towards the opponent and back.','move'],
    ['JUMP','Jump to practise airborne movement.','jump'],
    ['PUNCH','Land a standing, crouching or jumping punch.','punch'],
    ['KICK','Land a standing kick, low sweep or flying kick.','kick'],
    ['GUARD','Hold block high, down + block low, or block in the air.','block'],
    ['PARRY','Release guard, then block just before the dummy punches.','parry'],
    ['SPECIAL','Land a special attack. Special moves spend energy.','special'],
    ['COMBO','Chain punch, kick and special before the opponent recovers.','combo'],
    ['DIVINE ARMOUR','Land eight unguarded hits to trigger the armour transformation.','armour']
  ];
  function resetMatchStats(){matchStats=[emptyMatchStats(),emptyMatchStats()];practiceHistory=[];practiceHeld={};}
  function statOf(f){return f===p1?matchStats[0]:f===p2?matchStats[1]:null;}
  function practiceLog(label){if(gameType!=='training')return;practiceHistory.push(label);if(practiceHistory.length>8)practiceHistory.shift();}
  function startGuide(){guideStep=0;guideStartX=p1.x;guideBaseline={...matchStats[0]};guideFlash=0;trainingDummy='PASSIVE';parryClock=0;}
  function nextLesson(){if(guideStep<0||guideStep>=LESSONS.length)return;guideStep++;guideStartX=p1.x;guideBaseline={...matchStats[0]};guideFlash=1.1;parryClock=0;trainingDummy=guideStep===5?'PARRY PRACTICE':'PASSIVE';}
  function guideEvent(event){if(gameType==='training'&&guideStep>=0&&guideStep<LESSONS.length&&LESSONS[guideStep][2]===event)nextLesson();}
  function coachUpdate(dt){if(gameType!=='training')return;guideFlash=Math.max(0,guideFlash-dt);if(guideStep===0&&Math.abs(p1.x-guideStartX)>80)guideEvent('move');if(guideStep===7&&p1.combo>=3)guideEvent('combo');if(guideStep===8&&(p1.armored||p1.transformTimer>0||p1.transformPending))guideEvent('armour');}
  function practiceInput(input){for(const k of ['left','right','jump','crouch','block','punch','kick','special1','special2','special3']){if(input[k]&&!practiceHeld[k])practiceLog(k.toUpperCase());practiceHeld[k]=!!input[k];}}
  function dummyInput(dt){if(trainingDummy==='LOW GUARD')return {block:true,crouch:true};if(trainingDummy==='GUARD')return {block:true};if(trainingDummy!=='PARRY PRACTICE')return {};parryClock+=dt;const gap=Math.abs(p1.x-p2.x);if(gap>moveFor(p2,'punch').reach*.88)return {left:p1.x<p2.x,right:p1.x>p2.x};if(parryClock>=1.9&&!p2.attack){parryClock=0;return {punch:true};}return {};}
  function randomFighter(){const choices=eligibleSelection().filter(i=>i!==selectIdx);if(choices.length)selectCursor(randomize(choices)[0]);playSFX('tick');}
  function randomArena(){const list=unlockedStages().map((_,i)=>i).filter(i=>i!==stageCursor);if(list.length)stageCursor=randomize(list)[0];playSFX('tick');}
  function openContinue(){continueTime=12;continueIdx=0;screen='continue';stopAudioSequence();clearFightAudio();startMusic('select');syncTouchOverlay();}
  function continueAction(i){if(i===1){completeRun(false);return;}run.continues++;roundNum=1;p1Wins=p2Wins=0;resetMatchStats();enterVersus();}
  let fpsSamples=[];
  function sampleCombatFPS(dt){if(screen!=='fight'||paused||attractActive||document.hidden||dt<=0||dt>1)return;fpsSamples.push(dt);if(fpsSamples.length>240)fpsSamples.shift();}
  function recommendedQuality(){if(fpsSamples.length<90)return null;const fps=fpsSamples.length/fpsSamples.reduce((a,b)=>a+b,0),quality=fps<47?'CLASSIC':fps>=57&&settings.graphicsQuality==='CINEMATIC'?'CINEMATIC':'ENHANCED';return {fps:Math.round(fps),quality};}
  function applyRecommended(){const r=recommendedQuality();if(r){settings.graphicsQuality=r.quality;saveSettings();playSFX('confirm');}}

  function emptyRun(){return {wins:0,losses:0,elapsed:0,bestCombo:0,rounds:0,carryHp:1,perfects:0,continues:0,difficulty:settings.difficulty,start:Date.now()};}
  function saveProfile(){try{localStorage.setItem('glorious_championship_v1',JSON.stringify(profile));}catch(e){}}
  let saveNotice='';
  function exportProgress(){
    try{const data={format:'GLORIOUS_CHAMPIONSHIP',version:1,profile,bosses:unlockedBosses};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download='GLORIOUS-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);saveNotice='SAVE EXPORTED';
    }catch(e){saveNotice='SAVE EXPORT FAILED';}
  }
  function mergeProgress(data){
    if(!data||data.format!=='GLORIOUS_CHAMPIONSHIP'||data.version!==1||!data.profile||typeof data.profile!=='object')return false;
    const incoming=data.profile,number=n=>Number.isFinite(n)&&n>=0?Math.min(1e8,Math.floor(n)):0;
    for(const k of ['matches','wins','rounds','perfects','bestCombo','survival','rush','longestStreak','localMatches'])profile[k]=Math.max(number(profile[k]),number(incoming[k]));
    for(const f of ALL_FIGHTERS){for(const k of ['champions','hardChampions'])if(incoming[k]?.[f.id]===true)profile[k][f.id]=true;
      const local=incoming.localFighters?.[f.id];if(local&&typeof local==='object'){const old=profile.localFighters[f.id]||{};profile.localFighters[f.id]={plays:Math.max(number(old.plays),number(local.plays)),wins:Math.max(number(old.wins),number(local.wins))};}
      const stats=incoming.fighters?.[f.id];if(stats&&typeof stats==='object'){const old=profile.fighters[f.id]||{};profile.fighters[f.id]={wins:Math.max(number(old.wins),number(stats.wins)),losses:Math.max(number(old.losses),number(stats.losses))};}
      for(const difficulty of DIFFICULTIES){const k=f.id+':'+difficulty,v=incoming.timeRecords?.[k];if(Number.isFinite(v)&&v>0&&v<1e8&&(!profile.timeRecords[k]||v<profile.timeRecords[k]))profile.timeRecords[k]=v;}
    }
    for(const a of ACHIEVEMENTS)if(incoming.achievement?.[a.id]===true)profile.achievement[a.id]=true;
    for(const b of BOSSES)if(data.bosses?.[b.id]===true)unlockBoss(b.id);
    saveProfile();return true;
  }
  function importProgress(){
    const el=document.createElement('input');el.type='file';el.accept='.json,application/json';
    el.onchange=async()=>{try{const file=el.files?.[0];if(!file||file.size>1000000)throw Error('size');if(!mergeProgress(JSON.parse(await file.text())))throw Error('format');saveNotice='PROGRESS MERGED';}catch(e){saveNotice='INVALID SAVE FILE';}};
    el.click();
  }
  function reward(id){if(profile.achievement[id])return false;profile.achievement[id]=true;saveProfile();return true;}
  function timeFormat(seconds){seconds=Math.max(0,Math.floor(seconds||0));return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
  function unlockedStages(){return STAGES.map((st,i)=>({st,i})).filter(({st})=>(!st.bossId||unlockedBosses[st.bossId])&&(!st.require||profile.achievement[st.require]));}
  function needsOpponent(){return ['versus','quick','training'].includes(gameType);}
  function modeName(){return MODES.find(m=>m.id===gameType)?.label||'TOURNAMENT';}
  function modeAvailable(id){return id!=='bossrush'||BOSSES.some(b=>unlockedBosses[b.id]);}
  function openModes(){stopAudioSequence();clearFightAudio();screen='modes';startMusic('select');syncTouchOverlay();}
  function chooseMode(i){const mode=MODES[i];if(!mode||!modeAvailable(mode.id))return;modeIdx=i;gameType=mode.id;if(mode.id==='custom'){customIdx=0;screen='custom_setup';playSFX('confirm');}else openSelect(mode.id);}
  function openStageSelect(){
    const available=unlockedStages();stageIdx=findStageIdxForFighter(p2Def);
    stageCursor=Math.max(0,available.findIndex(o=>o.i===stageIdx));stageIdx=available[stageCursor].i;
    screen='stage_select';startMusic('select');syncTouchOverlay();
  }
  function selectStage(i){const available=unlockedStages();if(!available[i])return;stageCursor=i;stageIdx=available[i].i;playSFX('confirm');if(gameType==='custom')cupFixedStage=stageIdx;startMatch(true);}
  function toggleExhibition(){
    if(!['training','quick','versus'].includes(gameType))return;
    if(selectionPlayer===2){if(profile.champions[p2Def.id])cosmeticP2=!cosmeticP2;}
    else if(profile.champions[p1Def.id])cosmeticP1=!cosmeticP1;
  }
  function randomize(array){const out=array.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
  function startMatch(keepStage=false){
    paused=false;resetMatchStats();guideStep=gameType==='training'?-2:-1;run=emptyRun();runCompleted=false;runSummary=false;resultCountdown=0;ladderIdx=0;roundNum=1;p1Wins=0;p2Wins=0;
    if(gameType==='tournament'||gameType==='time'){
      const offset=PLAYABLE_ROSTER.findIndex(f=>f.id===p1Def.id);
      const normal=offset>=0?[...PLAYABLE_ROSTER.slice(offset+1),...PLAYABLE_ROSTER.slice(0,offset)]:PLAYABLE_ROSTER.slice();
      tournamentOpponents=[...normal,...BOSSES.filter(f=>f.id!==p1Def.id)];
    }else if(gameType==='bossrush'){
      tournamentOpponents=BOSSES.filter(f=>unlockedBosses[f.id]&&f.id!==p1Def.id);
      if(!tournamentOpponents.length)tournamentOpponents=BOSSES.filter(f=>unlockedBosses[f.id]);
      if(!tournamentOpponents.length){openModes();return;}
    }else if(gameType==='custom'){
      const pool=[...PLAYABLE_ROSTER,...(cup.pool==='ALL UNLOCKED'?BOSSES.filter(f=>unlockedBosses[f.id]):[])].filter(f=>f.id!==p1Def.id);tournamentOpponents=randomize(pool).slice(0,cup.count);
    }else if(gameType==='survival'){
      tournamentOpponents=randomize([...PLAYABLE_ROSTER,...BOSSES.filter(f=>unlockedBosses[f.id])].filter(f=>f!==p1Def));
    }else tournamentOpponents=[p2Def];
    p2Def=tournamentOpponents[0]||p2Def;
    if(!keepStage)stageIdx=gameType==='custom'?cupStage():findStageIdxForFighter(p2Def);
    enterVersus();
  }
  function nextOpponent(){
    ladderIdx++;roundNum=1;p1Wins=0;p2Wins=0;
    if(gameType==='survival'&&ladderIdx>=tournamentOpponents.length){
      tournamentOpponents.push(...randomize([...PLAYABLE_ROSTER,...BOSSES.filter(f=>unlockedBosses[f.id])].filter(f=>f!==p1Def)));
    }
    if(ladderIdx<tournamentOpponents.length){resetMatchStats();p2Def=tournamentOpponents[ladderIdx];stageIdx=gameType==='custom'?cupStage():findStageIdxForFighter(p2Def);enterVersus();}
    else completeRun(true);
  }
  function trackMatch(winner){
    if(attractActive||['training','custom'].includes(gameType))return;
    if(gameMode==='local'){profile.localMatches=(profile.localMatches||0)+1;for(const [def,won] of [[p1Def,winner==='p1'],[p2Def,winner==='p2']]){const rec=profile.localFighters[def.id]||(profile.localFighters[def.id]={plays:0,wins:0});rec.plays++;if(won)rec.wins++;}saveProfile();return;}
    profile.matches++;const stats=profile.fighters[p1Def.id]||(profile.fighters[p1Def.id]={wins:0,losses:0});
    if(winner==='p1'){profile.wins++;stats.wins++;profile.winStreak=(profile.winStreak||0)+1;profile.longestStreak=Math.max(profile.longestStreak||0,profile.winStreak);reward('first_win');}else{stats.losses++;profile.winStreak=0;}
    profile.bestCombo=Math.max(profile.bestCombo||0,run.bestCombo);if(run.bestCombo>=3)reward('combo_three');
    saveProfile();
  }
  function completeRun(won){
    runCompleted=won;runSummary=true;matchWinner=won?p1Def:p2Def;resultIdx=0;paused=false;
    if(won&&['tournament','time'].includes(gameType)){
      profile.champions[p1Def.id]=true;if(run.difficulty==='HARD'&&!run.continues)profile.hardChampions[p1Def.id]=true;reward('champion');
      if(gameType==='time'){const k=p1Def.id+':'+run.difficulty,old=profile.timeRecords[k];if(!old||run.elapsed<old)profile.timeRecords[k]=run.elapsed;reward('time_record');}
      resultHeading='GLORIOUS CHAMPION';resultDetail=p1Def.name+' · '+run.wins+' opponents defeated';screen='ending';ceremonyStart=uiNow();endingChoice=0;
      startMusic('ending');
    }else{
      if(gameType==='survival'){profile.survival=Math.max(profile.survival||0,run.wins);if(run.wins>=5)reward('survivor');resultHeading='SURVIVAL COMPLETE';resultDetail=run.wins+' opponents defeated';}
      else if(gameType==='bossrush'){profile.rush=Math.max(profile.rush||0,run.wins);if(won)reward('rush');resultHeading=won?'BOSS RUSH COMPLETE':'BOSS RUSH ENDED';resultDetail=run.wins+' bosses defeated';}
      else if(gameType==='custom'){resultHeading=won?'CUSTOM CUP WON':'CUSTOM CUP ENDED';resultDetail=run.wins+' opponents defeated · UNRANKED';}
      else if(gameType==='tournament'||gameType==='time'){resultHeading='TOURNAMENT ENDED';resultDetail=run.wins+' opponents defeated';}
      else{resultHeading='MATCH COMPLETE';resultDetail=(matchWinner?.name||'WINNER')+' WINS THE MATCH';}
      screen='local_result';startMusic(won&&gameMode!=='local'?'ending':'select');
    }
    saveProfile();syncTouchOverlay();
  }
  function finishRound(){
    if(!roundEnded||screen!=='fight')return;
    if(attractActive){stopAttract();return;}
    const winner=lastRoundWinner;
    if(winner==='draw'){startRound();return;}
    const target=roundTarget();
    if(p1Wins<target&&p2Wins<target){roundNum++;startRound();return;}
    if(gameMode==='local'){trackMatch(p1Wins>=target?'p1':'p2');matchWinner=p1Wins>=target?p1Def:p2Def;resultHeading='MATCH COMPLETE';resultDetail=matchWinner.name+' WINS THE MATCH';runSummary=false;resultIdx=0;screen='local_result';startMusic('select');syncTouchOverlay();return;}
    const won=p1Wins>=target;
    trackMatch(won?'p1':'p2');
    if(won){
      run.wins++;
      if(['tournament','time','bossrush'].includes(gameType)&&p2Def.isBoss){unlockBoss(p2Def.id);if(BOSSES.every(b=>unlockedBosses[b.id]))reward('boss_master');}
      if(gameType==='survival'){run.carryHp=Math.min(1,p1.hp/p1.maxHp+.25);profile.survival=Math.max(profile.survival||0,run.wins);if(run.wins>=5)reward('survivor');saveProfile();}
      if(['tournament','time','survival','bossrush','custom'].includes(gameType)){nextOpponent();return;}
    }else{run.losses++;if(gameType==='tournament'&&run.continues<2){openContinue();return;}}
    completeRun(won);
  }
  function resultAction(i){if(i===0)startMatch(needsOpponent()||(gameType==='custom'&&cup.arena==='CHOOSE ONE'));else if(i===1)openSelect(gameType);else returnToTitle();}
  function resetPractice(){
    if(gameType!=='training')return;paused=false;resetMatchStats();guideStep=-1;trainingDummy='PASSIVE';startRound();
  }
  function pauseChoices(){return gameType==='training'?['RESUME','DUMMY: '+trainingDummy,'RESET POSITION',guideStep<0||guideStep>=LESSONS.length?'START GUIDED LESSONS':'NEXT GUIDED LESSON','MOVE LIST','QUIT TO TITLE']:['RESUME','MOVE LIST','QUIT TO TITLE'];}
  function togglePause(){
    if(!['fight','vs'].includes(screen))return;
    if(attractActive){stopAttract();return;}if(pauseGuide){pauseGuide=false;return;}
    if(roundEnded&&!paused&&screen==='fight')return;
    paused=!paused;pauseIdx=0;pauseGuide=false;if(!paused){releasePadRecovery();clearFightEdges();}
    if(paused){pauseFrom=screen;stopAudioSequence();clearFightAudio();musicPlayer?.pause();if(screen==='fight'){roundIntroRemaining=0;finishEntrance();}}
    else syncMusic();
    syncTouchOverlay();
  }
  function pauseAction(i){
    if(i===0){togglePause();return;}
    if(gameType==='training'&&i===1){trainingDummy=['PASSIVE','GUARD','LOW GUARD','PARRY PRACTICE','CPU'][(['PASSIVE','GUARD','LOW GUARD','PARRY PRACTICE','CPU'].indexOf(trainingDummy)+1)%5];playSFX('tick');return;}
    if(gameType==='training'&&i===2){resetPractice();return;}
    if(gameType==='training'&&i===3){if(guideStep<0||guideStep>=LESSONS.length)startGuide();else nextLesson();togglePause();return;}
    if(pauseChoices()[i]==='MOVE LIST'){pauseGuide=true;return;}
    returnToTitle();
  }
  function openHall(){screen='hall';hallTab=0;hallCursor=0;hallFace='front';hallRecordPage=0;jukePaused=false;stopAudioSequence();clearFightAudio();startMusic('select');}
  function setHallTab(i){if(hallTab===2){jukePaused=false;startMusic('select');}hallTab=(i+4)%4;playSFX('tick');if(hallTab===2){jukePaused=false;playTrack(jukeCursor);}}
  function hallList(){return eligibleSelection().map(i=>ALL_FIGHTERS[i]);}
  function galleryFighter(){const list=hallList();return list[Math.max(0,Math.min(list.length-1,hallCursor))];}
  function playTrack(i){
    const keys=Object.keys(TRACK_NAMES).filter(k=>SOUNDTRACK[k]);if(!keys.length)return;
    jukeCursor=(i+keys.length)%keys.length;
    const k=keys[jukeCursor];if(!musicPlayer&&!createWebMusic())return;
    if(currentMusic!==k){currentMusic=k;musicPlayer.pause();musicPlayer.src=SOUNDTRACK[k];musicPlayer.currentTime=0;}
    jukePaused=false;syncMusic();
  }
  function toggleJuke(){if(!musicPlayer)return;jukePaused=!jukePaused;if(jukePaused)musicPlayer.pause();else syncMusic();}

  const touchState = {}, touchJust={},webPointers=new Map();
  function setWebTouch(act,held){
    if(held&&!touchState[act]){
      touchJust[act]=true;
      if(act==='left'||act==='right')triggerDoubleTap(p1,act==='left'?-1:1);
    }
    touchState[act]=held;
    document.querySelector('.touch-btn[data-tact="'+act+'"]')?.classList.toggle('held',held);
  }
  function clearWebTouch(){
    webPointers.clear();for(const k of Object.keys(touchState))setWebTouch(k,false);
    for(const k of Object.keys(touchJust))delete touchJust[k];
  }
  function releaseWebPointer(id){
    const old=webPointers.get(id);if(!old)return;
    webPointers.delete(id);
    if(![...webPointers.values()].includes(old))setWebTouch(old,false);
  }
  document.querySelectorAll('.touch-btn').forEach(btn=>{
    const act=btn.getAttribute('data-tact');
    btn.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();ensureAudio();
      try{btn.setPointerCapture(e.pointerId);}catch(err){}
      releaseWebPointer(e.pointerId);webPointers.set(e.pointerId,act);setWebTouch(act,true);
    });
    const release=e=>{e.preventDefault();releaseWebPointer(e.pointerId);};
    btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release);
  });
  window.addEventListener('pointerup',e=>releaseWebPointer(e.pointerId));
  window.addEventListener('pointercancel',e=>releaseWebPointer(e.pointerId));
  document.getElementById('mobile-pause')?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();clearWebTouch();ensureAudio();togglePause();});
  document.addEventListener('visibilitychange',()=>{
    clearWebTouch();
    if(document.hidden){if(attractActive)stopAttract();else if((screen==='fight'||screen==='vs')&&!paused&&!roundEnded)togglePause();musicPlayer?.pause();}
    else{lastTime=performance.now();syncMusic();}
  });
  window.addEventListener('pagehide',()=>{clearWebTouch();musicPlayer?.pause();});
  window.addEventListener('blur',clearWebTouch);

  function makeFighter(def, x, facing) {
    const style=fighterStyle(def),maxHp=Math.round(100*style.health*(def.isBoss?1.07:1));
    return {
      def,style,x,y:GROUND_Y,vy:0,onGround:true,facing,palette:0,hp:maxHp,maxHp,hpTrail:maxHp,hpSeen:maxHp,hpTrailHold:0,
      hitsDealt:0,armored:false,cosmeticArmour:false,armourTime:0,transformTimer:0,transformPending:false,flashTimer:0,armourFlashTimer:0,
      damageTaken:0,combo:0,bestCombo:0,comboWindow:0,chainCount:0,repeatCount:0,repeatWindow:0,lastMove:'',counterReady:0,guardAge:10,totalHits:0,message:'',messageTime:0,
      state: 'idle', specialType: 0, koTime: 0, victoryTime:0, gaitDistance:0,guardBlend:0,crouchBlend:0,landingTime:0,walkDir:facing,prevSimX:x,prevSimY:GROUND_Y,
      dashTimer: 0, dashDir: 0,
      attackCooldown:0, attack:null, animT:0, aiTimer:.35, aiGuard:0, aiDir:0, aiChoice:null, blocking:false,moving:false,guard:100,energy:100,guardBreak:0,hitStun:0,queuedMove:null,queuedJump:false,queueTime:0,guardStance:null,airAttacks:0,airVX:0,downTime:0,downDuration:0,aiCrouch:false,aiJump:false,tapDir:0,tapTime:0,crouching:false
    };
  }
  let p1,p2;

  const keys = {}, justPressed = {};
  const P2_KEYS={left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',crouch:'ArrowDown',punch:'Digit1',kick:'Digit2',block:'Digit3',special1:'Digit4',special2:'Digit5',special3:'Digit6'};
  let padStates=[{},{}], padSlots=[null,null], padPrevious={};
  let previousPadCount=-1,padRecovery=[null,null],padIdentity=[null,null],padRecoveryNotice=false;
  function releasePadRecovery(){padRecovery=[null,null];padRecoveryNotice=false;}
  function assignPads(pads){
    const active=['vs','fight'].includes(screen)&&!attractActive&&(!roundEnded||screen==='vs');
    if(!active)releasePadRecovery();
    for(let slot=0;slot<2;slot++){
      const old=padSlots[slot];if(old!==null&&!pads.some(p=>p.index===old)){
        if(active&&(slot===0||gameMode==='local')){padRecovery[slot]={index:old,id:padIdentity[slot]};padRecoveryNotice=true;if(!paused)togglePause();for(const k of Object.keys(keys))delete keys[k];clearFightEdges();}
        padSlots[slot]=null;
      }
    }
    for(let slot=0;slot<2;slot++){const lost=padRecovery[slot];if(!lost)continue;const free=pads.filter(p=>!padSlots.includes(p.index)),gp=free.find(p=>p.index===lost.index)||free.find(p=>lost.id&&p.id===lost.id)||(padRecovery.filter(Boolean).length===1?free[0]:null);if(gp){padSlots[slot]=gp.index;padIdentity[slot]=gp.id||null;padRecovery[slot]=null;padPrevious[gp.index]={buttons:Array.from(gp.buttons||[],b=>!!(b&&(b.pressed||b.value>.55))),x:Math.abs(gp.axes?.[0]||0)>.5?Math.sign(gp.axes[0]):0,y:Math.abs(gp.axes?.[1]||0)>.5?Math.sign(gp.axes[1]):0};}}
    for(const gp of pads)if(!padSlots.includes(gp.index)){const slot=padSlots.findIndex((v,i)=>v===null&&!padRecovery[i]);if(slot>=0){padSlots[slot]=gp.index;padIdentity[slot]=gp.id||null;}}
  }

  function setPadBadge(count){
    if(count===previousPadCount)return;previousPadCount=count;
    const b=document.getElementById('pad-badge');if(!b)return;
    b.textContent=count?count+' PAD'+(count===1?'':'S')+' READY':'PAD: DISCONNECTED';
    b.className=count?'hud-pill connected':'hud-pill';
  }
  function triggerDoubleTap(f,dir){
    if(paused||roundEnded||roundIntroRemaining>0||!f.onGround||f.crouching||f.state!=='idle'||f.hitStun>0||f.blocking||f.transformTimer>0)return;
    const now=performance.now();
    if(f.tapDir===dir&&now-f.tapTime<280){f.dashDir=dir;f.dashTimer=.18;playSFX('dash');f.tapDir=0;}
    else{f.tapDir=dir;f.tapTime=now;}
  }
  function pollGamepad(){
    padStates=[{},{}];
    if(!navigator.getGamepads){setPadBadge(0);return;}
    const pads=Array.from(navigator.getGamepads()||[]).filter(p=>p&&p.connected!==false);
    const present=new Set(pads.map(p=>p.index));
    assignPads(pads);
    for(const key of Object.keys(padPrevious))if(!present.has(Number(key)))delete padPrevious[key];
    const padChanged=previousPadCount!==pads.length;setPadBadge(pads.length);if(padChanged&&WEB_TOUCH)syncTouchOverlay();
    const menuOwner=gameMode==='local'&&screen==='select'&&selectionPlayer===2&&padSlots[1]!==null?1:0;
    for(let slot=0;slot<2;slot++){
      const gp=pads.find(p=>p.index===padSlots[slot]);if(!gp)continue;
      const old=padPrevious[gp.index]||{buttons:[],x:0,y:0};
      const buttons=Array.from(gp.buttons||[],b=>!!(b&&(b.pressed||b.value>.55))), just=buttons.map((v,i)=>v&&!old.buttons[i]);
      const x=gp.axes?.[0]||0,y=gp.axes?.[1]||0,ax=x<-.5?-1:x>.5?1:0,ay=y<-.5?-1:y>.5?1:0;
      padPrevious[gp.index]={buttons,x:ax,y:ay};
      if(screen==='studio_intro'){if(slot===0&&(just[0]||just[1]||just[9])){ensureAudio();finishStudioIntro();return;}continue;}
      if(slot===0&&screen==='map_screen'&&waitingBind&&['CONTROLLER','IPHONE_PAD'].includes(activeMapMode)){
        const i=just.findIndex(Boolean);if(i>=0){if(i===9){waitingBind=false;continue;}const map=activeMapMode==='CONTROLLER'?settings.padMap:settings.iphonePadMap,act=MAP_ACTIONS[mapRowIdx],dup=MAP_ACTIONS.find(k=>k!==act&&map[k]===i);if(dup)map[dup]=map[act];map[act]=i;saveSettings();waitingBind=false;playSFX('confirm');}
        continue;
      }
      const pm=slot===0?(settings.controlInterface==='IPHONE CONTROLLER'?settings.iphonePadMap:settings.padMap):DEFAULT_CONTROLS.padMap;
      const free=i=>!Object.values(pm).includes(i);
      padStates[slot]={left:buttons[pm.left]||x<-.28,right:buttons[pm.right]||x>.28,jump:just[pm.jump]||(free(0)&&just[0])||(ay===-1&&old.y!==-1),crouch:buttons[pm.crouch]||y>.42,
        punch:just[pm.punch],kick:just[pm.kick]||(pm.kick===3&&free(1)&&just[1]),block:buttons[pm.block],special1:just[pm.special1],special2:just[pm.special2],special3:just[pm.special3]};
      if(attractActive&&(just.some(Boolean)||ax!==old.x||ay!==old.y)){stopAttract();return;}
      if(screen==='title'&&(just.some(Boolean)||ax!==old.x||ay!==old.y))titleIdle=0;
      const dx=(just[14]?-1:just[15]?1:0)||(ax&&ax!==old.x?ax:0),dy=(just[12]?-1:just[13]?1:0)||(ay&&ay!==old.y?ay:0);
      if(paused&&(slot===0||gameMode==='local')){if(just[9]||just[1])togglePause();else if(dx||dy||just[0])handleMenuNav(dx,dy,!!just[0],false);continue;}
      if((screen==='fight'||screen==='vs')&&(slot===0||gameMode==='local')){
        if(just[9]){togglePause();return;}if(screen==='vs')continue;
        if(just[pm.left]||(ax===-1&&old.x!==-1))triggerDoubleTap(slot===0?p1:p2,-1);
        if(just[pm.right]||(ax===1&&old.x!==1))triggerDoubleTap(slot===0?p1:p2,1);
        if(just.some(Boolean))ensureAudio();
      }else if(screen!=='vs'&&screen!=='fight'&&slot===menuOwner){
        if(screen==='select'&&just[4]){randomFighter();continue;}
        if(screen==='stage_select'&&just[3]){randomArena();continue;}
        if(screen==='options'&&just[3]){applyRecommended();continue;}
        if(screen==='select'&&just[2]){changeColourway();continue;}
        if(screen==='select'&&just[5]){changeColourway(2);continue;}
        if(screen==='select'&&just[3]){toggleExhibition();continue;}
        if(screen==='stage_select'&&(just[4]||just[5])){changeStagePage(just[4]?-1:1);continue;}
        if(screen==='hall'&&just[2]&&hallTab===0){galleryVoice();continue;}
        if(screen==='hall'&&(just[4]||just[5])){setHallTab(hallTab+(just[4]?-1:1));continue;}
        const confirm=!!(just[0]||just[9]),back=!!just[1];
        if(dx||dy||confirm||back){ensureAudio();handleMenuNav(dx,dy,confirm,back);}
      }
    }
  }

  function eligibleSelection(){return ALL_FIGHTERS.map((f,i)=>({f,i})).filter(o=>!o.f.isBoss||unlockedBosses[o.f.id]).map(o=>o.i);}
  function selectCursor(i){
    if(!eligibleSelection().includes(i))return;
    selectIdx=i;
    if(needsOpponent()&&selectionPlayer===2){if(p2Def!==ALL_FIGHTERS[i])cosmeticP2=false;p2Def=ALL_FIGHTERS[i];if(p2Def.id===p1Def.id&&palette2===palette1)palette2=(palette1+1)%3;}
    else{if(p1Def!==ALL_FIGHTERS[i])cosmeticP1=false;p1Def=ALL_FIGHTERS[i];}
  }
  function chooseFighter(i){
    if(!eligibleSelection().includes(i))return;
    if(i!==selectIdx)selectCursor(i);playSFX('confirm');
    if(needsOpponent()&&selectionPlayer===1){
      p1SelectIdx=i;selectionPlayer=2;selectCursor(eligibleSelection().find(x=>x!==i)??i);
      announceSequence(['ann:name_'+p1Def.id,'v:'+p1Def.id+':intro','ann:select']);return;
    }
    if(selectionPlayer===1)p1SelectIdx=i;
    if(needsOpponent())openStageSelect();else if(gameType==='custom'&&cup.arena==='CHOOSE ONE'){cupFixedStage=null;openStageSelect();}else startMatch();
  }
  function openSelect(mode){
    stopAudioSequence();clearFightAudio();lastAnnouncedScreen=null;
    gameType=mode==='cpu'?'tournament':mode==='local'?'versus':mode;gameMode=gameType==='versus'?'local':'cpu';
    if(!modeAvailable(gameType)){openModes();return;}
    paused=false;releasePadRecovery();selectionPlayer=1;cosmeticP1=false;cosmeticP2=false;palette1=palette2=0;selectCursor(eligibleSelection().includes(p1SelectIdx)?p1SelectIdx:0);
    if(needsOpponent())p2Def=ALL_FIGHTERS[eligibleSelection().find(x=>x!==selectIdx)??selectIdx];
    screen='select';startMusic('select');syncTouchOverlay();
  }
  function returnToTitle(){if(attractActive){stopAttract();return;}titleIdle=0;pauseGuide=false;matchToken++;paused=false;releasePadRecovery();resultCountdown=0;resetCinematic();stopAudioSequence();clearFightAudio();lastAnnouncedScreen=null;screen='title';jukePaused=false;roundEnded=true;releaseInactiveCombat();startMusic('title');syncTouchOverlay();}
  function selectBack(){
    if(needsOpponent()&&selectionPlayer===2){selectionPlayer=1;selectCursor(p1SelectIdx);return;}
    if(gameType==='custom'){screen='custom_setup';return;}openModes();
  }
  function stageBack(){screen='select';if(gameType==='custom'){selectionPlayer=1;selectCursor(p1SelectIdx);return;}selectionPlayer=2;selectCursor(ALL_FIGHTERS.indexOf(p2Def));}
  function handleMenuNav(dx,dy,confirm,back){
    if(screen==='title'&&(dx||dy||confirm||back))titleIdle=0;
    if(paused){
      if(pauseGuide){if(confirm||back)pauseGuide=false;return;}
      if(dx||dy)pauseIdx=(pauseIdx+(dx<0||dy<0?-1:1)+pauseChoices().length)%pauseChoices().length;
      if(confirm)pauseAction(pauseIdx);if(back&&paused)togglePause();return;
    }
    if(screen==='title'){
      if(dx||dy){titleIdx=(titleIdx+(dx<0||dy<0?-1:1)+TITLE_LABELS.length)%TITLE_LABELS.length;playSFX('tick');}
      if(confirm)activateTitleBtn(titleIdx);
    }else if(screen==='modes'){
      if(dx||dy){modeIdx=(modeIdx+(dy?dy*2:dx)+MODES.length)%MODES.length;playSFX('tick');}
      if(confirm)chooseMode(modeIdx);if(back)returnToTitle();
    }else if(screen==='custom_setup'){if(dy)customIdx=(customIdx+dy+6)%6;if(dx&&customIdx<5)cupChange(customIdx,dx);if(confirm)cupChange(customIdx);if(back)openModes();
    }else if(screen==='continue'){if(dx||dy)continueIdx=1-continueIdx;if(confirm)continueAction(continueIdx);if(back)continueAction(1);
    }else if(screen==='select'){
      if(dx||dy)moveSelection(dx,dy);if(confirm)chooseFighter(selectIdx);if(back)selectBack();
    }else if(screen==='stage_select'){
      if(dx||dy)changeStageCursor(dx||dy*6);if(confirm)selectStage(stageCursor);if(back)stageBack();
    }else if(screen==='local_result'){
      if(dx||dy)resultIdx=(resultIdx+(dx<0||dy<0?2:1))%3;
      if(confirm)resultAction(resultIdx);if(back)returnToTitle();
    }else if(screen==='options'){
      if(dy){optionsIdx=(optionsIdx+dy+OPTIONS_LIST.length)%OPTIONS_LIST.length;playSFX('tick');}
      if(dx)optionChange(optionsIdx,dx);if(confirm)optionChange(optionsIdx);if(back)returnToTitle();
    }else if(screen==='config'){
      if(dx||dy){configIdx=(configIdx+(dy?dy*4:dx)+8)%8;playSFX('tick');}
      if(confirm){if(configIdx<4){settings.controlInterface=CONTROL_INTERFACES[configIdx];saveSettings();}else{activeMapMode=['KEYBOARD','CONTROLLER','TOUCH','IPHONE_PAD'][configIdx-4];mapRowIdx=0;waitingBind=false;screen='map_screen';}}
      if(back)returnToTitle();
    }else if(screen==='map_screen'){
      if(back){waitingBind=false;screen='config';startMusic('config');playSFX('tick');return;}
      if(dy&&!waitingBind)mapRowIdx=(mapRowIdx+dy+MAP_ACTIONS.length)%MAP_ACTIONS.length;
      if(confirm&&!waitingBind){if(activeMapMode==='TOUCH'){const act=MAP_ACTIONS[mapRowIdx],v=prompt('Custom button label:',settings.touchLabels[act]);if(v){settings.touchLabels[act]=v.slice(0,4).toUpperCase();saveSettings();}}else waitingBind=true;}
    }else if(screen==='hall'){
      if(back){returnToTitle();return;}if(dy){if(hallTab===2){playTrack(jukeCursor+dy);}else setHallTab(hallTab+dy);}
      if(dx){if(hallTab===0)galleryAction(dx);else if(hallTab===2)playTrack(jukeCursor+dx);else setHallTab(hallTab+dx);}
      if(confirm){if(hallTab===0){if(assetData['BACK:'+galleryFighter().id])hallFace=hallFace==='front'?'back':'front';}else if(hallTab===2)toggleJuke();else if(hallTab===3)openCredits('hall');}
    }else if(screen==='ending'){
      if(dx||dy){endingChoice=1-endingChoice;playSFX('tick');}
      if(confirm){if(endingChoice===1)openCredits('ending');else{openHall();hallCursor=Math.max(0,hallList().findIndex(f=>f===p1Def));}}
      if(back)returnToTitle();
    }else if(screen==='credits'){if(confirm||back)closeCredits();}

  }


  let autoFullscreenPending=!WEB_TOUCH;
  function isGameFullscreen(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
  function requestGameFullscreen(toggle=false){
    const root=document.documentElement;if(!root)return false;
    try{let p;if(isGameFullscreen()){if(!toggle)return true;const exit=document.exitFullscreen||document.webkitExitFullscreen;if(!exit)return false;p=exit.call(document);}
      else{const enter=root.requestFullscreen||root.webkitRequestFullscreen;if(!enter)return false;p=enter.call(root);}
      if(p&&typeof p.catch==='function')p.catch(()=>{});return true;
    }catch(e){return false;}
  }
  function maybeStartFullscreen(e){
    if(!autoFullscreenPending||e?.isTrusted===false||e?.repeat||e?.code==='Escape'||e?.code==='F8')return;
    autoFullscreenPending=false;if(!isGameFullscreen())requestGameFullscreen(false);
  }
  window.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')maybeStartFullscreen(e);},{capture:true});
  window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')maybeStartFullscreen(e);},{capture:true});
  window.addEventListener('keydown', e => {
    if(!webStarted)return;
    if(screen==='studio_intro'){
      const wasReady=audioUnlocked;maybeStartFullscreen(e);ensureAudio();
      if(!e.repeat&&(e.code==='Escape'||(wasReady&&['Enter','Space'].includes(e.code))))finishStudioIntro();
      e.preventDefault();return;
    }
    if(e.code==='F8'){return;}
    if(modal.classList.contains('open')){if(e.code==='Escape'){e.preventDefault();modal.classList.remove('open');}return;}
    maybeStartFullscreen(e);
    ensureAudio();
    if(attractActive){stopAttract();return;}if(screen==='title')titleIdle=0;
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
    if (screen === 'map_screen' && waitingBind && activeMapMode === 'KEYBOARD') {
      if(e.code==='Escape'){waitingBind=false;return;}
      const act=MAP_ACTIONS[mapRowIdx],dup=MAP_ACTIONS.find(k=>k!==act&&settings.keyMap[k]===e.code);if(dup)settings.keyMap[dup]=settings.keyMap[act];settings.keyMap[act]=e.code;
      saveSettings(); waitingBind = false; playSFX('confirm'); return;
    }
    const isFresh = !keys[e.code];
    if (isFresh) justPressed[e.code] = true;
    keys[e.code] = true;

    if(isFresh&&['fight','vs'].includes(screen)&&e.code==='Escape'){togglePause();return;}
    if(isFresh&&paused){handleMenuNav(e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:0,e.code==='ArrowUp'?-1:e.code==='ArrowDown'?1:0,e.code==='Enter'||e.code==='Space',false);return;}
    if(isFresh&&screen==='select'&&e.code==='KeyR'){randomFighter();return;}
    if(isFresh&&screen==='stage_select'&&e.code==='KeyR'){randomArena();return;}
    if(isFresh&&screen==='options'&&e.code==='KeyG'){applyRecommended();return;}
    if(isFresh&&screen==='select'&&e.code==='KeyC'){changeColourway();return;}
    if(isFresh&&screen==='select'&&e.code==='KeyV'){changeColourway(2);return;}
    if(isFresh&&screen==='select'&&e.code==='KeyA'){toggleExhibition();return;}
    if(isFresh&&screen==='hall'&&e.code==='KeyV'&&hallTab===0){galleryVoice();return;}
    if(isFresh&&screen==='hall'&&hallTab===1&&e.code==='KeyE'){exportProgress();return;}
    if(isFresh&&screen==='hall'&&hallTab===1&&e.code==='KeyI'){importProgress();return;}
    if(isFresh&&screen==='hall'&&['PageUp','PageDown'].includes(e.code)){setHallTab(hallTab+(e.code==='PageUp'?-1:1));return;}
    if(isFresh&&screen==='stage_select'&&['PageUp','PageDown'].includes(e.code)){changeStagePage(e.code==='PageUp'?-1:1);return;}
    if(screen==='fight'&&isFresh){
      const km=settings.keyMap;
      if(e.code===km.left||(gameMode==='cpu'&&e.code==='ArrowLeft'))triggerDoubleTap(p1,-1);
      if(e.code===km.right||(gameMode==='cpu'&&e.code==='ArrowRight'))triggerDoubleTap(p1,1);
      if(gameMode==='local'&&e.code===P2_KEYS.left)triggerDoubleTap(p2,-1);
      if(gameMode==='local'&&e.code===P2_KEYS.right)triggerDoubleTap(p2,1);
    }

    const dx = (e.code === 'ArrowLeft' || e.code === 'KeyA') ? -1 : (e.code === 'ArrowRight' || e.code === 'KeyD') ? 1 : 0;
    const dy = (e.code === 'ArrowUp' || e.code === 'KeyW') ? -1 : (e.code === 'ArrowDown' || e.code === 'KeyS') ? 1 : 0;
    const confirm = (e.code === 'Enter' || e.code === 'Space');
    const back = (e.code === 'Escape');
    if (isFresh&&screen !== 'fight' && screen !== 'vs') handleMenuNav(dx, dy, confirm, back);
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });
  window.addEventListener('blur',()=>{if(attractActive){stopAttract();return;}for(const k of Object.keys(keys))delete keys[k];for(const k of Object.keys(touchState))delete touchState[k];for(const k of Object.keys(touchJust))delete touchJust[k];if(screen==='fight'&&!paused&&!roundEnded)togglePause();});

  const TITLE_LABELS=['PLAY','HALL OF LEGENDS','OPTIONS','CONFIGURATION'];
  const TITLE_BUTTON_Y=900, TITLE_BUTTON_H=86;
  function activateTitleBtn(idx){
    playSFX('confirm');
    if(idx===0)openModes();else if(idx===1)openHall();
    else if(idx===2){screen='options';startMusic('options');}else{screen='config';startMusic('config');}
    syncTouchOverlay();
  }

  function canvasCoords(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }

  canvas.addEventListener('pointerdown', e => {
    if(!webStarted)return;
    ensureAudio();
    const { x: mx, y: my } = canvasCoords(e);
    if(screen==='studio_intro'){if(mx>W-330&&my>H-80)finishStudioIntro();return;}
    if(attractActive){stopAttract();return;}if(screen==='title')titleIdle=0;
    if(paused){if(pauseGuide){if(my>900)pauseGuide=false;return;}const rows=pauseRows();for(const r of rows)if(mx>=W/2-360&&mx<=W/2+360&&my>=r.y&&my<=r.y+r.h){pauseAction(r.i);break;}return;}
    if(screen==='fight'&&mx>W/2-75&&mx<W/2+75&&my<195){togglePause();return;}
    if(screen==='custom_setup'){if(mx<240&&my<108){openModes();return;}const i=Math.floor((my-200)/112);if(mx>=390&&mx<=1530&&i>=0&&i<5&&(my-200)%112<96){customIdx=i;cupChange(i,mx<W/2?-1:1);}else if(mx>=660&&mx<=1260&&my>=820&&my<=920)cupChange(5);return;}
    if(screen==='continue'){if(my>=670&&my<=770){if(mx>=460&&mx<=920)continueAction(0);else if(mx>=1000&&mx<=1460)continueAction(1);}return;}
    if(screen==='modes'){if(mx<240&&my<108){returnToTitle();return;}const r=MODE_RECTS.find(r=>mx>=r.x&&mx<=r.x+r.w&&my>=r.y&&my<=r.y+r.h);if(r)chooseMode(r.i);return;}
    if(screen==='stage_select'){if(mx>=1515&&mx<=1815&&my>=40&&my<=108){randomArena();return;}if(mx<240&&my<108){stageBack();return;}const tile=stageTiles().find(t=>mx>=t.x&&mx<=t.x+t.w&&my>=t.y&&my<=t.y+t.h);if(tile){selectStage(tile.pos);return;}if(my>=965&&my<=1037){if(mx>=W/2-480&&mx<=W/2-230)changeStagePage(-1);if(mx>=W/2+230&&mx<=W/2+480)changeStagePage(1);}return;}
    if(screen==='hall'){
      if(mx<240&&my<108){returnToTitle();return;}
      const tab=HALL_TAB_RECTS.findIndex(r=>mx>=r.x&&mx<=r.x+r.w&&my>=r.y&&my<=r.y+r.h);if(tab>=0){setHallTab(tab);return;}
      if(hallTab===0&&my>=945&&my<=1017){if(mx>=105&&mx<=435&&assetData['BACK:'+galleryFighter().id])hallFace=hallFace==='front'?'back':'front';else if(mx>=451&&mx<=599)galleryVoice();else if(mx>=624&&mx<=884)galleryAction(-1);else if(mx>=1554&&mx<=1814)galleryAction(1);}
      if(hallTab===1&&my>=930&&my<=1012){if(mx>=105&&mx<=405)exportProgress();else if(mx>=1515&&mx<=1815)importProgress();return;}
      if(hallTab===2){if(my>=947&&my<=1023&&Math.abs(mx-W/2)<=160){toggleJuke();return;}const col=mx<960?0:1,row=Math.floor((my-245)/95),idx=col*7+row;if(row>=0&&row<7&&idx<Object.keys(TRACK_NAMES).length&&(my-245)%95<=80)playTrack(idx);}
      if(hallTab===3&&mx>=W/2-265&&mx<=W/2+265&&my>=958&&my<=1032)openCredits('hall');return;
    }
    if(screen==='ending'){if(mx>=798&&mx<=1254&&my>=925&&my<=1001){openHall();hallCursor=Math.max(0,hallList().findIndex(f=>f===p1Def));}
      else if(mx>=1270&&mx<=1742&&my>=925&&my<=1001)openCredits('ending');else if(my>=1010&&mx>=798)returnToTitle();return;}
    if(screen==='credits'){if(my>=925||mx<240&&my<108)closeCredits();return;}

    if (['select','options','config','map_screen'].includes(screen) && mx >= 50 && mx <= 240 && my >= 40 && my <= 108) {
      playSFX('tick');
      if (screen === 'map_screen') { waitingBind = false; screen = 'config'; startMusic('config'); }
      else if(screen==='select'){selectBack();}
      else returnToTitle();
      syncTouchOverlay(); return;
    }

    if (screen === 'title') {
      TITLE_LABELS.forEach((_, i) => {
        const bx = W/2 - 770 + i * 390, by = TITLE_BUTTON_Y, bw = 370, bh = TITLE_BUTTON_H;
        if (mx >= bx && mx <= bx + bw && my >= by && my <= by + bh) activateTitleBtn(i);
      });
      return;
    }

    if(screen==='options'){
      if(my>=1000&&my<=1036){applyRecommended();return;}
      const i=Math.floor((my-OPTION_Y)/OPTION_STEP);if(mx>=370&&mx<=1550&&i>=0&&i<OPTIONS_LIST.length&&(my-OPTION_Y)%OPTION_STEP<OPTION_H){
        const o=OPTIONS_LIST[i];if(o.volume&&mx>=1090&&mx<=1365){draggingSlider=i;optionChange(i,0,(mx-1090)/275);}else optionChange(i,mx<960?-1:1);
      }return;
    }

    if (screen === 'config') {
      CONTROL_INTERFACES.forEach((iface, i) => {
        const bx = W/2 - 620 + i * 315, by = 270, bw = 295, bh = 86;
        if (mx >= bx && mx <= bx + bw && my >= by && my <= by + bh) {
          settings.controlInterface = iface; saveSettings(); playSFX('confirm');
        }
      });
      ['KEYBOARD', 'CONTROLLER', 'TOUCH', 'IPHONE_PAD'].forEach((mode, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const bx = W/2 - 510 + col * 530, by = 450 + row * 160, bw = 490, bh = 120;
        if (mx >= bx && mx <= bx + bw && my >= by && my <= by + bh) {
          activeMapMode = mode; waitingBind = false; screen = 'map_screen'; playSFX('confirm'); announceScreen('map_screen');
        }
      });
      return;
    }

    if (screen === 'map_screen') {
      MAP_ACTIONS.forEach((act, i) => {
        const ry = 185 + i * 82;
        if (mx >= W/2 - 440 && mx <= W/2 + 440 && my >= ry && my <= ry + 68) {
          mapRowIdx = i;
          if (activeMapMode === 'TOUCH') {
            const next = prompt(`Custom button label for ${ACTION_LABELS[act]}:`, settings.touchLabels[act]);
            if (next) { settings.touchLabels[act] = next.slice(0, 4).toUpperCase(); saveSettings(); }
          } else {
            waitingBind = true; playSFX('confirm');
          }
        }
      });
      return;
    }

    if(screen==='select'){
      if(my>=937&&my<965&&needsOpponent()){if(mx>=28&&mx<=403&&profile.champions[p1Def.id]){cosmeticP1=!cosmeticP1;return;}if(mx>=W-403&&mx<=W-28&&profile.champions[p2Def.id]){cosmeticP2=!cosmeticP2;return;}}
      if(my>=965&&my<=1036){
        if(mx>=28&&mx<=403){changeColourway(1);return;}
        if(mx>=W-403&&mx<=W-28){changeColourway(2);return;}
        if(mx>=470&&mx<=730){randomFighter();return;}
        if(mx>=W/2-190&&mx<=W/2+190){chooseFighter(selectIdx);return;}
      }
      const tile=selectLayout().tiles.find(t=>mx>=t.x&&mx<=t.x+t.w&&my>=t.y&&my<=t.y+t.h);
      if(tile){if(tile.index===selectIdx)chooseFighter(tile.index);else{selectCursor(tile.index);playSFX('tick');}}
      return;
    }


    if(screen==='local_result'){for(let i=0;i<3;i++){const bx=W/2-550+i*370;if(mx>=bx&&mx<=bx+340&&my>=770&&my<=865){resultAction(i);return;}}}
    if(screen==='ending')returnToTitle();
  });

  canvas.addEventListener('pointermove', e=>{
    if(draggingSlider===false||screen!=='options')return;
    const {x:mx}=canvasCoords(e);const i=draggingSlider;if(OPTIONS_LIST[i]?.volume){settings[OPTIONS_LIST[i].key]=Math.round(clamp01((mx-1090)/275)*100)/100;saveSettings();}
  });

  window.addEventListener('pointerup', () => { draggingSlider = false; });

  // ==================== VS SCREEN EXPLOSION & MATCH FLOW ====================
  function spawnVsExplosion() {
    vsBurst = [];
    const cx = W - 360, cy = 530;
    const cols = ['#ffcc33', '#ffffff', '#ff4d6d', '#38bdf8', '#c084fc'];
    for (let i = 0; i < 95; i++) {
      const ang = Math.random() * Math.PI * 2, spd = 220 + Math.random() * 680;
      vsBurst.push({ x: cx, y: cy, vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd, size: 4 + Math.random()*10, life: 0.6 + Math.random()*0.7, maxLife: 1.3, color: cols[Math.floor(Math.random()*cols.length)] });
    }
  }
  function spawnSpecialFX(x, y, color) {
    for (let i = 0; i < (settings.reducedMotion?12:Math.round(20+graphics().detail*8)); i++) {
      const ang = Math.random() * Math.PI * 2, spd = 160 + Math.random() * 440;
      specialFX.push({ x, y, vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd, size: 6 + Math.random()*10, life: 0.45 + Math.random()*0.3, color });
    }
  }

  function findStageIdxForFighter(def) {
    const idx = STAGES.findIndex(s => s.id === def.homeStage);
    return idx >= 0 ? idx : 0;
  }
  function enterVersus(){
    matchToken++;paused=false;resetCinematic();stopAudioSequence();clearFightAudio();lastAnnouncedScreen=null;screen='vs';vsTimer=4.8;vsFlash=0;preloadMatchAssets();vsBurst=[];specialFX=[];impactFX=[];
    pruneFighterAudio([p1Def.id,p2Def.id]);warmFighterAudio(p1Def.id);warmFighterAudio(p2Def.id);getImg('CLEAN_FRONT:'+p1Def.id);getImg('CLEAN_FRONT:'+p2Def.id);
    startMusic(STAGES[stageIdx].id);
    const left='ann:name_'+p1Def.id,right='ann:name_'+p2Def.id;
    const calls=[left,'ann:versus',right];
    const spoken=calls.reduce((sum,k)=>sum+assetDuration(k),0);
    if(audioUnlocked&&settings.voiceVolume>0)vsTimer=Math.max(4.8,spoken+.35);
    announceSequence(calls,{impact:true});
    syncTouchOverlay();
  }

  let preloadQueue=[],preloadTotal=0,preloadGrace=0;
  function preloadMatchAssets(){
    tintCache.clear();tintPixels=0;directionalCrouchCache.clear();directionalCanvas=null;directionalSweepCanvas=null;summonCache.clear();
    prepareArenaMedia(STAGES[stageIdx].id);
    const keep=new Set(['STAGE:'+STAGES[stageIdx].id]);
    for(const f of [p1Def,p2Def])for(const prefix of ['SPRITE_SPORT_PILOT:','SPRITE_ARMOUR_PILOT:','SPRITE_SPECIAL_PILOT:','SPRITE_ARMOUR_SPECIAL_PILOT:','SPRITE_SPORT_RESULT_PILOT:','SPRITE_ARMOUR_RESULT_PILOT:','SPRITE_SPORT_FLUID_LOCO:','SPRITE_ARMOUR_FLUID_LOCO:','SPRITE_SPORT_FLUID_ACTION:','SPRITE_ARMOUR_FLUID_ACTION:','SPRITE_SPORT_MOTION_LOCO:','SPRITE_ARMOUR_MOTION_LOCO:','SPRITE_SPORT_FLUID_RESULT:','SPRITE_ARMOUR_FLUID_RESULT:','SPRITE_SPORT_MOTION_ACTION:','SPRITE_ARMOUR_MOTION_ACTION:']){
      const key=prefix+f.id;if(assetData[key])keep.add(key);
    }
    if(fluidInbetweens())for(const f of [p1Def,p2Def])for(const key of ['SPRITE_SPORT_INBETWEEN:'+f.id,'SPRITE_ARMOUR_INBETWEEN:'+f.id])if(assetData[key])keep.add(key);
    for(const f of [p1Def,p2Def])for(const key of ['SPRITE_SPORT:'+f.id,'SPRITE_ARMOUR:'+f.id])if((customKeys.has(key)||!keep.has(key.replace(':','_PILOT:')))&&assetData[key])keep.add(key);
    for(const key of Object.keys(imgCache))if((key.startsWith('SPRITE_')||key.startsWith('STAGE:'))&&!keep.has(key)){delete imgCache[key];delete chromaCache[key];}
    preloadQueue=[...keep];preloadTotal=preloadQueue.length;preloadGrace=45;
    for(const key of keep)getImg(key);
  }
  function warmNextSprite(){
    if(stageMotion()){
      const id=STAGES[stageIdx].id,im=getImg('STAGE:'+id);
      if(isImgReady(im)&&!customKeys.has('STAGE:'+id)){
        if(!hybridAvailable(id))prepareMaterialArena(im,id);
      }
    }
    if(!preloadQueue.length)return;
    const key=preloadQueue.shift();if(key.startsWith('STAGE:')||key.includes('_INBETWEEN:')){if(!isImgReady(getImg(key)))preloadQueue.push(key);return;}const sheet=getCleanSprite(key);
    if(sheet)geometryFor(sheet,profileFor(key));else preloadQueue.push(key);
  }

  function startRound(){
    simDebt=0;screen='fight';paused=false;pauseGuide=false;timer=gameType==='custom'?cup.seconds:ROUND_SECONDS;roundEnded=false;resultCountdown=0;roundResultText='';specialFX=[];impactFX=[];resetCinematic();
    p1=makeFighter(p1Def,540,1);p2=makeFighter(p2Def,1380,-1);p1.cosmeticArmour=!!(cosmeticP1&&profile.champions[p1Def.id]);p2.cosmeticArmour=!!(cosmeticP2&&profile.champions[p2Def.id]);p1.palette=palette1;p2.palette=palette2;
    if(gameType==='survival'){p1.hp=Math.max(1,Math.round(p1.maxHp*run.carryHp));p1.hpSeen=p1.hpTrail=p1.hp;}
    initStageParticles(STAGES[stageIdx].id);syncTouchOverlay();
    const roundKey='ann:'+(['round_one_call','round_two_call','tiebreaker_call'][Math.min(2,Math.max(0,roundNum-1))]);
    const roundCalls=gameType==='custom'&&cup.firstTo===3&&roundNum>=3?['ann:fight']:RECORDINGS[roundKey]?[roundKey]:['ann:'+(['round_one','round_two','round_three'][Math.min(2,Math.max(0,roundNum-1))]),'ann:fight'];
    roundIntroTotal=roundIntroRemaining=gameType==='training'?0:audioUnlocked&&settings.voiceVolume>0?roundCalls.reduce((n,k)=>n+assetDuration(k),0):1.10;if(gameType==='custom'&&cup.firstTo===3&&roundNum>=3)roundIntroTotal=roundIntroRemaining=Math.max(1.2,roundIntroRemaining);
    roundFightTail=gameType==='custom'&&cup.firstTo===3&&roundNum>=3?.44:RECORDINGS[roundKey]?Math.max(0,assetDuration(roundKey)-(RECORDINGS[roundKey].fightAt||assetDuration(roundKey)*.67)):assetDuration('ann:fight');
    if(gameType!=='training')announceSequence(roundCalls);
    entranceRemaining=entranceTotal=roundNum===1&&gameType!=='training'&&!settings.reducedMotion?Math.min(.95,roundIntroRemaining*.65):0;
    if(entranceRemaining){p1.x=245;p2.x=W-245;p1.moving=p2.moving=true;}
    p1.prevSimX=p1.x;p2.prevSimX=p2.x;p1.prevSimY=p1.y;p2.prevSimY=p2.y;if(gameType==='training'&&guideStep===-2)startGuide();
  }
  function endRound(winner){
    if(roundEnded||gameType==='training')return;
    roundEnded=true;lastRoundWinner=winner;
    resetCinematic();
    const timedOut=timer<=0,resultPrefix=timedOut?['ann:time_up']:['ann:knockout'];if(!timedOut)playSFX('ko');
    let returnDelay=3.2;
    if(winner==='draw'){roundResultText='DRAW — REMATCH ROUND';announceSequence([...resultPrefix,'ann:draw']);}
    else{
      const win=winner==='p1'?p1:p2,lose=winner==='p1'?p2:p1,perfect=win.damageTaken===0;
      if(winner==='p1')p1Wins++;else p2Wins++;
      if(!attractActive)run.rounds++;if(gameMode!=='local'&&!attractActive&&gameType!=='custom'){profile.rounds++;if(winner==='p1'&&perfect){profile.perfects++;run.perfects++;reward('perfect');}saveProfile();}
      lose.state='ko';lose.koTime=0;lose.downTime=0;win.downTime=0;lose.attack=null;lose.moving=false;lose.dashTimer=0;lose.blocking=false;win.attack=null;win.state='victory';win.victoryTime=0;win.blocking=false;win.dashTimer=0;win.moving=false;
      roundResultText=perfect?'PERFECT VICTORY!':gameMode==='local'?(winner==='p1'?'PLAYER ONE WINS!':'PLAYER TWO WINS!'):(winner==='p1'?'WINNER!':'DEFEAT!');
      playVoice(lose,'ko');playSFX(winner==='p1'||gameMode==='local'?'victory':'defeat',.55);
      const resultCall=gameMode==='local'?(winner==='p1'?'player_one_wins':'player_two_wins'):(winner==='p1'?'victory':'defeat');
      const calls=[...resultPrefix,'ann:'+resultCall,'v:'+win.def.id+':victory','v:'+lose.def.id+':defeat'];announceSequence(calls);
      if(audioUnlocked&&settings.voiceVolume>0)returnDelay=Math.max(returnDelay,calls.reduce((sum,k)=>sum+assetDuration(k),0)+.35);
    }
    resultCountdown=attractActive?2.5:returnDelay;
  }

  // ==================== DRAWING HELPERS ====================
  // ==================== GLORIOUS CHROME PRESENTATION ====================
  // The supplied GLORIOUS title artwork remains intact. A locally embedded,
  // OFL condensed italic face supplies consistent live text on every browser.
  const DISPLAY_FACE='"Glorious Display", "Barlow Condensed", Impact, sans-serif';
  const uiNow=()=>performance.now()/1000;
  const displayFont=size=>'italic 700 '+size+'px '+DISPLAY_FACE;
  const clamp01=v=>Math.max(0,Math.min(1,v));
  const TAU=Math.PI*2;
  function poly(points){
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let n=1;n<points.length;n++)ctx.lineTo(points[n][0],points[n][1]);
    ctx.closePath();
  }
  function chromeGradient(y,h){
    const g=ctx.createLinearGradient(0,y,0,y+h);
    [[0,'#444c62'],[.12,'#f7fcff'],[.28,'#e9faff'],[.43,'#93a3bf'],[.48,'#374254'],[.51,'#111827'],[.65,'#687e9d'],[.86,'#d9ebff'],[1,'#788599']].forEach(([p,c])=>g.addColorStop(p,c));
    return g;
  }
  function dualEdge(x1,x2){
    const g=ctx.createLinearGradient(x1,0,x2,0);
    [[0,'#ff243e'],[.43,'#a80723'],[.49,'#ff5a64'],[.51,'#507cff'],[.58,'#082a87'],[1,'#36d5ff']].forEach(([p,c])=>g.addColorStop(p,c));
    return g;
  }
  function sheenGradient(left,right,top,bottom,phase,opacity=.84){
    const width=Math.max(40,right-left),pos=left-width*.20+(right-left+width*.40)*phase,band=Math.max(22,width*.13);
    const g=ctx.createLinearGradient(pos-band,top,pos+band,bottom);
    [[0,'rgba(255,255,255,0)'],[.32,'rgba(195,235,255,0)'],[.46,'rgba(195,235,255,.25)'],[.5,'rgba(255,255,255,'+opacity+')'],[.55,'rgba(205,235,255,.22)'],[.68,'rgba(255,255,255,0)'],[1,'rgba(255,255,255,0)']].forEach(([p,c])=>g.addColorStop(p,c));
    return g;
  }
  function metalText(txt,x,y,size,align='center',accent=null,glint=true){
    ctx.save();ctx.font=displayFont(size);ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.lineCap='round';
    const measure=ctx.measureText(txt).width,l=align==='left'?x:align==='right'?x-measure:x-measure/2,r=l+measure;
    // dark drop/extrusion, colored enamel edge, polished silver inset
    const depth=Math.max(3,size*.075);
    ctx.strokeStyle='#04060d';ctx.lineWidth=Math.max(5,size*.16);
    ctx.strokeText(txt,x,y+depth);ctx.strokeText(txt,x,y);
    ctx.strokeStyle=accent||dualEdge(l,r);ctx.lineWidth=Math.max(3,size*.115);ctx.strokeText(txt,x,y+depth*.29);
    ctx.strokeStyle='#111b2b';ctx.lineWidth=Math.max(2,size*.072);ctx.strokeText(txt,x,y);
    ctx.strokeStyle='#d7e7ff';ctx.lineWidth=Math.max(1,size*.032);ctx.strokeText(txt,x,y);
    ctx.fillStyle=chromeGradient(y-size*.77,size*.82);ctx.fillText(txt,x,y);
    if(glint&&size>=38&&!settings.reducedMotion){
      const t=(uiNow()%5.8)/3.5; // quiet pause between each travelling sheen
      if(t<=1){ctx.fillStyle=sheenGradient(l,r,y-size*.75,y,t,.90);ctx.fillText(txt,x,y);}
    }
    ctx.restore();
  }
  function drawOutlinedText(txt, x, y, size, fill = '#fff', stroke = '#000', lw = 6, align = 'center') {
    if(size>=40){metalText(txt,x,y,size,align,null,true);return;}
    ctx.save();ctx.font=displayFont(size);ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.lineJoin='round';
    ctx.lineWidth=Math.max(2,lw*.85);ctx.strokeStyle=stroke;ctx.strokeText(txt,x,y);
    ctx.fillStyle=fill;ctx.fillText(txt,x,y);ctx.restore();
  }
  function bevelPanelPath(x,y,w,h,c=16){
    c=Math.min(c,h*.30,w*.20);
    poly([[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]]);
  }
  function menuPanel(x,y,w,h,active,accent='#8ccfff'){
    ctx.save();
    bevelPanelPath(x,y,w,h,14);ctx.fillStyle='rgba(0,0,0,.75)';ctx.fill();
    ctx.strokeStyle='#060a11';ctx.lineWidth=8;ctx.stroke();
    ctx.strokeStyle=chromeGradient(y,h);ctx.lineWidth=5;ctx.stroke();
    bevelPanelPath(x+5,y+5,w-10,h-10,10);const g=ctx.createLinearGradient(0,y,0,y+h);
    if(active){g.addColorStop(0,'rgba(44,76,112,.98)');g.addColorStop(.46,'rgba(12,27,53,.97)');g.addColorStop(.5,'rgba(7,15,31,.98)');g.addColorStop(1,'rgba(28,48,78,.98)');}
    else{g.addColorStop(0,'rgba(33,45,65,.88)');g.addColorStop(.5,'rgba(7,12,23,.92)');g.addColorStop(1,'rgba(14,22,35,.93)');}
    ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=active?accent:'rgba(134,162,192,.48)';ctx.lineWidth=active?3:1.5;ctx.stroke();
    if(active){
      if(!settings.reducedMotion){ctx.save();ctx.clip();ctx.fillStyle=sheenGradient(x,x+w,y,y+h,(uiNow()%3.8)/3.8,.19);ctx.fillRect(x,y,w,h);ctx.restore();}
      ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+18,y+4);ctx.lineTo(x+w-18,y+4);ctx.stroke();
    }
    ctx.restore();
  }
  const cloudTextures=new Map();
  function getCloudTexture(index){
    if(cloudTextures.has(index))return cloudTextures.get(index);
    const key=index===0?'UI_GHOST:OPTIONS_BG':'UI_GHOST:CONFIG_BG';
    const im=getImg(key);if(!isImgReady(im))return null;
    const off=document.createElement('canvas');off.width=640;off.height=320;
    const oc=off.getContext('2d'),iw=im.naturalWidth,ih=im.naturalHeight;
    // Cloud-only central lower portion of the original painting, no creatures.
    const crop=index===0?[.35,.67,.30,.31]:[.35,.66,.30,.32];
    oc.drawImage(im,iw*crop[0],ih*crop[1],iw*crop[2],ih*crop[3],0,0,640,320);
    // Explicit zero-alpha elliptical feather, including every boundary pixel.
    const mc=document.createElement('canvas');mc.width=640;mc.height=320;
    const mctx=mc.getContext('2d'),md=mctx.createImageData(640,320);
    for(let y=0;y<320;y++)for(let x=0;x<640;x++){
      const r=Math.hypot((x-319.5)/319.5,(y-159.5)/159.5);
      const f=clamp01((1-r)/.55);md.data[(y*640+x)*4+3]=Math.round(255*f*f*(3-2*f));
    }
    mctx.putImageData(md,0,0);oc.globalCompositeOperation='destination-in';oc.drawImage(mc,0,0);
    oc.globalCompositeOperation='source-over';cloudTextures.set(index,off);return off;
  }
  function drawClouds(t,opacity=.36,slow=false){
    if(settings.reducedMotion)t=0;
    const a=getCloudTexture(0),b=getCloudTexture(1)||a;if(!a)return;
    ctx.save();
    for(let j=0;j<5;j++){
      const img=j%2?b:a,breathe=1+.055*Math.sin(t*.24+j*1.7),w=(slow?1200+j*64:1000+j*70)*breathe,h=(slow?470+j*24:400+j*23)*breathe;
      const span=W+w,spd=slow?26+j*6:40+j*7,x=((j*521+t*spd)%span)-w;
      const y=[570,95,765,345,855][j]+Math.sin(t*.21+j)*38;
      ctx.globalAlpha=opacity*(j===1?.76:j===3?.78:1);
      ctx.drawImage(img,x,y-h*.35,w,h);
    }
    ctx.restore();
  }
  function menuBackdrop(key,center=.56,edge=.15){
    const ghost=getImg('UI_GHOST:'+key),modern=getImg('UI:'+key);
    // Clouds move behind and across the translucent guardian layer; the
    // animal artwork retains its exact original poses and identity.
    ctx.fillStyle='#172739';ctx.fillRect(0,0,W,H);
    const tex=getCloudTexture(0);
    if(tex){
      const vg=ctx.createLinearGradient(0,0,W,H);vg.addColorStop(0,'#26374d');vg.addColorStop(.52,'#8e8a7a');vg.addColorStop(1,'#1c344a');
      ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);drawClouds(uiNow(),.86,true);
    }
    if(isImgReady(ghost)||isImgReady(modern)){
      ctx.save();ctx.globalAlpha=isImgReady(ghost)?.72:.80;drawCover(isImgReady(ghost)?ghost:modern);ctx.restore();
    }
    drawClouds(uiNow(),.57,false);
    menuAtmosphere(center,edge);drawMenuLights(uiNow(),1);
  }
  function metalSlider(cx,y,w,value,accent){
    const x=cx-w/2,v=clamp01(value);
    ctx.save();bevelPanelPath(x-5,y-5,w+10,30,8);ctx.fillStyle=chromeGradient(y-5,30);ctx.fill();ctx.strokeStyle='#07101d';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#050b17';ctx.fillRect(x,y,w,20);
    const g=ctx.createLinearGradient(0,y,0,y+20);g.addColorStop(0,'#fbffff');g.addColorStop(.28,accent);g.addColorStop(.67,accent);g.addColorStop(1,'#132230');
    ctx.fillStyle=g;ctx.fillRect(x,y,w*v,20);
    bevelPanelPath(x+w*v-12,y-14,24,48,5);ctx.fillStyle=chromeGradient(y-14,48);ctx.fill();ctx.strokeStyle='#172334';ctx.lineWidth=2;ctx.stroke();ctx.restore();
  }

  function drawCover(img) {
    const r = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    ctx.drawImage(img, (W - img.naturalWidth * r)/2, (H - img.naturalHeight * r)/2, img.naturalWidth * r, img.naturalHeight * r);
  }
  function drawCoverRect(img, x, y, w, h) {
    const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
    if (!iw || !ih) return;
    const ir = iw / ih, tr = w / h;
    let sx = 0, sy = 0, sw = iw, sh = ih;
    if (ir > tr) { sw = ih * tr; sx = (iw - sw) / 2; }
    else { sh = iw / tr; sy = 0; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  function drawBackBtn() {
    menuPanel(50,40,190,68,false);
    drawOutlinedText('BACK', 155, 86, 28, '#fff', '#000', 5);
    ctx.save();ctx.strokeStyle='#dceeff';ctx.lineWidth=4;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(97,63);ctx.lineTo(84,74);ctx.lineTo(97,85);ctx.stroke();ctx.restore();
  }
  let crtLayer=null;
  function drawCRT() {
    if (!settings.crtEffect) return;
    if(!crtLayer){
      crtLayer=document.createElement('canvas');crtLayer.width=W;crtLayer.height=H;
      const g=crtLayer.getContext('2d');g.fillStyle='rgba(0,0,0,0.22)';
      for(let y=0;y<H;y+=4)g.fillRect(0,y,W,2);
    }
    ctx.drawImage(crtLayer,0,0);
  }

  // ==================== STAGE PARTICLE ENGINE ====================
  const STAGE_PARTICLES = {
    SILA:            { type: 'dust',     count: 55,  colors: ['#e5e7eb', '#d6d3d1', '#fcd34d'] },
    YAKSHA:          { type: 'dust',     count: 50,  colors: ['#fde68a', '#fef3c7', '#fbbf24'] },
    VAYU:            { type: 'mist',     count: 70,  colors: ['#e0f2fe', '#bae6fd', '#67e8f9'] },
    KRATING:         { type: 'dust',     count: 55,  colors: ['#fde047', '#fed7aa', '#ffffff'] },
    HOTEI:           { type: 'sparkles', count: 65,  colors: ['#f472b6', '#38bdf8', '#facc15', '#4ade80'] },
    HACHIMAN:        { type: 'embers',   count: 65,  colors: ['#fb923c', '#f59e0b', '#fef08a'] },
    HANUMAN:         { type: 'dust',     count: 60,  colors: ['#dcfce7', '#fde68a', '#86efac'] },
    ERAWAN:          { type: 'rain',     count: 130, colors: ['#cbd5e1', '#93c5fd', '#f8fafc'] },
    JUJAK:           { type: 'embers',   count: 85,  colors: ['#ff4500', '#ff9900', '#fde047', '#444444'] },
    'SPACE SHIP':    { type: 'sparkles', count: 55,  colors: ['#67e8f9', '#e0f2fe', '#ffffff'] },
    FALAK:           { type: 'void',     count: 65,  colors: ['#c084fc', '#9333ea', '#e9d5ff'] },
    CHAOS:           { type: 'embers',   count: 80,  colors: ['#ff4500', '#ff9900', '#ffd166', '#444444'] },
    TALAGAN:         { type: 'mist',     count: 60,  colors: ['#67e8f9', '#bae6fd', '#38bdf8'] },
    'DESERT OASIS':  { type: 'dust',     count: 55,  colors: ['#fde68a', '#fcd34d', '#ffffff'] },
    'FUTURE CITY':   { type: 'rain',     count: 110, colors: ['#67e8f9', '#f472b6', '#e2e8f0'] },
    WHIRO:           { type: 'embers',   count: 75,  colors: ['#dc2626', '#f97316', '#fca5a5', '#333333'] },
    RAHU:            { type: 'corona',   count: 55,  colors: ['#fbbf24', '#fde68a', '#f59e0b'] },
    MICTLANTECUHTLI: { type: 'wisps',    count: 60,  colors: ['#34d399', '#10b981', '#a7f3d0'] },
    TEMPLE:          {type:'petals',count:30,colors:['#f5b5cf','#fff1e8','#f8d0cc']},
    'BANGKOK STREET': {type:'rain',count:120,colors:['#a8d9ff','#c5abd8','#d8edf9']},
    'SEOUL WATERSIDE': {type:'mist',count:46,colors:['#c8e9fd','#d2f7ff','#97bfd7']},
    'THAI COUNTRYSIDE':{type:'petals',count:38,colors:['#e6c693','#f1dba7','#9bb470']},
    FOREST:{type:'petals',count:50,colors:['#92b76f','#d4c08d','#a3c184']},
    'AUSSIE BUSH':{type:'petals',count:35,colors:['#d8ae70','#b5c58e','#b99163']},
    'BLUE MOUNTAINS':{type:'mist',count:50,colors:['#c1d8ff','#e3f3ff','#8bb7d1']},
    ORBIT:{type:'sparkles',count:35,colors:['#b6dfff','#fff6d7','#d2c6ff']},
    HEAVEN:{type:'mist',count:50,colors:['#fff9d6','#d1e7ff','#ffffff']},
    'GLORY CLOUDS':{type:'mist',count:50,colors:['#fff5c9','#d4ecf6','#ffffff']},
    VENUS:{type:'sparkles',count:45,colors:['#ffbce9','#f5c4ff','#fff1de']},
    'GLORIOUS ARENA':{type:'sparkles',count:38,colors:['#99dcff','#ffd4bf','#fff']},
    'CAR PARK':{type:'rain',count:55,colors:['#b8d6e3','#cddcf0','#86a7d9']},
    'DANGER ZONE':{type:'sparkles',count:50,colors:['#ffce8a','#fb4c50','#faf0cb']}

  };

  let particles = [], activeParticleStage = null;
  function initStageParticles(stageId) {
    activeParticleStage = stageId;
    const cfg = STAGE_PARTICLES[stageId];
    particles = [];
    if (!cfg) return;
    for (let i = 0; i < cfg.count; i++) particles.push(spawnParticle(cfg, true));
  }
  function spawnParticle(cfg, randomY = false) {
    const color = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
    const x = Math.random() * W, y = randomY ? Math.random() * H : (['rain','petals'].includes(cfg.type) ? -20 : H + 15);
    let vx = 0, vy = 0, size = 3, alpha = 0.7;
    if (cfg.type === 'rain') { vx = -90 - Math.random()*40; vy = 900 + Math.random()*450; size = 16 + Math.random()*14; alpha = 0.35 + Math.random()*0.3; }
    else if(cfg.type==='petals'){vx=20+Math.random()*60;vy=42+Math.random()*55;size=4+Math.random()*6;alpha=.34+Math.random()*.35;}
    else if (cfg.type === 'embers') { vx = (Math.random()-0.35)*90; vy = -80 - Math.random()*160; size = 2.5 + Math.random()*4; alpha = 0.5 + Math.random()*0.45; }
    else if (cfg.type === 'void') { vx = (W/2 - x)*0.12 + (Math.random()-0.5)*30; vy = (220 - y)*0.12 + (Math.random()-0.5)*30; size = 2 + Math.random()*4.5; alpha = 0.45 + Math.random()*0.45; }
    else if (cfg.type === 'mist') { vx = 40 + Math.random()*60; vy = -12 - Math.random()*25; size = 3 + Math.random()*6; alpha = 0.25 + Math.random()*0.35; }
    else if (cfg.type === 'wisps') { vx = (Math.random()-0.5)*35; vy = -35 - Math.random()*55; size = 3.5 + Math.random()*5; alpha = 0.4 + Math.random()*0.45; }
    else if (cfg.type === 'sparkles') { vx = (Math.random()-0.5)*28; vy = -25 - Math.random()*40; size = 2.5 + Math.random()*4; alpha = 0.45 + Math.random()*0.45; }
    else if (cfg.type === 'corona') {
      const ang = Math.random()*Math.PI*2, spd = 25 + Math.random()*55;
      return { x: W/2 + Math.cos(ang)*(randomY ? Math.random()*500 : 120), y: 230 + Math.sin(ang)*(randomY ? Math.random()*350 : 90), vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd, size: 2 + Math.random()*3.5, alpha: 0.45 + Math.random()*0.4, color, phase: Math.random()*Math.PI*2 };
    } else { vx = 25 + Math.random()*45; vy = (Math.random()-0.5)*20; size = 2 + Math.random()*3; alpha = 0.35 + Math.random()*0.35; }
    return { x, y, vx, vy, size, alpha, color, phase: Math.random()*Math.PI*2 };
  }
  function updateAndDrawParticles(dt, stageId) {
    if(!stageMotion())return;
    if (activeParticleStage !== stageId) initStageParticles(stageId);
    const cfg = STAGE_PARTICLES[stageId];
    if (!cfg || !particles.length) return;
    ctx.save();
    for (let i = 0, n=Math.floor(particles.length*graphics().particles*ambientBudget); i < n; i++) {
      const p = particles[i]; p.phase += dt * 3;
      p.x += (p.vx + (cfg.type === 'wisps' ? Math.sin(p.phase)*28 : 0)) * dt;
      p.y += p.vy * dt;
      if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40 || (cfg.type === 'void' && Math.hypot(p.x - W/2, p.y - 220) < 40)) {
        particles[i] = spawnParticle(cfg, false); continue;
      }
      ctx.globalAlpha = p.alpha * .67 * (cfg.type === 'sparkles' ? (0.6 + 0.4 * Math.sin(p.phase * 2)) : 1);
      if (cfg.type === 'rain') { ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 6, p.y + p.size); ctx.stroke(); }
      else if(cfg.type==='petals'){ctx.fillStyle=p.color;ctx.beginPath();ctx.ellipse(p.x+Math.sin(p.phase)*14,p.y,p.size,p.size*.47,p.phase,0,TAU);ctx.fill();}
      else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill(); }
    }
    ctx.restore();
  }

  // ==================== SCREEN RENDERERS ====================
  // Photo-real art, with live menu UI rather than baked-in buttons.
  function menuTextSize(label,width,maxSize){return fitText(label,width,maxSize);}

  function menuAtmosphere(centerOpacity=.62, edgeOpacity=.12){
    const g=ctx.createLinearGradient(0,0,W,0);
    g.addColorStop(0,'rgba(3,7,14,'+edgeOpacity+')');
    g.addColorStop(.25,'rgba(3,7,14,'+centerOpacity+')');
    g.addColorStop(.75,'rgba(3,7,14,'+centerOpacity+')');
    g.addColorStop(1,'rgba(3,7,14,'+edgeOpacity+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    const v=ctx.createLinearGradient(0,0,0,190);
    v.addColorStop(0,'rgba(3,7,14,.68)');v.addColorStop(1,'rgba(3,7,14,0)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,190);
  }
  // Lightweight, cached optical textures. Their shape and opacity fade to
  // zero at every boundary, avoiding the old visible translucent rectangles.
  const opticalTextures=new Map();
  const LIGHT_COLORS=[[255,215,132],[128,210,255],[250,247,233]];
  function lightTexture(kind,color){
    const key=kind+':'+color;if(opticalTextures.has(key))return opticalTextures.get(key);
    const c=document.createElement('canvas');c.width=kind==='beam'?256:64;c.height=kind==='beam'?96:64;
    const cc=c.getContext('2d'),d=cc.createImageData(c.width,c.height),rgb=LIGHT_COLORS[color];
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      let a=0;
      if(kind==='beam'){
        const u=x/(c.width-1),v=Math.abs((y-(c.height-1)/2)/((c.height-1)/2));
        const w=.055+.84*Math.pow(u,.72),f=1-clamp01(v/w);
        a=Math.pow(f,2.2)*Math.pow(1-u,1.25)*Math.min(1,u/.035);
      }else{
        const r=Math.hypot(x-(c.width-1)/2,y-(c.height-1)/2)/(c.width/2);
        a=r<1?Math.pow(1-r,2.5):0;
      }
      const k=(y*c.width+x)*4;d.data[k]=rgb[0];d.data[k+1]=rgb[1];d.data[k+2]=rgb[2];d.data[k+3]=Math.round(255*a);
    }
    cc.putImageData(d,0,0);opticalTextures.set(key,c);return c;
  }
  function opticalBeam(x,y,angle,length,spread,opacity,color,g=ctx){
    if(opacity<=0)return;g.save();g.globalCompositeOperation='screen';g.globalAlpha=opacity;g.translate(x,y);g.rotate(angle);g.drawImage(lightTexture('beam',color),0,-spread/2,length,spread);g.restore();
  }
  function opticalBloom(x,y,r,opacity,color,g=ctx){
    g.save();g.globalCompositeOperation='screen';g.globalAlpha=opacity;g.drawImage(lightTexture('bloom',color),x-r,y-r,r*2,r*2);g.restore();
  }
  const lightSeed=(i,n)=>{const q=Math.sin((i+1)*127.1+(n+1)*311.7)*43758.5453;return q-Math.floor(q);};
  function drawLightMotes(t,left,top,w,h,title=false,strength=1){
    if(settings.reducedMotion)return;
    ctx.save();ctx.globalCompositeOperation='screen';
    const total=title?53:72;
    for(let i=0;i<total;i++){
      const a=lightSeed(i,1),b=lightSeed(i,2),c=lightSeed(i,3),d=lightSeed(i,4),e=lightSeed(i,5),life=(a+t*(.035+.018*b))%1,envelope=Math.min(1,life*8,(1-life)*8);
      let px,py;
      if(title){
        // Keep the faces and title graphics clear: sky band, outside edges,
        // and the reflected platform lights below the fighters.
        if(i<32){px=.012+.976*b+Math.sin(t*.25+i)*.014;py=.008+.086*(1-life);}
        else if(i<46){px=(i%2?.965:.035)+Math.sin(t*.18+i)*.012;py=.18+.62*(1-life);}
        else{px=.12+.76*b+Math.sin(t*.18+i)*.02;py=.89+.075*(1-life);}
      }else{
        px=.015+.97*b+.034*Math.sin(t*.20+i);py=.04+.92*(1-life);
      }
      const x=left+w*px,y=top+h*py,col=i%3,rad=(2.3+3.8*c)*strength,alpha=envelope*(.42+.35*Math.sin(t*(.8+d*.7)+i)**2)*strength;
      ctx.globalAlpha=alpha*.75;ctx.drawImage(lightTexture('bloom',col),x-rad*3,y-rad*3,rad*6,rad*6);
      ctx.globalAlpha=alpha;ctx.fillStyle=['#ffe2a0','#b1e7ff','#fff5dd'][col];
      ctx.beginPath();ctx.arc(x,y,Math.max(.9,rad*.36),0,TAU);ctx.fill();
      if(e>.82){ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.15;ctx.globalAlpha=alpha*.6;ctx.beginPath();ctx.moveTo(x,y-rad*1.5);ctx.lineTo(x,y+rad*1.5);ctx.moveTo(x-rad*.9,y);ctx.lineTo(x+rad*.9,y);ctx.stroke();}
    }
    ctx.restore();
  }
  // Separate, feathered sky lighting for the approved ten-athlete image.
  // Render at half resolution then composite over the artwork; no effect
  // may cover a fighter's face, equipment or the main wordmark.
  let titleLightLayer=null;
  function prepareTitleLights(bg){
    if(titleLightLayer?.asset===bg)return titleLightLayer;
    const w=836,h=471,mask=document.createElement('canvas'),surface=document.createElement('canvas');
    mask.width=surface.width=w;mask.height=surface.height=h;
    const mc=mask.getContext('2d');
    for(const p of prepareTitleSky(bg)){
      mc.drawImage(p.mask,p.x*w/bg.naturalWidth,p.y*h/bg.naturalHeight,p.w*w/bg.naturalWidth,p.h*h/bg.naturalHeight);
    }
    // Light shafts and stars use the sky mask; the logo glints are drawn
    // separately in a handful of precise positions.
    titleLightLayer={asset:bg,w,h,mask,surface,g:surface.getContext('2d'),lastTick:-1};
    return titleLightLayer;
  }
  function drawStarfield(g,t,w,h){
    // Two parallax dust bands plus distant, gently twinkling stars.
    // Seeded positions make the motion reproducible and independent of FPS.
    for(let i=0;i<210;i++){
      const a=lightSeed(i,9),b=lightSeed(i,10),c=lightSeed(i,11),d=lightSeed(i,12),e=lightSeed(i,13);
      const near=i>=145,life=(b+t*(near?.052+.028*c:.011+.017*c))%1;
      const side=a<.5?-1:1;
      const span=near?.46:.49;
      const nx=side<0?span*(a*2):1-span*((a-.5)*2);
      const x=w*(nx+side*.026*Math.sin(t*.13+d*TAU)+side*(near?.08:.025)*(life-.5));
      const y=h*(.015+(near?.34:.26)*(1-life));
      const fade=Math.min(1,life*9,(1-life)*9),twinkle=.52+.48*Math.pow(.5+.5*Math.sin(t*(.6+1.3*d)+e*TAU),2);
      const r=near?1.1+1.6*c:.48+.85*c,alpha=fade*twinkle*(near?.85:.68),col=i%3;
      g.globalAlpha=alpha;
      g.fillStyle=['#ffe3ac','#b6e4ff','#fff9e8'][col];
      g.beginPath();g.arc(x,y,r*.58,0,TAU);g.fill();
      if(near||e>.90){
        g.globalAlpha=alpha*.8;g.drawImage(lightTexture('bloom',col),x-r*4,y-r*4,r*8,r*8);
      }
      if(near&&e>.83){
        g.globalAlpha=alpha*.68;g.strokeStyle=g.fillStyle;g.lineWidth=.65;
        g.beginPath();g.moveTo(x,y-r*2.4);g.lineTo(x,y+r*2.4);g.moveTo(x-r*1.45,y);g.lineTo(x+r*1.45,y);g.stroke();
      }
    }
  }
  function drawTitleLights(bg,t,left,top,w,h){
    if(settings.reducedMotion)return;
    const L=prepareTitleLights(bg),g=L.g,u=L.w,v=L.h,tick=Math.floor(t*30);
    if(L.lastTick!==tick){
      L.lastTick=tick;g.clearRect(0,0,u,v);
      // Sweeping softly pulsing rays from behind the central athletes.
      // The mask feathers light away before the silhouettes.
      for(let j=0;j<5;j++){
        const phase=j*1.21,alpha=(.36+.12*Math.sin(t*.39+phase))*(1-j*.065);
        const angleL=Math.PI-(.19+j*.115)+Math.sin(t*.16+phase)*.13;
        const angleR=.15+j*.125+Math.sin(t*.15+phase+1.2)*.13;
        opticalBeam(u*.525,v*.054,angleL,u*.57,v*(.19+j*.025),alpha,0,g);
        opticalBeam(u*.535,v*.045,angleR,u*.55,v*(.18+j*.022),alpha*.83,j%2?2:1,g);
      }
      g.save();g.globalCompositeOperation='screen';drawStarfield(g,t,u,v);g.restore();
      g.globalCompositeOperation='destination-in';g.globalAlpha=1;g.drawImage(L.mask,0,0);
      g.globalCompositeOperation='source-over';
    }
    ctx.save();ctx.globalCompositeOperation='screen';ctx.drawImage(L.surface,left,top,w,h);ctx.restore();
    // Precisely located, gently breathing glints at existing highlights on
    // the chrome logo. They illuminate, but never move or reshape the type.
    const glints=[[.289,.554,0],[.748,.562,1],[.515,.765,0]];
    for(const [i,[x,y,c]] of glints.entries()){
      const q=Math.pow(.5+.5*Math.sin(t*.83+i*2.15),5),sx=left+x*w,sy=top+y*h,r=h*(.019+.016*q);
      opticalBloom(sx,sy,r,.22+.50*q,c);
      if(q>.05){ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=q*.48;ctx.strokeStyle=c===1?'#dceeff':'#fff2cb';ctx.lineWidth=1.25;ctx.beginPath();
        ctx.moveTo(sx-r*1.15,sy);ctx.lineTo(sx+r*1.15,sy);ctx.moveTo(sx,sy-r*.8);ctx.lineTo(sx,sy+r*.8);ctx.stroke();ctx.restore();}
    }
    // Foreground flecks float over just the reflective platform and the
    // margin. Keep the ten approved fighters and all faces fully clear.
    for(let i=0;i<26;i++){
      const a=lightSeed(i,15),b=lightSeed(i,16),c=lightSeed(i,17),life=(a+t*(.035+.021*b))%1;
      const x=left+w*(.035+.93*b+.013*Math.sin(t*.24+i)),y=top+h*(.949+.037*(1-life));
      const alpha=Math.min(1,life*9,(1-life)*9)*(.25+.50*c);
      opticalBloom(x,y,4+6*c,alpha*.7,i%3);
    }
  }
  function drawMenuLights(t,strength=1){
    if(settings.reducedMotion)return;
    // Moving amber and blue shafts stay near the edges. All menu labels are
    // drawn afterward, so this atmosphere cannot cover controls.
    for(let i=0;i<3;i++){
      opticalBeam(W*(.045+i*.10),-20,-.04+Math.PI*.39+Math.sin(t*.14+i)*.24,H*(.90+i*.12),180+i*60,(.20+i*.025)*strength,0);
      opticalBeam(W*(.955-i*.10),-20,Math.PI*.61+Math.sin(t*.16+i+2)*.24,H*(.90+i*.12),180+i*60,(.22+i*.02)*strength,1);
    }
    drawLightMotes(t,0,0,W,H,false,.82*strength);
  }

  // Animate the approved title's actual clouds, not unrelated rectangular
  // overlays. Each polygon is safely inside a portion of open sky, with a
  // distance-feathered alpha mask. The original logo and fighters are static.
  const TITLE_ART_SIG=[2790351,"0mJZT9XYHC2qqooId1UcUuKIJdRJ7ZrSqxWtYjWKwipLSjCRAvtWPKlVVLGqdoWsVmoli9LewW4LAA=="];
  // Coordinates in the exact 1672 x 941 approved composition. Curves stop
  // well short of hair and faces; even the moving sampling stays in sky.
  const TITLE_SKY_REGIONS=[
    {outline:[[0,0],[700,0],[700,33],[592,48],[511,60],[483,87],[375,87],[342,108],[230,105],[195,170],[100,180],[66,217],[24,242],[0,254]],feather:23,amplitude:27,phase:.3},
    {outline:[[1002,0],[1672,0],[1672,265],[1638,235],[1605,195],[1450,186],[1410,147],[1310,149],[1260,88],[1138,81],[1110,49],[1002,40]],feather:23,amplitude:28,phase:2.1},
  ];
  let titleSkyAsset=null,titleSkyPatches=[];
  function prepareTitleSky(bg){
    if(titleSkyAsset===bg)return titleSkyPatches;
    titleSkyAsset=bg;titleSkyPatches=[];titleLightLayer=null;
    const uri=assetData['UI:TITLE_SCREEN'];
    // Masks belong to the approved composition. Custom title art is displayed
    // intact rather than risk distorting a new logo or character.
    if(!assetSigMatches('UI:TITLE_SCREEN',TITLE_ART_SIG))return titleSkyPatches;
    const iw=bg.naturalWidth,ih=bg.naturalHeight;
    for(const def of TITLE_SKY_REGIONS){
      const pts=def.outline.map(([x,y])=>[x*iw/1672,y*ih/941]);
      const x=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[0])))),y=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1]))));
      const w=Math.min(iw-x,Math.ceil(Math.max(...pts.map(p=>p[0])))-x),h=Math.min(ih-y,Math.ceil(Math.max(...pts.map(p=>p[1])))-y);
      if(w<2||h<2)continue;
      const mask=document.createElement('canvas'),surface=document.createElement('canvas');
      mask.width=surface.width=w;mask.height=surface.height=h;
      const mc=mask.getContext('2d'),data=mc.createImageData(w,h),rgba=data.data,feather=def.feather*iw/1672;
      const edges=pts.map((a,i)=>{const b=pts[(i+1)%pts.length],dx=b[0]-a[0],dy=b[1]-a[1];return {a,b,dx,dy,d:dx*dx+dy*dy};});
      for(let py=0;py<h;py++)for(let px=0;px<w;px++){
        const xx=x+px+.5,yy=y+py+.5;let inside=false,dist2=Infinity;
        for(const e of edges){
          const [ax,ay]=e.a,[bx,by]=e.b;
          if((ay>yy)!==(by>yy)&&xx<(bx-ax)*(yy-ay)/(by-ay)+ax)inside=!inside;
          const q=e.d?Math.max(0,Math.min(1,((xx-ax)*e.dx+(yy-ay)*e.dy)/e.d)):0;
          const d2=(xx-ax-q*e.dx)**2+(yy-ay-q*e.dy)**2;
          if(d2<dist2)dist2=d2;
        }
        if(!inside)continue;
        // Fade to zero before the boundary; even a moving patch's rectangular
        // backing is fully transparent along every edge.
        const t=Math.max(0,Math.min(1,(Math.sqrt(dist2)-2)/feather)),k=(py*w+px)*4;
        rgba[k]=rgba[k+1]=rgba[k+2]=255;rgba[k+3]=Math.round(255*t*t*(3-2*t));
      }
      mc.putImageData(data,0,0);titleSkyPatches.push({x,y,w,h,mask,surface,ctx:surface.getContext('2d'),amplitude:def.amplitude*iw/1672,phase:def.phase});
    }
    return titleSkyPatches;
  }
  function drawTitleSky(bg,t,left,top,width,height){
    if(settings.reducedMotion)return;
    const iw=bg.naturalWidth,ih=bg.naturalHeight;
    for(const p of prepareTitleSky(bg)){
      const a=p.amplitude,ph=p.phase;
      const dx=a*(.69*Math.sin(t*.24+ph)+.31*Math.sin(t*.105+ph*.6));
      const dy=a*.40*Math.sin(t*.15+ph*1.6);
      const zoom=1.024+.023*(1+Math.sin(t*.17+ph));
      const sw=p.w/zoom,sh=p.h/zoom;
      const sx=Math.max(0,Math.min(iw-sw,p.x+(p.w-sw)/2+dx));
      const sy=Math.max(0,Math.min(ih-sh,p.y+(p.h-sh)/2+dy));
      // Local cloud billowing: eight softly varying horizontal bands sample
      // the original cloud artwork with a mild wave. Shared boundaries and
      // 1px overlap prevent seams. The outer mask stays fixed.
      const tick=Math.floor(t*24),pc=p.ctx;
      if(p.lastTick!==tick){p.lastTick=tick;pc.clearRect(0,0,p.w,p.h);pc.globalCompositeOperation='source-over';
        const bands=12;
        for(let k=0;k<bands;k++){
          const y0=Math.floor(k*p.h/bands),y1=Math.min(p.h,Math.ceil((k+1)*p.h/bands)+1);
          const wave=a*.14*Math.sin(t*.26+k*.28+ph);
          const wx=Math.max(0,Math.min(iw-sw,sx+wave));
          const yy=sy+y0*sh/p.h,bh=(y1-y0)*sh/p.h;
          pc.drawImage(bg,wx,yy,sw,bh,0,y0,p.w,y1-y0);
        }
        pc.globalCompositeOperation='destination-in';pc.drawImage(p.mask,0,0);pc.globalCompositeOperation='source-over';}
      ctx.drawImage(p.surface,left+p.x*width/iw,top+p.y*height/ih,p.w*width/iw,p.h*height/ih);
    }
  }

  function approvedTitleMatches(){
    return assetSigMatches('UI:TITLE_SCREEN',TITLE_ART_SIG);
  }
  // GLORIOUS studio opening: a one-time presentation on each page load.
  // The original title asset remains unchanged. The reveal plate is used
  // only during the short entrance, behind the exact extracted wordmark.
  const STUDIO_DATA=(()=>{try{return JSON.parse(document.getElementById('packed-studio-data')?.textContent||'{}');}catch(e){return {};}})();
  const studioImages={};
  let studioElapsed=0,studioWaiting=0,studioRevealing=false,studioLayers=null;
  const STUDIO_END=17.2,studioEase=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  function studioImage(key){
    if(!studioImages[key]&&STUDIO_DATA[key]){const im=new Image();im.src=STUDIO_DATA[key];studioImages[key]=im;}
    return studioImages[key];
  }
  function studioPreload(){for(const k of ['chatgpt','studio','plate'])studioImage(k);getImg('UI:TITLE_SCREEN');}
  function finishStudioIntro(){
    if(screen!=='studio_intro')return;
    studioElapsed=STUDIO_END;studioGain=1;studioRevealing=true;screen='title';titleIdle=0;
    startMusic('title');
    // Release the opening-only canvases and decoded images.
    studioLayers=null;for(const k of Object.keys(studioImages))delete studioImages[k];
  }
  function advanceStudio(elapsed){
    if(document.hidden)return;
    const step=Math.min(.25,Math.max(0,elapsed));
    if(studioElapsed===0&&!isImgReady(studioImage('chatgpt'))&&studioWaiting<2){studioWaiting+=step;return;}
    studioElapsed+=step;
    if(studioElapsed>=15){
      if(!studioRevealing){studioRevealing=true;studioGain=0;startMusic('title');}
      studioGain=studioEase((studioElapsed-15)/.8);applyMusicVolume();
    }
    if(studioElapsed>=STUDIO_END)finishStudioIntro();
  }
  function studioImageCard(im,maxW,maxH,a){
    if(!isImgReady(im))return;
    const r=Math.min(maxW/im.naturalWidth,maxH/im.naturalHeight);
    ctx.globalAlpha=a;ctx.drawImage(im,(W-im.naturalWidth*r)/2,(H-im.naturalHeight*r)/2,im.naturalWidth*r,im.naturalHeight*r);
  }
  function studioText(label,y,size,alpha,color='#fff',weight=400){
    ctx.globalAlpha=alpha;ctx.font=weight+' '+size+'px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(label,W/2,y);
  }
  function makeStudioLayers(bg,plate){
    if(studioLayers)return studioLayers;
    const cw=bg.naturalWidth,ch=bg.naturalHeight;if(cw!==1672||ch!==941)return null;
    const create=()=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;return c;};
    // Manually traced silhouette from the unchanged approved original.
    const polygon=[[214,636],[221,629],[363,605],[387,555],[405,535],[428,524],[452,518],[482,515],[505,518],[522,529],[526,536],[530,522],[582,520],[599,528],[602,541],[617,529],[641,521],[675,518],[704,521],[724,529],[739,542],[744,551],[753,521],[793,519],[826,521],[848,531],[862,546],[866,557],[866,522],[912,521],[923,530],[932,524],[956,521],[991,522],[1016,530],[1032,545],[1038,553],[1038,523],[1080,523],[1095,550],[1098,523],[1147,523],[1161,548],[1168,535],[1185,526],[1210,522],[1240,522],[1268,531],[1287,546],[1300,572],[1307,603],[1450,628],[1455,638],[1450,647],[1438,653],[1337,670],[1352,706],[1360,732],[1358,747],[1345,760],[1324,767],[1301,765],[1287,763],[1299,815],[1302,829],[1297,839],[1287,843],[1240,834],[1170,823],[1094,812],[1006,805],[917,801],[835,799],[752,801],[660,807],[581,815],[489,828],[420,838],[374,844],[360,840],[355,830],[372,763],[351,767],[337,764],[326,756],[321,744],[324,728],[343,667],[228,658],[218,651],[213,642]];
    const path=new Path2D();for(let i=0;i<polygon.length;i++){const [x,y]=polygon[i];i?path.lineTo(x,y):path.moveTo(x,y);}path.closePath();
    const mark=create(),mg=mark.getContext('2d');mg.save();mg.clip(path);mg.drawImage(bg,0,0);mg.restore();
    const back=create(),bc=back.getContext('2d');bc.drawImage(bg,0,0);
    // The generated clean plate is confined to the former wordmark region,
    // preserving all visible faces, costumes, and the original sky.
    if(isImgReady(plate)){
      const m=create(),mc=m.getContext('2d');
      mc.fillStyle='#fff';mc.strokeStyle='#fff';mc.lineWidth=22;mc.lineJoin='round';mc.fill(path);mc.stroke(path);
      const layer=create(),lc=layer.getContext('2d');lc.drawImage(plate,0,0,cw,ch);
      lc.globalCompositeOperation='destination-in';lc.filter='blur(5px)';lc.drawImage(m,0,0);lc.filter='none';lc.globalCompositeOperation='source-over';
      bc.drawImage(layer,0,0);
    }else return null;
    return studioLayers={mark,back};
  }
  function drawStudioIntro(){
    const t=studioElapsed;ctx.save();ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
    if(t<15){
      const local=t%5,a=studioEase(local/1.05)*studioEase((5-local)/1.05);
      if(t<5){
        studioImageCard(studioImage('chatgpt'),740,340,a);
        studioText('Development assistance',H/2+165,29,a*.79,'#d1d5db');
      }else if(t<10)studioImageCard(studioImage('studio'),850,850,a);
      else{
        studioText('The Final Minutes',H/2-46,88,a,'#fff',500);
        studioText('Presents',H/2+70,43,studioEase((local-.7)/.9)*studioEase((5-local)/1.05),'#dce4ed',400);
      }
    }else{
      const bg=getImg('UI:TITLE_SCREEN'),r=t-15;
      if(isImgReady(bg)){
        const scale=Math.min(W/bg.naturalWidth,890/bg.naturalHeight),w=bg.naturalWidth*scale,h=bg.naturalHeight*scale,left=(W-w)/2;
        const layers=approvedTitleMatches()&&makeStudioLayers(bg,studioImage('plate'));
        if(layers&&!settings.reducedMotion){
          ctx.globalAlpha=studioEase(r/.92);ctx.drawImage(layers.back,left,0,w,h);
          const z=.35+.65*(1-Math.pow(1-Math.min(1,r/1.12),3));
          const cx=left+836*scale,cy=675*scale;ctx.save();ctx.globalAlpha=studioEase(r/.24);ctx.translate(cx,cy);ctx.scale(z,z);ctx.translate(-cx,-cy);ctx.drawImage(layers.mark,left,0,w,h);ctx.restore();
          // Restore every pixel of the approved composite before navigation.
          ctx.globalAlpha=studioEase((r-1.12)/.55);ctx.drawImage(bg,left,0,w,h);
        }else{ctx.globalAlpha=studioEase(r/1.15);ctx.drawImage(bg,left,0,w,h);}
        ctx.globalAlpha=studioEase((r-1.6)/.6);const pad=ctx.createLinearGradient(0,0,W,0);pad.addColorStop(0,'#180c17');pad.addColorStop(.5,'#080b15');pad.addColorStop(1,'#091827');ctx.fillStyle=pad;ctx.fillRect(0,890,W,H-890);
      }
    }
    ctx.globalAlpha=1;
    ctx.textAlign='right';ctx.textBaseline='middle';ctx.font='22px Arial, sans-serif';ctx.fillStyle='rgba(218,227,235,.66)';
    ctx.fillText((!audioUnlocked?'CLICK TO ENABLE SOUND  ·  ':'')+'ESC / ○  SKIP',W-38,H-35);
    ctx.restore();
  }

  function drawTitleScreen(t) {
    const bg = getImg('UI:TITLE_SCREEN');
    if (isImgReady(bg)) {
      // Fit (never crop or cover) the approved title art above the live navigation.
      const pad=ctx.createLinearGradient(0,0,W,0);
      pad.addColorStop(0,'#180c17');pad.addColorStop(.5,'#080b15');pad.addColorStop(1,'#091827');
      ctx.fillStyle=pad;ctx.fillRect(0,0,W,H);
      const r=Math.min(W/bg.naturalWidth,890/bg.naturalHeight);
      const w=bg.naturalWidth*r,h=bg.naturalHeight*r;
      const left=(W-w)/2;ctx.drawImage(bg,left,0,w,h);
      if(!settings.reducedMotion&&graphics().hz>0){if(approvedTitleMatches())drawTitleLights(bg,t,left,0,w,h);else drawLightMotes(t,left,0,w,h,true,.7);}
    }
    else { ctx.fillStyle = '#090d1c'; ctx.fillRect(0, 0, W, H); drawOutlinedText('GLORIOUS', W/2, 460, 140, '#ffcc33', '#000', 12); }
    const shade=ctx.createLinearGradient(0,890,0,H);
    shade.addColorStop(0,'rgba(5,9,16,0)');shade.addColorStop(.35,'rgba(5,9,16,.64)');shade.addColorStop(1,'rgba(5,9,16,.94)');
    ctx.fillStyle=shade;ctx.fillRect(0,890,W,H-890);
    TITLE_LABELS.forEach((lbl, i) => {
      const bx=W/2-770+i*390, by=TITLE_BUTTON_Y, bw=370, bh=TITLE_BUTTON_H, active=i===titleIdx;
      menuPanel(bx,by,bw,bh,active,'#f6d18a');
      drawOutlinedText(lbl,bx+bw/2,by+56,menuTextSize(lbl,bw-24,34),active?'#ffdfa1':'#edf5ff','#07101d',4);
    });
    if(autoFullscreenPending&&!isGameFullscreen())drawOutlinedText('CLICK OR PRESS ENTER TO START FULLSCREEN',W/2,1043,21,'#c7d7e8','#07101a',3);
  }


  function drawConfigScreen() {
    menuBackdrop('CONFIG_BG',.52,.13);
    drawBackBtn();
    metalText('CONFIGURATION',W/2,133,92);
    drawOutlinedText('CONTROL INTERFACE', W/2, 232, 34, '#38bdf8', '#000', 6);
    CONTROL_INTERFACES.forEach((iface, i) => {
      const bx = W/2 - 620 + i * 315, by = 270, bw = 295, bh = 86, active = settings.controlInterface === iface||configIdx===i;
      menuPanel(bx,by,bw,bh,active);
      drawOutlinedText(iface, bx + bw/2, by + 54, menuTextSize(iface,bw-30,24), active ? '#ffcc33' : '#fff', '#000', 5);
    });
    ['CONFIGURE KEYBOARD', 'CONFIGURE CONTROLLER', 'CONFIGURE TOUCH SCREEN', 'IPHONE CONTROLLER'].forEach((label, i) => {
      const col = i % 2, row = Math.floor(i / 2), bx = W/2 - 510 + col * 530, by = 450 + row * 160, bw = 490, bh = 120;
      menuPanel(bx,by,bw,bh,configIdx===i+4);
      drawOutlinedText(label, bx + bw/2, by + 72, menuTextSize(label,bw-34,32), '#fff', '#000', 6);
    });
  }

  function drawMapScreen() {
    menuBackdrop('CONFIG_BG',.72,.15);
    drawBackBtn();
    drawOutlinedText(`MAP: ${activeMapMode.replace('_',' ')}`, W/2, 108, 56, '#ffcc33', '#000', 9);
    drawOutlinedText(activeMapMode === 'TOUCH' ? 'CLICK AN ACTION TO SET ON-SCREEN LABEL' : 'CLICK AN ACTION, THEN PRESS ANY KEY / BUTTON', W/2, 158, 24, '#38bdf8', '#000', 5);
    MAP_ACTIONS.forEach((act, i) => {
      const ry = 185 + i * 82, isWait = waitingBind && mapRowIdx === i;
      menuPanel(W/2-440,ry,880,68,mapRowIdx===i,isWait?'#ff3b5c':'#38bdf8');
      drawOutlinedText(ACTION_LABELS[act], W/2 - 400, ry + 44, 26, '#fff', '#000', 5, 'left');
      let val = activeMapMode === 'KEYBOARD' ? settings.keyMap[act]
        : activeMapMode === 'CONTROLLER' ? (PAD_LABELS[settings.padMap[act]] || `BTN ${settings.padMap[act]}`)
        : activeMapMode === 'IPHONE_PAD' ? (PAD_LABELS[settings.iphonePadMap[act]] || `BTN ${settings.iphonePadMap[act]}`)
        : settings.touchLabels[act];
      drawOutlinedText(isWait ? 'PRESS INPUT...' : val, W/2 + 400, ry + 44, 26, isWait ? '#ff4d6d' : '#ffcc33', '#000', 5, 'right');
    });
  }

  // The layout and control hit-testing use the same geometry. Until a boss is
  // actually unlocked, no slot, thumbnail, silhouette or exposed name exists.
  function selectLayout(){
    const bosses=BOSSES.map((d,i)=>({def:d,index:PLAYABLE_ROSTER.length+i})).filter(b=>unlockedBosses[b.def.id]);
    const hasBoss=bosses.length>0,cw=136,ch=hasBoss?181:262,gx=12,gy=12,totalW=7*cw+6*gx;
    const x0=(W-totalW)/2,y0=143,tiles=PLAYABLE_ROSTER.map((def,index)=>({def,index,row:Math.floor(index/7),x:x0+(index%7)*(cw+gx),y:y0+Math.floor(index/7)*(ch+gy),w:cw,h:ch,boss:false}));
    const rows=[tiles.slice(0,7),tiles.slice(7,14),tiles.slice(14,21)];
    if(hasBoss){
      const bw=226,bh=185,bgap=19,bx=(W-(bosses.length*bw+(bosses.length-1)*bgap))/2,by=y0+3*ch+2*gy+57;
      const bt=bosses.map((b,i)=>({...b,row:3,x:bx+i*(bw+bgap),y:by,w:bw,h:bh,boss:true}));rows.push(bt);tiles.push(...bt);
    }
    return {rows,tiles,hasBoss};
  }
  function moveSelection(dx,dy){
    const layout=selectLayout(),tile=layout.tiles.find(t=>t.index===selectIdx)||layout.tiles[0],row=layout.rows[tile.row];
    let next=tile;
    if(dy){
      const r=layout.rows[(tile.row+dy+layout.rows.length)%layout.rows.length],cx=tile.x+tile.w/2;
      next=r.reduce((best,t)=>Math.abs(t.x+t.w/2-cx)<Math.abs(best.x+best.w/2-cx)?t:best,r[0]);
    }else if(dx){const at=row.findIndex(t=>t.index===tile.index);next=row[(at+dx+row.length)%row.length];}
    if(next.index!==selectIdx){selectCursor(next.index);playSFX('tick');}
  }
  // Clothing regions traced on the approved front-card artwork, in a
  // normalized 300 x 480 coordinate space. Skin, hair, background and
  // divine figures are outside the polygons. Artwork is never stretched.
  const CARD_GARMENTS={
    BAEKHO:[[105,141,127,144,141,192,177,196,196,174,215,171,231,188,241,218,229,236,193,266,179,292,161,285,121,281,91,265,105,243,122,231,116,181],[62,337,93,329,105,344,80,378,58,391,49,382],[218,264,246,267,255,290,247,321,228,299]],
    CHAOS:[[111,157,137,154,149,169,165,155,190,161,205,182,188,216,187,245,201,292,172,308,149,274,129,310,92,298,106,252,107,208,94,188],[87,331,111,327,118,352,99,391,82,429,52,429,68,400],[176,329,202,327,216,362,237,430,211,438,190,396],[66,182,81,167,93,196,88,212,75,219],[190,207,212,189,224,206,204,229]],
    CHEONGRYONG:[[108,142,128,149,140,195,178,206,200,185,218,199,220,216,182,240,166,270,154,291,125,289,98,277,81,265,109,231],[79,337,100,332,94,352,66,387,45,402,48,388],[238,272,251,279,267,309,258,321,235,302]],
    DOKKAEBI:[[109,137,123,140,143,151,164,170,187,157,200,169,208,184,190,209,159,235,174,255,161,269,124,256,112,232,107,197],[34,183,62,174,91,193,107,242,99,276,69,286,49,253],[167,267,194,257,235,280,251,310,242,329,217,316,194,304]],
    DUMANGAN:[[109,150,136,160,151,170,174,155,192,155,217,181,206,200,191,201,193,239,185,256,200,276,217,312,186,338,160,311,145,333,118,327,80,310,86,283,110,250,113,203,101,192],[83,326,105,330,109,367,98,392,66,413,64,397],[192,333,212,329,229,383,239,426,218,434,202,411],[71,180,82,182,92,201,81,210,69,202],[206,214,224,214,222,241,209,244]],
    ERAWAN:[[96,151,116,160,130,174,156,180,174,163,190,154,200,171,191,204,209,231,194,257,169,276,146,245,109,257,96,226],[62,260,89,255,111,274,99,312,71,339,51,321],[210,302,231,290,248,316,273,350,251,357,222,336],[32,351,57,335,79,357,59,413,19,423,19,403]],
    HACHIMAN:[[107,157,130,150,142,167,155,181,174,161,194,156,212,170,218,184,207,194,190,192,193,249,202,279,226,331,239,383,251,420,237,427,224,394,197,354,175,299,160,281,133,287,108,308,125,328,116,345,99,344,74,310,81,291,112,246,118,207,114,186,104,179]],
    HAETAE:[[111,153,130,145,145,158,166,152,190,144,205,160,204,186,184,191,179,231,199,249,228,276,269,299,272,310,249,311,204,288,209,326,247,366,223,389,195,365,177,347,159,381,139,356,123,382,91,351,88,322,101,272,115,222,101,194],[85,386,109,399,100,425,83,442,76,435],[152,400,173,406,173,431,159,445,151,432]],
    HANUMAN:[[105,143,122,163,146,170,174,146,191,138,198,153,187,191,169,222,151,235,128,228,100,210,91,191],[171,225,204,210,213,242,200,262,184,264],[186,241,214,248,244,283,234,296,208,290],[58,207,73,194,89,207,103,234,87,252,65,242],[174,96,196,96,200,115,185,120]],
    HOTEI:[[104,161,128,157,138,172,150,183,168,172,183,159,203,164,216,179,208,199,195,202,192,241,204,266,219,309,205,329,185,316,164,338,143,337,118,318,100,331,77,317,96,273,106,241,105,210,92,197]],
    HYEONMU:[[112,149,132,154,144,172,161,183,182,163,204,151,220,169,218,189,192,197,192,227,211,259,228,280,204,291,184,273,170,309,155,312,131,298,117,286,102,280,101,264,111,234,110,198,101,176],[29,310,52,294,72,306,58,334,43,357,26,358],[232,335,253,325,277,350,287,373,278,385,258,366]],
    JUJAK:[[100,144,124,150,138,168,151,183,173,162,190,150,202,158,203,182,191,208,177,233,161,242,143,238,113,229,106,207,105,177],[74,275,100,277,109,298,98,325,76,350,59,384,34,400,28,390,39,361,57,331]],
    KRATING:[[99,110,126,96,140,116,151,147,177,162,190,128,199,117,215,136,217,175,192,210,186,248,163,284,144,268,130,280,117,258,122,227,121,201,98,179],[75,234,100,240,116,259,98,294,71,311,44,300,49,272],[219,234,245,232,270,262,277,283,255,299,231,283]],
    MALINGEE:[[100,125,126,117,144,137,158,153,174,128,195,119,225,149,225,180,200,205,199,240,228,274,253,310,267,355,244,340,219,317,211,363,228,405,249,438,223,445,202,428,184,369,169,313,139,290,116,316,99,378,81,433,58,446,38,432,57,409,79,365,83,316,51,344,26,348,46,309,77,271,107,236,107,195,86,185],[61,201,76,194,92,206,81,229,63,222],[217,191,237,187,251,221,246,249,230,249]],
    MICTLANTECUHTLI:[[97,283,124,280,148,293,177,284,208,290,219,339,217,389,215,420,224,479,185,479,175,410,155,381,142,417,127,479,102,479,99,421,90,362,79,333],[51,267,71,259,80,281,90,326,73,340,58,318],[218,268,229,262,239,302,245,325,228,339,219,305]],
    OGUN:[[103,153,130,144,143,151,158,172,181,155,204,143,209,164,208,200,191,215,192,243,232,277,292,301,291,348,259,353,226,326,212,360,261,392,231,405,193,378,169,385,151,350,140,394,115,377,108,343,86,378,71,348,66,322,86,281,108,242,98,204,89,188],[80,372,105,390,98,437,82,456,69,437],[171,381,194,394,208,431,217,463,190,460,179,437],[61,176,78,176,97,216,83,238,70,226],[202,200,221,195,236,240,224,264,204,244]],
    PAYAK:[[103,132,128,140,139,174,159,180,178,163,190,151,210,170,214,197,189,219,171,248,181,260,201,247,212,266,190,297,162,302,139,322,115,313,97,327,63,309,48,337,30,328,50,300,95,270,110,245,94,219,116,198,99,185],[44,167,70,160,102,184,113,204,95,232,63,239,44,224],[229,315,251,306,276,324,299,359,299,399,275,382,255,354]],
    RAHU:[[79,135,103,125,128,142,143,160,175,150,196,145,220,175,225,196,207,205,189,186,179,206,141,201,126,192,105,193,92,231,42,232,37,207,49,172],[80,307,110,309,142,316,171,309,208,312,231,361,238,421,243,479,204,479,180,438,164,448,153,479,108,479,88,435,66,405,73,361],[46,296,65,289,81,324,70,350,54,346],[228,302,243,297,260,344,243,356]],
    SILA:[[104,143,121,135,135,157,151,170,167,155,186,132,208,143,221,168,206,192,191,188,190,229,205,254,217,288,185,304,162,302,146,337,129,310,107,303,87,287,99,256,113,232,108,187,94,174],[72,305,97,304,111,327,94,372,87,410,55,423,46,412,70,377],[205,321,230,319,244,354,249,393,266,422,236,432,223,411,215,375],[80,202,96,206,102,229,86,255,71,251],[211,208,227,204,238,240,226,261,211,250]],
    TALAGAN:[[115,150,137,151,145,165,161,167,180,145,198,142,213,160,220,183,204,201,190,192,194,222,210,244,221,267,202,294,176,282,169,310,151,313,136,293,122,298,98,282,85,264,104,243,115,222,116,190,105,183],[79,292,100,299,92,328,69,349,57,346,60,333],[218,311,235,303,244,325,252,352,241,374,225,347],[91,178,105,173,117,192,106,208,94,205],[211,187,229,184,232,213,220,227,207,218]],
    VAYU:[[114,133,136,133,145,168,165,194,194,181,219,178,229,195,222,218,206,224,182,220,170,247,156,261,126,267,98,255,82,242,105,219,119,200,122,173],[58,307,95,294,104,320,81,348,49,366,32,358],[248,219,263,203,276,213,277,242,261,256,245,245],[32,117,64,102,83,102,93,114,66,128,42,134]],
    VENUS:[[114,147,126,151,136,171,153,187,165,171,181,149,192,153,197,169,187,211,175,232,184,255,205,277,217,305,248,333,270,368,260,390,232,399,244,429,213,443,187,426,175,447,142,448,127,431,100,445,74,443,81,403,67,372,69,339,85,291,99,257,113,232,108,213,106,181],[81,184,94,185,101,202,88,219,76,211],[207,226,225,223,233,244,214,252]],
    WHIRO:[[35,143,64,133,94,140,107,159,101,183,89,197,70,183,59,210,44,211,29,188],[184,149,205,145,220,162,222,197,209,211,197,189],[79,290,105,291,132,304,158,297,187,289,202,309,210,343,221,379,193,402,174,388,150,405,126,390,104,401,84,387,64,396,60,362],[21,258,38,251,54,278,62,304,48,320,34,307]],
    YAKSHA:[[102,131,124,124,132,151,144,176,164,186,187,157,195,135,210,149,218,180,206,207,190,236,194,257,184,282,167,281,144,301,119,276,101,261,99,231,105,202,74,178,84,150],[41,178,66,166,90,182,108,206,97,228,77,222,53,215],[221,208,236,204,247,235,240,259,223,255],[73,278,103,268,126,289,105,320,82,339,52,324,40,308],[222,316,252,300,267,324,278,373,276,417,258,433,235,404,233,368]],
    FALAK:[[68,146,92,133,116,145,137,169,154,188,176,160,196,150,214,173,210,209,195,233,193,260,208,301,220,334,205,367,216,422,185,449,172,408,153,368,135,383,124,425,92,448,74,433,78,399,89,361,66,351,75,322,91,289,103,257,100,216,76,209,59,184],[46,235,66,226,81,246,91,277,74,291,60,279],[207,191,230,184,250,166,266,185,251,215,232,240,209,245]],
  };
  const cardColourCache=new Map(),cardMaskCache=new Map();
  const CARD_WHITE=new Set(['BAEKHO','CHEONGRYONG','ERAWAN','HAETAE','HANUMAN','JUJAK','OGUN','VAYU']);
  const CARD_DARK=new Set(['CHAOS','DOKKAEBI','HYEONMU','MALINGEE','MICTLANTECUHTLI','PAYAK','SILA','RAHU','WHIRO','FALAK']);
  const CARD_HUES={BAEKHO:[160,270],CHEONGRYONG:[165,275],DOKKAEBI:[75,320],HACHIMAN:[205,315],HAETAE:[185,300],HANUMAN:[330,20],HYEONMU:[75,210],JUJAK:[325,20],KRATING:[60,185],MALINGEE:[165,295],MICTLANTECUHTLI:[65,245],PAYAK:[40,80],SILA:[65,205],TALAGAN:[150,270],VAYU:[160,275],VENUS:[300,25],YAKSHA:[175,295],FALAK:[210,325]};
  function cardHueAllowed(id,h){const p=CARD_HUES[id];return !p||(p[0]<p[1]?h>=p[0]&&h<=p[1]:h>=p[0]||h<=p[1]);}
  function cardMask(id){
    if(cardMaskCache.has(id))return cardMaskCache.get(id);
    const polygons=CARD_GARMENTS[id];if(!polygons)return null;
    const m=document.createElement('canvas');m.width=300;m.height=480;const g=m.getContext('2d',{willReadFrequently:true});
    g.fillStyle='#fff';
    for(const p of polygons){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill();}
    const rgba=g.getImageData(0,0,300,480).data, a=new Float32Array(300*480),soft=new Uint8Array(a.length);
    for(let y=0;y<480;y++)for(let x=0;x<300;x++){let v=255;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const yy=y+j,xx=x+i;v=Math.min(v,yy<0||yy>=480||xx<0||xx>=300?0:rgba[(yy*300+xx)*4+3]);}a[y*300+x]=v;}
    // Inner/outer feather over 5 normalized pixels: no hard mask edge.
    for(let y=0;y<480;y++)for(let x=0;x<300;x++){let sum=0,n=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const yy=y+j,xx=x+i;if(yy>=0&&yy<480&&xx>=0&&xx<300){sum+=a[yy*300+xx];n++;}}soft[y*300+x]=sum/n;}
    cardMaskCache.set(id,soft);return soft;
  }
  function colourPortrait(def,variant,art){
    if(!art||!variant)return art;
    const key=(def.id==='FALAK'?'FRONT:':'CLEAN_FRONT:')+def.id,uri=assetData[key];
    // User-imported artwork must not inherit anatomical masks from old art.
    if(customKeys.has(key)||!uri||art!==getCleanSprite(key))return art;
    const id=def.id+':'+variant,old=cardColourCache.get(id);
    if(old?.art===art){cardColourCache.delete(id);cardColourCache.set(id,old);return old.canvas;}
    const mask=cardMask(def.id);if(!mask)return art;
    try{
      const iw=art.width||art.naturalWidth,ih=art.height||art.naturalHeight;
      // At most 1500 pixels tall, capped for predictable menu latency.
      const scale=Math.min(1,1500/ih),w=Math.round(iw*scale),h=Math.round(ih*scale),out=document.createElement('canvas');out.width=w;out.height=h;
      const g=out.getContext('2d',{willReadFrequently:true});g.drawImage(art,0,0,w,h);const d=g.getImageData(0,0,w,h),p=d.data;
      const shift=variant===1?112:232,neutral=variant===1?210:340;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const mx=Math.min(299,Math.max(0,(x+.5)*300/w-.5)),my=Math.min(479,Math.max(0,(y+.5)*480/h-.5)),ix=Math.floor(mx),iy=Math.floor(my),nx=Math.min(299,ix+1),ny=Math.min(479,iy+1),fx=mx-ix,fy=my-iy;
        let a=((mask[iy*300+ix]*(1-fx)+mask[iy*300+nx]*fx)*(1-fy)+(mask[ny*300+ix]*(1-fx)+mask[ny*300+nx]*fx)*fy)/255;if(a<.01)continue;
        const k=(y*w+x)*4,r=p[k]/255,gg=p[k+1]/255,b=p[k+2]/255,v=Math.max(r,gg,b),lo=Math.min(r,gg,b),delta=v-lo,s=delta/Math.max(.001,v);
        if(v<.075)continue;
        const hue=delta<1e-6?0:v===r?60*((gg-b)/delta+6)%360:v===gg?60*((b-r)/delta+2):60*((r-gg)/delta+4);
        const warm=r-b>.025&&r>=gg*.99&&gg>=b*.96&&(hue<=54||hue>=350)&&!((hue<15||hue>350)&&s>.77&&r>gg*1.8);
        // Preserve skin, bronze and gold motifs; only cloth/steel colours change.
        const tigerDark=def.id==='PAYAK'&&v<.36&&s<.65;
        const roseCloth=def.id==='VENUS'&&y*480/h>165&&(y*480/h>231||(x*300/w>117&&x*300/w<182))&&(hue<23||hue>335)&&s>.18;
        if(warm&&!(v>.69&&s<.23)&&!tigerDark&&!roseCloth)continue;
        let target,ts,value=v;
        if(tigerDark){target=neutral;ts=.84;value=Math.min(.62,v*1.40+.085);a*=.85*Math.max(0,Math.min(1,(v-.07)/.10))*Math.max(0,Math.min(1,(.36-v)/.10));}
        else if(s>.12&&delta>.027&&cardHueAllowed(def.id,hue)){target=(hue+shift)%360;ts=Math.max(s,.49);a*=Math.max(.38,Math.min(1,(s-.09)/.18));}
        else if(CARD_WHITE.has(def.id)&&s<.25&&v>.48){target=neutral;ts=Math.max(s,.40)*(1-.43*Math.max(0,(v-.89)/.11));a*=.90*Math.max(0,Math.min(1,(v-.48)/.23))*Math.max(0,Math.min(1,(.25-s)/.15));}
        else if(CARD_DARK.has(def.id)&&s<.23&&v>.095&&v<.48){target=neutral;ts=.72;value=Math.min(.83,v*1.27+.064);a*=.76*Math.max(0,Math.min(1,(v-.095)/.13))*Math.max(0,Math.min(1,(.23-s)/.11));}
        else continue;
        const c=value*ts,z=c*(1-Math.abs((target/60)%2-1)),m=value-c;let rr=0,gr=0,bb=0;
        if(target<60){rr=c;gr=z;}else if(target<120){rr=z;gr=c;}else if(target<180){gr=c;bb=z;}else if(target<240){gr=z;bb=c;}else if(target<300){rr=z;bb=c;}else{rr=c;bb=z;}
        p[k]=Math.round(255*(r+(rr+m-r)*a));p[k+1]=Math.round(255*(gg+(gr+m-gg)*a));p[k+2]=Math.round(255*(b+(bb+m-b)*a));
      }
      g.putImageData(d,0,0);while(cardColourCache.size>=6)cardColourCache.delete(cardColourCache.keys().next().value);cardColourCache.set(id,{art,canvas:out});return out;
    }catch(e){return art;}
  }
  function drawFighterPortrait(def,variant,x,y,w,h,vs=false){
    const original=getFrontCard(def.id);if(!original)return false;
    const art=colourPortrait(def,variant,original),iw=art.width||art.naturalWidth,ih=art.height||art.naturalHeight;
    // Falak has only the bordered front card in the original asset set.
    // Crop away its printed title and border across all three colourways.
    const l=def.id==='FALAK'?iw*.06:0,t=def.id==='FALAK'?ih*.14:0,aw=iw-2*l,ah=ih-t-(def.id==='FALAK'?ih*.065:0);
    const r=Math.max(w/aw,h/ah),sw=w/r,sh=h/r;
    ctx.drawImage(art,l+(aw-sw)/2,t+Math.max(0,(ah-sh)*(vs?.23:.12)),sw,sh,x,y,w,h);return true;
  }

  function drawSideCard(def,x,y,w,h,label,accent,variant){
    if(!def)return;
    menuPanel(x,y,w,h,false,accent);
    ctx.save();bevelPanelPath(x+7,y+7,w-14,h-14,12);ctx.clip();
    const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#102335');g.addColorStop(.48,'#101d30');g.addColorStop(1,'#080f18');ctx.fillStyle=g;ctx.fillRect(x+7,y+7,w-14,h-14);
    drawFighterPortrait(def,variant,x+7,y+7,w-14,h-14);
    const shade=ctx.createLinearGradient(0,y+h-131,0,y+h);shade.addColorStop(0,'rgba(1,6,14,0)');shade.addColorStop(.5,'rgba(1,6,14,.9)');shade.addColorStop(1,'#081322');
    ctx.fillStyle=shade;ctx.fillRect(x+5,y+h-135,w-10,135);ctx.restore();
    metalText(label,x+w/2,y-16,27,'center',accent,false);
    metalText(def.name,x+w/2,y+h-64,fitText(def.name,w-25,35),'center',accent,false);
    drawOutlinedText('POWER '+def.pwr+'   SPEED '+def.spd,x+w/2,y+h-24,23,'#cde5f8','#040711',4);
  }
  function drawSelectTile(t){
    const {def,index,x,y,w,h,boss}=t,active=index===selectIdx,selected=needsOpponent()&&selectionPlayer===2&&index===p1SelectIdx,accent=selectionPlayer===2?'#ff506f':'#42bfff';
    menuPanel(x,y,w,h,active,active?accent:selected?'#66c8ff':boss?'#d0a4ff':'#8b9aaf');
    ctx.save();bevelPanelPath(x+6,y+6,w-12,h-12,8);ctx.clip();
    const face=getCleanSprite('FACE:'+def.id)||getFrontCard(def.id);
    if(face)drawCoverRect(face,x+6,y+6,w-12,h-40);
    const g=ctx.createLinearGradient(0,y+h-65,0,y+h);g.addColorStop(0,'rgba(4,8,16,0)');g.addColorStop(.48,'rgba(3,8,17,.9)');g.addColorStop(1,'#081323');
    ctx.fillStyle=g;ctx.fillRect(x+5,y+h-65,w-10,65);
    ctx.restore();
    if(active||selected){bevelPanelPath(x+3,y+3,w-6,h-6,11);ctx.lineWidth=3;ctx.strokeStyle=active?accent:'#60c8ff';ctx.stroke();}
    drawOutlinedText(def.name,x+w/2,y+h-12,fitText(def.name,w-12,boss?23:20),'#f3f8ff','#02050c',4);
  }
  function drawSelectScreen(){
    menuBackdrop('PLAYER_SELECT',.42,.13);
    drawBackBtn();
    const header=needsOpponent()?(selectionPlayer===1?'PLAYER ONE — SELECT FIGHTER':gameMode==='local'?'PLAYER TWO — SELECT FIGHTER':'SELECT CPU OPPONENT'):modeName()+' — SELECT FIGHTER';
    metalText(header,W/2,93,fitText(header,1360,67));
    const layout=selectLayout();
    const opponent=needsOpponent()?p2Def:PLAYABLE_ROSTER[(Math.max(0,PLAYABLE_ROSTER.indexOf(p1Def))+1)%PLAYABLE_ROSTER.length];
    drawSideCard(p1Def,28,187,375,748,selectionPlayer===2?'P1 LOCKED':'P1 SELECT','#38bdf8',palette1);
    drawSideCard(opponent,W-403,187,375,748,gameMode==='local'?'P2 SELECT':needsOpponent()?'CPU SELECT':'CPU CHALLENGER','#ff4865',palette2);
    for(const t of layout.tiles)drawSelectTile(t);
    menuButton(PALETTE_NAMES[palette1]+' (CYCLE)',28,965,375,71,selectionPlayer===1,'#65cbff',31);
    menuButton(PALETTE_NAMES[palette2]+' (CYCLE)',W-403,965,375,71,selectionPlayer===2,'#ff6881',31);
    menuButton('RANDOM (R / L1)',470,970,260,62,false,'#91dfff',26);menuButton('CONFIRM FIGHTER',W/2-190,970,380,62,true,'#dceeff',30);
    drawOutlinedText('C / SQUARE: COLOUR   ·   V / R1: CPU COLOUR',W/2,1065,22,'#d3e6f6','#06121e',4);
    if(needsOpponent()&&profile.champions[p1Def.id])drawOutlinedText(cosmeticP1?'ARMOUR EXHIBITION':'SPORT EXHIBITION',215,956,21,'#f6d58b','#05080e',4);
    if(needsOpponent()&&profile.champions[p2Def.id])drawOutlinedText(cosmeticP2?'ARMOUR EXHIBITION':'SPORT EXHIBITION',W-215,956,21,'#f6d58b','#05080e',4);
    if(layout.hasBoss){
      const top=layout.rows[3][0].y;
      metalText('UNLOCKED BOSSES',W/2,top-15,32,'center','#cfa7ff',true);
    }
  }
  function drawGradient(){
    const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#164e86');g.addColorStop(.44,'#0a1029');g.addColorStop(.56,'#1b0b21');g.addColorStop(1,'#831a40');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    drawClouds(uiNow(),.38,true);drawMenuLights(uiNow(),.75);
  }
  function fitText(txt,maxWidth,maxSize){
    let size=maxSize;ctx.save();ctx.font=displayFont(size);
    while(ctx.measureText(txt).width>maxWidth&&size>12){size-=1;ctx.font=displayFont(size);}ctx.restore();return size;
  }
  function drawVsSide(def,left,variant=0){
    const top=W/2+200,bottom=W/2-200;
    ctx.save();poly(left?[[0,0],[top,0],[bottom,H],[0,H]]:[[top,0],[W,0],[W,H],[bottom,H]]);ctx.clip();
    const x=left?0:W/2-200,w=W/2+200;
    drawFighterPortrait(def,variant,x,0,w,H,true);
    const tint=ctx.createLinearGradient(left?0:W,0,left?W/2:W/2,H);
    tint.addColorStop(0,left?'rgba(4,45,102,.20)':'rgba(105,2,31,.20)');tint.addColorStop(.65,'rgba(3,7,15,0)');tint.addColorStop(1,left?'rgba(6,30,72,.50)':'rgba(84,4,24,.50)');
    ctx.fillStyle=tint;ctx.fillRect(0,0,W,H);
    const sh=ctx.createLinearGradient(0,680,0,H);sh.addColorStop(0,'rgba(4,8,16,0)');sh.addColorStop(.4,'rgba(4,8,16,.55)');sh.addColorStop(1,'rgba(3,6,12,.98)');
    ctx.fillStyle=sh;ctx.fillRect(0,680,W,400);
    const topShade=ctx.createLinearGradient(0,0,0,180);topShade.addColorStop(0,'rgba(2,6,15,.78)');topShade.addColorStop(1,'rgba(2,6,15,0)');ctx.fillStyle=topShade;ctx.fillRect(0,0,W,180);
    drawClouds(uiNow(),.18,true);ctx.restore();
  }
  function drawVsScreen(dt){
    drawGradient();drawVsSide(p1Def,true,palette1);drawVsSide(p2Def,false,palette2);drawMenuLights(uiNow(),.44);
    const tx=W/2+200,bx=W/2-200;
    ctx.save();ctx.lineCap='round';
    const strip=(color,w,dx=0)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(tx+dx,-15);ctx.lineTo(bx+dx,H+15);ctx.stroke();};
    strip('#050910',32);strip('#1469e7',9,-13);strip('#f2314a',9,13);strip(chromeGradient(0,H),17);strip('#ddefff',3);
    ctx.restore();
    metalText(attractActive?'CPU ONE':'PLAYER ONE',W*.25,91,43,'center','#3dcaff');
    metalText(attractActive?'CPU TWO':gameMode==='local'?'PLAYER TWO':'CPU',W*.75,91,43,'center','#ff4866');
    const nr=ctx.createLinearGradient(0,812,0,H);nr.addColorStop(0,'rgba(5,8,16,0)');nr.addColorStop(.38,'rgba(5,8,16,.82)');nr.addColorStop(1,'#080f1c');ctx.fillStyle=nr;ctx.fillRect(0,790,W,290);
    metalText(p1Def.name,W*.23,919,fitText(p1Def.name,780,100),'center','#158bfa');
    metalText(p2Def.name,W*.77,919,fitText(p2Def.name,780,100),'center','#ff345b');
    // A small refracting shield gives the title-style VS a strong focal point.
    ctx.save();poly([[W/2-178,420],[W/2+178,420],[W/2+126,638],[W/2-126,638]]);ctx.fillStyle='rgba(6,11,23,.9)';ctx.fill();ctx.strokeStyle='#0a0d17';ctx.lineWidth=20;ctx.stroke();ctx.strokeStyle=dualEdge(W/2-178,W/2+178);ctx.lineWidth=12;ctx.stroke();ctx.strokeStyle=chromeGradient(420,218);ctx.lineWidth=5;ctx.stroke();ctx.restore();
    metalText('VS',W/2,585,175);if([p1Def.id,p2Def.id].sort().join(':')==='KRATING:YAKSHA'){menuPanel(W/2-260,655,520,72,false,'#f7d38c');drawOutlinedText('TWIN TITANS',W/2,702,42,'#ffe0a0','#07101a',5);}
    if(preloadQueue.length&&vsTimer<2.3)drawOutlinedText('PREPARING ARENA  '+Math.max(0,Math.round((preloadTotal-preloadQueue.length)/Math.max(1,preloadTotal)*100))+'%',W/2,984,22,'#b9ddff','#06101d',3);
    drawOutlinedText(STAGES[stageIdx].name,W/2,1027,fitText(STAGES[stageIdx].name,1620,36),'#f9e8be','#020611',5);
  }


  // GLORIOUS 2.0: animation profiles are separate from fighter statistics.
  // A future custom edition can give each sport/armour sheet its own rows,
  // pose lists, standing height, and walking speed without editing the renderer.
  // Actual heights from the character cards; 1.96 canvas pixels/cm.
  // Hachiman, Vayu and Venus are provisional until their height data is supplied.
  const FIGHTER_HEIGHT_CM = {
    BAEKHO: 188, CHAOS: 178, CHEONGRYONG: 186, DOKKAEBI: 190, DUMANGAN: 170,
    ERAWAN: 192, HACHIMAN: 178, HAETAE: 190, HANUMAN: 178, HOTEI: 185,
    HYEONMU: 185, JUJAK: 183, KRATING: 198, MALINGEE: 190, OGUN: 200,
    PAYAK: 186, SILA: 170, TALAGAN: 182, VAYU: 184, VENUS: 178,
    YAKSHA: 194, WHIRO: 223, RAHU: 236, FALAK: 272, MICTLANTECUHTLI: 249,
  };
  const FIGHTER_HEIGHTS = Object.fromEntries(Object.entries(FIGHTER_HEIGHT_CM).map(([id,cm])=>[id,Math.round(cm*1.96)]));
  const DEFAULT_PROFILE = {
    rows: [8, 8, 8, 8],
    idle: [0,0],
    walk: [[0,1],[0,2],[0,3],[0,4],[0,5],[0,6]],
    attack: [[1,0],[1,1],[1,0]],
    kick: [[1,3],[1,4],[1,3]],
    jump: [1,5],
    dash: [0,6],
    special: [[2,0],[2,1],[2,2],[2,3]],
    ko: [[3,3],[3,4],[3,5]],
    victory:[[3,7]],
    walkFps: 10
  };
  const rowPoses = (row, ...cells) => cells.map(col => [row,col]);
  const ANIMATION_PROFILES = {
    'SPRITE_SPORT:BAEKHO': { walk: rowPoses(0,1,2,3,4), dash:[0,6] },
    'SPRITE_ARMOUR:BAEKHO': {
      rows:[4,4,4], idle:[0,0], walk:rowPoses(0,1,2),
      attack: [[0,0],[0,3],[0,0]],kick:[[0,0],[1,0],[0,0]], jump:[1,1], dash:[0,2],
      special:[[1,2],[1,3],[2,0]], ko:rowPoses(2,2,3),victory:[[0,0]], walkFps:7
    },
    'SPRITE_SPORT:MALINGEE': {
      rows:[10,8,8,8], idle:[0,0], walk:rowPoses(0,1,2,3,4,5,6,7,8),
      dash:[0,6], walkFps:12
    },
    'SPRITE_SPORT:DUMANGAN': { idle:[1,0], walk:rowPoses(0,0,1,3,4,5,7),kick:rowPoses(1,4,5,4), ko:rowPoses(3,4,5) },
    'SPRITE_ARMOUR:DUMANGAN': { walk:rowPoses(0,1,2,3,4,5), dash:[0,6], ko:rowPoses(3,3,4) },
    'SPRITE_SPORT:TALAGAN': { idle:[1,0], walk:rowPoses(0,0,1,3,4,5,7), attack:rowPoses(1,0,1,0),kick:rowPoses(1,4,5,4), ko:rowPoses(3,4,5) },
    'SPRITE_ARMOUR:CHEONGRYONG': { idle:[1,0], walk:rowPoses(0,0,1,2,3,4,5,6) },
    'SPRITE_SPORT_PILOT:VENUS': {rows:[4,4,4],idle:[1,0],walk:rowPoses(0,0,1,2,3),attack:rowPoses(1,1,2,3),kick:rowPoses(2,0,1,2),jump:[2,3],dash:[0,0],special:rowPoses(1,0,2,3),ko:rowPoses(1,0),walkFps:8},
    'SPRITE_ARMOUR_PILOT:VENUS': {rows:[4,4,4],idle:[1,0],walk:rowPoses(0,0,1,2,3),attack:rowPoses(1,1,2,3),kick:rowPoses(2,0,1,2),jump:[2,3],dash:[0,0],special:rowPoses(1,0,2,3),ko:rowPoses(1,0),walkFps:8},
    'SPRITE_SPECIAL_PILOT:VENUS': {rows:[4,4,4],idle:[0,0],walk:rowPoses(0,0,1),attack:rowPoses(0,0,1,3),kick:rowPoses(0,0,1),jump:[0,0],dash:[0,0],special:rowPoses(0,0,1,2,3),special1:rowPoses(0,0,1,2,3),special2:rowPoses(1,0,1,2,3),special3:rowPoses(2,0,1,2,3),victory:rowPoses(2,0,1,2,3),ko:rowPoses(0,0),walkFps:8},
    'SPRITE_ARMOUR_SPECIAL_PILOT:VENUS': {rows:[4,4,4],idle:[0,0],walk:rowPoses(0,0,1),attack:rowPoses(0,0,1,3),kick:rowPoses(0,0,1),jump:[0,0],dash:[0,0],special:rowPoses(0,0,1,2,3),special1:rowPoses(0,0,1,2,3),special2:rowPoses(1,0,1,2,3),special3:rowPoses(2,0,1,2,3),victory:rowPoses(2,0,1,2,3),ko:rowPoses(0,0),walkFps:8},
    'SPRITE_SPORT:VENUS': { kick:rowPoses(1,1,3,1),walk:rowPoses(0,1,2,3,4,5,6), dash:[0,7], jump:[1,2], attack:rowPoses(1,3,4,5), special:rowPoses(2,0,1,2,3), ko:rowPoses(2,5,6,7),victory:rowPoses(3,5,6,7) },
    'SPRITE_ARMOUR:VENUS': { kick:rowPoses(1,3,4,3),walk:rowPoses(0,1,2,3,4,5,6), jump:[1,5], attack:rowPoses(1,0,1,2), ko:rowPoses(2,5,6,7),victory:rowPoses(3,5,6,7) },
    'SPRITE_SPORT:WHIRO': { kick:rowPoses(2,5,6,5), idle:[0,3], walk:[[0,4],[0,5],[0,6],[0,7],[1,0],[1,1],[1,2]], attack:rowPoses(1,4,5,6), jump:[2,6], dash:[0,7], special:rowPoses(3,0,1,2), ko:rowPoses(3,5,6,7), walkFps:8 },
    'SPRITE_ARMOUR:WHIRO': { kick:rowPoses(2,5,6,5), idle:[0,0], walk:[[0,4],[0,5],[0,6],[0,7],[1,0],[1,1],[1,2]], attack:rowPoses(1,4,5,6), dash:[2,6], jump:[2,6], special:rowPoses(3,0,1,2), ko:rowPoses(3,5,6,7), walkFps:8 },
    'SPRITE_SPORT:RAHU': { kick:rowPoses(2,5,6,5), idle:[0,0], walk:[[0,4],[0,5],[0,6],[0,7],[1,0],[1,1],[1,2]], attack:rowPoses(1,4,5,6), dash:[2,0], jump:[2,6], special:rowPoses(3,0,1,2), ko:rowPoses(3,5,6,7), walkFps:8 },
    'SPRITE_ARMOUR:RAHU': { kick:rowPoses(2,5,6,5), idle:[0,0], walk:[[0,4],[0,5],[0,6],[0,7],[1,0],[1,1],[1,2]], attack:rowPoses(1,4,5,6), dash:[2,0], jump:[2,0], special:rowPoses(3,0,1,2), ko:rowPoses(3,5,6,7), walkFps:8 },
    'SPRITE_SPORT:MICTLANTECUHTLI': { kick:rowPoses(2,5,6,5), idle:[0,0], walk:[[0,4],[0,5],[0,6],[0,7],[1,0],[1,1],[1,2]], attack:rowPoses(1,4,5,6), dash:[2,0], jump:[2,0], special:rowPoses(3,0,1,2), ko:rowPoses(3,5,6,7), walkFps:8 },
    'SPRITE_ARMOUR:MICTLANTECUHTLI': { kick:rowPoses(2,5,6,5), idle:[0,0], walk:[[0,4],[0,5],[0,6],[0,7],[1,0],[1,1],[1,2]], attack:rowPoses(1,4,5,6), dash:[2,0], jump:[2,0], special:rowPoses(3,0,1,2), ko:rowPoses(3,5,6,7), walkFps:8 },
    'SPRITE_SPORT:FALAK': { walk:rowPoses(0,2,3,4,5,6,7), walkFps:8 },
    'SPRITE_ARMOUR:FALAK': { walk:rowPoses(0,1,2,3,4,5,6,7), walkFps:8 },
    'SPRITE_ARMOUR:ERAWAN': { walk:rowPoses(0,1,2,3,4,5,6) },
    'SPRITE_ARMOUR:KRATING': { walk:rowPoses(0,1,2,3,4,5,6) },
    'SPRITE_ARMOUR:YAKSHA': { walk:rowPoses(0,1,2,3,4,5) },
    'SPRITE_SPORT:CHAOS': { ko:rowPoses(3,3,4) },
    'SPRITE_ARMOUR:CHAOS': { ko:rowPoses(3,2,3,4) },
    'SPRITE_SPORT:CHEONGRYONG': { ko:rowPoses(3,3,4) },
    'SPRITE_ARMOUR:TALAGAN': { kick:rowPoses(1,3,4,3),ko:rowPoses(3,2,3,4) }
  };
  // Revised fighter contract: 4x4 ordinary-sheet and 4x4 magic/victory sheet.
  // Venus uses 4x3 ordinary/special sheets plus dedicated 4x2 result artwork.
  const REVISED_BASE_PROFILE = {
    rows:[4,4,4,4],idle:[1,0],walk:rowPoses(0,0,1,2,3),attack:rowPoses(1,1,2,3),
    kick:rowPoses(2,0,1,2),jump:[2,3],dash:[0,0],hurt:[3,0],
    ko:rowPoses(3,0,1,2),victory:rowPoses(1,0).concat([[3,3]]),walkFps:8,
    nativeKO:true
  };
  const REVISED_SPECIAL_PROFILE = {
    rows:[4,4,4,4],idle:[3,0],walk:rowPoses(3,0,3),attack:rowPoses(0,0,1,2),
    kick:rowPoses(0,0,1),jump:[3,0],dash:[3,0],special:rowPoses(0,0,1,2,3),
    special1:rowPoses(0,0,1,2,3),special2:rowPoses(1,0,1,2,3),special3:rowPoses(2,0,1,2,3),
    victory:rowPoses(3,0,1,2,3),ko:rowPoses(3,0),walkFps:8
  };
  const REVISED_RESULT_PROFILE = {
    rows:[4,4],idle:[1,0],walk:rowPoses(1,0,3),hurt:[0,0],
    ko:rowPoses(0,0,1,2,3),victory:rowPoses(1,0,1,2,3),walkFps:8,nativeKO:true
  };
  const FLUID_LOCOMOTION_PROFILE={rows:[4,4,4,4],idle:[3,0],idleSequence:rowPoses(3,0,1,2,3),walk:[...rowPoses(0,0,1,2,3),...rowPoses(1,0,1,2,3)],walkFps:16,fluid:true};
  const FLUID_ACTION_PROFILE={rows:[4,4,4,4],idle:[0,0],walk:rowPoses(0,0,1,2),attack:[...rowPoses(0,0,1,2,3),...rowPoses(1,0,1,2,3)],kick:[...rowPoses(2,0,1,2,3),...rowPoses(3,0,1,2,3)],walkFps:16,fluid:true,action:true};
  const CURATED_LOCO_KEYS=new Set(["SPRITE_ARMOUR_MOTION_LOCO:YAKSHA", "SPRITE_SPORT_MOTION_LOCO:YAKSHA", "SPRITE_ARMOUR_MOTION_LOCO:PAYAK", "SPRITE_SPORT_MOTION_LOCO:DUMANGAN", "SPRITE_SPORT_MOTION_LOCO:MALINGEE", "SPRITE_ARMOUR_MOTION_LOCO:MALINGEE", "SPRITE_ARMOUR_MOTION_LOCO:DUMANGAN"]);
  const CURATED_LOCOMOTION_PROFILE={rows:[4,4,4,4],idle:[0,0],walk:[...rowPoses(0,0,1,2,3),...rowPoses(1,0,1,2,3),...rowPoses(2,0,1,2,3),...rowPoses(3,0,1,2,3)],walkFps:20,motion:true,fluid:true};
  const MOTION_LOCOMOTION_PROFILE={rows:[4,4,4],idle:[0,0],walk:[...rowPoses(0,0,1,2,3),...rowPoses(1,0,1,2,3),...rowPoses(2,0,1,2,3)],walkFps:16,motion:true};
  const FLUID_RESULT_PROFILE={rows:[4,4,4,4],idle:[2,0],walk:rowPoses(2,0,1,2,3),hurt:[0,0],ko:[...rowPoses(0,0,1,2,3),...rowPoses(1,0,1,2,3)],victory:[...rowPoses(2,0,1,2,3),...rowPoses(3,0,1,2,3)],nativeKO:true,fluidResult:true,walkFps:12};
  function profileFor(key){
    const fallback=key.includes('_MOTION_ACTION:')?{...FLUID_ACTION_PROFILE,fluid:false,motion:true}:key.includes('_MOTION_LOCO:')?(CURATED_LOCO_KEYS.has(key)?CURATED_LOCOMOTION_PROFILE:MOTION_LOCOMOTION_PROFILE):key.includes('_FLUID_RESULT:')?FLUID_RESULT_PROFILE:key.includes('_FLUID_LOCO:')?FLUID_LOCOMOTION_PROFILE:key.includes('_FLUID_ACTION:')?FLUID_ACTION_PROFILE:key.includes('_RESULT_PILOT:')?REVISED_RESULT_PROFILE:
      key.includes('_SPECIAL_PILOT:')?REVISED_SPECIAL_PROFILE:
      key.includes('_PILOT:')?REVISED_BASE_PROFILE:{};
    return {...DEFAULT_PROFILE,...fallback,...ANIMATION_PROFILES[key]};
  }
  function fighterAssetKeys(id){
    return ['SPRITE_SPORT:','SPRITE_ARMOUR:','SPRITE_SPORT_PILOT:','SPRITE_ARMOUR_PILOT:',
      'SPRITE_SPECIAL_PILOT:','SPRITE_ARMOUR_SPECIAL_PILOT:',
      'SPRITE_SPORT_RESULT_PILOT:','SPRITE_ARMOUR_RESULT_PILOT:','SPRITE_SPORT_FLUID_LOCO:','SPRITE_ARMOUR_FLUID_LOCO:','SPRITE_SPORT_FLUID_ACTION:','SPRITE_ARMOUR_FLUID_ACTION:','SPRITE_SPORT_MOTION_LOCO:','SPRITE_ARMOUR_MOTION_LOCO:','SPRITE_SPORT_FLUID_RESULT:','SPRITE_ARMOUR_FLUID_RESULT:','SPRITE_SPORT_MOTION_ACTION:','SPRITE_ARMOUR_MOTION_ACTION:'].map(prefix=>prefix+id);
  }
  const frameGeometry = new WeakMap();

  function geometryFor(sheet, profile) {
    const cached = frameGeometry.get(sheet);
    if (cached) return cached;
    const w = sheet.width, h = sheet.height;
    let pixels = null;
    try { pixels = sheet.getContext('2d').getImageData(0,0,w,h).data; } catch (e) {}
    const rows = profile.rows.length;
    // Search only near expected cell borders for the transparent gap. This avoids
    // chopping poses whose generated sprite sheet spacing is slightly irregular.
    const nearestGap = (scores, target, margin) => {
      const lo=Math.max(1,Math.round(target-margin)), hi=Math.min(scores.length-2,Math.round(target+margin));
      let best=Math.round(target), bestScore=Infinity;
      for(let i=lo;i<=hi;i++){
        const cost=(scores[i-1]+scores[i]+scores[i+1])/3 + Math.abs(i-target)*0.10;
        if(cost<bestScore){best=i;bestScore=cost;}
      }
      return best;
    };
    const yCuts=[0], yScores=new Uint32Array(h);
    if(pixels) for(let y=0;y<h;y++) for(let x=0;x<w;x+=3) if(pixels[(y*w+x)*4+3]>170) yScores[y]++;
    for(let r=1;r<rows;r++) yCuts.push(pixels?nearestGap(yScores,r*h/rows,h/rows*.09):Math.round(r*h/rows));
    yCuts.push(h);
    const all=[];
    for(let r=0;r<rows;r++){
      const cols=profile.rows[r], y0=yCuts[r], y1=yCuts[r+1], xScores=new Uint32Array(w), xCuts=[0];
      if(pixels) for(let y=y0;y<y1;y+=2) for(let x=0;x<w;x++) if(pixels[(y*w+x)*4+3]>170) xScores[x]++;
      for(let c=1;c<cols;c++) xCuts.push(pixels?nearestGap(xScores,c*w/cols,w/cols*.15):Math.round(c*w/cols));
      xCuts.push(w);
      const row=[];
      for(let c=0;c<cols;c++){
        const x0=xCuts[c], x1=xCuts[c+1];
        let top=y0,bottom=y1,left=x0,right=x1;
        if(pixels){
          let minX=x1,maxX=x0,minY=y1,maxY=y0;
          for(let y=y0;y<y1;y++){
            let count=0, rowMin=x1,rowMax=x0;
            for(let x=x0;x<x1;x++) if(pixels[(y*w+x)*4+3]>170){count++;rowMin=Math.min(rowMin,x);rowMax=Math.max(rowMax,x);}
            if(count>=3){minY=Math.min(minY,y);maxY=Math.max(maxY,y+1);minX=Math.min(minX,rowMin);maxX=Math.max(maxX,rowMax+1);}
          }
          if(maxY-minY>(y1-y0)*.07) {left=Math.max(x0,minX-2);right=Math.min(x1,maxX+2);top=Math.max(y0,minY-2);bottom=Math.min(y1,maxY+2);}
        }
        let footAnchor=(left+right)/2;
        if(pixels){
          let footLeft=right,footRight=left;
          for(let y=Math.max(top,bottom-Math.max(5,Math.round((bottom-top)*.09)));y<bottom;y++){
            for(let x=left;x<right;x++)if(pixels[(y*w+x)*4+3]>170){footLeft=Math.min(footLeft,x);footRight=Math.max(footRight,x);}
          }
          if(footRight>footLeft)footAnchor=(footLeft+footRight)/2;
        }
        const coreBottom=bottom,coreHeight=Math.max(1,bottom-top),coreAnchor=(left+right)/2;
        if(pixels){let minX=left,maxX=right,minY=top,maxY=bottom;for(let y=y0;y<y1;y++){let count=0,a=x1,b=x0;for(let x=x0;x<x1;x++)if(pixels[(y*w+x)*4+3]>9){count++;a=Math.min(a,x);b=Math.max(b,x+1);}if(count>=3){minX=Math.min(minX,a);maxX=Math.max(maxX,b);minY=Math.min(minY,y);maxY=Math.max(maxY,y+1);}}
          left=Math.max(x0,minX-1);right=Math.min(x1,maxX+1);top=Math.max(y0,minY-1);bottom=Math.min(y1,maxY+1);}
        row.push({sx:left,sy:top,sw:Math.max(1,right-left),sh:Math.max(1,bottom-top),coreHeight,coreAnchor,softBottom:Math.max(0,bottom-coreBottom),anchor:(left+right)/2,footAnchor,cellAnchor:(x0+x1)/2});
      }
      all.push(row);
    }
    const stand=all[profile.idle[0]][profile.idle[1]];
    const walkHeights=profile.walk.map(p=>all[p[0]]?.[p[1]]?.coreHeight).filter(Boolean).sort((a,b)=>a-b);
    const median=walkHeights[Math.floor(walkHeights.length/2)]||stand.coreHeight;
    const result={rows:all,refHeight:Math.max(stand.coreHeight,median*.96)};
    frameGeometry.set(sheet,result);
    return result;
  }

  // New alpha-safe intermediate pose atlases. The packed original artwork is
  // still authoritative; these are actual motion-derived RGBA frames.
  const TWEEN_PACK=(()=>{try{return JSON.parse(document.getElementById('packed-tweens-data')?.textContent||'{}')}catch(e){return {}}})();
  const fluidInbetweens=()=>!settings.reducedMotion&&settings.graphicsQuality!=='CLASSIC';
  function sourceTweenMatches(key,meta){
    const sig=meta?.sourceSigs?.[key],uri=assetData[key];
    return !customKeys.has(key)&&!!(sig&&assetSigMatches(key,sig));
  }
  function tweenGroup(key){
    const [prefix,id]=key.split(':');
    return 'SPRITE_'+(prefix.includes('ARMOUR')?'ARMOUR':'SPORT')+':'+id;
  }
  function motionPhase(seq,value,loop=false,reverse=false){
    if(!seq?.length)return null;
    const n=seq.length,pos=Math.max(0,value),i=loop?Math.floor(pos)%n:Math.min(n-1,Math.floor(pos));
    const j=loop?(i+1)%n:Math.min(n-1,i+1);
    const from=seq[reverse?n-i-1:i],to=seq[reverse?n-j-1:j];
    return {from,to,frac:from===to?0:pos-Math.floor(pos)};
  }
  function intermediatePose(key,pose,phase,breathPhase,accentPhase){
    if(!fluidInbetweens())return null;
    const group=tweenGroup(key),meta=TWEEN_PACK[group];if(!meta||!sourceTweenMatches(key,meta)||customKeys.has(group)||customKeys.has(group.replace(':','_PILOT:')))return null;
    const pairs=meta.map[key];if(!pairs)return null;
    const kind=pose==='dash'?'walk':pose;let entry=accentPhase!=null?pairs[kind+':accent']:breathPhase!=null?pairs['idle:breath']:phase&&pairs[kind+':'+phase.from.join(',')+'>'+phase.to.join(',')],reverse=false;
    if(!entry?.length&&phase&&breathPhase==null){entry=pairs[kind+':'+phase.to.join(',')+'>'+phase.from.join(',')];reverse=true;}
    if(!entry?.length)return null;
    const time=accentPhase??breathPhase??phase.frac;
    let closest=null,dist=time;
    // Exact native poses retain precedence at the key times.
    for(const [t,i] of entry){const d=Math.abs((reverse?1-t:t)-time);if(d<dist){dist=d;closest=i;}}
    if(closest===null)return null;
    const im=getImg(meta.atlasKey);if(!isImgReady(im))return null;
    const [sx,sy,sw,sh,x,y,kind0]=meta.frames[closest];
    return {im,key:meta.atlasKey,frame:{sx,sy,sw,sh,coreAnchor:sx-x},x,y,ref:meta.ref,kind:kind0,index:closest};
  }
  function fractionalAttack(seq,move,elapsed,profile){
    if(profile.action&&seq.length===8)return elapsed<move.impact?Math.min(2.999,elapsed/Math.max(.001,move.impact)*3):
      Math.min(7,3+(elapsed-move.impact)/Math.max(.001,move.duration-move.impact)*5);
    // Exact contact timing for native four-pose special sequences.
    if(seq.length===4){const knots=[0,move.windup*.52,move.impact,move.impact+(move.duration-move.impact)*.46,move.duration];for(let n=0;n<3;n++)if(elapsed<knots[n+1])return n+Math.max(0,Math.min(.999,(elapsed-knots[n])/Math.max(.001,knots[n+1]-knots[n])));return 3;}
    if(seq.length===3){const knots=[0,move.impact,move.impact+(move.duration-move.impact)*.50];for(let n=0;n<2;n++)if(elapsed<knots[n+1])return n+Math.max(0,Math.min(.999,(elapsed-knots[n])/Math.max(.001,knots[n+1]-knots[n])));return 2;}
    return Math.min(seq.length-1,elapsed/Math.max(.001,move.duration)*seq.length);
  }

  function drawFighter(f) {
    const id=f.def.id,armourKey='SPRITE_ARMOUR:'+id,sportKey='SPRITE_SPORT:'+id;
    const armour=f.armored||f.cosmeticArmour,original=armour?armourKey:sportKey;
    const base=(armour?'SPRITE_ARMOUR_PILOT:':'SPRITE_SPORT_PILOT:')+id;
    const result=(armour?'SPRITE_ARMOUR_RESULT_PILOT:':'SPRITE_SPORT_RESULT_PILOT:')+id;
    const special=(armour?'SPRITE_ARMOUR_SPECIAL_PILOT:':'SPRITE_SPECIAL_PILOT:')+id;
    let candidates;
    const fluidAllowed=!customKeys.has(original)&&!customKeys.has(base);
    const motion=(armour?'SPRITE_ARMOUR_MOTION_LOCO:':'SPRITE_SPORT_MOTION_LOCO:')+id;
    const motionAction=(armour?'SPRITE_ARMOUR_MOTION_ACTION:':'SPRITE_SPORT_MOTION_ACTION:')+id;
    const fluidResult=(armour?'SPRITE_ARMOUR_FLUID_RESULT:':'SPRITE_SPORT_FLUID_RESULT:')+id;
    const loco=(armour?'SPRITE_ARMOUR_FLUID_LOCO:':'SPRITE_SPORT_FLUID_LOCO:')+id,action=(armour?'SPRITE_ARMOUR_FLUID_ACTION:':'SPRITE_SPORT_FLUID_ACTION:')+id;
    if(f.state==='special')candidates=[special,base,original,sportKey];
    else if(f.state==='victory')candidates=[...(fluidAllowed?[fluidResult]:[]),result,special,base,original,sportKey];
    else if(['hurt','ko','down'].includes(f.state))candidates=[...(fluidAllowed&&['ko','down'].includes(f.state)?[fluidResult]:[]),result,...(id==='VENUS'?[]:[base]),original,sportKey];
    else if(fluidAllowed&&['attack','kick'].includes(f.state))candidates=[action,...(settings.graphicsQuality!=='CLASSIC'&&!settings.reducedMotion?[motionAction]:[]),base,original,sportKey];
    else if(fluidAllowed&&f.onGround&&!f.blocking&&!f.crouching)candidates=[...((f.moving||f.dashTimer>0)&&settings.graphicsQuality!=='CLASSIC'&&!settings.reducedMotion?[motion]:[]),loco,base,original,sportKey];
    else candidates=[base,original,sportKey];
    if(customKeys.has(original)&&!customKeys.has(base)&&!['special','victory','hurt','ko'].includes(f.state))candidates=[original,...candidates];
    let key=original,sheet=null;
    for(const k of candidates){if(!assetData[k])continue;const im=getCleanSprite(k);if(im){sheet=im;key=k;break;}}
    const profile=profileFor(key);
    const targetHeight=(f.def.visualHeight || FIGHTER_HEIGHTS[f.def.id] || (f.def.isBoss?480:360))*(armour?1.06:1);
    const pose=f.state==='down'?'ko':['ko','victory','special','attack','kick','hurt'].includes(f.state)?f.state:!f.onGround?'jump':f.dashTimer>0?'dash':f.moving?'walk':'idle';
    // A sweep reuses the authentic fall and prone poses, then reverses the
    // fall to recover. Round-end KO and victory remain unchanged.
    const downProgress=f.state==='down'?1-f.downTime/Math.max(.001,f.downDuration):null;
    const koAge=downProgress===null?f.koTime:downProgress<.40?downProgress/.40*.72:downProgress<.62?.72:Math.max(0,(1-downProgress)/.38*.72);
    const directional=pose==='attack'||pose==='kick'?f.attack?.name:pose==='idle'&&f.crouching?(f.blocking?'lowGuard':'crouch'):pose==='jump'&&f.blocking?'airGuard':null;
    if(f.renderPose!==pose||f.renderKey!==key){f.renderPose=pose;f.renderKey=key;f.poseStarted=f.animT;}
    const age=Math.max(0,f.animT-f.poseStarted);
    ctx.save();
    const rx=renderBlend===null?f.x:(f.prevSimX??f.x)+(f.x-(f.prevSimX??f.x))*renderBlend;
    const ry=renderBlend===null?f.y:(f.prevSimY??f.y)+(f.y-(f.prevSimY??f.y))*renderBlend;
    ctx.translate(rx,ry);
    ctx.scale(f.facing,1);
    if(pose==='ko'){ctx.translate(-Math.min(55,koAge*140),0);}
    const shadowScale=f.onGround?1:Math.max(.35,1-(GROUND_Y-ry)/600);
    ctx.fillStyle='rgba(0,0,0,0.45)';
    ctx.beginPath();ctx.ellipse(0,GROUND_Y-ry,85*shadowScale*targetHeight/360,18*shadowScale,0,0,Math.PI*2);ctx.fill();
    if(settings.flashEffects&&f.flashTimer>0)ctx.filter='brightness(1.35)';
    else if(!settings.reducedMotion&&cinematic&&graphics().detail>.5)ctx.filter='brightness('+(1+Math.sin(Math.min(1,cinematic.age/1.42)*Math.PI)*.13)+')';
    if(sheet){
      const geo=geometryFor(sheet,profile);
      let p=profile.idle,phase=null,breathPhase=null;
      if(pose==='walk'||pose==='dash'&&(profile.fluid||profile.motion)){
        const stride=(profile.fluid?285:215)*(targetHeight/360);
        const cycle=(f.gaitDistance||age*400)/stride;
        phase=motionPhase(profile.walk,cycle*profile.walk.length,true,(f.walkDir||f.facing)!==f.facing);
        p=phase.from;
      }else if(pose==='idle'&&profile.idleSequence&&!settings.reducedMotion&&!f.blocking&&!f.crouching){
        phase=motionPhase(profile.idleSequence,age*4,true);p=phase.from;
      }
      else if(pose==='attack'||pose==='kick'||pose==='special'){
        const seq=pose==='special'?(profile['special'+f.specialType]||profile.special):profile[pose];
        const move=f.attack?.move||MOVES[f.attack?.name||'punch'],elapsed=f.attack?.elapsed??age;
        phase=motionPhase(seq,fractionalAttack(seq,move,elapsed,profile));p=phase.from;
      }else if(pose==='hurt')p=profile.hurt||profile.idle;
      else if(pose==='victory'){const seq=profile.victory||[profile.idle];phase=motionPhase(seq,Math.min(seq.length-1,f.victoryTime*(profile.fluidResult?6:4)));p=phase.from;}
      else if(pose==='ko'){
        const seq=profile.ko,t=koAge;
        const v=profile.fluidResult?Math.min(seq.length-1,t*10):
          Math.min(seq.length-1,t<.16?t/.16:t<.37?1+(t-.16)/.21:t<.68?2+(t-.37)/.31:seq.length-1);
        phase=motionPhase(seq,v);p=phase.from;
      }else if(pose==='jump'){
        p=profile.jump;
        if(fluidInbetweens()){
          const v=Math.max(0,1-Math.abs(f.vy||0)/Math.abs(JUMP_VEL)),position=.20+.80*v;
          phase=motionPhase([profile.idle,profile.jump],position);p=position>=1?profile.jump:phase.from;
        }
      }else if(pose==='dash')p=profile.dash;
      if((directional==='crouch'||directional==='lowGuard'||directional==='airGuard')&&profile.jump){
        p=profile.jump;phase=null;
      }
      if(pose==='idle'&&!f.blocking&&!f.crouching&&!profile.idleSequence)breathPhase=(age*.70)%1;
      const frame=geo.rows[p[0]]?.[p[1]]||geo.rows[profile.idle[0]][profile.idle[1]];
      const scale=targetHeight/(profile.referenceHeight||geo.refHeight);
      const dw=frame.sw*scale, dh=frame.sh*scale;
      if(pose==='idle'&&!settings.reducedMotion){
        const t=f.animT*(f.def.isBoss?2.2:3.1)+f.def.id.length*.43;
        ctx.translate(Math.sin(t)*1.8,0);
        ctx.rotate(Math.sin(t)*.008);
        ctx.scale(1+Math.cos(t)*.003,1+Math.sin(t)*.007);
      }
      if(pose==='idle'){
        const c=settings.reducedMotion?(f.crouching?1:0):(f.crouchBlend||0);
        const g=settings.reducedMotion?(f.blocking?1:0):(f.guardBlend||0);
        if(!directional)ctx.scale(1+.035*c,1-.14*c);
        ctx.rotate(-.045*g);
        if(!settings.reducedMotion&&f.landingTime>0){
          const bounce=Math.sin(Math.PI*Math.min(1,f.landingTime/.15));
          ctx.scale(1+.028*bounce,1-.052*bounce);
        }
      }
      if(!settings.reducedMotion){
        const mass=f.style?.mass||1,heavy=Math.min(1.4,Math.max(.7,mass));
        if(pose==='walk'){const pace=(f.gaitDistance||0)/((profile.fluid?285:215)*targetHeight/360);ctx.rotate(Math.sin(pace*Math.PI*4)*.008/heavy);}
        if(pose==='dash'){ctx.rotate(Math.min(.095,.07/heavy));ctx.scale(1.025,.985);}
        if(pose==='jump'){const lift=Math.max(-1,Math.min(1,(f.vy||0)/850));ctx.rotate(lift*-.045);ctx.scale(1,1-.018*Math.abs(lift));}
        if(pose==='hurt'){const recoil=Math.min(1,(f.hitStun||0)/.2);ctx.rotate(-.025-.075*recoil/heavy);ctx.scale(1,1-.018*recoil);}
        if(pose==='special'&&f.attack){const el=f.attack.elapsed||0;const dur=f.attack.move?.duration||1;const pulse=Math.sin(Math.PI*Math.min(1,el/dur));ctx.rotate(.012*pulse);ctx.scale(1+.01*pulse,1+.012*pulse);}
      }else if(pose==='hurt')ctx.rotate(-.045);
      if(pose==='ko'&&profile.nativeKO&&!profile.fluidResult&&koAge>=.16&&koAge<.37)ctx.translate(0,-Math.sin((koAge-.16)/.21*Math.PI)*22);
      // Reuse a native prone frame whenever present. If the supplied sheet ends
      // in an upright stagger, settle that pose horizontally onto the floor.
      if(pose==='ko'&&!profile.nativeKO&&koAge>.42&&frame.sw<frame.sh*1.15){
        const tilt=Math.min(1,(koAge-.42)/.27)*-Math.PI/2;
        const drop=Math.sin(Math.abs(tilt))*dw*.5;
        ctx.translate(0,-drop);ctx.rotate(tilt);
      }
      if(pose==='victory'&&!settings.reducedMotion){ctx.translate(0,-Math.sin(f.victoryTime*4)*2);ctx.scale(1,1+Math.sin(f.victoryTime*5)*.008);}
      const ordinary=profile.fluid||profile.motion||key.includes('_PILOT:')&&!key.includes('_SPECIAL_PILOT:')&&!key.includes('_RESULT_PILOT:');
      const anchored=ordinary&&['idle','walk','attack','kick','hurt','dash'].includes(pose);
      const footBlend=pose==='walk'?.58:pose==='kick'?.74:.55;
      const anchor=anchored?frame.footAnchor*footBlend+frame.coreAnchor*(1-footBlend):frame.coreAnchor;
      const offset=(frame.anchor-anchor)*scale;
      let accentKind=null,accentPhase=null;
      if(pose==='idle'&&f.blocking){accentKind='guard';accentPhase=f.guardBlend||1;}
      else if(pose==='idle'&&f.landingTime>0){accentKind='landing';accentPhase=1-f.landingTime/.15;}
      else if(pose==='hurt'){accentKind='hurt';accentPhase=Math.max(0,Math.min(1,(f.hitStun||0)/Math.max(.001,age+(f.hitStun||0))));}
      const extra=['crouch','lowGuard','airGuard'].includes(directional)?null:accentKind?intermediatePose(key,accentKind,null,null,accentPhase):intermediatePose(key,pose,phase,breathPhase);f.intermediateFrame=extra?extra.index:null;
      if(extra){
        const unit=targetHeight/extra.ref,fr=extra.frame;
        renderDirectionalFrame(extra.im,extra.key,fr,cosmeticColour(f),extra.kind,extra.ref,-extra.y,extra.x*unit,extra.y*unit,fr.sw*unit,fr.sh*unit,f,directional,targetHeight,age);
      }else if(pose==='jump'&&phase&&!directional){
        const j=geo.rows[profile.jump[0]]?.[profile.jump[1]]||frame,js=targetHeight/(profile.referenceHeight||geo.refHeight);
        renderCostumeFrame(sheet,key,j,cosmeticColour(f),'jump',profile.referenceHeight||geo.refHeight,j.sh-j.softBottom,(j.anchor-j.coreAnchor-j.sw/2)*js,-(j.sh-j.softBottom)*js,j.sw*js,j.sh*js);
      }else renderDirectionalFrame(sheet,key,frame,cosmeticColour(f),pose,profile.referenceHeight||geo.refHeight,frame.sh-frame.softBottom,-dw/2+offset,-dh+frame.softBottom*scale,dw,dh,f,directional,targetHeight,age);
    } else {
      const fallback=getFrontCard(f.def.id);
      if(fallback){const dw=targetHeight*fallback.width/fallback.height;ctx.drawImage(fallback,-dw/2,-targetHeight,dw,targetHeight);}
      else {ctx.fillStyle=f.def.color;ctx.fillRect(-55,-targetHeight*.78,110,targetHeight*.78);drawOutlinedText(f.def.name,0,-targetHeight*.82,22,'#fff','#000',4);}
    }
    ctx.restore();
  }

  // ==================== COMBAT EDITION ====================
  // Every fighter retains their own art and named divine move. These tuning
  // profiles are gameplay classes, not claims about the real people depicted.
  const DIVINE_TRAITS={
    BAEKHO:{title:'Swift tiger rush',startup:.88,reach:1.05},
    CHAOS:{title:'Explosive guard pressure',damage:1.08,guard:1.25},
    CHEONGRYONG:{title:'Long-reaching dragon surge',reach:1.18},
    DOKKAEBI:{title:'Thunder stagger',stun:1.22},
    DUMANGAN:{title:'Harvest restores special energy',energy:15},
    ERAWAN:{title:'Massive quake knockback',knock:1.27},
    HACHIMAN:{title:'Banner breaks through guard',guard:1.38},
    HAETAE:{title:'Judgment restores guard',restoreGuard:26},
    HANUMAN:{title:'Swift airborne meteor',startup:.86,reach:1.06,vertical:1.35},
    HOTEI:{title:'Prismatic bounce and guard recovery',knock:1.18,restoreGuard:16},
    HYEONMU:{title:'Bastion restores guard',restoreGuard:38},
    JUJAK:{title:'Phoenix renews vitality',heal:7},
    KRATING:{title:'Charging horn knockback',reach:1.07,knock:1.22},
    MALINGEE:{title:'Extended spirit whip',reach:1.14,stun:1.10},
    OGUN:{title:'Forge cleaver shatters guard',guard:1.40,damage:1.04},
    PAYAK:{title:'Fast tiger knee',startup:.87,damage:1.05},
    SILA:{title:'Stone crush staggers opponents',reach:.94,stun:1.27,damage:1.06},
    TALAGAN:{title:'Long-reaching tidal strike',reach:1.16,knock:1.08},
    VAYU:{title:'Fast cyclone',startup:.82,recovery:.88},
    VENUS:{title:'Nova restores special energy',energy:18},
    YAKSHA:{title:'Guardian roar imposes heavy stagger',guard:1.20,stun:1.16},
    WHIRO:{title:'Eclipse crush deals guarded pressure',guard:1.23,damage:1.08},
    RAHU:{title:'Eclipse maw reaches farther',reach:1.16,damage:1.04},
    FALAK:{title:'Void slam launches opponents',knock:1.28,stun:1.12},
    MICTLANTECUHTLI:{title:'Underworld pillars crush guard',guard:1.34,stun:1.16}
  };
  const STYLE_GROUPS={
    swift:['DUMANGAN','HANUMAN','JUJAK','MALINGEE','VAYU','VENUS'],
    striker:['BAEKHO','CHEONGRYONG','PAYAK','TALAGAN','CHAOS','HACHIMAN'],
    guardian:['DOKKAEBI','HAETAE','HYEONMU','SILA'],
    titan:['ERAWAN','HOTEI','KRATING','OGUN','YAKSHA','WHIRO','RAHU','FALAK','MICTLANTECUHTLI']
  };
  const STYLE_VALUES={
    swift:{label:'AGILE',speed:1.13,startup:.87,recovery:.90,reach:.95,knock:.86,guard:.93,health:.90},
    striker:{label:'STRIKER',speed:1.06,startup:.94,recovery:.96,reach:1.04,knock:1.02,guard:1,health:1},
    guardian:{label:'GUARDIAN',speed:.93,startup:1.02,recovery:1.02,reach:.98,knock:1.05,guard:1.18,health:1.06},
    titan:{label:'POWERHOUSE',speed:.88,startup:1.10,recovery:1.11,reach:1.08,knock:1.21,guard:1.10,health:1.13}
  };
  function fighterStyle(def){
    const group=Object.keys(STYLE_GROUPS).find(k=>STYLE_GROUPS[k].includes(def.id))||'striker';
    const s=STYLE_VALUES[group],cm=FIGHTER_HEIGHT_CM[def.id]||185;
    return {...s,group,mass:Math.max(.78,Math.min(1.65,(cm/185)**1.45*(group==='titan'?1.17:group==='swift'?.90:1))),height:cm};
  }
  const MOVES={
    punch:{damage:7.8,reach:225,windup:.115,duration:.37,impact:.12,stun:.28,knock:30,stop:.043},
    kick:{damage:12.0,reach:310,windup:.18,duration:.55,impact:.19,stun:.38,knock:67,stop:.070},
    lowPunch:{damage:6.8,reach:225,windup:.11,duration:.39,impact:.13,stun:.26,knock:24,stop:.035,band:'low',family:'punch',stance:'low'},
    sweep:{damage:10.5,reach:305,windup:.20,duration:.62,impact:.22,stun:.56,knock:54,stop:.065,band:'low',family:'kick',stance:'low',knockdown:true},
    airPunch:{damage:8.5,reach:242,windup:.10,duration:.33,impact:.12,stun:.30,knock:32,stop:.042,band:'overhead',family:'punch',stance:'air'},
    airKick:{damage:13.5,reach:318,windup:.14,duration:.46,impact:.16,stun:.39,knock:75,stop:.065,band:'overhead',family:'kick',stance:'air'},
    uppercut:{damage:11.2,reach:218,windup:.16,duration:.53,impact:.17,stun:.40,knock:47,stop:.060,band:'mid',family:'punch',stance:'rise',antiAir:true},
    special1:{damage:15.5,reach:355,windup:.22,duration:.70,impact:.23,stun:.40,knock:80,cost:25,stop:.085},
    special2:{damage:19,reach:390,windup:.27,duration:.82,impact:.28,stun:.43,knock:100,cost:35,stop:.10},
    special3:{damage:24,reach:480,windup:.34,duration:1.02,impact:.35,stun:.48,knock:135,cost:55,stop:.135}
  };
  // 6.4 directional attacks: real height-specific contact and guard rules.
  const moveFamily=name=>MOVES[name]?.family||(name==='punch'||name==='kick'?name:'special');
  const moveBand=name=>MOVES[name]?.band||(name==='punch'?'high':'mid');
  const fighterHeight=f=>(f.def.visualHeight||FIGHTER_HEIGHTS[f.def.id]||360)*((f.armored||f.cosmeticArmour)?1.06:1);
  const isLowAttack=name=>MOVES[name]?.stance==='low';
  const isAirAttack=name=>MOVES[name]?.stance==='air';
  function contactY(att,name){
    const h=fighterHeight(att);
    return att.y-h*({punch:.67,kick:.49,lowPunch:.36,sweep:.13,airPunch:.55,airKick:.58,uppercut:.77}[name]??.50);
  }
  function attackContact(att,def,a,m){
    if(def.state==='down'||def.state==='ko'||def.state==='victory')return false;
    const name=a.name,band=moveBand(name),h=fighterHeight(def),ah=fighterHeight(att);
    if(band==='low'&&!def.onGround)return false;
    if(band==='high'&&def.onGround&&def.crouching)return false;
    if(isAirAttack(name)&&att.onGround)return false;
    // Standing mid/high strikes can intercept an airborne opponent if their
    // actual vertical reach intersects the opponent; low strikes cannot.
    const top=def.y-h*(def.onGround&&def.crouching?.62:.91),bottom=def.y-h*.06;
    const y=contactY(att,name),radius=ah*(m.cost?.52:m.antiAir?.42:band==='low'?.12:band==='overhead'?.25:.19)*(m.trait?.vertical||1);
    return y+radius>=top&&y-radius<=bottom;
  }
  function guardMatches(def,name){
    if(!def.blocking||def.guard<=0)return false;
    const band=moveBand(name),stance=def.guardStance||(def.onGround?(def.crouching?'low':'high'):'air');
    if(band==='low')return stance==='low'&&def.onGround;
    if(band==='overhead')return stance!=='low';
    return true;
  }
  function moveFor(f,name){
    const m=MOVES[name];if(!m)return null;
    const s=f.style||fighterStyle(f.def),scale=.94+(f.def.pwr||85)/900,reachScale=(.85+.15*s.height/185)*s.reach;
    const repeat=f.lastMove===name?Math.min(4,f.repeatCount||0):0;
    const speedScale=1-(f.def.spd-83)*.0018,trait=name==='special3'?(DIVINE_TRAITS[f.def.id]||{}):{};
    const startup=s.startup*speedScale*(trait.startup||1),recovery=s.recovery*speedScale*(1+.11*repeat)*(trait.recovery||1);
    const impact=m.impact*startup;
    return {...m,trait,damage:m.damage*scale*(trait.damage||1),reach:m.reach*reachScale*(trait.reach||1),windup:m.windup*startup,impact,duration:impact+(m.duration-m.impact)*recovery,
      knock:m.knock*s.knock*(trait.knock||1),stun:m.stun*(s.group==='titan'?1.08:1)*(trait.stun||1),repeat};
  }
  let impactFX=[],hitStop=0,cameraKick=0,cinematic=null,fxClock=0;
  function canAttack(f){return f.state==='idle'&&f.attackCooldown<=0&&f.hitStun<=0&&f.dashTimer<=0&&!f.blocking&&f.transformTimer<=0;}
  function queueAttack(f,input){
    const special=['special3','special2','special1'].find(k=>input[k]);
    let requested=special;
    if(!requested&&(input.kick||input.punch)){
      const kick=!!input.kick,forward=!!(f.facing>0?input.right:input.left);
      const airborne=!f.onGround||(input.jump&&!input.block&&!input.crouch);
      requested=airborne?(kick?'airKick':'airPunch'):input.crouch?(kick?'sweep':forward?'uppercut':'lowPunch'):(kick?'kick':'punch');
    }
    if(requested){f.queuedMove=requested;f.queueTime=.24;f.queuedJump=!!(input.jump&&isAirAttack(requested));}
  }
  function canChain(f,name){
    const a=f.attack,m=a?.move;
    return !!(a&&m&&a.connected&&!a.guarded&&f.hitStun<=0&&f.transformTimer<=0&&!m.cost&&a.elapsed>=m.impact+.035&&f.chainCount<2&&
      ((moveFamily(a.name)==='punch'&&moveFamily(name)==='kick'&&
        (isAirAttack(a.name)===isAirAttack(name)||f.onGround&&!isAirAttack(name)))||
        name.startsWith('special')&&!isAirAttack(a.name)));
  }
  function beginAttack(f,name,damageScale=1){
    const chain=canChain(f,name);if(!chain&&!canAttack(f))return false;
    const m=moveFor(f,name);if(!m||(m.cost&&f.energy<m.cost)||isAirAttack(name)&&f.onGround||isLowAttack(name)&&!f.onGround||name==='uppercut'&&!f.onGround)return false;
    if(m.cost)f.energy-=m.cost;const st=statOf(f);if(st){st.attempts++;if(m.cost)st.specials++;}
    if(chain){f.chainCount++;f.attack=null;}
    else f.chainCount=0;
    f.repeatCount=f.lastMove===name&&f.repeatWindow>0?Math.min(5,f.repeatCount+1):0;
    f.lastMove=name;f.repeatWindow=1.8;
    f.attack={name,move:m,elapsed:0,hit:false,connected:false,guarded:false,damageScale,dir:f.facing};
    f.attackCooldown=m.duration+.035;f.state=moveFamily(name)==='punch'?'attack':moveFamily(name)==='kick'?'kick':'special';
    f.crouching=isLowAttack(name)||name==='uppercut';f.blocking=false;f.guardStance=null;
    if(isAirAttack(name))f.airAttacks=(f.airAttacks||0)+1;
    f.specialType=m.cost?Number(name.slice(-1)):0;f.moving=false;f.renderPose=null;
    if(m.cost){playVoice(f,'battlecry');playSpecialSound(f,name);spawnSpecialFX(f.x+f.facing*95,f.y-220,f.def.color);if(name==='special3')startCinematic(f);}
    else{playVoice(f,moveFamily(name)==='kick'?'attack2':'attack1');}
    return true;
  }
  function impactAt(x,y,color,power,dir=1){
    impactFX.push({x,y,color,power,dir,life:.28,max:.28,seed:Math.random()*6.28});
    if(power>=1.0)groundImpact(x,power*.76,dir);
    spawnSpecialFX(x,y,color);
  }
  function feedback(f,t,seconds=.85){
    f.message=t;f.messageTime=seconds;
  }
  function vibrateImpact(f,strength){
    if(!settings.vibration||attractActive)return;
    const slot=f===p1?0:gameMode==='local'?1:-1;if(slot<0)return;
    try{const gp=Array.from(navigator.getGamepads()||[]).find(p=>p?.index===padSlots[slot]);
      const actuator=gp?.vibrationActuator||gp?.hapticActuators?.[0];actuator?.playEffect?.('dual-rumble',{duration:Math.round(50+strength*75),strongMagnitude:Math.min(.65,strength*.5),weakMagnitude:Math.min(.7,strength*.7)})?.catch?.(()=>{});
    }catch(e){}
  }
  function resolveAttack(att,def,m){
    const a=att.attack;if(!a||a.hit)return;a.hit=true;m=a.move||m;
    const signed=(def.x-att.x)*a.dir,vertical=Math.abs(att.y-def.y);
    if(signed< -24||signed>m.reach||!attackContact(att,def,a,m)){feedback(att,'MISS',.45);return;}
    const kick=moveFamily(a.name)==='kick',hitY=Math.max(def.y-fighterHeight(def)*.93,Math.min(def.y-12,contactY(att,a.name)));
    const facing=def.facing===-a.dir,guarded=facing&&guardMatches(def,a.name);
    const repeating=fighterStyle(att.def).group==='swift'?Math.max(.66,1-.085*att.repeatCount):Math.max(.60,1-.10*att.repeatCount);
    const wasStunned=def.hitStun>0;
    const counter=!!(def.attack&&!def.attack.hit||def.attack?.hit&&def.attack.elapsed<def.attack.move.duration);
    const comboDamp=Math.max(.68,1-.07*Math.max(0,att.combo-1));
    const armorBonus=att.armored?1.20:1,armorResist=def.armored?.84:1;
    const damage=Math.max(1,Math.round(m.damage*a.damageScale*armorBonus*armorResist*repeating*(counter?1.15:1)*comboDamp));
    const mass=def.style.mass,dir=a.dir;a.connected=true;
    if(guarded){
      a.guarded=true;
      const perfect=def.guardAge<=.135&&def.guard>=12&&att.repeatCount<3&&!m.cost;
      if(perfect){
        const st=statOf(def);if(st)st.parries++;if(def===p1){practiceLog('PARRY');guideEvent('parry');}
        def.guard=Math.min(100,def.guard+5);att.hitStun=.30;att.state='hurt';att.attack=null;att.attackCooldown=.30;
        def.counterReady=.55;feedback(def,'PARRY!');impactAt(def.x-dir*52,hitY,'#c9f9ff',1.15,dir);
        hitStop=Math.max(hitStop,.095);playSFX('block');vibrateImpact(att,.5);return;
      }
      def.guard=Math.max(0,def.guard-(m.cost?35:kick?25:16)*(m.trait?.guard||1)/def.style.guard);
      const previousHp=def.hp;def.hp=Math.max(1,def.hp-Math.max(1,Math.round(damage*.12)));def.damageTaken+=previousHp-def.hp;const st=statOf(def),as=statOf(att);if(st)st.blocks++;if(as)as.damage+=previousHp-def.hp;
      def.x+=dir*m.knock*.37/mass;def.guardAge+=.15;att.combo=0;
      impactAt(def.x-dir*35,hitY,'#83d8ff',.65,dir);playSFX('block');hitStop=Math.max(hitStop,.035);
      if(def.guard<=0){def.blocking=false;def.guardBreak=.72;def.hitStun=.46;def.state='hurt';def.attack=null;feedback(def,'GUARD BREAK');}
      return;
    }
    const bonus=att.counterReady>0?1.24:1;att.counterReady=0;
    const previousHp=def.hp;def.hp=Math.max(0,def.hp-Math.round(damage*bonus));def.damageTaken+=previousHp-def.hp;def.hitStun=m.stun;def.state='hurt';def.attack=null;def.moving=false;
    def.attackCooldown=Math.max(def.attackCooldown,m.stun);def.flashTimer=.13;def.x+=dir*m.knock/mass;def.dashTimer=0;def.blocking=false;def.guardStance=null;def.crouching=false;
    if(m.knockdown&&def.onGround&&def.hp>0){
      def.state='down';def.downTime=.78;def.downDuration=.78;def.hitStun=.78;def.attackCooldown=Math.max(def.attackCooldown,.81);
      def.queuedMove=null;def.queueTime=0;feedback(att,'SWEEP!',.6);groundImpact(def.x,.75,dir);
    }
    if(m.antiAir&&!def.onGround){def.vy=Math.min(def.vy,-200);feedback(att,'ANTI-AIR!',.65);}
    def.combo=0;att.combo=att.comboWindow>0&&wasStunned?att.combo+1:1;att.comboWindow=.82;
    att.bestCombo=Math.max(att.bestCombo,att.combo);const st=statOf(att);if(st){st.hits++;st.damage+=previousHp-def.hp;st.combo=Math.max(st.combo,att.combo);}if(att===p1){practiceLog('HIT '+(previousHp-def.hp));guideEvent(m.cost?'special':moveFamily(a.name));}
    if(counter||bonus>1)feedback(att,'COUNTER!',.8);
    if(!att.armored&&att.transformTimer<=0){
      att.hitsDealt++;
      if(att.hitsDealt>=8){att.transformPending=true;}
    }
    att.totalHits++;
    if(m.trait?.energy)att.energy=Math.min(100,att.energy+m.trait.energy);if(m.trait?.restoreGuard)att.guard=Math.min(100,att.guard+m.trait.restoreGuard);if(m.trait?.heal)att.hp=Math.min(att.maxHp,att.hp+m.trait.heal);
    if(att===p1&&gameMode!=='local'&&gameType!=='training'&&!attractActive)run.bestCombo=Math.max(run.bestCombo,att.combo);
    playSFX(m.cost?'special':kick?'kick':'punch');
    impactAt(def.x-dir*m.knock*.42,hitY,m.cost?att.def.color:kick?'#ffb74b':'#f9f4e6',m.cost?1.55:kick?1.1:.7,dir);
    hitStop=Math.max(hitStop,m.stop);cameraKick=Math.max(cameraKick,m.cost?.78:kick?.40:.18);
    if(a.name==='special3'&&cinematic)cinematic.hit=true;
    vibrateImpact(def,m.cost?1:kick?.55:.28);
    if(def.hp<=0){
      if(gameType==='training'){def.hp=def.maxHp;feedback(att,'KO — PRACTICE');}
      else endRound(att===p1?'p1':'p2');
    }else playVoice(def,m.cost?'groan':'ouch');
  }
  function advanceAttack(f,other,dt){
    if(!f.attack)return;const a=f.attack,m=a.move;a.elapsed+=dt;
    if(a.elapsed>=m.impact&&!a.hit)resolveAttack(f,other,m);
    if(f.attack===a&&a.elapsed>=m.duration){f.attack=null;if(f.state!=='ko'&&f.state!=='hurt')f.state='idle';}
  }
  function getHumanInput(player){
    const km=player===1?settings.keyMap:P2_KEYS,pad=padStates[player-1]||{},alternate=player===1&&gameMode==='cpu';
    const held=k=>!!keys[km[k]],pressed=k=>!!justPressed[km[k]],touch=player===1?touchState:{},tap=player===1?touchJust:{};
    return {left:held('left')||pad.left||touch.left||(alternate&&keys.ArrowLeft),right:held('right')||pad.right||touch.right||(alternate&&keys.ArrowRight),
      jump:pressed('jump')||pad.jump||tap.jump||(alternate&&justPressed.ArrowUp),crouch:held('crouch')||pad.crouch||touch.crouch||(alternate&&keys.ArrowDown),
      block:held('block')||pad.block||touch.block,punch:pressed('punch')||pad.punch||tap.punch,kick:pressed('kick')||pad.kick||tap.kick,
      special1:pressed('special1')||pad.special1||tap.special1||(alternate&&justPressed.Space),special2:pressed('special2')||pad.special2||tap.special2,special3:pressed('special3')||pad.special3||tap.special3};
  }
  function moveFighter(f,input,dt,other,damageScale=1,speedMultiplier=1){
    const wasBlocking=f.blocking;
    f.blocking=!!(input.block&&f.state==='idle'&&f.guard>0&&f.guardBreak<=0&&f.hitStun<=0&&f.transformTimer<=0);
    f.guardStance=f.blocking?(f.onGround?(input.crouch?'low':'high'):'air'):null;
    f.guardAge=f.blocking?(wasBlocking?f.guardAge+dt:0):10;if(f===p1&&f.blocking&&!wasBlocking)guideEvent('block');
    if(f.blocking)f.guard=Math.max(0,f.guard-dt*4.2/f.style.guard);
    else f.guard=Math.min(100,f.guard+dt*16*f.style.guard);
    if(f.guard<=0&&f.blocking){f.blocking=false;f.guardStance=null;f.guardBreak=.55;}
    f.crouching=f.onGround&&(f.state==='idle'?!!input.crouch:isLowAttack(f.attack?.name)||f.attack?.name==='uppercut'&&!f.attack.hit);
    const move=Number(!!input.right)-Number(!!input.left),free=f.state==='idle'&&f.hitStun<=0&&f.dashTimer<=0&&f.transformTimer<=0;
    f.moving=!!(free&&!f.blocking&&!f.crouching&&move);
    const walkSpeed=(300+f.def.spd*1.35)*f.style.speed*speedMultiplier*(f.armored?.96:1);
    if(f.moving){f.walkDir=move;if(f.onGround)f.x+=move*walkSpeed*dt;}
    if(!f.onGround){
      if(f.hitStun>0)f.airVX*=Math.max(0,1-dt*8);
      else if(f.blocking)f.airVX*=Math.max(0,1-dt*4);
      else if(f.state==='idle')f.airVX+=(move*walkSpeed*.85-f.airVX)*Math.min(1,dt*9);
      else if(isAirAttack(f.attack?.name))f.airVX*=Math.max(0,1-dt*1.7);
      f.x+=(f.airVX||0)*dt;
    }
    if((input.jump||f.queuedJump&&f.queueTime>0)&&free&&f.onGround&&!f.blocking&&!input.crouch){
      f.vy=JUMP_VEL*(f.style.group==='swift'?1.13:f.style.group==='titan'?.89:1);f.onGround=false;f.airAttacks=0;f.airVX=move*walkSpeed*.92;f.crouching=false;f.queuedJump=false;playSFX('jump');if(f===p1)guideEvent('jump');
    }
    queueAttack(f,input);
    if(f.queuedMove&&f.queueTime>0&&(canAttack(f)||canChain(f,f.queuedMove))){
      const requested=f.queuedMove;
      if(beginAttack(f,requested,damageScale)){f.queuedMove=null;f.queueTime=0;f.queuedJump=false;}
      else if(MOVES[requested]?.cost>f.energy){feedback(f,'LOW ENERGY',.55);f.queuedMove=null;f.queueTime=0;f.queuedJump=false;}
    }
  }
  function effectiveCPU(){
    const cfg=DIFF_CFG[settings.difficulty]||DIFF_CFG.MEDIUM;
    const progress=gameType==='tournament'||gameType==='time'?ladderIdx/Math.max(1,tournamentOpponents.length-1):gameType==='survival'||gameType==='bossrush'?Math.min(1,run.wins/10):0;
    return {...cfg,reaction:Math.max(.105,cfg.reaction*(1-.28*progress)*(p2Def.isBoss?.82:1)),block:Math.min(.93,cfg.block+.16*progress),evade:Math.min(.5,cfg.evade+.14*progress),special:Math.min(.52,cfg.special+.16*progress),speed:cfg.speed*(1+.07*progress),dmg:cfg.dmg*(1+.07*progress)};
  }
  function cpuInput(f,other,dt,cfg){
    const d=Math.abs(f.x-other.x),toward=Math.sign(other.x-f.x)||1;
    f.aiTimer-=dt;f.aiGuard=Math.max(0,f.aiGuard-dt);
    if(f.aiTimer<=0){
      f.aiTimer=cfg.reaction*(.74+Math.random()*.45);f.aiDir=0;f.aiChoice=null;f.aiCrouch=false;f.aiJump=false;
      const threat=other.attack&&!other.attack.hit&&d<other.attack.move.reach+25;
      const spam=moveFamily(other.lastMove)==='punch'&&other.repeatCount>=1&&other.repeatWindow>0;
      const punish=other.attack?.hit&&!other.attack.connected||other.guardBreak>0||other.hitStun>0;
      const adapt=settings.difficulty!=='EASY'&&spam;
      const boss=f.def.isBoss?1.13:1,parryChance=Math.min(.94,(cfg.block+(spam?.28:0))*boss);
      if(adapt&&f.counterReady>0&&!threat&&canAttack(f)&&d<=moveFor(f,'kick').reach){f.aiGuard=0;f.aiChoice=d<=moveFor(f,'punch').reach?'punch':'kick';}
      else if(adapt&&threat&&f.guard<25){f.aiGuard=0;f.aiDir=-toward;}
      else if(threat&&f.guard>16&&Math.random()<parryChance){f.aiGuard=.18+Math.random()*.28;f.aiCrouch=moveBand(other.attack.name)==='low'||(moveBand(other.attack.name)==='high'&&Math.random()<.32);}
      else if(threat&&Math.random()<cfg.evade+(spam?.18:0)){f.aiDir=-toward;}
      else if(f.aiGuard<=0&&(canAttack(f)||f.attack?.connected)){
        const reach=moveFor(f,'kick').reach,close=moveFor(f,'punch').reach;
        if(d>reach+25){f.aiDir=toward;if(f.energy>=55&&d<=moveFor(f,'special3').reach&&Math.random()<cfg.special*.4)f.aiChoice='special3';}
        else if(f.energy>=25&&(Math.random()<cfg.special*boss||(other.blocking&&other.guard<45))){f.aiChoice=f.energy>=55&&Math.random()<.28?'special3':f.energy>=35&&Math.random()<.45?'special2':'special1';}
        else if(d<=reach&&(d>close-10||punish||spam||Math.random()<.56))f.aiChoice='kick';
        else if(d<=close)f.aiChoice='punch';
        else f.aiDir=toward;
        if(f.onGround&&f.aiChoice&&['punch','kick'].includes(f.aiChoice)){
          const highGuard=other.blocking&&other.guardStance==='high',lowGuard=other.blocking&&other.guardStance==='low';
          if(lowGuard&&d<reach&&Math.random()<.48&&settings.difficulty!=='EASY'){f.aiJump=true;f.aiChoice='kick';}
          else if(other.onGround&&(highGuard||Math.random()<.24)){f.aiCrouch=true;}
          else if(!other.onGround&&d<close&&Math.random()<.46){f.aiCrouch=true;f.aiDir=toward;f.aiChoice='punch';}
          else if(d<reach&&Math.random()<.10&&settings.difficulty!=='EASY')f.aiJump=true;
        }
        if(other.blocking&&other.guard>60&&!punish&&!f.aiCrouch&&!f.aiJump&&Math.random()<.24){f.aiChoice=null;f.aiDir=-toward;}
      }else if(d>320)f.aiDir=toward;
    }
    const choice=f.aiChoice,jump=f.aiJump;f.aiChoice=null;f.aiJump=false;
    if(f.aiGuard>0&&other.attack&&!other.attack.hit)f.aiCrouch=moveBand(other.attack.name)==='low';
    return {left:f.aiDir<0,right:f.aiDir>0,block:f.aiGuard>0,crouch:!!f.aiCrouch,jump:!!jump,[choice||'_none']:true};
  }
  function startArmour(f){
    f.transformPending=false;f.transformTimer=.82;f.armourFlashTimer=.82;f.moving=false;feedback(f,'DIVINE ARMOUR!',1.1);
    playSFX('armour');playVoice(f,'battlecry');spawnSpecialFX(f.x,f.y-210,f.def.color);cameraKick=Math.max(cameraKick,.32);
  }
  function updateHealthTrail(f,dt){
    if(settings.reducedMotion||f.hp>f.hpSeen){f.hpTrail=f.hp;f.hpTrailHold=0;}
    else if(f.hp<f.hpSeen){f.hpTrail=Math.max(f.hpTrail,f.hpSeen);f.hpTrailHold=.22;}
    else if(f.hpTrailHold>0)f.hpTrailHold=Math.max(0,f.hpTrailHold-dt);
    else f.hpTrail=Math.max(f.hp,f.hpTrail-dt*f.maxHp*.48);
    f.hpSeen=f.hp;
  }
  function updateFighterTimers(f,dt){
    updateHealthTrail(f,dt);
    f.animT+=dt;f.guardBlend+=(Number(!!f.blocking)-(f.guardBlend||0))*Math.min(1,dt*16);f.crouchBlend+=(Number(!!f.crouching)-(f.crouchBlend||0))*Math.min(1,dt*17);f.landingTime=Math.max(0,(f.landingTime||0)-dt);f.flashTimer=Math.max(0,f.flashTimer-dt);f.armourFlashTimer=Math.max(0,f.armourFlashTimer-dt);
    f.messageTime=Math.max(0,f.messageTime-dt);f.comboWindow=Math.max(0,f.comboWindow-dt);
    if(!f.comboWindow)f.combo=0;
    f.repeatWindow=Math.max(0,f.repeatWindow-dt);f.counterReady=Math.max(0,f.counterReady-dt);if(!f.repeatWindow)f.repeatCount=0;
    if(f.state==='ko')f.koTime+=dt;if(f.state==='victory')f.victoryTime+=dt;
    if(!f.onGround||f.vy<0){f.vy+=GRAVITY*dt;f.y+=f.vy*dt;if(f.y>=GROUND_Y){const landing=f.vy;f.y=GROUND_Y;f.vy=0;f.onGround=true;f.airAttacks=0;f.airVX=0;f.landingTime=Math.min(.15,landing/5000);
        if(f.attack&&isAirAttack(f.attack.name)){f.attack=null;if(f.state!=='hurt')f.state='idle';f.attackCooldown=Math.max(.06,Math.min(.15,f.attackCooldown));}
        if(f.queuedMove&&isAirAttack(f.queuedMove)&&!f.queuedJump){f.queuedMove=null;f.queueTime=0;}if(landing>410)groundImpact(f.x,Math.min(1.2,landing/950)*f.style.mass,f.facing);}}
    if(roundEnded)return;
    if(f.transformPending&&!f.attack&&f.state==='idle'&&f.onGround)startArmour(f);
    if(f.transformTimer>0){const was=f.transformTimer;f.transformTimer=Math.max(0,f.transformTimer-dt);if(was>.38&&f.transformTimer<=.38){f.armored=true;f.armourTime=12;}}
    if(f.armored&&f.transformTimer<=0){f.armourTime=Math.max(0,f.armourTime-dt);if(!f.armourTime){f.armored=false;f.hitsDealt=0;feedback(f,'ARMOUR EXPIRED');}}
    f.attackCooldown=Math.max(0,f.attackCooldown-dt);f.hitStun=Math.max(0,f.hitStun-dt);f.guardBreak=Math.max(0,f.guardBreak-dt);
    f.energy=Math.min(100,f.energy+dt*(f.style.group==='guardian'?10:8.5));f.queueTime=Math.max(0,f.queueTime-dt);if(!f.queueTime){f.queuedMove=null;f.queuedJump=false;}
    if(f.state==='down'){
      f.downTime=Math.max(0,f.downTime-dt);
      if(f.downTime<=0){f.state='idle';f.crouching=false;f.hitStun=0;f.landingTime=.12;}
    }
    if(f.state==='hurt'&&f.hitStun<=0)f.state='idle';
    if(f.dashTimer>0){f.x+=f.dashDir*(850*f.style.speed)*dt;f.dashTimer=Math.max(0,f.dashTimer-dt);}
  }
  function updateFight(dt){
    const raw=dt;for(const f of [p1,p2]){f.prevSimX=f.x;f.prevSimY=f.y;}fxClock+=raw;cameraKick=Math.max(0,cameraKick-raw*2.5);
    updateCinematic(raw);
    if(roundIntroRemaining>0&&!roundEnded){roundIntroRemaining=Math.max(0,roundIntroRemaining-raw);if(entranceRemaining>0){entranceRemaining=Math.max(0,entranceRemaining-raw);const t=1-entranceRemaining/entranceTotal,e=t*t*(3-2*t);p1.x=245+295*e;p2.x=W-p1.x;if(entranceRemaining===0)finishEntrance();}for(const f of [p1,p2]){f.animT+=raw;if(f.moving||f.dashTimer>0)f.gaitDistance+=Math.abs(f.x-f.prevSimX);}return;}
    if(entranceRemaining>0)finishEntrance();
    if(!roundEnded){
      if(gameType!=='training'){timer=Math.max(0,timer-raw);if(!attractActive)run.elapsed+=raw;if(timer<=0){const a=p1.hp/p1.maxHp,b=p2.hp/p2.maxHp;endRound(Math.abs(a-b)<.0001?'draw':a>b?'p1':'p2');return;}}
      if(hitStop>0){hitStop=Math.max(0,hitStop-raw);if(!attractActive)queueAttack(p1,getHumanInput(1));if(gameMode==='local')queueAttack(p2,getHumanInput(2));return;}
      dt*=combatSpeed();
    }
    for(const f of [p1,p2])updateFighterTimers(f,dt);
    for(let i=specialFX.length-1;i>=0;i--){const s=specialFX[i];s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(s.life<=0)specialFX.splice(i,1);}
    for(let i=impactFX.length-1;i>=0;i--){impactFX[i].life-=dt;if(impactFX[i].life<=0)impactFX.splice(i,1);}
    if(roundEnded){if(resultCountdown>0){resultCountdown-=raw;if(resultCountdown<=0)finishRound();}return;}
    const face=p1.x<=p2.x?1:-1;if(!p1.attack&&!p1.blocking)p1.facing=face;if(!p2.attack&&!p2.blocking)p2.facing=-face;
    if(attractActive){const cfg=effectiveCPU();moveFighter(p1,cpuInput(p1,p2,dt,cfg),dt,p2,cfg.dmg,cfg.speed);}else{const input=getHumanInput(1);if(gameType==='training')practiceInput(input);moveFighter(p1,input,dt,p2);}
    if(gameMode==='local')moveFighter(p2,getHumanInput(2),dt,p1);
    else if(gameType==='training'&&trainingDummy!=='CPU')moveFighter(p2,dummyInput(dt),dt,p1);
    else{const cfg=effectiveCPU();moveFighter(p2,cpuInput(p2,p1,dt,cfg),dt,p1,cfg.dmg*(p2.def.isBoss?1.04:1),cfg.speed);}
    const gap=Math.abs(p1.x-p2.x),minGap=Math.max(150,Math.min(235,MIN_FIGHTER_DIST*(p1.style.mass+p2.style.mass)/2,Math.min(moveFor(p1,'punch').reach,moveFor(p2,'punch').reach)*.94));
    if(gap<minGap&&p1.onGround&&p2.onGround){const left=p1.x<=p2.x?p1:p2,right=left===p1?p2:p1,mid=(left.x+right.x)/2;left.x=Math.max(120,Math.min(W-120-minGap,mid-minGap/2));right.x=left.x+minGap;}
    p1.x=Math.max(120,Math.min(W-120,p1.x));p2.x=Math.max(120,Math.min(W-120,p2.x));
    for(const f of [p1,p2])if(f.moving||f.dashTimer>0)f.gaitDistance+=Math.abs(f.x-f.prevSimX);
    // Resolve the first contact in time rather than always favouring player one.
    const strikeOrder=[p1,p2].sort((a,b)=>(a.attack?a.attack.move.impact-a.attack.elapsed:99)-(b.attack?b.attack.move.impact-b.attack.elapsed:99));
    advanceAttack(strikeOrder[0],strikeOrder[1],dt);if(!roundEnded)advanceAttack(strikeOrder[1],strikeOrder[0],dt);
    p1.x=Math.max(120,Math.min(W-120,p1.x));p2.x=Math.max(120,Math.min(W-120,p2.x));
    if(gameType==='training'){p1.energy=100;p2.energy=100;if(trainingDummy!=='CPU')p1.hp=p1.maxHp;coachUpdate(dt);}
  }

  // ==================== DIVINE AND LIVING ARENA PRESENTATION ====================
  // Sprite-based spectral layers: only existing character-specific summon poses.
  const summonCache=new Map();
  function startCinematic(f){
    if(cinematic&&cinematic.f!==f)return;
    cinematic={f,age:0,hit:false,dir:f.facing,armoured:f.armored||f.cosmeticArmour};
    cinematicDuck=.52;syncMusic();
  }
  function updateCinematic(dt){
    if(!cinematic)return;
    cinematic.age+=dt;
    if(cinematic.age>=1.42){cinematic=null;cinematicDuck=1;syncMusic();}
  }
  function resetCinematic(){cinematic=null;cinematicDuck=1;hitStop=0;cameraKick=0;syncMusic();}
  function summonTexture(f,armoured,phase=2,next=phase,mix=0){
    const key=(armoured?'SPRITE_ARMOUR_SPECIAL_PILOT:':'SPRITE_SPECIAL_PILOT:')+f.def.id;
    let sheet=getCleanSprite(key);if(!sheet)return null;
    const profile=profileFor(key),geo=geometryFor(sheet,profile),seq=profile.special3||profile.special,pose=seq[phase]||[2,2],to=seq[next]||pose;
    const middle=intermediatePose(key,'special',{from:pose,to,frac:mix}),cacheKey=key+':'+phase+':'+(middle?.index??'native');
    if(summonCache.has(cacheKey))return summonCache.get(cacheKey);
    const fr=middle?middle.frame:geo.rows[pose[0]]?.[pose[1]];if(middle)sheet=middle.im;
    if(!fr)return null;
    const out=document.createElement('canvas');out.width=420;out.height=420;
    const cx=out.getContext('2d'),scale=Math.min(410/fr.sw,410/fr.sh),w=fr.sw*scale,h=fr.sh*scale;
    cx.drawImage(sheet,fr.sx,fr.sy,fr.sw,fr.sh,(420-w)/2,5,w,h);
    // Fade the lower fighter body and keep the top/lateral coloured energy,
    // preserving the actual dragon, tiger, bird, etc. drawn in that sprite.
    try{
      const im=cx.getImageData(0,0,420,420),d=im.data;
      for(let y=0;y<420;y++)for(let x=0;x<420;x++){
        const p=(y*420+x)*4;if(!d[p+3])continue;
        const r=d[p],g=d[p+1],b=d[p+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b),sat=hi?((hi-lo)/hi):0;
        const skin=r>g*1.12&&g>b*1.1&&r-b>24;
        const lateral=Math.min(1,Math.abs(x-210)/100),topFade=Math.max(0,1-Math.max(0,y-245)/160);
        const centerMask=y<122?1:Math.min(1,.14+lateral*.94),energy=Math.max(.08,Math.min(1,sat*1.8+(hi-150)/180));
        const magenta=Math.min(r,b)>177&&g<70&&Math.abs(r-b)<45&&d[p+3]<235;
        const permitted=['HOTEI','VENUS','CHAOS','FALAK','DOKKAEBI'].includes(f.def.id);
        d[p+3]=Math.round(d[p+3]*topFade*centerMask*energy*(skin&&y>75?.25:1)*(magenta&&!permitted?.28:1));
      }
      cx.putImageData(im,0,0);
    }catch(e){}
    if(summonCache.size>=12)summonCache.delete(summonCache.keys().next().value);
    summonCache.set(cacheKey,out);return out;
  }
  function glowAt(x,y,r,color,alpha){
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=alpha;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  }
  function drawDivineBehind(){
    if(!cinematic)return;
    const {f,age,dir}=cinematic,a=Math.min(1,age/.20)*Math.min(1,(1.42-age)/.40);
    if(a<=0)return;const intense=settings.reducedMotion?.48:1;
    ctx.save();ctx.fillStyle='rgba(2,5,15,'+(a*.45)+')';ctx.fillRect(-120,-120,W+240,H+240);
    const x=Math.max(390,Math.min(W-390,f.x+dir*80)),y=f.y-510;
    glowAt(x,y,610,f.def.color,a*.30*intense);
    const phase=settings.reducedMotion?2:age<.24?1:age<.74?2:age<1.06?3:2;
    const mix=settings.reducedMotion?0:age<.24?age/.24:age<.74?(age-.24)/.50:age<1.06?(age-.74)/.32:0;
    const next=phase===1?2:phase===2&&age<.74?3:phase===3?2:phase;
    const tex=summonTexture(f,cinematic.armoured,phase,next,mix);
    if(tex){
      const size=850+(settings.reducedMotion?0:age*180);
      ctx.save();ctx.translate(x,y+100);ctx.scale(dir,1);ctx.globalCompositeOperation='screen';ctx.globalAlpha=a*.70;ctx.drawImage(tex,-size/2,-size*.68,size,size);ctx.restore();
    }
    ctx.globalCompositeOperation='screen';ctx.strokeStyle=f.def.color;ctx.lineWidth=5;ctx.globalAlpha=a*.55;
    for(let i=0;i<3;i++){const r=190+age*(250+i*60)+i*90;ctx.beginPath();ctx.ellipse(f.x,f.y-45,r,r*.20,0,0,TAU);ctx.stroke();}
    if(!settings.reducedMotion){ctx.globalAlpha=a*.30;ctx.lineWidth=3;for(let i=0;i<22;i++){const ang=i*TAU/22+age*.18,rad=300+((i*89)%220);ctx.beginPath();ctx.moveTo(x+Math.cos(ang)*rad,y+Math.sin(ang)*rad*.7);ctx.lineTo(x+Math.cos(ang)*(rad+180),y+Math.sin(ang)*(rad+180)*.7);ctx.stroke();}}
    ctx.restore();
  }
  function drawArmourAura(f){
    if(f.transformTimer<=0&&!(f.armored&&f.armourTime>0))return;
    const transforming=f.transformTimer>0,ph=transforming?1-f.transformTimer/.82:fxClock;
    const a=transforming?.50+.40*Math.sin(ph*Math.PI):.12;
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=a;ctx.strokeStyle=f.def.color;ctx.lineWidth=transforming?7:2;
    const h=(FIGHTER_HEIGHTS[f.def.id]||370),rx=transforming?110+ph*190:100+Math.sin(fxClock*3)*7;
    for(let i=0;i<(transforming?4:1);i++){ctx.beginPath();ctx.ellipse(f.x,f.y-20-h*(transforming?(i/4)*ph*.9:0),rx+i*20,22+i*7,0,0,TAU);ctx.stroke();}
    ctx.restore();if(transforming){glowAt(f.x,f.y-h*.53,260,f.def.color,.24*Math.sin(ph*Math.PI));if(settings.flashEffects)glowAt(f.x,f.y-h*.53,150,'#ffffff',.19*Math.sin(ph*Math.PI));}
  }
  // GLORIOUS Living Arenas: source-art anchored local motion. Coordinates are
  // in a 960x540 inspection space, NOT screen pixels. Each stage's artwork is
  // sampled exclusively inside its own material masks, at a bounded cadence.
  const R=(kind,x,y,w,h,amp=4,seed=0)=>({kind,p:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],amp,seed});
  const P=(kind,p,amp=4,seed=0)=>({kind,p,amp,seed});
  const ARENA_REGIONS={
    'SILA':[
      P('cloud',[[107,0],[875,0],[828,94],[730,94],[550,130],[487,86],[405,100],[398,18],[191,20],[163,89],[112,87]],9),
      P('foliage',[[0,91],[99,100],[103,147],[43,168],[0,157]],4),
      P('foliage',[[795,240],[956,210],[960,301],[860,322]],3)
    ],
    'KRATING':[
      P('cloud',[[340,0],[820,0],[804,103],[725,145],[674,170],[614,126],[552,32],[472,118],[401,77]],7),
      P('foliage',[[450,245],[520,245],[553,304],[462,329]],3),P('foliage',[[880,274],[960,258],[960,397],[895,370]],4),
      P('foliage',[[0,278],[57,280],[70,386],[0,409]],4),
      P('fabric',[[54,238],[92,230],[105,305],[78,315],[57,309]],2),
      P('fabric',[[865,245],[894,240],[918,257],[918,312],[882,318]],2)
    ],
    'HOTEI':[
      P('cloud',[[192,0],[890,0],[869,70],[804,87],[699,113],[609,146],[541,192],[407,142],[357,52],[299,90]],8),
      P('fabric',[[8,211],[51,209],[25,317],[0,326]],5),P('fabric',[[118,244],[142,241],[143,287],[124,295]],2),P('fabric',[[150,238],[176,230],[176,278],[153,285]],3),
      P('fabric',[[232,235],[286,235],[284,287],[260,302],[233,290]],4),P('fabric',[[391,244],[420,246],[418,299],[393,302]],3),
      P('fabric',[[598,233],[645,228],[645,271],[623,283],[602,275]],3),P('fabric',[[779,226],[826,217],[825,268],[803,275],[781,267]],3),
      P('fabric',[[907,165],[929,165],[960,239],[960,309],[941,291]],5),
      P('fabric',[[523,244],[544,217],[557,239],[558,316],[542,303]],4),P('fabric',[[311,259],[337,271],[374,260],[369,286],[338,309],[314,286]],4),P('fabric',[[665,229],[697,235],[724,230],[706,251],[679,255]],3),
      R('fall',494,160,19,47,4),R('fall',518,181,13,36,3),
      P('reflection',[[161,377],[814,370],[959,459],[960,539],[6,539],[29,465]],3)
    ],
    'SEOUL WATERSIDE':[
      P('water',[[223,283],[958,279],[958,301],[774,302],[715,361],[245,361],[198,302]],4),
      P('water',[[0,291],[187,287],[187,303],[0,303]],3),
      R('neon',57,132,37,111,0,1),R('neon',122,104,44,139,0,2),R('neon',692,168,40,80,0,3),R('neon',764,85,52,161,0,4),R('neon',860,135,43,109,0,5),
      R('neon',294,252,55,17,0,6),R('neon',348,252,58,17,0,7),R('neon',506,251,61,20,0,8),R('neon',556,252,52,18,0,9)
    ],
    'BANGKOK STREET':[
      R('neon',281,146,69,31,0,1),R('neon',350,110,23,72,0,2),R('neon',618,39,28,92,0,3),R('neon',617,132,83,38,0,4),R('neon',263,182,37,39,0,5),R('neon',848,205,111,30,0,6),R('neon',309,76,57,22,0,7),
      R('lamp',54,135,25,33,0,8),R('lamp',899,140,22,30,0,9),R('lamp',824,145,24,30,0,10),R('lamp',667,40,41,21,0,11),R('lamp',254,39,39,23,0,12),
      P('reflection',[[0,427],[960,424],[960,540],[0,540]],3),P('reflection',[[330,321],[534,283],[691,395],[368,402]],2)
    ],
    'FUTURE CITY':[
      P('neon',[[649,41],[691,43],[691,160],[647,158]],0,1),P('neon',[[597,44],[620,11],[618,78],[593,101]],0,2),
      P('screen',[[599,189],[620,163],[620,241],[598,264]],1,3),R('neon',578,186,10,79,0,4),
      P('screen',[[542,153],[567,147],[565,173],[541,178]],1,5),R('neon',84,237,75,31,0,6),R('neon',700,263,54,27,0,7),R('neon',599,279,58,21,0,8),R('neon',348,297,33,14,0,9),
      R('neon',79,2,91,118,0,10),P('neon',[[281,3],[350,0],[402,123],[301,110]],0,11),
      P('reflection',[[371,337],[570,337],[960,518],[960,540],[0,540],[6,452]],4),
      P('cloud',[[174,40],[242,40],[276,129],[252,144],[208,139]],4)
    ],
    'CHAOS':[
      P('spin',[[492,0],[831,0],[829,94],[742,138],[649,170],[550,140],[501,97]],10),
      P('vortex',[[535,120],[660,123],[650,181],[623,233],[611,295],[570,329],[531,295],[539,227],[559,171]],10),
      P('cloud',[[43,0],[440,0],[469,92],[438,154],[401,114],[315,100],[269,65],[173,76],[84,42]],9),
      P('flame',[[525,208],[619,208],[613,295],[591,332],[548,329],[532,299]],12),
      R('flame',73,315,38,60,7,1),R('flame',135,318,45,35,6,2),R('flame',793,317,42,35,6,3),R('flame',856,350,40,38,6,4),R('flame',924,325,32,27,5,5),
      P('flame',[[178,495],[274,493],[262,524],[184,523]],5,6),P('flame',[[642,494],[745,491],[771,523],[626,523]],5,7),
      P('water',[[211,346],[735,346],[735,388],[218,393]],7),P('reflection',[[41,397],[892,399],[884,468],[40,475]],3)
    ],
    'JUJAK':[
      P('flame',[[345,133],[458,123],[482,190],[429,244],[390,265],[344,258]],8),
      P('flame',[[479,125],[628,130],[586,239],[498,258],[469,247]],8,2),
      P('flame',[[401,234],[534,234],[569,344],[517,380],[426,376],[380,346]],11,3),
      P('flame',[[4,353],[359,351],[410,389],[22,396]],7,4),P('flame',[[590,348],[960,347],[960,385],[578,388]],7,5),
      P('cloud',[[99,0],[828,0],[798,139],[665,110],[595,84],[366,92],[197,144],[126,125]],8)
    ],
    'FOREST':[
      P('foliage',[[0,0],[442,0],[406,89],[323,118],[198,151],[81,168],[0,124]],5),
      P('foliage',[[587,0],[960,0],[960,169],[847,192],[720,144],[675,90]],5,2),
      P('cloud',[[282,142],[664,111],[751,274],[678,344],[255,337]],4),
      R('ray',425,30,247,311,0)
    ],
    'AUSSIE BUSH':[
      P('foliage',[[0,0],[394,0],[395,80],[286,109],[158,109],[55,148],[0,152]],4),
      P('foliage',[[612,0],[960,0],[960,152],[867,151],[739,112],[651,95]],5,2),
      P('foliage',[[0,245],[310,239],[349,329],[0,350]],3),
      P('foliage',[[665,244],[960,220],[960,355],[683,339]],3,4),
      P('heat',[[286,223],[673,223],[654,294],[340,302]],3)
    ],
    'BLUE MOUNTAINS':[
      P('cloud',[[0,0],[960,0],[960,160],[765,189],[650,169],[537,202],[403,201],[244,173],[0,162]],9),
      P('cloud',[[278,214],[650,220],[790,299],[722,349],[410,333],[244,285]],5),
      R('ray',455,246,258,114,0,1)
    ],
    'SPACE SHIP':[
      R('screen',464,139,31,150,2),R('lamp',429,104,105,27,0,1),P('screen',[[408,275],[548,275],[586,325],[386,325]],2,2),
      R('neon',180,207,106,44,0,3),R('neon',668,208,108,39,0,4),
      P('reflection',[[279,350],[674,350],[856,522],[111,522]],2)
    ],
    'ORBIT':[
      P('cloud',[[0,308],[179,310],[444,334],[675,354],[960,369],[960,410],[0,410]],8),
      P('water',[[0,316],[306,322],[590,347],[960,374],[960,408],[0,408]],5),
      R('stars',0,0,960,298,0),P('reflection',[[0,436],[960,436],[960,539],[0,539]],3)
    ],
    'HEAVEN':[
      P('cloud',[[0,0],[350,0],[309,84],[151,118],[85,215],[0,253]],12),P('cloud',[[604,0],[960,0],[960,246],[883,230],[790,138],[674,114]],12,2),
      P('cloud',[[0,270],[250,267],[339,345],[305,405],[0,408]],9),P('cloud',[[667,264],[960,263],[960,408],[663,389]],9,3),
      R('ray',388,0,182,340,0),P('reflection',[[0,425],[960,425],[960,540],[0,540]],3)
    ],
    'GLORY CLOUDS':[
      P('cloud',[[0,0],[290,0],[284,111],[173,146],[0,170]],8),P('cloud',[[577,0],[960,0],[960,116],[744,175],[617,110]],9,2),
      R('ray',393,5,357,303,0),R('fabric',69,249,36,172,3),R('fabric',262,214,35,150,2),R('fabric',613,188,40,164,3),R('fabric',857,235,38,180,3),
      R('flame',54,408,18,36,4),R('flame',898,408,18,38,4)
    ],
    'RAHU':[
      P('cloud',[[0,0],[960,0],[960,106],[798,121],[650,143],[540,108],[424,111],[292,131],[163,95],[0,87]],9),
      P('vortex',[[380,13],[584,13],[599,78],[555,146],[403,145],[361,83]],5),
      R('corona',423,44,117,120,0),R('lamp',59,336,26,35,0),R('lamp',855,335,26,35,0,2),
      P('reflection',[[261,404],[697,405],[783,538],[180,538]],2)
    ],
    'FALAK':[
      P('vortex',[[255,0],[685,0],[727,99],[650,187],[545,194],[465,154],[348,162],[271,118]],14),
      R('cloud',0,0,254,123,7),R('cloud',718,0,242,121,8,2),R('flame',104,318,45,44,6),R('flame',817,318,45,45,6,2),
      R('reflection',26,401,206,106,3),R('reflection',706,407,213,105,3,2)
    ],
    'MICTLANTECUHTLI':[
      P('cloud',[[300,0],[655,0],[677,134],[577,220],[397,211],[310,144]],8),
      P('water',[[317,279],[636,280],[683,368],[289,368]],5),R('flame',99,271,41,75,5),R('flame',805,277,42,72,6,2),
      P('cloud',[[351,285],[605,285],[642,378],[329,378]],7),R('flame',191,247,33,27,4),R('flame',706,258,33,31,4,3),
      P('reflection',[[0,396],[960,396],[960,540],[0,540]],3)
    ],
    'GLORIOUS ARENA':[
      R('crowd',0,220,321,140,3),R('crowd',644,216,316,146,3,2),R('screen',345,204,272,91,0),R('screen',340,310,282,34,0,2),R('screen',0,332,313,46,0,3),R('screen',648,332,312,46,0,4),
      R('ray',0,0,279,326,0),R('ray',680,0,280,329,0,3),R('ray',315,0,330,250,0,2)
    ],
    'YAKSHA':[
      P('cloud',[[259,0],[750,0],[700,77],[546,113],[401,60]],5),
      P('foliage',[[0,0],[220,0],[220,142],[73,215],[0,130]],4),P('foliage',[[734,0],[960,0],[960,134],[866,151],[786,82]],4,2),
      R('fabric',120,238,34,71,2),R('fabric',626,237,30,72,2,2)
    ],
    'VAYU':[
      P('cloud',[[0,0],[960,0],[960,172],[783,164],[644,181],[431,182],[206,163],[0,133]],12),
      P('fall',[[167,225],[327,231],[321,264],[170,259]],5),
      P('fall',[[309,347],[409,306],[577,307],[650,350],[653,400],[314,400]],9),
      R('fall',482,225,106,30,5),P('foliage',[[0,121],[152,138],[174,232],[0,249]],4),P('foliage',[[765,108],[960,81],[960,250],[780,238]],4,2)
    ],
    'TALAGAN':[
      P('fall',[[88,157],[203,147],[214,330],[151,374],[102,355]],8),P('fall',[[745,145],[845,132],[883,336],[822,380],[764,339]],9,2),
      P('water',[[150,311],[763,310],[819,380],[141,395]],9),
      P('vortex',[[410,122],[492,116],[515,182],[575,211],[586,296],[486,288],[412,251]],6),
      P('cloud',[[259,0],[734,0],[706,130],[613,105],[488,74],[334,105]],7),R('lamp',89,300,40,35,0),R('lamp',799,302,43,36,0,2)
    ],
    'DESERT OASIS':[
      P('water',[[200,277],[791,262],[813,387],[161,388]],6),
      P('fall',[[422,236],[470,234],[487,305],[421,313]],5),R('fall',544,246,33,52,4),
      P('foliage',[[0,0],[175,0],[168,230],[0,219]],6),P('foliage',[[786,0],[960,0],[960,225],[810,202]],6,2),
      R('flame',80,327,28,61,4),R('flame',859,321,30,67,4,2),P('cloud',[[184,0],[794,0],[798,107],[565,117],[328,105]],7)
    ],
    'HACHIMAN':[
      R('flame',91,283,48,54,6),R('flame',183,284,29,38,5,2),R('flame',558,337,37,36,6,3),R('flame',818,307,34,49,5,4),R('flame',723,298,21,25,5,5),
      P('cloud',[[457,100],[707,96],[680,258],[543,268],[465,219]],5),R('ray',434,30,242,284,0)
    ],
    'HANUMAN':[
      P('foliage',[[0,0],[485,0],[476,112],[373,180],[240,230],[0,196]],5),P('foliage',[[588,0],[960,0],[960,203],[788,202],[676,122]],5,2),
      P('foliage',[[0,210],[200,223],[231,416],[0,418]],4),P('foliage',[[736,213],[960,200],[960,416],[714,408]],4,2),R('ray',363,8,348,276,0)
    ],
    'ERAWAN':[
      P('cloud',[[0,0],[960,0],[960,120],[772,157],[613,157],[412,116],[218,133],[0,107]],12),
      P('water',[[0,276],[239,267],[293,293],[0,343]],4),P('water',[[670,268],[960,272],[960,344],[652,304]],4,2),
      P('reflection',[[278,310],[698,311],[960,539],[0,539]],3),R('ray',362,0,300,230,0)
    ],
    'TEMPLE':[
      P('foliage',[[0,0],[206,0],[192,117],[0,88]],4),P('foliage',[[763,0],[960,0],[960,101],[807,76]],4,2),
      P('cloud',[[289,0],[727,0],[711,66],[596,139],[488,132],[404,90]],6),
      R('lamp',78,274,28,41,0),R('lamp',225,333,19,37,0,2),R('lamp',840,330,23,39,0,3),P('reflection',[[0,397],[960,397],[960,540],[0,540]],3)
    ],
    'THAI COUNTRYSIDE':[
      P('cloud',[[120,0],[849,0],[731,103],[566,164],[417,134],[300,79]],8),
      P('foliage',[[0,0],[178,0],[198,235],[0,209]],5),P('foliage',[[737,110],[960,99],[960,305],[795,291]],4,2),
      P('water',[[231,323],[712,323],[803,389],[164,391]],4),P('foliage',[[0,316],[960,316],[960,403],[0,403]],3)
    ],
    'WHIRO':[
      P('cloud',[[0,0],[960,0],[960,147],[802,132],[616,179],[409,152],[194,128],[0,125]],13),
      P('flame',[[201,128],[370,128],[429,236],[320,261],[260,210]],10),P('flame',[[572,160],[769,135],[817,269],[640,305]],10,2),
      P('flame',[[310,261],[662,263],[687,335],[416,331]],7,3),R('flame',65,478,128,55,7,4),R('flame',790,492,100,39,7,5)
    ],
    'VENUS':[
      P('fabric',[[0,0],[188,0],[155,53],[32,89],[0,69]],4),P('fabric',[[669,0],[960,0],[960,62],[857,54],[741,17]],4,2),
      R('fabric',6,107,35,183,3),R('fabric',910,130,42,159,3,2),P('cloud',[[208,0],[759,0],[660,91],[481,82],[338,101]],7),
      R('fall',191,281,71,98,5),R('fall',639,296,60,85,5,2),P('water',[[103,367],[279,367],[279,421],[102,421]],4),P('water',[[664,365],[864,367],[864,419],[664,419]],4,2),R('ray',368,5,253,264,0)
    ],
    'BACKSTAGE':[
      R('neon',312,106,328,20,0),R('neon',135,178,13,175,0,2),R('neon',804,178,14,167,0,3),R('lamp',22,46,115,24,0,4),R('lamp',835,42,110,25,0,5),R('screen',397,158,169,36,0)
    ],
    'CAR PARK':[
      R('screen',412,133,158,74,0),R('screen',401,210,174,75,0,2),R('neon',108,187,70,75,0,3),R('neon',720,210,76,54,0,4),
      P('reflection',[[0,438],[960,428],[960,540],[0,540]],4),R('ray',202,61,174,169,0),R('ray',595,54,168,194,0,2)
    ],
    'COILLISION':[
      R('crowd',2,227,956,126,3),R('screen',0,173,960,63,0),R('screen',0,343,960,45,0,2),
      R('ray',0,0,310,263,0),R('ray',620,0,340,263,0,2),R('lamp',462,25,25,27,0)
    ],
    'DANGER ZONE':[
      R('crowd',0,214,960,92,2),R('screen',0,179,960,38,0),
      R('flame',213,213,45,127,8),R('flame',344,239,38,105,8,2),R('flame',582,230,37,112,8,3),R('flame',690,222,38,117,8,4),
      R('ray',120,0,290,215,0),R('ray',575,0,285,215,0,2),R('neon',63,477,828,17,0)
    ],
    'LOCKER ROOM':[
      R('neon',25,153,260,22,0,1),R('neon',335,153,278,24,0,2),R('neon',656,153,280,22,0,3),
      R('screen',354,223,54,44,0,4),R('screen',550,216,68,50,0,5),R('lamp',470,22,20,38,0,6),R('screen',40,185,226,31,0)
    ],
    'MERCH':[
      R('neon',328,120,302,27,0),R('screen',339,157,277,38,0,2),R('lamp',69,38,77,23,0,3),R('lamp',823,38,74,23,0,4),R('neon',137,201,9,172,0,5),R('neon',800,202,9,175,0,6)
    ],
    'PENDULUM':[
      P('pendulum',[[355,73],[600,73],[650,140],[636,259],[577,293],[382,292],[311,230],[313,137]],5),
      R('crowd',0,233,960,136,3),R('screen',0,208,960,36,0,2),R('ray',0,0,315,322,0),R('ray',645,0,315,322,0,2)
    ],
    'SKYTRAK':[
      R('screen',300,143,353,35,0),R('crowd',0,309,960,104,3),R('screen',0,414,960,39,0,2),
      R('ray',80,79,277,258,0),R('ray',598,83,284,247,0,2),R('neon',228,43,515,49,0,3)
    ],
    'THE WALL':[
      R('screen',283,91,397,319,0),R('screen',0,120,278,218,0,2),R('screen',685,120,275,219,0,3),R('crowd',0,306,248,74,2),R('crowd',720,313,240,69,2,2),R('ray',131,0,195,210,0),R('ray',626,0,195,210,0,2)
    ],
    'TUNNEL':[
      R('screen',157,221,156,56,0),R('screen',395,218,132,62,0,2),R('screen',605,220,76,47,0,3),R('screen',709,220,91,49,0,4),
      R('lamp',458,104,36,14,0),R('lamp',452,151,47,14,0,2),R('neon',33,131,83,13,0,3),R('neon',830,129,96,16,0,4)
    ]
  };
  const GRAPHICS_PRESETS={
    CLASSIC:{hz:0,particles:0,detail:0},ENHANCED:{hz:18,particles:.64,detail:.72},CINEMATIC:{hz:30,particles:1,detail:1}
  };
  const graphics=()=>GRAPHICS_PRESETS[settings.graphicsQuality]||GRAPHICS_PRESETS.ENHANCED;
  const stageMotion=()=>settings.arenaAnimation&&!settings.reducedMotion&&graphics().hz>0;
  // Full-frame silent cinematic loops, independent of the combat clock.
  // Only the current arena is decoded; no network request is needed.
  const HYBRID_ARENA_MEDIA=(()=>{try{return JSON.parse(document.getElementById('packed-arena-video-data')?.textContent||'{}');}catch(e){return {};}})();
  let arenaMedia=null;
  const hybridAvailable=id=>{
    const m=HYBRID_ARENA_MEDIA[id],uri=assetData['STAGE:'+id];
    return !!(m?.data&&stageMotion()&&!customKeys.has('STAGE:'+id)&&(!m.sourceSig||assetSigMatches('STAGE:'+id,m.sourceSig)));
  };
  function releaseArenaMedia(){
    const a=arenaMedia;arenaMedia=null;if(!a)return;
    try{a.video.pause();a.video.removeAttribute('src');a.video.load();}catch(e){}
    if(a.url&&a.url.startsWith('blob:'))try{URL.revokeObjectURL(a.url);}catch(e){}
  }
  function prepareArenaMedia(id){
    if(!hybridAvailable(id)){releaseArenaMedia();return null;}
    if(arenaMedia?.id===id)return arenaMedia;
    releaseArenaMedia();
    const video=document.createElement('video');
    if(!video||typeof video.play!=='function')return null;
    const original=HYBRID_ARENA_MEDIA[id].data,alternative=id==='HOTEI'?STUDIO_DATA.hoteiWebm:null;
    const canMP4=!!video.canPlayType?.('video/mp4'),canWebM=!!video.canPlayType?.('video/webm; codecs="vp9"');
    const sources=[...(canMP4?[original]:[]),...(alternative&&canWebM?[alternative]:[])];
    if(!sources.length){arenaMedia={id,video,failed:true};return arenaMedia;}
    const a={id,video,url:null,failed:false,pending:false,sourceIndex:0,retryAt:0,lastTime:null,lastProgress:performance.now()};arenaMedia=a;
    const attach=()=>{
      if(arenaMedia!==a)return;
      const data=sources[a.sourceIndex];if(!data){a.failed=true;return;}
      try{
        video.pause();if(a.url?.startsWith('blob:'))URL.revokeObjectURL(a.url);
        a.pending=false;a.failed=false;a.lastTime=null;a.lastProgress=performance.now();a.retryAt=0;
        if(data.startsWith('data:')){
          const mime=data.slice(5,data.indexOf(';'));
          try{const bytes=decodeDataBytes(data);a.url=URL.createObjectURL(new Blob([bytes],{type:mime}));}catch(e){a.url=data;}
        }else a.url=data; // direct local clip: decode only the current arena
        video.src=a.url;video.load();
      }catch(e){a.failed=true;}
    };
    a.nextSource=()=>{if(arenaMedia!==a)return;if(a.sourceIndex+1<sources.length){a.sourceIndex++;attach();}else a.failed=true;};
    try{
      video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;video.preload='auto';
      video.addEventListener('error',()=>a.nextSource());
      attach();
    }catch(e){a.failed=true;}
    return a;
  }
  function syncArenaMedia(){
    if(screen!=='fight'&&screen!=='vs'){releaseArenaMedia();return;}
    const id=STAGES[stageIdx]?.id;
    if(!hybridAvailable(id)){releaseArenaMedia();return;}
    const a=prepareArenaMedia(id);if(!a||a.failed)return;
    const shouldPlay=screen==='fight'&&!paused&&!document.hidden;
    if(!shouldPlay){if(!a.video.paused)a.video.pause();a.lastProgress=performance.now();return;}
    const now=performance.now();
    if(a.lastTime!==a.video.currentTime){a.lastTime=a.video.currentTime;a.lastProgress=now;}
    if(a.id==='HOTEI'&&now-a.lastProgress>3200&&!a.video.paused){a.nextSource();return;}
    if(a.video.paused&&!a.pending&&now>=a.retryAt){
      a.pending=true;const sourceIndex=a.sourceIndex;
      const fail=e=>{if(arenaMedia!==a||a.sourceIndex!==sourceIndex)return;a.pending=false;if(a.id==='HOTEI'&&(e?.name==='NotAllowedError'||e?.name==='AbortError')){a.retryAt=performance.now()+750;a.lastProgress=performance.now();}else a.nextSource();};
      try{Promise.resolve(a.video.play()).then(()=>{if(a.sourceIndex!==sourceIndex)return;a.pending=false;if(arenaMedia!==a||screen!=='fight'||paused||document.hidden)a.video.pause();}).catch(fail);}
      catch(e){fail(e);}
    }
  }
  function drawHybridArena(id){
    const a=arenaMedia;
    if(!a||a.id!==id||a.failed||!hybridAvailable(id)||a.video.readyState<2||!a.video.videoWidth||!a.video.videoHeight)return false;
    const v=a.video,r=Math.max(W/v.videoWidth,H/v.videoHeight),w=v.videoWidth*r,h=v.videoHeight*r;
    try{ctx.drawImage(v,(W-w)/2,(H-h)/2,w,h);return true;}catch(e){return false;}
  }

  // Adaptive *environment* budget only; gameplay/simulation is never slowed.
  let ambientBudget=1,renderMean=1/60;
  function recordRenderBudget(dt){
    if(dt<=0||dt>.12)return;renderMean=renderMean*.965+dt*.035;
    if(renderMean>1/43)ambientBudget=Math.max(.48,ambientBudget-.007);
    else if(renderMean<1/56)ambientBudget=Math.min(1,ambientBudget+.004);
  }
  const safeClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth01=v=>{v=safeClamp(v,0,1);return v*v*(3-2*v);};
  function shapePath(g,pts){g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();}
  // Lighting, never displacement: the original wallpaper remains exactly in
  // place. A single full-frame, low-resolution illumination buffer modulates
  // existing bright details. Its masks fade to zero within the region edges.
  // No copied donor plates, moving rectangles, elephant/flag cutouts or warps.
  const safeArenaCache={stage:null};
  function prepareSafeArena(im,id){
    if(safeArenaCache.stage?.im===im&&safeArenaCache.stage.id===id)return safeArenaCache.stage;
    const n=480,m=270,surface=document.createElement('canvas');surface.width=n;surface.height=m;
    const g=surface.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,n,m);
    const source=g.getImageData(0,0,n,m),image=g.createImageData(n,m),rgba=source.data;
    const weight=new Float32Array(n*m),kind=new Uint8Array(n*m),phase=new Float32Array(n*m);
    const types={cloud:1,foliage:2,fabric:2,water:3,reflection:3,fall:3,flame:4,neon:5,lamp:5,screen:5,spin:6,vortex:6,heat:4,planet:6,star:5,stars:5,light:5,crowd:2};
    for(const [j,r] of (ARENA_REGIONS[id]||[]).entries()){
      const poly=r.p.map(p=>[p[0]*.5,p[1]*.5]),minX=Math.max(0,Math.floor(Math.min(...poly.map(p=>p[0])))),maxX=Math.min(n-1,Math.ceil(Math.max(...poly.map(p=>p[0])))),minY=Math.max(0,Math.floor(Math.min(...poly.map(p=>p[1])))),maxY=Math.min(m-1,Math.ceil(Math.max(...poly.map(p=>p[1]))));
      const cx=(minX+maxX)/2,cy=(minY+maxY)/2,rx=Math.max(2,(maxX-minX)/2),ry=Math.max(2,(maxY-minY)/2),type=types[r.kind]||1;
      for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
        let inside=false,d=1e6;
        for(let k=0,l=poly.length-1;k<poly.length;l=k++){
          const [ax,ay]=poly[k],[bx,by]=poly[l],dx=bx-ax,dy=by-ay;
          if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
          const v=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/Math.max(.001,dx*dx+dy*dy)));
          d=Math.min(d,Math.hypot(x-ax-v*dx,y-ay-v*dy));
        }
        if(!inside)continue;const edge=Math.min(1,d/Math.max(2,Math.min(7,rx*.16,ry*.16))),rad=Math.max(0,1-((x-cx)/rx)**2-((y-cy)/ry)**2);
        const i=y*n+x,p=i*4,luma=(.2126*rgba[p]+.7152*rgba[p+1]+.0722*rgba[p+2])/255,sat=(Math.max(rgba[p],rgba[p+1],rgba[p+2])-Math.min(rgba[p],rgba[p+1],rgba[p+2]))/255;
        // Reflections and lamps illuminate existing bright texture, not the
        // surrounding bricks or signs. Dark parts remain untouched.
        const material=type===5?Math.max(0,(luma+.35*sat-.38)*1.45):type===4?Math.max(0,(luma+.25*sat-.31)*1.55):Math.pow(luma,.9);
        const a=rad*rad*edge*edge*Math.min(1,material)*(type===5?.32:type===4?.26:type===3?.20:type===6?.15:.12);
        if(a>weight[i]){weight[i]=a;kind[i]=type;phase[i]=(j*1.87+(r.seed||0)*.73);}
      }
    }
    // The exact wallpaper colour at each pixel is retained in the light map;
    // only alpha is updated with time. No source sampling is offset.
    for(let i=0;i<kind.length;i++){let p=i*4;image.data[p]=Math.min(255,rgba[p]*1.12+10);image.data[p+1]=Math.min(255,rgba[p+1]*1.12+10);image.data[p+2]=Math.min(255,rgba[p+2]*1.12+10);}
    g.clearRect(0,0,n,m);
    const active=[];for(let i=0;i<weight.length;i++)if(weight[i]>.0005)active.push(i);
    return safeArenaCache.stage={im,id,surface,g,image,weight,kind,phase,active,n,m,tick:-1};
  }
  function drawLivingStage(id,t){
    if(!stageMotion()||customKeys.has('STAGE:'+id))return;
    const im=getImg('STAGE:'+id);if(!isImgReady(im))return;
    const a=prepareSafeArena(im,id),q=graphics(),tick=Math.floor(t*Math.max(8,Math.min(18,q.hz*ambientBudget)));
    if(a.tick!==tick){
      a.tick=tick;
      for(const i of a.active){
        const x=i%a.n,y=Math.floor(i/a.n),p=a.phase[i];let wave;
        switch(a.kind[i]){
          case 3:wave=.30+.70*Math.pow(.5+.5*Math.sin(y*.24+x*.025-t*2.5+p),4);break;
          case 4:wave=.50+.30*Math.sin(t*5.3+p+x*.05)+.20*Math.sin(t*8.8+y*.11);break;
          case 5:wave=.48+.42*Math.sin(t*(1.2+(p%2)*.4)+p);break;
          case 6:wave=.40+.50*Math.sin(t*.8+Math.atan2(y-80,x-240)*3+p);break;
          case 2:wave=.55+.40*Math.sin(t*1.9+x*.09+p);break;
          default:wave=.45+.45*Math.sin(t*.48+x*.021+y*.009+p);
        }
        a.image.data[i*4+3]=Math.round(255*a.weight[i]*Math.max(0,wave)*q.detail);
      }
      a.g.putImageData(a.image,0,0);
    }
    const r=Math.max(W/im.naturalWidth,H/im.naturalHeight),width=im.naturalWidth*r,height=im.naturalHeight*r;
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=.86;ctx.drawImage(a.surface,(W-width)/2,(H-height)/2,width,height);ctx.restore();
    // Additional sparse light and atmospheric particles are rendered by the
    // existing stage-specific particle system, never as copied image panels.
  }

  // Championship material lighting. The still is always the geometry.
  // No displacement, copied panels, mesh warping or second wallpaper.
  const materialArenaCache={stage:null};
  const MATERIAL_KIND={cloud:1,foliage:2,fabric:2,water:3,reflection:3,flame:4,heat:4,neon:5,lamp:5,screen:5,star:5,stars:5,light:5,spin:6,vortex:6,planet:6,fall:7,crowd:8,ray:9};
  function prepareMaterialArena(im,id){
    if(materialArenaCache.stage?.im===im&&materialArenaCache.stage.id===id)return materialArenaCache.stage;
    const n=480,m=270,surface=document.createElement('canvas');surface.width=n;surface.height=m;
    try{
      const g=surface.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,n,m);
      const src=g.getImageData(0,0,n,m).data,layer=g.createImageData(n,m);
      const weight=new Float32Array(n*m),phase=new Float32Array(n*m),kind=new Uint8Array(n*m),group=new Uint8Array(n*m),anchors=[];
      const regions=ARENA_REGIONS[id]||[];
      for(const [j,r] of regions.entries()){
        const poly=r.p.map(([x,y])=>[x*.5,y*.5]),minX=Math.max(0,Math.floor(Math.min(...poly.map(p=>p[0])))),maxX=Math.min(n-1,Math.ceil(Math.max(...poly.map(p=>p[0])))),minY=Math.max(0,Math.floor(Math.min(...poly.map(p=>p[1])))),maxY=Math.min(m-1,Math.ceil(Math.max(...poly.map(p=>p[1]))));
        const type=MATERIAL_KIND[r.kind]||1,feather=Math.max(1.5,Math.min(13,(maxX-minX)*.23,(maxY-minY)*.23));
        let best=0,anchor=null;
        for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
          let inside=false,dist=1e6;
          for(let k=0,l=poly.length-1;k<poly.length;l=k++){
            const [ax,ay]=poly[k],[bx,by]=poly[l],dx=bx-ax,dy=by-ay;
            if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
            const v=safeClamp(((x-ax)*dx+(y-ay)*dy)/Math.max(.001,dx*dx+dy*dy),0,1);
            const ex=x-ax-v*dx,ey=y-ay-v*dy;dist=Math.min(dist,ex*ex+ey*ey);
          }
          if(!inside)continue;
          const i=y*n+x,p=i*4,red=src[p]/255,green=src[p+1]/255,blue=src[p+2]/255;
          const lum=.2126*red+.7152*green+.0722*blue,sat=Math.max(red,green,blue)-Math.min(red,green,blue);
          const edge=smooth01(Math.sqrt(dist)/feather);
          // Only existing luminous/warm/wet details respond strongly. Dark
          // surfaces and the exterior of every mask receive no added light.
          let a;
          switch(type){
            case 3:case 7:a=.36*smooth01((lum+.16*sat-.18)/.67);break;
            case 4:a=.43*smooth01((lum+.32*Math.max(0,red-blue)-.22)/.68)*(.35+.65*smooth01((red-blue+.10)/.48));break;
            case 5:a=.52*smooth01((lum+.32*sat-.25)/.65);break;
            case 8:a=.15*smooth01((lum-.36)/.56);break;
            case 2:a=.16*Math.pow(lum,1.5);break;
            case 9:a=.23*Math.pow(lum,1.4);break;
            case 6:a=.25*Math.pow(lum,.95);break;
            default:a=.14*Math.pow(lum,1.2);
          }
          a*=edge;
          if(a>weight[i]){
            weight[i]=a;kind[i]=type;group[i]=j;
            phase[i]=(type===3?y*.52+x*.043:type===7?y*.63+x*.24:type===4?y*.14+x*.07:type===6?Math.atan2(y-80,x-240)*4:x*.034+y*.021)+j*1.77;
          }
          if((type===4||type===7||(type===5&&y<95))&&a*lum>best){best=a*lum;anchor={x:x*2,y:y*2,type,j};}
        }
        if(anchor&&best>.045)anchors.push(anchor);
      }
      const active=[];for(let i=0;i<weight.length;i++)if(weight[i]>.001)active.push(i);
      g.clearRect(0,0,n,m);
      return materialArenaCache.stage={im,id,surface,g,src,layer,weight,phase,kind,group,active,anchors,regions,n,m,tick:NaN};
    }catch(e){return materialArenaCache.stage={im,id,failed:true};}
  }
  const BEAM_ARENAS=new Set(['GLORIOUS ARENA','COLLISION','DANGER ZONE','PENDULUM','SKYTRAK','THE WALL','GAUNTLET','POWERBALL','ATLASPHERE']);
  function drawMaterialArena(id,t){
    if(!stageMotion()||customKeys.has('STAGE:'+id))return;
    const im=getImg('STAGE:'+id);if(!isImgReady(im))return;
    const a=prepareMaterialArena(im,id);if(a.failed)return;
    const q=graphics(),hz=Math.max(8,Math.min(24,q.hz*ambientBudget)),tick=Math.floor(t*hz);
    if(a.tick!==tick||a.detail!==q.detail){
      a.tick=tick;a.detail=q.detail;
      const pulses=a.regions.map((r,j)=>{
        const p=t*(.54+.17*(j%5))+j*1.93;
        const w=.56*Math.sin(p)+.25*Math.sin(p*2.63+1);
        // Asynchronous, soft lamp dips rather than full-screen flashes.
        return w-(settings.flashEffects?.29*Math.pow(.5+.5*Math.sin(p*3.2),12):0);
      });
      const dst=a.layer.data,src=a.src;
      for(const i of a.active){
        const p=a.phase[i],k=i*4;let w;
        switch(a.kind[i]){
          case 3:w=.95*Math.pow(.5+.5*Math.sin(p-t*3.0),4)-.24+.15*Math.sin(p*.47+t*1.4);break;
          case 7:w=.93*Math.pow(.5+.5*Math.sin(p-t*7.1),3)-.22;break;
          case 4:w=.64*Math.sin(p-t*5.8)+.24*Math.sin(p*1.77-t*8.9);break;
          case 5:w=pulses[a.group[i]];break;
          case 6:w=.62*Math.sin(p-t*.79)+.18*Math.sin(p*2.9+t*.43);break;
          case 8:w=.42*Math.sin(p+t*.75)+.18*Math.sin(p*3.1-t*1.65);break;
          case 9:w=.55*Math.sin(p*.4+t*.52);break;
          case 2:w=a.id==='HOTEI'?.82*Math.sin(p*1.6-t*2.45)+.16*Math.sin(p*.8+t*1.2):.48*Math.sin(p+t*.94)+.23*Math.sin(p*.73-t*.43);break;
          default:w=.58*Math.sin(p*.45+t*.31);
        }
        if(!settings.flashEffects)w*=.7;
        const alpha=Math.abs(w)*a.weight[i]*q.detail;
        for(let c=0;c<3;c++)dst[k+c]=w>=0?Math.round(src[k+c]+(255-src[k+c])*.82):Math.round(src[k+c]*.24);
        dst[k+3]=Math.round(255*alpha);
      }
      a.g.putImageData(a.layer,0,0);
    }
    const r=Math.max(W/im.naturalWidth,H/im.naturalHeight),width=im.naturalWidth*r,height=im.naturalHeight*r;
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.drawImage(a.surface,(W-width)/2,(H-height)/2,width,height);
    // Real source anchors for the few atmospheric effects: embers start at
    // photographed flame pixels; overhead beams start at bright stage lamps.
    ctx.translate((W-width)/2,(H-height)/2);ctx.scale(width/960,height/540);
    const detail=q.detail*ambientBudget;
    if(BEAM_ARENAS.has(id)){
      const lamps=a.anchors.filter(p=>p.type===5&&p.y<185).slice(0,4);
      for(const [j,p] of lamps.entries()){
        opticalBeam(p.x,p.y,Math.PI/2+.24*Math.sin(t*.46+j*1.8),250,72,.15*detail,1);
        opticalBloom(p.x,p.y,14,.17*detail,2);
      }
    }
    ctx.globalCompositeOperation='screen';
    for(const [j,p] of a.anchors.filter(p=>p.type===4).slice(0,7).entries()){
      for(let i=0;i<Math.max(1,Math.round(5*detail));i++){
        const seed=j*17+i,life=(lightSeed(seed,1)+t*(.28+.17*lightSeed(seed,2)))%1,alpha=Math.sin(Math.PI*life)*.65*detail;
        const x=p.x+(lightSeed(seed,3)-.5)*26*life+Math.sin(t*1.6+seed)*5*life,y=p.y-life*(25+40*lightSeed(seed,4));
        ctx.globalAlpha=alpha;ctx.fillStyle=i%3?'#ffb45e':'#fff3b6';ctx.beginPath();ctx.arc(x,y,.65+lightSeed(seed,5)*.85,0,TAU);ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawCombatFeedback(){
    for(const [f,x,accent,align] of [[p1,55,'#59caff','left'],[p2,W-55,'#ff6583','right']]){
      if(f.combo>=2&&f.comboWindow>0){metalText(f.combo+' HIT COMBO',x,274,47,align,accent,false);}
      if(f.messageTime>0){drawOutlinedText(f.message,x,f.combo>=2?312:271,30,accent,'#07101a',5,align);}
    }
    if(cinematic&&!roundEnded&&cinematic.age<1.22){
      const txt=cinematic.f.def.special;
      ctx.save();ctx.globalAlpha=Math.min(1,cinematic.age/.17,(1.42-cinematic.age)/.2);
      const grad=ctx.createLinearGradient(0,300,0,465);grad.addColorStop(0,'transparent');grad.addColorStop(.45,'rgba(0,0,0,.65)');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,300,W,165);
      metalText(txt,W/2,405,fitText(txt,1640,88),'center',cinematic.f.def.color,true);ctx.restore();
    }
  }

  // Environment-aware hit and landing effects use simulation-time lifetimes
  // and are rendered with the original impact list.
  const WATER_STAGES=new Set(['TALAGAN','VAYU','SEOUL WATERSIDE','DESERT OASIS','VENUS','HOTEI','ERAWAN','BANGKOK STREET','FUTURE CITY','TEMPLE']);
  const FIRE_STAGES=new Set(['CHAOS','JUJAK','WHIRO','HACHIMAN','DANGER ZONE']);
  const INDOOR_STAGES=new Set(['SPACE SHIP','ORBIT','GLORIOUS ARENA','BACKSTAGE','CAR PARK','COILLISION','LOCKER ROOM','MERCH','PENDULUM','SKYTRAK','THE WALL','TUNNEL']);
  function groundMaterial(){const id=STAGES[stageIdx]?.id;return WATER_STAGES.has(id)?'water':FIRE_STAGES.has(id)?'ember':INDOOR_STAGES.has(id)?'spark':'dust';}
  function groundImpact(x,power,dir=1,material=groundMaterial()){
    if(settings.reducedMotion||graphics().detail<=0)return;
    if(impactFX.length>=38)impactFX.shift();
    impactFX.push({groundOnly:true,x,y:GROUND_Y-3,power,dir,material,life:.52,max:.52,seed:Math.random()*TAU});
  }
  function drawGroundFX(){
    if(settings.reducedMotion||graphics().detail<=0)return;
    ctx.save();
    for(const e of impactFX){
      if(!e.groundOnly)continue;
      const phase=clamp01(1-e.life/e.max),alpha=Math.pow(1-phase,1.7),r=30+phase*155*e.power,material=e.material;
      ctx.save();ctx.translate(e.x,e.y);ctx.scale(1,.32);
      ctx.strokeStyle=material==='water'?'#bde9ff':material==='ember'?'#ff9d43':material==='spark'?'#c3d5ed':'#d0b397';
      ctx.lineWidth=4+4*(1-phase);ctx.globalAlpha=alpha*.63;ctx.beginPath();ctx.ellipse(0,0,r,r,0,0,TAU);ctx.stroke();ctx.restore();
      const count=Math.floor(13*graphics().detail*ambientBudget);
      for(let j=0;j<count;j++){
        const a=e.seed+j*TAU/count,v=(45+(j*37)%75)*e.power,xx=e.x+Math.cos(a)*r*.78,yy=e.y-Math.sin(phase*Math.PI)*(v*.65+((j*23)%22));
        ctx.globalAlpha=alpha*(material==='dust'?.34:.76);
        ctx.fillStyle=material==='water'?'#c5eeff':material==='ember'?'#ffad52':material==='spark'?'#cbe9ff':'#bb9978';
        if(material==='dust'){const size=(11+phase*23)*(.7+j%4*.16);ctx.beginPath();ctx.ellipse(xx,yy,size,size*.56,0,0,TAU);ctx.fill();}
        else {ctx.save();ctx.translate(xx,yy);ctx.rotate(a);ctx.fillRect(-1,0,2+e.power,5+e.power*3*(1-phase));ctx.restore();}
      }
    }
    ctx.restore();
  }
  function drawMoveTrail(f){
    if(!f.attack||settings.reducedMotion||graphics().detail<=0)return;
    const a=f.attack,m=a.move,d=a.dir||f.facing,phase=a.elapsed/m.duration,contact=1-Math.min(1,Math.abs(a.elapsed-m.impact)/Math.max(.10,m.impact*.85));
    if(contact<=0)return;const h=FIGHTER_HEIGHTS[f.def.id]||360,kick=moveFamily(a.name)==='kick',special=!!m.cost,col=special?f.def.color:kick?'#ffcc76':'#e8f4ff';
    ctx.save();ctx.globalCompositeOperation='screen';ctx.translate(f.x,contactY(f,a.name));ctx.scale(d,1);
    const len=Math.min(m.reach*.83,h*(special?.91:kick?.74:.61));
    const grad=ctx.createLinearGradient(0,0,len,0);grad.addColorStop(0,'transparent');grad.addColorStop(.55,col);grad.addColorStop(1,'#ffffff');
    ctx.strokeStyle=grad;ctx.globalAlpha=contact*(special?.56:.34);ctx.lineWidth=special?12:kick?8:5;ctx.lineCap='round';
    for(let i=0;i<(special?3:2);i++){ctx.beginPath();ctx.moveTo(24,-18+i*11);ctx.quadraticCurveTo(len*.57,(kick?62:-22)+i*13,len,-16-i*12);ctx.stroke();}
    ctx.restore();
  }
  const ELEMENT_GROUP={
    BAEKHO:'frost',CHEONGRYONG:'water',TALAGAN:'water',VAYU:'wind',CHAOS:'fire',JUJAK:'fire',OGUN:'forge',
    DOKKAEBI:'lightning',MALINGEE:'lightning',SILA:'stone',ERAWAN:'stone',KRATING:'stone',YAKSHA:'stone',
    HOTEI:'prism',VENUS:'stars',DUMANGAN:'harvest',HANUMAN:'sun',HYEONMU:'shield',HAETAE:'sun',HACHIMAN:'banner',
    WHIRO:'void',RAHU:'eclipse',FALAK:'void',MICTLANTECUHTLI:'spectral'
  };
  function drawTransformationAccent(f){
    if(f.transformTimer<=0||settings.reducedMotion||graphics().detail<=0)return;
    const u=clamp01(1-f.transformTimer/.82),a=Math.sin(u*Math.PI),h=FIGHTER_HEIGHTS[f.def.id]||360,kind=ELEMENT_GROUP[f.def.id]||'sun';
    ctx.save();ctx.globalCompositeOperation='screen';ctx.translate(f.x,f.y-h*.48);ctx.globalAlpha=a*.54;ctx.strokeStyle=f.def.color;ctx.lineWidth=3+3*a;
    const n=10+(f.def.id.length%4);
    for(let i=0;i<n;i++){
      const rad=(h*.20+u*h*.43),theta=i*TAU/n+u*2.4,xx=Math.cos(theta)*rad,yy=Math.sin(theta)*rad*.72;
      if(kind==='prism')ctx.strokeStyle=['#fd7293','#ffdf68','#a1ff74','#63deff','#c993ff'][i%5];
      else ctx.strokeStyle=i%4===0?'#fff5d4':f.def.color;
      ctx.beginPath();
      if(['lightning','forge','stone','spectral'].includes(kind)){ctx.moveTo(xx*.50,yy*.50);ctx.lineTo(xx*.66+Math.sin(i*5)*20,yy*.6-11);ctx.lineTo(xx*.76,yy*.8);ctx.lineTo(xx,yy);ctx.stroke();}
      else if(['stars','harvest','sun','banner','fire'].includes(kind)){ctx.moveTo(xx*.44,yy*.44);ctx.quadraticCurveTo(xx*.78+Math.cos(theta+1)*26,yy*.69,xx,yy-18*u);ctx.stroke();}
      else{ctx.ellipse(0,0,rad,rad*.68,u*.8,theta,theta+.34+u*.25);ctx.stroke();}
    }
    if(kind==='eclipse'||kind==='void'||kind==='shield'){ctx.strokeStyle=f.def.color;ctx.globalAlpha=a*.7;ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,0,h*.36+u*75,h*.50+u*40,0,0,TAU);ctx.stroke();}
    ctx.restore();
  }

  function drawImpactFX(){
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(const e of impactFX){
      if(e.groundOnly)continue;
      const phase=1-e.life/e.max,alpha=Math.pow(1-phase,1.45),r=(23+phase*110)*e.power;
      ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=alpha*.82;ctx.strokeStyle=e.color;ctx.lineWidth=3+4*(1-phase);
      ctx.beginPath();ctx.ellipse(0,0,r,r*.65,-.14,0,TAU);ctx.stroke();
      for(let j=0;j<8;j++){
        const a=e.seed+j*TAU/8+Math.sin(j*11)*.19,len=(44+((j*73)%57)+phase*82)*e.power,thick=(3+((j*17)%5))*e.power*(1-phase*.55);
        const ix=Math.cos(a)*r*.19,iy=Math.sin(a)*r*.19,tx=Math.cos(a)*len,ty=Math.sin(a)*len;
        ctx.fillStyle=j%3===0?'#fff8d9':e.color;
        poly([[ix-Math.sin(a)*thick,iy+Math.cos(a)*thick],[tx,ty],[ix+Math.sin(a)*thick,iy-Math.cos(a)*thick]]);ctx.fill();
      }
      if(settings.flashEffects&&phase<.55){ctx.globalAlpha=alpha*.75;ctx.fillStyle='#fff9e3';ctx.beginPath();ctx.arc(0,0,Math.max(2,14*(1-phase)*e.power),0,TAU);ctx.fill();}
      ctx.restore();
    }
    ctx.restore();
  }
  function drawFight(dt) {
    const st = STAGES[stageIdx], bg = getImg(`STAGE:${st.id}`);
    ctx.save();const finishAge=roundEnded?Math.max(p1.koTime,p2.koTime):99,finishZoom=settings.reducedMotion||graphics().detail<=0?0:finishAge<.85?.085*Math.sin(Math.PI*finishAge/.85):0;const cinematicZoom=(cinematic&&!settings.reducedMotion?.07*Math.sin(Math.min(1,cinematic.age/1.42)*Math.PI):0)+finishZoom,shake=settings.screenShake&&!settings.reducedMotion?cameraKick*12:0,zoom=1+cinematicZoom+shake*.0013;
    const center=Math.max(W*.34,Math.min(W*.66,(p1.x+p2.x)/2));
    ctx.translate(center+Math.sin(fxClock*79)*shake,H/2+Math.cos(fxClock*63)*shake*.55);ctx.scale(zoom,zoom);ctx.translate(-center,-H/2);
    const videoDrawn=drawHybridArena(st.id);
    if(!videoDrawn){if(isImgReady(bg))drawCover(bg);else{ctx.fillStyle='#111827';ctx.fillRect(0,0,W,H);}}
    if(videoDrawn){updateAndDrawParticles(dt,st.id);}
    else drawMaterialArena(st.id,fxClock);
    drawDivineBehind();drawGroundFX();for(const f of [p1,p2]){drawArmourAura(f);drawTransformationAccent(f);drawMoveTrail(f);}drawFighter(p1);drawFighter(p2);

    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const s of specialFX){
      const a=Math.max(0,s.life*2);ctx.globalAlpha=a;ctx.strokeStyle=s.color;ctx.lineWidth=Math.max(1,s.size*.65);
      ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x-s.vx*.035,s.y-s.vy*.035);ctx.stroke();
      ctx.fillStyle='#fff3d4';ctx.beginPath();ctx.arc(s.x,s.y,Math.max(1,s.size*.31),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    drawImpactFX();
    ctx.restore();

    drawHealthBar(50,38,752,p1,true);
    drawHealthBar(W-802,38,752,p2,false);
    drawScoreHud();drawCombatFeedback();
    if(gameType==='training'){
      drawOutlinedText('TRAINING  ·  DUMMY: '+trainingDummy+'  ·  PAUSE FOR RESET',W/2,239,24,'#e4f1ff','#061020',4);
      drawPracticePanel();if(p1.lastMove){const m=p1.attack?.move||moveFor(p1,p1.lastMove),fmt=v=>Math.round(v*60)+'f';
        drawOutlinedText(p1.lastMove.toUpperCase()+'  /  STARTUP '+fmt(m.impact)+'  /  RECOVERY '+fmt(m.duration-m.impact),W/2,268,23,'#c0eaff','#061020',4);}
    }
    else if(['tournament','time','survival','bossrush','custom'].includes(gameType)){const txt=gameType==='survival'?'SURVIVAL — '+run.wins+' WINS':modeName()+' '+(ladderIdx+1)+'/'+tournamentOpponents.length;drawOutlinedText(txt,W/2,235,23,'#d4e5f8','#061020',4);if(gameType==='time')drawOutlinedText('TIME '+timeFormat(run.elapsed),W/2,265,24,'#ffd993','#061020',4);}

    if(entranceRemaining>0&&!roundEnded){metalText(p1.def.name,470,340,fitText(p1.def.name,680,70),'center',p1.def.color);metalText(p2.def.name,1450,340,fitText(p2.def.name,680,70),'center',p2.def.color);}
    else if(roundIntroRemaining>0&&!roundEnded){
      const msg=roundIntroRemaining>roundFightTail?(roundLabel()):'FIGHT!';
      metalText(msg,W/2,435,146);
    }
    if (roundResultText) {
      ctx.save();const resultFade=ctx.createLinearGradient(0,220,0,392);resultFade.addColorStop(0,'transparent');resultFade.addColorStop(.5,'rgba(0,0,0,.60)');resultFade.addColorStop(1,'transparent');ctx.fillStyle=resultFade;ctx.fillRect(0,220,W,172);
      drawOutlinedText(roundResultText,W/2,327,fitText(roundResultText,1710,88),'#ffcc55','#000',14);
      ctx.restore();
    }
  }
  // Mirrored inner ends: the diagonal meets the horizontal at exactly 56°.
  function meterShape(x,y,w,h,left){
    const d=h/Math.tan(56*Math.PI/180);
    return left?[[x,y],[x+w,y],[x+w-d,y+h],[x,y+h]]:[[x+d,y],[x+w,y],[x+w,y+h],[x,y+h]];
  }
  function hudMeter(x,y,w,h,left,pct,colors,accent,glow=0,sweep=false,trail=null){
    pct=clamp01(pct);ctx.save();
    poly(meterShape(x,y,w,h,left));ctx.fillStyle='#050911';ctx.fill();ctx.strokeStyle='#04060b';ctx.lineWidth=10;ctx.stroke();
    ctx.strokeStyle=chromeGradient(y,h);ctx.lineWidth=7;ctx.stroke();
    poly(meterShape(x+5,y+4,w-10,h-8,left));ctx.fillStyle='#070c18';ctx.fill();ctx.strokeStyle=accent;ctx.lineWidth=1.8;ctx.stroke();ctx.clip();
    const ix=x+5,iw=w-10,iy=y+4,ih=h-8;
    if(trail!==null&&trail>pct){
      trail=clamp01(trail);const damage=ctx.createLinearGradient(0,iy,0,iy+ih);
      damage.addColorStop(0,'#fff0bf');damage.addColorStop(.45,'#edaa4f');damage.addColorStop(1,'#983b1e');
      ctx.fillStyle=damage;ctx.fillRect(left?ix:ix+iw*(1-trail),iy,iw*trail,ih);
    }
    const fill=ctx.createLinearGradient(0,iy,0,iy+ih);
    fill.addColorStop(0,'#f4fdff');fill.addColorStop(.17,colors[0]);fill.addColorStop(.49,colors[1]);fill.addColorStop(.53,colors[2]);fill.addColorStop(.90,colors[1]);fill.addColorStop(1,'#131928');
    ctx.fillStyle=fill;ctx.fillRect(left?ix:ix+iw*(1-pct),iy,iw*pct,ih);
    const shine=ctx.createLinearGradient(0,iy,0,iy+ih);shine.addColorStop(0,'rgba(255,255,255,.4)');shine.addColorStop(.36,'rgba(255,255,255,.08)');shine.addColorStop(.51,'rgba(255,255,255,0)');shine.addColorStop(1,'rgba(0,0,0,.3)');ctx.fillStyle=shine;ctx.fillRect(ix,iy,iw,ih);
    if(sweep&&pct>0&&!settings.reducedMotion){
      ctx.save();ctx.beginPath();ctx.rect(left?ix:ix+iw*(1-pct),iy,iw*pct,ih);ctx.clip();ctx.fillStyle=sheenGradient(ix,ix+iw,iy,iy+ih,(uiNow()%2.2)/2.2,.65);ctx.fillRect(ix,iy,iw,ih);ctx.restore();
    }
    ctx.restore();
    if(glow>0){ctx.save();poly(meterShape(x,y,w,h,left));ctx.strokeStyle=accent;ctx.shadowColor=accent;ctx.shadowBlur=12*glow;ctx.globalAlpha=.45+.45*glow;ctx.lineWidth=2+glow*2;ctx.stroke();ctx.restore();}
  }
  function drawHealthBar(x,y,w,f,isLeft){
    const pct=clamp01(f.hp/f.maxHp),charging=!f.armored&&f.hitsDealt>0,charged=f.armored,near=f.hitsDealt>=6&&!charged,phase=settings.reducedMotion?.55:.5+.5*Math.sin(uiNow()*5.2),accent=isLeft?'#39c4ff':'#ff4967';
    const hpColors=pct>.35?['#c7ff83','#5ccc55','#19733b']:['#fff1a0','#ff6249','#9f1425'];
    const flash=f.flashTimer>0?Math.min(1,f.flashTimer/.25):0;
    hudMeter(x,y,w,50,isLeft,pct,hpColors,accent,flash*.75,charged,(f.hpTrail??f.hp)/f.maxHp);
    const role=attractActive?'CPU':isLeft?'P1':gameMode==='local'?'P2':'CPU',align=isLeft?'left':'right',tx=isLeft?x:x+w;
    metalText(role+'  '+f.def.name,tx,y+90,fitText(role+'  '+f.def.name,w-30,39),align,accent,false);
    const smallW=w*.56,bx=isLeft?x:x+w-smallW;
    hudMeter(bx,y+108,smallW,16,isLeft,f.guard/100,['#e0fdff','#44c8f6','#105992'],accent);
    drawOutlinedText('GUARD',isLeft?bx+smallW+14:bx-14,y+122,19,'#bcecff','#02060d',3,isLeft?'left':'right');
    hudMeter(bx,y+137,smallW,16,isLeft,f.energy/100,['#fff7ae','#efba35','#93560a'],'#f9d475',0,true);
    drawOutlinedText('SPECIAL',isLeft?bx+smallW+14:bx-14,y+151,19,'#ffe59d','#02060d',3,isLeft?'left':'right');
    const ap=charged?Math.max(0,f.armourTime/12):Math.min(1,f.hitsDealt/8),armColor=charged?'#e8fbff':near?'#ffef89':'#aab9ff',armglow=charged?.35+.65*phase:near?.35+.62*phase:charging?.15+.28*phase:0;
    hudMeter(bx,y+166,smallW,19,isLeft,ap,charged?['#f8ffff','#97edff','#397eb9']:['#f2ecff','#a685ff','#5535a2'],armColor,armglow,charged||charging);
    const armLabel=charged?'ARMOUR '+Math.ceil(f.armourTime)+'S':f.transformTimer>0||f.transformPending?'ARMOUR READY':f.hitsDealt>0?'ARMOUR '+Math.min(8,f.hitsDealt)+'/8':'ARMOUR 0/8';
    drawOutlinedText(armLabel,isLeft?bx+smallW+14:bx-14,y+182,20,armColor,'#02060d',4,isLeft?'left':'right');
  }
  function drawScoreHud(){
    // Compact central chrome medallion, first-to-two round status at each edge.
    const x=W/2;
    ctx.save();poly([[x-126,26],[x+126,26],[x+146,53],[x+118,157],[x+86,192],[x-86,192],[x-118,157],[x-146,53]]);
    ctx.fillStyle='#0a1321';ctx.fill();ctx.strokeStyle='#02050a';ctx.lineWidth=16;ctx.stroke();ctx.strokeStyle=chromeGradient(26,166);ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle=dualEdge(x-146,x+146);ctx.lineWidth=3;ctx.stroke();ctx.restore();
    metalText(gameType==='training'?'--':String(Math.ceil(timer)).padStart(2,'0'),x,117,100,'center',timer<15?'#ff314a':null,true);
    drawOutlinedText(gameType==='training'?'PRACTICE':gameType==='survival'?'SURVIVAL':roundLabel(),x,149,22,'#c5e5ff','#000',4);
    for(const [count,dx,color] of [[p1Wins,-1,'#43d0ff'],[p2Wins,1,'#ff5172']]){
      for(let i=0;i<roundTarget();i++){
        const cx=x+dx*(33+i*27),cy=174;ctx.save();poly([[cx,cy-9],[cx+12,cy],[cx,cy+9],[cx-12,cy]]);ctx.fillStyle=i<count?color:'#1b293e';ctx.fill();ctx.strokeStyle=i<count?'#c9f1ff':'#67748a';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
      }
    }
    drawOutlinedText(p1Wins+'  –  '+p2Wins,x,178,17,'#eef6ff','#02060d',3);
    if(gameType==='training')drawOutlinedText('PAUSE: ESC / OPTIONS',x,209,18,'#b9d7ed','#05101b',3);else if(combatSpeed()!==1)drawOutlinedText(Math.round(combatSpeed()*100)+'% SPEED',x,209,18,'#b9d7ed','#05101b',3);
  }

  // ==================== CHAMPIONSHIP MENUS ====================
  function menuButton(label,x,y,w,h,active=false,accent=null,size=34){
    menuPanel(x,y,w,h,active,accent||'#85cfff');
    drawOutlinedText(label,x+w/2,y+h/2+size*.34,fitText(label,w-24,Math.min(size,39)),active?(accent||'#82d6ff'):'#edf5ff','#07101d',4);
  }
  const MODE_RECTS=MODES.map((m,i)=>({i,x:W/2-700+(i%2)*710,y:185+Math.floor(i/2)*196,w:690,h:172}));
  function drawModeScreen(){
    menuBackdrop('PLAYER_SELECT',.38,.14);drawBackBtn();metalText('CHOOSE GAME MODE',W/2,121,80);
    for(const r of MODE_RECTS){const m=MODES[r.i],available=modeAvailable(m.id);menuPanel(r.x,r.y,r.w,r.h,available&&r.i===modeIdx,available?'#8be0ff':'#657082');
      drawOutlinedText(m.label,r.x+r.w/2,r.y+69,fitText(m.label,r.w-36,39),available?(r.i===modeIdx?'#a2e8ff':'#f0f6ff'):'#a5adba','#07101b',4);
      drawOutlinedText(available?m.desc:'Unlock a boss in the main tournament first',r.x+r.w/2,r.y+120,fitText(available?m.desc:'Unlock a boss in the main tournament first',r.w-45,27),available?'#c8d9ec':'#a2abb7','#08101f',4);
    }
    drawOutlinedText('Best Survival: '+(profile.survival||0)+'    ·    Bosses unlocked: '+BOSSES.filter(b=>unlockedBosses[b.id]).length+'/4',W/2,1017,28,'#d7e4f5','#071320',4);
  }
  const STAGE_PAGE=18;
  function stageTiles(){
    const list=unlockedStages(),page=Math.floor(stageCursor/STAGE_PAGE);
    return list.slice(page*STAGE_PAGE,(page+1)*STAGE_PAGE).map(({st,i},j)=>({st,i,pos:page*STAGE_PAGE+j,x:W/2-840+(j%6)*282,y:184+Math.floor(j/6)*255,w:268,h:237}));
  }
  function changeStageCursor(delta){const n=unlockedStages().length;stageCursor=(stageCursor+delta+n)%n;playSFX('tick');}
  function changeStagePage(delta){const n=unlockedStages().length,pages=Math.ceil(n/STAGE_PAGE);stageCursor=Math.min(n-1,((Math.floor(stageCursor/STAGE_PAGE)+delta+pages)%pages)*STAGE_PAGE);playSFX('tick');}
  const stageThumbs=new Map();
  function getStageThumb(id){const k='STAGE:'+id,m=PACKED_ASSET_INDEX[k];if(!m?.thumb)return getImg(k);if(!stageThumbs.has(k)){const im=new Image();im.src=m.thumb;stageThumbs.set(k,im);}return stageThumbs.get(k);}
  function drawArenaSelect(){
    menuBackdrop('PLAYER_SELECT',.40,.18);drawBackBtn();metalText('SELECT ARENA',W/2,119,80);menuButton('RANDOM (R / △)',1515,40,300,68,false,'#91dfff',26);
    const list=unlockedStages(),tiles=stageTiles(),page=Math.floor(stageCursor/STAGE_PAGE);
    for(const t of tiles){menuPanel(t.x,t.y,t.w,t.h,t.pos===stageCursor,t.pos===stageCursor?'#ffda8c':'#86b8e0');ctx.save();bevelPanelPath(t.x+5,t.y+5,t.w-10,t.h-10,10);ctx.clip();
      const im=getStageThumb(t.st.id);if(isImgReady(im))drawCoverRect(im,t.x+5,t.y+5,t.w-10,183);
      ctx.fillStyle='rgba(6,12,22,.96)';ctx.fillRect(t.x+5,t.y+188,t.w-10,45);ctx.restore();
      drawOutlinedText(t.st.name,t.x+t.w/2,t.y+219,fitText(t.st.name,t.w-14,24),'#e5efff','#04090e',4);
    }
    menuButton('PREVIOUS',W/2-480,965,250,72,false);menuButton('NEXT',W/2+230,965,250,72,false);
    drawOutlinedText((page+1)+' / '+Math.ceil(list.length/STAGE_PAGE)+'   ·   '+list.length+' arenas available',W/2,1013,30,'#ddedff','#09121e',4);
  }
  const HALL_TABS=['FIGHTERS','RECORDS','JUKEBOX','CREDITS'];
  const HALL_TAB_RECTS=HALL_TABS.map((_,i)=>({x:W/2-672+i*340,y:143,w:316,h:65}));
  const FIGHTER_BIOS={
    BAEKHO:'The white tiger of the tournament. A disciplined striker who uses decisive pressure and precise attacks.',
    CHAOS:'A relentless fighter whose explosive momentum turns every opening into an opportunity.',
    CHEONGRYONG:'The azure dragon brings disciplined speed and flowing energy to the arena.',
    DOKKAEBI:'An unpredictable guardian inspired by the fierce, mischievous goblin of myth.',
    DUMANGAN:'The golden harvest spirit brings agility, resolve and radiant power to every battle.',
    ERAWAN:'The mighty three-tusked guardian embodies endurance, strength and earth-shaking power.',
    HACHIMAN:'The divine banner bearer fights with measured resolve and a commanding presence.',
    HAETAE:'A guardian of judgment whose flame rewards a patient defensive style.',
    HANUMAN:'The monkey king channels athletic agility and airborne momentum.',
    HOTEI:'The colourful prismatic warrior brings joy, resilience and spectacular rainbow energy.',
    HYEONMU:'The black tortoise guardian builds a formidable defense before delivering a decisive retaliation.',
    JUJAK:'The vermilion phoenix delivers brilliant speed and an uncompromising fiery comeback.',
    KRATING:'The powerful gaur rushes down opponents with imposing strength.',
    MALINGEE:'An elusive spirit fighter who relies on speed, reach and rhythm.',
    OGUN:'The forge warrior channels iron strength into devastating, deliberate strikes.',
    PAYAK:'The tiger striker combines agile footwork with powerful martial-arts kicks.',
    SILA:'The stone guardian stands firm, turning endurance and precise counters into an advantage.',
    TALAGAN:'The tide warrior moves with the rhythm of water, combining reach and flowing attacks.',
    VAYU:'The storm-wind fighter relies on speed and swift movement to evade and strike.',
    VENUS:'A radiant warrior whose celestial energy turns agility into brilliant divine attacks.',
    YAKSHA:'The imposing guardian challenges opponents with monumental strength and disciplined pressure.',
    WHIRO:'A towering shadow guardian who challenges the strongest tournament contenders.',
    RAHU:'The eclipse guardian delivers dark celestial power with formidable reach.',
    FALAK:'A towering void guardian whose strange power stretches the limits of the arena.',
    MICTLANTECUHTLI:'The underworld guardian is the ultimate test of strength, resilience and timing.'
  };
  function wrapDraw(text,x,y,width,size,color='#e6eef9',line=1.35){
    ctx.save();ctx.font=displayFont(size);let words=text.split(' '),row='',yy=y;
    for(const word of words){const next=row?row+' '+word:word;if(row&&ctx.measureText(next).width>width){drawOutlinedText(row,x,yy,size,color,'#08101b',3,'left');yy+=size*line;row=word;}else row=next;}
    if(row)drawOutlinedText(row,x,yy,size,color,'#08101b',3,'left');ctx.restore();return yy;
  }
  function drawHall(){
    menuBackdrop('CONFIG_BG',.58,.23);drawBackBtn();metalText('HALL OF LEGENDS',W/2,112,80);
    HALL_TABS.forEach((n,i)=>{const b=HALL_TAB_RECTS[i];menuButton(n,b.x,b.y,b.w,b.h,hallTab===i,'#e6c986',30);});
    if(hallTab===0){
      const def=galleryFighter(),style=fighterStyle(def),list=hallList();
      const key=hallFace==='back'&&assetData['BACK:'+def.id]?'BACK:'+def.id:'FRONT:'+def.id,im=getImg(key)||getImg('CLEAN_FRONT:'+def.id);
      menuPanel(105,240,494,679,false);if(isImgReady(im)){const r=Math.min(480/im.naturalWidth,665/im.naturalHeight),w=im.naturalWidth*r,h=im.naturalHeight*r;ctx.drawImage(im,352-w/2,580-h/2,w,h);}
      menuButton(!assetData['BACK:'+def.id]?'SPORT CARD UNAVAILABLE':hallFace==='front'?'SPORT CARD':'ARMOUR CARD',105,945,330,72,!!assetData['BACK:'+def.id]);menuButton(RECORDINGS['v:'+def.id+':intro']?'VOICE':'NO VOICE',451,945,148,72,false,null,25);
      menuPanel(624,240,1190,679,false);
      metalText(def.name,670,330,fitText(def.name,1080,81),'left',def.color);drawOutlinedText(style.label+'   ·   '+style.height+' CM   ·   '+(def.isBoss?'BOSS':'CONTENDER'),670,380,31,'#a8cbe8','#061121',4,'left');
      wrapDraw(FIGHTER_BIOS[def.id]||'A challenger in the GLORIOUS international tournament.',670,455,1080,33);
      drawOutlinedText('POWER',670,582,27,'#f8d586','#050a12',3,'left');hudMeter(875,557,685,28,true,def.pwr/100,['#fff6b7','#eeb53c','#ac6f14'],'#e8bd61');
      drawOutlinedText('SPEED',670,640,27,'#8ddcff','#050a12',3,'left');hudMeter(875,615,685,28,true,def.spd/100,['#c2f4ff','#4bbcec','#216aaf'],'#7dcbf7');
      drawOutlinedText('DIVINE MOVE',670,705,28,'#b7d3ed','#07101b',3,'left');metalText(def.special,670,758,fitText(def.special,1080,52),'left',def.color,false);
      drawOutlinedText(DIVINE_TRAITS[def.id]?.title||'Divine burst',670,796,27,'#bad9f3','#07101b',3,'left');
      const stats=profile.fighters[def.id]||{};
      drawOutlinedText('WINS '+(stats.wins||0)+'   ·   LOSSES '+(stats.losses||0)+'   ·   '+(profile.champions[def.id]?'CHAMPION — ARMOUR EXHIBITION UNLOCKED':'WIN THE TOURNAMENT TO UNLOCK ARMOUR EXHIBITION'),670,844,fitText('WINS '+(stats.wins||0)+'   ·   LOSSES '+(stats.losses||0)+'   ·   WIN THE TOURNAMENT TO UNLOCK ARMOUR EXHIBITION',1100,26),'#d7e4ef','#050a13',3,'left');
      menuButton('PREVIOUS',624,945,260,72,false);menuButton('NEXT',1554,945,260,72,false);drawOutlinedText((hallCursor+1)+' / '+list.length,W/2+240,991,31,'#d8eaff','#041019',4);
    }else if(hallTab===1){
      menuPanel(105,234,1710,124,false);
      const counts=[['CPU WINS',profile.wins],['BEST STREAK',profile.longestStreak],['PERFECTS',profile.perfects],['BEST COMBO',profile.bestCombo],['SURVIVAL',profile.survival],['LOCAL MATCHES',profile.localMatches]];
      counts.forEach(([label,val],i)=>{const x=247.5+i*285;drawOutlinedText(label,x,273,25,'#96cbea','#05101c',3);metalText(String(val||0),x,333,53,'center',null,false);});
      const fav='FAVOURITES: '+favouriteFighter()+'  ·  CURRENT CPU STREAK: '+(profile.winStreak||0)+'  ·  CPU MATCHES: '+(profile.matches||0);drawOutlinedText(fav,W/2,391,fitText(fav,1700,28),'#dceeff','#07101a',4);
      ACHIEVEMENTS.forEach((a,i)=>{const x=105+(i%2)*868,y=414+Math.floor(i/2)*127,unlocked=!!profile.achievement[a.id];menuPanel(x,y,842,119,unlocked,unlocked?'#e4c36d':'#758297');drawOutlinedText(a.name,x+26,y+38,33,unlocked?'#f8d98d':'#b8c8d8','#07101b',4,'left');drawOutlinedText(a.desc,x+26,y+70,25,'#e3edf7','#07101a',3,'left');drawOutlinedText((unlocked?'UNLOCKED · ':'REWARD · ')+a.reward,x+26,y+100,22,unlocked?'#a8e7c0':'#b6c5d5','#07101a',3,'left');});
      const times=Object.entries(profile.timeRecords).sort((a,b)=>a[1]-b[1]),best=times.length?'BEST TIME ATTACK: '+times[0][0].replace(':',' / ')+' — '+timeFormat(times[0][1]):'BEST TIME ATTACK: NOT YET COMPLETED';
      menuButton('EXPORT SAVE',105,930,300,82,false,'#91dfff',33);menuButton('IMPORT SAVE',1515,930,300,82,false,'#91dfff',33);
      drawOutlinedText(saveNotice||best,W/2,983,fitText(saveNotice||best,1050,28),'#ffd899','#07101a',4);
    }else if(hallTab===2){
      const tracks=Object.entries(TRACK_NAMES).filter(([k])=>SOUNDTRACK[k]);
      tracks.forEach(([k,n],i)=>{const col=i<7?0:1,row=i%7,x=120+col*860,y=245+row*95;
        menuPanel(x,y,810,80,jukeCursor===i,'#79d6ff');drawOutlinedText(n.toUpperCase(),x+25,y+52,fitText(n.toUpperCase(),750,35),jukeCursor===i?'#a5eaff':'#f4f9ff','#06101d',4,'left');});
      menuButton(jukePaused?'PLAY':'PAUSE',W/2-160,947,320,76,true,'#79d6ff');
      if(!settings.musicEnabled)drawOutlinedText('Music is disabled in Options.',W/2,929,26,'#ffce96','#09101b',3);
    }else{
      menuPanel(218,242,1484,708,false);metalText('GLORIOUS',W/2,357,98);drawOutlinedText('INTERNATIONAL BATTLE TOURNAMENT',W/2,426,49,'#ffdb8c','#08101d',7);
      const lines=['GLORIOUS 6.5 · GOLD MASTER EDITION','Original concept, characters and creative direction: Matthew Yarnold','Character art and environments: original project artwork, developed with AI assistance','Initial browser prototype: Gemini · visual concepts: Copilot','Combat, presentation, audio integration and optimisation: ChatGPT','Original AI-generated soundtrack and sound effects','Display font: Barlow Condensed · SIL Open Font License'];
      lines.forEach((line,i)=>drawOutlinedText(line,W/2,495+i*53,fitText(line,1350,32),'#e7eef8','#07101b',4));drawOutlinedText('FOR FAMILY, FRIENDS, AND THE LEGENDS WHO INSPIRED THE FIGHTERS.',W/2,908,29,'#ffda91','#07101b',4);
      menuButton('VIEW FULL CREDITS',W/2-265,958,530,74,true,'#ffd98b',33);
    }
  }
  function galleryAction(i){const list=hallList();hallCursor=(hallCursor+i+list.length)%list.length;hallFace='front';playSFX('tick');}
  function galleryVoice(){const def=galleryFighter(),keys=['intro','special','victory'].map(k=>'v:'+def.id+':'+k).filter(k=>RECORDINGS[k]);if(keys.length){announceSequence(keys.slice(0,1));}else playSFX('tick');}
  const OPTIONS_LIST=[
    {key:'difficulty',label:'CPU DIFFICULTY',values:DIFFICULTIES},
    {key:'musicEnabled',label:'MUSIC',bool:true},{key:'musicVolume',label:'MUSIC VOLUME',volume:true},
    {key:'voiceVolume',label:'VOICE VOLUME',volume:true},{key:'sfxVolume',label:'SOUND EFFECTS',volume:true},
    {key:'screenShake',label:'CAMERA SHAKE',bool:true},{key:'flashEffects',label:'BRIGHT FLASHES',bool:true},
    {key:'reducedMotion',label:'REDUCED MOTION',bool:true},{key:'arenaAnimation',label:'LIVING ARENAS',bool:true},
    {key:'vibration',label:'CONTROLLER VIBRATION',bool:true},{key:'crtEffect',label:'CRT SCANLINES',bool:true},
    {key:'gameSpeed',label:'COMBAT SPEED',values:[.75,1,1.25]},
    {key:'attractMode',label:'ARCADE DEMONSTRATION',bool:true},
    {key:'graphicsQuality',label:'GRAPHICS QUALITY',values:['CLASSIC','ENHANCED','CINEMATIC']},
    {key:'fullscreen',label:'FULLSCREEN',action:true}
  ];
  const OPTION_Y=145,OPTION_STEP=57,OPTION_H=51;
  let optionsIdx=0,configIdx=0;
  function optionChange(i,dir=1,value=null){const o=OPTIONS_LIST[i];if(!o)return;optionsIdx=i;
    if(o.action){autoFullscreenPending=false;requestGameFullscreen(true);return;}
    if(o.values)settings[o.key]=o.values[(o.values.indexOf(settings[o.key])+dir+o.values.length)%o.values.length];
    else if(o.bool)settings[o.key]=!settings[o.key];
    else if(o.volume)settings[o.key]=Math.round(clamp01(value===null?Number(settings[o.key]||0)+dir*.10:value)*100)/100;
    saveSettings();playSFX('tick');
  }
  function drawOptionsScreen(){
    menuBackdrop('OPTIONS_BG',.46,.13);drawBackBtn();metalText('OPTIONS',W/2,112,83);
    for(let i=0;i<OPTIONS_LIST.length;i++){const o=OPTIONS_LIST[i],x=370,y=OPTION_Y+i*OPTION_STEP,w=1180,h=OPTION_H,active=i===optionsIdx;menuPanel(x,y,w,h,active,'#7ed5ff');
      drawOutlinedText(o.label,x+30,y+37,29,'#e8f2ff','#070d18',4,'left');
      if(o.volume){const v=Number(settings[o.key]||0);metalSlider(x+720,y+17,275,v,'#75cfff');drawOutlinedText(Math.round(v*100)+'%',x+1136,y+37,26,'#d4efff','#06101a',3,'right');}
      else{const val=o.action?(isGameFullscreen()?'ON':'OFF'):o.bool?(settings[o.key]?'ON':'OFF'):o.key==='gameSpeed'?Math.round(settings.gameSpeed*100)+'%':String(settings[o.key]);drawOutlinedText(val,x+1100,y+37,29,'#91dfff','#08101b',4,'right');}
    }
    const rec=recommendedQuality();drawOutlinedText(rec?'MEASURED '+rec.fps+' FPS  ·  RECOMMENDED '+rec.quality+'  ·  G / TRIANGLE OR CLICK TO APPLY':'PLAY A MATCH TO GET A GRAPHICS RECOMMENDATION',W/2,1020,23,'#ffe0a0','#06101a',4);
    drawOutlinedText('Arrow keys / D-pad to navigate · left/right to adjust · confirm to toggle',W/2,1050,23,'#c4d6e7','#07101b',3);
  }
  function drawPause(){
    ctx.save();ctx.fillStyle='rgba(3,7,15,.80)';ctx.fillRect(0,0,W,H);ctx.restore();
    if(pauseGuide){drawMoveGuide();return;}
    metalText('PAUSED',W/2,173,92);
    if(padRecoveryNotice){const missing=padRecovery.map((v,i)=>v?'P'+(i+1):'').filter(Boolean).join(' / ');drawOutlinedText(missing?missing+' CONTROLLER DISCONNECTED — RECONNECT OR RESUME WITH KEYBOARD':'CONTROLLER RECONNECTED — CONFIRM RESUME',W/2,237,28,'#ffd58d','#07101a',4);}
    pauseRows().forEach(r=>menuButton(r.lbl,W/2-360,r.y,720,r.h,r.i===pauseIdx,'#a8dfff',38));
    if(gameType==='training'){drawOutlinedText('Unlimited energy · no timer · reset your positions here',W/2,930,27,'#cadcf0','#070d18',4);drawOutlinedText('PAD: SQUARE / TRIANGLE / L1 / R1 / L2 / R2  ·  KEYBOARD: J / K / L / U / I / O',W/2,976,24,'#dbe9fc','#070d18',3);}
  }
  function pauseRows(){const labels=pauseChoices(),step=labels.length>5?96:116,h=labels.length>5?80:94;return labels.map((lbl,i)=>({lbl,i,y:290+i*step,h}));}
  function drawPracticePanel(){
    const label=guideStep>=0&&guideStep<LESSONS.length?('LESSON '+(guideStep+1)+'/'+LESSONS.length+' · '+LESSONS[guideStep][0]):guideStep===LESSONS.length?'GUIDED PRACTICE COMPLETE':'FREE PRACTICE';
    menuPanel(260,294,1400,134,false,'#8edfff');
    drawOutlinedText(label,W/2,326,30,guideFlash>0?'#ffe091':'#e4f3ff','#030813',4);
    const hint=guideStep>=0&&guideStep<LESSONS.length?LESSONS[guideStep][1]+'  •  Skip or restart in pause.':'Pause for guided lessons, dummy settings and move list.';
    drawOutlinedText(hint,W/2,362,fitText(hint,1325,26),'#e3eafa','#050a13',3);
    drawOutlinedText('INPUT: '+(practiceHistory.length?practiceHistory.join('  ›  '):'—')+'   |   HITS '+matchStats[0].hits+'  DMG '+matchStats[0].damage+'  COMBO '+matchStats[0].combo,W/2,403,fitText('INPUT: '+practiceHistory.join('  ›  ')+' | HITS 9999 DMG 9999 COMBO 99',1325,24),'#b7e4ff','#060b13',3);
  }
  function drawCustomSetup(){
    menuBackdrop('PLAYER_SELECT',.48,.15);drawBackBtn();metalText('CUSTOM CUP',W/2,116,84);
    CUP_RULES.forEach(([key,label],i)=>{const y=200+i*112;menuPanel(390,y,1140,96,i===customIdx,'#8bdcff');drawOutlinedText(label,425,y+61,36,'#ecf5ff','#040b17',4,'left');drawOutlinedText('‹  '+cup[key]+'  ›',1490,y+61,37,'#a6e9ff','#040b17',4,'right');});
    menuButton('SELECT FIGHTER',660,820,600,100,customIdx===5,'#ffdb92',44);
    drawOutlinedText('EXHIBITION ONLY · DOES NOT CHANGE CHAMPIONSHIP RECORDS OR UNLOCKS',W/2,1000,28,'#dbe9fa','#06101a',4);
  }
  function drawContinue(){
    drawGradient();metalText('CONTINUE?',W/2,210,118);drawOutlinedText(p1Def.name+' VS '+p2Def.name+' · '+run.wins+' VICTORIES',W/2,330,46,'#e3effc','#06101a',4);metalText(String(Math.ceil(continueTime)).padStart(2,'0'),W/2,555,182,'center','#ffce7c');drawOutlinedText((2-run.continues)+' CONTINUES REMAINING',W/2,615,37,'#ffe5ad','#07101a',4);
    menuButton('CONTINUE',460,670,460,100,continueIdx===0,'#95e9ff',44);menuButton('END RUN',1000,670,460,100,continueIdx===1,'#ffdc92',44);
  }
  const VICTORY_QUOTES={BAEKHO:'Precision conquers power.',CHAOS:'The storm is over. I remain.',CHEONGRYONG:'Flow like water. Strike like thunder.',DOKKAEBI:'Never underestimate the unexpected.',DUMANGAN:'Every victory begins with a seed.',ERAWAN:'Stand strong through every storm.',HACHIMAN:'Honour is won in the arena.',HAETAE:'Justice has prevailed.',HANUMAN:'The sky is never the limit.',HOTEI:'Let victory shine in every colour!',HYEONMU:'Patience is the strongest shield.',JUJAK:'From the flames, I rise.',KRATING:'Strength is earned, never given.',MALINGEE:'You cannot catch the wind.',OGUN:'Forged by battle. Crowned by victory.',PAYAK:'The tiger never backs down.',SILA:'Even stone can strike like lightning.',TALAGAN:'The tide turns in my favour.',VAYU:'Victory rides the wind.',VENUS:'Let the stars bear witness.',YAKSHA:'A guardian stands until the end.',WHIRO:'The shadows have spoken.',RAHU:'Even the sun must yield.',FALAK:'The heavens cannot contain me.',MICTLANTECUHTLI:'The realm bows to its champion.'};
  function drawMatchStats(){
    const labels=[['HITS','hits'],['DAMAGE','damage'],['BLOCKS','blocks'],['PARRIES','parries'],['SPECIALS','specials'],['COMBO','combo']];
    for(let i=0;i<2;i++){const x=235+i*740,st=matchStats[i],name=i?p2Def.name:p1Def.name,accuracy=st.attempts?Math.round(st.hits/st.attempts*100):0;menuPanel(x,575,710,165,false,i?'#ff7192':'#92dcff');drawOutlinedText(name+'  ·  '+accuracy+'% CLEAN HIT RATE',x+355,611,29,'#e5f2ff','#08101a',4);labels.forEach(([label,k],j)=>{const cx=x+59+j*118;drawOutlinedText(label,cx,651,19,'#bcd8f1','#06101a',3);metalText(String(st[k]),cx,704,37,'center',i?'#ff86a1':'#b3e7ff',false);});}
  }
  function drawLocalResult(){
    drawGradient();
    metalText(resultHeading||'MATCH COMPLETE',W/2,205,fitText(resultHeading||'MATCH COMPLETE',1600,95));
    const art=matchWinner&&getImg('CLEAN_FRONT:'+matchWinner.id);if(isImgReady(art)){
      ctx.save();ctx.globalAlpha=.28;drawCoverRect(art,1150,240,650,760);ctx.restore();
    }
    if(matchWinner&&VICTORY_QUOTES[matchWinner.id])drawOutlinedText('“'+VICTORY_QUOTES[matchWinner.id]+'”',W/2,322,fitText(VICTORY_QUOTES[matchWinner.id],1400,35),'#ffe2a3','#060d19',4);
    metalText(resultDetail||((matchWinner?.name||'WINNER')+' WINS THE MATCH'),W/2,435,fitText(resultDetail||'WINNER',1600,77));
    if(runSummary){
      drawOutlinedText('TIME '+timeFormat(run.elapsed)+'     BEST COMBO '+run.bestCombo+'     CONTINUES '+run.continues,W/2,510,32,'#ebd7ae','#060f1e',4);
      if(['survival','bossrush'].includes(gameType))drawOutlinedText('BEST '+(gameType==='survival'?profile.survival:profile.rush),W/2,550,29,'#b8e8ff','#060f1e',4);
    }else metalText(p1Wins+'  —  '+p2Wins,W/2,520,65);
    drawMatchStats();
    const labels=[needsOpponent()?'REMATCH':'RETRY RUN','FIGHTER SELECT','TITLE'];labels.forEach((label,i)=>menuButton(label,W/2-550+i*370,770,340,95,i===resultIdx,'#ffdb91'));
  }
  const FIGHTER_ENDINGS={
    BAEKHO:'With the white tiger roaring above the arena, BAEKHO returns to the temple as the tournament’s new champion.',
    CHAOS:'The ruins fall silent as CHAOS stands victorious. The last blast becomes a brilliant celebration of triumph.',
    CHEONGRYONG:'The azure dragon rises over the waterside. CHEONGRYONG takes the championship home in a wave of shimmering light.',
    DOKKAEBI:'Thunder rolls across the future city. DOKKAEBI raises the trophy with a mischievous grin as the crowd roars.',
    DUMANGAN:'Golden light floods the fields. DUMANGAN dedicates the tournament trophy to a season of abundance and renewal.',
    ERAWAN:'The great bridge stands beneath a clearing sky. ERAWAN’s triple-tusked spirit bears witness to a monumental victory.',
    HACHIMAN:'The divine banner unfurls above the shrine. HACHIMAN carries the honour of the championship into a new era.',
    HAETAE:'The clouds part beneath the judgment flame. HAETAE becomes the tournament’s radiant guardian of victory.',
    HANUMAN:'The jungle erupts in celebration as HANUMAN leaps to the canopy, carrying the championship into legend.',
    HOTEI:'Rainbows blaze over the prismatic temple. HOTEI welcomes the crowd in a riot of colour and celebrates a joyful victory.',
    HYEONMU:'The forest settles into quiet peace. HYEONMU returns as champion, a steadfast guardian whose patience has prevailed.',
    JUJAK:'A vermilion phoenix rises in the rebirth arena. JUJAK emerges victorious in a brilliant blaze of renewed light.',
    KRATING:'The palace courtyard echoes with applause. KRATING stands tall beneath the golden banners, victorious at last.',
    MALINGEE:'The bushland shimmers as MALINGEE’s spirit returns in triumph, leaving a radiant trail across the horizon.',
    OGUN:'The forge glows against the desert night. OGUN lifts the crown, forged in the strength of the tournament’s hardest battles.',
    PAYAK:'The Bangkok streets glow beneath the neon rain. PAYAK returns as champion, the tiger spirit shining at his side.',
    SILA:'The fortress gates open to a victorious SILA. The stone guardian has proved that strength comes in many forms.',
    TALAGAN:'A rising tide sweeps beneath the citadel. TALAGAN returns as champion amid cascading, luminous water.',
    VAYU:'The storm clears above the gorge. VAYU stands victorious, carried onward by the wind of a new legend.',
    VENUS:'Celestial starlight illuminates the arena. VENUS celebrates a radiant championship beneath a sky of brilliant light.',
    YAKSHA:'The sacred temple echoes with a guardian’s roar. YAKSHA accepts the crown as a champion of monumental resolve.',
    WHIRO:'The abyss recedes into shadow. WHIRO turns the eclipse into a triumphant display of immense power.',
    RAHU:'The eclipse gives way to golden light. RAHU claims the championship beneath a slowly brightening sky.',
    FALAK:'The void opens into a luminous horizon. FALAK stands alone at the summit of the tournament.',
    MICTLANTECUHTLI:'The underworld pillars glow emerald. MICTLANTECUHTLI raises the crown as the realm falls silent in recognition.'
  };
  function drawEnding(){
    const champ=getImg('UI:CHAMPION_SCREEN'),age=Math.max(0,uiNow()-ceremonyStart),motion=settings.reducedMotion?0:1;
    drawGradient();if(isImgReady(champ)){ctx.save();ctx.globalAlpha=run.difficulty==='HARD'?.34:.18;drawCover(champ);ctx.restore();}
    // Animated stage spotlights and metallic cup. Character card is the approved artwork.
    ctx.save();for(let i=0;i<4;i++){const x=250+i*475,tip=x+Math.sin(age*.54+i*1.8)*230*motion;const g=ctx.createLinearGradient(x,0,tip,865);g.addColorStop(0,'rgba(255,230,166,.20)');g.addColorStop(1,'rgba(255,230,166,0)');poly([[x-15,0],[x+15,0],[tip+230,880],[tip-230,880]]);ctx.fillStyle=g;ctx.fill();}ctx.restore();
    const art=getImg('CLEAN_FRONT:'+p1Def.id)||getImg('FRONT:'+p1Def.id);
    if(isImgReady(art)){menuPanel(100,235,620,700,false);const r=Math.min(600/art.naturalWidth,680/art.naturalHeight),w=art.naturalWidth*r,h=art.naturalHeight*r;ctx.drawImage(art,410-w/2,585-h/2,w,h);}
    metalText('GLORIOUS CHAMPION',W/2,162,110);metalText(p1Def.name,1270,285,fitText(p1Def.name,1010,91),'center',p1Def.color);
    if(isImgReady(champ)){
      menuPanel(798,305,944,506,false,'#e8c77e');
      ctx.save();ctx.beginPath();ctx.rect(806,313,928,490);ctx.clip();const zoom=1+motion*.018*Math.sin(age*.77);ctx.translate(1270,558);ctx.scale(zoom,zoom);ctx.drawImage(champ,-464,-261,928,522);ctx.restore();
      if(motion){ctx.save();ctx.beginPath();ctx.rect(806,313,928,490);ctx.clip();ctx.fillStyle=sheenGradient(806,1734,313,803,(age%5)/5,.22);ctx.fillRect(806,313,928,490);ctx.restore();}
    }else{metalText('CHAMPIONSHIP TROPHY',1270,550,61,'center','#f5d58d',false);}
    if(motion){ctx.save();for(let i=0;i<68;i++){const x=(i*347.719+Math.sin(age+i)*24)%W,y=((i*119.37+age*(75+(i%6)*8))%(H+140))-70;ctx.translate(x,y);ctx.rotate(age*1.6+i);ctx.globalAlpha=.5;ctx.fillStyle=['#efd38b','#94dfff','#f4f8ff','#db4860'][i%4];ctx.fillRect(-5,-3,10,6);ctx.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);}ctx.restore();}
    wrapDraw(FIGHTER_ENDINGS[p1Def.id]||('The international tournament is conquered. '+p1Def.name+' enters the Hall of Legends.'),798,836,944,27);
    drawOutlinedText('ARMOUR EXHIBITION UNLOCKED',410,981,29,'#ffdd91','#08101a',5);
    drawOutlinedText(run.wins+' WINS · '+timeFormat(run.elapsed)+' · '+run.difficulty+' · '+run.continues+' CONTINUES',410,1019,27,'#d9ebff','#07101b',4);
    menuButton('HALL OF LEGENDS',798,925,456,76,endingChoice===0,'#ffd98b',39);
    menuButton('CREDITS',1270,925,472,76,endingChoice===1,'#ffd98b',39);
    drawOutlinedText('Choose with ← / →  ·  Confirm: open  ·  Back: title',1270,1040,25,'#e8f0fa','#06101a',4);
  }

  // A discrete, optional closing sequence. Page fades, not rapid scroll;
  // a static layout is provided for Reduced Motion.
  let endingChoice=0,creditsReturn='hall',creditsStart=0;
  const GOLD_CREDITS=[
    {label:'THE FINAL MINUTES',headline:'GLORIOUS',lines:['International Battle Tournament','6.5 · Gold Master Edition','A game by Matthew Yarnold']},
    {label:'CREATIVE DIRECTION',headline:'MATTHEW YARNOLD',lines:['Original concept and character identities','Character designs, costumes and creative direction','Game design and final playtesting']},
    {label:'DEVELOPMENT',headline:'A COLLABORATIVE PROJECT',lines:['Initial browser prototype · Gemini','Visual concepts and early artwork · Microsoft Copilot','Combat engine, presentation, audio integration and optimisation · ChatGPT']},
    {label:'PRODUCTION',headline:'IMAGE, SOUND & DESIGN',lines:['Original project artwork and AI-assisted visual development','Original AI-generated music, character voices and sound effects','Display type · Barlow Condensed · SIL Open Font License']},
    {label:'SPECIAL THANKS',headline:'THE LEGENDS',lines:['To family, friends and the people who inspired the fighters','To everyone who picked up a controller and helped playtest','Thank you for sharing this adventure.']},
    {label:'THE FINAL MINUTES',headline:'THANK YOU FOR PLAYING',lines:['The tournament is yours.','Merry Christmas 2026','GLORIOUS · Gold Master']}
  ];
  function openCredits(origin='hall'){creditsReturn=origin;creditsStart=uiNow();screen='credits';playSFX('confirm');syncTouchOverlay();}
  function closeCredits(){screen=creditsReturn==='ending'?'ending':'hall';syncTouchOverlay();}
  function drawCredits(){
    drawGradient();
    const art=getImg('UI:TITLE_SCREEN');
    if(isImgReady(art)){ctx.save();ctx.globalAlpha=.13;drawCover(art);ctx.restore();}
    const shade=ctx.createLinearGradient(0,0,0,H);shade.addColorStop(0,'rgba(1,4,12,.82)');shade.addColorStop(.5,'rgba(1,4,12,.28)');shade.addColorStop(1,'rgba(1,4,12,.88)');ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
    drawBackBtn();
    const elapsed=Math.max(0,uiNow()-creditsStart),len=5.3,total=GOLD_CREDITS.length*len;
    // Reduced Motion shows all credit groups as a single legible static page.
    if(settings.reducedMotion){
      metalText('DEVELOPMENT CREDITS',W/2,132,77);
      const groups=GOLD_CREDITS.slice(1,5);
      groups.forEach((c,i)=>{const x=100+(i%2)*880,y=200+Math.floor(i/2)*305;menuPanel(x,y,840,275,false,'#e6c778');drawOutlinedText(c.label,x+420,y+48,30,'#ffd98b','#07101b',4);metalText(c.headline,x+420,y+100,fitText(c.headline,794,43),'center','#dcecff',false);
        c.lines.forEach((line,j)=>drawOutlinedText(line,x+420,y+154+j*38,fitText(line,785,25),'#e9f2ff','#07101b',3));});
      drawOutlinedText('THANK YOU FOR PLAYING · THE FINAL MINUTES',W/2,859,34,'#ffd98b','#07101b',4);
    }else{
      const step=Math.min(GOLD_CREDITS.length-1,Math.floor(elapsed/len)),phase=elapsed-step*len,c=GOLD_CREDITS[step];
      const opacity=step===GOLD_CREDITS.length-1&&phase>=len?1:Math.max(.01,Math.min(1,phase/.63,(step===GOLD_CREDITS.length-1?len:len-phase)/.63));
      ctx.save();ctx.globalAlpha=opacity;drawOutlinedText(c.label,W/2,266,40,'#ffdb8e','#07101a',5);metalText(c.headline,W/2,424,fitText(c.headline,1580,104),'center','#e8c980');
      ctx.fillStyle='#d6af65';ctx.fillRect(W/2-200,478,400,3);
      c.lines.forEach((line,i)=>drawOutlinedText(line,W/2,566+i*70,fitText(line,1630,43),'#f0f6ff','#07101b',4));ctx.restore();
      const progress=Math.min(1,elapsed/total);ctx.fillStyle='#31435e';ctx.fillRect(560,876,800,5);ctx.fillStyle='#e8c980';ctx.fillRect(560,876,800*progress,5);
    }
    menuButton(creditsReturn==='ending'?'BACK TO CEREMONY':'BACK TO HALL OF LEGENDS',W/2-330,946,660,78,true,'#ffd98b',33);
  }

  let previousAccessibleScreen='';
  function syncAccessibleScreen(){
    if(previousAccessibleScreen===screen)return;previousAccessibleScreen=screen;
    const title={studio_intro:'Studio opening. Click to enable sound. Escape skips.',title:'GLORIOUS Gold Master title screen',modes:'Choose game mode',select:'Select fighter',stage_select:'Select arena',options:'Game options',config:'Controller configuration',map_screen:'Control mapping',versus:'Versus screen',fight:'Fighting arena. Escape pauses.',vs:'Versus screen',hall:'Hall of Legends',ending:'Championship ending',credits:'Development credits',local_result:'Match results',custom_setup:'Custom tournament settings',continue:'Continue tournament'}[screen]||'GLORIOUS';
    canvas.setAttribute?.('aria-label',title+'. Use arrow keys and Enter to navigate menus.');const sr=document.getElementById('screen-status');if(sr)sr.textContent=title;
  }
  // ==================== RELEASE EDITION ARCADE FEATURES ====================
  function combatSpeed(){return gameType==='time'||attractActive?1:settings.gameSpeed;}
  function finishEntrance(){if(entranceRemaining>0||entranceTotal>0){p1.x=540;p2.x=1380;p1.moving=p2.moving=false;}entranceRemaining=entranceTotal=0;}
  function favouriteFighter(){const entries=ALL_FIGHTERS.map(f=>{const v=profile.fighters[f.id]||{},local=profile.localFighters[f.id]||{};return [f.name,(v.wins||0)+(v.losses||0)+(local.plays||0)];}).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));return entries.length?entries.slice(0,3).map(v=>v[0]).join(' / '):'NOT YET PLAYED';}
  function startAttract(){
    if(attractActive||screen!=='title')return;
    demoState={p1Def,p2Def,gameType,gameMode,stageIdx,roundNum,p1Wins,p2Wins,cosmeticP1,cosmeticP2,palette1,palette2,run,ladderIdx};
    attractActive=true;attractTime=0;gameType='attract';gameMode='cpu';run=emptyRun();roundNum=1;p1Wins=p2Wins=0;cosmeticP1=cosmeticP2=false;palette1=0;palette2=1;
    const choices=randomize(PLAYABLE_ROSTER);p1Def=choices[0];p2Def=choices[1];stageIdx=findStageIdxForFighter(p2Def);enterVersus();
  }
  function stopAttract(){
    if(!attractActive)return;attractActive=false;
    if(demoState){({p1Def,p2Def,gameType,gameMode,stageIdx,roundNum,p1Wins,p2Wins,cosmeticP1,cosmeticP2,palette1,palette2,run,ladderIdx}=demoState);demoState=null;}
    returnToTitle();
  }
  function drawMoveGuide(){
    metalText('MOVE LIST',W/2,122,86);
    const defs=[p1Def,p2Def], acts=['punch','kick','lowPunch','sweep','airPunch','airKick','uppercut','special1','special2','special3'];
    const labels={punch:'STANDING PUNCH',kick:'STANDING KICK',lowPunch:'LOW PUNCH',sweep:'LEG SWEEP',airPunch:'JUMP PUNCH',airKick:'FLYING KICK',uppercut:'UPPERCUT',special1:'SPECIAL 1',special2:'SPECIAL 2'};
    for(let i=0;i<2;i++){
      const def=defs[i],f=makeFighter(def,0,1),x=95+i*875;
      menuPanel(x,170,850,715,false,def.color);
      metalText(def.name,x+425,235,fitText(def.name,810,62),'center',def.color);
      drawOutlinedText(f.style.label+'  ·  '+(i===1&&gameMode!=='local'?'OPPONENT':'PLAYER '+(i+1)),x+425,274,25,'#c6e4f9','#07101a',4);
      const km=i===1&&gameMode==='local'?P2_KEYS:settings.keyMap,pm=i===1?DEFAULT_CONTROLS.padMap:settings.controlInterface==='IPHONE CONTROLLER'?settings.iphonePadMap:settings.padMap;
      const button=act=>(km[act]||'').replace(/^Key|^Digit/,'')+' / '+(PAD_LABELS[pm[act]]||'BTN '+pm[act]).split(' / ')[0];
      acts.forEach((act,j)=>{const m=moveFor(f,act),y=320+j*48,label=act==='special3'?def.special:labels[act];
        const family=moveFamily(act),actual=m.cost?act:family;
        const prefix=isLowAttack(act)?'DOWN + ':isAirAttack(act)?'JUMP + ':act==='uppercut'?'DOWN-FWD + ':'';
        const control=(i===1&&gameMode!=='local')?'':prefix+button(actual);
        drawOutlinedText(label,x+28,y,fitText(label,490,29),'#f1f7ff','#07101b',4,'left');
        drawOutlinedText(control,x+820,y,fitText(control,345,25),'#9fe1ff','#08101a',3,'right');
        const stats='DMG '+Math.round(m.damage)+'  ·  '+moveBand(act).toUpperCase()+'  ·  REACH '+Math.round(m.reach)+'  ·  '+Math.round(m.impact*60)+'f'+(m.cost?'  ·  '+m.cost+' ENERGY':'');drawOutlinedText(stats,x+28,y+21,fitText(stats,780,20),'#b8cce0','#080e19',3,'left');
      });
      drawOutlinedText(DIVINE_TRAITS[def.id]?.title||'Divine burst',x+425,833,fitText(DIVINE_TRAITS[def.id]?.title||'Divine burst',800,26),'#ffd790','#07101b',4);
    }
    drawOutlinedText('BLOCK LOW: DOWN + BLOCK  ·  BLOCK HIGH: STAND + BLOCK  ·  AIR GUARD: JUMP THEN BLOCK',W/2,920,fitText('BLOCK LOW: DOWN + BLOCK  ·  BLOCK HIGH: STAND + BLOCK  ·  AIR GUARD: JUMP THEN BLOCK',1740,27),'#d9ebff','#07101a',4);
    menuButton('BACK TO PAUSE',W/2-230,955,460,82,true,'#a8dfff',35);
  }

  let simDebt=0,renderBlend=null;
  const SIM_STEP=1/60,TAP_ACTIONS=['jump','punch','kick','special1','special2','special3'];
  let padLatched=[{},{}];
  function clearFightEdges(){Object.keys(justPressed).forEach(k=>delete justPressed[k]);Object.keys(touchJust).forEach(k=>delete touchJust[k]);padLatched=[{},{}];for(const p of padStates)for(const a of TAP_ACTIONS)p[a]=false;}
  function advanceSimFrame(dt){
    simDebt=Math.min(.12,simDebt+dt);let n=0;
    while(simDebt+1e-8>=SIM_STEP&&n<8&&screen==='fight'&&!paused){n++;updateFight(SIM_STEP);simDebt=Math.max(0,simDebt-SIM_STEP);clearFightEdges();}
    return n;
  }
  function gameLoop(now){
    const elapsed=Math.max(0,(now-lastTime)/1000),dt=Math.min(.12,elapsed);lastTime=now;
    if(document.hidden||window.GloriousLaunch?.orientationBlocked()){if((screen==='fight'||screen==='vs')&&!paused&&!roundEnded)togglePause();requestAnimationFrame(gameLoop);return;}
    recordRenderBudget(elapsed);sampleCombatFPS(elapsed);
    pollGamepad();
    if(screen==='studio_intro')advanceStudio(elapsed);
    if(screen==='fight'&&!paused){for(let i=0;i<2;i++)for(const a of TAP_ACTIONS){if(padStates[i]?.[a])padLatched[i][a]=true;if(padLatched[i][a])padStates[i][a]=true;}}

    if(screen==='title'){titleIdle+=dt;if(settings.attractMode&&titleIdle>=22&&!document.hidden&&!modal.classList.contains('open'))startAttract();}else if(!attractActive)titleIdle=0;
    if(attractActive){attractTime+=dt;if(attractTime>=34)stopAttract();}
    if(!paused){
      if(screen==='vs'){warmNextSprite();vsTimer-=dt;if(vsTimer<=0){if(preloadQueue.length){preloadGrace-=dt;if(preloadGrace<=0){paused=true;clearWebTouch();window.GloriousLaunch?.error('The arena is taking too long to download. Check your connection and retry.');}}else startRound();}}
      else if(screen==='fight')advanceSimFrame(dt);else if(screen==='continue'){continueTime=Math.max(0,continueTime-dt);if(continueTime<=0)continueAction(1);}
    }
    if(screen!=='fight'||paused){simDebt=0;clearFightEdges();}
    syncArenaMedia();
    renderBlend=screen==='fight'&&!paused?safeClamp(simDebt/SIM_STEP,0,1):null;
    ctx.setTransform(RENDER_SCALE,0,0,RENDER_SCALE,0,0);ctx.clearRect(0,0,W,H);
    if(screen==='studio_intro')drawStudioIntro();
    else if(screen==='title')drawTitleScreen(now/1000);
    else if(screen==='modes')drawModeScreen();else if(screen==='custom_setup')drawCustomSetup();else if(screen==='continue')drawContinue();
    else if(screen==='options')drawOptionsScreen();
    else if(screen==='config')drawConfigScreen();
    else if(screen==='map_screen')drawMapScreen();
    else if(screen==='select')drawSelectScreen();
    else if(screen==='stage_select')drawArenaSelect();
    else if(screen==='vs')drawVsScreen(paused?0:dt);
    else if(screen==='fight')drawFight(paused?0:dt);
    else if(screen==='ending')drawEnding();
    else if(screen==='credits')drawCredits();
    else if(screen==='local_result')drawLocalResult();
    else if(screen==='hall')drawHall();
    if(attractActive){ctx.save();ctx.fillStyle='rgba(3,8,18,.84)';ctx.fillRect(W/2-475,990,950,62);drawOutlinedText('ARCADE DEMONSTRATION — PRESS ANY BUTTON TO RETURN',W/2,1032,32,'#e5f3ff','#030811',4);ctx.restore();}
    if(paused)drawPause();
    syncAccessibleScreen();if(screen!=='studio_intro')drawCRT();renderBlend=null;
    requestAnimationFrame(gameLoop);
  }
  p1=makeFighter(PLAYABLE_ROSTER[0],540,1);p2=makeFighter(PLAYABLE_ROSTER[1],1380,-1);
  try{document.fonts?.load('italic 700 40px "Glorious Display"');}catch(e){}
  syncDifficultyBadge();
  loadAllAssets().then(()=>{
    studioPreload();
    let attempts=0;
    function waitTitle(){
      if(isImgReady(getImg('UI:TITLE_SCREEN'))&&isImgReady(studioImage('chatgpt'))&&isImgReady(studioImage('studio'))){
        window.GloriousLaunch.ready(()=>{
          if(webStarted)return;webStarted=true;lastTime=performance.now();
          ensureAudio();startMusic('title'); // muted studioGain; play() occurs in the trusted tap
          requestAnimationFrame(gameLoop);
        });
      }else if(attempts++<200&&!imageFailures.size)setTimeout(waitTitle,100);
      else window.GloriousLaunch.error('The title could not finish loading. Check your connection and retry.');
    }
    waitTitle();
  }).catch(()=>window.GloriousLaunch.error('The game could not initialise. Try reloading the published page.'));

})();
