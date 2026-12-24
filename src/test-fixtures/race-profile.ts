import type { ProfileDefaults, ProfileOptions } from "@/types/race-profile";

/** Racing profile fixtures shared by the profile and event page tests. */

export const shortRace: ProfileDefaults = {
  sessions: { practice: null, qualify: { minutes: 15 }, race: { laps: 12, minutes: null }, secondRace: null },
  assists: { abs: "factory", tc: "factory", stability: false, autoClutch: true, tyreBlankets: true },
  damagePercent: 50,
  tyreWearPercent: 100,
  fuelPercent: 100,
  grip: "fast",
  weather: [{ graphics: "3_clear", ambientC: 24 }],
  timeOfDay: "14:00",
  timeMultiplier: 1,
  raceOverTimeSeconds: 120,
  resultScreenSeconds: 60,
  startRule: "drivethrough",
  allowedTyresOut: 2,
  penalties: { items: [], kick: false, massAccidentVsc: false },
  points: { table: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], poleBonus: 0 },
};

export const options: ProfileOptions = {
  templates: [{ code: "ac.short-race", label: "單場短賽", description: "排位與一場正賽", defaults: shortRace }],
  pointTables: [{ code: "fia", label: "FIA 標準", table: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1], poleBonus: 0 }],
  cars: [
    { id: "mx5", name: "Mazda MX-5 Cup", folder: "ks_mazda_mx5_cup", pictureUrl: null, skins: [] },
    {
      id: "bayro",
      name: "URD Bayro GT3",
      folder: "urd_bayro_gt3_v2",
      pictureUrl: "/media/images/bayro.jpg",
      skins: [
        { id: "red", folder: "xpa_red", name: "XPA 紅", imageUrl: null },
        { id: "black", folder: "xpa_black", name: "XPA 黑", imageUrl: null },
      ],
    },
  ],
  tracks: [
    {
      id: "spa",
      name: "Spa",
      folder: "spa",
      layout: "",
      boundaries: [{ server: "AC #2", pit: "yes", track: "no" }],
    },
  ],
  penaltyItems: [
    { code: "track_boundary_cut", label: "切出賽道邊界", kicks: false, needsTrackBoundary: true, hint: null },
    { code: "max_collisions", label: "碰撞累計過多", kicks: true, needsTrackBoundary: false, hint: null },
  ],
  assistLevels: [
    { code: "off", label: "禁用" },
    { code: "factory", label: "依車種原廠" },
  ],
  gripPresets: [{ code: "fast", label: "Fast" }],
  weathers: [
    { code: "3_clear", label: "晴朗" },
    { code: "6_mid_clouds", label: "多雲" },
  ],
  startRules: [{ code: "drivethrough", label: "進站通過" }],
  visibilities: [
    { code: "shared", label: "共用" },
    { code: "private", label: "私人" },
  ],
  limits: {},
};
