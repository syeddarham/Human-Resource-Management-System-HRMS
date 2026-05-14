# Software Requirements Specification

## Human Resource Management System (HRMS)

---

| Field | Detail |
|---|---|
| **Document Version** | 1.0 |
| **Date** | May 4, 2026 |
| **Prepared By** | Syed Arham |
| **Organization** | CPLC — 4th Semester DBS Project |
| **Status** | Draft |

---

## Table of Contents

1. Introduction  
   1.1 Purpose · 1.2 Scope · 1.3 Definitions · 1.4 References · 1.5 Overview  
2. Overall Description  
   2.1 Product Perspective · 2.2 Product Functions · 2.3 User Classes · 2.4 Operating Environment · 2.5 Constraints · 2.6 Assumptions  
3. System Features (Functional Requirements)  
4. External Interface Requirements  
5. Non-Functional Requirements  
6. Other Requirements  

---

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) describes the functional and non-functional requirements for the **Human Resource Management System (HRMS)**. It is intended for the development team, database designers, and project evaluators. This document follows the **IEEE 830-1998** standard.

### 1.2 Scope

The HRMS is a multi-tenant, web-based application that enables organizations to manage their entire human resource lifecycle. The system supports:

- **Super Admin** management of multiple companies (tenants)
- **Company Admin** management of users, employees, departments, designations, locations, attendance, payroll, and leave
- **Employee Self-Service** (planned for future phase)

The system is built as a **Next.js 14** web application backed by a **MySQL 8.0** relational database.

### 1.3 Definitions, Acronyms, and Abbreviations

| Term | Definition |
|---|---|
| HRMS | Human Resource Management System |
| SRS | Software Requirements Specification |
| Super Admin | System-level administrator managing all companies |
| Admin | Company-level administrator managing one company |
| Employee | A person formally employed and registered in the system |
| User Account | A login credential record; may or may not be linked to an employee |
| Tenant | A registered company using the HRMS platform |
| JWT | JSON Web Token — used for session authentication |
| API | Application Programming Interface |
| CRUD | Create, Read, Update, Delete |
| EID | Employee ID — auto-generated using the company's prefix |
| BIC | Bank Identifier Code (SWIFT code) |

### 1.4 References

- IEEE Std 830-1998 — IEEE Recommended Practice for Software Requirements Specifications
- Next.js 14 Documentation — https://nextjs.org/docs
- MySQL 8.0 Reference Manual — https://dev.mysql.com/doc/

### 1.5 Overview

Section 2 describes the product and its context. Section 3 details all functional requirements by feature. Sections 4 and 5 cover interface and non-functional requirements.

---

## 2. Overall Description

### 2.1 Product Perspective

The HRMS is a standalone web application that replaces manual HR processes. It is a multi-tenant system where one Super Admin manages multiple company accounts, and each company has its own isolated Admin.

**Architecture:**
```
Browser (Next.js Frontend)
        │
        ▼
Next.js App Router (API Routes — Node.js)
        │
        ▼
MySQL 8.0 Database (single schema, company_id-scoped)
```

All company data is isolated by `company_id`. No tenant can access another tenant's data.

### 2.2 Product Functions

| # | Module |
|---|---|
| 1 | Super Admin Portal — Company registration, login delegation |
| 2 | Authentication — Secure login, JWT cookie sessions, logout |
| 3 | Admin Settings — Company profile, branding, employee ID prefix |
| 4 | User Management — CRUD, login enable/disable |
| 5 | Employee Management — 8-section employee profiles |
| 6 | Department, Designation & Location Management |
| 7 | Organization Structure — Visual hierarchy |
| 8 | Attendance — Shifts, attendance logs |
| 9 | Leave Management — Types, applications, balances |
| 10 | Payroll — Salary setup, payroll runs, payslips |

### 2.3 User Classes and Characteristics

| User Class | Description | Access Level |
|---|---|---|
| **Super Admin** | Platform owner; manages all companies | Full system |
| **Company Admin** | Owner/manager of one company | Full within their company |
| **Employee** *(future)* | Self-service portal for own data | Own profile only |

### 2.4 Operating Environment

- **Client:** Modern web browser (Chrome, Firefox, Edge, Safari)
- **Server:** Node.js 18+ (Next.js App Router)
- **Database:** MySQL 8.0
- **OS:** Windows / Linux

### 2.5 Design and Implementation Constraints

- Must use **Next.js 14 App Router** with server-side API routes
- Authentication via **HTTP-only JWT cookies** (no localStorage)
- All DB queries must be **company_id-scoped** for isolation
- Employee ID format: `{PREFIX}-{NNNN}` (e.g., `EMP-0001`)
- No heavy external UI libraries; inline SVGs for icons

### 2.6 Assumptions and Dependencies

- Each company has exactly one Admin user at creation; Admin is **not** auto-created as an employee
- A `user_account` may exist without a linked `employee` record
- Departments, Designations, Locations, and Shifts must be created before assigning to employees

---

## 3. System Features (Functional Requirements)

---

### 3.1 Authentication

| ID | Requirement |
|---|---|
| FR-AUTH-01 | System shall accept username (email) and password on the login page |
| FR-AUTH-02 | On success, system shall set an HTTP-only JWT session cookie |
| FR-AUTH-03 | Super Admins redirect to `/super-admin/companies`; Company Admins to `/dashboard` |
| FR-AUTH-04 | Invalid credentials shall return 401 with an error message |
| FR-AUTH-05 | Logout shall clear the session cookie |
| FR-AUTH-06 | Protected routes shall redirect unauthenticated users to login |

---

### 3.2 Super Admin — Company Management

| ID | Requirement |
|---|---|
| FR-SA-01 | Super Admin shall view a list of all registered companies |
| FR-SA-02 | Super Admin shall create a company: Company Name, Admin First Name, Last Name, Email, Password |
| FR-SA-03 | Company creation shall auto-create an Admin **user account** only (not an employee) |
| FR-SA-04 | Super Admin shall directly log in to any company's admin portal |
| FR-SA-05 | Super Admin shall delete a company and all associated data |
| FR-SA-06 | System shall prevent duplicate company email registrations |

---

### 3.3 Admin — Company Settings

| ID | Requirement |
|---|---|
| FR-SET-01 | Admin shall update company name, email, address, phone, website |
| FR-SET-02 | Admin shall upload a company logo |
| FR-SET-03 | Admin shall configure branding: theme color, sidebar style |
| FR-SET-04 | Admin shall set an **Employee ID Prefix** (e.g., "EMP") |
| FR-SET-05 | A real-time preview shall display (e.g., `EMP-0001`) |

---

### 3.4 Admin — User Management

| ID | Requirement |
|---|---|
| FR-USR-01 | Admin shall view all user accounts scoped to their company |
| FR-USR-02 | List shall be searchable by name, email, and phone |
| FR-USR-03 | Admin shall create a user: Full Name, Email, Phone, Password, Confirm Password, Login Status |
| FR-USR-04 | Admin shall edit any user's details |
| FR-USR-05 | Admin shall toggle user login status (Enabled / Disabled) |
| FR-USR-06 | Admin shall delete a user account |
| FR-USR-07 | System shall **prevent Admin from deleting their own account** (UI hides button; API returns 403) |
| FR-USR-08 | Passwords shall be stored as salted hashes — never plaintext |

---

### 3.5 Employee Management

#### 3.5.1 Employee Directory

| ID | Requirement |
|---|---|
| FR-EMP-01 | Display a table of all employees: Name, ID, Department, Location, Designation, Status, Date Joined |
| FR-EMP-02 | Support real-time search by name, email, employee code |
| FR-EMP-03 | Each row shall have View, Edit, Delete actions |
| FR-EMP-04 | Employee ID auto-generated as `{PREFIX}-{NNNN}` on creation |

#### 3.5.2 Tab 1 — Personal Information

| ID | Requirement |
|---|---|
| FR-EMP-10 | Employee ID field displays auto-generated code (read-only) |
| FR-EMP-11 | Admin links employee to an existing user via search (only unlinked users shown) |
| FR-EMP-12 | Required: First Name, Last Name, DOB, Gender, Date of Joining |
| FR-EMP-13 | Employment fields: Location, Department, Designation, Employment Type, Shift, Status |

#### 3.5.3 Tab 2 — Contact Details

| ID | Requirement |
|---|---|
| FR-EMP-20 | Required: Address Line 1, City, State, Country, Postal Code |
| FR-EMP-21 | Emergency Contact required: Name, Relationship, Phone (international format) |

#### 3.5.4 Tab 3 — Qualifications

| ID | Requirement |
|---|---|
| FR-EMP-30 | Multiple **Work Experience** entries: Company, Job Title, From, To, Comment |
| FR-EMP-31 | Multiple **Education** entries: Level, Institute, Major, Year, GPA, Start Date, End Date |
| FR-EMP-32 | Multiple **Skills**: Skill Name, Years of Experience, Comments |
| FR-EMP-33 | Multiple **Languages**: Language, Fluency Level, Comments |
| FR-EMP-34 | All entries support inline Add, Edit, Remove |

#### 3.5.5 Tab 4 — Dependents & Reporting

| ID | Requirement |
|---|---|
| FR-EMP-40 | Add Dependents: Name (employee search), Relationship |
| FR-EMP-41 | Add Supervisors: Employee, Reporting Name, Reporting Method |
| FR-EMP-42 | Add Subordinates: Employee, Reporting Name, Reporting Method |

#### 3.5.6 Tab 5 — Banking Information

| ID | Requirement |
|---|---|
| FR-EMP-50 | Required: Bank Name, Account Holder, Account Number, BIC, Branch |
| FR-EMP-51 | Optional: Tax Payer ID |

#### 3.5.7 Tab 6 — Hours & Rate

| ID | Requirement |
|---|---|
| FR-EMP-60 | Required: Basic Salary |
| FR-EMP-61 | Optional: Hours Per Day (default 8), Days Per Week (default 5), Rate Per Hour |

#### 3.5.8 Tab 7 — Documents

| ID | Requirement |
|---|---|
| FR-EMP-70 | Upload documents with Document Type and File |
| FR-EMP-71 | Document types sourced from company's configured type list |
| FR-EMP-72 | Multiple documents per employee; each removable |

---

### 3.6 Organizational Data

| ID | Requirement |
|---|---|
| FR-ORG-01 | Admin shall CRUD Departments |
| FR-ORG-02 | Admin shall CRUD Designations |
| FR-ORG-03 | Admin shall CRUD Locations |
| FR-ORG-04 | Admin shall view a visual Organization Tree |

---

### 3.7 Attendance Management

| ID | Requirement |
|---|---|
| FR-ATT-01 | Admin shall define Shifts (name, start time, end time) |
| FR-ATT-02 | System shall record daily attendance per employee |
| FR-ATT-03 | Attendance shall be filterable by date range and employee |

---

### 3.8 Leave Management

| ID | Requirement |
|---|---|
| FR-LV-01 | Admin shall define Leave Types (Annual, Sick, Casual, etc.) |
| FR-LV-02 | Employees submit leave applications with type, dates, reason |
| FR-LV-03 | Admin shall approve or reject leave applications |
| FR-LV-04 | System shall track leave balances per employee per type |

---

### 3.9 Payroll

| ID | Requirement |
|---|---|
| FR-PAY-01 | Admin shall set salary structure per employee |
| FR-PAY-02 | System shall generate payslips per payroll period |
| FR-PAY-03 | Payslips shall include salary, allowances, deductions |

---

## 4. External Interface Requirements

### 4.1 User Interface

- Responsive: desktop (≥1024px) and mobile (<768px)
- Sidebar: icon-only on collapse; drawer on mobile
- Dark mode supported system-wide
- Toast notifications for all success/error events (3-second auto-dismiss)
- Loading spinners during async operations
- Empty states with descriptive messages and call-to-action buttons

### 4.2 Software Interfaces

| Interface | Purpose |
|---|---|
| MySQL 8.0 | Primary data store via `mysql2/promise` connection pool |
| Next.js 14 App Router | Full-stack framework |
| Local filesystem `/public/uploads/` | Logos and employee documents |

### 4.3 Communication Interfaces

- All traffic over **HTTPS**
- Authentication via **HTTP-only JWT cookie**
- REST API conventions: `GET / POST / PATCH / DELETE`

---

## 5. Non-Functional Requirements

### 5.1 Performance

| ID | Requirement |
|---|---|
| NFR-PERF-01 | API responses shall complete within 2 seconds under normal load |
| NFR-PERF-02 | Search inputs shall debounce by 350ms |
| NFR-PERF-03 | DB connection pool shared across requests |

### 5.2 Security

| ID | Requirement |
|---|---|
| NFR-SEC-01 | Passwords stored as salted hashes — never plaintext |
| NFR-SEC-02 | Session tokens in HTTP-only cookies |
| NFR-SEC-03 | Every API route verifies session before processing |
| NFR-SEC-04 | Every DB query includes `company_id` scoping |
| NFR-SEC-05 | Admin cannot delete their own account (API + UI level) |

### 5.3 Reliability

| ID | Requirement |
|---|---|
| NFR-REL-01 | Multi-step operations (e.g., company creation) wrapped in DB transactions |
| NFR-REL-02 | Failed transactions rolled back to preserve consistency |
| NFR-REL-03 | Employee deletion cascades to all related sub-records |

### 5.4 Maintainability

| ID | Requirement |
|---|---|
| NFR-MNT-01 | API routes organized by resource: `/api/employees`, `/api/admin/*` |
| NFR-MNT-02 | Shared UI primitives: `Input`, `Select`, `Textarea`, `Field` components |
| NFR-MNT-03 | Dropdown categories data-driven from `company_type` table |

### 5.5 Usability

| ID | Requirement |
|---|---|
| NFR-USE-01 | Employee form organized in tabs to reduce cognitive overload |
| NFR-USE-02 | Required fields marked with red asterisk (*) |

---

## 6. Other Requirements

### 6.1 Database

- MySQL 8.0, InnoDB engine
- `company_id` present in all tenant-scoped tables
- Employee sub-tables reference `employee.employee_id`

### 6.2 Future Scope (Out of Current Version)

| Module | Description |
|---|---|
| Employee Self-Service | Payslip viewing, leave application, profile updates |
| Awards & Recognitions | Admin issues awards to employees |
| Promotions & Transfers | Inter-department/location movement tracking |
| Warnings & Complaints | HR disciplinary workflow |
| Resignations & Terminations | Offboarding workflow |
| Analytics & Reports | Headcount, turnover, payroll, attendance reports |
| Announcements & Events | Company-wide communication |

---

*End of Software Requirements Specification*

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0 | May 4, 2026 | Syed Arham | Initial draft |
