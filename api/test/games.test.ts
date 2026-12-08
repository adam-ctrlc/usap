import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Games } from "../src/chat/games/games.js";

function ticTacToe() {
  const games = new Games();
  games.invite("room", "a", "b", "tic-tac-toe");
  games.answer("room", "b", true);
  return games;
}

describe("tic-tac-toe", () => {
  it("lets the inviter start as X and enforces turns and empty squares", () => {
    const games = ticTacToe();
    const view = games.viewFor(games.get("room")!, "a");
    assert.equal(view.mySymbol, "X");
    assert.equal(view.myTurn, true);
    assert.equal(games.play("room", "b", 0), "Wait for your turn");
    assert.equal(games.play("room", "a", 0), null);
    assert.equal(games.play("room", "b", 0), "Pick an empty square");
  });

  it("detects a win and keeps score", () => {
    const games = ticTacToe();
    for (const [who, cell] of [["a", 0], ["b", 3], ["a", 1], ["b", 4], ["a", 2]] as const) games.play("room", who, cell);
    const a = games.viewFor(games.get("room")!, "a");
    const b = games.viewFor(games.get("room")!, "b");
    assert.equal(a.result, "won");
    assert.equal(b.result, "lost");
    assert.deepEqual(a.line, [0, 1, 2]);
    assert.deepEqual(a.score, { me: 1, them: 0, draws: 0 });
  });

  it("swaps who starts on a rematch", () => {
    const games = ticTacToe();
    for (const [who, cell] of [["a", 0], ["b", 3], ["a", 1], ["b", 4], ["a", 2]] as const) games.play("room", who, cell);
    assert.ok(games.again("room", "b"));
    assert.equal(games.viewFor(games.get("room")!, "b").mySymbol, "X");
    assert.equal(games.viewFor(games.get("room")!, "b").myTurn, true);
  });

  it("the bot takes a winning move", () => {
    const games = new Games();
    games.invite("room", "human", "bot", "tic-tac-toe");
    games.answer("room", "bot", true);
    for (const [who, cell] of [["human", 0], ["bot", 3], ["human", 8], ["bot", 4], ["human", 1]] as const) games.play("room", who, cell);
    // bot has 3 and 4: 5 wins (human threatens 2, but winning comes first)
    assert.equal(Games.botMove(games.get("room")!, "bot"), 5);
  });
});

describe("would you rather", () => {
  it("hides the other pick until both have picked", () => {
    const games = new Games();
    games.invite("room", "a", "b", "would-you-rather");
    games.answer("room", "b", true);
    games.play("room", "a", 1);
    assert.equal(games.viewFor(games.get("room")!, "b").theirPick, "hidden");
    games.play("room", "b", 1);
    const a = games.viewFor(games.get("room")!, "a");
    assert.equal(a.status, "over");
    assert.equal(a.theirPick, 1);
    assert.equal(a.agreed, 1);
  });

  it("closes when declined or quit", () => {
    const games = new Games();
    games.invite("room", "a", "b", "would-you-rather");
    games.answer("room", "b", false);
    assert.equal(games.get("room"), undefined);
    games.invite("room", "a", "b", "would-you-rather");
    assert.ok(games.quit("room", "a"));
    assert.equal(games.get("room"), undefined);
  });
});
