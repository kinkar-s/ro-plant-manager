import { useAppTheme } from "@/context/SettingsContext";

export function useTheme() {
  return useAppTheme().colors;
}
