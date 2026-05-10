import { useEffect, useRef, useState, type FormEvent } from "react";
import type { NavigateFunction } from "react-router-dom";
import type { SafeUser } from "../types/user.ts";
import type { RehearsalStatePayload } from "../types/rehearsal.ts";

const SEARCH_DEBOUNCE_MS = 380;

type Args = {
  user: SafeUser | null;
  rehearsalState: RehearsalStatePayload | null;
  emitAdminSearch: (query: string) => void;
  navigate: NavigateFunction;
};

export function useMainPageAdminSearch({
  user,
  rehearsalState,
  emitAdminSearch,
  navigate,
}: Args) {
  const [searchInput, setSearchInput] = useState("");
  const skipNextSearchDebounce = useRef(true);
  const prevViewRef = useRef(rehearsalState?.view);

  useEffect(() => {
    const prev = prevViewRef.current;
    const next = rehearsalState?.view;
    if (next === "main" && prev !== "main" && user?.role === "admin") {
      skipNextSearchDebounce.current = true;
      setSearchInput("");
    }
    prevViewRef.current = next;
  }, [rehearsalState?.view, user?.role]);

  useEffect(() => {
    if (user?.role !== "admin" || rehearsalState?.view !== "results") return;
    navigate("/results", { replace: true });
  }, [user?.role, rehearsalState?.view, navigate]);

  useEffect(() => {
    if (user?.role !== "admin" || !rehearsalState) return;
    if (rehearsalState.view !== "main" && rehearsalState.view !== "results") return;
    setSearchInput(rehearsalState.query ?? "");
  }, [user?.role, rehearsalState?.view, rehearsalState?.query]);

  const adminCanSearchFromMain =
    user?.role === "admin" &&
    (rehearsalState?.view === "main" || rehearsalState?.view === "results");

  useEffect(() => {
    if (!adminCanSearchFromMain || rehearsalState?.view !== "main") return;
    if (skipNextSearchDebounce.current) {
      skipNextSearchDebounce.current = false;
      return;
    }
    const q = searchInput.trim();
    if (!q) return;
    const id = window.setTimeout(() => {
      emitAdminSearch(q);
      navigate("/results", { replace: true });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
  }, [
    adminCanSearchFromMain,
    emitAdminSearch,
    navigate,
    rehearsalState?.view,
    searchInput,
    user?.role,
  ]);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    if (!adminCanSearchFromMain) return;
    const q = searchInput.trim();
    if (!q) return;
    emitAdminSearch(q);
    navigate("/results", { replace: true });
  }

  return { searchInput, setSearchInput, handleSearchSubmit };
}
