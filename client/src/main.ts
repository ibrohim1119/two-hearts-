import { CHAPTERS, COSMETICS, HOUSE_CATALOG } from '@shared/chapters';
import { ChapterId, EmoteType, GraphicsPreset, PenguinRole, RoomState } from '@shared/types';
import { TwoHeartsGame } from './game/Game';

const gameRoot = document.getElementById('game-root')!;
const uiRoot = document.getElementById('ui-root')!;

// Crisp inline SVG icon set
const ICONS = {
  users: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  play: `<svg class="ui-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11-6.86a1 1 0 0 0 0-1.72l-11-6.86A1 1 0 0 0 8 5.14z"/></svg>`,
  settings: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  info: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
  plus: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>`,
  key: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
  home: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  sparkles: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 10.7l-5.8 1.9L12 19l-1.9-6.4L4 10.7l6.1-1.9L12 3z"/></svg>`,
  menu: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>`,
  heart: `<svg class="ui-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`,
  copy: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  close: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  camera: `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
};

let selectedRole: PenguinRole = 'male';
let playerName = '';
let joinExpanded = false;
let joinCodeDraft = '';
let activeModal: 'none' | 'multiplayer' | 'settings' | 'pause' | 'chapters' | 'cosmetics' | 'house' | 'credits' | 'memory' | 'book' = 'none';
let memoryData = { title: '', text: '' };
let bookData = { title: '', pages: [] as string[], pageIndex: 0 };
let onlineStatus = false;
let currentPrompt: string | null = null;

// Build persistent UI shells
uiRoot.innerHTML = `
  <div id="menu-screen" class="menu-overlay">
    <div class="brand-block">
      <div class="brand-kicker">Two Little Penguins • One Unforgettable Journey</div>
      <div class="brand-title">TWO HEARTS</div>
      <div class="brand-sub">A Journey Together</div>
    </div>

    <div class="menu-dock" role="navigation" aria-label="Main Menu">
      <button id="btn-open-multiplayer" class="dock-btn dock-btn-primary">
        ${ICONS.users}
        <span>Multiplayer</span>
        <span class="status-dot dot-offline dock-dot" id="dock-net-dot" title="Server status"></span>
      </button>
      <button id="btn-solo-explore" class="dock-btn dock-btn-solo">
        ${ICONS.play}
        <span>Solo Mode</span>
      </button>
      <button id="btn-menu-settings" class="dock-btn dock-btn-icon" title="Settings" aria-label="Settings">
        ${ICONS.settings}
        <span class="dock-label-desktop">Settings</span>
      </button>
      <button id="btn-menu-credits" class="dock-btn dock-btn-icon" title="Credits" aria-label="Credits">
        ${ICONS.info}
      </button>
    </div>
  </div>

  <div id="lobby-screen" class="menu-overlay hidden">
    <div class="brand-block">
      <div class="brand-kicker">Private Room</div>
      <div class="brand-title" style="font-size:clamp(1.7rem,4vw,2.6rem);">Waiting For Two Hearts</div>
    </div>
    <div class="menu-card">
      <div class="code-pill" id="lobby-code">------</div>
      <button id="btn-copy-invite" class="btn btn-soft">${ICONS.copy}<span>Copy Invitation Code & Link</span></button>
      <div id="lobby-players" style="display:flex; flex-direction:column; gap:8px;"></div>
      <div class="menu-row">
        <button id="btn-lobby-start" class="btn btn-primary">${ICONS.play}<span>Start Journey</span></button>
        <button id="btn-lobby-leave" class="btn">Leave</button>
      </div>
    </div>
  </div>

  <div id="hud-screen" class="hidden">
    <div class="hud-top">
      <div class="hud-pill">
        <div class="chapter-badge" id="hud-ch-code">CH I</div>
        <div class="chapter-name" id="hud-ch-title">The Forgotten Village</div>
        <div class="objective-text" id="hud-objective">Explore the village together.</div>
      </div>
      <div class="hud-actions">
        <div class="hud-pill" style="padding:8px 12px; font-size:0.86rem; font-weight:700; display:flex; align-items:center;">
          <span class="status-dot dot-online" id="hud-net-dot"></span>
          <span id="hud-collect-count">0</span> ★
        </div>
        <button class="icon-btn" id="btn-hud-house" title="Our Cozy Cabin" aria-label="Our Cozy Cabin">${ICONS.home}</button>
        <button class="icon-btn" id="btn-hud-cosmetics" title="Style & Cosmetics" aria-label="Style & Cosmetics">${ICONS.sparkles}</button>
        <button class="icon-btn" id="btn-hud-pause" title="Pause (ESC)" aria-label="Pause">${ICONS.menu}</button>
      </div>
    </div>

    <div id="interact-prompt" class="interact-prompt hidden"></div>

    <div class="emote-bar" id="emote-bar">
      <button class="emote-btn" data-emote="holdhands" title="Hold Flippers">🤝</button>
      <button class="emote-btn" data-emote="hug" title="Warm Hug">🤗</button>
      <button class="emote-btn" data-emote="kiss" title="Sweet Kiss">😘</button>
      <button class="emote-btn" data-emote="heart" title="Send Heart">❤️</button>
      <button class="emote-btn" data-emote="wave" title="Wave">👋</button>
      <button class="emote-btn" data-emote="dance" title="Dance Together">💃</button>
      <button class="emote-btn" data-emote="sit" title="Sit Together">🧘</button>
      <button class="emote-btn" data-emote="snowball" title="Throw Snowball">❄️</button>
      <button class="emote-btn" data-emote="snowman" title="Build Snowman">☃️</button>
      <button class="emote-btn" data-emote="photo" title="Take Photograph">📸</button>
    </div>

    <div class="mobile-controls active" id="mobile-controls">
      <div class="joy-base" id="joy-base"><div class="joy-thumb" id="joy-thumb"></div></div>
      <div class="cam-pad" id="cam-pad"></div>
      <div class="touch-btns">
        <button class="touch-btn" id="t-jump">JUMP</button>
        <button class="touch-btn" id="t-act">ACT</button>
        <button class="touch-btn" id="t-run">RUN</button>
        <button class="touch-btn" id="t-cam" aria-label="Take Photo">${ICONS.camera}</button>
      </div>
    </div>
  </div>

  <div id="ending-screen" class="ending-overlay hidden">
    <div class="ending-quote">“The brightest light is the one we create together.”</div>
    <div class="ending-sub">TWO HEARTS • THE LIGHT THAT CONNECTS US</div>
    <div style="font-size:1rem; letter-spacing:0.3em; color:rgba(255,255,255,0.72);">THE END</div>
    <div style="display:flex; gap:10px; margin-top:14px;">
      <button class="btn btn-primary" id="btn-end-photo">${ICONS.camera}<span>Save Photo</span></button>
      <button class="btn" id="btn-end-menu">Return to Menu</button>
    </div>
  </div>

  <div id="modal-root"></div>
  <div id="toast-wrap" class="toast-wrap"></div>
`;

const toastWrap = document.getElementById('toast-wrap')!;
function showToast(msg: string, tone: 'info' | 'love' | 'warn' = 'info'): void {
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = msg;
  toastWrap.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function updateServerStatusUI(): void {
  const st = document.getElementById('server-status');
  if (st) {
    st.innerHTML = onlineStatus
      ? '<span class="status-dot dot-online"></span>Multiplayer server connected'
      : '<span class="status-dot dot-offline"></span>Offline (Solo mode available)';
  }
  const hudDot = document.getElementById('hud-net-dot');
  if (hudDot) hudDot.className = `status-dot ${onlineStatus ? 'dot-online' : 'dot-offline'}`;
  const dockDot = document.getElementById('dock-net-dot');
  if (dockDot) dockDot.className = `status-dot dock-dot ${onlineStatus ? 'dot-online' : 'dot-offline'}`;
}

const game = new TwoHeartsGame(gameRoot, {
  onToast: showToast,
  onRoomChange: (room) => renderRoom(room),
  onPromptChange: (label) => {
    currentPrompt = label;
    const p = document.getElementById('interact-prompt')!;
    const actBtn = document.getElementById('t-act');
    if (actBtn) {
      if (label && label.includes('Ochish')) actBtn.textContent = 'OCHISH';
      else if (label && label.includes('Yopish')) actBtn.textContent = 'YOPISH';
      else actBtn.textContent = 'ACT';
    }
    if (label && game.mode === 'playing') {
      p.textContent = label;
      p.classList.remove('hidden');
    } else {
      p.classList.add('hidden');
    }
  },
  onConnectionChange: (online) => {
    onlineStatus = online;
    updateServerStatusUI();
  },
  onEnding: () => {
    document.getElementById('hud-screen')!.classList.add('hidden');
    document.getElementById('ending-screen')!.classList.remove('hidden');
  },
  onMemory: (title, text) => {
    memoryData = { title, text };
    activeModal = 'memory';
    renderModal();
  },
  onBookRead: (title, pages) => {
    bookData = { title, pages, pageIndex: 0 };
    activeModal = 'book';
    renderModal();
  },
});

game.input.onPause = () => {
  if (game.mode === 'playing') {
    activeModal = activeModal === 'pause' ? 'none' : 'pause';
    renderModal();
  }
};

function renderRoom(room: RoomState | null): void {
  if (!room) return;
  const meta = CHAPTERS[room.chapterId];
  document.getElementById('hud-ch-code')!.textContent = meta.code;
  document.getElementById('hud-ch-title')!.textContent = meta.title;
  document.getElementById('hud-objective')!.textContent = room.puzzle.objectiveText || meta.objective;
  document.getElementById('hud-collect-count')!.textContent = String(room.collectibles.length);

  if (game.mode === 'lobby') {
    document.getElementById('lobby-code')!.textContent = room.code;
    const list = document.getElementById('lobby-players')!;
    const players = Object.values(room.players);
    list.innerHTML = players
      .map(
        (p) => `
      <div class="player-slot">
        <span><span class="status-dot ${p.isConnected ? 'dot-online' : 'dot-offline'}"></span>${p.name}</span>
        <span style="color:${p.role === 'male' ? '#7ec8ff' : '#ff9bc2'}; font-weight:700;">
          ${p.role === 'male' ? 'Male (Blue Scarf)' : 'Female (Pink Scarf)'}
        </span>
      </div>`
      )
      .join('');
    if (players.length < 2) {
      list.innerHTML += `<div class="player-slot" style="opacity:0.6;"><span>Waiting for partner to join...</span><span>Code: ${room.code}</span></div>`;
    }
  }

  if (game.mode === 'playing') {
    document.getElementById('menu-screen')!.classList.add('hidden');
    document.getElementById('lobby-screen')!.classList.add('hidden');
    document.getElementById('ending-screen')!.classList.add('hidden');
    document.getElementById('hud-screen')!.classList.remove('hidden');
  }
}

function renderModal(): void {
  const root = document.getElementById('modal-root')!;
  if (activeModal === 'none') {
    root.innerHTML = '';
    return;
  }

  let body = '';
  if (activeModal === 'multiplayer') {
    body = `
      <h2>
        <span class="modal-title-wrap">${ICONS.users}<span>Multiplayer</span></span>
        <button class="modal-close-btn" id="m-close" aria-label="Close">${ICONS.close}</button>
      </h2>
      <input id="player-name" class="input" maxlength="18" placeholder="Your penguin's name (e.g. Pip or Lumi)" value="${playerName.replace(/"/g, '&quot;')}" />
      <div class="role-toggle">
        <button id="role-male" class="role-btn male ${selectedRole === 'male' ? 'active' : ''}">
          <span class="scarf-dot scarf-blue"></span>
          <span>Male (Blue Scarf)</span>
        </button>
        <button id="role-female" class="role-btn female ${selectedRole === 'female' ? 'active' : ''}">
          <span class="scarf-dot scarf-pink"></span>
          <span>Female (Pink Scarf)</span>
        </button>
      </div>
      <div class="menu-row">
        <button id="btn-create-room" class="btn btn-primary">${ICONS.plus}<span>Create Room</span></button>
        <button id="btn-open-join" class="btn btn-soft">${ICONS.key}<span>Join Room</span></button>
      </div>
      <div id="join-row" class="${joinExpanded ? '' : 'hidden'}" style="display:flex; gap:8px;">
        <input id="room-code-input" class="input" maxlength="6" placeholder="ROOM CODE" value="${joinCodeDraft.replace(/"/g, '&quot;')}" style="text-transform:uppercase; letter-spacing:0.18em; text-align:center;" />
        <button id="btn-join-room" class="btn btn-primary" style="flex-shrink:0;">Join</button>
      </div>
      <div class="server-status-line" id="server-status">
        <span class="status-dot ${onlineStatus ? 'dot-online' : 'dot-offline'}"></span>${onlineStatus ? 'Multiplayer server connected' : 'Offline (Solo mode available)'}
      </div>
    `;
  } else if (activeModal === 'settings') {
    const vols = game.audio.getVolumes();
    body = `
      <h2>
        <span class="modal-title-wrap">${ICONS.settings}<span>Settings</span></span>
        <button class="modal-close-btn" id="m-close" aria-label="Close">${ICONS.close}</button>
      </h2>
      <div style="font-size:0.84rem; color:var(--text-soft);">Graphics Preset</div>
      <div class="menu-row" style="grid-template-columns:1fr 1fr 1fr;">
        ${(['low', 'medium', 'high'] as GraphicsPreset[])
          .map((q) => `<button class="btn btn-small ${game.qualityPreset === q ? 'btn-primary' : ''}" data-q="${q}">${q.toUpperCase()}</button>`)
          .join('')}
      </div>
      <div class="slider-row">Music Volume <input id="s-music" type="range" min="0" max="1" step="0.05" value="${vols.music}" /></div>
      <div class="slider-row">Sound Effects <input id="s-sfx" type="range" min="0" max="1" step="0.05" value="${vols.sfx}" /></div>
      <div class="slider-row">Wind & Ambience <input id="s-amb" type="range" min="0" max="1" step="0.05" value="${vols.ambient}" /></div>
      <div class="slider-row">Camera Sensitivity <input id="s-sens" type="range" min="0.4" max="2.0" step="0.1" value="${game.camRig.sensitivity}" /></div>
    `;
  } else if (activeModal === 'pause') {
    body = `
      <h2>Paused <button class="btn btn-small" id="m-close">Resume</button></h2>
      <button class="btn btn-primary" id="p-chapters">Select Chapter (1–6 & Cabin)</button>
      <button class="btn btn-soft" id="p-house">${ICONS.home}<span>Visit Shared Cozy Cabin</span></button>
      <button class="btn" id="p-settings">${ICONS.settings}<span>Settings</span></button>
      <button class="btn" id="p-photo">${ICONS.camera}<span>Take Photograph</span></button>
      <button class="btn" id="p-menu">Return to Main Menu</button>
    `;
  } else if (activeModal === 'chapters') {
    const ids: ChapterId[] = [0, 1, 2, 3, 4, 5, 6];
    body = `
      <h2>Chapters <button class="modal-close-btn" id="m-close" aria-label="Close">${ICONS.close}</button></h2>
      <div class="grid-2">
        ${ids
          .map(
            (id) => `<button class="btn btn-small ${game.currentRoom?.chapterId === id ? 'btn-primary' : ''}" data-ch="${id}">
              ${CHAPTERS[id].code}: ${CHAPTERS[id].title}
            </button>`
          )
          .join('')}
      </div>
    `;
  } else if (activeModal === 'cosmetics') {
    const me = game.currentRoom?.players[game.network.playerId];
    const loadout = me?.cosmetics || { scarfId: 'scarf_blue', hatId: 'hat_none', accessoryId: 'acc_none' };
    body = `
      <h2><span class="modal-title-wrap">${ICONS.sparkles}<span>Style & Scarves</span></span><button class="btn btn-small" id="m-close">Done</button></h2>
      <div style="font-size:0.82rem; color:var(--text-soft);">Collectibles found: ${game.currentRoom?.collectibles.length || 0} ★</div>
      <div class="grid-2">
        ${COSMETICS.map(
          (c) => `<button class="btn btn-small" data-cos-slot="${c.slot}" data-cos-id="${c.id}" style="border-left:5px solid ${c.color};">
            ${c.name} ${c.cost > 0 ? `(${c.cost}★)` : ''}
          </button>`
        ).join('')}
      </div>
      <div style="font-size:0.75rem; color:var(--text-soft);">Current: ${loadout.scarfId}, ${loadout.hatId}, ${loadout.accessoryId}</div>
    `;
  } else if (activeModal === 'house') {
    body = `
      <h2><span class="modal-title-wrap">${ICONS.home}<span>Our Cozy Cabin</span></span><button class="modal-close-btn" id="m-close" aria-label="Close">${ICONS.close}</button></h2>
      <button class="btn btn-primary" id="h-visit">Enter Cozy Cabin</button>
      <div style="font-size:0.82rem; color:var(--text-soft);">Place a decoration near you inside the cabin:</div>
      <div class="grid-2">
        ${HOUSE_CATALOG.map(
          (d) => `<button class="btn btn-small" data-decor="${d.id}" style="border-left:5px solid ${d.color};">${d.name}</button>`
        ).join('')}
      </div>
    `;
  } else if (activeModal === 'memory') {
    body = `
      <h2><span class="modal-title-wrap">${ICONS.heart}<span>Memory Found</span></span><button class="modal-close-btn" id="m-close" aria-label="Close">${ICONS.close}</button></h2>
      <div style="font-weight:700; color:var(--accent-pink);">${memoryData.title}</div>
      <p style="line-height:1.6; color:var(--text-soft);">“${memoryData.text}”</p>
    `;
  } else if (activeModal === 'book') {
    const total = Math.max(1, bookData.pages.length);
    const cur = Math.min(total - 1, Math.max(0, bookData.pageIndex));
    body = `
      <h2><span class="modal-title-wrap">${ICONS.sparkles}<span>${bookData.title}</span></span><button class="modal-close-btn" id="m-close" aria-label="Close">${ICONS.close}</button></h2>
      <div style="background:rgba(247,238,216,0.12); border:1px solid rgba(255,224,138,0.3); border-radius:16px; padding:18px; line-height:1.75; color:#f7eed8; font-size:0.96rem; min-height:110px;">
        ${bookData.pages[cur] || ''}
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
        <button class="btn btn-small" id="b-prev" ${cur <= 0 ? 'disabled style="opacity:0.4;"' : ''}>Oldingi</button>
        <span style="font-size:0.8rem; color:var(--text-soft);">${cur + 1} / ${total}</span>
        <button class="btn btn-small btn-primary" id="b-next" ${cur >= total - 1 ? 'disabled style="opacity:0.4;"' : ''}>Keyingi</button>
      </div>
    `;
  } else if (activeModal === 'credits') {
    body = `
      <h2><span class="modal-title-wrap">${ICONS.info}<span>Credits</span></span><button class="modal-close-btn" id="m-close" aria-label="Close">${ICONS.close}</button></h2>
      <p style="line-height:1.6; color:var(--text-soft);">
        <strong>TWO HEARTS: A JOURNEY TOGETHER</strong><br/>
        Built with Three.js, TypeScript, Vite, Express & Socket.IO.<br/>
        Crafted with procedural 3D characters, shaders, textures, and Web Audio music.
      </p>
      <p style="color:var(--accent-gold); font-size:0.9rem;">“Two little penguins, one unforgettable journey.”</p>
    `;
  }

  root.innerHTML = `<div class="modal-backdrop" id="modal-backdrop"><div class="modal-panel">${body}</div></div>`;

  // Close when clicking dimmed backdrop outside panel
  root.querySelector('#modal-backdrop')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget && activeModal !== 'memory') {
      activeModal = 'none';
      renderModal();
    }
  });

  root.querySelector('#m-close')?.addEventListener('click', () => {
    activeModal = 'none';
    renderModal();
  });

  root.querySelector('#b-prev')?.addEventListener('click', () => {
    if (bookData.pageIndex > 0) {
      bookData.pageIndex--;
      renderModal();
    }
  });
  root.querySelector('#b-next')?.addEventListener('click', () => {
    if (bookData.pageIndex < bookData.pages.length - 1) {
      bookData.pageIndex++;
      renderModal();
    }
  });

  // Multiplayer Modal bindings
  const nameInput = root.querySelector('#player-name') as HTMLInputElement | null;
  if (nameInput) {
    nameInput.addEventListener('input', () => {
      playerName = nameInput.value;
    });
  }
  const codeInput = root.querySelector('#room-code-input') as HTMLInputElement | null;
  if (codeInput) {
    codeInput.addEventListener('input', () => {
      joinCodeDraft = codeInput.value.toUpperCase();
    });
  }

  root.querySelector('#role-male')?.addEventListener('click', () => {
    selectedRole = 'male';
    root.querySelector('#role-male')?.classList.add('active');
    root.querySelector('#role-female')?.classList.remove('active');
  });
  root.querySelector('#role-female')?.addEventListener('click', () => {
    selectedRole = 'female';
    root.querySelector('#role-female')?.classList.add('active');
    root.querySelector('#role-male')?.classList.remove('active');
  });
  root.querySelector('#btn-open-join')?.addEventListener('click', () => {
    joinExpanded = !joinExpanded;
    root.querySelector('#join-row')?.classList.toggle('hidden', !joinExpanded);
    if (joinExpanded) {
      setTimeout(() => (root.querySelector('#room-code-input') as HTMLInputElement | null)?.focus(), 50);
    }
  });
  root.querySelector('#btn-create-room')?.addEventListener('click', async () => {
    game.audio.unlock();
    if (!onlineStatus) {
      showToast('Server offline. Try Solo Mode or wait for connection.', 'warn');
      return;
    }
    try {
      const displayName = (playerName || '').trim() || (selectedRole === 'male' ? 'Pip' : 'Lumi');
      const res = await game.network.createRoom(displayName, selectedRole);
      game.soloMode = false;
      game.currentRoom = res.room;
      game.mode = 'lobby';
      activeModal = 'none';
      renderModal();
      document.getElementById('menu-screen')!.classList.add('hidden');
      document.getElementById('lobby-screen')!.classList.remove('hidden');
      renderRoom(res.room);
    } catch (err) {
      showToast((err as Error).message, 'warn');
    }
  });
  root.querySelector('#btn-join-room')?.addEventListener('click', async () => {
    game.audio.unlock();
    const code = ((root.querySelector('#room-code-input') as HTMLInputElement | null)?.value || joinCodeDraft).trim().toUpperCase();
    if (!code) {
      showToast('Enter the 6-character invitation code.', 'warn');
      return;
    }
    try {
      const displayName = (playerName || '').trim() || 'Lumi';
      const res = await game.network.joinRoom(code, displayName);
      game.soloMode = false;
      game.currentRoom = res.room;
      game.mode = 'lobby';
      activeModal = 'none';
      renderModal();
      document.getElementById('menu-screen')!.classList.add('hidden');
      document.getElementById('lobby-screen')!.classList.remove('hidden');
      renderRoom(res.room);
    } catch (err) {
      showToast((err as Error).message, 'warn');
    }
  });

  // Settings Modal bindings
  root.querySelectorAll('[data-q]').forEach((b) =>
    b.addEventListener('click', () => {
      game.setQuality(b.getAttribute('data-q') as GraphicsPreset);
      renderModal();
    })
  );
  root.querySelector('#s-music')?.addEventListener('input', (e) => {
    const v = game.audio.getVolumes();
    game.audio.setVolumes(Number((e.target as HTMLInputElement).value), v.sfx, v.ambient);
  });
  root.querySelector('#s-sfx')?.addEventListener('input', (e) => {
    const v = game.audio.getVolumes();
    game.audio.setVolumes(v.music, Number((e.target as HTMLInputElement).value), v.ambient);
  });
  root.querySelector('#s-amb')?.addEventListener('input', (e) => {
    const v = game.audio.getVolumes();
    game.audio.setVolumes(v.music, v.sfx, Number((e.target as HTMLInputElement).value));
  });
  root.querySelector('#s-sens')?.addEventListener('input', (e) => {
    game.camRig.sensitivity = Number((e.target as HTMLInputElement).value);
  });

  // Pause Modal bindings
  root.querySelector('#p-chapters')?.addEventListener('click', () => {
    activeModal = 'chapters';
    renderModal();
  });
  root.querySelector('#p-house')?.addEventListener('click', () => {
    activeModal = 'none';
    renderModal();
    if (game.soloMode) game.enterChapter(0, game.currentRoom);
    else game.network.changeChapter(0);
  });
  root.querySelector('#p-settings')?.addEventListener('click', () => {
    activeModal = 'settings';
    renderModal();
  });
  root.querySelector('#p-photo')?.addEventListener('click', () => {
    activeModal = 'none';
    renderModal();
    game.takePhotograph();
  });
  root.querySelector('#p-menu')?.addEventListener('click', () => {
    activeModal = 'none';
    renderModal();
    game.mode = 'menu';
    document.getElementById('hud-screen')!.classList.add('hidden');
    document.getElementById('menu-screen')!.classList.remove('hidden');
  });

  // Chapters Modal bindings
  root.querySelectorAll('[data-ch]').forEach((b) =>
    b.addEventListener('click', () => {
      const ch = Number(b.getAttribute('data-ch')) as ChapterId;
      activeModal = 'none';
      renderModal();
      if (game.soloMode && game.currentRoom) {
        game.currentRoom.chapterId = ch;
        game.enterChapter(ch, game.currentRoom);
        renderRoom(game.currentRoom);
      } else {
        game.network.changeChapter(ch);
      }
    })
  );

  // Cosmetics Modal bindings
  root.querySelectorAll('[data-cos-id]').forEach((b) =>
    b.addEventListener('click', () => {
      const slot = b.getAttribute('data-cos-slot') as 'scarf' | 'hat' | 'accessory';
      const id = b.getAttribute('data-cos-id')!;
      const cur = game.currentRoom?.players[game.network.playerId]?.cosmetics || {
        scarfId: 'scarf_blue',
        hatId: 'hat_none',
        accessoryId: 'acc_none',
      };
      const next = { ...cur };
      if (slot === 'scarf') next.scarfId = id;
      if (slot === 'hat') next.hatId = id;
      if (slot === 'accessory') next.accessoryId = id;
      game.applyLocalCosmetics(next);
      showToast('Updated your penguin style!', 'love');
      renderModal();
    })
  );

  // House Modal bindings
  root.querySelector('#h-visit')?.addEventListener('click', () => {
    activeModal = 'none';
    renderModal();
    if (game.soloMode) game.enterChapter(0, game.currentRoom);
    else game.network.changeChapter(0);
  });

  root.querySelectorAll('[data-decor]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.getAttribute('data-decor')!;
      if (game.currentRoom?.chapterId !== 0) {
        if (game.soloMode) game.enterChapter(0, game.currentRoom);
        else game.network.changeChapter(0);
      }
      setTimeout(() => game.placeDecorNearPlayer(id), 120);
      showToast('Placed decoration in your cozy cabin!', 'love');
      activeModal = 'none';
      renderModal();
    })
  );
}

// Wire Main Menu Dock Buttons
document.getElementById('btn-open-multiplayer')!.addEventListener('click', () => {
  game.audio.unlock();
  activeModal = 'multiplayer';
  renderModal();
});
document.getElementById('btn-solo-explore')!.addEventListener('click', () => {
  game.startSoloPreview(1);
});
document.getElementById('btn-menu-settings')!.addEventListener('click', () => {
  activeModal = 'settings';
  renderModal();
});
document.getElementById('btn-menu-credits')!.addEventListener('click', () => {
  activeModal = 'credits';
  renderModal();
});

// Wire Lobby Buttons
document.getElementById('btn-copy-invite')!.addEventListener('click', () => {
  const code = game.network.roomCode;
  const url = `${window.location.origin}?room=${code}`;
  const text = `Join me in TWO HEARTS! Code: ${code} — ${url}`;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(`Copied invite code ${code}!`, 'love'),
      () => {
        window.prompt('Copy this invite link:', url);
      }
    );
  } else {
    window.prompt('Copy this invite link:', url);
  }
});

document.getElementById('btn-lobby-start')!.addEventListener('click', () => {
  game.audio.unlock();
  game.network.startGame(1);
});

document.getElementById('btn-lobby-leave')!.addEventListener('click', () => {
  game.network.leaveRoom();
  game.mode = 'menu';
  document.getElementById('lobby-screen')!.classList.add('hidden');
  document.getElementById('menu-screen')!.classList.remove('hidden');
});

// Wire HUD Buttons
document.getElementById('btn-hud-pause')!.addEventListener('click', () => {
  activeModal = 'pause';
  renderModal();
});
document.getElementById('btn-hud-house')!.addEventListener('click', () => {
  activeModal = 'house';
  renderModal();
});
document.getElementById('btn-hud-cosmetics')!.addEventListener('click', () => {
  activeModal = 'cosmetics';
  renderModal();
});

document.querySelectorAll('[data-emote]').forEach((btn) =>
  btn.addEventListener('click', () => {
    game.triggerEmote(btn.getAttribute('data-emote') as EmoteType);
  })
);

document.getElementById('btn-end-photo')!.addEventListener('click', () => game.takePhotograph());
document.getElementById('btn-end-menu')!.addEventListener('click', () => {
  document.getElementById('ending-screen')!.classList.add('hidden');
  document.getElementById('menu-screen')!.classList.remove('hidden');
  game.mode = 'menu';
});

// Auto-open Multiplayer modal & prefill code from ?room=XXXXXX invite URL
const urlRoom = new URLSearchParams(window.location.search).get('room');
if (urlRoom) {
  joinCodeDraft = urlRoom.toUpperCase();
  joinExpanded = true;
  activeModal = 'multiplayer';
  renderModal();
}

// Mobile Virtual Joystick & Camera Touch Controls
const joyBase = document.getElementById('joy-base')!;
const joyThumb = document.getElementById('joy-thumb')!;
let joyActiveId: number | null = null;
const maxJoyR = 36;

joyBase.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.changedTouches[0];
  joyActiveId = t.identifier;
  game.audio.unlock();
});
joyBase.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of Array.from(e.changedTouches)) {
    if (t.identifier !== joyActiveId) continue;
    const rect = joyBase.getBoundingClientRect();
    const dx = t.clientX - (rect.left + rect.width / 2);
    const dy = t.clientY - (rect.top + rect.height / 2);
    const dist = Math.min(maxJoyR, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const tx = Math.cos(ang) * dist;
    const ty = Math.sin(ang) * dist;
    joyThumb.style.transform = `translate(${tx}px, ${ty}px)`;
    game.input.setTouchMove(tx / maxJoyR, -ty / maxJoyR);
  }
});
const endJoy = () => {
  joyActiveId = null;
  joyThumb.style.transform = 'translate(0px, 0px)';
  game.input.setTouchMove(0, 0);
};
joyBase.addEventListener('touchend', endJoy);
joyBase.addEventListener('touchcancel', endJoy);

const camPad = document.getElementById('cam-pad')!;
let lastCamX = 0;
let lastCamY = 0;
camPad.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  lastCamX = t.clientX;
  lastCamY = t.clientY;
});
camPad.addEventListener('touchmove', (e) => {
  const t = e.changedTouches[0];
  game.input.addTouchCameraDelta(t.clientX - lastCamX, t.clientY - lastCamY);
  lastCamX = t.clientX;
  lastCamY = t.clientY;
});

document.getElementById('t-jump')!.addEventListener('touchstart', (e) => {
  e.preventDefault();
  game.input.triggerTouchJump();
});
document.getElementById('t-act')!.addEventListener('touchstart', (e) => {
  e.preventDefault();
  game.input.setTouchInteract(true);
});
document.getElementById('t-act')!.addEventListener('touchend', () => game.input.setTouchInteract(false));
const tRun = document.getElementById('t-run')!;
tRun.addEventListener('touchstart', (e) => {
  e.preventDefault();
  game.input.setTouchRun(true);
  tRun.style.background = 'rgba(255,143,184,0.45)';
});
tRun.addEventListener('touchend', () => {
  game.input.setTouchRun(false);
  tRun.style.background = '';
});
document.getElementById('t-cam')!.addEventListener('click', () => game.takePhotograph());

// Keep TS happy with prompt ref
void currentPrompt;
