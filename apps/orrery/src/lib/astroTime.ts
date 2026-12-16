/** Local-time helpers for modules that use real dates with a fixed UTC offset. */
import { dateToJD } from '@usac/sim-core';

export interface Location { id: string; name: { vi: string; en: string }; lat: number; lon: number; tz: number }

/** Provincial cities covering Viet Nam from north to south, ~100 km apart (coordinates rounded to 0.01°, ≈ 1 km). */
export const VIETNAM_SITES: Location[] = ([
  ['hagiang', 'Hà Giang', 'Ha Giang', 22.82, 104.98], ['laocai', 'Lào Cai', 'Lao Cai', 22.49, 103.97],
  ['dienbien', 'Điện Biên Phủ', 'Dien Bien Phu', 21.39, 103.02], ['sonla', 'Sơn La', 'Son La', 21.33, 103.91],
  ['caobang', 'Cao Bằng', 'Cao Bang', 22.67, 106.26], ['hanoi', 'Hà Nội', 'Hanoi', 21.0285, 105.8542],
  ['haiphong', 'Hải Phòng', 'Hai Phong', 20.86, 106.68], ['mongcai', 'Móng Cái', 'Mong Cai', 21.53, 107.97],
  ['thanhhoa', 'Thanh Hóa', 'Thanh Hoa', 19.81, 105.78], ['vinh', 'Vinh', 'Vinh', 18.67, 105.69],
  ['donghoi', 'Đồng Hới', 'Dong Hoi', 17.47, 106.6], ['hue', 'Huế', 'Hue', 16.4637, 107.5909],
  ['danang', 'Đà Nẵng', 'Da Nang', 16.05, 108.2], ['quangngai', 'Quảng Ngãi', 'Quang Ngai', 15.12, 108.8],
  ['kontum', 'Kon Tum', 'Kon Tum', 14.35, 108.0], ['pleiku', 'Pleiku', 'Pleiku', 13.98, 108.0],
  ['quynhon', 'Quy Nhơn', 'Quy Nhon', 13.78, 109.22], ['buonmathuot', 'Buôn Ma Thuột', 'Buon Ma Thuot', 12.67, 108.04],
  ['nhatrang', 'Nha Trang', 'Nha Trang', 12.24, 109.19], ['dalat', 'Đà Lạt', 'Da Lat', 11.94, 108.44],
  ['phanthiet', 'Phan Thiết', 'Phan Thiet', 10.93, 108.1], ['hcmc', 'TP. Hồ Chí Minh', 'Ho Chi Minh City', 10.8231, 106.6297],
  ['cantho', 'Cần Thơ', 'Can Tho', 10.03, 105.78], ['phuquoc', 'Phú Quốc', 'Phu Quoc', 10.22, 103.96],
  ['camau', 'Cà Mau', 'Ca Mau', 9.18, 105.15],
] as [string, string, string, number, number][]).map(([id, vi, en, lat, lon]) => ({ id, name: { vi, en }, lat, lon, tz: 7 }));

export const LOCATIONS: Location[] = [
  { id: 'hanoi', name: { vi: 'Hà Nội', en: 'Hanoi' }, lat: 21.0285, lon: 105.8542, tz: 7 },
  { id: 'hcmc', name: { vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City' }, lat: 10.8231, lon: 106.6297, tz: 7 },
  { id: 'hue', name: { vi: 'Huế', en: 'Hue' }, lat: 16.4637, lon: 107.5909, tz: 7 },
  { id: 'equator', name: { vi: 'Xích đạo (0°, 0°)', en: 'Equator (0°, 0°)' }, lat: 0, lon: 0, tz: 0 },
  { id: 'tropic', name: { vi: 'Chí tuyến Bắc (23,44°N)', en: 'Tropic of Cancer (23.44°N)' }, lat: 23.44, lon: 105, tz: 7 },
  { id: 'london', name: { vi: 'London', en: 'London' }, lat: 51.5074, lon: -0.1278, tz: 0 },
  { id: 'tromso', name: { vi: 'Tromsø (Na Uy)', en: 'Tromsø (Norway)' }, lat: 69.6496, lon: 18.956, tz: 1 },
  { id: 'northpole', name: { vi: 'Cực Bắc', en: 'North Pole' }, lat: 90, lon: 0, tz: 0 },
  { id: 'sydney', name: { vi: 'Sydney', en: 'Sydney' }, lat: -33.8688, lon: 151.2093, tz: 10 },
  { id: 'santiago', name: { vi: 'Santiago (Chile)', en: 'Santiago (Chile)' }, lat: -33.4489, lon: -70.6693, tz: -4 },
];

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** UTC ms → local calendar parts for a fixed offset (hours). */
export function localParts(utcMs: number, tz: number) {
  const d = new Date(utcMs + tz * 3_600_000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 };
}

export const dateKey = (p: { y: number; m: number; d: number }) => `${p.y}-${pad2(p.m)}-${pad2(p.d)}`;

/** Local date "YYYY-MM-DD" + minutes → UTC ms. */
export function localToUtcMs(date: string, minutes: number, tz: number): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) + (minutes - tz * 60) * 60_000;
}

/** JD (UT) of local midnight for a date key. */
export const jdLocalMidnight = (date: string, tz: number) => dateToJD(localToUtcMs(date, 0, tz));

/** JD → local "HH:MM" for a fixed offset. */
export function jdToLocalHHMM(jd: number | null, tz: number): string {
  if (jd === null) return '-';
  const ms = (jd - 2_440_587.5) * 86_400_000 + tz * 3_600_000;
  const d = new Date(Math.round(ms / 60_000) * 60_000);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

export const tzLabel = (tz: number) => `UTC${tz >= 0 ? '+' : '−'}${Math.abs(tz)}`;

export const todayKey = (tz: number) => dateKey(localParts(Date.now(), tz));
export const nowMinutes = (tz: number) => Math.floor(localParts(Date.now(), tz).minutes);
