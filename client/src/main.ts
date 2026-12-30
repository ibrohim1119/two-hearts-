import { CHAPTERS, COSMETICS, HOUSE_CATALOG } from '@shared/chapters';
import { ChapterId, EmoteType, GraphicsPreset, PenguinRole, RoomState } from '@shared/types';
import { TwoHeartsGame } from './game/Game';

const gameRoot = document.getElementById('game-root')!;
const uiRoot = document.getElementById('ui-root')!;

let selectedRole: PenguinRole = 'male';
let activeModal: 'none' | 'settings' | 'pause' | 'chapters' | 'cosmetics' | 'house' | 'credits' | 'memory' = 'none';
let memoryData = { title: '', text: '' };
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

    <div class="menu-card">
      <input id="player-name" class="input" maxlength="18" placeholder="Your penguin's name (e.g. Pip or Lumi)" />
      <div class="role-toggle">
        <button id="role-male" class="role-btn male active">Male Penguin (Blue Scarf)</button>
        <button id="role-female" class="role-btn female">Female Penguin (Pink Scarf)</button>
      </div>
      <div class="menu-row">
        <button id="btn-create-room" class="btn btn-primary">Create Room</button>
        <button id="btn-open-join" class="btn btn-soft">Join Room</button>
      </div>
      <div id="join-row" class="hidden" style="display:flex; gap:8px;">
        <input id="room-code-input" class="input" maxlength="6" placeholder="ROOM CODE" style="text-transform:uppercase; letter-spacing:0.18em; text-align:center;" />
        <button id="btn-join-room" class="btn btn-primary" style="flex-shrink:0;">Join</button>
      </div>
      <button id="btn-solo-explore" class="btn">Explore Solo (All Chapters)</button>
      <div class="menu-row">
        <button id="btn-menu-settings" class="btn btn-small">Settings</button>
        <button id="btn-menu-credits" class="btn btn-small">Credits</button>
      </div>
      <div style="text-align:center; font-size:0.75rem; color:rgba(220,234,255,0.68);" id="server-status">
        <span class="status-dot dot-offline"></span>Connecting to multiplayer server...
      </div>
    </div>
  </div>

  <div id="lobby-screen" class="menu-overlay hidden">
    <div class="brand-block">
      <div class="brand-kicker">Private Room</div>
      <div class="brand-title" style="font-size:clamp(1.7rem,4vw,2.6rem);">Waiting For Two Hearts</div>
    </div>
    <div class="menu-card">
      <div class="code-pill" id="lobby-code">------</div>
      <button id="btn-copy-invite" class="btn btn-soft">Copy Invitation Code & Link</button>
      <div id="lobby-players" style="display:flex; flex-direction:column; gap:8px;"></div>
      <div class="menu-row">
        <button id="btn-lobby-start" class="btn btn-primary">Start Journey</button>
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
        <div class="hud-pill" style="padding:8px 12px; font-size:0.86rem; font-weight:700;">
          <span class="status-dot dot-online" id="hud-net-dot"></span>
          <span id="hud-collect-count">0</span> ★
        </div>
        <button class="icon-btn" id="btn-hud-house" title="Our Cozy Cabin">🏠</button>
        <button class="icon-btn" id="btn-hud-cosmetics" title="Style & Cosmetics">🎀</button>
        <button class="icon-btn" id="btn-hud-pause" title="Pause (ESC)">☰</button>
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
        <button class="touch-btn" id="t-cam">📷</button>
      </div>
    </div>
  </div>

  <div id="ending-screen" class="ending-overlay hidden">
    <div class="ending-quote">“THE JOURNEY WAS BEAUTIFUL BECAUSE WE WALKED IT TOGETHER.”</div>
    <div class="ending-sub">TWO HEARTS. ONE JOURNEY. FOREVER.</div>
    <div style="font-size:1rem; letter-spacing:0.3em; color:rgba(255,255,255,0.72);">THE END</div>
    <div style="display:flex; gap:10px; margin-top:14px;">
      <button class="btn btn-primary" id="btn-end-photo">Save Photo</button>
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
    const st = document.getElementById('server-status');
    if (st) {
      st.innerHTML = online
        ? '<span class="status-dot dot-online"></span>Multiplayer server connected'
        : '<span class="status-dot dot-offline"></span>Offline (Solo mode available)';
    }
    const dot = document.getElementById('hud-net-dot');
    if (dot) dot.className = `status-dot ${online ? 'dot-online' : 'dot-offline'}`;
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
  if (activeModal === 'settings') {
    const vols = game.audio.getVolumes();
    body = `
      <h2>Settings <button class="btn btn-small" id="m-close">Close</button></h2>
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
      <button class="btn btn-soft" id="p-house">Visit Shared Cozy Cabin</button>
      <button class="btn" id="p-settings">Settings</button>
      <button class="btn" id="p-photo">Take Photograph</button>
      <button class="btn" id="p-menu">Return to Main Menu</button>
    `;
  } else if (activeModal === 'chapters') {
    const ids: ChapterId[] = [0, 1, 2, 3, 4, 5, 6];
    body = `
      <h2>Chapters <button class="btn btn-small" id="m-close">Close</button></h2>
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
      <h2>Style & Scarves <button class="btn btn-small" id="m-close">Done</button></h2>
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
      <h2>Our Cozy Cabin <button class="btn btn-small" id="m-close">Close</button></h2>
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
      <h2>Memory Found ✨ <button class="btn btn-small" id="m-close">Close</button></h2>
      <div style="font-weight:700; color:var(--accent-pink);">${memoryData.title}</div>
      <p style="line-height:1.6; color:var(--text-soft);">“${memoryData.text}”</p>
    `;
  } else if (activeModal === 'credits') {
    body = `
      <h2>Credits <button class="btn btn-small" id="m-close">Close</button></h2>
      <p style="line-height:1.6; color:var(--text-soft);">
        <strong>TWO HEARTS: A JOURNEY TOGETHER</strong><br/>
        Built with Three.js, TypeScript, Vite, Express & Socket.IO.<br/>
        Crafted with procedural 3D characters, shaders, textures, and Web Audio music.
      </p>
      <p style="color:var(--accent-gold); font-size:0.9rem;">“Two little penguins, one unforgettable journey.”</p>
    `;
  }

  root.innerHTML = `<div class="modal-backdrop"><div class="modal-panel">${body}</div></div>`;

  root.querySelector('#m-close')?.addEventListener('click', () => {
    activeModal = 'none';
    renderModal();
  });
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

// Wire Menu Buttons
const nameInput = document.getElementById('player-name') as HTMLInputElement;
document.getElementById('role-male')!.addEventListener('click', () => {
  selectedRole = 'male';
  document.getElementById('role-male')!.classList.add('active');
  document.getElementById('role-female')!.classList.remove('active');
});
document.getElementById('role-female')!.addEventListener('click', () => {
  selectedRole = 'female';
  document.getElementById('role-female')!.classList.add('active');
  document.getElementById('role-male')!.classList.remove('active');
});

document.getElementById('btn-open-join')!.addEventListener('click', () => {
  document.getElementById('join-row')!.classList.toggle('hidden');
});

document.getElementById('btn-create-room')!.addEventListener('click', async () => {
  game.audio.unlock();
  if (!onlineStatus) {
    showToast('Server offline. Try Explore Solo or start the backend server.', 'warn');
    return;
  }
  try {
    const res = await game.network.createRoom(nameInput.value || (selectedRole === 'male' ? 'Pip' : 'Lumi'), selectedRole);
    game.soloMode = false;
    game.currentRoom = res.room;
    game.mode = 'lobby';
    document.getElementById('menu-screen')!.classList.add('hidden');
    document.getElementById('lobby-screen')!.classList.remove('hidden');
    renderRoom(res.room);
  } catch (err) {
    showToast((err as Error).message, 'warn');
  }
});

document.getElementById('btn-join-room')!.addEventListener('click', async () => {
  game.audio.unlock();
  const code = (document.getElementById('room-code-input') as HTMLInputElement).value.trim().toUpperCase();
  if (!code) {
    showToast('Enter the 6-character invitation code.', 'warn');
    return;
  }
  try {
    const res = await game.network.joinRoom(code, nameInput.value || 'Lumi');
    game.soloMode = false;
    game.currentRoom = res.room;
    game.mode = 'lobby';
    document.getElementById('menu-screen')!.classList.add('hidden');
    document.getElementById('lobby-screen')!.classList.remove('hidden');
    renderRoom(res.room);
  } catch (err) {
    showToast((err as Error).message, 'warn');
  }
});

document.getElementById('btn-solo-explore')!.addEventListener('click', () => {
  game.startSoloPreview(1);
});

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

document.getElementById('btn-menu-settings')!.addEventListener('click', () => {
  activeModal = 'settings';
  renderModal();
});
document.getElementById('btn-menu-credits')!.addEventListener('click', () => {
  activeModal = 'credits';
  renderModal();
});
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

// Auto-fill room code from ?room=XXXXXX invite URL
const urlRoom = new URLSearchParams(window.location.search).get('room');
if (urlRoom) {
  document.getElementById('join-row')!.classList.remove('hidden');
  (document.getElementById('room-code-input') as HTMLInputElement).value = urlRoom.toUpperCase();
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
