import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, isAfter } from 'date-fns';
import { RequirementStatus } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format date string to display format
export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy');
  } catch {
    return dateStr;
  }
}

// Format number with comma separator
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) return '0';
  return new Intl.NumberFormat('id-ID').format(num);
}

// Format percentage
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

// Get status badge color classes
export function getStatusColor(status: RequirementStatus | string): string {
  const colors: Record<string, string> = {
    'Backlog': 'bg-slate-100 text-slate-700 border-slate-200',
    'In Progress': 'bg-blue-100 text-blue-700 border-blue-200',
    'Completed': 'bg-green-100 text-green-700 border-green-200',
    'On Hold': 'bg-amber-100 text-amber-700 border-amber-200',
    'Cancelled': 'bg-red-100 text-red-700 border-red-200',
  };
  return colors[status] || 'bg-gray-100 text-gray-700 border-gray-200';
}

// Get month label from YYYY-MM format
export function getMonthLabel(monthStr: string): string {
  const months: Record<string, string> = {
    '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
    '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
    '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
  };
  const parts = monthStr.split('-');
  if (parts.length === 2) {
    return months[parts[1]] || monthStr;
  }
  return monthStr;
}

// Check if a date is overdue
export function isOverdue(dueDateStr: string, status: string): boolean {
  if (!dueDateStr) return false;
  if (status === 'Completed' || status === 'Cancelled') return false;
  try {
    return isAfter(new Date(), parseISO(dueDateStr));
  } catch {
    return false;
  }
}

// Get quarter from month number (1-12)
export function getQuarter(month: number): string {
  if (month <= 3) return 'Q1';
  if (month <= 6) return 'Q2';
  if (month <= 9) return 'Q3';
  return 'Q4';
}

// Get semester from month number (1-12)
export function getSemester(month: number): string {
  return month <= 6 ? 'S1' : 'S2';
}

// Get months in a quarter
export function getMonthsInQuarter(quarter: string): string[] {
  const map: Record<string, string[]> = {
    'Q1': ['01', '02', '03'],
    'Q2': ['04', '05', '06'],
    'Q3': ['07', '08', '09'],
    'Q4': ['10', '11', '12'],
  };
  return map[quarter] || [];
}

// Get months in a semester
export function getMonthsInSemester(semester: string): string[] {
  const map: Record<string, string[]> = {
    'S1': ['01', '02', '03', '04', '05', '06'],
    'S2': ['07', '08', '09', '10', '11', '12'],
  };
  return map[semester] || [];
}

// Generate a unique ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// Parse Excel serial date to date string
export function excelSerialToDate(serial: number): string {
  if (!serial || isNaN(serial)) return '';
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  const date = new Date(utc_value * 1000);
  return format(date, 'yyyy-MM-dd');
}

// Truncate string
export function truncate(str: string, maxLength: number): string {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength) + '...';
}

// Calculate delivery health score
export function calcDeliveryHealth(target: number, actual: number): number {
  if (target === 0) return 100;
  return Math.min(100, Math.round((actual / target) * 100));
}

// Dashboard color options
export const DASHBOARD_COLORS = [
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#a855f7', // purple
  '#ec4899', // pink
  '#10b981', // emerald
  '#14b8a6', // teal
  '#f59e0b', // amber
  '#ef4444', // red
  '#64748b', // slate
];

// Status chart colors
export const STATUS_COLORS: Record<string, string> = {
  'Backlog': '#94a3b8',
  'In Progress': '#3b82f6',
  'Completed': '#10b981',
  'On Hold': '#f59e0b',
  'Cancelled': '#ef4444',
};

// Platform chart colors
export const PLATFORM_COLORS = [
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#14b8a6',
  '#94a3b8',
];
