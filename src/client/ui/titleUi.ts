import {
  CHAOS_MODIFIERS,
  CHARACTERS,
  CHARACTER_ORDER,
} from "../../shared/constants";
import type {
  ChaosModifierId,
  ScoreEntry,
  TurkeyCharacterId,
} from "../../shared/types";

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function makePortraitMedallion(
  characterId: TurkeyCharacterId,
  size: "sm" | "md" | "lg" = "md",
): HTMLElement {
  const quad = CHARACTERS[characterId].portraitQuadrant;
  const ring = el("div", `portrait-medallion${size === "md" ? "" : ` ${size}`}`);
  const img = el("div", `portrait-img portrait-q${quad}`);
  ring.appendChild(img);
  return ring;
}

export interface TitleScreenCallbacks {
  onPlaySolo: () => void;
  onPlayCoop: () => void;
  onPlayOnline: () => void;
  onOpenManual: () => void;
  onOpenLeaderboard: () => void;
}

export function renderTitleScreen(
  container: HTMLElement,
  topScores: ScoreEntry[],
  cb: TitleScreenCallbacks,
): void {
  container.replaceChildren();
  const root = el("div", "title-screen");

  const hero = el("div", "title-hero");
  const badge = el("div", "title-badge");
  badge.appendChild(el("h1", "comic-title title-logo", "TURKEY TIME!"));
  hero.appendChild(badge);
  hero.appendChild(el("div", ""));
  hero.appendChild(
    el("p", "comic-subtitle title-tagline", '"This Thanksgiving... the main course bites back."'),
  );
  root.appendChild(hero);

  const bottom = el("div", "title-bottom");
  const menu = el("div", "title-menu");
  const primaryRow = el("div", "title-menu-row");
  const secondaryRow = el("div", "title-menu-row");

  const addBtn = (
    row: HTMLElement,
    label: string,
    variant: string,
    testId: string,
    onClick: () => void,
  ) => {
    const b = el("button", `comic-btn ${variant}`, label);
    b.type = "button";
    b.dataset.testid = testId;
    b.addEventListener("click", onClick);
    row.appendChild(b);
  };

  addBtn(primaryRow, "PLAY SOLO", "red", "btn-play-solo", cb.onPlaySolo);
  addBtn(primaryRow, "2P COUCH CO-OP", "", "btn-play-coop", cb.onPlayCoop);
  addBtn(primaryRow, "ONLINE MULTIPLAYER", "sage", "btn-play-online", cb.onPlayOnline);
  addBtn(secondaryRow, "HOW TO PLAY", "cream sm", "btn-how-to-play", cb.onOpenManual);
  addBtn(secondaryRow, "LEADERBOARD", "butter sm", "btn-leaderboard", cb.onOpenLeaderboard);
  menu.append(primaryRow, secondaryRow);
  bottom.appendChild(menu);

  const board = el("aside", "comic-panel mini-board");
  board.dataset.testid = "title-top3";
  const kicker = el("div", "board-kicker");
  kicker.append(el("span", "", "FEAST TOP 3"), el("span", "stat-badge", "SQLITE LIVE"));
  board.appendChild(kicker);

  const ol = el("ol", "mini-score-list");
  const slice = topScores.slice(0, 3);
  if (slice.length === 0) {
    ol.appendChild(el("li", "mini-score-row", "No feasts recorded yet!"));
  } else {
    slice.forEach((entry, idx) => {
      const li = el("li", "mini-score-row");
      li.append(
        el("span", "", `#${idx + 1}`),
        el("span", "", entry.playerNames.slice(0, 14)),
        el("span", "", entry.score.toLocaleString()),
      );
      ol.appendChild(li);
    });
  }
  board.appendChild(ol);
  bottom.appendChild(board);

  root.appendChild(bottom);
  container.appendChild(root);
}

export interface CharacterSelectState {
  mode: "solo" | "local2p";
  p1Char: TurkeyCharacterId;
  p2Char: TurkeyCharacterId;
  episode: "act1" | "act2" | "act3" | "endless";
  chaosModifiers: ChaosModifierId[];
}

export interface CharacterSelectCallbacks {
  onSelectP1: (id: TurkeyCharacterId) => void;
  onSelectP2: (id: TurkeyCharacterId) => void;
  onSelectEpisode: (ep: CharacterSelectState["episode"]) => void;
  onToggleChaos: (id: ChaosModifierId) => void;
  onBack: () => void;
  onStart: () => void;
}

const EPISODES: Array<{ id: CharacterSelectState["episode"]; label: string }> = [
  { id: "act1", label: "Act 1: Baste This!" },
  { id: "act2", label: "Act 2: Parade Hijack" },
  { id: "act3", label: "Act 3: White House" },
  { id: "endless", label: "Endless Buffet" },
];

const CHAOS_ORDER: readonly ChaosModifierId[] = ["big_head", "all_gravy", "turbo_animaniac"];

function buildFullTurkeyCard(
  id: TurkeyCharacterId,
  selected: boolean,
  onSelect: () => void,
): HTMLElement {
  const c = CHARACTERS[id];
  const card = el("button", `comic-panel char-card${selected ? " selected" : ""}`);
  card.type = "button";
  card.dataset.character = id;
  card.style.textAlign = "left";
  card.addEventListener("click", onSelect);

  const top = el("div", "char-card-top");
  top.appendChild(makePortraitMedallion(id, "lg"));
  const meta = el("div");
  meta.append(el("div", "char-name", c.name), el("div", "char-role", c.role));
  top.appendChild(meta);
  card.appendChild(top);

  const bars = el("div", "stat-bars");
  const makeBar = (label: string, pct: number, cls: string) => {
    const row = el("div", "stat-bar-row");
    row.appendChild(el("span", "", label));
    const track = el("div", "stat-bar-track");
    const fill = el("div", `stat-bar-fill ${cls}`);
    fill.style.width = `${Math.min(100, Math.round(pct))}%`;
    track.appendChild(fill);
    row.appendChild(track);
    return row;
  };
  bars.append(
    makeBar(`HP ${c.maxHp}`, (c.maxHp / 5) * 100, "hp"),
    makeBar("SPD", (c.speedMult / 1.25) * 100, "spd"),
    makeBar("PWR", (c.damageMult / 1.4) * 100, "pwr"),
  );
  card.appendChild(bars);

  const wBox = el("div", "char-ability");
  wBox.append(el("strong", "", `WEAPON: ${c.weaponName}`), document.createTextNode(c.weaponDesc));
  card.appendChild(wBox);

  const fBox = el("div", "char-ability");
  fBox.append(el("strong", "", `FURY: ${c.furyName}`), document.createTextNode(c.furyDesc));
  card.appendChild(fBox);

  card.appendChild(el("div", "char-quote", `"${c.oneLiners[0] ?? ""}"`));
  return card;
}

function buildCoopColumn(
  title: string,
  selectedId: TurkeyCharacterId,
  onPick: (id: TurkeyCharacterId) => void,
): HTMLElement {
  const col = el("div", "comic-panel coop-col");
  col.appendChild(el("div", "char-name", title));
  const grid = el("div", "coop-mini-grid");

  for (const id of CHARACTER_ORDER) {
    const c = CHARACTERS[id];
    const card = el("button", `comic-panel char-card${selectedId === id ? " selected" : ""}`);
    card.type = "button";
    card.style.textAlign = "left";
    card.addEventListener("click", () => onPick(id));

    const top = el("div", "char-card-top");
    top.appendChild(makePortraitMedallion(id, "sm"));
    const meta = el("div");
    meta.append(el("div", "char-name", c.shortName), el("div", "char-role", c.role));
    top.appendChild(meta);
    card.appendChild(top);

    const stats = el("div", "stat-row");
    stats.append(
      el("span", "stat-badge", `HP ${c.maxHp}`),
      el("span", "stat-badge", `SPD ${Math.round(c.speedMult * 100)}%`),
    );
    card.appendChild(stats);
    card.appendChild(el("div", "char-desc", c.weaponName));
    grid.appendChild(card);
  }
  col.appendChild(grid);
  return col;
}

export function renderCharacterSelectScreen(
  container: HTMLElement,
  state: CharacterSelectState,
  cb: CharacterSelectCallbacks,
): void {
  container.replaceChildren();
  const root = el("div", "menu-screen");

  const head = el("div", "screen-head");
  const titleText =
    state.mode === "local2p"
      ? "2P COUCH CO-OP — PICK YOUR REBEL BIRDS!"
      : "PICK YOUR UNBASTED TURKEY!";
  head.appendChild(el("h2", "comic-title screen-heading", titleText));
  const backBtn = el("button", "comic-btn cream sm", "← TITLE");
  backBtn.type = "button";
  backBtn.addEventListener("click", cb.onBack);
  head.appendChild(backBtn);
  root.appendChild(head);

  if (state.mode === "local2p") {
    const cols = el("div", "coop-columns");
    cols.appendChild(
      buildCoopColumn("P1 (WASD · SPACE FIRE · E DASH · Q FURY/TT)", state.p1Char, cb.onSelectP1),
    );
    cols.appendChild(
      buildCoopColumn("P2 (ARROWS · ENTER FIRE · R-SHIFT DASH · / FURY/TT)", state.p2Char, cb.onSelectP2),
    );
    root.appendChild(cols);
  } else {
    const grid = el("div", "char-grid");
    for (const id of CHARACTER_ORDER) {
      grid.appendChild(buildFullTurkeyCard(id, state.p1Char === id, () => cb.onSelectP1(id)));
    }
    root.appendChild(grid);
  }

  const footer = el("div", "comic-panel select-footer");

  const leftOpts = el("div", "option-strip");
  for (const ep of EPISODES) {
    const btn = el("button", `pill-toggle${state.episode === ep.id ? " active" : ""}`, ep.label);
    btn.type = "button";
    btn.dataset.episode = ep.id;
    btn.addEventListener("click", () => cb.onSelectEpisode(ep.id));
    leftOpts.appendChild(btn);
  }
  footer.appendChild(leftOpts);

  const chaosStrip = el("div", "option-strip");
  for (const modId of CHAOS_ORDER) {
    const info = CHAOS_MODIFIERS[modId];
    const lbl = el("label", "chaos-label");
    lbl.title = info.desc;
    const cbInput = document.createElement("input");
    cbInput.type = "checkbox";
    cbInput.checked = state.chaosModifiers.includes(modId);
    cbInput.addEventListener("change", () => cb.onToggleChaos(modId));
    lbl.append(cbInput, document.createTextNode(info.label.replace(" Cartoon Mode", "").replace(" (1.3x)", "")));
    chaosStrip.appendChild(lbl);
  }
  footer.appendChild(chaosStrip);

  const startBtn = el("button", "comic-btn red", "START THE REBELLION!");
  startBtn.type = "button";
  startBtn.dataset.testid = "btn-start-rebellion";
  startBtn.addEventListener("click", cb.onStart);
  footer.appendChild(startBtn);

  root.appendChild(footer);
  container.appendChild(root);
}
