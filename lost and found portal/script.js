const STORAGE_KEYS = {
  items: 'lost_found_items',
  users: 'lost_found_users',
  currentUser: 'lost_found_current_user'
};

const demoItems = [
  {
    id: 1,
    name: 'Brown leather wallet',
    type: 'found',
    category: 'wallet',
    location: 'Library block',
    description: 'Found near the reading hall with a student ID and some cash inside.',
    contact: 'Riya Shah',
    email: 'riya@campus.edu'
  },
  {
    id: 2,
    name: 'Silver keychain',
    type: 'lost',
    category: 'keys',
    location: 'Main gate',
    description: 'Black car key fob with a small blue tag. Last seen around 8:30 AM.',
    contact: 'Arjun Mehta',
    email: 'arjun@campus.edu'
  },
  {
    id: 3,
    name: 'Dell laptop bag',
    type: 'found',
    category: 'bag',
    location: 'Cafeteria',
    description: 'Blue canvas backpack with a university sticker and small tear at the side.',
    contact: 'Neha Verma',
    email: 'neha@campus.edu'
  },
  {
    id: 4,
    name: 'Round glasses',
    type: 'lost',
    category: 'glasses',
    location: 'Chemistry lab',
    description: 'Transparent frame with a slight scratch near the left lens.',
    contact: 'Kabir Khan',
    email: 'kabir@campus.edu'
  },
  {
    id: 5,
    name: 'MacBook Pro 13',
    type: 'found',
    category: 'laptop',
    location: 'Computer center',
    description: 'Silver laptop with a glow keyboard cover and a red sticker on the case.',
    contact: 'Aisha Patel',
    email: 'aisha@campus.edu'
  }
];

const itemsGrid = document.getElementById('itemsGrid');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const reportForm = document.getElementById('reportForm');
const authModal = document.getElementById('authModal');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const welcomeBadge = document.getElementById('welcomeBadge');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authTabs = document.querySelectorAll('.auth-tab');
const toast = document.getElementById('toast');
const closeModal = document.getElementById('closeModal');

let currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.currentUser) || 'null');
let users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || '[]');
let items = JSON.parse(localStorage.getItem(STORAGE_KEYS.items) || 'null');

if (!items) {
  items = demoItems;
  localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => toast.classList.remove('visible'), 2500);
}

function openModal() {
  authModal.classList.remove('hidden');
}

function closeAuthModal() {
  authModal.classList.add('hidden');
}

function updateAuthUI() {
  const loggedIn = !!currentUser;
  loginBtn.classList.toggle('hidden', loggedIn);
  logoutBtn.classList.toggle('hidden', !loggedIn);

  if (loggedIn) {
    welcomeBadge.textContent = `Hi, ${currentUser.name}`;
    welcomeBadge.classList.remove('hidden');
  } else {
    welcomeBadge.textContent = '';
    welcomeBadge.classList.add('hidden');
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  if (currentUser) {
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(currentUser));
  } else {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  }
}

function getFilteredItems() {
  const search = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;

  return items.filter((item) => {
    const matchesSearch =
      !search ||
      item.name.toLowerCase().includes(search) ||
      item.location.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search);

    const matchesCategory = category === 'all' || item.category === category;

    return matchesSearch && matchesCategory;
  });
}

function renderItems() {
  const filteredItems = getFilteredItems();

  if (!filteredItems.length) {
    itemsGrid.innerHTML = `
      <div class="empty-state">
        <h3>No items match your search.</h3>
        <p>Try a different keyword or category.</p>
      </div>
    `;
    return;
  }

  itemsGrid.innerHTML = filteredItems
    .map(
      (item) => `
        <article class="item-card">
          <div class="card-visual"></div>
          <div class="card-body">
            <div class="card-top">
              <h3>${item.name}</h3>
              <span class="badge ${item.type}">${item.type}</span>
            </div>
            <div class="meta">
              <span>${item.category}</span>
              <span>•</span>
              <span>${item.location}</span>
            </div>
            <p>${item.description}</p>
            <div class="card-actions">
              <button class="claim-btn" type="button" data-id="${item.id}">${currentUser ? 'Claim item' : 'Login to claim'}</button>
              <span>Contact: ${item.contact}</span>
            </div>
          </div>
        </article>
      `
    )
    .join('');

  document.querySelectorAll('.claim-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const itemId = Number(button.dataset.id);
      const item = items.find((entry) => entry.id === itemId);
      if (!item) return;

      if (!currentUser) {
        openModal();
        showToast('Please login to claim an item');
        return;
      }

      item.claimedBy = currentUser.name;
      item.status = 'claimed';
      saveState();
      renderItems();
      showToast(`Claim submitted for ${item.name}`);
    });
  });
}

function registerUser(name, email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = users.find((user) => user.email.toLowerCase() === normalizedEmail);

  if (existing) {
    showToast('This email already exists');
    return false;
  }

  const newUser = { id: Date.now(), name, email: normalizedEmail, password };
  users.push(newUser);
  currentUser = { id: newUser.id, name, email: normalizedEmail };
  saveState();
  updateAuthUI();
  renderItems();
  return true;
}

function loginUser(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find(
    (entry) => entry.email.toLowerCase() === normalizedEmail && entry.password === password
  );

  if (!user) {
    showToast('Invalid email or password');
    return false;
  }

  currentUser = { id: user.id, name: user.name, email: user.email };
  saveState();
  updateAuthUI();
  renderItems();
  return true;
}

function logoutUser() {
  currentUser = null;
  saveState();
  updateAuthUI();
  renderItems();
  showToast('You have been logged out');
}

searchInput.addEventListener('input', renderItems);
categoryFilter.addEventListener('change', renderItems);

reportForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!currentUser) {
    openModal();
    showToast('Login to report an item');
    return;
  }

  const newItem = {
    id: Date.now(),
    name: document.getElementById('itemName').value.trim(),
    type: document.getElementById('itemType').value,
    category: document.getElementById('itemCategory').value,
    location: document.getElementById('itemLocation').value.trim(),
    description: document.getElementById('itemDescription').value.trim(),
    contact: document.getElementById('contactName').value.trim(),
    email: document.getElementById('contactEmail').value.trim(),
    claimedBy: '',
    status: 'open'
  };

  items.unshift(newItem);
  saveState();
  reportForm.reset();
  renderItems();
  showToast('Item reported successfully');
});

loginBtn.addEventListener('click', () => {
  openModal();
  document.querySelector('.auth-tab[data-mode="login"]').click();
});

logoutBtn.addEventListener('click', logoutUser);
closeModal.addEventListener('click', closeAuthModal);

authTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    authTabs.forEach((btn) => btn.classList.toggle('active', btn === tab));
    const mode = tab.dataset.mode;
    loginForm.classList.toggle('active-form', mode === 'login');
    registerForm.classList.toggle('active-form', mode === 'register');
  });
});

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  if (loginUser(email, password)) {
    closeAuthModal();
    loginForm.reset();
    showToast('Login successful');
  }
});

registerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;

  if (name.length < 2) {
    showToast('Name should be at least 2 characters');
    return;
  }

  if (password.length < 6) {
    showToast('Password must be at least 6 characters');
    return;
  }

  if (registerUser(name, email, password)) {
    closeAuthModal();
    registerForm.reset();
    showToast('Registration successful');
  }
});

window.addEventListener('click', (event) => {
  if (event.target === authModal) {
    closeAuthModal();
  }
});

updateAuthUI();
renderItems();
