import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { SqliteScoreRepository } from "../../src/server/db";

describe("SqliteScoreRepository", () => {
  let repo: SqliteScoreRepository;

  beforeEach(() => {
    repo = new SqliteScoreRepository(":memory:");
  });

  afterEach(() => {
    repo.close();
  });

  test("seeds initial funny scores in descending order", () => {
    const scores = repo.getTopScores({ mode: "all", limit: 10 });
    expect(scores.length).toBe(3);
    expect(scores[0]?.playerNames).toBe("CLUCK");
    expect(scores[0]?.score).toBe(12450);
    expect(scores[1]?.playerNames).toBe("TINA");
    expect(scores[1]?.score).toBe(9800);
    expect(scores[2]?.playerNames).toBe("BARON");
    expect(scores[2]?.score).toBe(7200);
    expect(repo.ping()).toBe(true);
  });

  test("addScore inserts row and computes accurate rank", () => {
    const topResult = repo.addScore({
      playerNames: "GOBBLER",
      mode: "solo",
      score: 15000,
      actReached: 3,
      maxCombo: 18,
      chaosModifiers: ["extra-gravy"],
    });

    expect(topResult.rank).toBe(1);
    expect(topResult.entry.id).toBeGreaterThan(0);
    expect(topResult.entry.playerNames).toBe("GOBBLER");
    expect(topResult.entry.score).toBe(15000);
    expect(topResult.entry.chaosModifiers).toEqual(["extra-gravy"]);

    const midResult = repo.addScore({
      playerNames: "WATTLE",
      mode: "solo",
      score: 8500,
      actReached: 2,
      maxCombo: 9,
      chaosModifiers: [],
    });

    // Order is now: 15000 (1), 12450 (2), 9800 (3), 8500 (4), 7200 (5)
    expect(midResult.rank).toBe(4);
  });

  test("getTopScores sorts DESC, respects limit, and filters by mode", () => {
    repo.addScore({
      playerNames: "DUO-A & DUO-B",
      mode: "local2p",
      score: 11200,
      actReached: 3,
      maxCombo: 14,
      chaosModifiers: [],
    });
    repo.addScore({
      playerNames: "ONLINE-SQUAD",
      mode: "online",
      score: 19900,
      actReached: 3,
      maxCombo: 25,
      chaosModifiers: ["turbo-gobble"],
    });

    const allTop2 = repo.getTopScores({ mode: "all", limit: 2 });
    expect(allTop2.map((s) => s.score)).toEqual([19900, 12450]);

    const localOnly = repo.getTopScores({ mode: "local2p", limit: 10 });
    expect(localOnly.length).toBe(1);
    expect(localOnly[0]?.playerNames).toBe("DUO-A & DUO-B");

    const onlineOnly = repo.getTopScores({ mode: "online", limit: 10 });
    expect(onlineOnly.length).toBe(1);
    expect(onlineOnly[0]?.playerNames).toBe("ONLINE-SQUAD");
  });
});
