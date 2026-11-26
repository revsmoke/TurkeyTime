import { CHARACTERS, CHARACTER_ORDER } from "../../shared/constants";
import type { RoomMemberInfo, RoomSummary, TurkeyCharacterId } from "../../shared/types";
import { resolveInviteUrl } from "../net/shareUrl";
import { el, makePortraitMedallion } from "./titleUi";

export interface LobbyRoomSnapshot {
  code: string;
  mode: "online" | "royale";
  started: boolean;
  youId: string;
  members: RoomMemberInfo[];
}

export interface LobbyViewState {
  connected: boolean;
  playerName: string;
  characterId: TurkeyCharacterId;
  mode: "online" | "royale";
  joinCode: string;
  lanUrl: string;
  publicUrl?: string;
  openRooms: RoomSummary[];
  room: LobbyRoomSnapshot | null;
  error: string | null;
  copied: boolean;
}

export interface LobbyCallbacks {
  onBack: () => void;
  onNameChange: (name: string) => void;
  onCharacterChange: (id: TurkeyCharacterId) => void;
  onModeChange: (mode: "online" | "royale") => void;
  onJoinCodeChange: (code: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code?: string) => void;
  onRefreshRooms: () => void;
  onToggleReady: () => void;
  onLaunchGame: () => void;
  onLeaveRoom: () => void;
  onCopyLanUrl: () => void;
}

function renderPortraitPicker(
  selected: TurkeyCharacterId,
  onPick: (id: TurkeyCharacterId) => void,
): HTMLElement {
  const row = el("div", "picker-row");
  for (const id of CHARACTER_ORDER) {
    const btn = el("button", `portrait-pick-btn${selected === id ? " active" : ""}`);
    btn.type = "button";
    btn.dataset.character = id;
    btn.append(makePortraitMedallion(id, "sm"), el("span", "", CHARACTERS[id].shortName));
    btn.addEventListener("click", () => onPick(id));
    row.appendChild(btn);
  }
  return row;
}

function renderPreRoom(root: HTMLElement, state: LobbyViewState, cb: LobbyCallbacks): void {
  const body = el("div", "lobby-body");

  // Left: Profile + Mode + Create/Join
  const left = el("div", "comic-panel lobby-col");
  left.appendChild(el("div", "char-name", "REBEL PILOT PROFILE"));

  const nameRow = el("div", "picker-row");
  const nameInput = el("input", "comic-input") as HTMLInputElement;
  nameInput.type = "text";
  nameInput.maxLength = 16;
  nameInput.placeholder = "Your Rebel Name";
  nameInput.value = state.playerName;
  nameInput.dataset.testid = "input-lobby-name";
  nameInput.addEventListener("input", () => cb.onNameChange(nameInput.value));
  nameRow.append(el("span", "stat-badge", "NAME"), nameInput);
  left.appendChild(nameRow);

  left.appendChild(renderPortraitPicker(state.characterId, cb.onCharacterChange));

  const modeRow = el("div", "picker-row");
  const raidBtn = el(
    "button",
    `pill-toggle${state.mode === "online" ? " active" : ""}`,
    "Kitchen Raid (Co-Op)",
  );
  raidBtn.type = "button";
  raidBtn.addEventListener("click", () => cb.onModeChange("online"));

  const royaleBtn = el(
    "button",
    `pill-toggle${state.mode === "royale" ? " active" : ""}`,
    "Turkey Royale (Versus)",
  );
  royaleBtn.type = "button";
  royaleBtn.addEventListener("click", () => cb.onModeChange("royale"));
  modeRow.append(raidBtn, royaleBtn);
  left.appendChild(modeRow);

  const actions = el("div", "picker-row");
  const createBtn = el("button", "comic-btn red sm", "CREATE ROOM");
  createBtn.type = "button";
  createBtn.dataset.testid = "btn-create-room";
  createBtn.disabled = !state.connected;
  createBtn.addEventListener("click", cb.onCreateRoom);

  const codeInput = el("input", "comic-input") as HTMLInputElement;
  codeInput.type = "text";
  codeInput.maxLength = 4;
  codeInput.placeholder = "CODE";
  codeInput.style.width = "88px";
  codeInput.style.textTransform = "uppercase";
  codeInput.value = state.joinCode;
  codeInput.dataset.testid = "input-join-code";
  codeInput.addEventListener("input", () => {
    codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    cb.onJoinCodeChange(codeInput.value);
  });

  const joinBtn = el("button", "comic-btn sage sm", "JOIN");
  joinBtn.type = "button";
  joinBtn.dataset.testid = "btn-join-room";
  joinBtn.disabled = !state.connected;
  joinBtn.addEventListener("click", () => cb.onJoinRoom());

  actions.append(createBtn, codeInput, joinBtn);
  left.appendChild(actions);

  if (state.error) {
    left.appendChild(el("div", "error-banner", state.error));
  }
  body.appendChild(left);

  // Right: Open Rooms List
  const right = el("div", "comic-panel lobby-col");
  const rHead = el("div", "screen-head");
  rHead.appendChild(el("div", "char-name", "OPEN KITCHEN ROOMS"));
  const refreshBtn = el("button", "comic-btn cream sm", "REFRESH");
  refreshBtn.type = "button";
  refreshBtn.addEventListener("click", cb.onRefreshRooms);
  rHead.appendChild(refreshBtn);
  right.appendChild(rHead);

  const list = el("div", "rooms-list");
  if (state.openRooms.length === 0) {
    list.appendChild(
      el("div", "char-quote", "No open rooms right now — create one and share your code!"),
    );
  } else {
    for (const rm of state.openRooms) {
      const row = el("button", "room-row");
      row.type = "button";
      row.addEventListener("click", () => cb.onJoinRoom(rm.code));
      const leftInfo = el("span", "", `${rm.code} · ${rm.hostName}`);
      const modeTag = rm.mode === "royale" ? "ROYALE" : "CO-OP";
      const rightInfo = el(
        "span",
        "stat-badge",
        `${modeTag} · ${rm.playerCount}/${rm.maxPlayers}`,
      );
      row.append(leftInfo, rightInfo);
      list.appendChild(row);
    }
  }
  right.appendChild(list);
  body.appendChild(right);

  root.appendChild(body);
}

function renderInRoom(
  root: HTMLElement,
  state: LobbyViewState,
  room: LobbyRoomSnapshot,
  cb: LobbyCallbacks,
): void {
  const body = el("div", "lobby-body");

  // Left: Room Code + LAN Share + Character Switcher + Actions
  const left = el("div", "comic-panel lobby-col");
  const codeStrip = el("div", "picker-row");
  const codeBadge = el("div", "room-code-badge", room.code);
  codeBadge.dataset.testid = "room-code-badge";
  const modeLabel = room.mode === "royale" ? "TURKEY ROYALE (VERSUS)" : "KITCHEN RAID (CO-OP)";
  codeStrip.append(codeBadge, el("span", "stat-badge", modeLabel));
  left.appendChild(codeStrip);

  const lanRow = el("div", "picker-row");
  const invite = resolveInviteUrl({
    currentOrigin: window.location.origin,
    hostname: window.location.hostname,
    lanUrl: state.lanUrl,
    publicUrl: state.publicUrl,
    roomCode: room.code,
  });
  lanRow.appendChild(el("span", "stat-badge", `${invite.label}: ${invite.url}`));
  const copyBtn = el("button", "comic-btn butter sm", state.copied ? "COPIED!" : "COPY INVITE LINK");
  copyBtn.type = "button";
  copyBtn.addEventListener("click", cb.onCopyLanUrl);
  lanRow.appendChild(copyBtn);
  left.appendChild(lanRow);

  left.appendChild(el("div", "char-desc", "Swap your Rebel Turkey before launch:"));
  left.appendChild(renderPortraitPicker(state.characterId, cb.onCharacterChange));

  const me = room.members.find((m) => m.playerId === room.youId);
  const isHost = me?.isHost ?? false;
  const isReady = me?.ready ?? false;

  const btnRow = el("div", "picker-row");
  const readyBtn = el(
    "button",
    `comic-btn ${isReady ? "sage" : "butter"} sm`,
    isReady ? "✓ READY!" : "MARK READY",
  );
  readyBtn.type = "button";
  readyBtn.dataset.testid = "btn-toggle-ready";
  readyBtn.addEventListener("click", cb.onToggleReady);
  btnRow.appendChild(readyBtn);

  if (isHost) {
    const launchBtn = el("button", "comic-btn red", "LAUNCH REBELLION!");
    launchBtn.type = "button";
    launchBtn.dataset.testid = "btn-launch-online";
    launchBtn.addEventListener("click", cb.onLaunchGame);
    btnRow.appendChild(launchBtn);
  }

  const leaveBtn = el("button", "comic-btn cream sm", "LEAVE ROOM");
  leaveBtn.type = "button";
  leaveBtn.addEventListener("click", cb.onLeaveRoom);
  btnRow.appendChild(leaveBtn);

  left.appendChild(btnRow);
  if (state.error) left.appendChild(el("div", "error-banner", state.error));
  body.appendChild(left);

  // Right: Live Squad Roster
  const right = el("div", "comic-panel lobby-col");
  right.appendChild(
    el("div", "char-name", `SQUAD ROSTER (${room.members.length}/4)`),
  );
  const roster = el("div", "roster-list");
  for (const m of room.members) {
    const row = el("div", "roster-row");
    const who = el("div", "picker-row");
    who.appendChild(makePortraitMedallion(m.characterId, "sm"));
    const displayName = m.playerId === room.youId ? `${m.name} (YOU)` : m.name;
    who.appendChild(el("span", "", displayName));
    if (m.isHost) {
      who.appendChild(el("span", "stat-badge", "👑 HOST"));
    }
    const status = el("span", "stat-badge", m.ready ? "✓ READY" : "WAITING");
    if (m.ready) status.style.background = "var(--butter-highlight)";
    row.append(who, status);
    roster.appendChild(row);
  }
  right.appendChild(roster);
  right.appendChild(
    el("div", "char-quote", "In-game Emotes: Press 1–4 to shout comic speech bubbles!"),
  );
  body.appendChild(right);

  root.appendChild(body);
}

export function renderLobbyScreen(
  container: HTMLElement,
  state: LobbyViewState,
  cb: LobbyCallbacks,
): void {
  container.replaceChildren();
  const root = el("div", "menu-screen");

  const head = el("div", "screen-head");
  const titleWrap = el("div", "picker-row");
  titleWrap.appendChild(el("h2", "comic-title screen-heading", "ONLINE MULTIPLAYER LOBBY"));
  titleWrap.appendChild(
    el("span", "stat-badge", state.connected ? "WS: CONNECTED" : "WS: CONNECTING..."),
  );
  head.appendChild(titleWrap);

  const backBtn = el("button", "comic-btn cream sm", "← TITLE");
  backBtn.type = "button";
  backBtn.addEventListener("click", cb.onBack);
  head.appendChild(backBtn);
  root.appendChild(head);

  if (state.room) {
    renderInRoom(root, state, state.room, cb);
  } else {
    renderPreRoom(root, state, cb);
  }

  container.appendChild(root);
}
