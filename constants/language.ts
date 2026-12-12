import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
export type Language = "ar" | "en";
const storageKey = "@farz/language";
let current: Language = "ar";
const listeners = new Set<() => void>();
export const language = () => current;
export const localized = (arabic: string, english: string) => current === "ar" ? arabic : english;
function apply(value: Language) {
  current = value;
  listeners.forEach(listener => listener());
}
export async function restoreLanguage() {
  const saved = await AsyncStorage.getItem(storageKey);
  apply(saved === "en" ? "en" : "ar");
}
export async function selectLanguage(value: Language) {
  await AsyncStorage.setItem(storageKey,value);
  apply(value);
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function useLanguage() {
  return useSyncExternalStore(subscribe,language,language);
}
