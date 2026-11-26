import { describe, expect, it } from "bun:test";
import {
  createInputController,
  isEditableElement,
  mapClientToStage,
} from "../../src/client/input";

describe("input helpers & controller", () => {
  it("maps client pointer coordinates into 1280x720 virtual stage space", () => {
    const rect = { left: 100, top: 50, width: 640, height: 360 };
    expect(mapClientToStage(100, 50, rect)).toEqual({ x: 0, y: 0 });
    expect(mapClientToStage(420, 230, rect)).toEqual({ x: 640, y: 360 });
    expect(mapClientToStage(800, 500, rect)).toEqual({ x: 1280, y: 720 });
  });

  it("detects editable elements so typing in inputs is never hijacked", () => {
    expect(isEditableElement(null)).toBe(false);
    expect(isEditableElement({ tagName: "DIV", isContentEditable: false })).toBe(false);
    expect(isEditableElement({ tagName: "INPUT", isContentEditable: false })).toBe(true);
    expect(isEditableElement({ tagName: "TEXTAREA", isContentEditable: false })).toBe(true);
    expect(isEditableElement({ tagName: "SELECT", isContentEditable: false })).toBe(true);
    expect(isEditableElement({ tagName: "DIV", isContentEditable: true })).toBe(true);
  });

  it("reads Solo Mouse + KB input (WASD, Mouse aim + LMB fire, Space/RMB dash, E fury, Q/Shift Turkey Time)", () => {
    const input = createInputController(null);
    input.setKey("KeyW", true);
    input.setKey("KeyD", true);
    input.setMousePosition(900, 300);
    input.setMouseButton(0, true);
    input.setKey("Space", true);
    input.setKey("KeyE", true);
    input.setKey("KeyQ", true);

    const solo = input.getSoloInput(400, 360);
    expect(solo.dx).toBe(1);
    expect(solo.dy).toBe(-1);
    expect(solo.aimX).toBe(900);
    expect(solo.aimY).toBe(300);
    expect(solo.fire).toBe(true);
    expect(solo.dash).toBe(true);
    expect(solo.fury).toBe(true);
    expect(solo.turkeyTime).toBe(true);

    // RMB also triggers dash, ShiftLeft triggers Turkey Time
    input.clear();
    input.setMouseButton(2, true);
    input.setKey("ShiftLeft", true);
    const solo2 = input.getSoloInput(400, 360);
    expect(solo2.dash).toBe(true);
    expect(solo2.turkeyTime).toBe(true);
    expect(solo2.fire).toBe(false);
  });

  it("supports Solo Pure KB Arrow 8-way aim+fire and J smart auto-aim fire", () => {
    const input = createInputController(null);
    input.setKey("ArrowUp", true);
    input.setKey("ArrowLeft", true);

    const arrowShot = input.getSoloInput(640, 360);
    expect(arrowShot.fire).toBe(true);
    expect(arrowShot.aimDirX).toBe(-1);
    expect(arrowShot.aimDirY).toBe(-1);
    expect(arrowShot.aimX).toBeUndefined();

    input.clear();
    input.setMousePosition(100, 100);
    input.setKey("KeyJ", true);
    const jShot = input.getSoloInput(640, 360);
    expect(jShot.fire).toBe(true);
    // J smart auto-aim omits mouse aimX/aimY so engine smart-aims enemies
    expect(jShot.aimX).toBeUndefined();
    expect(jShot.aimY).toBeUndefined();
  });

  it("maps Local 2P P1 & P2 controls and switches Q / Slash between Fury and Turkey Time based on ovenMeter", () => {
    const input = createInputController(null);
    // P1: WASD move, Space fire, E dash, Q fury/TT
    input.setKey("KeyA", true);
    input.setKey("KeyS", true);
    input.setKey("Space", true);
    input.setKey("KeyE", true);
    input.setKey("KeyQ", true);

    // P2: Arrows move, Enter fire, ShiftRight dash, Slash/Backspace fury/TT
    input.setKey("ArrowRight", true);
    input.setKey("Enter", true);
    input.setKey("ShiftRight", true);
    input.setKey("Slash", true);

    const lowMeter = input.getLocal2PInputs(65);
    expect(lowMeter.p1).toMatchObject({
      dx: -1,
      dy: 1,
      fire: true,
      dash: true,
      fury: true,
      turkeyTime: false,
    });
    expect(lowMeter.p2).toMatchObject({
      dx: 1,
      dy: 0,
      fire: true,
      dash: true,
      fury: true,
      turkeyTime: false,
    });

    // At ovenMeter >= 100, Q and Backspace trigger TURKEY TIME instead of Fury
    input.setKey("Slash", false);
    input.setKey("Backspace", true);
    const fullMeter = input.getLocal2PInputs(100);
    expect(fullMeter.p1.turkeyTime).toBe(true);
    expect(fullMeter.p1.fury).toBe(false);
    expect(fullMeter.p2.turkeyTime).toBe(true);
    expect(fullMeter.p2.fury).toBe(false);
  });
});
