// All UI text. One language at a time: English mode is fully English, 中文 mode fully Chinese.
// (Signs, posters and newspapers in the 3D world stay as they are.)

export const STRINGS = {
  en: {
    title: 'Tai Kwong Cinema',
    kicker: 'Hong Kong',
    subtitle: 'A map is older than a territory',
    whoAmI: 'Who am I?',
    intro: 'A former cinema worker with dementia returns to an abandoned cinema to load one last reel, only to find the building has become the ghost of the future it once promised.',
    start: 'Enter',
    reduce: 'Reduce effects',
    language: 'Language',
    loading: 'Loading the building…',
    clickContinue: 'click to continue',
    clickResume: 'Click to return to the cinema',
    objective: 'Load the reel in the projection room',
    sub_start: 'Follow the light upstairs. The map says it is there.',
    sub_afterFuture: 'The room is gone. Something downstairs still remembers.',
    sub_progress: 'Evidence {n} / 3',
    sub_done: 'Nothing left to load.',
    inspect: 'Inspect',
    look: 'Look',
    mapHint: 'Map',
    torchHint: 'Torch',
    shiftHint: 'Walk faster',
    torchNeed: 'It is too dark to see. Press T for the torch.',
    slot_memory: 'Memory',
    slot_ideal: 'Space',
    slot_future: 'Hope',
    close: 'Fold it away',
    paused: 'Paused',
    resume: 'Resume',
    restart: 'Restart',
    volume: 'Volume',
    playAgain: 'Walk in again',
    mapYou: 'me',
    mapObjective: 'the reel goes here',
    legendX: 'Abandoned / Blocked',
    legendEmpty: 'Empty',
    legendReplan: 'Replanning',
    controls: 'WASD walk · Shift walk faster · Mouse look · E inspect · T torch · M map · Esc pause',
    evidenceFound: 'Written onto the map.',
    // Ending (after the concept deck)
    end_fail: 'The reel cannot be loaded.',
    end_failSub: 'There is no projection room to load it in. There is only a building that kept its address and lost its future.',
    end_space_h: 'The Space',
    end_space: 'The cinema remains physically present, but its public function has disappeared.',
    end_memory_h: 'The Memory',
    end_memory: 'Objects preserve traces of routines, audiences and relationships that are no longer visible.',
    end_hope_h: 'The Hope',
    end_hope: 'The newspaper and the map record a collective future that the building could not sustain.',
    end_ghost_h: 'The Ghost',
    end_ghost: 'The ghost is the distance between what the cinema was, what it promised to become, and what others decided it should be.',
    end_interaction_h: 'The Interaction',
    end_interaction: 'You could not complete the instruction. By confronting that impossibility, you became a witness to the disappearance of a possible future.',
    end_quote: 'A map is not only a record of what exists; it is a speculative image of what people hope a place could become. When that future is cancelled, the map survives as the ghost of a collective promise.',
    end_sign: 'This is not the cinema as it is. This is the cinema as I still hope to find it.',
    next: 'continue',
  },
  zh: {
    title: '大光戲院',
    kicker: '香港',
    subtitle: '地圖比領土更古老',
    whoAmI: '我是誰？',
    intro: '一位患上認知障礙的前戲院職員，回到荒廢的戲院，想把最後一卷菲林上機，卻發現這座建築已成為它曾許諾的未來的幽靈。',
    start: '進入',
    reduce: '減少特效',
    language: '語言',
    loading: '正在載入戲院……',
    clickContinue: '按一下繼續',
    clickResume: '按一下回到戲院',
    objective: '到放映室把菲林上機',
    sub_start: '跟着光上樓。地圖說放映室在那裏。',
    sub_afterFuture: '放映室不見了。樓下還有東西記得。',
    sub_progress: '證據 {n} / 3',
    sub_done: '已經沒有菲林要上了。',
    inspect: '查看',
    look: '看看',
    mapHint: '地圖',
    torchHint: '電筒',
    shiftHint: '快走',
    torchNeed: '太黑了，看不見。按 T 開電筒。',
    slot_memory: '記憶',
    slot_ideal: '空間',
    slot_future: '希望',
    close: '收起',
    paused: '暫停',
    resume: '繼續',
    restart: '重新開始',
    volume: '音量',
    playAgain: '再走進去',
    mapYou: '我',
    mapObjective: '菲林要放這裏',
    legendX: '荒廢／封閉',
    legendEmpty: '空置',
    legendReplan: '重新規劃',
    controls: 'WASD 行走 · Shift 快走 · 滑鼠 觀看 · E 查看 · T 電筒 · M 地圖 · Esc 暫停',
    evidenceFound: '已寫在地圖上。',
    end_fail: '菲林上不了機。',
    end_failSub: '沒有放映室可以上機。只剩下一座保留了地址、卻失去了未來的建築。',
    end_space_h: '空間',
    end_space: '戲院仍然實實在在地存在，但它的公共功能已經消失。',
    end_memory_h: '記憶',
    end_memory: '物件保存了日常、觀眾與人際關係的痕跡，而這些已經再看不見。',
    end_hope_h: '希望',
    end_hope: '報紙與地圖記下了一個集體的未來，而這座建築無法承載它。',
    end_ghost_h: '幽靈',
    end_ghost: '幽靈，是戲院曾經的樣子、它許諾成為的樣子，與別人決定它應成為的樣子之間的距離。',
    end_interaction_h: '互動',
    end_interaction: '你無法完成這個指示。正因為面對這種不可能，你成為了一個可能的未來消失的見證人。',
    end_quote: '地圖不只是記錄存在之物；它是一幅投機的圖像，描繪人們希望一個地方可以變成的樣子。當那個未來被取消，地圖便作為一個集體承諾的幽靈留存下來。',
    end_sign: '這不是戲院現在的樣子。這是我仍希望找到的戲院。',
    next: '繼續',
  },
};

// Typed intro sequence (dementia memory + the one task).
export const INTRO = {
  en: [
    'My name is still on the staff roster. I think it is.',
    'The doctor says I forget things. I have not forgotten this:',
    'Go to the projection room and load the reel.',
    'The map in my pocket knows the way. The building does not agree.',
  ],
  zh: [
    '我的名字還在員工更表上。我想是的。',
    '醫生說我會忘記事情。但這件事我沒有忘記：',
    '到放映室，把菲林上機。',
    '口袋裏的地圖認得路。這座建築卻不同意。',
  ],
};

// Whispered lines the first time you enter a space.
export const AREA_LINES = {
  street: { en: 'The canopy is still red. The neon has forgotten half its name.', zh: '雨篷仍然是紅色的。霓虹燈忘了一半的名字。' },
  posters: { en: 'New worlds arrived here before the films began.', zh: '電影開場之前，新世界先在這裏到達。' },
  foyer: { en: 'Every evening the queue grew longer. The floor still remembers it.', zh: '每個晚上，人龍越排越長。地板仍然記得。' },
  snack: { en: 'The snack bar is gone. Somebody left in a hurry, a long time ago.', zh: '小食部沒有了。很久以前，有人匆匆離開。' },
  toilets: { en: 'Water drips somewhere. The mirrors are still waiting for faces.', zh: '不知哪裏在滴水。鏡子仍在等待一張臉。' },
  dressing: { en: 'Empty. Not even the names are left.', zh: '空的。連名字也沒有留下。' },
  props: { en: 'Ordinary objects, still waiting for their scene.', zh: '平凡的物件，仍在等它們的一場戲。' },
  stalls: { en: 'Where are the seats? Where are all the people?', zh: '座位呢？人都去了哪裏？' },
  stage: { en: 'The screen is green now. Anything can be put in its place.', zh: '銀幕變成綠色了。甚麼都可以放進去取代它。' },
  passage: { en: 'A draught under the side door. The street is right there.', zh: '側門下有風吹進來。街道就在門外。' },
  motorbike: { en: 'Empty. Oil, leaves, and one helmet nobody came back for.', zh: '空的。機油、落葉，還有一個沒人回來取的頭盔。' },
  propRoom: { en: 'This passage carried films. Now it carries what nobody wants.', zh: '這條通道以前運送菲林。現在堆放沒人要的東西。' },
  stairs: { en: 'I always knew the way up. It was never this dark.', zh: '我一向認得上樓的路。以前沒有這麼黑。' },
  landing: { en: 'Up here was the grand circle. The map is sure of it.', zh: '這裏本來是超等座。地圖很肯定。' },
  corridor: { en: 'I can hear the projector. I can hear it.', zh: '我聽到放映機的聲音。我真的聽到。' },
  paperRoom: { en: 'The film vault. Only paper now.', zh: '菲林庫。現在只有紙。' },
};

// Objective corruption dictionary (memory system).
export const CORRUPT = {
  en: {
    swaps: [
      ['projection room', ['booth', 'Room 2', 'paper room', 'projectoin room', 'projection projection room', 'grand circle', 'film vault']],
      ['reel', ['real', 'wheel', 'reel #3', 'reels', 'film']],
      ['Load', ['Lod', 'Load load', 'Hold', 'Find']],
    ],
  },
  zh: {
    swaps: [
      ['放映室', ['放影室', '超等座', '票房', '菲林庫', '放映 放映室', '紙房']],
      ['菲林', ['飛林', '菲菲林', '第三卷', '膠卷']],
      ['上機', ['上上機', '收起', '找回']],
    ],
  },
};

let lang = 'en';
const listeners = new Set();

export const i18n = {
  get lang() { return lang; },
  set(l) { lang = l; listeners.forEach(fn => fn(lang)); },
  onChange(fn) { listeners.add(fn); },
};

export function t(key, vars = {}) {
  let s = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
  return s;
}

// Pick the current-language field of a {en, zh} object.
export const L = (obj) => (obj ? obj[lang] ?? obj.en : '');

// Apply translations to every [data-i18n] element.
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
  document.body.classList.toggle('lang-zh', lang === 'zh');
}
