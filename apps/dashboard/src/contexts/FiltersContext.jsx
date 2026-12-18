/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const FiltersContext = createContext(null);

export const FiltersProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentKey, setCurrentKey] = useState(null);
  const [registryVersion, setRegistryVersion] = useState(0);
  // Map<string, { rendererRef: { current: Function }, isActiveRef: { current: Function }, Component: Function, subscribers: Set<Function> }>
  const registryRef = useRef(new Map());

  const register = useCallback((key, renderer) => {
    if (!registryRef.current.has(key)) {
      const rendererRef = { current: renderer };
      const isActiveRef = { current: () => false };
      const subscribers = new Set();
      // Stable component that re-renders when provider notifies
      const Stable = (props) => {
        const [, setTick] = useState();
        useEffect(() => {
          const cb = () => setTick((t) => (t + 1) % 1000000);
          subscribers.add(cb);
          return () => subscribers.delete(cb);
        }, []);
        const Impl = rendererRef.current;
        // Call as render function (not as component) to avoid remounting on reference change
        return Impl ? Impl(props) : null;
      };
      registryRef.current.set(key, {
        rendererRef,
        isActiveRef,
        Component: Stable,
        subscribers,
      });
      setRegistryVersion((v) => v + 1);
    } else {
      const entry = registryRef.current.get(key);
      entry.rendererRef.current = renderer;
      entry.subscribers.forEach((fn) => fn());
    }
    return () => {
      if (registryRef.current.has(key)) {
        registryRef.current.delete(key);
        setRegistryVersion((v) => v + 1);
      }
    };
  }, []);

  const setRenderer = useCallback((key, renderer) => {
    const entry = registryRef.current.get(key);
    if (entry) {
      entry.rendererRef.current = renderer;
      entry.subscribers.forEach((fn) => fn());
    }
  }, []);

  const setIsActiveGetter = useCallback((key, getter) => {
    const entry = registryRef.current.get(key);
    if (entry) {
      entry.isActiveRef.current =
        typeof getter === "function" ? getter : () => false;
      entry.subscribers.forEach((fn) => fn());
      setRegistryVersion((v) => v + 1);
    }
  }, []);

  const open = useCallback((key) => {
    setCurrentKey(key);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const getRenderer = useCallback(() => {
    if (!currentKey) return null;
    const entry = registryRef.current.get(currentKey);
    return entry ? entry.Component : null;
  }, [currentKey]);
  const hasForKey = useCallback((key) => registryRef.current.has(key), []);
  const isActiveForKey = useCallback((key) => {
    const entry = registryRef.current.get(key);
    if (!entry) return false;
    try {
      return !!(entry.isActiveRef.current && entry.isActiveRef.current());
    } catch {
      return false;
    }
  }, []);

  const value = useMemo(
    () => ({
      isOpen,
      open,
      close,
      register,
      setRenderer,
      setIsActiveGetter,
      getRenderer,
      hasForKey,
      isActiveForKey,
      registryVersion,
    }),
    [
      isOpen,
      open,
      close,
      register,
      setRenderer,
      setIsActiveGetter,
      getRenderer,
      hasForKey,
      isActiveForKey,
      registryVersion,
    ]
  );

  return (
    <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>
  );
};

export function useFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) throw new Error("useFilters must be used within FiltersProvider");
  return ctx;
}

export function useRegisterFilters(key, renderer, getIsActive) {
  const { register, setRenderer, setIsActiveGetter } = useFilters();
  // Register once on mount/unmount
  // Register once for this key; renderer identity is handled by setRenderer below
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => register(key, renderer), [key, register]);
  // Keep renderer up to date without bumping provider state
  useEffect(() => setRenderer(key, renderer), [key, renderer, setRenderer]);
  // Keep active getter up to date
  useEffect(
    () => setIsActiveGetter(key, getIsActive),
    [key, getIsActive, setIsActiveGetter]
  );
}

export default FiltersContext;
