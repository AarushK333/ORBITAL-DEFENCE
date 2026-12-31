let port = null;
let writer = null;
let lastSentState = null;

export function isWebSerialSupported() {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

export async function connectSerialAlert() {
  if (!isWebSerialSupported()) {
    throw new Error("Web Serial is not supported in this browser. Use Chrome or Edge.");
  }

  port = await navigator.serial.requestPort();
  await port.open({ baudRate: 115200 });
  writer = port.writable.getWriter();
  lastSentState = null;
}

export async function syncHighRiskHardware(isHighRisk, muted = false) {
  const shouldTrigger = Boolean(isHighRisk) && !muted;
  if (!writer || lastSentState === shouldTrigger) return;

  const command = shouldTrigger ? "ALERT:ON\n" : "ALERT:OFF\n";
  await writer.write(new TextEncoder().encode(command));
  lastSentState = shouldTrigger;
}