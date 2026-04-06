export type Role = 'Superadmin' | 'Admin' | 'Karyawan';

export interface Employee {
  id: string;
  password: string;
  name: string;
  initials: string;
  role: Role;
  colorClass: string;
}

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  clockIn: string | null; // HH:mm:ss
  clockOut: string | null; // HH:mm:ss
}

export interface EmployeeStats {
  total: number;
  ontime: number;
  late: number;
}
