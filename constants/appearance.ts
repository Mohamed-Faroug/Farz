import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { useColorScheme } from "react-native";
import { Colors } from "./Colors";

export type AppearancePreference = "system" | "light" | "dark";
const key = "@farz/appearance";
let preference: AppearancePreference = "dark";
const listeners = new Set<() => void>();
function update(value: AppearancePreference) {
  preference = value;
  listeners.forEach(listener => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export async function restoreAppearance() {
  const saved = await AsyncStorage.getItem(key);
  if (saved === "light" || saved === "system" || saved === "dark") update(saved);
}
export async function selectAppearance(value: AppearancePreference) {
  await AsyncStorage.setItem(key,value);
  update(value);
}
const dark = {...Colors.dark, accent:Colors.review.mint};
const light = {...Colors.light, background:"#F8F4E8", surface:"#FFFDF6", text:"#193F35",
  textSecondary:"#50615B", accent:"#216449"};
export function useAppearance() {
  const system = useColorScheme();
  const choice = useSyncExternalStore(subscribe,()=>preference,()=>preference);
  const isLight = choice === "light" || (choice === "system" && system === "light");
  return { preference:choice, isLight, palette:isLight ? light : dark };
}
export function themedStyles<T>(create: (palette:typeof dark) => T) {
  const variants = {light:create(light),dark:create(dark)};
  return function useStyles() {
    return variants[useAppearance().isLight ? "light" : "dark"];
  };
}
