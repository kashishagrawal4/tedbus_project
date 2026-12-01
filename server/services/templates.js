// Localized notification text. Missing language or key falls back to English.
const templates = {
  en: {
    bookingConfirmed: ["Booking confirmed", "Your bus from {from} to {to} on {date} at {time}:00 is confirmed."],
    bookingCancelled: ["Booking cancelled", "Your booking from {from} to {to} on {date} was cancelled."],
    scheduleChanged: ["Schedule changed", "Your {from} to {to} bus now leaves on {date} at {time}:00."],
    journeyReminder: ["Upcoming journey", "Reminder: your {from} to {to} bus leaves on {date} at {time}:00."],
    promotion: ["{title}", "{message}"],
    routeUpdate: ["Route update: {name}", "Traffic delay is now about {delay} minutes (earlier {previous})."],
  },
  hi: {
    bookingConfirmed: ["बुकिंग कन्फर्म हुई", "{date} को {time}:00 बजे {from} से {to} की आपकी बस कन्फर्म है।"],
    bookingCancelled: ["बुकिंग रद्द हुई", "{date} की {from} से {to} की आपकी बुकिंग रद्द कर दी गई है।"],
    scheduleChanged: ["समय बदल गया", "{from} से {to} की आपकी बस अब {date} को {time}:00 बजे चलेगी।"],
    journeyReminder: ["आने वाली यात्रा", "याद दिलाना: {from} से {to} की बस {date} को {time}:00 बजे चलेगी।"],
    routeUpdate: ["रूट अपडेट: {name}", "ट्रैफ़िक की देरी अब लगभग {delay} मिनट है (पहले {previous})।"],
  },
  mr: {
    bookingConfirmed: ["बुकिंग निश्चित झाले", "{date} रोजी {time}:00 वाजता {from} ते {to} बसचे बुकिंग निश्चित झाले आहे."],
    bookingCancelled: ["बुकिंग रद्द झाले", "{date} चे {from} ते {to} बुकिंग रद्द झाले आहे."],
    journeyReminder: ["आगामी प्रवास", "आठवण: {from} ते {to} बस {date} रोजी {time}:00 वाजता सुटेल."],
  },
};

exports.render = (language, key, params = {}) => {
  const entry = (templates[language] && templates[language][key]) || templates.en[key];
  if (!entry) throw new Error(`Unknown template ${key}`);
  const fill = (s) => s.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? ""));
  return { title: fill(entry[0]), message: fill(entry[1]) };
};
