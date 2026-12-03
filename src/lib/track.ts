/** Tells the server that something happened, for the usage counts. Never throws, never waits. */
export function track(kind: "squash" | "story_done" | "share" | "save" | "copy" | "link", username: string, year?: number, detail?: string) {
  try {
    const body = JSON.stringify({ kind, username, year, detail });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/event", new Blob([body], { type: "application/json" }));
    else fetch("/api/event", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => undefined);
  } catch {
    // counting is never worth an error
  }
}
