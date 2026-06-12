// ============================================================
// Core Entity Types
// ============================================================

export interface User {
  id: number;
  username: string;
  role: 'admin' | 'viewer';
  created_at: string;
}

export interface Dashboard {
  id: number;
  name: string;
  description: string;
  color: string;
  is_archived: number; // 0 or 1
  created_by: number;
  created_at: string;
  updated_at: string;
  creator_name?: string;
}

export interface Requirement {
  id: number;
  dashboard_id: number;
  req_id: string;
  title: string;
  category: string;
  platform: string;
  requestor: string;
  pic: string;
  status: RequirementStatus;
  progress: number;
  start_date: string;
  due_date: string;
  planned_md: number;
  actual_md: number;
  created_at: string;
  updated_at: string;
  // computed
  variance?: number;
  is_overdue?: boolean;
}

export interface ResourceCapacity {
  id: number;
  dashboard_id: number;
  team: string;
  month: string; // YYYY-MM format
  capacity_md: number;
}

export interface DeliveryTarget {
  id: number;
  dashboard_id: number;
  month: string; // YYYY-MM format
  team: string;
  target: number;
  actual: number;
}

export interface ImportHistory {
  id: number;
  dashboard_id: number;
  filename: string;
  imported_by: number;
  total_rows: number;
  inserted_rows: number;
  updated_rows: number;
  error_rows: number;
  status: 'success' | 'partial' | 'failed';
  errors_json: string;
  created_at: string;
  importer_name?: string;
}

// ============================================================
// Enum / Value Types
// ============================================================

export type RequirementStatus =
  | 'Backlog'
  | 'In Progress'
  | 'Completed'
  | 'On Hold'
  | 'Cancelled';

export const REQUIREMENT_STATUSES: RequirementStatus[] = [
  'Backlog',
  'In Progress',
  'Completed',
  'On Hold',
  'Cancelled',
];

export const PLATFORMS = [
  'CIS',
  'Odoo',
  'CRM',
  'Power BI',
  'Infrastructure',
  'Network',
  'Security',
  'Other',
] as const;

export type Platform = (typeof PLATFORMS)[number];

export const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'] as const;
export const SEMESTERS = ['S1', 'S2'] as const;

export const MONTHS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

// ============================================================
// Filter Types
// ============================================================

export interface FilterState {
  year: string;
  quarter: string;
  semester: string;
  month: string;
  platform: string;
  status: string;
  pic: string;
  category: string;
}

export const DEFAULT_FILTERS: FilterState = {
  year: new Date().getFullYear().toString(),
  quarter: '',
  semester: '',
  month: '',
  platform: '',
  status: '',
  pic: '',
  category: '',
};

// ============================================================
// KPI Types
// ============================================================

export interface KPIData {
  totalInitiative: number;
  inProgress: number;
  completed: number;
  overdue: number;
  achievementPercent: number;
  plannedMD: number;
  actualMD: number;
  mdVariance: number;
  deliveryHealth: number;
}

// ============================================================
// Chart Data Types
// ============================================================

export interface StatusChartData {
  name: string;
  value: number;
  color: string;
}

export interface PlatformChartData {
  platform: string;
  count: number;
  completed: number;
  inProgress: number;
}

export interface ResourceUtilizationData {
  month: string;
  team: string;
  capacity: number;
  actual: number;
  utilization: number;
}

export interface DeliveryTimelineData {
  month: string;
  target: number;
  actual: number;
  achievement: number;
}

// ============================================================
// Import Types
// ============================================================

export interface ImportPreviewRow {
  rowIndex: number;
  req_id: string;
  title: string;
  category: string;
  platform: string;
  requestor: string;
  pic: string;
  status: string;
  progress: string | number;
  start_date: string;
  due_date: string;
  planned_md: string | number;
  actual_md: string | number;
  errors: string[];
  isUpdate?: boolean;
}

export interface ImportPreviewResult {
  rows: ImportPreviewRow[];
  totalRows: number;
  validRows: number;
  errorRows: number;
  updateRows: number;
  insertRows: number;
}

export interface ResourcePreviewRow {
  rowIndex: number;
  team: string;
  month: string;
  capacity_md: string | number;
  errors: string[];
}

export interface DeliveryPreviewRow {
  rowIndex: number;
  month: string;
  team: string;
  target: string | number;
  actual: string | number;
  errors: string[];
}

// ============================================================
// API Response Types
// ============================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ============================================================
// Auth Types
// ============================================================

export interface AuthPayload {
  userId: number;
  username: string;
  role: 'admin' | 'viewer';
}

export interface LoginCredentials {
  username: string;
  password: string;
}
