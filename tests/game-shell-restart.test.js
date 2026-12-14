import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { act, create } from "react-test-renderer";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

test("GameShell starts a fresh Guess the Number round on Play Again and Restart", async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
    ssr: { noExternal: ["styled-components"] },
  });
  t.after(() => server.close());
  const { default: GameShell, useGameShell } = await server.ssrLoadModule(
    "/src/components/GameShell/GameShell.jsx",
  );
  const { default: GuessNumber } = await server.ssrLoadModule("/src/games/GuessNumber/index.jsx");

  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  globalThis.HTMLElement = class {};
  let tree;
  t.after(() => {
    act(() => tree?.unmount());
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.HTMLElement;
  });

  let shell;
  function Game() {
    shell = useGameShell();
    return createElement(GuessNumber);
  }
  act(() => {
    tree = create(createElement(MemoryRouter, null,
      createElement(GameShell, { title: "Guess the Number" }, createElement(Game))));
  });
  const button = (text) => tree.root.findAllByType("button").find(
    (node) => node.children.join("").startsWith(text));
  const input = () => tree.root.findByProps({ id: "guess-input" });
  const assertFresh = () => {
    assert.ok(button("Easy"), "the game should return to difficulty selection");
    assert.equal(shell.score, 0);
    assert.equal(shell.gameOver, false);
    assert.equal(shell.paused, false);
  };

  const random = t.mock.method(Math, "random", () => 0);
  act(() => button("Easy").props.onClick());
  random.mock.restore();
  act(() => input().props.onChange({ target: { value: "1" } }));
  act(() => button("Guess").props.onClick());
  assert.equal(shell.gameOver, true);
  assert.equal(shell.score, 900);
  act(() => button("Play Again").props.onClick());
  assertFresh();

  act(() => button("Medium").props.onClick());
  act(() => input().props.onChange({ target: { value: "12" } }));
  act(() => tree.root.findByProps({ "aria-label": "Restart game" }).props.onClick());
  assertFresh();
});
