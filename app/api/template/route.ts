import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function GET() {
  // Create workbook with sample template
  const wb = XLSX.utils.book_new();

  // Sheet 1: Requirement
  const reqData = [
    ['Req ID', 'Title', 'Category', 'Platform', 'Requestor', 'PIC', 'Status', 'Progress', 'Start Date', 'Due Date', 'Planned MD', 'Actual MD'],
    ['REQ-001', 'Implementasi Modul Payroll', 'Development', 'Odoo', 'HR Dept', 'Ahmad Fauzi', 'In Progress', 60, '2025-01-15', '2025-04-30', 20, 12],
    ['REQ-002', 'Dashboard Analytics Power BI', 'Analytics', 'Power BI', 'Finance Dept', 'Budi Santoso', 'Completed', 100, '2025-01-01', '2025-03-31', 15, 14],
    ['REQ-003', 'Migrasi Database Legacy', 'Migration', 'Infrastructure', 'IT Team', 'Citra Dewi', 'Backlog', 0, '2025-05-01', '2025-08-31', 30, 0],
  ];
  const reqSheet = XLSX.utils.aoa_to_sheet(reqData);
  reqSheet['!cols'] = [
    { wch: 12 }, { wch: 35 }, { wch: 15 }, { wch: 15 },
    { wch: 15 }, { wch: 15 }, { wch: 12 }, { wch: 10 },
    { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, reqSheet, 'Requirement');

  // Sheet 2: Resource Capacity
  const rcData = [
    ['Team', 'Month', 'Capacity MD'],
    ['Backend', '2025-01', 22],
    ['Backend', '2025-02', 20],
    ['Frontend', '2025-01', 22],
    ['Frontend', '2025-02', 20],
    ['DevOps', '2025-01', 18],
    ['DevOps', '2025-02', 18],
    ['QA', '2025-01', 20],
    ['QA', '2025-02', 20],
    ['Data', '2025-01', 19],
    ['Data', '2025-02', 19],
  ];
  const rcSheet = XLSX.utils.aoa_to_sheet(rcData);
  rcSheet['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, rcSheet, 'Resource Capacity');

  // Sheet 3: Delivery Target
  const dtData = [
    ['Month', 'Team', 'Target', 'Actual'],
    ['2025-01', 'Backend', 5, 5],
    ['2025-01', 'Frontend', 4, 3],
    ['2025-01', 'DevOps', 3, 3],
    ['2025-02', 'Backend', 5, 4],
    ['2025-02', 'Frontend', 4, 4],
    ['2025-02', 'DevOps', 3, 2],
  ];
  const dtSheet = XLSX.utils.aoa_to_sheet(dtData);
  dtSheet['!cols'] = [{ wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, dtSheet, 'Delivery Target');

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="dms_import_template.xlsx"',
    },
  });
}
