import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const defaultPreference = {
  mode: "light",
  accentColor: "blue",
  layoutMode: "comfortable",
  layoutWidth: "full",
  fontSize: "medium",
};

const allowed = {
  mode: ["light", "dark", "system"],
  accentColor: ["blue", "green", "purple", "orange", "red", "teal"],
  layoutMode: ["compact", "comfortable"],
  layoutWidth: ["full", "boxed"],
  fontSize: ["small", "medium", "large"],
};

const fallbackThemeStore = new Map();

const getUserKey = (req) => req.user?.email || "default@hrms.local";

const normalizePreference = (payload = {}) => {
  const next = { ...defaultPreference };
  Object.keys(allowed).forEach((key) => {
    if (allowed[key].includes(payload[key])) next[key] = payload[key];
  });
  return next;
};

const canUseThemeTables = () => Boolean(prisma.userThemeSetting && prisma.themeHistory);

const readFallbackPreference = (email) => fallbackThemeStore.get(email) || defaultPreference;

export const getThemePreference = asyncHandler(async (req, res) => {
  const email = getUserKey(req);
  if (!canUseThemeTables()) {
    res.json({ success: true, data: readFallbackPreference(email) });
    return;
  }

  try {
    const row = await prisma.userThemeSetting.findUnique({ where: { userEmail: email } });
    res.json({
      success: true,
      data: row ? normalizePreference(row) : defaultPreference,
    });
  } catch {
    res.json({ success: true, data: readFallbackPreference(email) });
  }
});

export const updateThemePreference = asyncHandler(async (req, res) => {
  const email = getUserKey(req);
  const preference = normalizePreference(req.body);
  const userName = req.user?.name || "System User";

  if (!canUseThemeTables()) {
    fallbackThemeStore.set(email, preference);
    res.json({ success: true, data: preference, message: "Theme preference saved" });
    return;
  }

  try {
    const previous = await prisma.userThemeSetting.findUnique({ where: { userEmail: email } });
    const saved = await prisma.userThemeSetting.upsert({
      where: { userEmail: email },
      update: preference,
      create: { ...preference, userEmail: email, userName },
    });

    await prisma.themeHistory.create({
      data: {
        userEmail: email,
        userName,
        action: "Theme Preference Updated",
        previousValue: JSON.stringify(previous ? normalizePreference(previous) : defaultPreference),
        newValue: JSON.stringify(preference),
      },
    });

    res.json({ success: true, data: normalizePreference(saved), message: "Theme preference saved" });
  } catch {
    fallbackThemeStore.set(email, preference);
    res.json({ success: true, data: preference, message: "Theme preference saved" });
  }
});

export const resetThemePreference = asyncHandler(async (req, res) => {
  const email = getUserKey(req);
  const userName = req.user?.name || "System User";

  if (!canUseThemeTables()) {
    fallbackThemeStore.set(email, defaultPreference);
    res.json({ success: true, data: defaultPreference, message: "Theme reset to default" });
    return;
  }

  try {
    const previous = await prisma.userThemeSetting.findUnique({ where: { userEmail: email } });
    const saved = await prisma.userThemeSetting.upsert({
      where: { userEmail: email },
      update: defaultPreference,
      create: { ...defaultPreference, userEmail: email, userName },
    });

    await prisma.themeHistory.create({
      data: {
        userEmail: email,
        userName,
        action: "Theme Preference Reset",
        previousValue: JSON.stringify(previous ? normalizePreference(previous) : defaultPreference),
        newValue: JSON.stringify(defaultPreference),
      },
    });

    res.json({ success: true, data: normalizePreference(saved), message: "Theme reset to default" });
  } catch {
    fallbackThemeStore.set(email, defaultPreference);
    res.json({ success: true, data: defaultPreference, message: "Theme reset to default" });
  }
});
