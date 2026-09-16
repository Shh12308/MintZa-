import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getMintiReminder,
} from "./mintiRules";


// ============================================================
// STORAGE KEYS
// ============================================================

const SESSION_START_KEY =
  "minti_session_started";

const LAST_REMINDER_KEY =
  "minti_last_reminder";


// ============================================================
// HOOK
// ============================================================

export function useMinti() {
  const [sessionMinutes, setSessionMinutes] =
    useState(0);

  const [reminder, setReminder] =
    useState(null);

  const [visible, setVisible] =
    useState(true);

  const remindersShownRef =
    useRef(0);

  const lastReminderRef =
    useRef(
      Number(
        localStorage.getItem(
          LAST_REMINDER_KEY
        )
      ) || null
    );


  // ==========================================================
  // SESSION START
  // ==========================================================

  useEffect(() => {
    if (
      !localStorage.getItem(
        SESSION_START_KEY
      )
    ) {
      localStorage.setItem(
        SESSION_START_KEY,
        Date.now().toString()
      );
    }
  }, []);


  // ==========================================================
  // VISIBILITY
  // ==========================================================

  useEffect(() => {
    const handleVisibility = () => {
      setVisible(
        document.visibilityState === "visible"
      );
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, []);


  // ==========================================================
  // UPDATE ACTIVE TIME
  // ==========================================================

  useEffect(() => {
    if (!visible) {
      return;
    }

    const updateTime = () => {
      const started =
        Number(
          localStorage.getItem(
            SESSION_START_KEY
          )
        ) || Date.now();

      const minutes = Math.floor(
        (Date.now() - started) /
          1000 /
          60
      );

      setSessionMinutes(minutes);
    };

    updateTime();

    const timer = setInterval(
      updateTime,
      30000
    );

    return () => {
      clearInterval(timer);
    };
  }, [visible]);


  // ==========================================================
  // CHECK MINTI
  // ==========================================================

  const checkMinti = useCallback(() => {
    if (!visible) {
      return;
    }

    const now = new Date();

    const nextReminder =
      getMintiReminder({
        sessionMinutes,
        currentHour:
          now.getHours(),
        lastReminderTime:
          lastReminderRef.current,
        remindersShown:
          remindersShownRef.current,
      });

    if (!nextReminder) {
      return;
    }

    remindersShownRef.current += 1;

    const timestamp = Date.now();

    lastReminderRef.current =
      timestamp;

    localStorage.setItem(
      LAST_REMINDER_KEY,
      timestamp.toString()
    );

    setReminder(nextReminder);
  }, [
    sessionMinutes,
    visible,
  ]);


  // ==========================================================
  // PERIODIC CHECK
  // ==========================================================

  useEffect(() => {
    checkMinti();

    const timer = setInterval(
      checkMinti,
      30000
    );

    return () => {
      clearInterval(timer);
    };
  }, [checkMinti]);


  // ==========================================================
  // DISMISS
  // ==========================================================

  const dismissReminder = useCallback(() => {
    setReminder(null);
  }, []);


  // ==========================================================
  // ACCEPT ACTION
  // ==========================================================

  const acceptReminder =
    useCallback(() => {
      setReminder(null);

      // Reset the session timer after
      // the user takes a break.
      if (
        localStorage.getItem(
          SESSION_START_KEY
        )
      ) {
        localStorage.setItem(
          SESSION_START_KEY,
          Date.now().toString()
        );
      }

      setSessionMinutes(0);
    }, []);


  // ==========================================================
  // RESET
  // ==========================================================

  const resetMintiSession =
    useCallback(() => {
      localStorage.setItem(
        SESSION_START_KEY,
        Date.now().toString()
      );

      localStorage.removeItem(
        LAST_REMINDER_KEY
      );

      lastReminderRef.current =
        null;

      remindersShownRef.current =
        0;

      setSessionMinutes(0);
      setReminder(null);
    }, []);


  return {
    sessionMinutes,
    reminder,
    visible,
    dismissReminder,
    acceptReminder,
    resetMintiSession,
  };
}
