import { CHARACTERS, FIXED_DT, MAX_ACCUMULATOR_DT, STAGE_HEIGHT, STAGE_WIDTH, WORLD_HEIGHT, WORLD_WIDTH } from "../shared/constants";
import { createInitialState, stepWorld } from "../shared/engine";
import type { GameMode, GameState, PlayerInput, ScoreEntry, ScoreFilterMode } from "../shared/types";
import { createAudioController } from "./audio/audioEngine";
import type { ArtAssets, WsRoomClient } from "./contracts";
import { createInputController, isTypingInInput } from "./input";
import { fetchHealth, fetchLanInfo, fetchRooms, fetchScores, submitScore } from "./net/apiClient";
import { parseJoinCodeFromSearch, resolveInviteUrl } from "./net/shareUrl";
import { createWsRoomClient } from "./net/wsClient";
import { createEmptyAssets, loadArtAssets } from "./render/assets";
import { computeCameraTarget, stepCamera, type CameraPos } from "./render/camera";
import { createFxSystem } from "./render/fxRenderer";
import { renderGameFrame } from "./render/sceneRenderer";
import { renderLobbyScreen, type LobbyViewState } from "./ui/lobbyUi";
import {
  renderEndCardScreen,
  renderHowToPlayModal,
  renderLeaderboardModal,
  renderPauseModal,
  type EndCardState,
  type LeaderboardModalState,
} from "./ui/modalsUi";
import { el, renderCharacterSelectScreen, renderTitleScreen, type CharacterSelectState } from "./ui/titleUi";

type ScreenId = "title" | "select" | "lobby" | "playing" | "endcard";
type ModalId = "none" | "pause" | "manual" | "leaderboard";
type MusicMood = "menu" | "action" | "boss" | "turkey_time" | "victory" | "silent";

const EMOTES: Record<string, string> = {
  Digit1: "GOBBLE!",
  Digit2: "BASTE THIS!",
  Digit3: "NEED REVIVE!",
  Digit4: "TABLES TURNED!",
};

interface DebugSnapshot {
  screen: ScreenId; mode: GameMode; phase: GameState["phase"] | "menu";
  act: number; wave: number; score: number; combo: number;
  playersCount: number; roomCode: string | null; assetsLoaded: boolean;
}

declare global {
  interface Window { __TURKEY_TIME__?: DebugSnapshot; }
}

function boot(): void {
  const canvas = document.getElementById("game-canvas") as HTMLCanvasElement | null;
  const tvToolbar = document.getElementById("tv-toolbar");
  const screenLayer = document.getElementById("screen-layer");
  const modalLayer = document.getElementById("modal-layer");
  const toastLayer = document.getElementById("toast-layer");
  const btnSound = document.getElementById("btn-sound") as HTMLButtonElement | null;
  const btnTvFx = document.getElementById("btn-tvfx") as HTMLButtonElement | null;
  const btnPause = document.getElementById("btn-pause") as HTMLButtonElement | null;
  const healthDot = document.getElementById("health-dot");
  const healthText = document.getElementById("health-text");
  if (!canvas || !screenLayer || !modalLayer || !toastLayer) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let assets: ArtAssets = createEmptyAssets();
  const fx = createFxSystem();
  const audio = createAudioController();

  let screen: ScreenId = "title";
  let modal: ModalId = "none";
  let tvFx = true;
  let currentMood: MusicMood = "silent";
  let gameState: GameState | null = null;
  let topScores: ScoreEntry[] = [];
  let onlineSeq = 0;
  let lastOnlineSendMs = 0;
  let lastSnapshotTick = -1;
  let camera: CameraPos = { x: (WORLD_WIDTH - STAGE_WIDTH) / 2, y: (WORLD_HEIGHT - STAGE_HEIGHT) / 2 };

  const selectState: CharacterSelectState = {
    mode: "solo", p1Char: "cluck", p2Char: "tina", episode: "act1", chaosModifiers: [],
  };
  const lobbyState: LobbyViewState = {
    connected: false, playerName: "CLUCK", characterId: "cluck", mode: "online",
    joinCode: "", lanUrl: "", openRooms: [], room: null, error: null, copied: false,
  };
  const lbState: LeaderboardModalState = { filter: "all", scores: [], loading: false };
  const endState: EndCardState = {
    victory: false, mode: "solo", score: 0, actReached: 1, maxCombo: 0,
    playerName: "CLUCK", submitting: false, submittedRank: null, submitError: null,
  };

  const input = createInputController(canvas, {
    isGameplayActive: () => screen === "playing" && modal === "none",
  });

  const isOnlineMatch = () => gameState?.mode === "online" || gameState?.mode === "royale";
  const showToast = (text: string) => {
    const node = el("div", "emote-toast", text);
    toastLayer.appendChild(node);
    window.setTimeout(() => node.remove(), 2200);
  };

  function syncToolbar(): void {
    tvToolbar?.classList.toggle("playing-mode", screen === "playing");
    if (btnSound) {
      const muted = audio.isMuted();
      btnSound.textContent = `SOUND: ${muted ? "OFF" : "ON"} (M)`;
      btnSound.classList.toggle("off", muted);
    }
    if (btnTvFx) {
      btnTvFx.textContent = `TV FX: ${tvFx ? "ON" : "OFF"} (T)`;
      btnTvFx.classList.toggle("off", !tvFx);
    }
    if (btnPause) {
      btnPause.textContent = modal === "pause" ? "RESUME (ESC)" : "PAUSE (ESC)";
      btnPause.classList.toggle("hidden", screen !== "playing");
    }
  }

  function syncMusicMood(): void {
    let target: MusicMood = "menu";
    if (screen === "endcard") target = endState.victory ? "victory" : "menu";
    else if (screen === "playing" && gameState) {
      if (modal === "pause") target = "menu";
      else if (gameState.turkeyTimeTimer > 0) target = "turkey_time";
      else if (gameState.enemies.some((e) => e.kind === "boss_carvsey")) target = "boss";
      else target = "action";
    }
    if (target !== currentMood) { currentMood = target; audio.setMusicMood(target); }
  }

  function returnToTitle(): void {
    audio.playUiClick();
    if (lobbyState.room) { wsClient.leaveRoom(); lobbyState.room = null; }
    gameState = null; modal = "none"; screen = "title";
    renderUi();
  }

  function openEndCard(state: GameState): void {
    screen = "endcard"; modal = "none";
    endState.victory = state.phase === "victory";
    endState.mode = state.mode;
    endState.score = state.score;
    endState.actReached = state.act;
    endState.maxCombo = state.maxCombo;
    endState.playerName =
      state.mode === "local2p"
        ? `${CHARACTERS[selectState.p1Char].shortName} & ${CHARACTERS[selectState.p2Char].shortName}`
        : state.mode === "solo" ? CHARACTERS[selectState.p1Char].shortName : lobbyState.playerName || "SQUAD";
    endState.submitting = false; endState.submittedRank = null; endState.submitError = null;
    renderUi();
  }

  function startLocalGame(): void {
    fx.clear(); input.clear();
    const startAct: 1 | 2 | 3 = selectState.episode === "act2" ? 2 : selectState.episode === "act3" ? 3 : 1;
    const chars = selectState.mode === "local2p" ? [selectState.p1Char, selectState.p2Char] : [selectState.p1Char];
    gameState = createInitialState({
      mode: selectState.mode, characters: chars, startAct,
      endless: selectState.episode === "endless", chaosModifiers: [...selectState.chaosModifiers], skipIntro: false,
    });
    camera = computeCameraTarget(gameState, gameState.players[0]?.id);
    screen = "playing"; modal = "none";
    renderUi();
  }

  async function refreshOpenRooms(): Promise<void> {
    try { lobbyState.openRooms = await fetchRooms(); } catch { lobbyState.openRooms = []; }
    if (screen === "lobby") renderUi();
  }

  async function loadLeaderboard(filter: ScoreFilterMode): Promise<void> {
    lbState.filter = filter; lbState.loading = true; renderUi();
    try {
      lbState.scores = await fetchScores(filter, 10);
      if (filter === "all") topScores = lbState.scores.slice(0, 5);
    } catch { lbState.scores = []; }
    lbState.loading = false; renderUi();
  }

  function handleSubmitScore(): void {
    if (endState.submitting || endState.submittedRank !== null) return;
    endState.submitting = true; endState.submitError = null; renderUi();
    void submitScore({
      playerNames: endState.playerName.trim() || "CLUCK", mode: endState.mode, score: endState.score,
      actReached: endState.actReached, maxCombo: endState.maxCombo, chaosModifiers: gameState?.chaosModifiers ?? [],
    }).then((res) => {
      endState.submitting = false; endState.submittedRank = res.rank;
      void fetchScores("all", 5).then((s) => { topScores = s; });
      renderUi();
    }).catch(() => {
      endState.submitting = false; endState.submitError = "Could not save score — check server link."; renderUi();
    });
  }

  const wsClient: WsRoomClient = createWsRoomClient({
    onOpen: () => { lobbyState.connected = true; lobbyState.error = null; if (screen === "lobby") renderUi(); },
    onClose: () => { lobbyState.connected = false; if (screen === "lobby") renderUi(); },
    onRoomState: (msg) => { lobbyState.room = msg; lobbyState.error = null; if (screen === "lobby") renderUi(); },
    onGameStarted: (msg) => {
      fx.clear(); input.clear();
      gameState = msg.state; lastSnapshotTick = msg.state.tick; onlineSeq = 0;
      camera = computeCameraTarget(gameState, lobbyState.room?.youId);
      screen = "playing"; modal = "none"; renderUi();
    },
    onSnapshot: (msg) => {
      gameState = msg.state;
      if (msg.state.tick !== lastSnapshotTick) {
        lastSnapshotTick = msg.state.tick;
        fx.ingestEvents(msg.state.events); audio.playEvents(msg.state.events);
      }
      if (screen === "playing" && (msg.state.phase === "victory" || msg.state.phase === "gameover")) openEndCard(msg.state);
    },
    onEmote: (msg) => showToast(`${msg.name}: "${msg.text}"`),
    onError: (message) => { lobbyState.error = message; showToast(message); if (screen === "lobby") renderUi(); },
  });

  function renderUi(): void {
    syncToolbar(); syncMusicMood();
    screenLayer!.classList.toggle("active", screen !== "playing");
    const closeModal = () => { audio.playUiClick(); modal = "none"; renderUi(); };

    if (screen === "playing") screenLayer!.replaceChildren();
    else if (screen === "title") {
      renderTitleScreen(screenLayer!, topScores, {
        onPlaySolo: () => { audio.playUiClick(); selectState.mode = "solo"; screen = "select"; renderUi(); },
        onPlayCoop: () => { audio.playUiClick(); selectState.mode = "local2p"; screen = "select"; renderUi(); },
        onPlayOnline: () => {
          audio.playUiClick(); screen = "lobby"; lobbyState.error = null;
          if (!wsClient.isConnected()) wsClient.connect();
          void fetchLanInfo().then((info) => {
            lobbyState.lanUrl = info.url;
            lobbyState.publicUrl = info.publicUrl;
            if (screen === "lobby") renderUi();
          }).catch(() => {});
          void refreshOpenRooms(); renderUi();
        },
        onOpenManual: () => { audio.playUiClick(); modal = "manual"; renderUi(); },
        onOpenLeaderboard: () => { audio.playUiClick(); modal = "leaderboard"; void loadLeaderboard(lbState.filter); },
      });
    } else if (screen === "select") {
      renderCharacterSelectScreen(screenLayer!, selectState, {
        onSelectP1: (id) => { audio.playUiClick(); selectState.p1Char = id; renderUi(); },
        onSelectP2: (id) => { audio.playUiClick(); selectState.p2Char = id; renderUi(); },
        onSelectEpisode: (ep) => { audio.playUiClick(); selectState.episode = ep; renderUi(); },
        onToggleChaos: (id) => {
          audio.playUiClick();
          const i = selectState.chaosModifiers.indexOf(id);
          if (i >= 0) selectState.chaosModifiers.splice(i, 1); else selectState.chaosModifiers.push(id);
          renderUi();
        },
        onBack: () => { audio.playUiClick(); screen = "title"; renderUi(); },
        onStart: () => { audio.playUiClick(); startLocalGame(); },
      });
    } else if (screen === "lobby") {
      renderLobbyScreen(screenLayer!, lobbyState, {
        onBack: returnToTitle,
        onNameChange: (name) => { lobbyState.playerName = name; },
        onCharacterChange: (id) => {
          audio.playUiClick(); lobbyState.characterId = id;
          if (lobbyState.room) wsClient.setCharacter(id);
          renderUi();
        },
        onModeChange: (mode) => { audio.playUiClick(); lobbyState.mode = mode; renderUi(); },
        onJoinCodeChange: (code) => { lobbyState.joinCode = code; },
        onCreateRoom: () => {
          audio.playUiClick(); lobbyState.error = null;
          wsClient.createRoom(lobbyState.playerName.trim() || "CLUCK", lobbyState.characterId, lobbyState.mode);
        },
        onJoinRoom: (overrideCode) => {
          audio.playUiClick();
          const code = (overrideCode ?? lobbyState.joinCode).trim().toUpperCase();
          if (code.length !== 4) { lobbyState.error = "Enter a 4-letter room code!"; renderUi(); return; }
          lobbyState.joinCode = code; lobbyState.error = null;
          wsClient.joinRoom(code, lobbyState.playerName.trim() || "TINA", lobbyState.characterId);
        },
        onRefreshRooms: () => { audio.playUiClick(); void refreshOpenRooms(); },
        onToggleReady: () => {
          audio.playUiClick();
          const me = lobbyState.room?.members.find((m) => m.playerId === lobbyState.room?.youId);
          wsClient.setReady(!(me?.ready ?? false));
        },
        onLaunchGame: () => { audio.playUiClick(); wsClient.startGame(); },
        onLeaveRoom: () => { audio.playUiClick(); wsClient.leaveRoom(); lobbyState.room = null; void refreshOpenRooms(); renderUi(); },
        onCopyLanUrl: () => {
          const invite = resolveInviteUrl({
            currentOrigin: window.location.origin,
            hostname: window.location.hostname,
            lanUrl: lobbyState.lanUrl,
            publicUrl: lobbyState.publicUrl,
            roomCode: lobbyState.room?.code,
          });
          void navigator.clipboard?.writeText(invite.url).catch(() => {});
          lobbyState.copied = true; showToast("INVITE LINK COPIED!"); renderUi();
          window.setTimeout(() => { lobbyState.copied = false; if (screen === "lobby") renderUi(); }, 1800);
        },
      });
    } else if (screen === "endcard") {
      renderEndCardScreen(screenLayer!, endState, {
        onNameChange: (name) => { endState.playerName = name; },
        onSubmitScore: handleSubmitScore,
        onPlayAgain: () => {
          audio.playUiClick();
          if (endState.mode === "online" || endState.mode === "royale") { screen = "lobby"; void refreshOpenRooms(); renderUi(); }
          else startLocalGame();
        },
        onBackToTitle: returnToTitle,
      });
    }

    modalLayer!.classList.toggle("hidden", modal === "none");
    if (modal === "none") modalLayer!.replaceChildren();
    else if (modal === "manual") renderHowToPlayModal(modalLayer!, closeModal);
    else if (modal === "leaderboard") renderLeaderboardModal(modalLayer!, lbState, (f) => { audio.playUiClick(); void loadLeaderboard(f); }, closeModal);
    else if (modal === "pause") {
      renderPauseModal(modalLayer!, audio.isMuted(), tvFx, {
        onResume: closeModal,
        onToggleSound: () => { audio.toggleMute(); renderUi(); },
        onToggleTvFx: () => { tvFx = !tvFx; audio.playUiClick(); renderUi(); },
        onBackToTitle: returnToTitle,
      });
    }
  }

  const unlockOnce = () => { audio.unlock(); syncMusicMood(); };
  window.addEventListener("pointerdown", unlockOnce, { once: true });
  window.addEventListener("keydown", unlockOnce, { once: true });

  btnSound?.addEventListener("click", () => { audio.unlock(); audio.toggleMute(); renderUi(); });
  btnTvFx?.addEventListener("click", () => { audio.unlock(); tvFx = !tvFx; audio.playUiClick(); renderUi(); });
  btnPause?.addEventListener("click", () => {
    audio.unlock();
    if (screen === "playing") { modal = modal === "pause" ? "none" : "pause"; renderUi(); }
  });

  window.addEventListener("keydown", (event) => {
    if (isTypingInInput()) return;
    if (event.code === "KeyM") { audio.toggleMute(); renderUi(); }
    else if (event.code === "KeyT") { tvFx = !tvFx; renderUi(); }
    else if (event.code === "Escape" || (event.code === "KeyP" && screen === "playing")) {
      if (modal !== "none") { modal = "none"; renderUi(); }
      else if (screen === "playing") { modal = "pause"; renderUi(); }
    } else if (screen === "playing" && isOnlineMatch() && modal === "none" && EMOTES[event.code]) {
      wsClient.sendEmote(EMOTES[event.code]!);
    }
  });

  const configureDpr = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = STAGE_WIDTH * dpr; canvas.height = STAGE_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  configureDpr();
  window.addEventListener("resize", configureDpr);

  Object.defineProperty(window, "__TURKEY_TIME__", {
    configurable: true,
    get: (): DebugSnapshot => ({
      screen,
      mode: gameState?.mode ?? (screen === "lobby" ? lobbyState.mode : selectState.mode),
      phase: gameState?.phase ?? "menu",
      act: gameState?.act ?? 1, wave: gameState?.wave ?? 0,
      score: gameState?.score ?? 0, combo: gameState?.combo ?? 0,
      playersCount: gameState?.players.length ?? 0,
      roomCode: lobbyState.room?.code ?? null, assetsLoaded: assets.loaded,
    }),
  });

  async function hydrate(): Promise<void> {
    const [loadedAssets, healthRes, scoresRes, lanRes] = await Promise.allSettled([
      loadArtAssets(), fetchHealth(), fetchScores("all", 5), fetchLanInfo(),
    ]);
    if (loadedAssets.status === "fulfilled") assets = loadedAssets.value;
    if (healthRes.status === "fulfilled") {
      if (healthDot) healthDot.className = `status-dot ${healthRes.value.ok ? "ok" : "err"}`;
      if (healthText) healthText.textContent = healthRes.value.ok ? "ON AIR" : "OFFLINE";
    } else {
      if (healthDot) healthDot.className = "status-dot err";
      if (healthText) healthText.textContent = "OFFLINE";
    }
    if (scoresRes.status === "fulfilled") topScores = scoresRes.value;
    if (lanRes.status === "fulfilled") {
      lobbyState.lanUrl = lanRes.value.url;
      lobbyState.publicUrl = lanRes.value.publicUrl;
    }
    const inviteCode = parseJoinCodeFromSearch(window.location.search);
    if (inviteCode && screen === "title") {
      lobbyState.joinCode = inviteCode;
      screen = "lobby";
      if (!wsClient.isConnected()) wsClient.connect();
      void refreshOpenRooms();
    }
    renderUi();
  }

  let lastTime = performance.now();
  let accumulator = 0;

  const tickLoop = (now: number) => {
    const dt = Math.min((now - lastTime) / 1000, MAX_ACCUMULATOR_DT);
    lastTime = now;
    if (screen === "playing" && gameState) {
      const localId = lobbyState.room?.youId ?? gameState.players[0]?.id;
      camera = stepCamera(camera, computeCameraTarget(gameState, localId), dt);
      if (isOnlineMatch()) {
        if (modal === "none" && now - lastOnlineSendMs >= 33) {
          lastOnlineSendMs = now;
          const me = gameState.players.find((p) => p.id === lobbyState.room?.youId) ?? gameState.players[0];
          wsClient.sendInput(++onlineSeq, input.getSoloInput(me?.x ?? WORLD_WIDTH / 2, me?.y ?? WORLD_HEIGHT / 2, camera.x, camera.y));
        }
        fx.update(dt);
      } else if (modal === "none") {
        accumulator += dt;
        while (accumulator >= FIXED_DT) {
          let stepInput: PlayerInput | Record<string, PlayerInput>;
          if (gameState.mode === "local2p") {
            const { p1, p2 } = input.getLocal2PInputs(gameState.ovenMeter);
            stepInput = { [gameState.players[0]?.id ?? "p_0"]: p1, [gameState.players[1]?.id ?? "p_1"]: p2 };
          } else {
            const p0 = gameState.players[0];
            stepInput = input.getSoloInput(p0?.x ?? WORLD_WIDTH / 2, p0?.y ?? WORLD_HEIGHT / 2, camera.x, camera.y);
          }
          gameState = stepWorld(gameState, stepInput, FIXED_DT);
          fx.ingestEvents(gameState.events); audio.playEvents(gameState.events);
          accumulator -= FIXED_DT;
        }
        fx.update(dt);
        if (gameState.phase === "victory" || gameState.phase === "gameover") openEndCard(gameState);
      }
      syncMusicMood();
      if (gameState) {
        renderGameFrame(ctx, gameState, assets, fx, {
          tvFx, bigHead: gameState.chaosModifiers.includes("big_head"),
          localPlayerId: localId,
          camera,
        });
      }
    }
    window.requestAnimationFrame(tickLoop);
  };

  renderUi();
  void hydrate();
  window.requestAnimationFrame(tickLoop);
}

boot();
