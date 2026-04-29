CREATE DATABASE hrms;
USE hrms;


-- MODULE 1: CORE TABLES
CREATE TABLE JOB (
    job_id INT PRIMARY KEY AUTO_INCREMENT,
    job_title VARCHAR(100),
    min_salary DECIMAL(10,2),
    max_salary DECIMAL(10,2)
);

CREATE TABLE DEPARTMENT (
    department_id INT PRIMARY KEY AUTO_INCREMENT,
    dept_name VARCHAR(100),
    manager_id INT NULL
);

CREATE TABLE EMPLOYEE (
    employee_id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    dob DATE,
    gender VARCHAR(10),
    phone VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    hire_date DATE,
    status VARCHAR(20),
    department_id INT,
    job_id INT,
    manager_id INT,
    FOREIGN KEY (department_id) REFERENCES DEPARTMENT(department_id),
    FOREIGN KEY (job_id) REFERENCES JOB(job_id),
    FOREIGN KEY (manager_id) REFERENCES EMPLOYEE(employee_id)
);

ALTER TABLE DEPARTMENT
ADD FOREIGN KEY (manager_id) REFERENCES EMPLOYEE(employee_id);

CREATE TABLE EMERGENCY_CONTACT (
    contact_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    name VARCHAR(100),
    relationship VARCHAR(50),
    phone VARCHAR(20),
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id)
);

CREATE TABLE EMPLOYEE_DOCUMENT (
    doc_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    doc_type VARCHAR(50),
    file_path VARCHAR(255),
    upload_date DATE,
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id)
);


-- MODULE 2: RECRUITMENT
CREATE TABLE APPLICANT (
    applicant_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100),
    email VARCHAR(100)
);

CREATE TABLE JOB_POSTING (
    posting_id INT PRIMARY KEY AUTO_INCREMENT,
    job_id INT,
    department_id INT,
    description TEXT,
    posted_date DATE,
    closing_date DATE,
    status VARCHAR(20),
    created_by INT,
    FOREIGN KEY (job_id) REFERENCES JOB(job_id),
    FOREIGN KEY (department_id) REFERENCES DEPARTMENT(department_id)
);

CREATE TABLE APPLICATION (
    application_id INT PRIMARY KEY AUTO_INCREMENT,
    posting_id INT,
    applicant_id INT,
    resume_path VARCHAR(255),
    applied_date DATE,
    status VARCHAR(20),
    FOREIGN KEY (posting_id) REFERENCES JOB_POSTING(posting_id),
    FOREIGN KEY (applicant_id) REFERENCES APPLICANT(applicant_id)
);

CREATE TABLE INTERVIEW (
    interview_id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT,
    scheduled_at DATETIME,
    interview_type VARCHAR(50),
    interviewer_id INT,
    outcome VARCHAR(50),
    notes TEXT,
    FOREIGN KEY (application_id) REFERENCES APPLICATION(application_id),
    FOREIGN KEY (interviewer_id) REFERENCES EMPLOYEE(employee_id)
);


-- MODULE 3: PAYROLL
CREATE TABLE PAYROLL_PERIOD (
    period_id INT PRIMARY KEY AUTO_INCREMENT,
    start_date DATE,
    end_date DATE,
    status VARCHAR(20)
);

CREATE TABLE PAYSLIP (
    payslip_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    period_id INT,
    basic_salary DECIMAL(10,2),
    generated_on DATE,
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id),
    FOREIGN KEY (period_id) REFERENCES PAYROLL_PERIOD(period_id)
);

CREATE TABLE DEDUCTION (
    deduction_id INT PRIMARY KEY AUTO_INCREMENT,
    deduction_type VARCHAR(50),
    description TEXT
);

CREATE TABLE PAYSLIP_DEDUCTION (
    payslip_id INT,
    deduction_id INT,
    amount DECIMAL(10,2),
    PRIMARY KEY (payslip_id, deduction_id),
    FOREIGN KEY (payslip_id) REFERENCES PAYSLIP(payslip_id),
    FOREIGN KEY (deduction_id) REFERENCES DEDUCTION(deduction_id)
);

CREATE TABLE BONUS (
    bonus_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    period_id INT,
    bonus_type VARCHAR(50),
    amount DECIMAL(10,2),
    awarded_on DATE,
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id),
    FOREIGN KEY (period_id) REFERENCES PAYROLL_PERIOD(period_id)
);


-- MODULE 4: ATTENDANCE
CREATE TABLE ATTENDANCE (
    attendance_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    work_date DATE,
    check_in TIME,
    check_out TIME,
    source VARCHAR(50),
    status VARCHAR(20),
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id)
);

CREATE TABLE LEAVE_TYPE (
    leave_type_id INT PRIMARY KEY AUTO_INCREMENT,
    type_name VARCHAR(50),
    max_days_per_year INT
);

CREATE TABLE LEAVE_REQUEST (
    leave_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    leave_type_id INT,
    start_date DATE,
    end_date DATE,
    reason TEXT,
    status VARCHAR(20),
    approved_by INT,
    applied_on DATE,
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id),
    FOREIGN KEY (leave_type_id) REFERENCES LEAVE_TYPE(leave_type_id),
    FOREIGN KEY (approved_by) REFERENCES EMPLOYEE(employee_id)
);

CREATE TABLE LEAVE_BALANCE (
    balance_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    leave_type_id INT,
    year INT,
    total_days INT,
    used_days INT,
    UNIQUE(employee_id, leave_type_id, year),
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id),
    FOREIGN KEY (leave_type_id) REFERENCES LEAVE_TYPE(leave_type_id)
);


-- MODULE 5: PERFORMANCE
CREATE TABLE PERFORMANCE_GOAL (
    goal_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    goal_title VARCHAR(100),
    description TEXT,
    target_date DATE,
    status VARCHAR(20),
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id)
);

CREATE TABLE APPRAISAL (
    appraisal_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    reviewer_id INT,
    review_date DATE,
    rating INT,
    comments TEXT,
    cycle VARCHAR(50),
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id),
    FOREIGN KEY (reviewer_id) REFERENCES EMPLOYEE(employee_id)
);


-- MODULE 6: TRAINING
CREATE TABLE TRAINING_PROGRAM (
    program_id INT PRIMARY KEY AUTO_INCREMENT,
    program_name VARCHAR(100),
    description TEXT,
    start_date DATE,
    end_date DATE,
    coordinator_id INT,
    FOREIGN KEY (coordinator_id) REFERENCES EMPLOYEE(employee_id)
);

CREATE TABLE TRAINING_ENROLLMENT (
    enrollment_id INT PRIMARY KEY AUTO_INCREMENT,
    program_id INT,
    employee_id INT,
    status VARCHAR(20),
    completed_on DATE,
    FOREIGN KEY (program_id) REFERENCES TRAINING_PROGRAM(program_id),
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id)
);

CREATE TABLE CERTIFICATION (
    cert_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    cert_name VARCHAR(100),
    issuer VARCHAR(100),
    issued_date DATE,
    expiry_date DATE,
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id)
);


-- MODULE 7: COMPLIANCE
CREATE TABLE COMPLIANCE_RECORD (
    record_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    policy_name VARCHAR(100),
    acknowledged_on DATE,
    status VARCHAR(20),
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id)
);


-- MODULE 9: RBAC
CREATE TABLE ROLE (
    role_id INT PRIMARY KEY AUTO_INCREMENT,
    role_name VARCHAR(50),
    description TEXT
);

CREATE TABLE PERMISSION (
    permission_id INT PRIMARY KEY AUTO_INCREMENT,
    module_name VARCHAR(50),
    action VARCHAR(50)
);

CREATE TABLE ROLE_PERMISSION (
    role_id INT,
    permission_id INT,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id) REFERENCES ROLE(role_id),
    FOREIGN KEY (permission_id) REFERENCES PERMISSION(permission_id)
);

CREATE TABLE USER_ACCOUNT (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT UNIQUE,
    username VARCHAR(50),
    password_hash VARCHAR(255),
    role_id INT,
    is_active BOOLEAN,
    FOREIGN KEY (employee_id) REFERENCES EMPLOYEE(employee_id),
    FOREIGN KEY (role_id) REFERENCES ROLE(role_id)
);


-- MODULE 10: REPORTS
CREATE TABLE REPORT (
    report_id INT PRIMARY KEY AUTO_INCREMENT,
    report_type VARCHAR(50),
    generated_on DATE,
    generated_by INT,
    file_path VARCHAR(255),
    FOREIGN KEY (generated_by) REFERENCES USER_ACCOUNT(user_id)
);