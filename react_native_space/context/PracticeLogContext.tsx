import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { PracticeLog } from '@/types';
import { loadPracticeLog, savePracticeLog, resetPracticeLog as resetPracticeLogStorage } from '@/services/storage';

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface PracticeLogContextValue {
  log: PracticeLog;
  addSeconds: (seconds: number) => void;
  todayMinutes: number;
  weekMinutes: number;
  streak: number;
  resetLog: () => Promise<void>;
}

const PracticeLogContext = createContext<PracticeLogContextValue>({
  log: {},
  addSeconds: () => {},
  todayMinutes: 0,
  weekMinutes: 0,
  streak: 0,
  resetLog: async () => {},
});

export function PracticeLogProvider({ children }: { children: React.ReactNode }) {
  const [log, setLog] = useState<PracticeLog>({});
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadPracticeLog().then(setLog);
  }, []);

  const addSeconds = useCallback((seconds: number) => {
    setLog((prev) => {
      const key = todayKey();
      const next = { ...prev, [key]: (prev[key] ?? 0) + seconds };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => savePracticeLog(next), 300);
      return next;
    });
  }, []);

  const todayMinutes = Math.floor((log[todayKey()] ?? 0) / 60);

  const weekMinutes = (() => {
    let total = 0;
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      total += log[key] ?? 0;
    }
    return Math.floor(total / 60);
  })();

  const streak = (() => {
    let count = 0;
    const now = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if ((log[key] ?? 0) >= 60) {
        count++;
      } else if (i > 0) {
        break;
      }
    }
    return count;
  })();

  const resetLog = useCallback(async () => {
    await resetPracticeLogStorage();
    setLog({});
  }, []);

  return (
    <PracticeLogContext.Provider value={{ log, addSeconds, todayMinutes, weekMinutes, streak, resetLog }}>
      {children}
    </PracticeLogContext.Provider>
  );
}

export function usePracticeLog() {
  return useContext(PracticeLogContext);
}
