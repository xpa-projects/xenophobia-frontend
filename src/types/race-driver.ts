import type { PlayerIdentityView } from "@/types/identity";

/**
 * What the backend sends with every Assetto Corsa row that stands for a driver (spec race-driver-display
 * 車手列的外觀來源): the driver's identity in the `ac` context, carrying the equipped title and frame, and a
 * face thumbnail wearing the equipped helmet; a driver who is no member is 非會員車手 with no face.
 */
export type DriverLooks = {
  identity: PlayerIdentityView;
};
