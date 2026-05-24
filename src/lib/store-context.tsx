import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { loadStore, saveStore, type Store } from "./storage";

type Ctx = {
  store: Store;
  setStore: (updater: (s: Store) => Store) => void;
};

const StoreContext = createContext<Ctx | null>(null);

export const StoreProvider = ({ children }: { children: ReactNode }) => {
  const [store, setStoreState] = useState<Store>(() => loadStore());

  useEffect(() => {
    saveStore(store);
  }, [store]);

  const setStore = (updater: (s: Store) => Store) => {
    setStoreState((prev) => updater(prev));
  };

  return <StoreContext.Provider value={{ store, setStore }}>{children}</StoreContext.Provider>;
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
};
