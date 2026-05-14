# Human Resource Management System (HRMS)
### Database Systems — 4th Semester Project Report
**Prepared by:** Syed Arham | **Date:** May 2026 | **Organization:** CPLC

---

## Table of Contents
1. [Introduction](#1-introduction)
2. [Entity-Relationship Diagram](#2-entity-relationship-diagram-erd)
3. [Normalized Schema](#3-normalized-schema)
4. [System Features](#4-system-features)
5. [Challenges](#5-challenges)
6. [Future Work](#6-future-work)

---

## 1. Introduction

### 1.1 Motivation

Manual HR processes — paper-based attendance, spreadsheet payroll, ad-hoc leave tracking — are error-prone, slow, and impossible to audit. This project was motivated by the need to digitize and centralize the complete employee lifecycle into one cohesive platform. The goal was to build a production-grade, multi-tenant HRMS that a real organization could adopt for managing its human resources end-to-end.

### 1.2 Tech Stack Used

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Database** | MySQL 8.0 (InnoDB) |
| **DB Driver** | `mysql2/promise` with connection pooling |
| **Authentication** | Custom HS256 JWT in HTTP-only cookies |
| **Password Hashing** | Node.js `crypto.scryptSync` |
| **Charts** | ApexCharts + react-apexcharts |
| **Calendar** | FullCalendar v6 |
| **File Uploads** | react-dropzone → `/public/uploads/` |
| **Notifications** | react-hot-toast |
| **Runtime** | Node.js 18+ |

### 1.3 Objectives Achieved

| # | Objective | Status |
|---|---|---|
| 1 | Multi-tenant architecture with `company_id` data isolation | ✅ |
| 2 | Super Admin portal — company registration & impersonation | ✅ |
| 3 | JWT-based auth with scrypt password hashing | ✅ |
| 4 | Complete 8-tab employee profile management | ✅ |
| 5 | Org structure (Departments, Designations, Locations) | ✅ |
| 6 | Attendance tracking with date/employee filtering | ✅ |
| 7 | Leave request & approval workflow | ✅ |
| 8 | Holiday calendar with CRUD | ✅ |
| 9 | Payroll periods and payslip generation | ✅ |
| 10 | Salary components (allowances, deductions, loans, overtime) | ✅ |
| 11 | Awards, Promotions, Warnings, Complaints modules | ✅ |
| 12 | Resignations and Terminations offboarding | ✅ |
| 13 | Company Events and Announcements | ✅ |
| 14 | Employee self-service (payslips, leave) — role-scoped | ✅ |
| 15 | Company branding (logo, theme, employee ID prefix) | ✅ |
| 16 | Forgot-password / reset-password flow | ✅ |

### 1.4 Limitations

- **No biometric integration** — Attendance is entered manually; no device sync.
- **No email service** — Reset tokens are generated but no SMTP is wired.
- **Single-schema multi-tenancy** — All tenants share one schema, isolated only by `company_id`; no DB-level row security.
- **No audit log** — No `audit_log` table tracking who changed what.
- **No automated payroll engine** — Payslips are manually created; no gross-to-net formula automation.
- **No pagination** — All records are fetched at once; large datasets may degrade performance.
- **Partial ESS** — Employee self-service exists but is not a fully polished dedicated portal.
- **No test suite** — No unit or integration tests written.
- **File storage not scalable** — Uploads go to local filesystem, not object storage.

---

## 2. Entity-Relationship Diagram (ERD)

![HRMS ERD Diagram](C:\Users\Syed Arham\.gemini\antigravity\brain\bb0e1efb-c4e2-4463-b277-6113509cae21\hrms-erd-diagram-2.png)

### Key Entity Relationships

```
COMPANY ──< USER_ACCOUNT >── EMPLOYEE      (1 company has many users/employees)
COMPANY ──< DEPARTMENT, DESIGNATION, LOCATION, SHIFT_TYPE, EMPLOYMENT_TYPE
COMPANY ──< COMPANY_TYPE                   (polymorphic type dictionary)
COMPANY ──< HOLIDAY, ANNOUNCEMENT, EVENT
COMPANY ──< PAYROLL_PERIOD ──< PAYSLIP >── EMPLOYEE

EMPLOYEE ──< ATTENDANCE
EMPLOYEE ──< LEAVE_REQUEST >── COMPANY_TYPE
EMPLOYEE ──< EMERGENCY_CONTACT
EMPLOYEE ──< EMPLOYEE_DOCUMENT
EMPLOYEE ──< WORK_EXPERIENCE, EDUCATION, EMPLOYEE_SKILL, EMPLOYEE_LANGUAGE
EMPLOYEE ──< SALARY_ALLOWANCE, SALARY_DEDUCTION, SALARY_OVERTIME, SALARY_LOAN
EMPLOYEE ──< AWARD, PROMOTION >── COMPANY_TYPE
EMPLOYEE ──< WARNING, RESIGNATION, TERMINATION
EMPLOYEE ──< COMPLAINT (both as reporter and as complaint_against)
```

### Cardinalities Summary

| Relationship | Cardinality |
|---|---|
| Company → Employees | 1 : N |
| Company → Departments | 1 : N |
| Employee → Attendance records | 1 : N |
| Employee → Leave requests | 1 : N |
| Payroll Period → Payslips | 1 : N |
| Employee → Payslips | 1 : N |
| Employee → Emergency Contacts | 1 : N |
| Employee → Documents | 1 : N |
| Company → Holidays | 1 : N |
| Employee → Complaints (reporter) | 1 : N |
| Employee → Complaints (against) | 1 : N (optional) |

---

## 3. Normalized Schema

The schema is designed to **Third Normal Form (3NF)**:
- **1NF**: All attributes are atomic; no repeating groups (qualifications split into separate tables).
- **2NF**: No partial dependencies; all non-key attributes depend on the full primary key.
- **3NF**: No transitive dependencies; `COMPANY_TYPE` normalizes all configurable type values.

### 3.1 Foundation Tables

```sql
COMPANY (
  company_id         INT PK AUTO_INCREMENT,
  company_name       VARCHAR(150) NOT NULL,
  email              VARCHAR(150) UNIQUE,
  phone              VARCHAR(30),
  address            TEXT,
  website            VARCHAR(255),
  logo_path          VARCHAR(255),
  employee_id_prefix VARCHAR(20) DEFAULT 'EMP',
  theme_color        VARCHAR(20),
  sidebar_style      VARCHAR(20),
  currency_code      VARCHAR(10),
  created_at         DATETIME DEFAULT CURRENT_TIMESTAMP
)

ROLE (
  role_id    INT PK AUTO_INCREMENT,
  role_name  VARCHAR(50) UNIQUE NOT NULL,
  description TEXT
)

USER_ACCOUNT (
  user_id               INT PK AUTO_INCREMENT,
  company_id            INT FK → COMPANY,
  employee_id           INT UNIQUE FK → EMPLOYEE (nullable),
  full_name             VARCHAR(150),
  username              VARCHAR(150) UNIQUE NOT NULL,
  password_hash         VARCHAR(255) NOT NULL,
  role_id               INT FK → ROLE,
  is_active             BOOLEAN DEFAULT TRUE,
  must_change_password  BOOLEAN DEFAULT FALSE,
  failed_login_attempts INT DEFAULT 0,
  last_login_at         DATETIME,
  password_changed_at   DATETIME,
  created_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME ON UPDATE CURRENT_TIMESTAMP
)
```

### 3.2 Organizational Structure Tables

```sql
DEPARTMENT (
  department_id INT PK, company_id INT FK, dept_name VARCHAR(100),
  manager_id INT FK → EMPLOYEE
)

DESIGNATION (
  designation_id INT PK, company_id INT FK, designation_name VARCHAR(100)
)

LOCATION (
  location_id INT PK, company_id INT FK, name VARCHAR(100),
  address TEXT, city VARCHAR(100), country VARCHAR(100)
)

SHIFT_TYPE (
  shift_type_id INT PK, company_id INT FK,
  name VARCHAR(100), start_time TIME, end_time TIME
)

EMPLOYMENT_TYPE (
  employment_type_id INT PK, company_id INT FK, name VARCHAR(100)
)

-- Polymorphic type dictionary
COMPANY_TYPE (
  type_id    INT PK AUTO_INCREMENT,
  company_id INT FK → COMPANY,
  category   VARCHAR(50),   -- 'leave_type','award_type','promotion_type', etc.
  name       VARCHAR(100)
)
```

### 3.3 Employee Core Table

```sql
EMPLOYEE (
  employee_id        INT PK AUTO_INCREMENT,
  employee_code      VARCHAR(30) UNIQUE,
  company_id         INT FK → COMPANY,
  user_id            INT FK → USER_ACCOUNT (nullable),
  first_name         VARCHAR(80),
  last_name          VARCHAR(80),
  dob                DATE,
  gender             VARCHAR(15),
  phone              VARCHAR(30),
  email              VARCHAR(150),
  hire_date          DATE,
  status             VARCHAR(20) DEFAULT 'Active',
  department_id      INT FK → DEPARTMENT,
  location_id        INT FK → LOCATION,
  designation_id     INT FK → DESIGNATION,
  employment_type_id INT FK → EMPLOYMENT_TYPE,
  shift_type_id      INT FK → SHIFT_TYPE,
  -- Address
  address_line1 VARCHAR(255), address_line2 VARCHAR(255),
  city VARCHAR(100), state VARCHAR(100), country VARCHAR(100), postal_code VARCHAR(20),
  -- Banking
  bank_name VARCHAR(150), account_holder VARCHAR(150),
  account_number VARCHAR(100), bank_code VARCHAR(50), bank_branch VARCHAR(150), tax_payer_id VARCHAR(80),
  -- Compensation
  basic_salary DECIMAL(12,2), hours_per_day INT DEFAULT 8,
  days_per_week INT DEFAULT 5, rate_per_hour DECIMAL(10,2),
  profile_image VARCHAR(255)
)
```

### 3.4 Employee Sub-Tables (1NF Decomposition)

```sql
EMERGENCY_CONTACT (contact_id PK, employee_id FK, name, relationship, phone)
EMPLOYEE_DOCUMENT (doc_id PK, employee_id FK, doc_type, file_path, upload_date)
WORK_EXPERIENCE   (exp_id PK, employee_id FK, company_name, job_title, from_date, to_date, comment)
EDUCATION         (edu_id PK, employee_id FK, level, institute, major, year, gpa, start_date, end_date)
EMPLOYEE_SKILL    (skill_id PK, employee_id FK, skill_name, years_of_experience, comments)
EMPLOYEE_LANGUAGE (lang_id PK, employee_id FK, language, fluency, comments)
```

### 3.5 Attendance & Leave Tables

```sql
ATTENDANCE (
  attendance_id INT PK, employee_id FK, work_date DATE,
  check_in TIME, check_out TIME, notes TEXT,
  status VARCHAR(20), source VARCHAR(30) DEFAULT 'Manual'
)

LEAVE_REQUEST (
  leave_id     INT PK, company_id FK, employee_id FK,
  leave_type_id FK → COMPANY_TYPE,
  start_date DATE, end_date DATE, reason TEXT,
  status VARCHAR(20) DEFAULT 'Pending', applied_on DATE
)

HOLIDAY (
  holiday_id INT PK, company_id FK,
  name VARCHAR(150), type VARCHAR(50),
  start_date DATE, end_date DATE, description TEXT
)
```

### 3.6 Payroll Tables

```sql
PAYROLL_PERIOD (
  period_id INT PK, company_id FK,
  title VARCHAR(150), frequency VARCHAR(30),
  start_date DATE, end_date DATE, pay_date DATE,
  notes TEXT, status VARCHAR(20) DEFAULT 'Draft'
)

PAYSLIP (
  payslip_id       INT PK, employee_id FK, period_id FK,
  basic_salary     DECIMAL(12,2), gross_salary DECIMAL(12,2),
  total_deductions DECIMAL(12,2), net_salary DECIMAL(12,2),
  generated_on DATE, notes TEXT
)

SALARY_ALLOWANCE (allowance_id PK, employee_id FK, type VARCHAR(80), amount DECIMAL(12,2), effective_date DATE)
SALARY_DEDUCTION (deduction_id PK, employee_id FK, type VARCHAR(80), amount DECIMAL(12,2), effective_date DATE)
SALARY_OVERTIME  (overtime_id PK, employee_id FK, hours DECIMAL(6,2), rate DECIMAL(10,2), work_date DATE)
SALARY_LOAN      (loan_id PK, employee_id FK, amount DECIMAL(12,2), monthly_deduction DECIMAL(10,2), start_date DATE, notes TEXT)
```

### 3.7 HR Action & Communication Tables

```sql
AWARD       (award_id PK, company_id FK, employee_id FK, award_type_id FK→COMPANY_TYPE, award_date, notes, status)
PROMOTION   (promotion_id PK, company_id FK, employee_id FK, promotion_type_id FK→COMPANY_TYPE, promotion_date, notes, status)
WARNING     (warning_id PK, company_id FK, employee_id FK, type, warning_date, subject, description, status)
COMPLAINT   (complaint_id PK, company_id FK, employee_id FK, type, complaint_date, complaint_against FK→EMPLOYEE, title, description, status)
RESIGNATION (resignation_id PK, company_id FK, employee_id FK, resignation_type_id FK→COMPANY_TYPE, resignation_date, last_working_date, notes, status)
TERMINATION (termination_id PK, company_id FK, employee_id FK, type, termination_date, notice_date, description, status)
ANNOUNCEMENT (announcement_id PK, company_id FK, title, description, announcement_date, status)
EVENT       (event_id PK, company_id FK, title, description, start_date, end_date, location, status)
```

---

## 4. System Features

### 4.1 Super Admin Portal
- Register companies in a single atomic DB transaction (company row + admin user account)
- List all registered tenants
- Impersonate any company's Admin without knowing their password (`/api/super-admin/impersonate`)
- Delete a company and all associated data

### 4.2 Authentication
- Login via email + password; scrypt hash verification using timing-safe comparison
- Custom HS256 JWT stored in HTTP-only cookie (`hrms_session`, 8-hour TTL)
- Role-based redirect: Super Admin → `/super-admin/companies`, Others → `/dashboard`
- Forgot-password token generation and reset-password flow
- `must_change_password` flag enforces password update on first login

### 4.3 Company Settings & Branding
- Update company profile (name, email, phone, address, website)
- Upload company logo
- Configure Employee ID prefix (e.g., `ACME` → `ACME-0001`)
- Theme color and sidebar style per company

### 4.4 User Management
- Full CRUD for user accounts, scoped to company
- Toggle login status (Enabled / Disabled)
- Link user accounts to employee profiles
- Admin cannot delete their own account (API + UI guard)
- Admin-initiated password reset

### 4.5 Employee Management — 8-Tab Profile

| Tab | Data Captured |
|---|---|
| Personal Info | Name, DOB, Gender, Hire Date, Dept, Designation, Location, Status |
| Contact | Address (full), Emergency Contact (name, relationship, phone) |
| Qualifications | Work Experience, Education, Skills, Languages |
| Dependents & Reporting | Supervisors, Subordinates |
| Banking | Bank name, Account no, BIC, Branch, Tax ID |
| Hours & Rate | Basic Salary, Hrs/Day, Days/Week, Rate/Hr |
| Documents | Typed document uploads |
| Avatar | Profile photo upload |

- Auto-generated employee code from company prefix
- Real-time search + filter by department and location
- Emergency contact and document upload in same creation flow

### 4.6 Organization Structure
- CRUD Departments, Designations, Locations, Shift Types, Employment Types
- Visual organization tree showing reporting hierarchy
- Working-days configuration per company

### 4.7 Attendance Management
- Manual entry per employee per work date (check-in/out, status, notes)
- Filter by employee ID and work date
- Employee role automatically scoped to their own records only

### 4.8 Leave Management
- Configurable leave types via `COMPANY_TYPE` dictionary
- Submit leave requests (admin or employee)
- Approve / Reject / Cancel status workflow
- Employees can only submit for themselves (role-enforced at API level)

### 4.9 Holiday Calendar
- CRUD holidays with name, type, date range, description
- FullCalendar view (day/week/month/list)
- Full company isolation

### 4.10 Payroll & Payslips
- Define payroll periods (title, frequency: Weekly/Bi-weekly/Monthly, pay date)
- Generate payslips per employee per period (basic, gross, deductions, net)
- Salary component setup: Allowances, Deductions, Overtime, Loans per employee
- Employee self-service payslip viewing (role-scoped)

### 4.11 HR Lifecycle Modules

| Module | Purpose |
|---|---|
| **Awards** | Record employee recognitions by type and date |
| **Promotions** | Track career advancements with type and date |
| **Warnings** | Issue formal warnings with subject and description |
| **Complaints** | Log complaints (with optional "complaint against" employee) |
| **Resignations** | Track voluntary exits with last working date |
| **Terminations** | Record involuntary exits with notice date |

### 4.12 Communication
- **Announcements**: Company-wide notices with date and status
- **Events**: Company events with full location and date range

---

## 5. Challenges

### 5.1 Manual Multi-Tenancy Enforcement
MySQL has no row-level security. Every single API route must manually append `AND company_id = ?` to every query. One missed clause would expose another tenant's data. This required constant discipline and code review.

### 5.2 Custom JWT Implementation
Rather than using NextAuth or `jose`, a hand-written HS256 JWT was implemented using Node.js `crypto`. Handling base64url encoding, HMAC signing, timing-safe comparison, and token expiry correctly from scratch was error-prone and required careful testing.

### 5.3 Schema Evolution Without Migrations
New modules added mid-project (awards, salary components, complaints) required altering tables. Without a migration tool (Flyway, Liquibase), schema drift caused column-mismatch runtime errors in existing routes that were only caught at runtime.

### 5.4 Polymorphic Type Dictionary Trade-offs
Using a single `COMPANY_TYPE` table with a `category` discriminator for all configurable types (leave types, award types, promotion types, etc.) is flexible but makes joins less readable and adds type-safety risk if the `category` string is misspelled.

### 5.5 Next.js App Router Runtime Constraint
The App Router defaults to the Edge runtime, which blocks `mysql2` and Node.js `crypto`. Adding `export const runtime = "nodejs"` was required in every API route. Missing this caused completely silent failures — requests simply returned no data with no error.

### 5.6 Duplicate Auth Helper Code
`getAuthSession()` and `getCompanyId()` were duplicated in many route files before being extracted to `src/lib/api-helpers.ts`. Several older route files still contain inline copies, creating inconsistency.

### 5.7 File Storage Scalability
All uploads (logos, employee documents) go to `/public/uploads/` on the local filesystem. This does not survive container restarts and cannot scale horizontally across multiple Node.js instances.

---

## 6. Future Work

### 6.1 Full Employee Self-Service Portal (ESS)
A polished, dedicated employee-facing interface for leave applications, payslip downloads, profile updates, and attendance history — completely separate from the admin dashboard.

### 6.2 Automated Payroll Calculation Engine
An engine that automatically fetches the period's attendance data, applies the employee's salary structure (basic + allowances − deductions − absent-day penalties + overtime), and generates payslips in one click.

### 6.3 Recruitment & Applicant Tracking (ATS)
Job postings, candidate applications, interview scheduling, and a one-click "Convert to Employee" action upon hiring.

### 6.4 Performance Management
Goal/KPI setting per employee, periodic appraisal cycles with ratings and comments, linked to salary revision workflows.

### 6.5 Training & Development (L&D)
Training program management, enrollment tracking, and per-employee certification records.

### 6.6 Audit Logs
An `AUDIT_LOG` table recording every data change (table, record ID, old value, new value, changed by, timestamp) for compliance and forensic review.

### 6.7 Analytics Dashboard
Real-time KPI widgets (headcount, turnover rate, absenteeism), department-wise salary charts, attendance heatmaps, and exportable reports.

### 6.8 Email Notifications (SMTP)
Integration with SendGrid / AWS SES for leave approval emails, password reset links, and payslip delivery.

### 6.9 Object Storage for Files
Replace local `/public/uploads/` with S3-compatible storage (MinIO, AWS S3, Cloudflare R2) for persistence and horizontal scalability.

### 6.10 Biometric / Time-Clock Integration
A REST endpoint for biometric devices to push clock-in/clock-out events, auto-creating attendance records.

### 6.11 Mobile App
A React Native or PWA companion for employees to access leave, payslips, and attendance on mobile.

### 6.12 Statutory Payroll Compliance
Location-specific tax rules and deductions (e.g., EOBI, income tax slabs for Pakistan), configurable per company location.