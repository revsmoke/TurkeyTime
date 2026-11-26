import {
  BOSS_QUIPS,
  POWERUP_INFO,
  getComboRank,
} from "../../shared/constants";
import type {
  GameMode,
  PowerUpKind,
  ScoreEntry,
  ScoreFilterMode,
} from "../../shared/types";
import { el } from "./titleUi";

const POWERUP_KEYS: readonly PowerUpKind[] = [
  "stuffing_bombs",
  "cranberry_gatling",
  "gravy_trap",
  "pardon_shield",
  "wishbone_boomerang",
];

export function renderHowToPlayModal(container: HTMLElement, onClose: () => void): void {
  container.replaceChildren();
  const card = el("div", "comic-panel modal-card");

  const head = el("div", "screen-head");
  head.appendChild(el("h2", "comic-title screen-heading", "COMIC FIELD MANUAL"));
  const closeBtn = el("button", "comic-btn red sm", "CLOSE (ESC)");
  closeBtn.type = "button";
  closeBtn.addEventListener("click", onClose);
  head.appendChild(closeBtn);
  card.appendChild(head);

  const grid = el("div", "manual-grid");

  const soloBox = el("div", "manual-box");
  soloBox.append(
    el("h3", "", "SOLO CONTROLS"),
    el("p", "", "Move: WASD | Aim & Fire: Mouse + Hold LMB"),
    el("p", "", "Pure KB: Arrows (8-way Shoot) or J (Smart Auto-Aim)"),
    el("p", "", "Flutter-Dash: Space or RMB (0.28s i-frames!)"),
    el("p", "", "Feather Fury: E | TURKEY TIME!: Q or Shift"),
  );
  grid.appendChild(soloBox);

  const coopBox = el("div", "manual-box");
  coopBox.append(
    el("h3", "", "2P COUCH CO-OP (1 KEYBOARD)"),
    el("p", "", "P1: WASD Move · Space Fire · E Dash · Q Fury / TT"),
    el("p", "", "P2: Arrows Move · Enter Fire · R-Shift Dash · / or Backspace Fury / TT"),
    el("p", "", "Bump a downed partner's Gravy Pot for 1.5s to pop them back in!"),
  );
  grid.appendChild(coopBox);

  const ttBox = el("div", "manual-box");
  ttBox.append(
    el("h3", "", "TURKEY TIME! & ONLINE EMOTES"),
    el("p", "", "Graze shots while dashing for CLOSE SHAVE! (+15% Oven Meter)."),
    el("p", "", "At 100%, trigger TURKEY TIME! (6s) to stuff Chefs into roasting pans for +1,000 TABLES TURNED!"),
    el("p", "", "Online Emotes: 1 GOBBLE! · 2 BASTE THIS! · 3 NEED REVIVE! · 4 TABLES TURNED!"),
  );
  grid.appendChild(ttBox);

  const puBox = el("div", "manual-box");
  puBox.appendChild(el("h3", "", "ABSURD POWER-UPS"));
  for (const key of POWERUP_KEYS) {
    const info = POWERUP_INFO[key];
    puBox.appendChild(el("p", "", `• ${info.label}`));
  }
  grid.appendChild(puBox);

  card.appendChild(grid);
  container.appendChild(card);
}

export interface LeaderboardModalState {
  filter: ScoreFilterMode;
  scores: ScoreEntry[];
  loading: boolean;
}

export function renderLeaderboardModal(
  container: HTMLElement,
  state: LeaderboardModalState,
  onFilterChange: (mode: ScoreFilterMode) => void,
  onClose: () => void,
): void {
  container.replaceChildren();
  const card = el("div", "comic-panel modal-card");

  const head = el("div", "screen-head");
  head.appendChild(el("h2", "comic-title screen-heading", "FEAST LEADERBOARD"));
  const closeBtn = el("button", "comic-btn red sm", "CLOSE (ESC)");
  closeBtn.type = "button";
  closeBtn.addEventListener("click", onClose);
  head.appendChild(closeBtn);
  card.appendChild(head);

  const tabs = el("div", "picker-row");
  const filters: Array<{ id: ScoreFilterMode; label: string }> = [
    { id: "all", label: "ALL" },
    { id: "solo", label: "SOLO" },
    { id: "local2p", label: "2P CO-OP" },
    { id: "online", label: "ONLINE" },
  ];
  for (const f of filters) {
    const btn = el("button", `pill-toggle${state.filter === f.id ? " active" : ""}`, f.label);
    btn.type = "button";
    btn.dataset.filter = f.id;
    btn.addEventListener("click", () => onFilterChange(f.id));
    tabs.appendChild(btn);
  }
  card.appendChild(tabs);

  const list = el("div", "roster-list");
  if (state.loading) {
    list.appendChild(el("div", "char-quote", "Fetching live SQLite Feast records..."));
  } else if (state.scores.length === 0) {
    list.appendChild(el("div", "char-quote", "No scores recorded for this mode yet!"));
  } else {
    state.scores.forEach((s, idx) => {
      const row = el("div", "roster-row");
      const left = el("div", "picker-row");
      left.append(
        el("span", "stat-badge", `#${idx + 1}`),
        el("span", "", s.playerNames),
        el("span", "stat-badge", s.mode.toUpperCase()),
      );
      const right = el("div", "picker-row");
      right.append(
        el("span", "stat-badge", `ACT ${s.actReached}`),
        el("span", "stat-badge", `x${s.maxCombo}`),
        el("span", "", s.score.toLocaleString()),
      );
      row.append(left, right);
      list.appendChild(row);
    });
  }
  card.appendChild(list);
  container.appendChild(card);
}

export interface PauseModalCallbacks {
  onResume: () => void;
  onToggleSound: () => void;
  onToggleTvFx: () => void;
  onBackToTitle: () => void;
}

export function renderPauseModal(
  container: HTMLElement,
  muted: boolean,
  tvFx: boolean,
  cb: PauseModalCallbacks,
): void {
  container.replaceChildren();
  const card = el("div", "comic-panel modal-card");
  card.style.maxWidth = "460px";
  card.style.textAlign = "center";

  card.appendChild(el("h2", "comic-title screen-heading", "COMMERCIAL BREAK!"));
  card.appendChild(
    el("p", "char-quote", "WASD Move · LMB/Arrows/J Fire · Space/RMB Dash · E Fury · Q/Shift TURKEY TIME!"),
  );

  const btns = el("div", "roster-list");
  const add = (text: string, cls: string, fn: () => void) => {
    const b = el("button", `comic-btn ${cls}`, text);
    b.type = "button";
    b.addEventListener("click", fn);
    btns.appendChild(b);
  };

  add("RESUME BROADCAST (ESC)", "red", cb.onResume);
  add(`SOUND: ${muted ? "OFF" : "ON"} (M)`, "butter sm", cb.onToggleSound);
  add(`TV FX: ${tvFx ? "ON" : "OFF"} (T)`, "cream sm", cb.onToggleTvFx);
  add("BACK TO TITLE", "sage sm", cb.onBackToTitle);

  card.appendChild(btns);
  container.appendChild(card);
}

export interface EndCardState {
  victory: boolean;
  mode: GameMode;
  score: number;
  actReached: number;
  maxCombo: number;
  playerName: string;
  submitting: boolean;
  submittedRank: number | null;
  submitError: string | null;
}

export interface EndCardCallbacks {
  onNameChange: (name: string) => void;
  onSubmitScore: () => void;
  onPlayAgain: () => void;
  onBackToTitle: () => void;
}

export function renderEndCardScreen(
  container: HTMLElement,
  state: EndCardState,
  cb: EndCardCallbacks,
): void {
  container.replaceChildren();
  const root = el("div", "end-screen");
  const card = el("div", "comic-panel end-card");

  const stamp = el("div", "rubber-stamp", state.victory ? "SERVED!" : "BASTED!");
  card.appendChild(stamp);

  card.appendChild(
    el(
      "h2",
      "comic-title title-logo",
      state.victory ? "THAT'S ALL, FOWLS!" : "SERVED!",
    ),
  );

  if (state.victory) {
    const gag = el("div", "carvsey-gag");
    const bossRing = el("div", "portrait-medallion sm");
    bossRing.appendChild(el("div", "portrait-boss-chef"));
    gag.append(bossRing, el("span", "", `Chef Carvsey: "${BOSS_QUIPS.defeat}"`));
    card.appendChild(gag);
  } else {
    card.appendChild(
      el("p", "comic-subtitle", "The kitchen claimed this round — flip the table again!"),
    );
  }

  const rank = getComboRank(state.maxCombo);
  const stats = el("div", "stats-strip");
  const addStat = (label: string, val: string) => {
    const box = el("div", "stat-card");
    box.append(el("span", "char-role", label), el("strong", "", val));
    stats.appendChild(box);
  };
  addStat("FEAST SCORE", state.score.toLocaleString());
  addStat("ACT REACHED", `ACT ${state.actReached}`);
  addStat("MAX COMBO", `x${state.maxCombo} ${rank.label}`);
  card.appendChild(stats);

  if (state.submittedRank !== null) {
    const badge = el(
      "div",
      "comic-btn butter sm",
      `SAVED TO FEAST LEADERBOARD! RANK #${state.submittedRank}`,
    );
    badge.dataset.testid = "submitted-rank-badge";
    card.appendChild(badge);
  } else {
    const form = el("div", "picker-row");
    const input = el("input", "comic-input") as HTMLInputElement;
    input.type = "text";
    input.maxLength = 18;
    input.placeholder = "Arcade Name (e.g. CLUCK)";
    input.value = state.playerName;
    input.dataset.testid = "input-score-name";
    input.addEventListener("input", () => cb.onNameChange(input.value));

    const submitBtn = el(
      "button",
      "comic-btn sage sm",
      state.submitting ? "SAVING..." : "SUBMIT SCORE",
    );
    submitBtn.type = "button";
    submitBtn.disabled = state.submitting;
    submitBtn.dataset.testid = "btn-submit-score";
    submitBtn.addEventListener("click", cb.onSubmitScore);

    form.append(input, submitBtn);
    card.appendChild(form);
  }

  if (state.submitError) {
    card.appendChild(el("div", "error-banner", state.submitError));
  }

  const actions = el("div", "picker-row");
  const againBtn = el("button", "comic-btn red", "PLAY AGAIN");
  againBtn.type = "button";
  againBtn.dataset.testid = "btn-play-again";
  againBtn.addEventListener("click", cb.onPlayAgain);

  const titleBtn = el("button", "comic-btn cream", "TITLE SCREEN");
  titleBtn.type = "button";
  titleBtn.dataset.testid = "btn-end-title";
  titleBtn.addEventListener("click", cb.onBackToTitle);

  actions.append(againBtn, titleBtn);
  card.appendChild(actions);

  root.appendChild(card);
  container.appendChild(root);
}
