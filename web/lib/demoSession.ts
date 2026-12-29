"use client";

import { useSyncExternalStore } from "react";

// The demo sign-in: one shared demo customer, kept for this browser session only. No credentials anywhere.
const KEY = "perfora_demo_session";
const CHANGED = "perfora:session-changed";

function read(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "demo-customer";
  } catch {
    return memory;
  }
}
let memory = false;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

export function setDemoSession(signedIn: boolean) {
  memory = signedIn;
  try {
    if (signedIn) sessionStorage.setItem(KEY, "demo-customer");
    else sessionStorage.removeItem(KEY);
  } catch {
    // storage blocked: kept in memory for this page
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function useDemoSession(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
