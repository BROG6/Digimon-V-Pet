import React, { createContext, useContext } from 'react';

export type ModalBackHandler = (closeCurrent?: () => void) => void;

export const ModalBackContext = createContext<ModalBackHandler | null>(null);

/**
 * Returns a function that steps back one screen in the app's modal history stack.
 * Pass the current modal's close/cleanup callback; if no previous screen exists
 * (or another modal is already open underneath), it simply closes the current modal.
 */
export function useModalBack(): ModalBackHandler {
  const ctx = useContext(ModalBackContext);
  return React.useCallback(
    (closeCurrent?: () => void) => {
      if (ctx) {
        ctx(closeCurrent);
      } else {
        closeCurrent?.();
      }
    },
    [ctx]
  );
}
