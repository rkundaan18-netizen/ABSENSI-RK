import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Fingerprint, 
  Lock, 
  Eye, 
  EyeOff, 
  Building2, 
  LayoutDashboard, 
  History, 
  Users, 
  LogOut, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  CalendarCheck, 
  Filter, 
  RotateCcw,
  Menu,
  X,
  ChevronRight,
  Info,
  Search,
  Download
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { Employee, AttendanceRecord, Role } from './types';
import { EMPLOYEES, STORAGE_KEY_PREFIX } from './constants';
import { 
  getTodayStr, 
  getTimeStr, 
  isLate, 
  calculateDuration, 
  formatDate, 
  getMonthLabel, 
  getStats,
  pad
} from './utils';

// --- Utility for Tailwind classes ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Custom Hook for LocalStorage ---
function useAttendance(employeeId: string | null) {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    if (!employeeId) {
      setRecords([]);
      return;
    }
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + employeeId);
    if (raw) {
      try {
        setRecords(JSON.parse(raw));
      } catch (e) {
        setRecords([]);
      }
    } else {
      setRecords([]);
    }
  }, [employeeId]);

  const saveRecords = (newRecords: AttendanceRecord[]) => {
    if (!employeeId) return;
    setRecords(newRecords);
    localStorage.setItem(STORAGE_KEY_PREFIX + employeeId, JSON.stringify(newRecords));
  };

  return { records, saveRecords };
}

// --- Background Components ---
const Background = () => (
  <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(30,111,255,0.15)_0%,transparent_60%),radial-gradient(ellipse_60%_40%_at_20%_80%,rgba(0,229,255,0.08)_0%,transparent_50%),radial-gradient(ellipse_60%_40%_at_80%_80%,rgba(30,111,255,0.08)_0%,transparent_50%)]" />
    <div className="circuit-grid absolute inset-0" />
    {[15, 35, 55, 75, 90].map((top, i) => (
      <div key={i} className="glow-line absolute left-0 right-0" style={{ top: `${top}%`, width: `${40 + Math.random() * 40}%`, left: i % 2 === 0 ? '0' : 'auto', right: i % 2 !== 0 ? '0' : 'auto', animationDelay: `${i * 0.8}s` }} />
    ))}
    {[10, 30, 45, 60, 75, 85].map((left, i) => (
      <div key={i} className="node" style={{ left: `${left}%`, top: `${15 + Math.random() * 70}%`, animationDelay: `${i * 0.5}s` }} />
    ))}
  </div>
);

// --- Main App Component ---
export default function App() {
  const [user, setUser] = useState<Employee | null>(null);
  const [activePanel, setActivePanel] = useState<'dashboard' | 'history' | 'admin'>('dashboard');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [modal, setModal] = useState<{ title: string; msg: string; onConfirm: () => void } | null>(null);
  
  // Admin Filters
  const [adminFilterDate, setAdminFilterDate] = useState(getTodayStr());
  const [adminFilterEmployeeId, setAdminFilterEmployeeId] = useState('all');

  // Attendance data for current user
  const { records, saveRecords } = useAttendance(user?.id || null);

  // Update clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Toast auto-hide
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ msg, type });
  };

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const id = formData.get('uid') as string;
    const password = formData.get('pwd') as string;

    const found = EMPLOYEES.find(emp => emp.id === id.toUpperCase() && emp.password === password);
    if (found) {
      setUser(found);
      setActivePanel('dashboard');
      showToast(`Selamat datang, ${found.name}`, 'success');
    } else {
      showToast('User ID atau Password salah!', 'error');
    }
  };

  const handleLogout = () => {
    setModal({
      title: 'Keluar',
      msg: 'Apakah Anda yakin ingin keluar dari sistem?',
      onConfirm: () => {
        setUser(null);
        setIsSidebarOpen(false);
        setModal(null);
        showToast('Berhasil keluar', 'info');
      }
    });
  };

  const todayRecord = useMemo(() => {
    const today = getTodayStr();
    return records.find(r => r.date === today) || null;
  }, [records]);

  const handleClockIn = () => {
    if (todayRecord?.clockIn) {
      showToast('Anda sudah Clock In hari ini', 'info');
      return;
    }
    const today = getTodayStr();
    const time = getTimeStr();
    const newRecords = [...records, { date: today, clockIn: time, clockOut: null }];
    saveRecords(newRecords);
    
    if (isLate(time)) {
      showToast(`Clock In ${time} - Terlambat!`, 'error');
    } else {
      showToast(`Clock In ${time} - Selamat bekerja!`, 'success');
    }
    setActivePanel('history');
  };

  const handleClockOut = () => {
    if (!todayRecord?.clockIn) {
      showToast('Anda belum Clock In', 'error');
      return;
    }
    if (todayRecord.clockOut) {
      showToast('Anda sudah Clock Out hari ini', 'info');
      return;
    }
    const today = getTodayStr();
    const time = getTimeStr();
    const newRecords = records.map(r => 
      r.date === today ? { ...r, clockOut: time } : r
    );
    saveRecords(newRecords);
    showToast(`Clock Out ${time} - Sampai jumpa!`, 'success');
    setActivePanel('history');
  };

  const stats = useMemo(() => getStats(records), [records]);

  const filteredAttendance = useMemo(() => {
    const dateToFilter = adminFilterDate;
    const empIdToFilter = adminFilterEmployeeId;
    
    return EMPLOYEES
      .filter(emp => empIdToFilter === 'all' || emp.id === empIdToFilter)
      .map(emp => {
        const raw = localStorage.getItem(STORAGE_KEY_PREFIX + emp.id);
        let targetRec: AttendanceRecord | null = null;
        if (raw) {
          try {
            const records: AttendanceRecord[] = JSON.parse(raw);
            targetRec = records.find(r => r.date === dateToFilter) || null;
          } catch (e) {
            targetRec = null;
          }
        }
        return {
          employee: emp,
          record: targetRec
        };
      });
  }, [currentTime, adminFilterDate, adminFilterEmployeeId]);

  const handleExportExcel = () => {
    const dateLabel = formatDate(adminFilterDate);
    const worksheetData = filteredAttendance.map((item, index) => ({
      'No': index + 1,
      'Nama Karyawan': item.employee.name,
      'User ID': item.employee.id,
      'Tanggal': adminFilterDate,
      'Clock In': item.record?.clockIn || '-',
      'Clock Out': item.record?.clockOut || '-',
      'Durasi': calculateDuration(item.record?.clockIn, item.record?.clockOut),
      'Status': item.record?.clockIn 
        ? (isLate(item.record.clockIn) ? 'Terlambat' : 'Tepat Waktu') 
        : 'Belum Absen'
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Absensi");
    
    XLSX.writeFile(workbook, `Absensi_MGI_${adminFilterDate}.xlsx`);
    showToast(`Berhasil mengekspor data tanggal ${dateLabel}`, 'success');
  };

  if (!user) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <Background />
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass w-full max-w-md p-8 rounded-3xl shadow-2xl z-10"
        >
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-600 to-cyan-400 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg className="w-12 h-12 text-white" viewBox="0 0 100 100" fill="currentColor">
                <path d="M25 75V25h15l10 15 10-15h15v50h-10V40l-15 20-15-20v35H25z" />
              </svg>
            </div>
            <h1 className="font-orbitron text-xl font-black tracking-widest bg-gradient-to-r from-blue-300 to-cyan-400 bg-clip-text text-transparent">
              CV MULTIGEMILANG INDAH
            </h1>
            <p className="text-slate-400 text-sm mt-1 tracking-wider uppercase font-semibold">Sistem Absensi Karyawan</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">User ID</label>
              <div className="relative group">
                <Fingerprint className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
                <input 
                  name="uid"
                  type="text" 
                  placeholder="Masukkan User ID" 
                  className="input-field"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider ml-1">Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
                <input 
                  name="pwd"
                  type="password" 
                  placeholder="Masukkan Password" 
                  className="input-field"
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2">
              Masuk ke Sistem
            </button>
          </form>

          <div className="mt-8 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl text-[11px] leading-relaxed text-slate-400">
            <p className="font-bold text-blue-300 mb-1">Demo Akun Karyawan:</p>
            <ul className="space-y-1">
              <li>1. Siti Nurhaliza — <span className="text-blue-200">MGI002</span> / <span className="text-blue-200">karyawan1</span></li>
              <li>2. Budi Santoso — <span className="text-blue-200">MGI003</span> / <span className="text-blue-200">karyawan2</span></li>
            </ul>
          </div>
        </motion.div>

        <Toast toast={toast} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex bg-[#0a0e1a]">
      <Background />
      
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 glass border-r border-blue-500/20 flex flex-col transition-transform duration-300 lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-blue-500/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-cyan-400 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg className="w-6 h-6 text-white" viewBox="0 0 100 100" fill="currentColor">
                <path d="M25 75V25h15l10 15 10-15h15v50h-10V40l-15 20-15-20v35H25z" />
              </svg>
            </div>
            <div>
              <h2 className="font-orbitron text-[10px] font-black text-blue-300 leading-tight tracking-wider">MULTIGEMILANG<br/>INDAH</h2>
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">Attendance System</span>
            </div>
          </div>
        </div>

        <div className="p-6 border-b border-blue-500/10 flex items-center gap-4">
          <div className={cn("w-12 h-12 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white font-black text-lg shadow-lg", user.colorClass)}>
            {user.initials}
          </div>
          <div className="overflow-hidden">
            <p className="font-bold text-sm truncate">{user.name}</p>
            <span className={cn(
              "text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider",
              user.role === 'Superadmin' ? "bg-indigo-500/10 text-indigo-400" :
              user.role === 'Admin' ? "bg-amber-500/10 text-amber-400" : "bg-blue-500/10 text-blue-400"
            )}>
              {user.role}
            </span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <NavItem 
            icon={<LayoutDashboard />} 
            label="Dashboard" 
            active={activePanel === 'dashboard'} 
            onClick={() => { setActivePanel('dashboard'); setIsSidebarOpen(false); }} 
          />
          <NavItem 
            icon={<History />} 
            label="Riwayat Absensi" 
            active={activePanel === 'history'} 
            onClick={() => { setActivePanel('history'); setIsSidebarOpen(false); }} 
          />
          {(user.role === 'Admin' || user.role === 'Superadmin') && (
            <NavItem 
              icon={<Users />} 
              label="Panel Admin" 
              active={activePanel === 'admin'} 
              onClick={() => { setActivePanel('admin'); setIsSidebarOpen(false); }} 
              badge="3"
            />
          )}
        </nav>

        <div className="p-4 border-t border-blue-500/10">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 font-bold text-sm bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 transition-all"
          >
            <LogOut className="w-5 h-5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col lg:ml-64 relative z-10">
        <header className="h-20 flex items-center justify-between px-6 lg:px-10 glass border-b border-blue-500/10 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-300 hover:text-white transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-black flex items-center gap-3">
              {activePanel === 'dashboard' && <><LayoutDashboard className="text-blue-400" /> Dashboard</>}
              {activePanel === 'history' && <><History className="text-blue-400" /> Riwayat Absensi</>}
              {activePanel === 'admin' && <><Users className="text-blue-400" /> Panel Admin</>}
            </h2>
          </div>

          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {formatDate(getTodayStr())}
            </p>
            <p className="font-orbitron font-black text-blue-300 text-lg leading-none mt-1">
              {getTimeStr()}
            </p>
          </div>
        </header>

        <div className="flex-1 p-6 lg:p-10 overflow-y-auto">
          <AnimatePresence mode="wait">
            {activePanel === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-10"
              >
                {/* Big Clock Section */}
                <div className="text-center">
                  <div className="inline-block glass p-8 lg:p-12 rounded-[40px] shadow-2xl shadow-blue-500/10">
                    <div className="font-orbitron text-6xl lg:text-8xl font-black bg-gradient-to-br from-blue-300 via-cyan-400 to-blue-300 bg-[length:200%_100%] bg-clip-text text-transparent animate-[circuit-grid_4s_ease-in-out_infinite]">
                      {pad(currentTime.getHours())}<span className="clock-col">:</span>{pad(currentTime.getMinutes())}
                      <span className="text-2xl lg:text-3xl opacity-50 ml-2">:{pad(currentTime.getSeconds())}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                  <ActionButton 
                    type="in" 
                    disabled={!!todayRecord?.clockIn}
                    onClick={handleClockIn}
                  />
                  <ActionButton 
                    type="out" 
                    disabled={!todayRecord?.clockIn || !!todayRecord?.clockOut}
                    onClick={handleClockOut}
                  />
                  <div className="glass p-6 rounded-3xl text-center flex flex-col items-center justify-center group hover:border-blue-500/40 transition-all">
                    <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-4">
                      <Info className="w-7 h-7" />
                    </div>
                    <h3 className="font-bold text-sm mb-1">Status Hari Ini</h3>
                    <p className="text-[11px] text-slate-500 uppercase tracking-wider mb-3">Cek kehadiran</p>
                    <StatusBadge record={todayRecord} />
                  </div>
                </div>

                {/* Stats Section */}
                <div className="max-w-4xl mx-auto space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-black text-sm flex items-center gap-2 uppercase tracking-widest text-slate-400">
                      <LayoutDashboard className="w-4 h-4 text-blue-400" /> Database Kehadiran
                    </h3>
                    <span className="text-[10px] font-black bg-blue-500/10 text-blue-400 px-3 py-1 rounded-lg border border-blue-500/20">
                      {getMonthLabel()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <StatCard icon={<CalendarCheck />} label="Total Hadir" value={stats.total} color="blue" />
                    <StatCard icon={<CheckCircle2 />} label="Tepat Waktu" value={stats.ontime} color="emerald" />
                    <StatCard icon={<Clock />} label="Terlambat" value={stats.late} color="amber" />
                  </div>

                  <div className="glass p-8 rounded-3xl space-y-6">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" /> Kedisiplinan
                      </span>
                      <span className="font-orbitron text-2xl font-black text-emerald-400">
                        {stats.total === 0 ? '0%' : `${Math.round((stats.ontime / stats.total) * 100)}%`}
                      </span>
                    </div>
                    <div className="h-4 bg-slate-900 rounded-full overflow-hidden relative">
                      <div 
                        className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-1000 ease-out"
                        style={{ width: `${stats.total === 0 ? 0 : (stats.ontime / stats.total) * 100}%` }}
                      >
                        <div className="absolute inset-0 progress-shimmer" />
                      </div>
                    </div>
                    <div className="flex gap-6 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                      <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Tepat Waktu</span>
                      <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-amber-500" /> Terlambat</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activePanel === 'history' && (
              <motion.div 
                key="history"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h3 className="font-black text-lg flex items-center gap-2">
                    <History className="text-blue-400" /> Riwayat Absensi
                  </h3>
                  <div className="flex items-center gap-2">
                    <button className="p-2 glass rounded-lg text-slate-400 hover:text-white transition-colors">
                      <Filter className="w-4 h-4" />
                    </button>
                    <button className="p-2 glass rounded-lg text-slate-400 hover:text-white transition-colors">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="glass rounded-3xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-blue-500/5">
                          <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">No</th>
                          <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Tanggal</th>
                          <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Clock In</th>
                          <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Clock Out</th>
                          <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Durasi</th>
                          <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {records.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-20 text-center text-slate-500">
                              <div className="flex flex-col items-center gap-4">
                                <AlertCircle className="w-12 h-12 opacity-20" />
                                <p className="font-bold text-sm">Belum ada riwayat absensi</p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          [...records].reverse().map((r, i) => (
                            <tr key={r.date} className="hover:bg-blue-500/5 transition-colors group">
                              <td className="p-5 text-sm font-bold text-slate-500">{records.length - i}</td>
                              <td className="p-5 text-sm font-bold">{formatDate(r.date)}</td>
                              <td className="p-5 text-sm font-orbitron text-blue-300">{r.clockIn || '-'}</td>
                              <td className="p-5 text-sm font-orbitron text-blue-300">{r.clockOut || '-'}</td>
                              <td className="p-5 text-sm font-bold text-slate-400">{calculateDuration(r.clockIn, r.clockOut)}</td>
                              <td className="p-5">
                                <StatusTag record={r} />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activePanel === 'admin' && (
              <motion.div 
                key="admin"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-10"
              >
                <div className="space-y-6">
                  <h3 className="font-black text-lg flex items-center gap-2">
                    <LayoutDashboard className="text-blue-400" /> Database per Karyawan
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {EMPLOYEES.map(emp => (
                      <AdminEmployeeCard key={emp.id} employee={emp} />
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h3 className="font-black text-lg flex items-center gap-2">
                      <Search className="text-blue-400" /> Semua Record ({formatDate(adminFilterDate)})
                    </h3>
                    <div className="flex flex-wrap items-center gap-3">
                      <button 
                        onClick={handleExportExcel}
                        className="btn-primary py-2 px-4 text-xs flex items-center gap-2 bg-gradient-to-br from-emerald-600 to-teal-500"
                      >
                        <Download className="w-4 h-4" /> Export Excel
                      </button>
                      <select 
                        value={adminFilterEmployeeId}
                        onChange={(e) => setAdminFilterEmployeeId(e.target.value)}
                        className="input-field py-2 pl-4 w-auto min-w-[180px]"
                      >
                        <option value="all">Semua Karyawan</option>
                        {EMPLOYEES.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                      </select>
                      <input 
                        type="date" 
                        value={adminFilterDate}
                        onChange={(e) => setAdminFilterDate(e.target.value)}
                        className="input-field py-2 pl-4 w-auto" 
                      />
                      <button 
                        onClick={() => { setAdminFilterDate(getTodayStr()); setAdminFilterEmployeeId('all'); }}
                        className="p-2 glass rounded-lg text-slate-400 hover:text-white transition-colors"
                        title="Reset Filter"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="glass rounded-3xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-blue-500/5">
                            <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">No</th>
                            <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Karyawan</th>
                            <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Clock In</th>
                            <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Clock Out</th>
                            <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Durasi</th>
                            <th className="p-5 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-blue-500/10">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAttendance.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="p-20 text-center text-slate-500">
                                <div className="flex flex-col items-center gap-4">
                                  <AlertCircle className="w-12 h-12 opacity-20" />
                                  <p className="font-bold text-sm">Tidak ada data untuk filter ini</p>
                                </div>
                              </td>
                            </tr>
                          ) : (
                            filteredAttendance.map((item, i) => (
                              <tr key={item.employee.id} className="hover:bg-blue-500/5 transition-colors group">
                                <td className="p-5 text-sm font-bold text-slate-500">{i + 1}</td>
                                <td className="p-5">
                                  <div className="flex items-center gap-3">
                                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white font-black text-[10px]", item.employee.colorClass)}>
                                      {item.employee.initials}
                                    </div>
                                    <div>
                                      <p className="text-sm font-bold">{item.employee.name}</p>
                                      <p className="text-[10px] text-slate-500 font-bold">{item.employee.id}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-5 text-sm font-orbitron text-blue-300">{item.record?.clockIn || '-'}</td>
                                <td className="p-5 text-sm font-orbitron text-blue-300">{item.record?.clockOut || '-'}</td>
                                <td className="p-5 text-sm font-bold text-slate-400">
                                  {calculateDuration(item.record?.clockIn, item.record?.clockOut)}
                                </td>
                                <td className="p-5">
                                  {item.record ? (
                                    <StatusTag record={item.record} />
                                  ) : (
                                    <span className="bg-amber-500/10 text-amber-400 text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider">Belum Absen</span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Global Components */}
      <Toast toast={toast} />
      <Modal modal={modal} onClose={() => setModal(null)} />
    </div>
  );
}

// --- Sub-components ---

const NavItem = ({ icon, label, active, onClick, badge }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void; badge?: string }) => (
  <button 
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-bold transition-all relative group",
      active 
        ? "bg-blue-500/10 text-blue-300 border border-blue-500/20" 
        : "text-slate-500 hover:bg-blue-500/5 hover:text-slate-300"
    )}
  >
    {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-blue-400 rounded-r-full" />}
    <span className={cn("w-5 h-5", active ? "text-blue-400" : "text-slate-500 group-hover:text-slate-300")}>
      {icon}
    </span>
    {label}
    {badge && (
      <span className="ml-auto bg-emerald-500/10 text-emerald-400 text-[9px] font-black px-2 py-0.5 rounded-full border border-emerald-500/20">
        {badge}
      </span>
    )}
  </button>
);

const ActionButton = ({ type, disabled, onClick }: { type: 'in' | 'out'; disabled: boolean; onClick: () => void }) => {
  const isIn = type === 'in';
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "glass p-8 rounded-3xl text-center flex flex-col items-center justify-center transition-all group relative overflow-hidden",
        disabled 
          ? "opacity-30 cursor-not-allowed grayscale" 
          : isIn 
            ? "hover:border-emerald-500/40 hover:shadow-lg hover:shadow-emerald-500/5" 
            : "hover:border-red-500/40 hover:shadow-lg hover:shadow-red-500/5"
      )}
    >
      <div className={cn(
        "w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110",
        isIn ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
      )}>
        {isIn ? <Fingerprint className="w-8 h-8" /> : <LogOut className="w-8 h-8" />}
      </div>
      <h3 className="font-black text-lg">{isIn ? 'Clock In' : 'Clock Out'}</h3>
      <p className="text-[11px] text-slate-500 uppercase tracking-widest mt-1">
        {isIn ? 'Absen masuk kerja' : 'Absen pulang kerja'}
      </p>
      {!disabled && (
        <div className={cn(
          "absolute bottom-0 left-0 right-0 h-1",
          isIn ? "bg-emerald-500/40" : "bg-red-500/40"
        )} />
      )}
    </button>
  );
};

const StatusBadge = ({ record }: { record: AttendanceRecord | null }) => {
  if (!record) return (
    <span className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 text-amber-400 text-[10px] font-black rounded-full border border-amber-500/20">
      <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> Belum Absen
    </span>
  );
  if (record.clockOut) return (
    <span className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 text-blue-400 text-[10px] font-black rounded-full border border-blue-500/20">
      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" /> Sudah Pulang
    </span>
  );
  return (
    <span className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-black rounded-full border border-emerald-500/20">
      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Sedang Bekerja
    </span>
  );
};

const StatusTag = ({ record }: { record: AttendanceRecord }) => {
  const late = record.clockIn ? isLate(record.clockIn) : false;
  if (late) return <span className="bg-red-500/10 text-red-400 text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider">Terlambat</span>;
  if (record.clockOut) return <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider">Tepat Waktu</span>;
  return <span className="bg-blue-500/10 text-blue-400 text-[9px] font-black px-2 py-1 rounded uppercase tracking-wider">Bekerja</span>;
};

const StatCard = ({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: 'blue' | 'emerald' | 'amber' }) => {
  const colors = {
    blue: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    amber: "text-amber-400 bg-amber-500/10 border-amber-500/20"
  };
  return (
    <div className="glass p-6 rounded-3xl border-l-4 border-l-transparent hover:border-l-current transition-all group">
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4", colors[color])}>
        {icon}
      </div>
      <div className={cn("font-orbitron text-4xl font-black leading-none", colors[color])}>{value}</div>
      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mt-2">{label}</div>
    </div>
  );
};

interface AdminEmployeeCardProps {
  employee: Employee;
  key?: string;
}

const AdminEmployeeCard = ({ employee }: AdminEmployeeCardProps) => {
  const { records } = useAttendance(employee.id);
  const stats = useMemo(() => getStats(records), [records]);
  const today = getTodayStr();
  const todayRec = records.find(r => r.date === today);

  return (
    <div className="glass p-6 rounded-3xl space-y-6 hover:border-blue-500/40 transition-all">
      <div className="flex items-center gap-4">
        <div className={cn("w-14 h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center text-white font-black text-xl shadow-lg", employee.colorClass)}>
          {employee.initials}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm">{employee.name}</h4>
            <span className={cn(
              "text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider",
              employee.role === 'Superadmin' ? "bg-indigo-500/10 text-indigo-400" :
              employee.role === 'Admin' ? "bg-amber-500/10 text-amber-400" : "bg-blue-500/10 text-blue-400"
            )}>
              {employee.role}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-slate-500 font-bold">{employee.id}</span>
            <div className="w-1 h-1 rounded-full bg-slate-700" />
            <span className={cn(
              "text-[9px] font-black uppercase tracking-wider",
              !todayRec ? "text-amber-400" : todayRec.clockOut ? "text-blue-400" : "text-emerald-400"
            )}>
              {!todayRec ? 'Belum Absen' : todayRec.clockOut ? 'Sudah Pulang' : 'Sedang Bekerja'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-slate-900/50 p-3 rounded-2xl text-center">
          <div className="font-orbitron text-lg font-black text-blue-300">{stats.total}</div>
          <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Hadir</div>
        </div>
        <div className="bg-slate-900/50 p-3 rounded-2xl text-center">
          <div className="font-orbitron text-lg font-black text-emerald-400">{stats.ontime}</div>
          <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Tepat</div>
        </div>
        <div className="bg-slate-900/50 p-3 rounded-2xl text-center">
          <div className="font-orbitron text-lg font-black text-amber-400">{stats.late}</div>
          <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1">Telat</div>
        </div>
      </div>
    </div>
  );
};

const Toast = ({ toast }: { toast: { msg: string; type: 'success' | 'error' | 'info' } | null }) => (
  <AnimatePresence>
    {toast && (
      <motion.div 
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 40 }}
        className={cn(
          "fixed top-6 right-6 z-[100] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border backdrop-blur-xl",
          toast.type === 'success' && "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
          toast.type === 'error' && "bg-red-500/10 border-red-500/30 text-red-400",
          toast.type === 'info' && "bg-blue-500/10 border-blue-500/30 text-blue-400"
        )}
      >
        {toast.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
        {toast.type === 'error' && <AlertCircle className="w-5 h-5" />}
        {toast.type === 'info' && <Info className="w-5 h-5" />}
        <span className="text-sm font-bold">{toast.msg}</span>
      </motion.div>
    )}
  </AnimatePresence>
);

const Modal = ({ modal, onClose }: { modal: { title: string; msg: string; onConfirm: () => void } | null; onClose: () => void }) => (
  <AnimatePresence>
    {modal && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-md"
        />
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="glass w-full max-w-sm p-8 rounded-[32px] relative z-10 text-center shadow-2xl"
        >
          <div className="w-16 h-16 mx-auto mb-6 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-400">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-black mb-2">{modal.title}</h3>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed">{modal.msg}</p>
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="flex-1 py-3 rounded-xl font-bold text-sm border border-blue-500/10 text-slate-400 hover:bg-blue-500/5 transition-all"
            >
              Batal
            </button>
            <button 
              onClick={modal.onConfirm}
              className="flex-1 py-3 rounded-xl font-bold text-sm bg-gradient-to-br from-red-600 to-red-500 text-white shadow-lg shadow-red-500/20 transition-all hover:-translate-y-0.5 active:scale-95"
            >
              Ya, Keluar
            </button>
          </div>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);
