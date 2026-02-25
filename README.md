# 📚 Library Management System

A comprehensive, browser-based Library Management System built with **HTML5**, **CSS3**, and **Vanilla JavaScript**. It uses **localStorage** for persistent data storage — no backend or database server required.

> **Live Preview:** Open `index.html` in any modern browser to get started.

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Database Design](#-database-design)
- [Module Details](#-module-details)
- [Configuration](#%EF%B8%8F-configuration)
- [Data Backup & Restore](#-data-backup--restore)
- [Contributing](#-contributing)
- [License](#-license)
- [Author](#-author)

---

## ✨ Features

### 1. Dashboard
- Real-time statistics: total books, members, issued, available, overdue counts
- Fines collected vs. fines pending summary
- Recent activity feed (last 15 actions with timestamps)

### 2. Book Management (CRUD)
- Add, edit, and delete books
- Fields: title, author, ISBN, publisher, category, edition, total copies
- Automatic available copies tracking (synced with issue/return)
- Search & filter by title, author, ISBN, or category
- Delete protection — cannot delete books with active issues

### 3. Member Management (CRUD)
- Register, edit, and remove members
- Fields: name, member ID, email, phone, membership type
- Three membership types: **Student**, **Faculty**, **General**
- Search by name, member ID, or type
- View complete issue/return history per member
- Delete protection — cannot remove members with active issues

### 4. Issue Book (Circulation)
- Select book and member from dropdown menus
- Auto-set issue date (today) and due date (based on member type)
- Validations:
  - Book must have available copies
  - Member must not exceed max books limit
  - Same book cannot be issued twice to same member
- Available copies auto-decremented on issue

### 5. Return Book
- Search issued books by member name, ID, or book title
- One-click return with automatic calculations:
  - Overdue days = max(0, return date − due date)
  - Fine = overdue days × fine per day
- Available copies auto-incremented on return
- Live overdue status and estimated fine display

### 6. Book Renewal
- Extend due date by the member's loan period
- Maximum **2 renewals** per issue
- Cannot renew if the book is already overdue
- Renewal count displayed in the return table

### 7. Fine Management
- Automatic fine calculation on return (configurable ₹/day rate)
- Fine ledger with paid/unpaid status
- Mark fines as paid with one click
- Summary cards: total collected vs. total pending

### 8. Reports & Statistics
- **Most Issued Books** — top 10 books by issue count
- **Category Distribution** — book count per category
- **Most Active Members** — top 10 members by issue count
- **Overdue Report** — all currently overdue books with estimated fines
- **CSV Export** — download books, transactions, or fines as CSV files

### 9. Settings
- Configurable library name (displayed in header)
- Fine rate (₹ per day)
- Loan period per membership type (student/faculty/general)
- Max books allowed per membership type

### 10. Data Backup & Restore
- **Export** all data as a JSON backup file
- **Import** data from a previously exported JSON file
- **Clear all data** with confirmation dialog

### 11. UI/UX
- Responsive design (desktop + tablet)
- 8 tabbed sections with smooth navigation
- Modal dialogs for add/edit forms
- Toast notifications for all actions
- Confirmation dialogs for destructive actions
- Color-coded badges:
  - 🔵 Issued | 🟢 Returned | 🔴 Overdue
  - 🟢 Paid | 🟠 Unpaid
  - 🔵 Student | 🟣 Faculty | ⚪ General
- Empty state messages when no data exists

---

## 🛠 Tech Stack

| Technology | Purpose |
|------------|---------|
| **HTML5** | Semantic page structure, forms, tables |
| **CSS3** (Grid, Flexbox, Variables) | Responsive layout, theming, animations |
| **Vanilla JavaScript (ES6+)** | DOM manipulation, events, data processing |
| **localStorage API** | Client-side persistent database |
| **Blob / URL.createObjectURL** | CSV and JSON file exports |
| **FileReader API** | JSON backup import |

### No External Dependencies
- No frameworks (React, Angular, Vue)
- No CSS libraries (Bootstrap, Tailwind)
- No npm, node_modules, or package.json
- No database server (MySQL, MongoDB, etc.)

---

## 📁 Project Structure

```
oc/
├── index.html      # Single-page app — nav, 8 tab sections, 4 modals
├── style.css       # Complete responsive styling (~300 lines)
├── script.js       # All application logic (~960 lines)
└── README.md       # This file
```

---

## 🚀 Getting Started

### Option 1: Open Directly
```bash
# Simply open in your browser
open index.html
# or
xdg-open index.html    # Linux
```

### Option 2: Local HTTP Server
```bash
cd oc/
python3 -m http.server 8080
# Visit http://localhost:8080
```

### Option 3: Live Server (VS Code)
1. Install the **Live Server** extension
2. Right-click `index.html` → **Open with Live Server**

### First Launch
On the first visit, the app **auto-populates with dummy data** including:
- 12 books across 5 categories
- 8 members (students, faculty, general)
- 15 transactions (issued, overdue, returned, with fines)
- 12 activity log entries

To reset, go to **Settings → Clear All Data** and reload.

---

## 🗄 Database Design

All data is stored in **browser localStorage** as JSON. Five stores are used:

### `lms_books` — Book Records
| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier (e.g., `b-1708872000-x3k2a`) |
| `title` | string | Book title |
| `author` | string | Author name |
| `isbn` | string | ISBN number |
| `publisher` | string | Publisher name |
| `category` | string | Genre / category |
| `edition` | string | Edition number |
| `totalCopies` | number | Total copies owned |
| `availableCopies` | number | Currently available copies |
| `dateAdded` | string (ISO) | Date the book was added |

### `lms_members` — Member / Borrower Records
| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier |
| `name` | string | Full name |
| `memberId` | string | Library card / roll number |
| `email` | string | Email address |
| `phone` | string | Phone number |
| `type` | string | `"student"` / `"faculty"` / `"general"` |
| `dateJoined` | string (ISO) | Registration date |

### `lms_transactions` — Issue / Return Records
| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier |
| `bookId` | string | Foreign key → book |
| `bookTitle` | string | Denormalized book title |
| `memberDbId` | string | Foreign key → member |
| `memberName` | string | Denormalized member name |
| `memberId` | string | Library card / roll number |
| `issueDate` | string (ISO) | Date book was issued |
| `dueDate` | string (ISO) | Expected return date |
| `returnDate` | string / null | Actual return date |
| `status` | string | `"issued"` / `"returned"` |
| `renewals` | number | Times renewed (max 2) |
| `overdueDays` | number | Days past due date |
| `fine` | number | Fine amount in ₹ |
| `finePaid` | boolean | Whether fine has been collected |

### `lms_activity` — Activity Log
| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier |
| `timestamp` | string (ISO) | When the action occurred |
| `type` | string | `"issue"` / `"return"` / `"renew"` / `"add_book"` / `"add_member"` / `"fine_paid"` / `"delete"` |
| `message` | string | Human-readable description |

### `lms_settings` — Configuration
| Field | Type | Default |
|-------|------|---------|
| `libraryName` | string | `"Library Management System"` |
| `finePerDay` | number | `2` (₹ per day) |
| `loanDays.student` | number | `14` days |
| `loanDays.faculty` | number | `30` days |
| `loanDays.general` | number | `14` days |
| `maxBooks.student` | number | `3` |
| `maxBooks.faculty` | number | `5` |
| `maxBooks.general` | number | `2` |

---

## 📦 Module Details

### Tab Navigation
- Single-page architecture with 8 sections
- Only the active tab is visible; others are hidden via CSS
- Tab switching triggers a refresh of the target section's data

### Data Flow
```
User Action → Validate Input → Update localStorage → Re-render UI → Show Toast
```

### Key Functions

| Function | Description |
|----------|-------------|
| `getData(key)` | Read and parse JSON from localStorage |
| `setData(key, data)` | Serialize and write JSON to localStorage |
| `getSettings()` | Load settings with defaults merged |
| `renderDashboard()` | Compute stats and render dashboard |
| `renderBooks()` | Render book table with search filter |
| `renderMembers()` | Render member table with search filter |
| `issueBook(e)` | Validate and create a new transaction |
| `returnBook(id)` | Process return, calculate fine |
| `renewBook(id)` | Extend due date, increment renewal count |
| `renderFines()` | Render fine ledger with totals |
| `renderReports()` | Generate all report sections |
| `exportCSV(type)` | Generate and download CSV file |
| `exportBackup()` | Export all data as JSON |
| `importBackup(e)` | Import data from JSON file |
| `populateDummyData()` | Seed initial data on first visit |

---

## ⚙️ Configuration

Default settings can be changed via the **Settings** tab:

| Setting | Default | Description |
|---------|---------|-------------|
| Library Name | Library Management System | Displayed in the header |
| Fine Per Day | ₹2 | Charged per overdue day |
| Student Loan Period | 14 days | Due date for student issues |
| Faculty Loan Period | 30 days | Due date for faculty issues |
| General Loan Period | 14 days | Due date for general issues |
| Student Max Books | 3 | Maximum concurrent issues |
| Faculty Max Books | 5 | Maximum concurrent issues |
| General Max Books | 2 | Maximum concurrent issues |

---

## 💾 Data Backup & Restore

### Export Backup
1. Go to **Settings** tab
2. Click **Export Backup (JSON)**
3. A `lms-backup.json` file will be downloaded

### Import Backup
1. Go to **Settings** tab
2. Click **Import Backup (JSON)**
3. Select a previously exported `.json` file
4. Confirm the import (replaces all current data)

### Export as CSV
1. Go to **Reports** tab
2. Click any export button:
   - **Export Books (CSV)**
   - **Export Transactions (CSV)**
   - **Export Fines (CSV)**

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m "Add my feature"`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](https://opensource.org/licenses/MIT).

---

## 👩‍💻 Author

**Divyanshi Garg**

- GitHub: [@Divyanshi4635](https://github.com/Divyanshi4635)
- Repository: [github.com/Divyanshi4635/oc](https://github.com/Divyanshi4635/oc)
