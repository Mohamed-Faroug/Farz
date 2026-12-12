import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useHomePreview } from "@/hooks/useHomePhotos";

type Preview = ReturnType<typeof useHomePreview> & { activate: () => void };
const HomePreviewContext = createContext<Preview | null>(null);

export function HomePreviewProvider({ children }: React.PropsWithChildren) {
  const [enabled, setEnabled] = useState(false);
  const activate = useCallback(() => setEnabled(true), []);
  const preview = useHomePreview(enabled);
  return <HomePreviewContext.Provider value={{...preview, activate}}>{children}</HomePreviewContext.Provider>;
}

export function useHomePhotos() {
  const preview = useContext(HomePreviewContext);
  if (!preview) throw new Error("Home requires HomePreviewProvider");
  const { activate } = preview;
  useEffect(activate, [activate]);
  return preview;
}
