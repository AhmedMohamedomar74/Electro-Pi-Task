"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

interface ActionSlotValue {
  action: ReactNode;
  setAction: (action: ReactNode) => void;
}

const ActionSlotContext = createContext<ActionSlotValue>({
  action: null,
  setAction: () => undefined,
});

export function ActionSlotProvider({ children }: { children: ReactNode }) {
  const [action, setAction] = useState<ReactNode>(null);
  return (
    <ActionSlotContext.Provider value={{ action, setAction }}>
      {children}
    </ActionSlotContext.Provider>
  );
}

export function useActionSlot(): ActionSlotValue {
  return useContext(ActionSlotContext);
}
