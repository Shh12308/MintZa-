// ============================================================
// MINTI REMINDER RULES
// ============================================================

export const MINTI_RULES = {
  // Don't show another reminder until this much time has passed.
  cooldownMinutes: 20,

  // Maximum reminders during one app session.
  maxRemindersPerSession: 4,

  // Scrolling time before the first break reminder.
  breakAfterMinutes: 25,

  // Hydration reminder.
  waterAfterMinutes: 35,

  // Stretch reminder.
  stretchAfterMinutes: 50,

  // Late-night reminder.
  lateNightHour: 23,
};


// ============================================================
// MESSAGES
// ============================================================

export const MINTI_MESSAGES = {
  water: {
    type: "water",
    title: "Hydration check 💧",
    message:
      "You've been here for a little while. Maybe have some water? Your future self will thank you.",
    primaryAction: "Got it 💙",
    secondaryAction: "Not now",
    animation: "drink",
  },

  break: {
    type: "break",
    title: "Time for a little pause 🌱",
    message:
      "You've been scrolling for a while. Your eyes and mind deserve a tiny break.",
    primaryAction: "Take a break",
    secondaryAction: "Later",
    animation: "sit",
  },

  stretch: {
    type: "stretch",
    title: "Stand up & stretch 🙆",
    message:
      "A quick stretch could help your body feel a little better.",
    primaryAction: "Let's go!",
    secondaryAction: "Maybe later",
    animation: "stretch",
  },

  sleep: {
    type: "sleep",
    title: "It's getting late 🌙",
    message:
      "Maybe it's time to slow things down? You've done enough today.",
    primaryAction: "Good night",
    secondaryAction: "Not now",
    animation: "sleep",
  },

  encouragement: {
    type: "encouragement",
    title: "You're doing great 💙",
    message:
      "Just a little reminder to look after yourself too.",
    primaryAction: "Thanks",
    secondaryAction: "Close",
    animation: "happy",
  },
};


// ============================================================
// PICK NEXT REMINDER
// ============================================================

export function getMintiReminder({
  sessionMinutes,
  currentHour,
  lastReminderTime,
  remindersShown,
}) {
  if (
    remindersShown >= MINTI_RULES.maxRemindersPerSession
  ) {
    return null;
  }

  // ----------------------------------------------------------
  // COOLDOWN
  // ----------------------------------------------------------

  if (lastReminderTime) {
    const minutesSinceLast =
      (Date.now() - lastReminderTime) / 1000 / 60;

    if (
      minutesSinceLast <
      MINTI_RULES.cooldownMinutes
    ) {
      return null;
    }
  }

  // ----------------------------------------------------------
  // LATE NIGHT
  // ----------------------------------------------------------

  if (
    currentHour >= MINTI_RULES.lateNightHour
  ) {
    return MINTI_MESSAGES.sleep;
  }

  // ----------------------------------------------------------
  // STRETCH
  // ----------------------------------------------------------

  if (
    sessionMinutes >=
    MINTI_RULES.stretchAfterMinutes
  ) {
    return MINTI_MESSAGES.stretch;
  }

  // ----------------------------------------------------------
  // WATER
  // ----------------------------------------------------------

  if (
    sessionMinutes >=
    MINTI_RULES.waterAfterMinutes
  ) {
    return MINTI_MESSAGES.water;
  }

  // ----------------------------------------------------------
  // BREAK
  // ----------------------------------------------------------

  if (
    sessionMinutes >=
    MINTI_RULES.breakAfterMinutes
  ) {
    return MINTI_MESSAGES.break;
  }

  return null;
}
