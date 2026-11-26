import { STAGE_HEIGHT, STAGE_WIDTH } from "../shared/constants";
import type { PlayerInput } from "../shared/types";

export interface StageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface EditableLike {
  tagName?: string;
  isContentEditable?: boolean;
}

export interface InputControllerOptions {
  isGameplayActive?: () => boolean;
}

export interface InputController {
  getSoloInput: (playerX: number, playerY: number, camX?: number, camY?: number) => PlayerInput;
  getLocal2PInputs: (ovenMeter?: number) => { p1: PlayerInput; p2: PlayerInput };
  setKey: (code: string, pressed: boolean) => void;
  setMousePosition: (x: number, y: number) => void;
  setMouseButton: (button: number, pressed: boolean) => void;
  clear: () => void;
  dispose: () => void;
}

export function mapClientToStage(
  clientX: number,
  clientY: number,
  rect: StageRect,
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: STAGE_WIDTH / 2, y: STAGE_HEIGHT / 2 };
  }
  const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
  return {
    x: nx * STAGE_WIDTH,
    y: ny * STAGE_HEIGHT,
  };
}

export function isEditableElement(el: EditableLike | null | undefined): boolean {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = (el.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function isTypingInInput(): boolean {
  if (typeof document === "undefined") return false;
  return isEditableElement(document.activeElement as EditableLike | null);
}

export function createInputController(
  canvas: HTMLCanvasElement | null,
  options?: InputControllerOptions,
): InputController {
  const keys = new Set<string>();
  let mouseX = STAGE_WIDTH / 2;
  let mouseY = STAGE_HEIGHT / 2;
  let mouseActive = false;
  let leftMouseDown = false;
  let rightMouseDown = false;

  const isGameActive = () => (options?.isGameplayActive ? options.isGameplayActive() : true);

  const onKeyDown = (event: KeyboardEvent) => {
    if (isTypingInInput()) return;
    if (isGameActive() && (event.code === "Space" || event.code.startsWith("Arrow"))) {
      event.preventDefault();
    }
    keys.add(event.code);
  };

  const onKeyUp = (event: KeyboardEvent) => {
    keys.delete(event.code);
  };

  const onMouseMove = (event: MouseEvent) => {
    if (!canvas) return;
    const pos = mapClientToStage(event.clientX, event.clientY, canvas.getBoundingClientRect());
    mouseX = pos.x;
    mouseY = pos.y;
    mouseActive = true;
  };

  const onMouseDown = (event: MouseEvent) => {
    if (!canvas) return;
    const pos = mapClientToStage(event.clientX, event.clientY, canvas.getBoundingClientRect());
    mouseX = pos.x;
    mouseY = pos.y;
    mouseActive = true;
    if (event.button === 0) leftMouseDown = true;
    if (event.button === 2) rightMouseDown = true;
  };

  const onMouseUp = (event: MouseEvent) => {
    if (event.button === 0) leftMouseDown = false;
    if (event.button === 2) rightMouseDown = false;
  };

  const onContextMenu = (event: MouseEvent) => {
    if (isGameActive()) {
      event.preventDefault();
    }
  };

  const onBlur = () => {
    keys.clear();
    leftMouseDown = false;
    rightMouseDown = false;
  };

  if (typeof window !== "undefined") {
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("blur", onBlur);
  }
  if (canvas) {
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("contextmenu", onContextMenu);
  }

  function getSoloInput(
    _playerX: number,
    _playerY: number,
    camX = 0,
    camY = 0,
  ): PlayerInput {
    const dx = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
    const dy = (keys.has("KeyS") ? 1 : 0) - (keys.has("KeyW") ? 1 : 0);

    const arrowX = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
    const arrowY = (keys.has("ArrowDown") ? 1 : 0) - (keys.has("ArrowUp") ? 1 : 0);
    const usingArrows = arrowX !== 0 || arrowY !== 0;
    const usingAutoAimJ = keys.has("KeyJ");

    const input: PlayerInput = {
      dx,
      dy,
      fire: leftMouseDown || usingArrows || usingAutoAimJ,
      dash: keys.has("Space") || rightMouseDown,
      fury: keys.has("KeyE"),
      turkeyTime: keys.has("KeyQ") || keys.has("ShiftLeft") || keys.has("ShiftRight"),
    };

    if (usingArrows) {
      input.aimDirX = arrowX;
      input.aimDirY = arrowY;
    } else if (!usingAutoAimJ && (mouseActive || leftMouseDown)) {
      input.aimX = mouseX + camX;
      input.aimY = mouseY + camY;
    }

    return input;
  }

  function getLocal2PInputs(ovenMeter = 0): { p1: PlayerInput; p2: PlayerInput } {
    const ttReady = ovenMeter >= 100;

    const p1Special = keys.has("KeyQ");
    const p1: PlayerInput = {
      dx: (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0),
      dy: (keys.has("KeyS") ? 1 : 0) - (keys.has("KeyW") ? 1 : 0),
      fire: keys.has("Space"),
      dash: keys.has("KeyE"),
      fury: p1Special && !ttReady,
      turkeyTime: p1Special && ttReady,
    };

    const p2Special = keys.has("Slash") || keys.has("Backspace");
    const p2: PlayerInput = {
      dx: (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0),
      dy: (keys.has("ArrowDown") ? 1 : 0) - (keys.has("ArrowUp") ? 1 : 0),
      fire: keys.has("Enter"),
      dash: keys.has("ShiftRight"),
      fury: p2Special && !ttReady,
      turkeyTime: p2Special && ttReady,
    };

    return { p1, p2 };
  }

  function setKey(code: string, pressed: boolean): void {
    if (pressed) keys.add(code);
    else keys.delete(code);
  }

  function setMousePosition(x: number, y: number): void {
    mouseX = Math.max(0, Math.min(STAGE_WIDTH, x));
    mouseY = Math.max(0, Math.min(STAGE_HEIGHT, y));
    mouseActive = true;
  }

  function setMouseButton(button: number, pressed: boolean): void {
    if (button === 0) leftMouseDown = pressed;
    if (button === 2) rightMouseDown = pressed;
    if (pressed) mouseActive = true;
  }

  function clear(): void {
    keys.clear();
    leftMouseDown = false;
    rightMouseDown = false;
  }

  function dispose(): void {
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("blur", onBlur);
    }
    if (canvas) {
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("contextmenu", onContextMenu);
    }
  }

  return {
    getSoloInput,
    getLocal2PInputs,
    setKey,
    setMousePosition,
    setMouseButton,
    clear,
    dispose,
  };
}
