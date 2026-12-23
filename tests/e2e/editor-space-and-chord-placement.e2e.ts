// Generated from tests/e2e/specs/editor-space-and-chord-placement.json (spec 4ff4172d661544f9). Edit the spec, not this file.
import { test } from "@e2e-dev/web";
import type { Locator, Screen } from "e2e";
import { expect } from "e2e";

/** Steps this flow's recording found already done; strict replay skips them, as they have nothing to replay. */
const skippedSteps: readonly number[] = JSON.parse(process.env.CAFFEINE_E2E_SKIP_STEPS ?? "[]");

const recording = process.env.CAFFEINE_E2E_MODE === "record" || process.env.CAFFEINE_E2E_MODE === "heal";

/** Whether `holds` turns true within the assertion timeout. */
async function eventually(holds: () => Promise<boolean>): Promise<boolean> {
  const deadline = Date.now() + 5000;
  for (;;) {
    if (await holds()) return true;
    if (Date.now() >= deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

function flowChecks() {
  let failed = 0;
  return {
    /** Spec check `index`: a failure fails a strict replay at once and is kept otherwise. */
    async check(index: number, verify: () => Promise<void>, holds: () => Promise<boolean>): Promise<void> {
      if (!recording) return verify();
      if (failed === 0) {
        try {
          return await verify();
        } catch (error) {
          if ((error as { code?: unknown }).code !== "ASSERTION_FAILED") throw error;
        }
      } else if (await eventually(holds)) {
        return;
      }
      failed += 1;
      expect.soft(false, `check ${String(index)}`).toBe(true);
    },
  };
}

/** `text` as a case-insensitive pattern in which each run of spaces also matches none. */
function spacedText(text: string): RegExp {
  const words = text.trim().split(/\s+/).map((word) => word.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"));
  return new RegExp(words.join("\\s*"), "i");
}

/** Words the screen shows: visible text, the placeholder of an input that shows it, or a field that holds it right after the step that typed it. */
async function shownText(screen: Screen, text: string, typed = false, pattern?: RegExp): Promise<Locator> {
  const asText = screen.getByText(pattern ?? spacedText(text), { visible: true }).first();
  const field = pattern === undefined ? { exact: false, visible: true } : { exact: true, visible: true };
  const asPlaceholder = screen.getByPlaceholder(text, field).first();
  const asValue = screen.getByDisplayValue(text, field).first();
  for (let waited = 0; waited < 5000; waited += 250) {
    if (await asText.isVisible()) return asText;
    if (await asPlaceholder.isVisible()) return asPlaceholder;
    if (typed && (await asValue.isVisible())) return asValue;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return asText;
}

/** A control by its name as a button or a link: a link styled as a button (`<Button asChild><Link>`) is either. */
async function shownControl(screen: Screen, name: string): Promise<Locator> {
  const asButton = screen.getByRole("button", name, { exact: false }).first();
  const asLink = screen.getByRole("link", name, { exact: false }).first();
  for (let waited = 0; waited < 5000; waited += 250) {
    if (await asButton.isVisible()) return asButton;
    if (await asLink.isVisible()) return asLink;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return asButton;
}

const SIGN_IN_CONTROL_WAIT_MS = 15000;
const SIGN_IN_CONTROL_GRACE_MS = 1500;
const SIGN_IN_CONTROL_POLL_MS = 250;

function signInControlSettled(state, elapsed, sawGate) {
  if (state.ready || elapsed >= SIGN_IN_CONTROL_WAIT_MS) return true;
  if (!state.gate && !state.blank && (sawGate || elapsed >= SIGN_IN_CONTROL_GRACE_MS)) return true;
  return false;
}

/** Waits until a sign-in or sign-out control is visible, or the page has settled without the auth loading gate. */
async function waitForSignInControl(browser) {
  const started = Date.now();
  let sawGate = false;
  for (;;) {
    const state = await browser.evaluate("(() => {\n  const text = document.body?.innerText ?? \"\";\n  const nameOf = (element) => (element.getAttribute(\"aria-label\") || element.innerText || \"\").replace(/\\s+/gu, \" \").trim();\n  const visible = (element) => {\n    const rect = element.getBoundingClientRect();\n    const style = getComputedStyle(element);\n    return rect.width > 0 && rect.height > 0 && style.visibility !== \"hidden\" && style.display !== \"none\";\n  };\n  const controls = [...document.querySelectorAll(\"button, [role=button], a[href]\")].filter(visible);\n  const disabled = (element) => element.disabled || element.getAttribute(\"aria-disabled\") === \"true\";\n  const gateText = /\\b(?:signing|logging) in\\b|\\bloading (?:your session|sign-?in)\\b/iu.test(text);\n  const loadingName = /^(?:loading(?:\\.{3}|\\u2026)?|signing in|logging in|loading sign-?in)\\b/iu;\n  const loadingControl = controls.some((element) => disabled(element) && loadingName.test(nameOf(element)));\n  const readyName = /\\b(?:sign|log)[\\s-]?(?:in|out)\\b|\\binternet identity\\b/iu;\n  const busyName = /\\bloading\\b|\\b(?:signing|logging) in\\b/iu;\n  const ready = controls.some((element) => {\n    const name = nameOf(element);\n    return !disabled(element) && readyName.test(name) && !busyName.test(name);\n  });\n  return { gate: gateText || loadingControl, ready, blank: text.trim() === \"\" };\n})()");
    if (state.gate) sawGate = true;
    if (signInControlSettled(state, Date.now() - started, sawGate)) return;
    await new Promise((resolve) => setTimeout(resolve, SIGN_IN_CONTROL_POLL_MS));
  }
}

test("editor-space-and-chord-placement", async ({ app, agent, screen, browser }) => {
  const flow = flowChecks();
  await app.open("/");

  if (!skippedSteps.includes(0)) {
    await waitForSignInControl(browser);
    await agent.act("Sign in\nDo not do the next step yet: Press New Song");
  }
  await flow.check(0, async () => { await expect(await shownText(screen, "Repertoire Desk")).toBeVisible({ timeout: 15000 }); }, async () => (await shownText(screen, "Repertoire Desk")).isVisible());

  if (!skippedSteps.includes(1)) await agent.act("Press New Song\nDo not do the next step yet: Add a song titled Draft Space Test with the lyrics line Hello world and press Create Song", { maxModelCalls: 20 });
  await flow.check(1, async () => { await expect(await shownText(screen, "Lyrics & Chords")).toBeVisible(); }, async () => (await shownText(screen, "Lyrics & Chords")).isVisible());

  if (!skippedSteps.includes(2)) await agent.act("Add a song titled Draft Space Test with the lyrics line Hello world and press Create Song\nDo not do the next step yet: Press Place chord", { maxModelCalls: 20 });
  await flow.check(2, async () => { await expect(await shownText(screen, "Draft Space Test", true)).toBeVisible(); }, async () => (await shownText(screen, "Draft Space Test", true)).isVisible());

  if (!skippedSteps.includes(3)) await agent.act("Press Place chord\nDo not do the next step yet: Type G into the Chord field and press Place", { maxModelCalls: 20 });
  await flow.check(3, async () => { await expect(await shownText(screen, "Chord", true)).toBeVisible(); }, async () => (await shownText(screen, "Chord", true)).isVisible());
  await flow.check(4, async () => { await expect(screen.getByText(spacedText("C, Am, G7"), { exact: false, visible: true })).toHaveCount(0); }, async () => (await screen.getByText(spacedText("C, Am, G7"), { exact: false, visible: true }).count()) === 0);

  if (!skippedSteps.includes(4)) await agent.act("Type G into the Chord field and press Place\nDo not do the next step yet: Press Save", { maxModelCalls: 20 });
  await flow.check(5, async () => { await expect(await shownControl(screen, "Chord G")).toBeVisible(); }, async () => (await shownControl(screen, "Chord G")).isVisible());

  if (!skippedSteps.includes(5)) await agent.act("Press Save\nDo not do the next step yet: Press Enter in the Lyrics field to add a second line", { maxModelCalls: 20 });
  await flow.check(6, async () => { await expect(await shownText(screen, "Song saved.")).toBeVisible(); }, async () => (await shownText(screen, "Song saved.")).isVisible());

  if (!skippedSteps.includes(6)) await agent.act("Press Enter in the Lyrics field to add a second line\nDo not do the next step yet: Press Enter in the Lyrics field to add a third line", { maxModelCalls: 20 });
  await flow.check(7, async () => { await expect(await shownText(screen, "Hello world")).toBeVisible(); }, async () => (await shownText(screen, "Hello world")).isVisible());

  if (!skippedSteps.includes(7)) await agent.act("Press Enter in the Lyrics field to add a third line\nDo not do the next step yet: Press Backspace in the Lyrics field to remove the third line", { maxModelCalls: 20 });
  await flow.check(8, async () => { await expect(await shownText(screen, "Hello world")).toBeVisible(); }, async () => (await shownText(screen, "Hello world")).isVisible());

  if (!skippedSteps.includes(8)) await agent.act("Press Backspace in the Lyrics field to remove the third line\nDo not do the next step yet: Press Backspace in the Lyrics field to remove the second line", { maxModelCalls: 20 });
  await flow.check(9, async () => { await expect(await shownText(screen, "Hello world")).toBeVisible(); }, async () => (await shownText(screen, "Hello world")).isVisible());

  if (!skippedSteps.includes(9)) await agent.act("Press Backspace in the Lyrics field to remove the second line\nDo not do the next step yet: Open the song Draft Space Test", { maxModelCalls: 20 });
  await flow.check(10, async () => { await expect(await shownText(screen, "Hello world")).toBeVisible(); }, async () => (await shownText(screen, "Hello world")).isVisible());

  await browser.reload();
  await flow.check(11, async () => { await expect(await shownText(screen, "Repertoire Desk")).toBeVisible(); }, async () => (await shownText(screen, "Repertoire Desk")).isVisible());

  if (!skippedSteps.includes(11)) await agent.act("Open the song Draft Space Test", { maxModelCalls: 20 });
  await flow.check(12, async () => { await expect(await shownText(screen, "Hello world")).toBeVisible(); }, async () => (await shownText(screen, "Hello world")).isVisible());
  await flow.check(13, async () => { await expect(await shownControl(screen, "Chord G")).toBeVisible(); }, async () => (await shownControl(screen, "Chord G")).isVisible());
});
