// ===== DATA LAYER =====
const KEYS = {
  books: 'lms_books',
  members: 'lms_members',
  transactions: 'lms_transactions',
  activity: 'lms_activity',
  settings: 'lms_settings'
};

const DEFAULT_SETTINGS = {
  libraryName: 'Library Management System',
  finePerDay: 2,
  loanDays: { student: 14, faculty: 30, general: 14 },
  maxBooks: { student: 3, faculty: 5, general: 2 }
};

function getData(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { return []; }
}
function setData(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
function getSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(KEYS.settings));
    return s ? { ...DEFAULT_SETTINGS, ...s, loanDays: { ...DEFAULT_SETTINGS.loanDays, ...(s.loanDays || {}) }, maxBooks: { ...DEFAULT_SETTINGS.maxBooks, ...(s.maxBooks || {}) } } : { ...DEFAULT_SETTINGS };
  } catch { return { ...DEFAULT_SETTINGS }; }
}
function genId(prefix) { return prefix + '-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5); }

// ===== TOAST =====
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ===== ACTIVITY LOG =====
function logActivity(type, message) {
  const activities = getData(KEYS.activity);
  activities.unshift({ id: genId('a'), timestamp: new Date().toISOString(), type, message });
  if (activities.length > 50) activities.length = 50;
  setData(KEYS.activity, activities);
}

// ===== TAB NAVIGATION =====
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
    refreshCurrentTab(tab.dataset.tab);
  });
});

function refreshCurrentTab(tabName) {
  switch (tabName) {
    case 'dashboard': renderDashboard(); break;
    case 'books': renderBooks(); break;
    case 'members': renderMembers(); break;
    case 'issue': renderIssueForm(); break;
    case 'return': renderIssuedBooks(); break;
    case 'fines': renderFines(); break;
    case 'reports': renderReports(); break;
    case 'settings': renderSettings(); break;
  }
}

// ===== DASHBOARD =====
function renderDashboard() {
  const books = getData(KEYS.books);
  const members = getData(KEYS.members);
  const transactions = getData(KEYS.transactions);
  const activities = getData(KEYS.activity);
  const settings = getSettings();

  const totalBooks = books.reduce((s, b) => s + b.totalCopies, 0);
  const available = books.reduce((s, b) => s + b.availableCopies, 0);
  const issued = transactions.filter(t => t.status === 'issued');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdue = issued.filter(t => new Date(t.dueDate) < today);
  const finesCollected = transactions.filter(t => t.fine > 0 && t.finePaid).reduce((s, t) => s + t.fine, 0);
  const finesPending = transactions.filter(t => t.fine > 0 && !t.finePaid).reduce((s, t) => s + t.fine, 0);

  document.getElementById('stat-total-books').textContent = totalBooks;
  document.getElementById('stat-total-members').textContent = members.length;
  document.getElementById('stat-issued').textContent = issued.length;
  document.getElementById('stat-available').textContent = available;
  document.getElementById('stat-overdue').textContent = overdue.length;
  document.getElementById('stat-fines-collected').textContent = '₹' + finesCollected;
  document.getElementById('stat-fines-pending').textContent = '₹' + finesPending;

  const feed = document.getElementById('activity-feed');
  if (activities.length === 0) {
    feed.innerHTML = '<p class="empty-state">No activity yet.</p>';
  } else {
    feed.innerHTML = activities.slice(0, 15).map(a => {
      const time = new Date(a.timestamp);
      const timeStr = time.toLocaleDateString() + ' ' + time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `<div class="activity-item"><div><span class="activity-icon activity-icon-${a.type}"></span>${a.message}</div><span class="activity-time">${timeStr}</span></div>`;
    }).join('');
  }

  document.getElementById('library-name').textContent = settings.libraryName;
}

// ===== BOOKS CRUD =====
function renderBooks() {
  const books = getData(KEYS.books);
  const search = (document.getElementById('book-search').value || '').toLowerCase();
  const filtered = books.filter(b =>
    b.title.toLowerCase().includes(search) ||
    b.author.toLowerCase().includes(search) ||
    (b.isbn || '').toLowerCase().includes(search) ||
    (b.category || '').toLowerCase().includes(search)
  );

  const tbody = document.getElementById('books-tbody');
  const empty = document.getElementById('books-empty');
  const table = document.getElementById('books-table');

  if (filtered.length === 0) {
    table.style.display = 'none';
    empty.style.display = 'block';
  } else {
    table.style.display = '';
    empty.style.display = 'none';
    tbody.innerHTML = filtered.map(b => `<tr>
      <td><strong>${esc(b.title)}</strong></td>
      <td>${esc(b.author)}</td>
      <td>${esc(b.isbn || '-')}</td>
      <td>${esc(b.publisher || '-')}</td>
      <td>${esc(b.category || '-')}</td>
      <td>${esc(b.edition || '-')}</td>
      <td>${b.totalCopies}</td>
      <td><strong>${b.availableCopies}</strong></td>
      <td class="action-btns">
        <button class="btn btn-sm btn-secondary" onclick="editBook('${b.id}')">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteBook('${b.id}')">Delete</button>
      </td>
    </tr>`).join('');
  }
}

function openBookModal(bookId) {
  const modal = document.getElementById('book-modal');
  const form = document.getElementById('book-form');
  form.reset();
  document.getElementById('book-edit-id').value = '';
  document.getElementById('book-modal-title').textContent = 'Add Book';

  if (bookId) {
    const book = getData(KEYS.books).find(b => b.id === bookId);
    if (book) {
      document.getElementById('book-modal-title').textContent = 'Edit Book';
      document.getElementById('book-edit-id').value = book.id;
      document.getElementById('book-title').value = book.title;
      document.getElementById('book-author').value = book.author;
      document.getElementById('book-isbn').value = book.isbn || '';
      document.getElementById('book-publisher').value = book.publisher || '';
      document.getElementById('book-category').value = book.category || '';
      document.getElementById('book-edition').value = book.edition || '';
      document.getElementById('book-copies').value = book.totalCopies;
    }
  }
  modal.classList.add('active');
}
function closeBookModal() { document.getElementById('book-modal').classList.remove('active'); }
function editBook(id) { openBookModal(id); }

function saveBook(e) {
  e.preventDefault();
  const books = getData(KEYS.books);
  const editId = document.getElementById('book-edit-id').value;
  const title = document.getElementById('book-title').value.trim();
  const author = document.getElementById('book-author').value.trim();
  const isbn = document.getElementById('book-isbn').value.trim();
  const publisher = document.getElementById('book-publisher').value.trim();
  const category = document.getElementById('book-category').value.trim();
  const edition = document.getElementById('book-edition').value.trim();
  const totalCopies = parseInt(document.getElementById('book-copies').value, 10);

  if (editId) {
    const idx = books.findIndex(b => b.id === editId);
    if (idx !== -1) {
      const issued = books[idx].totalCopies - books[idx].availableCopies;
      if (totalCopies < issued) {
        showToast(`Cannot set total copies below ${issued} (currently issued).`, 'error');
        return;
      }
      books[idx] = { ...books[idx], title, author, isbn, publisher, category, edition, totalCopies, availableCopies: totalCopies - issued };
      showToast('Book updated successfully.');
    }
  } else {
    books.push({ id: genId('b'), title, author, isbn, publisher, category, edition, totalCopies, availableCopies: totalCopies, dateAdded: new Date().toISOString().split('T')[0] });
    showToast('Book added successfully.');
    logActivity('add_book', `Added book: "${title}"`);
  }
  setData(KEYS.books, books);
  closeBookModal();
  renderBooks();
}

function deleteBook(id) {
  const books = getData(KEYS.books);
  const book = books.find(b => b.id === id);
  if (!book) return;
  const issued = book.totalCopies - book.availableCopies;
  if (issued > 0) {
    showToast(`Cannot delete "${book.title}" — ${issued} copies currently issued.`, 'error');
    return;
  }
  showConfirm(`Delete "${book.title}"? This cannot be undone.`, () => {
    const updated = getData(KEYS.books).filter(b => b.id !== id);
    setData(KEYS.books, updated);
    logActivity('delete', `Deleted book: "${book.title}"`);
    showToast('Book deleted.');
    renderBooks();
  });
}

// ===== MEMBERS CRUD =====
function renderMembers() {
  const members = getData(KEYS.members);
  const search = (document.getElementById('member-search').value || '').toLowerCase();
  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(search) ||
    m.memberId.toLowerCase().includes(search) ||
    m.type.toLowerCase().includes(search)
  );

  const tbody = document.getElementById('members-tbody');
  const empty = document.getElementById('members-empty');
  const table = document.getElementById('members-table');

  if (filtered.length === 0) {
    table.style.display = 'none';
    empty.style.display = 'block';
  } else {
    table.style.display = '';
    empty.style.display = 'none';
    tbody.innerHTML = filtered.map(m => `<tr>
      <td><strong>${esc(m.name)}</strong></td>
      <td>${esc(m.memberId)}</td>
      <td>${esc(m.email || '-')}</td>
      <td>${esc(m.phone || '-')}</td>
      <td><span class="badge badge-${m.type}">${m.type}</span></td>
      <td>${m.dateJoined || '-'}</td>
      <td class="action-btns">
        <button class="btn btn-sm btn-secondary" onclick="editMember('${m.id}')">Edit</button>
        <button class="btn btn-sm btn-danger" onclick="deleteMember('${m.id}')">Delete</button>
        <button class="btn btn-sm btn-primary" onclick="viewMemberHistory('${m.id}')">History</button>
      </td>
    </tr>`).join('');
  }
}

function openMemberModal(memberId) {
  const modal = document.getElementById('member-modal');
  const form = document.getElementById('member-form');
  form.reset();
  document.getElementById('member-edit-id').value = '';
  document.getElementById('member-modal-title').textContent = 'Add Member';

  if (memberId) {
    const member = getData(KEYS.members).find(m => m.id === memberId);
    if (member) {
      document.getElementById('member-modal-title').textContent = 'Edit Member';
      document.getElementById('member-edit-id').value = member.id;
      document.getElementById('member-name').value = member.name;
      document.getElementById('member-id-input').value = member.memberId;
      document.getElementById('member-email').value = member.email || '';
      document.getElementById('member-phone').value = member.phone || '';
      document.getElementById('member-type').value = member.type;
    }
  }
  modal.classList.add('active');
}
function closeMemberModal() { document.getElementById('member-modal').classList.remove('active'); }
function editMember(id) { openMemberModal(id); }

function saveMember(e) {
  e.preventDefault();
  const members = getData(KEYS.members);
  const editId = document.getElementById('member-edit-id').value;
  const name = document.getElementById('member-name').value.trim();
  const memberId = document.getElementById('member-id-input').value.trim();
  const email = document.getElementById('member-email').value.trim();
  const phone = document.getElementById('member-phone').value.trim();
  const type = document.getElementById('member-type').value;

  // Check duplicate member ID
  const dup = members.find(m => m.memberId === memberId && m.id !== editId);
  if (dup) {
    showToast(`Member ID "${memberId}" already exists.`, 'error');
    return;
  }

  if (editId) {
    const idx = members.findIndex(m => m.id === editId);
    if (idx !== -1) {
      members[idx] = { ...members[idx], name, memberId, email, phone, type };
      showToast('Member updated successfully.');
    }
  } else {
    members.push({ id: genId('m'), name, memberId, email, phone, type, dateJoined: new Date().toISOString().split('T')[0] });
    showToast('Member registered successfully.');
    logActivity('add_member', `Registered member: ${name} (${memberId})`);
  }
  setData(KEYS.members, members);
  closeMemberModal();
  renderMembers();
}

function deleteMember(id) {
  const members = getData(KEYS.members);
  const member = members.find(m => m.id === id);
  if (!member) return;
  const activeIssues = getData(KEYS.transactions).filter(t => t.memberDbId === id && t.status === 'issued');
  if (activeIssues.length > 0) {
    showToast(`Cannot delete "${member.name}" — has ${activeIssues.length} active issue(s).`, 'error');
    return;
  }
  showConfirm(`Delete member "${member.name}"? This cannot be undone.`, () => {
    const updated = getData(KEYS.members).filter(m => m.id !== id);
    setData(KEYS.members, updated);
    logActivity('delete', `Deleted member: ${member.name}`);
    showToast('Member deleted.');
    renderMembers();
  });
}

function viewMemberHistory(memberDbId) {
  const member = getData(KEYS.members).find(m => m.id === memberDbId);
  if (!member) return;
  const transactions = getData(KEYS.transactions).filter(t => t.memberDbId === memberDbId);
  document.getElementById('history-modal-title').textContent = `History: ${member.name} (${member.memberId})`;
  const tbody = document.getElementById('history-tbody');
  const empty = document.getElementById('history-empty');

  if (transactions.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    tbody.innerHTML = transactions.map(t => {
      const statusClass = t.status === 'issued' ? (isOverdue(t) ? 'badge-overdue' : 'badge-issued') : 'badge-returned';
      const statusText = t.status === 'issued' ? (isOverdue(t) ? 'Overdue' : 'Issued') : 'Returned';
      return `<tr>
        <td>${esc(t.bookTitle)}</td>
        <td>${t.issueDate}</td>
        <td>${t.dueDate}</td>
        <td>${t.returnDate || '-'}</td>
        <td><span class="badge ${statusClass}">${statusText}</span></td>
        <td>${t.fine > 0 ? '₹' + t.fine + (t.finePaid ? ' (Paid)' : ' (Unpaid)') : '-'}</td>
      </tr>`;
    }).join('');
  }
  document.getElementById('history-modal').classList.add('active');
}
function closeHistoryModal() { document.getElementById('history-modal').classList.remove('active'); }

// ===== ISSUE BOOK =====
function renderIssueForm() {
  const books = getData(KEYS.books).filter(b => b.availableCopies > 0);
  const members = getData(KEYS.members);

  const bookSelect = document.getElementById('issue-book-select');
  bookSelect.innerHTML = '<option value="">-- Choose a book --</option>' +
    books.map(b => `<option value="${b.id}">${esc(b.title)} by ${esc(b.author)} (${b.availableCopies} avail.)</option>`).join('');

  const memberSelect = document.getElementById('issue-member-select');
  memberSelect.innerHTML = '<option value="">-- Choose a member --</option>' +
    members.map(m => `<option value="${m.id}">${esc(m.name)} (${esc(m.memberId)}) [${m.type}]</option>`).join('');

  document.getElementById('issue-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('due-date').value = '';
  document.getElementById('issue-info').textContent = '';
}

function updateDueDate() {
  const memberDbId = document.getElementById('issue-member-select').value;
  if (!memberDbId) return;
  const member = getData(KEYS.members).find(m => m.id === memberDbId);
  if (!member) return;
  const settings = getSettings();
  const loanDays = settings.loanDays[member.type] || 14;
  const issueDate = new Date(document.getElementById('issue-date').value || new Date());
  const dueDate = new Date(issueDate);
  dueDate.setDate(dueDate.getDate() + loanDays);
  document.getElementById('due-date').value = dueDate.toISOString().split('T')[0];

  const activeIssues = getData(KEYS.transactions).filter(t => t.memberDbId === memberDbId && t.status === 'issued').length;
  const maxBooks = settings.maxBooks[member.type] || 3;
  document.getElementById('issue-info').textContent = `${member.type} member — Loan: ${loanDays} days, Max books: ${maxBooks}, Currently issued: ${activeIssues}`;
}

function issueBook(e) {
  e.preventDefault();
  const bookId = document.getElementById('issue-book-select').value;
  const memberDbId = document.getElementById('issue-member-select').value;
  const issueDate = document.getElementById('issue-date').value;
  const dueDate = document.getElementById('due-date').value;

  if (!bookId || !memberDbId) {
    showToast('Please select both book and member.', 'error');
    return;
  }

  const books = getData(KEYS.books);
  const members = getData(KEYS.members);
  const transactions = getData(KEYS.transactions);
  const settings = getSettings();

  const book = books.find(b => b.id === bookId);
  const member = members.find(m => m.id === memberDbId);
  if (!book || !member) { showToast('Invalid book or member.', 'error'); return; }
  if (book.availableCopies <= 0) { showToast('No copies available.', 'error'); return; }

  const activeIssues = transactions.filter(t => t.memberDbId === memberDbId && t.status === 'issued').length;
  const maxBooks = settings.maxBooks[member.type] || 3;
  if (activeIssues >= maxBooks) {
    showToast(`${member.name} has reached max limit of ${maxBooks} books.`, 'error');
    return;
  }

  // Check if same member already has this book issued
  const alreadyIssued = transactions.find(t => t.bookId === bookId && t.memberDbId === memberDbId && t.status === 'issued');
  if (alreadyIssued) {
    showToast(`"${book.title}" is already issued to ${member.name}.`, 'error');
    return;
  }

  book.availableCopies--;
  const bookIdx = books.findIndex(b => b.id === bookId);
  books[bookIdx] = book;

  transactions.push({
    id: genId('t'),
    bookId: book.id,
    bookTitle: book.title,
    memberDbId: member.id,
    memberName: member.name,
    memberId: member.memberId,
    issueDate,
    dueDate,
    returnDate: null,
    status: 'issued',
    renewals: 0,
    overdueDays: 0,
    fine: 0,
    finePaid: false
  });

  setData(KEYS.books, books);
  setData(KEYS.transactions, transactions);
  logActivity('issue', `Issued "${book.title}" to ${member.name} (${member.memberId})`);
  showToast(`"${book.title}" issued to ${member.name}.`);
  renderIssueForm();
}

// ===== RETURN / RENEW BOOK =====
function renderIssuedBooks() {
  const transactions = getData(KEYS.transactions).filter(t => t.status === 'issued');
  const search = (document.getElementById('return-search').value || '').toLowerCase();
  const settings = getSettings();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filtered = transactions.filter(t =>
    t.bookTitle.toLowerCase().includes(search) ||
    t.memberName.toLowerCase().includes(search) ||
    t.memberId.toLowerCase().includes(search)
  );

  const tbody = document.getElementById('return-tbody');
  const empty = document.getElementById('return-empty');
  const table = document.getElementById('return-table');

  if (filtered.length === 0) {
    table.style.display = 'none';
    empty.style.display = 'block';
  } else {
    table.style.display = '';
    empty.style.display = 'none';
    tbody.innerHTML = filtered.map(t => {
      const due = new Date(t.dueDate);
      due.setHours(0, 0, 0, 0);
      const overdueDays = Math.max(0, Math.floor((today - due) / 86400000));
      const estFine = overdueDays * settings.finePerDay;
      const isOd = overdueDays > 0;
      return `<tr class="${isOd ? 'overdue-row' : ''}">
        <td><strong>${esc(t.bookTitle)}</strong></td>
        <td>${esc(t.memberName)}</td>
        <td>${esc(t.memberId)}</td>
        <td>${t.issueDate}</td>
        <td>${t.dueDate}</td>
        <td>${isOd ? `<span class="badge badge-overdue">${overdueDays} days</span>` : '<span class="badge badge-issued">On time</span>'}</td>
        <td>${estFine > 0 ? '₹' + estFine : '-'}</td>
        <td>${t.renewals}/2</td>
        <td class="action-btns">
          <button class="btn btn-sm btn-success" onclick="returnBook('${t.id}')">Return</button>
          <button class="btn btn-sm btn-warn" onclick="renewBook('${t.id}')" ${t.renewals >= 2 || isOd ? 'disabled title="Cannot renew"' : ''}>Renew</button>
        </td>
      </tr>`;
    }).join('');
  }
}

function returnBook(transId) {
  const transactions = getData(KEYS.transactions);
  const books = getData(KEYS.books);
  const settings = getSettings();
  const idx = transactions.findIndex(t => t.id === transId);
  if (idx === -1) return;

  const t = transactions[idx];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(t.dueDate);
  due.setHours(0, 0, 0, 0);
  const overdueDays = Math.max(0, Math.floor((today - due) / 86400000));
  const fine = overdueDays * settings.finePerDay;

  t.returnDate = new Date().toISOString().split('T')[0];
  t.status = 'returned';
  t.overdueDays = overdueDays;
  t.fine = fine;
  t.finePaid = false;
  transactions[idx] = t;

  const bookIdx = books.findIndex(b => b.id === t.bookId);
  if (bookIdx !== -1) books[bookIdx].availableCopies++;

  setData(KEYS.transactions, transactions);
  setData(KEYS.books, books);
  logActivity('return', `Returned "${t.bookTitle}" by ${t.memberName}${fine > 0 ? ` (Fine: ₹${fine})` : ''}`);
  showToast(`"${t.bookTitle}" returned.${fine > 0 ? ` Fine: ₹${fine}` : ''}`);
  renderIssuedBooks();
}

function renewBook(transId) {
  const transactions = getData(KEYS.transactions);
  const idx = transactions.findIndex(t => t.id === transId);
  if (idx === -1) return;

  const t = transactions[idx];
  if (t.renewals >= 2) {
    showToast('Maximum renewals (2) reached.', 'error');
    return;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(t.dueDate);
  due.setHours(0, 0, 0, 0);
  if (today > due) {
    showToast('Cannot renew — book is overdue.', 'error');
    return;
  }

  const member = getData(KEYS.members).find(m => m.id === t.memberDbId);
  const settings = getSettings();
  const loanDays = member ? (settings.loanDays[member.type] || 14) : 14;

  const newDue = new Date(t.dueDate);
  newDue.setDate(newDue.getDate() + loanDays);
  t.dueDate = newDue.toISOString().split('T')[0];
  t.renewals++;
  transactions[idx] = t;

  setData(KEYS.transactions, transactions);
  logActivity('renew', `Renewed "${t.bookTitle}" for ${t.memberName} — new due: ${t.dueDate}`);
  showToast(`"${t.bookTitle}" renewed. New due date: ${t.dueDate}`);
  renderIssuedBooks();
}

// ===== FINES =====
function renderFines() {
  const transactions = getData(KEYS.transactions).filter(t => t.fine > 0);
  const tbody = document.getElementById('fines-tbody');
  const empty = document.getElementById('fines-empty');
  const table = document.getElementById('fines-table');

  const collected = transactions.filter(t => t.finePaid).reduce((s, t) => s + t.fine, 0);
  const pending = transactions.filter(t => !t.finePaid).reduce((s, t) => s + t.fine, 0);
  document.getElementById('fines-collected').textContent = '₹' + collected;
  document.getElementById('fines-pending').textContent = '₹' + pending;

  if (transactions.length === 0) {
    table.style.display = 'none';
    empty.style.display = 'block';
  } else {
    table.style.display = '';
    empty.style.display = 'none';
    tbody.innerHTML = transactions.map(t => `<tr>
      <td>${esc(t.bookTitle)}</td>
      <td>${esc(t.memberName)} (${esc(t.memberId)})</td>
      <td>${t.issueDate}</td>
      <td>${t.returnDate || '-'}</td>
      <td>${t.overdueDays}</td>
      <td>₹${t.fine}</td>
      <td><span class="badge ${t.finePaid ? 'badge-paid' : 'badge-unpaid'}">${t.finePaid ? 'Paid' : 'Unpaid'}</span></td>
      <td>${t.finePaid ? '-' : `<button class="btn btn-sm btn-success" onclick="markFinePaid('${t.id}')">Mark Paid</button>`}</td>
    </tr>`).join('');
  }
}

function markFinePaid(transId) {
  const transactions = getData(KEYS.transactions);
  const idx = transactions.findIndex(t => t.id === transId);
  if (idx === -1) return;
  transactions[idx].finePaid = true;
  setData(KEYS.transactions, transactions);
  logActivity('fine_paid', `Fine ₹${transactions[idx].fine} paid by ${transactions[idx].memberName} for "${transactions[idx].bookTitle}"`);
  showToast('Fine marked as paid.');
  renderFines();
  renderDashboard();
}

// ===== REPORTS =====
function renderReports() {
  const books = getData(KEYS.books);
  const members = getData(KEYS.members);
  const transactions = getData(KEYS.transactions);
  const settings = getSettings();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Most issued books
  const bookIssueCount = {};
  transactions.forEach(t => { bookIssueCount[t.bookTitle] = (bookIssueCount[t.bookTitle] || 0) + 1; });
  const topBooks = Object.entries(bookIssueCount).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const mostIssuedEl = document.getElementById('report-most-issued');
  const mostIssuedEmpty = document.getElementById('report-most-issued-empty');
  if (topBooks.length === 0) {
    mostIssuedEl.innerHTML = '';
    mostIssuedEmpty.style.display = 'block';
  } else {
    mostIssuedEmpty.style.display = 'none';
    mostIssuedEl.innerHTML = topBooks.map(([title, count]) => `<li>${esc(title)} — <strong>${count} times</strong></li>`).join('');
  }

  // Category distribution
  const catCount = {};
  books.forEach(b => { const cat = b.category || 'Uncategorized'; catCount[cat] = (catCount[cat] || 0) + b.totalCopies; });
  const categories = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
  const catEl = document.getElementById('report-categories');
  const catEmpty = document.getElementById('report-categories-empty');
  if (categories.length === 0) {
    catEl.innerHTML = '';
    catEmpty.style.display = 'block';
  } else {
    catEmpty.style.display = 'none';
    catEl.innerHTML = categories.map(([cat, count]) => `<li>${esc(cat)}: <strong>${count} books</strong></li>`).join('');
  }

  // Most active members
  const memberIssueCount = {};
  transactions.forEach(t => {
    const key = `${t.memberName} (${t.memberId})`;
    memberIssueCount[key] = (memberIssueCount[key] || 0) + 1;
  });
  const topMembers = Object.entries(memberIssueCount).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const activeMembersEl = document.getElementById('report-active-members');
  const activeMembersEmpty = document.getElementById('report-active-members-empty');
  if (topMembers.length === 0) {
    activeMembersEl.innerHTML = '';
    activeMembersEmpty.style.display = 'block';
  } else {
    activeMembersEmpty.style.display = 'none';
    activeMembersEl.innerHTML = topMembers.map(([name, count]) => `<li>${esc(name)} — <strong>${count} issues</strong></li>`).join('');
  }

  // Overdue report
  const issued = transactions.filter(t => t.status === 'issued');
  const overdue = issued.filter(t => {
    const due = new Date(t.dueDate);
    due.setHours(0, 0, 0, 0);
    return today > due;
  });
  const overdueEl = document.getElementById('report-overdue');
  const overdueEmpty = document.getElementById('report-overdue-empty');
  if (overdue.length === 0) {
    overdueEl.innerHTML = '';
    overdueEmpty.style.display = 'block';
  } else {
    overdueEmpty.style.display = 'none';
    overdueEl.innerHTML = overdue.map(t => {
      const due = new Date(t.dueDate);
      due.setHours(0, 0, 0, 0);
      const days = Math.floor((today - due) / 86400000);
      const estFine = days * settings.finePerDay;
      return `<div class="report-overdue-item"><strong>${esc(t.bookTitle)}</strong> — ${esc(t.memberName)} (${esc(t.memberId)})<br>Overdue: ${days} days | Est. Fine: ₹${estFine}</div>`;
    }).join('');
  }
}

// ===== CSV EXPORT =====
function exportCSV(type) {
  let csv = '';
  let filename = '';

  if (type === 'books') {
    const books = getData(KEYS.books);
    csv = 'Title,Author,ISBN,Publisher,Category,Edition,Total Copies,Available Copies,Date Added\n';
    csv += books.map(b => [b.title, b.author, b.isbn, b.publisher, b.category, b.edition, b.totalCopies, b.availableCopies, b.dateAdded].map(csvEsc).join(',')).join('\n');
    filename = 'books.csv';
  } else if (type === 'transactions') {
    const trans = getData(KEYS.transactions);
    csv = 'Book,Member,Member ID,Issue Date,Due Date,Return Date,Status,Renewals,Overdue Days,Fine,Fine Paid\n';
    csv += trans.map(t => [t.bookTitle, t.memberName, t.memberId, t.issueDate, t.dueDate, t.returnDate || '', t.status, t.renewals, t.overdueDays, t.fine, t.finePaid].map(csvEsc).join(',')).join('\n');
    filename = 'transactions.csv';
  } else if (type === 'fines') {
    const trans = getData(KEYS.transactions).filter(t => t.fine > 0);
    csv = 'Book,Member,Member ID,Issue Date,Return Date,Overdue Days,Fine,Paid\n';
    csv += trans.map(t => [t.bookTitle, t.memberName, t.memberId, t.issueDate, t.returnDate || '', t.overdueDays, t.fine, t.finePaid].map(csvEsc).join(',')).join('\n');
    filename = 'fines.csv';
  }

  downloadFile(csv, filename, 'text/csv');
  showToast(`${filename} exported.`, 'info');
}

// ===== SETTINGS =====
function renderSettings() {
  const s = getSettings();
  document.getElementById('set-library-name').value = s.libraryName;
  document.getElementById('set-fine-per-day').value = s.finePerDay;
  document.getElementById('set-loan-student').value = s.loanDays.student;
  document.getElementById('set-loan-faculty').value = s.loanDays.faculty;
  document.getElementById('set-loan-general').value = s.loanDays.general;
  document.getElementById('set-max-student').value = s.maxBooks.student;
  document.getElementById('set-max-faculty').value = s.maxBooks.faculty;
  document.getElementById('set-max-general').value = s.maxBooks.general;
}

function saveSettings(e) {
  e.preventDefault();
  const settings = {
    libraryName: document.getElementById('set-library-name').value.trim(),
    finePerDay: parseInt(document.getElementById('set-fine-per-day').value, 10),
    loanDays: {
      student: parseInt(document.getElementById('set-loan-student').value, 10),
      faculty: parseInt(document.getElementById('set-loan-faculty').value, 10),
      general: parseInt(document.getElementById('set-loan-general').value, 10)
    },
    maxBooks: {
      student: parseInt(document.getElementById('set-max-student').value, 10),
      faculty: parseInt(document.getElementById('set-max-faculty').value, 10),
      general: parseInt(document.getElementById('set-max-general').value, 10)
    }
  };
  setData(KEYS.settings, settings);
  document.getElementById('library-name').textContent = settings.libraryName;
  showToast('Settings saved.');
}

// ===== BACKUP / RESTORE =====
function exportBackup() {
  const data = {
    books: getData(KEYS.books),
    members: getData(KEYS.members),
    transactions: getData(KEYS.transactions),
    activity: getData(KEYS.activity),
    settings: getSettings(),
    exportDate: new Date().toISOString()
  };
  downloadFile(JSON.stringify(data, null, 2), 'lms-backup.json', 'application/json');
  showToast('Backup exported.', 'info');
}

function importBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (evt) {
    try {
      const data = JSON.parse(evt.target.result);
      if (!data.books || !data.members || !data.transactions) {
        showToast('Invalid backup file.', 'error');
        return;
      }
      showConfirm('Import will replace ALL current data. Continue?', () => {
        setData(KEYS.books, data.books);
        setData(KEYS.members, data.members);
        setData(KEYS.transactions, data.transactions);
        if (data.activity) setData(KEYS.activity, data.activity);
        if (data.settings) setData(KEYS.settings, data.settings);
        showToast('Data imported successfully.');
        renderDashboard();
      });
    } catch {
      showToast('Error reading backup file.', 'error');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function clearAllData() {
  showConfirm('This will permanently delete ALL data (books, members, transactions, fines). Are you sure?', () => {
    Object.values(KEYS).forEach(key => localStorage.removeItem(key));
    showToast('All data cleared.');
    renderDashboard();
  });
}

// ===== CONFIRM MODAL =====
let confirmCallback = null;
function showConfirm(message, onConfirm) {
  document.getElementById('confirm-message').textContent = message;
  confirmCallback = onConfirm;
  document.getElementById('confirm-btn').onclick = () => {
    closeConfirmModal();
    if (confirmCallback) confirmCallback();
    confirmCallback = null;
  };
  document.getElementById('confirm-modal').classList.add('active');
}
function closeConfirmModal() { document.getElementById('confirm-modal').classList.remove('active'); }

// ===== UTILITIES =====
function esc(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
function csvEsc(val) {
  const s = String(val == null ? '' : val);
  return s.includes(',') || s.includes('"') || s.includes('\n') ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
function isOverdue(t) {
  if (t.status !== 'issued') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(t.dueDate);
  due.setHours(0, 0, 0, 0);
  return today > due;
}

// ===== DUMMY DATA =====
function populateDummyData() {
  // Only populate if no books exist yet
  if (getData(KEYS.books).length > 0) return;

  const today = new Date();
  const d = (daysAgo) => {
    const dt = new Date(today);
    dt.setDate(dt.getDate() - daysAgo);
    return dt.toISOString().split('T')[0];
  };
  const f = (daysFromNow) => {
    const dt = new Date(today);
    dt.setDate(dt.getDate() + daysFromNow);
    return dt.toISOString().split('T')[0];
  };

  // --- Books ---
  const books = [
    { id: 'b-001', title: 'Data Structures and Algorithms', author: 'Thomas H. Cormen', isbn: '978-0262033848', publisher: 'MIT Press', category: 'Computer Science', edition: '3rd', totalCopies: 5, availableCopies: 2, dateAdded: d(90) },
    { id: 'b-002', title: 'Introduction to the Theory of Computation', author: 'Michael Sipser', isbn: '978-1133187790', publisher: 'Cengage', category: 'Computer Science', edition: '3rd', totalCopies: 3, availableCopies: 1, dateAdded: d(85) },
    { id: 'b-003', title: 'Operating System Concepts', author: 'Abraham Silberschatz', isbn: '978-1118063330', publisher: 'Wiley', category: 'Computer Science', edition: '10th', totalCopies: 4, availableCopies: 2, dateAdded: d(80) },
    { id: 'b-004', title: 'Engineering Mathematics', author: 'B.S. Grewal', isbn: '978-8174091154', publisher: 'Khanna Publishers', category: 'Mathematics', edition: '44th', totalCopies: 6, availableCopies: 4, dateAdded: d(100) },
    { id: 'b-005', title: 'Digital Logic and Computer Design', author: 'M. Morris Mano', isbn: '978-0132145374', publisher: 'Pearson', category: 'Electronics', edition: '5th', totalCopies: 3, availableCopies: 2, dateAdded: d(70) },
    { id: 'b-006', title: 'Database System Concepts', author: 'Avi Silberschatz', isbn: '978-0078022159', publisher: 'McGraw-Hill', category: 'Computer Science', edition: '7th', totalCopies: 4, availableCopies: 3, dateAdded: d(60) },
    { id: 'b-007', title: 'Computer Networks', author: 'Andrew S. Tanenbaum', isbn: '978-0132126953', publisher: 'Pearson', category: 'Computer Science', edition: '5th', totalCopies: 3, availableCopies: 2, dateAdded: d(75) },
    { id: 'b-008', title: 'Discrete Mathematics and Its Applications', author: 'Kenneth H. Rosen', isbn: '978-0073383095', publisher: 'McGraw-Hill', category: 'Mathematics', edition: '8th', totalCopies: 4, availableCopies: 3, dateAdded: d(65) },
    { id: 'b-009', title: 'The C Programming Language', author: 'Brian W. Kernighan', isbn: '978-0131103627', publisher: 'Prentice Hall', category: 'Programming', edition: '2nd', totalCopies: 5, availableCopies: 4, dateAdded: d(110) },
    { id: 'b-010', title: 'Artificial Intelligence: A Modern Approach', author: 'Stuart Russell', isbn: '978-0136042594', publisher: 'Pearson', category: 'Computer Science', edition: '4th', totalCopies: 3, availableCopies: 1, dateAdded: d(50) },
    { id: 'b-011', title: 'Clean Code', author: 'Robert C. Martin', isbn: '978-0132350884', publisher: 'Prentice Hall', category: 'Programming', edition: '1st', totalCopies: 4, availableCopies: 3, dateAdded: d(45) },
    { id: 'b-012', title: 'Physics for Engineers', author: 'R.K. Gaur', isbn: '978-8177091578', publisher: 'Dhanpat Rai', category: 'Physics', edition: '2nd', totalCopies: 5, availableCopies: 5, dateAdded: d(95) }
  ];

  // --- Members ---
  const members = [
    { id: 'm-001', name: 'Rahul Sharma', memberId: 'STU-2024-001', email: 'rahul.sharma@college.edu', phone: '9876543210', type: 'student', dateJoined: d(60) },
    { id: 'm-002', name: 'Priya Patel', memberId: 'STU-2024-002', email: 'priya.patel@college.edu', phone: '9876543211', type: 'student', dateJoined: d(55) },
    { id: 'm-003', name: 'Dr. Anita Desai', memberId: 'FAC-2023-001', email: 'anita.desai@college.edu', phone: '9876543212', type: 'faculty', dateJoined: d(120) },
    { id: 'm-004', name: 'Amit Kumar', memberId: 'STU-2024-003', email: 'amit.kumar@college.edu', phone: '9876543213', type: 'student', dateJoined: d(50) },
    { id: 'm-005', name: 'Sneha Gupta', memberId: 'STU-2024-004', email: 'sneha.gupta@college.edu', phone: '9876543214', type: 'student', dateJoined: d(48) },
    { id: 'm-006', name: 'Prof. Rajesh Verma', memberId: 'FAC-2023-002', email: 'rajesh.verma@college.edu', phone: '9876543215', type: 'faculty', dateJoined: d(100) },
    { id: 'm-007', name: 'Neha Singh', memberId: 'GEN-2024-001', email: 'neha.singh@gmail.com', phone: '9876543216', type: 'general', dateJoined: d(30) },
    { id: 'm-008', name: 'Vikram Joshi', memberId: 'STU-2024-005', email: 'vikram.joshi@college.edu', phone: '9876543217', type: 'student', dateJoined: d(40) }
  ];

  // --- Transactions ---
  const transactions = [
    // Currently issued - on time
    { id: 't-001', bookId: 'b-001', bookTitle: 'Data Structures and Algorithms', memberDbId: 'm-001', memberName: 'Rahul Sharma', memberId: 'STU-2024-001', issueDate: d(5), dueDate: f(9), returnDate: null, status: 'issued', renewals: 0, overdueDays: 0, fine: 0, finePaid: false },
    { id: 't-002', bookId: 'b-002', bookTitle: 'Introduction to the Theory of Computation', memberDbId: 'm-002', memberName: 'Priya Patel', memberId: 'STU-2024-002', issueDate: d(7), dueDate: f(7), returnDate: null, status: 'issued', renewals: 0, overdueDays: 0, fine: 0, finePaid: false },
    { id: 't-003', bookId: 'b-003', bookTitle: 'Operating System Concepts', memberDbId: 'm-004', memberName: 'Amit Kumar', memberId: 'STU-2024-003', issueDate: d(3), dueDate: f(11), returnDate: null, status: 'issued', renewals: 0, overdueDays: 0, fine: 0, finePaid: false },

    // Currently issued - OVERDUE
    { id: 't-004', bookId: 'b-001', bookTitle: 'Data Structures and Algorithms', memberDbId: 'm-005', memberName: 'Sneha Gupta', memberId: 'STU-2024-004', issueDate: d(25), dueDate: d(11), returnDate: null, status: 'issued', renewals: 1, overdueDays: 0, fine: 0, finePaid: false },
    { id: 't-005', bookId: 'b-010', bookTitle: 'Artificial Intelligence: A Modern Approach', memberDbId: 'm-003', memberName: 'Dr. Anita Desai', memberId: 'FAC-2023-001', issueDate: d(40), dueDate: d(10), returnDate: null, status: 'issued', renewals: 0, overdueDays: 0, fine: 0, finePaid: false },
    { id: 't-006', bookId: 'b-002', bookTitle: 'Introduction to the Theory of Computation', memberDbId: 'm-008', memberName: 'Vikram Joshi', memberId: 'STU-2024-005', issueDate: d(20), dueDate: d(6), returnDate: null, status: 'issued', renewals: 0, overdueDays: 0, fine: 0, finePaid: false },

    // Currently issued - renewed
    { id: 't-007', bookId: 'b-001', bookTitle: 'Data Structures and Algorithms', memberDbId: 'm-006', memberName: 'Prof. Rajesh Verma', memberId: 'FAC-2023-002', issueDate: d(20), dueDate: f(10), returnDate: null, status: 'issued', renewals: 1, overdueDays: 0, fine: 0, finePaid: false },

    // Returned - no fine
    { id: 't-008', bookId: 'b-004', bookTitle: 'Engineering Mathematics', memberDbId: 'm-001', memberName: 'Rahul Sharma', memberId: 'STU-2024-001', issueDate: d(30), dueDate: d(16), returnDate: d(18), status: 'returned', renewals: 0, overdueDays: 0, fine: 0, finePaid: false },
    { id: 't-009', bookId: 'b-009', bookTitle: 'The C Programming Language', memberDbId: 'm-002', memberName: 'Priya Patel', memberId: 'STU-2024-002', issueDate: d(40), dueDate: d(26), returnDate: d(28), status: 'returned', renewals: 0, overdueDays: 0, fine: 0, finePaid: false },

    // Returned - with fine (paid)
    { id: 't-010', bookId: 'b-007', bookTitle: 'Computer Networks', memberDbId: 'm-004', memberName: 'Amit Kumar', memberId: 'STU-2024-003', issueDate: d(45), dueDate: d(31), returnDate: d(25), status: 'returned', renewals: 0, overdueDays: 6, fine: 12, finePaid: true },
    { id: 't-011', bookId: 'b-006', bookTitle: 'Database System Concepts', memberDbId: 'm-005', memberName: 'Sneha Gupta', memberId: 'STU-2024-004', issueDate: d(50), dueDate: d(36), returnDate: d(32), status: 'returned', renewals: 0, overdueDays: 4, fine: 8, finePaid: true },

    // Returned - with fine (unpaid)
    { id: 't-012', bookId: 'b-005', bookTitle: 'Digital Logic and Computer Design', memberDbId: 'm-007', memberName: 'Neha Singh', memberId: 'GEN-2024-001', issueDate: d(35), dueDate: d(21), returnDate: d(14), status: 'returned', renewals: 0, overdueDays: 7, fine: 14, finePaid: false },
    { id: 't-013', bookId: 'b-008', bookTitle: 'Discrete Mathematics and Its Applications', memberDbId: 'm-008', memberName: 'Vikram Joshi', memberId: 'STU-2024-005', issueDate: d(28), dueDate: d(14), returnDate: d(11), status: 'returned', renewals: 0, overdueDays: 3, fine: 6, finePaid: false },

    // Returned - with fine (paid) older
    { id: 't-014', bookId: 'b-011', bookTitle: 'Clean Code', memberDbId: 'm-003', memberName: 'Dr. Anita Desai', memberId: 'FAC-2023-001', issueDate: d(60), dueDate: d(30), returnDate: d(25), status: 'returned', renewals: 1, overdueDays: 5, fine: 10, finePaid: true },
    { id: 't-015', bookId: 'b-010', bookTitle: 'Artificial Intelligence: A Modern Approach', memberDbId: 'm-001', memberName: 'Rahul Sharma', memberId: 'STU-2024-001', issueDate: d(55), dueDate: d(41), returnDate: d(38), status: 'returned', renewals: 0, overdueDays: 3, fine: 6, finePaid: true },
  ];

  // --- Activity Log ---
  const activity = [
    { id: 'a-001', timestamp: new Date(today.getTime() - 1 * 3600000).toISOString(), type: 'issue', message: 'Issued "Operating System Concepts" to Amit Kumar (STU-2024-003)' },
    { id: 'a-002', timestamp: new Date(today.getTime() - 5 * 3600000).toISOString(), type: 'issue', message: 'Issued "Data Structures and Algorithms" to Rahul Sharma (STU-2024-001)' },
    { id: 'a-003', timestamp: new Date(today.getTime() - 24 * 3600000).toISOString(), type: 'renew', message: 'Renewed "Data Structures and Algorithms" for Prof. Rajesh Verma — new due: ' + f(10) },
    { id: 'a-004', timestamp: new Date(today.getTime() - 48 * 3600000).toISOString(), type: 'return', message: 'Returned "Engineering Mathematics" by Rahul Sharma' },
    { id: 'a-005', timestamp: new Date(today.getTime() - 72 * 3600000).toISOString(), type: 'fine_paid', message: 'Fine ₹12 paid by Amit Kumar for "Computer Networks"' },
    { id: 'a-006', timestamp: new Date(today.getTime() - 96 * 3600000).toISOString(), type: 'return', message: 'Returned "Computer Networks" by Amit Kumar (Fine: ₹12)' },
    { id: 'a-007', timestamp: new Date(today.getTime() - 120 * 3600000).toISOString(), type: 'return', message: 'Returned "Digital Logic and Computer Design" by Neha Singh (Fine: ₹14)' },
    { id: 'a-008', timestamp: new Date(today.getTime() - 150 * 3600000).toISOString(), type: 'add_member', message: 'Registered member: Neha Singh (GEN-2024-001)' },
    { id: 'a-009', timestamp: new Date(today.getTime() - 200 * 3600000).toISOString(), type: 'add_book', message: 'Added book: "Clean Code"' },
    { id: 'a-010', timestamp: new Date(today.getTime() - 250 * 3600000).toISOString(), type: 'add_book', message: 'Added book: "Artificial Intelligence: A Modern Approach"' },
    { id: 'a-011', timestamp: new Date(today.getTime() - 300 * 3600000).toISOString(), type: 'fine_paid', message: 'Fine ₹8 paid by Sneha Gupta for "Database System Concepts"' },
    { id: 'a-012', timestamp: new Date(today.getTime() - 350 * 3600000).toISOString(), type: 'add_member', message: 'Registered member: Vikram Joshi (STU-2024-005)' },
  ];

  setData(KEYS.books, books);
  setData(KEYS.members, members);
  setData(KEYS.transactions, transactions);
  setData(KEYS.activity, activity);
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  populateDummyData();
  renderDashboard();
});
