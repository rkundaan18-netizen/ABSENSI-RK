import { Employee } from './types';

export const EMPLOYEES: Employee[] = [
  { id: 'RIVALDO', password: 'Rivaldokw18', name: 'Rivaldo Kwanandar', initials: 'RK', role: 'Superadmin', colorClass: 'from-indigo-600 to-purple-400' },
  { id: 'MGI001', password: 'admin123', name: 'FRITZ KWANANDAR', initials: 'FK', role: 'Admin', colorClass: 'from-blue-600 to-cyan-400' },
  { id: 'MGI002', password: 'karyawan1', name: 'Siti Nurhaliza', initials: 'SN', role: 'Karyawan', colorClass: 'from-purple-600 to-blue-400' },
  { id: 'MGI003', password: 'karyawan2', name: 'Budi Santoso', initials: 'BS', role: 'Karyawan', colorClass: 'from-emerald-600 to-teal-400' },
];

export const WORK_START_HOUR = 8;
export const WORK_START_MINUTE = 0;

export const STORAGE_KEY_PREFIX = 'att_';
