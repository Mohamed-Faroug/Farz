import { language } from "@/constants/language";

export function formatBytes(bytes: number): string {
  const arabic = language() === "ar";
  const units = arabic ? ["بايت","ك.ب.","م.ب.","غ.ب.","ت.ب."] : ["B","KB","MB","GB","TB"];
  let value = Math.max(0,bytes);
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index++;
  }
  const formatted = new Intl.NumberFormat(language(),{maximumFractionDigits:1}).format(value);
  return formatted + " " + units[index];
}
