# Resume Analyzer

A simple full-stack resume analyzer built with Node.js, Python, MySQL, and plain HTML/CSS/JS.

---

## Prerequisites

- Node.js (v16+)
- Python 3 with pip
- MySQL

---

## Setup

### 1. Database

```bash
mysql -u root -p < schema.sql
```

Update `db.js` with your MySQL username and password.

### 2. Node.js dependencies

```bash
npm install
```

### 3. Python dependencies

```bash
pip install pdfplumber python-docx
```

---

## Run

```bash
node server.js
```

Open your browser at **http://localhost:3000**

---

## File Structure

```
resume-analyzer/
├── server.js       ← Express backend
├── analyze.py      ← Python resume analyzer
├── db.js           ← MySQL connection
├── schema.sql      ← Database tables
├── package.json
├── index.html      ← Main upload page
├── login.html
├── signup.html
├── history.html
├── style.css
└── script.js
```

---

## Supported Job Roles

- Frontend Developer
- Backend Developer
- Full Stack Developer
- Data Scientist
- DevOps Engineer
- Mobile Developer

---

## Flow

1. User signs up / logs in
2. Uploads PDF or DOCX resume + selects job role
3. Node.js calls Python script
4. Python extracts text and matches keywords
5. Result (score, skills, recommendations) saved to DB
6. Displayed on frontend + viewable in History
