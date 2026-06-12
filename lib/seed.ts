import { getDb } from './db';
import bcrypt from 'bcryptjs';

const TEAMS = ['Backend', 'Frontend', 'DevOps', 'QA', 'Data'];
const IT_CATEGORIES = ['Development', 'Integration', 'Infrastructure', 'Security', 'Analytics', 'Maintenance', 'Migration'];
const PLATFORMS = ['CIS', 'Odoo', 'CRM', 'Power BI', 'Infrastructure', 'Network', 'Security', 'Other'];
const PICS = ['Ahmad Fauzi', 'Budi Santoso', 'Citra Dewi', 'Dian Pratama', 'Eka Wulandari', 'Fajar Nugroho', 'Gita Permata', 'Hendra Wijaya'];
const REQUESTORS = ['Finance Dept', 'HR Dept', 'Operations', 'Sales Team', 'IT Team', 'Management', 'Marketing', 'Logistics'];
const STATUSES = ['Backlog', 'In Progress', 'Completed', 'On Hold', 'Cancelled'] as const;

const IT_PROJECTS_1 = [
  'Implementasi Modul Payroll Odoo', 'Integrasi CRM dengan ERP', 'Dashboard Analitik Power BI Finance',
  'Migrasi Database Legacy ke Cloud', 'Setup Infrastruktur Kubernetes', 'Pengembangan API Gateway',
  'Implementasi SSO LDAP', 'Monitoring System Grafana + Prometheus', 'Automation Testing Pipeline CI/CD',
  'Security Audit & Penetration Test', 'Pengembangan Mobile App CIS', 'Integrasi Payment Gateway',
  'Optimasi Query Database Oracle', 'Backup & Disaster Recovery Plan', 'Network Segmentation VLAN',
  'Implementasi WAF (Web Application Firewall)', 'Data Warehouse Setup', 'ETL Pipeline Development',
  'Upgrade Server Infrastructure', 'CRM Customization Module', 'Odoo HR Module Enhancement',
  'Power BI Report Automation', 'API Documentation Swagger', 'Load Balancer Configuration',
  'SSL Certificate Management', 'Log Management ELK Stack', 'Redis Cache Implementation',
  'Microservices Architecture Migration', 'Docker Containerization', 'Firewall Policy Review',
  'Active Directory Cleanup', 'Email Server Migration', 'VPN Infrastructure Upgrade',
  'Inventory System Integration', 'Reporting Dashboard Real-time'
];

const IT_PROJECTS_2 = [
  'Network Infrastructure Overhaul', 'Firewall Upgrade Fortigate', 'SD-WAN Implementation',
  'Core Switch Replacement', 'Wireless Network Expansion', 'NOC Dashboard Setup',
  'BGP Route Optimization', 'MPLS Circuit Deployment', 'Bandwidth Monitoring NMS',
  'Network Security Policy Update', 'IPv6 Migration Planning', 'QoS Configuration Review',
  'Data Center Relocation', 'UPS & Power Management', 'Structured Cabling Upgrade',
  'Disaster Recovery Site Setup', 'Remote Access VPN Update', 'Zero Trust Network Access',
  'Network Automation Ansible', 'SIEM Platform Implementation', 'Endpoint Detection & Response',
  'Vulnerability Management Platform', 'Identity & Access Management', 'Cloud Security Posture',
  'DDoS Mitigation Setup', 'Email Security Gateway', 'DNS Security (DNSSEC)',
  'Patch Management Automation', 'Compliance Audit ISO27001', 'Security Awareness Training',
  'Incident Response Playbook', 'Threat Intelligence Platform', 'PAM Solution Implementation',
  'Container Security Scanning', 'Cloud WAF Configuration'
];

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFrom<T>(arr: readonly T[] | T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDate(start: Date, end: Date): string {
  const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return d.toISOString().split('T')[0];
}

function getStatusForProgress(progress: number): typeof STATUSES[number] {
  if (progress === 100) return 'Completed';
  if (progress === 0) return randomFrom(['Backlog', 'On Hold', 'Cancelled'] as const);
  if (progress > 0) return randomFrom(['In Progress', 'On Hold'] as const);
  return 'Backlog';
}

export function seedDatabase() {
  const db = getDb();

  // Check if already seeded
  const existing = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existing.count > 0) {
    console.log('Database already seeded, skipping...');
    return;
  }

  console.log('Seeding database...');

  // Create users
  const adminHash = bcrypt.hashSync('admin123', 10);
  const viewerHash = bcrypt.hashSync('viewer123', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)
  `);

  const adminId = (insertUser.run('admin', adminHash, 'admin')).lastInsertRowid as number;
  insertUser.run('viewer', viewerHash, 'viewer');

  console.log('Created users: admin, viewer');

  // Create dashboards
  const insertDashboard = db.prepare(`
    INSERT INTO dashboards (name, description, color, created_by) VALUES (?, ?, ?, ?)
  `);

  const dash1Id = (insertDashboard.run(
    'IT Project 2025',
    'Dashboard monitoring progress project IT tahun 2025',
    '#3b82f6',
    adminId
  )).lastInsertRowid as number;

  const dash2Id = (insertDashboard.run(
    'Infrastructure 2025',
    'Dashboard monitoring infrastruktur dan network tahun 2025',
    '#6366f1',
    adminId
  )).lastInsertRowid as number;

  console.log('Created dashboards');

  // Seed requirements for dashboard 1
  const insertReq = db.prepare(`
    INSERT INTO requirements 
    (dashboard_id, req_id, title, category, platform, requestor, pic, status, progress, start_date, due_date, planned_md, actual_md)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedReqs = db.transaction((dashId: number, projects: string[], prefix: string) => {
    for (let i = 0; i < projects.length; i++) {
      const progress = randomBetween(0, 100);
      const status = getStatusForProgress(progress);
      const startDate = randomDate(new Date('2025-01-01'), new Date('2025-06-30'));
      const daysToAdd = randomBetween(30, 180);
      const dueDate = new Date(new Date(startDate).getTime() + daysToAdd * 86400000).toISOString().split('T')[0];
      const plannedMD = randomBetween(3, 40);
      const actualMD = status === 'Completed'
        ? plannedMD + randomBetween(-5, 8)
        : Math.round(plannedMD * (progress / 100) * (0.8 + Math.random() * 0.4));

      insertReq.run(
        dashId,
        `${prefix}-${String(i + 1).padStart(3, '0')}`,
        projects[i],
        randomFrom(IT_CATEGORIES),
        randomFrom(PLATFORMS),
        randomFrom(REQUESTORS),
        randomFrom(PICS),
        status,
        progress,
        startDate,
        dueDate,
        plannedMD,
        Math.max(0, actualMD)
      );
    }
  });

  seedReqs(dash1Id, IT_PROJECTS_1, 'REQ');
  seedReqs(dash2Id, IT_PROJECTS_2, 'INF');

  console.log('Created requirements');

  // Seed resource capacity for both dashboards
  const insertCapacity = db.prepare(`
    INSERT OR IGNORE INTO resource_capacity (dashboard_id, team, month, capacity_md)
    VALUES (?, ?, ?, ?)
  `);

  const seedCapacity = db.transaction((dashId: number) => {
    for (const team of TEAMS) {
      for (let m = 1; m <= 12; m++) {
        const month = `2025-${String(m).padStart(2, '0')}`;
        const capacity = randomBetween(18, 25);
        insertCapacity.run(dashId, team, month, capacity);
      }
    }
  });

  seedCapacity(dash1Id);
  seedCapacity(dash2Id);

  console.log('Created resource capacity');

  // Seed delivery targets for both dashboards
  const insertDelivery = db.prepare(`
    INSERT OR IGNORE INTO delivery_target (dashboard_id, month, team, target, actual)
    VALUES (?, ?, ?, ?, ?)
  `);

  const seedDelivery = db.transaction((dashId: number) => {
    for (let m = 1; m <= 12; m++) {
      const month = `2025-${String(m).padStart(2, '0')}`;
      for (const team of TEAMS) {
        const target = randomBetween(3, 8);
        const isFuture = m > new Date().getMonth() + 1;
        const actual = isFuture ? 0 : randomBetween(Math.max(0, target - 2), target + 1);
        insertDelivery.run(dashId, month, team, target, actual);
      }
    }
  });

  seedDelivery(dash1Id);
  seedDelivery(dash2Id);

  console.log('Created delivery targets');
  console.log('Seeding complete!');
}

// Auto-seed on import (for API route usage)
export function ensureSeeded() {
  try {
    seedDatabase();
  } catch (err) {
    console.error('Seed error:', err);
  }
}
