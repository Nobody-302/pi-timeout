// node --test test/timeout.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

process.env.PI_BASH_DEFAULT_TIMEOUT_S = "42";
const { default: extension } = await import("../src/index.ts");
function load(tools = []) {
  const on = {};
  extension({ on: (e, f) => (on[e] = f), getAllTools: () => tools.map((name) => ({ name })), getActiveTools: () => tools });
  const call = (toolName, input, toolCallId = "1") => { on.tool_call({ toolName, input, toolCallId }); return input.timeout; };
  const result = (text, isError = true, toolCallId = "1") => on.tool_result({ toolName: "bash", toolCallId, isError, content: [{ type: "text", text }] });
  return { call, result };
}
test("only calls without their own timeout get the limit", () => {
  const { call } = load();
  assert.equal(call("bash", { command: "x" }), 42);
  assert.equal(call("powershell", { command: "x" }), 42);
  assert.equal(call("bash", { command: "x", timeout: 5 }), 5);
  assert.equal(call("read", { path: "x" }), undefined);
});
test("with pi-background, bash is left to it", () => {
  const { call } = load(["bg_run"]);
  assert.equal(call("bash", { command: "x" }), undefined);
  assert.equal(call("powershell", { command: "x" }), 42);
});
test("only a timeout from this limit is explained", () => {
  const { call, result } = load(["bg_run"]);
  call("powershell", { command: "x" });
  assert.match(result("Command timed out after 42 seconds").content[1].text, /default 42s limit.*bg_run/);
  assert.equal(result("Command timed out after 42 seconds"), undefined);
  call("powershell", { command: "x" }, "2");
  assert.equal(result("some other error", true, "2"), undefined);
});
