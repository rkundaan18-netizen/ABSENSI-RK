import { WORK_START_HOUR, WORK_START_MINUTE } from './constants';
import { AttendanceRecord, EmployeeStats } from './types';

export function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getTimeStr(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function isLate(timeStr: string): boolean {
  const [h, m] = timeStr.split(':').map(Number);
  return h > WORK_START_HOUR || (h === WORK_START_HOUR && m > WORK_START_MINUTE);
}

export function calculateDuration(clockIn: string | null, clockOut: string | null): string {
  if (!clockIn || !clockOut) return '-';
  const [h1, m1, s1] = clockIn.split(':').map(Number);
  const [h2, m2, s2] = clockOut.split(':').map(Number);
  let diff = (h2 * 3600 + m2 * 60 + s2) - (h1 * 3600 + m1 * 60 + s1);
  if (diff < 0) diff += 86400;
  const hours = Math.floor(diff / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  return `${hours} jam ${minutes} menit`;
}

export function formatDate(dateStr: string): string {
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const d = new Date(`${dateStr}T00:00:00`);
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function getMonthLabel(): string {
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const d = new Date();
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function getStats(records: AttendanceRecord[]): EmployeeStats {
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  const filtered = records.filter(r => {
    if (!r.clockIn) return false;
    const d = new Date(`${r.date}T00:00:00`);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const total = filtered.length;
  const late = filtered.filter(r => r.clockIn && isLate(r.clockIn)).length;
  const ontime = total - late;

  return { total, ontime, late };
}
