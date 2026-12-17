import type { ProfileDefaults } from "@/types/race-profile";
import {
  boundaryNotes,
  formFieldErrors,
  formValues,
  profileFormValues,
  profilePayload,
  rowPicture,
} from "./race-profile-form";

const defaults: ProfileDefaults = {
  sessions: {
    practice: null,
    qualify: { minutes: 15 },
    race: { laps: 12, minutes: null },
    secondRace: { reversedPositions: -1 },
  },
  assists: { abs: "factory", tc: "off", stability: false, autoClutch: true, tyreBlankets: true },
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
  penalties: { items: [], kick: false, massAccidentVsc: false, money: false },
  points: { table: [25, 18, 15], poleBonus: 1 },
};

const CARS = ["bayro", "mx5", "lux"];

describe("penalties", () => {
  const ITEMS = [
    { code: "track_boundary_cut", label: "切出賽道邊界", kicks: false, needsTrackBoundary: true, hint: null },
    { code: "max_collisions", label: "碰撞累計過多", kicks: true, needsTrackBoundary: false, hint: null },
  ];
  const spa = {
    id: "spa",
    name: "Spa",
    folder: "spa",
    layout: "",
    boundaries: [
      { server: "AC #1", pit: "yes" as const, track: "yes" as const },
      { server: "AC #2", pit: "yes" as const, track: "no" as const },
      { server: "AC #3", pit: "no" as const, track: "unreadable" as const },
    ],
  };

  it("goes through the form and back, one box per item", () => {
    const on = { items: ["max_collisions"], kick: true, massAccidentVsc: true, money: false };
    const values = profileFormValues({ ...defaults, penalties: on });
    expect(values).toMatchObject({ "penalties.item.max_collisions": "on", "penalties.massAccidentVsc": "on" });
    expect(profilePayload(values, CARS).payload.penalties).toEqual(on);
    expect(profilePayload(profileFormValues(defaults), CARS).payload.penalties).toEqual(defaults.penalties);
    expect(formFieldErrors({ "penalties.items.1": "沒有這個判罰項目" }, [])).toEqual({
      "penalties.items": "沒有這個判罰項目",
    });
  });

  it("reminds of missing boundaries only for what is switched on, never for unreadable data", () => {
    expect(boundaryNotes(spa, [], ITEMS)).toEqual([]);
    expect(boundaryNotes(undefined, ["max_collisions"], ITEMS)).toEqual([]);
    const noPit = "Spa 在 AC #3 沒有維修區邊界，不能在那裡開設這份設定檔的正賽。";
    expect(boundaryNotes(spa, ["max_collisions"], ITEMS)).toEqual([noPit]);
    expect(boundaryNotes(spa, ["track_boundary_cut"], ITEMS)).toEqual([
      noPit,
      "Spa 在 AC #2 沒有賽道邊界，「切出賽道邊界」在那裡不會生效。",
    ]);
  });
});

describe("profileFormValues", () => {
  it("turns a template into form fields, sessions and boxes included", () => {
    const values = profileFormValues(defaults, { name: "週末短賽" });
    expect(values).toMatchObject({
      name: "週末短賽",
      visibility: "shared",
      "practice.enabled": "",
      "qualify.enabled": "on",
      "race.mode": "laps",
      "race.value": "12",
      "secondRace.positions": "all",
      "assists.stability": "",
      "assists.autoClutch": "on",
      "weather.1.enabled": "",
      "points.enabled": "on",
      "points.table": "25,18,15",
      resultScreenSeconds: "60",
    });
  });

  it("reads a profile without the results screen time as 10 seconds and sends it as a number", () => {
    const older = { ...defaults } as Partial<typeof defaults>;
    delete older.resultScreenSeconds;
    const values = profileFormValues(older as typeof defaults);
    expect(values.resultScreenSeconds).toBe("10");
    expect(profilePayload({ ...values, resultScreenSeconds: "45" }, CARS).payload.resultScreenSeconds).toBe(45);
  });

  it("fills the chosen cars with their limits and BOP", () => {
    const values = profileFormValues({
      ...defaults,
      trackId: "spa",
      cars: [{ carId: "mx5", maxCount: 4, bop: { ballastKg: 10, restrictor: 5 }, skinIds: ["red"] }],
    });
    expect(values).toMatchObject({
      "car.mx5.skin.red": "on",
      trackId: "spa",
      "car.mx5.selected": "on",
      "car.mx5.maxCount": "4",
      "car.mx5.ballastKg": "10",
      "car.mx5.restrictor": "5",
    });
  });
});

describe("the BOP table field", () => {
  it("reads a saved choice, sends it, and sends following the track as null", () => {
    const borrowed = profileFormValues({ ...defaults, trackId: "jeddah", cars: [], bopScope: "spa" });
    expect(borrowed.bopScope).toBe("spa");
    expect(profilePayload(borrowed, CARS).payload.bopScope).toBe("spa");
    const following = profileFormValues({ ...defaults, trackId: "jeddah", cars: [] });
    expect(following.bopScope).toBe("");
    expect(profilePayload(following, CARS).payload.bopScope).toBeNull();
    expect(profilePayload({ ...following, bopScope: "general" }, CARS).payload.bopScope).toBe("general");
  });

  it("puts the backend's bopScope error on the field", () => {
    expect(formFieldErrors({ bopScope: "這條賽道不在賽道清單裡" }, [])).toEqual({ bopScope: "這條賽道不在賽道清單裡" });
  });
});

describe("profilePayload", () => {
  it("sends the ticked cars in form order, with numbers and an empty BOP as null", () => {
    const values = {
      ...profileFormValues(defaults, { name: "測試" }),
      trackId: "spa",
      "car.lux.selected": "on",
      "car.lux.maxCount": "",
      "car.bayro.selected": "on",
      "car.bayro.maxCount": "6",
      "car.bayro.ballastKg": "20",
      "car.bayro.restrictor": "",
      "car.mx5.maxCount": "3",
    };
    const { payload, sentCars } = profilePayload(values, CARS);
    expect(sentCars).toEqual(["bayro", "lux"]);
    expect(payload.cars).toEqual([
      { carId: "bayro", maxCount: 6, bop: { ballastKg: 20, restrictor: undefined }, skinIds: [] },
      { carId: "lux", maxCount: null, bop: null, skinIds: [] },
    ]);
    expect(payload.sessions).toEqual({
      practice: null,
      qualify: { minutes: 15 },
      race: { laps: 12, minutes: null },
      secondRace: { reversedPositions: -1 },
    });
    expect(payload.points).toEqual({ table: [25, 18, 15], poleBonus: 1 });
  });

  it("sends a car's ticked skins in form order, and maps their error back", () => {
    const values = {
      ...profileFormValues(defaults),
      "car.bayro.selected": "on",
      "car.bayro.skin.black": "on",
      "car.bayro.skin.red": "on",
      "car.bayro.skin.blue": "",
      "car.mx5.skin.red": "on",
    };
    const { payload, sentCars } = profilePayload(values, CARS);
    expect(payload.cars).toEqual([{ carId: "bayro", maxCount: null, bop: null, skinIds: ["black", "red"] }]);
    expect(formFieldErrors({ "cars.0.skinIds": "只能選這台車的車漆" }, sentCars)).toEqual({
      "car.bayro.skinIds": "只能選這台車的車漆",
    });
  });

  it("leaves the second weather out unless ticked, and splits points on commas or spaces", () => {
    const values = {
      ...profileFormValues(defaults),
      "weather.1.graphics": "6_mid_clouds",
      "weather.1.ambientC": "18",
      "points.table": "16.5，12  9.5,abc",
    };
    expect(profilePayload(values, CARS).payload.weather).toHaveLength(1);
    const ticked = profilePayload({ ...values, "weather.1.enabled": "on" }, CARS).payload;
    expect(ticked.weather[1]).toEqual({ graphics: "6_mid_clouds", ambientC: 18 });
    // Text that is not a number goes as typed, so the backend names the field.
    expect(ticked.points?.table).toEqual([16.5, 12, 9.5, "abc"]);
  });

  it("sends a race by minutes, and no points when unticked", () => {
    const values = {
      ...profileFormValues(defaults),
      "race.mode": "minutes",
      "race.value": "25",
      "points.enabled": "",
    };
    const { payload } = profilePayload(values, CARS);
    expect(payload.sessions.race).toEqual({ laps: null, minutes: 25 });
    expect(payload.points).toBeNull();
  });
});

describe("formFieldErrors", () => {
  it("maps the backend's paths back to form fields", () => {
    const errors = formFieldErrors(
      {
        "cars.1.maxCount": "台數上限最少 1",
        "cars.0.bop.restrictor": "進氣限制要是整數",
        "cars.1.carId": "這台車不在車種清單裡",
        "weather.1.ambientC": "氣溫最多 40",
        "points.table.3": "積分不能比前一名多",
        "sessions.race": "正賽請在圈數與時間中擇一填寫",
        "sessions.secondRace.reversedPositions": "反轉名次",
        "sessions.qualify.minutes": "時長",
        trackId: "這條賽道不在賽道清單裡",
      },
      ["bayro", "lux"],
    );
    expect(errors).toEqual({
      "car.lux.maxCount": "台數上限最少 1",
      "car.bayro.restrictor": "進氣限制要是整數",
      "car.lux.selected": "這台車不在車種清單裡",
      "weather.1.ambientC": "氣溫最多 40",
      "points.table": "積分不能比前一名多",
      "race.value": "正賽請在圈數與時間中擇一填寫",
      "secondRace.positions": "反轉名次",
      "qualify.minutes": "時長",
      trackId: "這條賽道不在賽道清單裡",
    });
  });
});

describe("formValues", () => {
  it("keeps what was submitted, without the action's own fields", () => {
    const form = new FormData();
    form.set("name", "測試");
    form.set("$ACTION_ID_abc", "");
    expect(formValues(form)).toEqual({ name: "測試" });
  });
});

describe("rowPicture", () => {
  const skins = [
    { id: "red", imageUrl: "/media/images/red.jpg" },
    { id: "black", imageUrl: "/media/images/black.jpg" },
    { id: "plain", imageUrl: null },
  ];
  const car = "/media/images/car.jpg";

  it("shows the car's picture when nothing is ticked or pointed at", () => {
    expect(rowPicture(car, skins, new Set(), null)).toEqual({ url: car, skinId: null });
  });

  it("shows the skin being pointed at", () => {
    expect(rowPicture(car, skins, new Set(["red"]), "black")).toEqual({
      url: "/media/images/black.jpg",
      skinId: "black",
    });
  });

  it("shows the only ticked skin, even when the car's picture is the same file", () => {
    expect(rowPicture("/media/images/red.jpg", skins, new Set(["red"]), null)).toEqual({
      url: "/media/images/red.jpg",
      skinId: "red",
    });
  });

  it("keeps the car's picture with two skins ticked", () => {
    expect(rowPicture(car, skins, new Set(["red", "black"]), null)).toEqual({ url: car, skinId: null });
  });

  it("ignores a pointed skin without a preview", () => {
    expect(rowPicture(car, skins, new Set(["red"]), "plain")).toEqual({ url: "/media/images/red.jpg", skinId: "red" });
    expect(rowPicture(null, skins, new Set(["plain"]), "plain")).toEqual({ url: null, skinId: null });
  });
});
