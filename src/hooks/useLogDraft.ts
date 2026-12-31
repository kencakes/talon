import { createContext, useContext, useLayoutEffect } from 'react';
export type LogSection = 'weighing' | 'feeding' | 'hunting' | 'observations';
export const DraftContext = createContext<Set<LogSection> | null>(null);
export function useLogDraft(section: LogSection, dirty: boolean) {
  const drafts = useContext(DraftContext);
  useLayoutEffect(() => {
    if (dirty) drafts?.add(section);
    return () => {
      drafts?.delete(section);
    };
  }, [drafts, dirty, section]);
}
