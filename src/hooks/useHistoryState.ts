import { useState, useCallback } from 'react';

export interface HistoryState<T> {
  state: T;
  setState: (newState: T, fromHistory?: boolean) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  resetState: (initialState: T) => void;
}

/**
 * A custom hook that manages state with undo/redo capabilities.
 * It tracks the history of a state object, allowing for navigation back and forth through changes.
 * @template T The type of the state to manage.
 * @param {T} initialState The initial state.
 * @param {(newState: T) => void} [onStateChange] An optional callback that fires when the state is changed by undo or redo.
 * @returns {HistoryState<T>} An object containing the current state and functions to manipulate the history.
 */
export const useHistoryState = <T>(
    initialState: T, 
    onStateChange: (newState: T) => void = () => {}
): HistoryState<T> => {
  const [history, setHistory] = useState<T[]>([initialState]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const setState = useCallback((newState: T, fromHistory = false) => {
    if (fromHistory) {
      const newHistory = [...history];
      newHistory[currentIndex] = newState;
      setHistory(newHistory);
      // Don't call onStateChange for "internal" history updates like dragging
    } else {
      const newHistory = history.slice(0, currentIndex + 1);
      newHistory.push(newState);
      setHistory(newHistory);
      setCurrentIndex(newHistory.length - 1);
      onStateChange(newState);
    }
  }, [history, currentIndex, onStateChange]);
  
  const resetState = useCallback((newInitialState: T) => {
    setHistory([newInitialState]);
    setCurrentIndex(0);
    // Don't call onStateChange on reset as it's triggered by external change
  }, []);

  const undo = useCallback(() => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      onStateChange(history[newIndex]);
    }
  }, [currentIndex, history, onStateChange]);

  const redo = useCallback(() => {
    if (currentIndex < history.length - 1) {
      const newIndex = currentIndex + 1;
      setCurrentIndex(newIndex);
      onStateChange(history[newIndex]);
    }
  }, [currentIndex, history, onStateChange]);

  return {
    state: history[currentIndex],
    setState,
    undo,
    redo,
    canUndo: currentIndex > 0,
    canRedo: currentIndex < history.length - 1,
    resetState,
  };
};
