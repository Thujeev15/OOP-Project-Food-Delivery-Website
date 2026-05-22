const API_BASE = window.location.origin;

const API = {
  me: `${API_BASE}/api/auth/me`,
  login: `${API_BASE}/api/auth/login`,
  register: `${API_BASE}/api/auth/register`,
  logout: `${API_BASE}/api/auth/logout`,
  foods: `${API_BASE}/api/foods`,
  featuredFoods: `${API_BASE}/api/featured-foods`,
  reviewsPublic: `${API_BASE}/api/reviews/public`,
  userOrders: `${API_BASE}/api/user/orders`,
  userProfile: `${API_BASE}/api/user/profile`,
  userReviews: `${API_BASE}/api/user/reviews`,
  userReviewCreate: `${API_BASE}/api/user/reviews`,
  userOrderCreate: `${API_BASE}/api/user/orders`,
  userOrderDelete: `${API_BASE}/api/user/orders`,
  adminFoods: `${API_BASE}/api/admin/foods`,
  adminUsers: `${API_BASE}/api/admin/users`,
  adminOrders: `${API_BASE}/api/admin/orders`,
  adminReviews: `${API_BASE}/api/admin/reviews`,
  adminDashboard: `${API_BASE}/api/admin/dashboard`
};

const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value || 0));

async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const message = payload?.message || payload?.error || response.statusText;
    throw new Error(message || 'Request failed');
  }
  return payload;
}

function statusClass(status) {
  return `status status-${String(status || '').toLowerCase()}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"]+/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
}

function renderFoodCard(food, actionLabel = 'Book Now') {
  return `
    <article class="food-card card">
      <img src="${escapeHtml(food.imageUrl)}" alt="${escapeHtml(food.name)}">
      <div class="card-body">
        <div class="pill-row">
          <span class="pill">${escapeHtml(food.category)}</span>
          <span class="pill">${food.prepTimeMinutes} min</span>
          ${food.featured ? '<span class="pill">Featured</span>' : ''}
        </div>
        <h3>${escapeHtml(food.name)}</h3>
        <p class="muted">${escapeHtml(food.description)}</p>
        <div class="meta-row" style="justify-content: space-between; align-items: center; margin-top: 14px;">
          <strong style="font-size: 1.2rem;">${money(food.price)}</strong>
          <button class="primary-btn" data-food-id="${food.id}">${actionLabel}</button>
        </div>
      </div>
    </article>`;
}

function bindLandingFoodActions(user) {
  const featuredEl = document.querySelector('[data-featured-foods]');
  if (!featuredEl) return;

  featuredEl.querySelectorAll('[data-food-id]').forEach((button) => {
    button.onclick = () => {
      if (!user) {
        window.location.href = 'login.html';
        return;
      }
      if (user.role === 'ADMIN') {
        window.location.href = 'admin.html';
        return;
      }
      window.location.href = `checkout.html?foodId=${encodeURIComponent(button.dataset.foodId)}`;
    };
  });
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

async function loadCurrentUser() {
  try {
    return await request(API.me, { method: 'POST' });
  } catch {
    return null;
  }
}

function bindLogout() {
  document.querySelectorAll('[data-logout]').forEach((button) => {
    button.addEventListener('click', async () => {
      await request(API.logout, { method: 'POST' });
      window.location.href = 'index.html';
    });
  });
}

async function initLanding() {
  const [featured, recent, reviews, user] = await Promise.all([
    request(API.featuredFoods),
    request(API.foods),
    request(API.reviewsPublic),
    loadCurrentUser()
  ]);

  const heroUser = document.querySelector('[data-hero-user]');
  if (heroUser) {
    heroUser.textContent = user ? `Welcome back, ${user.fullName}` : 'Fresh meals, fast delivery';
  }

  const featuredEl = document.querySelector('[data-featured-foods]');
  if (featuredEl) {
    const featuredIds = new Set((featured || []).map((f) => f.id));
    const others = (recent || []).filter((f) => !featuredIds.has(f.id));
    // show featured first, then recent available foods so admin-created items appear
    const combined = [...(featured || []), ...others];
    featuredEl.innerHTML = combined
      .map((food) => renderFoodCard(food, user ? 'Book Now' : 'Login to Order'))
      .join('');
  }

  const reviewWrap = document.querySelector('[data-public-reviews]');
  if (reviewWrap) {
    reviewWrap.innerHTML = reviews.map((review) => `
      <article class="review-card card">
        <div class="card-body">
          <div class="pill-row">
            <span class="pill">${escapeHtml(review.foodItemName)}</span>
            <span class="pill">${review.rating} / 5</span>
          </div>
          <h4>${escapeHtml(review.userName)}</h4>
          <p class="muted">${escapeHtml(review.comment)}</p>
        </div>
      </article>`).join('');
  }

  bindLandingFoodActions(user);
  bindLogout();
}

async function initAuthPage() {
  const user = await loadCurrentUser();
  if (user) {
    window.location.href = user.role === 'ADMIN' ? '/admin.html' : '/dashboard.html';
    return;
  }

  const tabs = document.querySelectorAll('[data-auth-tab]');
  const panels = document.querySelectorAll('[data-auth-panel]');
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((item) => item.classList.remove('primary-btn'));
    tab.classList.add('primary-btn');
    const target = tab.dataset.authTab;
    panels.forEach((panel) => panel.hidden = panel.dataset.authPanel !== target);
  }));

  const loginForm = document.querySelector('[data-login-form]');
  loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    // prevent double submit
    if (formEl.dataset.submitting === 'true') return;
    formEl.dataset.submitting = 'true';
    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const form = new FormData(formEl);
      const payload = Object.fromEntries(form.entries());
      const result = await request(API.login, { method: 'POST', body: JSON.stringify(payload) });
      window.location.href = result.role === 'ADMIN' ? '/admin.html' : '/dashboard.html';
    } catch (err) {
      // show a simple alert for now and keep the user on the page
      alert(err.message || 'Login failed');
    } finally {
      formEl.dataset.submitting = 'false';
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  const registerForm = document.querySelector('[data-register-form]');
  registerForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    if (formEl.dataset.submitting === 'true') return;
    formEl.dataset.submitting = 'true';
    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const form = new FormData(formEl);
      const payload = Object.fromEntries(form.entries());
      await request(API.register, { method: 'POST', body: JSON.stringify(payload) });
      const result = await request(API.login, { method: 'POST', body: JSON.stringify({ email: payload.email, password: payload.password }) });
      window.location.href = result.role === 'ADMIN' ? '/admin.html' : '/dashboard.html';
    } catch (err) {
      alert(err.message || 'Registration failed');
    } finally {
      formEl.dataset.submitting = 'false';
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  bindLogout();
}

async function initDashboard() {
  const user = await loadCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  if (user.role === 'ADMIN') {
    window.location.href = 'admin.html';
    return;
  }

  document.querySelector('[data-user-name]').textContent = user.fullName;
  document.querySelector('[data-user-email]').textContent = user.email;
  document.querySelector('[data-user-address]').textContent = user.address || 'No address saved yet';
  document.querySelector('[name="fullName"]').value = user.fullName || '';
  document.querySelector('[name="phone"]').value = user.phone || '';
  document.querySelector('[name="address"]').value = user.address || '';

  const [foods, orders, reviews] = await Promise.all([
    request(API.foods),
    request(API.userOrders),
    request(API.userReviews)
  ]);

  const catalog = document.querySelector('[data-catalog]');
  catalog.innerHTML = foods.map((food) => renderFoodCard(food, 'Book Now')).join('');
  catalog.querySelectorAll('[data-food-id]').forEach((button) => {
    button.onclick = () => {
      window.location.href = `checkout.html?foodId=${encodeURIComponent(button.dataset.foodId)}`;
    };
  });

  const orderWrap = document.querySelector('[data-orders]');
  orderWrap.innerHTML = orders.length ? orders.map((order) => `
    <tr>
      <td>${escapeHtml(order.foodItemName)}</td>
      <td>${order.quantity}</td>
      <td>${money(order.totalPrice)}</td>
      <td><span class="${statusClass(order.status)}">${escapeHtml(order.status)}</span></td>
      <td>${escapeHtml(order.updatedAt || order.createdAt)}</td>
      <td><button type="button" class="danger-btn" data-delete-order="${order.id}">Delete</button></td>
    </tr>`).join('') : '<tr><td colspan="6">No orders yet.</td></tr>';

  orderWrap.querySelectorAll('[data-delete-order]').forEach((button) => {
    button.onclick = async () => {
      if (!window.confirm('Do you want to delete this order?')) return;
      try {
        await request(`${API.userOrderDelete}/${button.dataset.deleteOrder}`, { method: 'DELETE' });
        alert('Order deleted');
        initDashboard();
      } catch (err) {
        alert(err.message || 'Failed to delete order');
      }
    };
  });

  const reviewWrap = document.querySelector('[data-reviews]');
  reviewWrap.innerHTML = reviews.length ? reviews.map((review) => `
    <tr>
      <td>${escapeHtml(review.foodItemName)}</td>
      <td>${review.rating}</td>
      <td>${escapeHtml(review.comment)}</td>
      <td>${review.approved ? 'Approved' : 'Pending'}</td>
      <td>
        <button class="soft-btn" data-edit-review="${review.id}">Edit</button>
        <button class="danger-btn" data-delete-review="${review.id}">Delete</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="5">No reviews yet.</td></tr>';

  const reviewFoodSelect = document.querySelector('[data-review-food]');
  reviewFoodSelect.innerHTML = ['<option value="">Choose a food item</option>', ...foods.map((food) => `<option value="${food.id}">${escapeHtml(food.name)} - ${money(food.price)}</option>`)].join('');

  const saveProfileButton = document.querySelector('[data-save-profile]');
  if (saveProfileButton) {
    saveProfileButton.onclick = async () => {
      const fullName = document.querySelector('[name="fullName"]').value;
      const phone = document.querySelector('[name="phone"]').value;
      const address = document.querySelector('[name="address"]').value;
      await request(API.userProfile, { method: 'PUT', body: JSON.stringify({ fullName, phone, address }) });
      alert('Profile updated');
      initDashboard();
    };
  }

  const reviewForm = document.querySelector('[data-review-form]');
  if (reviewForm) {
    reviewForm.onsubmit = async (event) => {
      event.preventDefault();
      const formEl = event.currentTarget;
      if (formEl.dataset.submitting === 'true') return;

      const form = new FormData(formEl);
      const payload = Object.fromEntries(form.entries());
      if (!payload.foodItemId) {
        alert('Please choose a food item');
        return;
      }

      payload.rating = Number(payload.rating);
      formEl.dataset.submitting = 'true';
      const submitBtn = formEl.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        if (formEl.dataset.mode === 'edit' && formEl.dataset.id) {
          await request(`${API.userReviews}/${formEl.dataset.id}`, { method: 'PUT', body: JSON.stringify(payload) });
          alert('Review updated and sent for re-approval');
        } else {
          await request(API.userReviewCreate, { method: 'POST', body: JSON.stringify(payload) });
          alert('Review submitted for admin approval');
        }
        formEl.reset();
        formEl.dataset.mode = 'create';
        delete formEl.dataset.id;
        initDashboard();
      } catch (err) {
        alert(err.message || 'Review submission failed');
      } finally {
        formEl.dataset.submitting = 'false';
        if (submitBtn) submitBtn.disabled = false;
      }
    };
  }

  // attach edit/delete handlers for reviews
  reviewWrap.querySelectorAll('[data-delete-review]').forEach((button) => {
    button.onclick = async () => {
      if (!window.confirm('Delete this review?')) return;
      try {
        await request(`${API.userReviews}/${button.dataset.deleteReview}`, { method: 'DELETE' });
        initDashboard();
      } catch (err) {
        alert(err.message || 'Failed to delete review');
      }
    };
  });

  reviewWrap.querySelectorAll('[data-edit-review]').forEach((button) => {
    button.onclick = () => {
      const review = reviews.find((r) => r.id === button.dataset.editReview);
      const form = document.querySelector('[data-review-form]');
      form.dataset.mode = 'edit';
      form.dataset.id = review.id;
      form.elements.namedItem('foodItemId').value = review.foodItemId;
      form.elements.namedItem('rating').value = review.rating;
      form.elements.namedItem('comment').value = review.comment;
      window.location.hash = '#review-form';
    };
  });

  bindLogout();
}

async function initAdmin() {
  const user = await loadCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  if (user.role !== 'ADMIN') {
    window.location.href = 'dashboard.html';
    return;
  }

  document.querySelector('[data-admin-name]').textContent = user.fullName;

  const [summary, foods, users, orders, reviews] = await Promise.all([
    request(API.adminDashboard),
    request(API.adminFoods),
    request(API.adminUsers),
    request(API.adminOrders),
    request(API.adminReviews)
  ]);

  document.querySelector('[data-summary-foods]').textContent = summary.foodCount;
  document.querySelector('[data-summary-users]').textContent = summary.userCount;
  document.querySelector('[data-summary-orders]').textContent = summary.orderCount;
  document.querySelector('[data-summary-reviews]').textContent = summary.reviewCount;

  const foodTable = document.querySelector('[data-admin-foods]');
  foodTable.innerHTML = foods.map((food) => `
    <tr>
      <td>${escapeHtml(food.name)}</td>
      <td>${escapeHtml(food.category)}</td>
      <td>${money(food.price)}</td>
      <td>${food.available ? 'Available' : 'Hidden'}</td>
      <td>
        <button class="soft-btn" data-edit-food="${food.id}">Edit</button>
        <button class="danger-btn" data-delete-food="${food.id}">Delete</button>
      </td>
    </tr>`).join('');

  const userTable = document.querySelector('[data-admin-users]');
  userTable.innerHTML = users.map((u) => `
    <tr>
      <td>${escapeHtml(u.fullName)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.role)}</td>
      <td>
        <button class="soft-btn" data-promote-user="${u.id}">Toggle Role</button>
        <button class="danger-btn" data-delete-user="${u.id}">Delete</button>
      </td>
    </tr>`).join('');

  const orderTable = document.querySelector('[data-admin-orders]');
  orderTable.innerHTML = orders.map((order) => `
    <tr>
      <td>${escapeHtml(order.userName)}</td>
      <td>${escapeHtml(order.foodItemName)}</td>
      <td>${money(order.totalPrice)}</td>
      <td><span class="${statusClass(order.status)}">${escapeHtml(order.status)}</span></td>
      <td>
        <select class="select" data-order-status="${order.id}">
          ${['PENDING', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].map((status) => `<option value="${status}" ${status === order.status ? 'selected' : ''}>${status}</option>`).join('')}
        </select>
      </td>
    </tr>`).join('');

  const reviewTable = document.querySelector('[data-admin-reviews]');
  reviewTable.innerHTML = reviews.map((review) => `
    <tr>
      <td>${escapeHtml(review.userName)}</td>
      <td>${escapeHtml(review.foodItemName)}</td>
      <td>${review.rating}</td>
      <td>${review.approved ? 'Approved' : 'Pending'}</td>
      <td>
        <button class="soft-btn" data-approve-review="${review.id}">Approve</button>
        <button class="danger-btn" data-delete-review="${review.id}">Delete</button>
      </td>
    </tr>`).join('');

  const foodForm = document.querySelector('[data-food-form]');
  if (foodForm) {
    foodForm.onsubmit = async (event) => {
      event.preventDefault();
      const formEl = event.currentTarget;
      if (formEl.dataset.submitting === 'true') return;
      formEl.dataset.submitting = 'true';

      const submitBtn = document.querySelector('[data-food-submit]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const form = new FormData(formEl);
        const payload = Object.fromEntries(form.entries());
        payload.available = formEl.querySelector('[name="available"]').checked;
        payload.featured = formEl.querySelector('[name="featured"]').checked;
        payload.prepTimeMinutes = Number(payload.prepTimeMinutes);
        payload.price = Number(payload.price);

        if (formEl.dataset.mode === 'edit' && formEl.dataset.id) {
          await request(`${API.adminFoods}/${formEl.dataset.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        } else {
          await request(API.adminFoods, { method: 'POST', body: JSON.stringify(payload) });
        }

        formEl.reset();
        formEl.dataset.mode = 'create';
        delete formEl.dataset.id;
        if (submitBtn) submitBtn.textContent = 'Create Food Item';
        initAdmin();
      } finally {
        formEl.dataset.submitting = 'false';
        if (submitBtn) submitBtn.disabled = false;
      }
    };
  }

  foodTable.querySelectorAll('[data-delete-food]').forEach((button) => button.addEventListener('click', async () => {
    await request(`${API.adminFoods}/${button.dataset.deleteFood}`, { method: 'DELETE' });
    initAdmin();
  }));

  foodTable.querySelectorAll('[data-edit-food]').forEach((button) => button.addEventListener('click', () => {
    const food = foods.find((item) => item.id === button.dataset.editFood);
    const form = document.querySelector('[data-food-form]');
    const elements = form.elements;
    form.dataset.mode = 'edit';
    form.dataset.id = food.id;
    elements.namedItem('name').value = food.name;
    elements.namedItem('description').value = food.description;
    elements.namedItem('category').value = food.category;
    elements.namedItem('price').value = food.price;
    elements.namedItem('imageUrl').value = food.imageUrl;
    elements.namedItem('prepTimeMinutes').value = food.prepTimeMinutes;
    elements.namedItem('available').checked = food.available;
    elements.namedItem('featured').checked = food.featured;
    document.querySelector('[data-food-submit]').textContent = 'Update Food Item';
    window.location.hash = '#food-form';
  }));

  userTable.querySelectorAll('[data-delete-user]').forEach((button) => button.addEventListener('click', async () => {
    await request(`${API.adminUsers}/${button.dataset.deleteUser}`, { method: 'DELETE' });
    initAdmin();
  }));

  userTable.querySelectorAll('[data-promote-user]').forEach((button) => button.addEventListener('click', async () => {
    const target = users.find((item) => item.id === button.dataset.promoteUser);
    const nextRole = target.role === 'ADMIN' ? 'USER' : 'ADMIN';
    await request(`${API.adminUsers}/${button.dataset.promoteUser}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role: nextRole })
    });
    initAdmin();
  }));

  orderTable.querySelectorAll('[data-order-status]').forEach((select) => select.addEventListener('change', async () => {
    await request(`${API.adminOrders}/${select.dataset.orderStatus}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: select.value })
    });
    initAdmin();
  }));

  reviewTable.querySelectorAll('[data-approve-review]').forEach((button) => button.addEventListener('click', async () => {
    await request(`${API.adminReviews}/${button.dataset.approveReview}/approve`, { method: 'PUT' });
    initAdmin();
  }));

  reviewTable.querySelectorAll('[data-delete-review]').forEach((button) => button.addEventListener('click', async () => {
    await request(`${API.adminReviews}/${button.dataset.deleteReview}`, { method: 'DELETE' });
    initAdmin();
  }));

  bindLogout();
}

async function initCheckout() {
  const user = await loadCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return;
  }
  if (user.role === 'ADMIN') {
    window.location.href = 'admin.html';
    return;
  }

  const foodId = getQueryParam('foodId');
  if (!foodId) {
    window.location.href = 'dashboard.html';
    return;
  }

  const foods = await request(API.foods);
  const food = foods.find((item) => item.id === foodId);
  if (!food) {
    alert('Selected food item was not found');
    window.location.href = 'dashboard.html';
    return;
  }

  const foodWrap = document.querySelector('[data-checkout-food]');
  const totalEl = document.querySelector('[data-checkout-total]');
  const checkoutForm = document.querySelector('[data-checkout-form]');
  if (!foodWrap || !totalEl || !checkoutForm) return;

  foodWrap.innerHTML = `
    <article class="food-card card">
      <img src="${escapeHtml(food.imageUrl)}" alt="${escapeHtml(food.name)}">
      <div class="card-body">
        <div class="pill-row">
          <span class="pill">${escapeHtml(food.category)}</span>
          <span class="pill">${food.prepTimeMinutes} min</span>
        </div>
        <h3>${escapeHtml(food.name)}</h3>
        <p class="muted">${escapeHtml(food.description)}</p>
        <div class="meta-row" style="justify-content: space-between; align-items: center; margin-top: 14px;">
          <strong style="font-size: 1.2rem;">${money(food.price)}</strong>
          <span class="pill">Ready to order</span>
        </div>
      </div>
    </article>`;

  checkoutForm.elements.namedItem('customerName').value = user.fullName || '';
  checkoutForm.elements.namedItem('phone').value = user.phone || '';
  checkoutForm.elements.namedItem('address').value = user.address || '';

  const quantityInput = checkoutForm.elements.namedItem('quantity');
  const paymentInputs = checkoutForm.querySelectorAll('input[name="paymentMethod"]');
  const cardFields = checkoutForm.querySelectorAll('[data-card-fields]');
  const cardNameInput = checkoutForm.elements.namedItem('cardName');
  const cardNumberInput = checkoutForm.elements.namedItem('cardNumber');
  const expiryInput = checkoutForm.elements.namedItem('expiry');
  const cvvInput = checkoutForm.elements.namedItem('cvv');

  const updateTotal = () => {
    const quantity = Math.max(1, Number(quantityInput.value || 1));
    quantityInput.value = quantity;
    totalEl.textContent = money(Number(food.price) * quantity);
  };

  const updatePaymentMode = () => {
    const paymentMethod = checkoutForm.elements.namedItem('paymentMethod').value;
    const isCard = paymentMethod === 'CARD';

    cardFields.forEach((section) => {
      section.hidden = !isCard;
    });

    [cardNameInput, cardNumberInput, expiryInput, cvvInput].forEach((input) => {
      if (!input) return;
      input.disabled = !isCard;
      input.required = isCard;
      if (!isCard) input.value = '';
    });
  };

  quantityInput.oninput = updateTotal;
  paymentInputs.forEach((input) => {
    input.onchange = updatePaymentMode;
  });
  updateTotal();
  updatePaymentMode();

  checkoutForm.onsubmit = async (event) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    if (formEl.dataset.submitting === 'true') return;
    formEl.dataset.submitting = 'true';

    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const form = new FormData(formEl);
      const payload = Object.fromEntries(form.entries());
      const quantity = Math.max(1, Number(payload.quantity || 1));
      const paymentMethod = payload.paymentMethod || 'CARD';

      if (!payload.address.trim()) {
        alert('Please enter a delivery address');
        return;
      }

      await request(API.userProfile, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: payload.customerName,
          phone: payload.phone,
          address: payload.address
        })
      });

      await request(API.userOrderCreate, {
        method: 'POST',
        body: JSON.stringify({
          foodItemId: food.id,
          quantity,
          address: payload.address,
          note: payload.note || (paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid through demo checkout')
        })
      });

      alert(paymentMethod === 'COD'
        ? 'Cash on delivery selected. Your order has been placed.'
        : 'Payment successful. Your order has been placed.');
      window.location.href = 'dashboard.html';
    } catch (err) {
      alert(err.message || 'Checkout failed');
    } finally {
      formEl.dataset.submitting = 'false';
      if (submitBtn) submitBtn.disabled = false;
    }
  };

  bindLogout();
}

document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (page === 'landing') initLanding();
  if (page === 'auth') initAuthPage();
  if (page === 'dashboard') initDashboard();
  if (page === 'admin') initAdmin();
  if (page === 'checkout') initCheckout();
});
