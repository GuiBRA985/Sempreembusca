
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const cfg = window.SEMPRE_EM_BUSCA_CONFIG;
const supabase = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);

const $ = s => document.querySelector(s);
const loginView = $('#loginView');
const dashboardView = $('#dashboardView');
const loginForm = $('#loginForm');
const loginMessage = $('#loginMessage');
const globalMessage = $('#globalMessage');

let products = [];
let categories = [];

function message(el, text, ok=false) {
  el.textContent = text || '';
  el.className = `message ${text ? (ok ? 'ok' : 'error') : ''}`;
}

function slugify(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;'
  }[c]));
}

async function ensureAuthorized() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  if ((user.email || '').toLowerCase() !== 'gui@bento.host') {
    await supabase.auth.signOut();
    message(loginMessage, 'Este usuário ainda não está autorizado para administrar o Sempre em Busca.');
    return false;
  }
  return true;
}

async function showDashboard() {
  if (!(await ensureAuthorized())) {
    loginView.classList.remove('hidden');
    dashboardView.classList.add('hidden');
    return;
  }
  loginView.classList.add('hidden');
  dashboardView.classList.remove('hidden');
  await loadAll();
}

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  message(loginMessage, 'Entrando...', true);
  const email = $('#loginEmail').value.trim();
  const password = $('#loginPassword').value;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return message(loginMessage, error.message);
  await showDashboard();
});

$('#signupBtn').addEventListener('click', async () => {
  const email = $('#loginEmail').value.trim();
  const password = $('#loginPassword').value;
  if (!email || !password) return message(loginMessage, 'Preencha e-mail e senha primeiro.');
  if (email.toLowerCase() !== 'gui@bento.host') return message(loginMessage, 'O primeiro acesso autorizado é gui@bento.host.');
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return message(loginMessage, error.message);
  if (data.session) {
    message(loginMessage, 'Conta criada e conectada.', true);
    await showDashboard();
  } else {
    message(loginMessage, 'Conta criada. Confirme o e-mail recebido e depois clique em Entrar.', true);
  }
});

$('#logoutBtn').addEventListener('click', async () => {
  await supabase.auth.signOut();
  location.reload();
});

async function loadAll() {
  const [{ data: cats, error: ce }, { data: prods, error: pe }] = await Promise.all([
    supabase.from('seb_categories').select('*').order('sort_order').order('name'),
    supabase.from('seb_products').select('*, seb_categories(name)').order('sort_order').order('created_at', { ascending: false })
  ]);
  if (ce || pe) return message(globalMessage, (ce || pe).message);
  categories = cats || [];
  products = prods || [];
  render();
}

function render() {
  $('#statProducts').textContent = products.length;
  $('#statActive').textContent = products.filter(p => p.is_active).length;
  $('#statFeatured').textContent = products.filter(p => p.is_featured).length;
  $('#statCategories').textContent = categories.length;

  const opts = categories.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  $('#productCategory').innerHTML = opts;
  $('#productCategoryFilter').innerHTML = `<option value="all">Todas as categorias</option>${opts}`;

  renderCategories();
  renderProducts();
}

function renderCategories() {
  $('#categoryList').innerHTML = categories.map(c => `
    <div class="category-row">
      <div><strong>${escapeHtml(c.name)}</strong><small>${c.is_active ? 'Ativa' : 'Oculta'}</small></div>
      <div class="row-actions">
        <button class="small-btn edit-cat" data-id="${c.id}">Editar</button>
        <button class="small-btn danger delete-cat" data-id="${c.id}">Excluir</button>
      </div>
    </div>`).join('');

  document.querySelectorAll('.edit-cat').forEach(b => b.onclick = () => openCategory(b.dataset.id));
  document.querySelectorAll('.delete-cat').forEach(b => b.onclick = () => deleteCategory(b.dataset.id));
}

function filteredProducts() {
  const q = $('#productSearch').value.trim().toLowerCase();
  const cat = $('#productCategoryFilter').value;
  return products.filter(p =>
    (!q || p.name.toLowerCase().includes(q)) &&
    (cat === 'all' || String(p.category_id) === cat)
  );
}

function renderProducts() {
  const list = filteredProducts();
  $('#productList').innerHTML = list.length ? list.map(p => `
    <div class="product-row">
      <div class="thumb">${p.image_url ? `<img src="${escapeHtml(p.image_url)}">` : '📦'}</div>
      <div class="grow">
        <strong>${escapeHtml(p.name)}</strong>
        <small>${escapeHtml(p.seb_categories?.name || 'Sem categoria')} · ${p.is_active ? 'Ativo' : 'Oculto'}${p.is_featured ? ' · ⭐ Destaque' : ''}</small>
      </div>
      <div class="row-actions">
        <button class="small-btn edit-product" data-id="${p.id}">Editar</button>
        <button class="small-btn danger delete-product" data-id="${p.id}">Excluir</button>
      </div>
    </div>`).join('') : `<div class="empty">Nenhum produto encontrado.</div>`;

  document.querySelectorAll('.edit-product').forEach(b => b.onclick = () => openProduct(b.dataset.id));
  document.querySelectorAll('.delete-product').forEach(b => b.onclick = () => deleteProduct(b.dataset.id));
}

$('#productSearch').addEventListener('input', renderProducts);
$('#productCategoryFilter').addEventListener('change', renderProducts);

$('#newProductBtn').onclick = () => {
  $('#productForm').reset();
  $('#productId').value = '';
  $('#productActive').checked = true;
  $('#productModalTitle').textContent = 'Novo produto';
  $('#productDialog').showModal();
};

function openProduct(id) {
  const p = products.find(x => String(x.id) === String(id));
  if (!p) return;
  $('#productId').value = p.id;
  $('#productName').value = p.name || '';
  $('#productLink').value = p.affiliate_url || '';
  $('#productPrice').value = p.price ?? '';
  $('#productCategory').value = p.category_id ?? '';
  $('#productImage').value = p.image_url || '';
  $('#productDescription').value = p.description || '';
  $('#productSort').value = p.sort_order ?? 0;
  $('#productActive').checked = !!p.is_active;
  $('#productFeatured').checked = !!p.is_featured;
  $('#productModalTitle').textContent = 'Editar produto';
  $('#productDialog').showModal();
}

$('#productForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#productId').value;
  const payload = {
    name: $('#productName').value.trim(),
    affiliate_url: $('#productLink').value.trim(),
    price: $('#productPrice').value ? Number($('#productPrice').value) : null,
    category_id: Number($('#productCategory').value),
    image_url: $('#productImage').value.trim() || null,
    description: $('#productDescription').value.trim() || null,
    sort_order: Number($('#productSort').value || 0),
    is_active: $('#productActive').checked,
    is_featured: $('#productFeatured').checked,
    updated_at: new Date().toISOString()
  };
  const query = id
    ? supabase.from('seb_products').update(payload).eq('id', id)
    : supabase.from('seb_products').insert(payload);
  const { error } = await query;
  if (error) return message(globalMessage, error.message);
  $('#productDialog').close();
  message(globalMessage, 'Produto salvo.', true);
  await loadAll();
});

async function deleteProduct(id) {
  if (!confirm('Excluir este produto?')) return;
  const { error } = await supabase.from('seb_products').delete().eq('id', id);
  if (error) return message(globalMessage, error.message);
  await loadAll();
}

$('#categoryForm').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('#categoryName').value.trim();
  const { error } = await supabase.from('seb_categories').insert({
    name, slug: slugify(name), sort_order: categories.length * 10 + 10
  });
  if (error) return message(globalMessage, error.message);
  $('#categoryForm').reset();
  await loadAll();
});

function openCategory(id) {
  const c = categories.find(x => String(x.id) === String(id));
  if (!c) return;
  $('#editCategoryId').value = c.id;
  $('#editCategoryName').value = c.name;
  $('#editCategorySort').value = c.sort_order || 0;
  $('#editCategoryActive').checked = !!c.is_active;
  $('#categoryDialog').showModal();
}

$('#editCategoryForm').addEventListener('submit', async e => {
  e.preventDefault();
  const id = $('#editCategoryId').value;
  const name = $('#editCategoryName').value.trim();
  const { error } = await supabase.from('seb_categories').update({
    name,
    slug: slugify(name),
    sort_order: Number($('#editCategorySort').value || 0),
    is_active: $('#editCategoryActive').checked,
    updated_at: new Date().toISOString()
  }).eq('id', id);
  if (error) return message(globalMessage, error.message);
  $('#categoryDialog').close();
  await loadAll();
});

async function deleteCategory(id) {
  const count = products.filter(p => String(p.category_id) === String(id)).length;
  if (count) return alert(`Esta categoria ainda possui ${count} produto(s). Mova ou exclua esses produtos primeiro.`);
  if (!confirm('Excluir esta categoria?')) return;
  const { error } = await supabase.from('seb_categories').delete().eq('id', id);
  if (error) return message(globalMessage, error.message);
  await loadAll();
}

$('#closeProductDialog').onclick = $('#cancelProductBtn').onclick = () => $('#productDialog').close();
$('#closeCategoryDialog').onclick = $('#cancelCategoryBtn').onclick = () => $('#categoryDialog').close();

supabase.auth.onAuthStateChange((_event, session) => {
  if (session) showDashboard();
});

showDashboard();
