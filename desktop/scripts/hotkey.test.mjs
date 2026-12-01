import assert from "node:assert/strict";
import * as moduleApi from "node:module";
import { test } from "node:test";

// Stub ./platform so hotkey.ts can be imported directly in Node; every test
// passes the platform explicitly instead.
const platformStubUrl = "data:text/javascript,export const isWindows = false;";
if (typeof moduleApi.registerHooks === "function") {
  moduleApi.registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "./platform") {
        return { shortCircuit: true, url: platformStubUrl };
      }
      return nextResolve(specifier, context);
    },
  });
} else {
  const stubLoader = `
  export function resolve(specifier, context, nextResolve) {
    if (specifier === "./platform") {
      return { shortCircuit: true, url: ${JSON.stringify(platformStubUrl)} };
    }
    return nextResolve(specifier, context);
  }
  `;
  moduleApi.register(`data:text/javascript,${encodeURIComponent(stubLoader)}`);
}

const { formatHotkey, hotkeyKeycaps } = await import("../src/lib/hotkey.ts");

const MAC = false;
const WINDOWS = true;

test("punctuation keys show the character on the key, not their code name", () => {
  const keys = {
    Minus: "-",
    Equal: "=",
    BracketLeft: "[",
    BracketRight: "]",
    Backslash: "\\",
    Semicolon: ";",
    Quote: "'",
    Backquote: "`",
    Comma: ",",
    Period: ".",
    Slash: "/",
  };
  for (const [code, label] of Object.entries(keys)) {
    assert.equal(formatHotkey(`Meta+Shift+${code}`, MAC), `⌘⇧${label}`, code);
    assert.equal(formatHotkey(`Ctrl+Shift+${code}`, WINDOWS), `Ctrl+Shift+${label}`, code);
    assert.deepEqual(hotkeyKeycaps(`Meta+${code}`, MAC), ["⌘", label], code);
  }
});

test("letters, digits and other keys keep their labels", () => {
  assert.equal(formatHotkey("Meta+Shift+Digit2", MAC), "⌘⇧2");
  assert.deepEqual(hotkeyKeycaps("Meta+Alt+KeyR", MAC), ["⌘", "⌥", "R"]);
  assert.equal(formatHotkey("Control+Shift+KeyV", WINDOWS), "Ctrl+Shift+V");
  assert.equal(formatHotkey("Ctrl+F5", WINDOWS), "Ctrl+F5");
  assert.equal(formatHotkey("Ctrl+Shift+ArrowUp", WINDOWS), "Ctrl+Shift+↑");
  assert.equal(formatHotkey("Ctrl+NumpadSubtract", WINDOWS), "Ctrl+Num -");
  assert.equal(formatHotkey("Meta+Space", MAC), "⌘Space");
});

test("an empty hotkey has no keycaps", () => {
  assert.deepEqual(hotkeyKeycaps("", MAC), []);
  assert.equal(formatHotkey("", WINDOWS), "");
});
